import {createHash} from 'node:crypto'
import {isIP} from 'node:net'
import type {DatabaseSync, SQLInputValue, StatementSync} from 'node:sqlite'
import {
  type Blad,
  NAPIS,
  NUMER,
  RODZAJE,
  SPOSOBY_ZGODY,
  WERSJA_ZGODY,
  type Wpis as Slad,
  WPISOW,
  ZGODA_DNI
} from '../../shared/analityka.ts'
import {addressOf} from '../../shared/i18n/adresy.ts'
import {LANGUAGES} from '../../shared/i18n/jezyki.ts'
import {DOWOD, KTO, RODZAJ, WYNIK} from './baza.ts'
import {blad, czysteNaglowki, napis, odsylacz, sciezka, tajne, zapytanie} from './czysto.ts'
import {DOBA, dzienZ, polnoc} from './dni.ts'
import {bot, jezyk, jezyki, opisz, skadPrzyszedl, wlamywacz, type Zrodlo} from './gosc.ts'
import {liczba, type Kraje} from './kraj.ts'
import {type Kto, type Polecenie, type Powod, USTAWIENIA, type Ustawienie, type Wpis, type Zadanie} from './wpisy.ts'

/**
 * Jedyne miejsce, które pisze do bazy statystyk. Działa w osobnym wątku (analityka-watek.ts), a w testach wprost.
 * Każdy napis z zewnątrz przechodzi najpierw przez czysto.ts.
 */

/** Po takiej ciszy następne kliknięcie to już nowa wizyta */
export const CISZA = 30 * 60_000
/** Więcej w jednej dobie nie robi żaden człowiek; nadmiar z jednego miejsca tylko się liczy */
const NA_DOBE = 5000
const SLADOW_NA_DOBE = 3000
/** Puls przychodzi co minutę. Dłuższa przerwa znaczy, że serwer stał, a nie, że ktoś grał. */
const PULS_MAX = 3 * 60_000
const ZRODLO_MS = 90 * DOBA
const PAMIETANYCH = 5000
const KAWALEK = 4000
/** Tyle dni leży zapis samych decyzji o zgodzie: tyle trzeba umieć pokazać, kto i kiedy się zgodził */
export const DECYZJE_DNI = 3 * 365

/** Zdarzenia, które potrafią przyjść setki razy na godzinę: jeden wiersz na gracza, rzecz i godzinę, z licznikiem */
const SKLEJANE = new Set(['zbudowano', 'kupiono', 'ulepszono', 'zburzono', 'odmowa', 'czat', 'sms', 'kraksa'])
/** Zostają po usunięciu gracza, ale już bez niego: suma wpłat ma się zgadzać */
const PIENIADZE = "('zakup', 'zwrot', 'spor')"

const GRA = new Set(LANGUAGES.map(l => addressOf('gra', l.id)))
const PLIKI = /\.[a-z\d]{2,11}$/i

interface Gosc {
  id: number
  bot: string
  dowod: number
  pominiety: boolean
  gracz: number | null
  /** Ile razy o coś pytał tej doby */
  dzien: number
  ile: number
}
interface Wizyta {
  id: number
  koniec: number
  /** Otwarte sesje gry: dopóki trwają, wizyta się nie kończy */
  sesje: number
  osoba: number | null
  gracz: number | null
}
interface Sesja {
  id: number
  gracz: number
  gosc: number
  wizyta: Wizyta
  ostatni: number
}

export class Zapis {
  readonly #db: DatabaseSync
  readonly #kraje: Kraje
  readonly #zapytania = new Map<string, StatementSync>()
  readonly #goscie = new Map<string, Gosc>()
  readonly #wizyty = new Map<number, Wizyta>()
  readonly #sesje = new Map<number, Sesja>()
  readonly #sklejone = new Map<string, {id: number; godzina: number}>()
  readonly #teksty = {sciezki: new Map<string, number>(), naglowki: new Map<string, number>()}
  readonly #sladow = new Map<number, {dzien: number; ile: number}>()
  /** Gracze wyłączeni ze statystyk */
  readonly #pominieci = new Set<number>()
  readonly #bledy = new Set<string>()

  constructor(db: DatabaseSync, kraje: Kraje, teraz = Date.now()) {
    this.#db = db
    this.#kraje = kraje
    for (const {wartosc} of this.#all<{wartosc: string}>("SELECT wartosc FROM wykluczenia WHERE rodzaj = 'gracz'"))
      this.#pominieci.add(Number(wartosc))
    // Kto grał, gdy serwer padł, grał do ostatniego pulsu
    this.#run("UPDATE sesje SET trwa = 0, powod = 'awaria' WHERE trwa = 1")
    for (const w of this.#all<{id: number; gosc: number; koniec: number; osoba: number | null; gracz: number | null}>(
      'SELECT id, gosc, koniec, osoba, gracz FROM wizyty WHERE dzien >= ? AND koniec > ?',
      dzienZ(teraz) - 1,
      teraz - CISZA
    ))
      this.#wizyty.set(w.gosc, {id: w.id, koniec: w.koniec, sesje: 0, osoba: w.osoba, gracz: w.gracz})
  }

  // --- Skróty do bazy ---

  #q(sql: string): StatementSync {
    let q = this.#zapytania.get(sql)
    if (!q) this.#zapytania.set(sql, (q = this.#db.prepare(sql)))
    return q
  }
  #run(sql: string, ...args: SQLInputValue[]): number {
    return Number(this.#q(sql).run(...args).changes)
  }
  #dodaj(sql: string, ...args: SQLInputValue[]): number {
    return Number(this.#q(sql).run(...args).lastInsertRowid)
  }
  #all<T>(sql: string, ...args: SQLInputValue[]): T[] {
    return this.#q(sql).all(...args) as T[]
  }
  #one<T>(sql: string, ...args: SQLInputValue[]): T | undefined {
    return this.#q(sql).get(...args) as T | undefined
  }

  /** Cała paczka w jednym zapisie. Popsuty wpis przepada sam, a reszta wchodzi. */
  przyjmij(wpisy: readonly (Wpis | Polecenie)[]): void {
    this.#db.exec('BEGIN IMMEDIATE')
    try {
      for (const wpis of wpisy) {
        try {
          this.#jeden(wpis)
        } catch (error) {
          // Po takim błędzie SQLite sam porzucił cały zapis i nie ma już czego kończyć
          if (!this.#db.isTransaction) throw error
          this.#zglos(wpis[0], error)
        }
      }
      this.#db.exec('COMMIT')
    } catch (error) {
      if (this.#db.isTransaction) this.#db.exec('ROLLBACK')
      // Numery z tej paczki nie istnieją, więc nie wolno ich pamiętać
      this.#zapomnijNumery()
      throw error
    }
  }

  #zapomnijNumery(): void {
    this.#goscie.clear()
    this.#wizyty.clear()
    this.#sklejone.clear()
    this.#teksty.sciezki.clear()
    this.#teksty.naglowki.clear()
  }

  /** Ten sam kłopot trafia do dziennika raz, a nie tysiąc razy na minutę */
  #zglos(gdzie: string, error: unknown): void {
    const tekst = `${gdzie}: ${error instanceof Error ? error.message : String(error)}`
    if (this.#bledy.has(tekst) || this.#bledy.size > 50) return
    this.#bledy.add(tekst)
    console.error('[statystyki]', tekst)
  }

  #jeden(wpis: Wpis | Polecenie): void {
    switch (wpis[0]) {
      case 'zadanie':
        return this.#zadanie(wpis[1])
      case 'jest':
        return this.#jest(wpis[1])
      case 'blad':
        return this.#blad(wpis[1])
      case 'weszla':
        return this.#weszla(wpis[1])
      case 'puls':
        for (const [nr, poziom] of wpis[1].graja) this.#dolicz(nr, wpis[1].czas, poziom)
        return
      case 'wyszla':
        return this.#wyszla(wpis[1].nr, wpis[1].czas, wpis[1].powod, wpis[1].poziom)
      case 'zdarzenie':
        return this.#zdarzenie(wpis[1])
      case 'zdrowie':
        return this.#zdrowie(wpis[1])
      case 'paczka':
        return this.#paczka(wpis[1])
      case 'zgoda':
        return this.#zgoda(wpis[1])
      case 'usun':
        return this.#usun(wpis[1])
      case 'usuniete':
        for (const id of wpis[1]) if (this.#one('SELECT 1 FROM gracze WHERE id = ?', id)) this.#usun(id)
        return
      case 'polacz':
        return this.#polacz(wpis[1].z, wpis[1].do)
      case 'wyklucz':
        return this.#wyklucz(wpis[1])
      case 'zapomnij':
        return this.#zapomnij(wpis[1])
      case 'ustaw':
        return this.#ustaw(wpis[1])
      case 'koniec':
        for (const nr of this.#sesje.keys()) this.#wyszla(nr, wpis[1].czas, 'restart', null)
        return
      case 'sprzataj':
        // To robi wątek po kawałku, metodą `sprzataj`
        return
    }
  }

  // --- Goście ---

  #tekst(tabela: 'sciezki' | 'naglowki', tekst: string): number {
    const znane = this.#teksty[tabela]
    let id = znane.get(tekst)
    if (id !== undefined) return id
    id =
      this.#one<{id: number}>(`SELECT id FROM ${tabela} WHERE tekst = ?`, tekst)?.id ??
      this.#dodaj(`INSERT INTO ${tabela} (tekst) VALUES (?)`, tekst)
    if (znane.size > PAMIETANYCH) znane.clear()
    znane.set(tekst, id)
    return id
  }

  /** IPv6 zmienia końcówkę co dobę, więc po niej nie da się poznać tego samego domu; cały adres i tak jest zapisany */
  #klucz(ip: string, agent: string): Buffer {
    const n = ip.includes(':') ? liczba(ip) : null
    return createHash('sha256')
      .update(`${n ? n.n.toString(16) : ip}\n${agent}`)
      .digest()
      .subarray(0, 16)
  }

  #gosc(kto: Kto, czas: number): Gosc {
    const ip = isIP(kto.ip) ? kto.ip : ''
    const agent = napis(kto.naglowki['user-agent'], 300)
    const klucz = this.#klucz(ip, agent)
    const nazwa = klucz.toString('latin1')
    let g = this.#goscie.get(nazwa)
    if (!g) {
      const stary = this.#one<Omit<Gosc, 'pominiety' | 'dzien' | 'ile'> & {pominiety: number}>(
        'SELECT id, bot, dowod, pominiety, gracz FROM goscie WHERE klucz = ?',
        klucz
      )
      g = stary ? {...stary, pominiety: !!stary.pominiety, dzien: 0, ile: 0} : this.#nowyGosc(kto, ip, agent, klucz, czas)
      if (this.#goscie.size > PAMIETANYCH) this.#goscie.clear()
      this.#goscie.set(nazwa, g)
    }
    const dzien = dzienZ(czas)
    if (g.dzien !== dzien) Object.assign(g, {dzien, ile: 0})
    if (kto.pomin && !g.pominiety) this.#wyklucz({rodzaj: 'gosc', wartosc: String(g.id), tak: true, czas})
    return g
  }

  #nowyGosc(kto: Kto, ip: string, agent: string, klucz: Buffer, czas: number): Gosc {
    const {kraj, pewny} = this.#kraje.skad(ip, jezyki(kto.naglowki))
    const u = opisz(agent)
    const kim = bot(agent)
    const pominiety = !!this.#one("SELECT 1 FROM wykluczenia WHERE rodzaj = 'ip' AND wartosc = ?", ip)
    const id = this.#dodaj(
      `INSERT INTO goscie (klucz, ip, agent, naglowki, kraj, pewny, jezyk, urzadzenie, przegladarka, system, bot, pominiety, pierwszy, ostatni)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      klucz,
      ip,
      agent,
      this.#tekst('naglowki', JSON.stringify(czysteNaglowki(kto.naglowki))),
      kraj,
      Number(pewny),
      jezyk(kto.naglowki),
      u.urzadzenie,
      u.przegladarka,
      u.system,
      kim,
      Number(pominiety),
      czas,
      czas
    )
    return {id, bot: kim, dowod: 0, pominiety, gracz: null, dzien: 0, ile: 0}
  }

  #ktoTo = (g: Gosc): number => (g.pominiety ? KTO.pominiety : g.bot ? KTO.bot : g.dowod ? KTO.czlowiek : KTO.niepewny)

  /** Zmieniło się to, kim jest gość, więc zmieniają się też jego wizyty */
  #poznany(g: Gosc): void {
    this.#run('UPDATE goscie SET bot = ?, dowod = ?, pominiety = ? WHERE id = ?', g.bot, g.dowod, Number(g.pominiety), g.id)
    this.#run('UPDATE wizyty SET kto = ? WHERE gosc = ? AND kto <> ?', this.#ktoTo(g), g.id, this.#ktoTo(g))
  }

  #dowod(g: Gosc, jaki: number): void {
    if ((g.dowod & jaki) === jaki) return
    g.dowod |= jaki
    if (g.bot === DZIURY) g.bot = ''
    this.#poznany(g)
  }

  // --- Wizyty ---

  #biezaca(gosc: number, czas: number): Wizyta | null {
    const w = this.#wizyty.get(gosc)
    return w && (w.sesje > 0 || czas - w.koniec < CISZA) ? w : null
  }

  #nowaWizyta(g: Gosc, ip: string, czas: number, wejscie: number, z: Zrodlo, skad: string): Wizyta {
    const id = this.#dodaj(
      `INSERT INTO wizyty (gosc, kto, dzien, start, koniec, ip, wejscie, wyjscie, kanal, zrodlo, odsylacz,
         utm_source, utm_medium, utm_campaign, utm_content, utm_term, klik)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      g.id,
      this.#ktoTo(g),
      dzienZ(czas),
      czas,
      czas,
      isIP(ip) ? ip : '',
      wejscie,
      wejscie,
      z.kanal,
      z.zrodlo,
      skad || null,
      z.utm.source || null,
      z.utm.medium || null,
      z.utm.campaign || null,
      z.utm.content || null,
      z.utm.term || null,
      z.klik || null
    )
    const w: Wizyta = {id, koniec: czas, sesje: 0, osoba: null, gracz: null}
    this.#wizyty.set(g.id, w)
    if (this.#wizyty.size > PAMIETANYCH)
      for (const [gosc, v] of this.#wizyty) if (!v.sesje && czas - v.koniec > CISZA) this.#wizyty.delete(gosc)
    return w
  }

  #zadanie(z: Zadanie): void {
    const g = this.#gosc(z, z.czas)
    // Kto jest wyłączony, po tym nie zostaje nic nowego: tak działa też sprzeciw z polityki prywatności
    if (g.pominiety || ++g.ile > NA_DOBE) return
    const adres = sciezka(z.url)
    const pytanie = zapytanie(z.url)
    const od = odsylacz(z.odsylacz, z.naglowki.host ?? '')
    const rodzaj = rodzajOf(z, adres)
    const id = this.#tekst('sciezki', adres)
    if (!g.bot && !g.dowod && wlamywacz(adres)) {
      g.bot = DZIURY
      this.#poznany(g)
    }
    const otwiera = rodzaj === RODZAJ.strona || rodzaj === RODZAJ.gra || rodzaj === RODZAJ.brak
    const liczy = rodzaj === RODZAJ.strona || rodzaj === RODZAJ.gra
    let w = this.#biezaca(g.id, z.czas)
    if (!w && otwiera) {
      const skad = skadPrzyszedl(pytanie, od.host, od.adres, !od.host && !!od.adres)
      w = this.#nowaWizyta(g, z.ip, z.czas, id, skad, od.adres)
    }
    const naglowki = this.#tekst('naglowki', JSON.stringify(czysteNaglowki(z.naglowki)))
    this.#run(
      `INSERT INTO zadania (czas, dzien, gosc, wizyta, rodzaj, sciezka, metoda, status, ms, zapytanie, odsylacz, naglowki)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      z.czas,
      dzienZ(z.czas),
      g.id,
      w?.id ?? null,
      rodzaj,
      id,
      z.metoda === 'GET' ? null : napis(z.metoda, 10),
      z.status,
      Math.round(z.ms),
      pytanie || null,
      od.adres || null,
      naglowki
    )
    this.#run('UPDATE goscie SET ostatni = ?, ip = ?, naglowki = ? WHERE id = ?', z.czas, isIP(z.ip) ? z.ip : '', naglowki, g.id)
    if (!w) return
    w.koniec = Math.max(w.koniec, z.czas)
    if (liczy) this.#run('UPDATE wizyty SET koniec = ?, wyjscie = ?, strony = strony + 1 WHERE id = ?', w.koniec, id, w.id)
    else this.#run('UPDATE wizyty SET koniec = ? WHERE id = ?', w.koniec, w.id)
  }

  #jest(kto: Kto & {czas: number}): void {
    const g = this.#gosc(kto, kto.czas)
    this.#dowod(g, DOWOD.skrypt)
  }

  // --- Gra ---

  #weszla(s: Extract<Wpis, ['weszla', unknown]>[1]): void {
    const g = this.#gosc(s, s.czas)
    if (this.#pominieci.has(s.gracz)) {
      // Od tej chwili wiadomo, że to przeglądarka kogoś wyłączonego, więc znikają też jej wizyty na stronach
      this.#run('UPDATE goscie SET gracz = ? WHERE id = ?', s.gracz, g.id)
      g.pominiety = true
      this.#poznany(g)
    }
    if (g.pominiety) return
    this.#dowod(g, DOWOD.gra)
    const gra = this.#tekst('sciezki', addressOf('gra', 'pl'))
    // Karta otwarta od wczoraj wraca do gry bez wczytywania strony, więc wizyta zaczyna się od samej gry
    const w = this.#biezaca(g.id, s.czas) ?? this.#nowaWizyta(g, s.ip, s.czas, gra, skadPrzyszedl('', '', '', true), '')
    w.koniec = Math.max(w.koniec, s.czas)
    w.sesje++
    w.gracz = s.gracz
    const wynik = WYNIK.grala | (s.nowa ? WYNIK.postac : 0)
    this.#run('UPDATE wizyty SET gracz = ?, koniec = ?, wynik = wynik | ? WHERE id = ?', s.gracz, w.koniec, wynik, w.id)
    this.#run('UPDATE goscie SET gracz = ?, ostatni = ? WHERE id = ?', s.gracz, s.czas, g.id)
    g.gracz = s.gracz
    if (w.osoba !== null) this.#run('UPDATE osoby SET gracz = ? WHERE id = ?', s.gracz, w.osoba)

    const dzien = dzienZ(s.czas)
    this.#run(
      `INSERT OR IGNORE INTO gracze (id, dzien, nowy, kanal, zrodlo, kampania, wejscie)
       SELECT ?, ?, ?, iif(?, kanal, ''), iif(?, zrodlo, ''), iif(?, utm_campaign, NULL), wejscie FROM wizyty WHERE id = ?`,
      s.gracz,
      dzien,
      Number(s.nowa),
      Number(s.nowa),
      Number(s.nowa),
      Number(s.nowa),
      w.id
    )
    const id = this.#dodaj(
      'INSERT INTO sesje (gracz, gosc, wizyta, dzien, start, koniec, wersja, poziom_od, poziom_do) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
      s.gracz,
      g.id,
      w.id,
      dzien,
      s.czas,
      s.czas,
      napis(s.wersja, 40),
      s.poziom,
      s.poziom
    )
    this.#sesje.set(s.nr, {id, gracz: s.gracz, gosc: g.id, wizyta: w, ostatni: s.czas})
    this.#obecnosc(dzien, s.gracz, 0, 1, s.poziom)
  }

  #obecnosc(dzien: number, gracz: number, sekundy: number, sesje: number, poziom: number): void {
    this.#run(
      `INSERT INTO obecnosc (dzien, gracz, sekundy, sesje, poziom) VALUES (?, ?, ?, ?, ?) ON CONFLICT (dzien, gracz)
       DO UPDATE SET sekundy = sekundy + excluded.sekundy, sesje = sesje + excluded.sesje, poziom = max(poziom, excluded.poziom)`,
      dzien,
      gracz,
      sekundy,
      sesje,
      poziom
    )
  }

  #dolicz(nr: number, czas: number, poziom: number): Sesja | null {
    const s = this.#sesje.get(nr)
    if (!s) return null
    const sekundy = Math.round(Math.min(Math.max(czas - s.ostatni, 0), PULS_MAX) / 1000)
    this.#obecnosc(dzienZ(czas), s.gracz, sekundy, 0, poziom)
    this.#run('UPDATE sesje SET koniec = ?, poziom_do = max(poziom_do, ?) WHERE id = ?', czas, poziom, s.id)
    s.ostatni = czas
    s.wizyta.koniec = Math.max(s.wizyta.koniec, czas)
    this.#run('UPDATE wizyty SET koniec = ? WHERE id = ?', s.wizyta.koniec, s.wizyta.id)
    return s
  }

  #wyszla(nr: number, czas: number, powod: Powod, poziom: number | null): void {
    const s = this.#dolicz(nr, czas, poziom ?? 1)
    if (!s) return
    this.#sesje.delete(nr)
    s.wizyta.sesje--
    this.#run('UPDATE sesje SET trwa = 0, powod = ? WHERE id = ?', powod, s.id)
  }

  #zdarzenie(z: Extract<Wpis, ['zdarzenie', unknown]>[1]): void {
    // Pieniądze zgadzają się zawsze, a poza nimi po kimś wyłączonym nic nowego nie zostaje
    if (z.gracz !== null && !z.waluta && this.#pominieci.has(z.gracz)) return
    const co = napis(z.co, 160)
    const godzina = Math.floor(z.czas / 3_600_000)
    const klucz = `${z.gracz}|${z.nazwa}|${co}`
    const stare = SKLEJANE.has(z.nazwa) ? this.#sklejone.get(klucz) : undefined
    if (stare?.godzina === godzina) {
      this.#run('UPDATE zdarzenia SET ile = ile + ?, czas = ? WHERE id = ?', z.ile, z.czas, stare.id)
      return
    }
    const id = this.#dodaj(
      'INSERT INTO zdarzenia (czas, dzien, nazwa, gracz, co, ile, grosze, waluta) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
      z.czas,
      dzienZ(z.czas),
      napis(z.nazwa, 40),
      z.gracz,
      co,
      Math.round(z.ile),
      z.waluta ? z.grosze : null,
      z.waluta || null
    )
    if (SKLEJANE.has(z.nazwa)) {
      if (this.#sklejone.size > PAMIETANYCH) this.#sklejone.clear()
      this.#sklejone.set(klucz, {id, godzina})
    }
    const wynik = z.nazwa === 'konto' ? WYNIK.konto : z.nazwa === 'zakup' ? WYNIK.zakup : 0
    if (wynik && z.gracz !== null)
      this.#run(
        'UPDATE wizyty SET wynik = wynik | ? WHERE id = (SELECT id FROM wizyty WHERE gracz = ? ORDER BY start DESC LIMIT 1)',
        wynik,
        z.gracz
      )
  }

  #zdrowie(z: Extract<Wpis, ['zdrowie', unknown]>[1]): void {
    this.#run(
      `INSERT INTO zdrowie (kubelek, dzien, pomiary, online, pociagi, takt, p99, najgorszy, zapis, opoznienie, cpu, pamiec, sterta, zgubione)
       VALUES (?, ?, 1, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT (kubelek) DO UPDATE SET
         takt = (takt * pomiary + excluded.takt) / (pomiary + 1), cpu = (cpu * pomiary + excluded.cpu) / (pomiary + 1),
         pomiary = pomiary + 1, online = max(online, excluded.online), pociagi = max(pociagi, excluded.pociagi),
         p99 = max(p99, excluded.p99), najgorszy = max(najgorszy, excluded.najgorszy), zapis = max(zapis, excluded.zapis),
         opoznienie = max(opoznienie, excluded.opoznienie), pamiec = max(pamiec, excluded.pamiec), sterta = max(sterta, excluded.sterta),
         zgubione = zgubione + excluded.zgubione`,
      Math.floor(z.czas / 300_000),
      dzienZ(z.czas),
      z.online,
      z.pociagi,
      z.takt,
      z.p99,
      z.najgorszy,
      z.zapis,
      z.opoznienie,
      z.cpu,
      z.pamiec,
      z.sterta,
      z.zgubione
    )
  }

  /** Błędy bez śladu człowieka: ten sam błąd to jeden wiersz, a obok tylko ile razy i którego dnia */
  #blad(b: Blad & {czas: number; agent: string; wersja: string}): void {
    const tekst = blad(b.tekst, 300)
    if (!tekst) return
    const stos = blad(b.stos, 2000)
    const gdzie = b.gdzie === 'gra' ? 'gra' : 'strona'
    // Numery wierszy i liczby w treści zmieniają się co wersję, a to dalej ten sam błąd
    const wzor = `${gdzie}|${tekst.replaceAll(/\d+/g, '#')}|${(stos.split('\n').find(l => /:\d+/.test(l)) ?? '').replaceAll(/[\d]+|-[\w-]{8}\.js/g, '#')}`
    const klucz = createHash('sha256').update(wzor).digest().subarray(0, 16)
    const przegladarka = opisz(napis(b.agent, 300)).przegladarka
    this.#run(
      `INSERT INTO bledy (klucz, gdzie, tekst, stos, sciezka, przegladarka, wersja, pierwszy, ostatni) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT (klucz) DO UPDATE SET ostatni = excluded.ostatni, stos = excluded.stos, sciezka = excluded.sciezka,
         przegladarka = excluded.przegladarka, wersja = excluded.wersja`,
      klucz,
      gdzie,
      tekst,
      stos,
      sciezka(String(b.sciezka)),
      przegladarka,
      napis(b.wersja, 40),
      b.czas,
      b.czas
    )
    this.#run(
      `INSERT INTO bledy_dni (dzien, blad, ile) VALUES (?, (SELECT id FROM bledy WHERE klucz = ?), 1)
       ON CONFLICT (dzien, blad) DO UPDATE SET ile = ile + 1`,
      dzienZ(b.czas),
      klucz
    )
  }

  // --- Po zgodzie ---

  #zgoda(z: Extract<Polecenie, ['zgoda', unknown]>[1]): void {
    const g = this.#gosc(z, z.czas)
    this.#dowod(g, DOWOD.skrypt)
    const gpc = z.naglowki['sec-gpc'] === '1'
    const nr = typeof z.nr === 'string' && NUMER.test(z.nr) ? z.nr : null
    const tak = z.statystyki === true && !gpc && nr !== null && z.wersja === WERSJA_ZGODY
    const jak = SPOSOBY_ZGODY.find(s => s === z.jak) ?? 'wybor'
    const u = opisz(napis(z.naglowki['user-agent'], 300))
    this.#run(
      `INSERT INTO zgody (czas, dzien, slad, statystyki, reklamy, jak, gdzie, jezyk, wersja, gpc, urzadzenie, kraj)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, (SELECT kraj FROM goscie WHERE id = ?))`,
      z.czas,
      dzienZ(z.czas),
      nr && slad(nr),
      Number(tak),
      typeof z.reklamy === 'boolean' ? Number(z.reklamy && !gpc) : null,
      jak,
      z.gdzie === 'gra' ? 'gra' : 'strona',
      /^[a-z]{2}$/.test(z.jezyk) ? z.jezyk : '',
      Number(z.wersja) || 0,
      Number(gpc),
      `${u.urzadzenie}, ${u.przegladarka}, ${u.system}`,
      g.id
    )
    if (!nr) return
    if (!tak) {
      const stara = this.#one<{id: number}>('SELECT id FROM osoby WHERE nr = ?', nr)
      if (stara) this.#usunOsobe(stara.id)
      return
    }
    this.#run(
      `INSERT INTO osoby (nr, zgoda_do, wersja, pierwszy, ostatni) VALUES (?, ?, ?, ?, ?)
       ON CONFLICT (nr) DO UPDATE SET zgoda_do = excluded.zgoda_do, wersja = excluded.wersja, ostatni = excluded.ostatni`,
      nr,
      z.czas + ZGODA_DNI * DOBA,
      WERSJA_ZGODY,
      z.czas,
      z.czas
    )
    const w = this.#biezaca(g.id, z.czas)
    if (w) this.#rozpoznana(w, this.#one<{id: number}>('SELECT id FROM osoby WHERE nr = ?', nr)!.id, z.czas)
  }

  /** Od zgody wiadomo, że te wizyty to jedna przeglądarka. Przy okazji zapisuje się pierwsze i ostatnie źródło. */
  #rozpoznana(w: Wizyta, osoba: number, czas: number): void {
    if (w.osoba === osoba) return
    w.osoba = osoba
    this.#run('UPDATE wizyty SET osoba = ? WHERE id = ?', osoba, w.id)
    if (w.gracz !== null) this.#run('UPDATE osoby SET gracz = ? WHERE id = ?', w.gracz, osoba)
    const z = this.#one<{kanal: string; zrodlo: string; kampania: string | null}>(
      'SELECT kanal, zrodlo, utm_campaign AS kampania FROM wizyty WHERE id = ?',
      w.id
    )
    // Powrót wprost niczego nie mówi, więc nie zaciera tego, skąd ktoś przyszedł naprawdę
    if (!z || z.kanal === 'wewnatrz' || z.kanal === 'wprost') return
    const tekst = JSON.stringify(z)
    this.#run(
      `UPDATE osoby SET ostatnie_zrodlo = ?1, ostatnie_kiedy = ?2,
         pierwsze_zrodlo = iif(pierwsze_kiedy > ?3, pierwsze_zrodlo, ?1), pierwsze_kiedy = iif(pierwsze_kiedy > ?3, pierwsze_kiedy, ?2)
       WHERE id = ?4`,
      tekst,
      czas,
      czas - ZRODLO_MS,
      osoba
    )
  }

  /** O tym, czy wolno to zapisać, decyduje zgoda zapisana tutaj, a nie to, co mówi przeglądarka */
  #paczka(p: Extract<Wpis, ['paczka', unknown]>[1]): void {
    if (p.naglowki['sec-gpc'] === '1' || typeof p.nr !== 'string' || !NUMER.test(p.nr) || !Array.isArray(p.wpisy)) return
    const osoba = this.#one<{id: number; zgoda_do: number; wersja: number}>('SELECT id, zgoda_do, wersja FROM osoby WHERE nr = ?', p.nr)
    if (!osoba || osoba.zgoda_do < p.czas || osoba.wersja !== WERSJA_ZGODY) return
    const g = this.#gosc(p, p.czas)
    if (g.pominiety) return
    this.#dowod(g, DOWOD.skrypt)
    const w = this.#biezaca(g.id, p.czas)
    if (w) {
      this.#rozpoznana(w, osoba.id, p.czas)
      w.koniec = Math.max(w.koniec, p.czas)
      this.#run('UPDATE wizyty SET koniec = ? WHERE id = ?', w.koniec, w.id)
    }
    this.#run('UPDATE osoby SET ostatni = ? WHERE id = ?', p.czas, osoba.id)
    const dzien = dzienZ(p.czas)
    let licznik = this.#sladow.get(osoba.id)
    if (licznik?.dzien !== dzien) {
      if (this.#sladow.size > PAMIETANYCH) this.#sladow.clear()
      this.#sladow.set(osoba.id, (licznik = {dzien, ile: 0}))
    }
    for (const s of p.wpisy.slice(0, WPISOW)) {
      if (!poprawny(s) || ++licznik.ile > SLADOW_NA_DOBE) continue
      const czas = p.czas - liczbaOd(s.temu, 0, 600_000)!
      this.#run(
        `INSERT INTO zachowania (czas, dzien, osoba, wizyta, rodzaj, wgrze, sciezka, co, cel, ile, x, y)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        czas,
        dzienZ(czas),
        osoba.id,
        w?.id ?? null,
        s.t,
        Number(p.gdzie === 'gra'),
        this.#tekst('sciezki', sciezka(s.s)),
        slowo(s.co),
        cel(s.cel),
        liczbaOd(s.ile, 0, 1e7),
        liczbaOd(s.x, 0, 100),
        liczbaOd(s.y, 0, 100_000)
      )
    }
  }

  // --- Usuwanie i łączenie ---

  #usunOsobe(id: number): void {
    const {nr} = this.#one<{nr: string}>('SELECT nr FROM osoby WHERE id = ?', id) ?? {}
    this.#run('DELETE FROM zachowania WHERE osoba = ?', id)
    this.#run('UPDATE wizyty SET osoba = NULL WHERE osoba = ?', id)
    this.#run('DELETE FROM osoby WHERE id = ?', id)
    // Sama decyzja zostaje jako dowód, ale nie prowadzi już do nikogo
    if (nr) this.#run('UPDATE zgody SET slad = NULL WHERE slad = ?', slad(nr))
    for (const w of this.#wizyty.values()) if (w.osoba === id) w.osoba = null
  }

  #usunGoscia(id: number): void {
    for (const {osoba} of this.#all<{osoba: number}>('SELECT DISTINCT osoba FROM wizyty WHERE gosc = ? AND osoba IS NOT NULL', id))
      this.#usunOsobe(osoba)
    this.#run('DELETE FROM zadania WHERE gosc = ?', id)
    this.#run('DELETE FROM wizyty WHERE gosc = ?', id)
    this.#run('UPDATE sesje SET gosc = NULL, wizyta = NULL WHERE gosc = ?', id)
    this.#run('DELETE FROM goscie WHERE id = ?', id)
    this.#run("DELETE FROM wykluczenia WHERE rodzaj = 'gosc' AND wartosc = ?", String(id))
    for (const [klucz, g] of this.#goscie) if (g.id === id) this.#goscie.delete(klucz)
    this.#wizyty.delete(id)
  }

  #usun(gracz: number): void {
    for (const [nr, s] of this.#sesje) {
      if (s.gracz !== gracz) continue
      s.wizyta.sesje--
      this.#sesje.delete(nr)
    }
    const goscie = this.#all<{id: number}>(
      'SELECT gosc AS id FROM wizyty WHERE gracz = ?1 UNION SELECT id FROM goscie WHERE gracz = ?1 UNION SELECT gosc FROM sesje WHERE gracz = ?1 AND gosc IS NOT NULL',
      gracz
    )
    for (const {id} of goscie) {
      if (!this.#one('SELECT 1 FROM sesje WHERE gosc = ? AND gracz <> ? LIMIT 1', id, gracz)) {
        this.#usunGoscia(id)
        continue
      }
      // Z tej samej przeglądarki gra też ktoś inny, więc znikają tylko wizyty usuwanej osoby
      this.#run('DELETE FROM zadania WHERE gosc = ?1 AND wizyta IN (SELECT id FROM wizyty WHERE gosc = ?1 AND gracz = ?2)', id, gracz)
      this.#run('DELETE FROM wizyty WHERE gosc = ? AND gracz = ?', id, gracz)
      this.#run('UPDATE goscie SET gracz = NULL WHERE id = ? AND gracz = ?', id, gracz)
      if (this.#wizyty.get(id)?.gracz === gracz) this.#wizyty.delete(id)
    }
    for (const {id} of this.#all<{id: number}>('SELECT id FROM osoby WHERE gracz = ?', gracz)) this.#usunOsobe(id)
    this.#run(`UPDATE zdarzenia SET gracz = NULL WHERE gracz = ? AND nazwa IN ${PIENIADZE}`, gracz)
    for (const tabela of ['zdarzenia', 'sesje', 'obecnosc']) this.#run(`DELETE FROM ${tabela} WHERE gracz = ?`, gracz)
    this.#run('DELETE FROM gracze WHERE id = ?', gracz)
    this.#run("DELETE FROM wykluczenia WHERE rodzaj = 'gracz' AND wartosc = ?", String(gracz))
    this.#pominieci.delete(gracz)
    this.#sklejone.clear()
  }

  #polacz(z: number, doKogo: number): void {
    if (z === doKogo) return
    // Człowiek jest jeden, więc liczy się to, skąd przyszedł za pierwszym razem
    const odKiedy = (id: number): number =>
      this.#one<{t: number | null}>('SELECT min(start) AS t FROM sesje WHERE gracz = ?', id)?.t ?? Infinity
    const wczesniej = odKiedy(z) < odKiedy(doKogo)
    for (const tabela of ['zdarzenia', 'sesje', 'wizyty', 'goscie', 'osoby'])
      this.#run(`UPDATE ${tabela} SET gracz = ? WHERE gracz = ?`, doKogo, z)
    for (const o of this.#all<{dzien: number; sekundy: number; sesje: number; poziom: number}>('SELECT * FROM obecnosc WHERE gracz = ?', z))
      this.#obecnosc(o.dzien, doKogo, o.sekundy, o.sesje, o.poziom)
    this.#run('DELETE FROM obecnosc WHERE gracz = ?', z)
    if (wczesniej) {
      this.#run('DELETE FROM gracze WHERE id = ? AND EXISTS (SELECT 1 FROM gracze WHERE id = ?)', doKogo, z)
      this.#run('UPDATE OR IGNORE gracze SET id = ? WHERE id = ?', doKogo, z)
    }
    this.#run('DELETE FROM gracze WHERE id = ?', z)
    for (const s of this.#sesje.values()) if (s.gracz === z) s.gracz = doKogo
    for (const w of this.#wizyty.values()) if (w.gracz === z) w.gracz = doKogo
    for (const g of this.#goscie.values()) if (g.gracz === z) g.gracz = doKogo
    this.#sklejone.clear()
  }

  #zapomnij({rodzaj, wartosc}: {rodzaj: string; wartosc: string}): void {
    if (rodzaj === 'gracz') return this.#usun(Number(wartosc))
    const goscie =
      rodzaj === 'ip'
        ? this.#all<{id: number}>('SELECT id FROM goscie WHERE ip = ?1 UNION SELECT gosc FROM wizyty WHERE ip = ?1', wartosc)
        : [{id: Number(wartosc)}]
    for (const {id} of goscie) this.#usunGoscia(id)
  }

  #wyklucz({rodzaj, wartosc, tak, czas}: Extract<Polecenie, ['wyklucz', unknown]>[1]): void {
    if (tak) this.#run('INSERT OR IGNORE INTO wykluczenia (rodzaj, wartosc, czas) VALUES (?, ?, ?)', rodzaj, wartosc, czas)
    else this.#run('DELETE FROM wykluczenia WHERE rodzaj = ? AND wartosc = ?', rodzaj, wartosc)
    if (rodzaj === 'gracz') {
      if (tak) this.#pominieci.add(Number(wartosc))
      else this.#pominieci.delete(Number(wartosc))
    }
    const kolumna = rodzaj === 'ip' ? 'ip' : rodzaj === 'gracz' ? 'gracz' : 'id'
    this.#run(
      `UPDATE goscie SET pominiety = EXISTS (SELECT 1 FROM wykluczenia v WHERE (v.rodzaj = 'ip' AND v.wartosc = goscie.ip)
         OR (v.rodzaj = 'gosc' AND v.wartosc = CAST(goscie.id AS TEXT)) OR (v.rodzaj = 'gracz' AND v.wartosc = CAST(goscie.gracz AS TEXT)))
       WHERE ${kolumna} = ?`,
      rodzaj === 'ip' ? wartosc : Number(wartosc)
    )
    this.#run(
      `UPDATE wizyty SET kto = (SELECT CASE WHEN g.pominiety THEN ${KTO.pominiety} WHEN g.bot <> '' THEN ${KTO.bot} WHEN g.dowod THEN ${KTO.czlowiek} ELSE ${KTO.niepewny} END
         FROM goscie g WHERE g.id = wizyty.gosc) WHERE gosc IN (SELECT id FROM goscie WHERE ${kolumna} = ?)`,
      rodzaj === 'ip' ? wartosc : Number(wartosc)
    )
    for (const g of this.#goscie.values())
      g.pominiety = !!this.#one<{pominiety: number}>('SELECT pominiety FROM goscie WHERE id = ?', g.id)?.pominiety
    // Sumy dni policzą się od nowa, póki są z czego
    this.#run("DELETE FROM dni WHERE nazwa = 'zamkniety' AND dzien >= ifnull((SELECT min(dzien) FROM wizyty), 0)")
  }

  #ustaw({co, ile}: {co: Ustawienie; ile: number}): void {
    const u = Object.hasOwn(USTAWIENIA, co) ? USTAWIENIA[co] : null
    if (!u || !Number.isInteger(ile) || ile < u.od || ile > u.do) return
    this.#run('INSERT INTO ustawienia (nazwa, ile) VALUES (?, ?) ON CONFLICT (nazwa) DO UPDATE SET ile = excluded.ile', co, ile)
  }

  // --- Porządki ---

  #ustawienie = (co: Ustawienie): number =>
    this.#one<{ile: number}>('SELECT ile FROM ustawienia WHERE nazwa = ?', co)?.ile ?? USTAWIENIA[co].start

  /** Zajęte miejsce w bajtach, bez stron, które czekają na oddanie dyskowi */
  rozmiar(): number {
    const {n} = this.#one<{n: number}>(
      'SELECT (c.page_count - f.freelist_count) * s.page_size AS n FROM pragma_page_count c, pragma_freelist_count f, pragma_page_size s'
    )!
    return n
  }

  *#kasuj(tabela: string, warunek: string, ...args: SQLInputValue[]): Generator<void> {
    while (this.#run(`DELETE FROM ${tabela} WHERE rowid IN (SELECT rowid FROM ${tabela} WHERE ${warunek} LIMIT ${KAWALEK})`, ...args)) yield
  }

  /**
   * Sumy dni, które minęły, potem kasowanie tego, co za stare albo się nie mieści. Każdy krok to chwila pracy, żeby
   * w przerwach wątek zapisywał to, co przychodzi.
   */
  *sprzataj(teraz: number): Generator<void> {
    const dzis = dzienZ(teraz)
    yield* this.#zamknijDni(teraz)
    const surowe = dzis - this.#ustawienie('surowe')
    for (const tabela of ['zadania', 'sesje', 'zdarzenia', 'wizyty', 'zdrowie']) yield* this.#kasuj(tabela, 'dzien < ?', surowe)
    yield* this.#kasuj('zachowania', 'dzien < ?', dzis - this.#ustawienie('zachowania'))
    yield* this.#kasuj('zgody', 'dzien < ?', dzis - DECYZJE_DNI)
    this.#run('DELETE FROM obecnosc WHERE dzien < ?', surowe)
    this.#run('DELETE FROM bledy_dni WHERE dzien < ?', surowe)
    this.#run('DELETE FROM bledy WHERE ostatni < ?', polnoc(surowe))
    yield
    for (const {id} of this.#all<{id: number}>('SELECT id FROM osoby WHERE zgoda_do < ?', teraz)) {
      this.#usunOsobe(id)
      yield
    }
    yield* this.#sieroty(polnoc(surowe))
    yield* this.#zmiesc(dzis)
    this.#db.exec('PRAGMA incremental_vacuum(20000)')
    yield
    this.#db.exec('PRAGMA optimize')
    this.#db.exec('PRAGMA wal_checkpoint(TRUNCATE)')
  }

  /** Za duży plik traci najstarsze doby, aż zostanie dziewięć dziesiątych limitu. Dzisiejszej nie rusza. */
  *#zmiesc(dzis: number): Generator<void> {
    const limit = this.#ustawienie('limitMb') * 1024 * 1024
    if (this.rozmiar() <= limit) return
    const surowe = ['zadania', 'zachowania', 'zdarzenia', 'sesje', 'wizyty']
    while (this.rozmiar() > limit * 0.9) {
      const najstarszy = Math.min(...surowe.map(t => this.#one<{d: number | null}>(`SELECT min(dzien) AS d FROM ${t}`)?.d ?? Infinity))
      if (najstarszy >= dzis) return this.#zglos('limit', 'sam dzisiejszy dzień nie mieści się w limicie')
      for (const tabela of surowe) yield* this.#kasuj(tabela, 'dzien <= ?', najstarszy)
      yield* this.#sieroty(polnoc(najstarszy + 1))
    }
  }

  /** Goście, po których nic nie zostało, oraz adresy i zestawy nagłówków, których nikt już nie używa */
  *#sieroty(przed: number): Generator<void> {
    yield* this.#kasuj('goscie', 'ostatni < ? AND NOT EXISTS (SELECT 1 FROM wizyty w WHERE w.gosc = goscie.id)', przed)
    this.#goscie.clear()
    this.#run(
      'DELETE FROM naglowki WHERE id NOT IN (SELECT naglowki FROM zadania WHERE naglowki IS NOT NULL UNION SELECT naglowki FROM goscie WHERE naglowki IS NOT NULL)'
    )
    yield
    this.#run(
      `DELETE FROM sciezki WHERE id NOT IN (SELECT sciezka FROM zadania UNION SELECT sciezka FROM zachowania
         UNION SELECT wejscie FROM wizyty UNION SELECT wyjscie FROM wizyty UNION SELECT wejscie FROM gracze WHERE wejscie IS NOT NULL)`
    )
    this.#teksty.sciezki.clear()
    this.#teksty.naglowki.clear()
    yield
  }

  /** Suma każdej doby zostaje na zawsze. Liczy się po północy, a po zmianie wykluczeń jeszcze raz. */
  *#zamknijDni(teraz: number): Generator<void> {
    const dzis = dzienZ(teraz)
    if (teraz - polnoc(dzis) < 10 * 60_000) return
    const od = this.#one<{d: number | null}>(
      'SELECT min(d) AS d FROM (SELECT min(dzien) AS d FROM wizyty UNION ALL SELECT min(dzien) FROM obecnosc UNION ALL SELECT min(dzien) FROM zdarzenia)'
    )?.d
    if (od == null) return
    for (let dzien = od; dzien < dzis; dzien++) {
      if (this.#one("SELECT 1 FROM dni WHERE dzien = ? AND nazwa = 'zamkniety'", dzien)) continue
      policzDzien(this.#db, dzien)
      yield
    }
  }
}

const DZIURY = 'Szuka dziur'
/** Skrót numeru przeglądarki: po nim widać w dzienniku zgód, że dwie decyzje są od tej samej */
const slad = (nr: string): string => createHash('sha256').update(nr).digest('hex').slice(0, 12)

/** Napis z przycisku albo z wyszukiwarki; słowo, które wygląda na kod, znika */
const slowo = (v: unknown): string | null =>
  napis(v, NAPIS)
    .split(' ')
    .map(s => (tajne(s) ? '…' : s))
    .join(' ') || null
/** Dokąd prowadził przycisk: adres czyści się tak samo jak każdy inny */
const cel = (v: unknown): string | null => {
  const text = napis(v, 600)
  if (text.startsWith('/')) return sciezka(text)
  return /^https?:/.test(text) ? odsylacz(text, '').adres || null : slowo(text)
}
const liczbaOd = (v: unknown, od: number, doIlu: number): number | null =>
  typeof v === 'number' && Number.isFinite(v) ? Math.min(Math.max(v, od), doIlu) : null
const poprawny = (s: unknown): s is Slad => {
  const w = s as Partial<Slad> | null
  return !!w && typeof w === 'object' && RODZAJE.includes(w.t!) && typeof w.s === 'string' && typeof w.temu === 'number' && w.temu >= 0
}

function rodzajOf(z: Zadanie, adres: string): number {
  if (/^\/admin(?:\/|$)/.test(adres)) return RODZAJ.panel
  if (adres.startsWith('/api/')) return RODZAJ.api
  if (z.status >= 400) return RODZAJ.brak
  if (z.status >= 300 && z.status !== 304) return RODZAJ.przekierowanie
  // Strony serwisu nie mają końcówek, a wszystko inne je ma
  const html = !PLIKI.test(adres)
  // Przeglądarka czytająca na zapas nikomu jeszcze nic nie pokazała
  const naZapas = /prefetch|prerender/.test(`${z.naglowki['sec-purpose'] ?? ''}${z.naglowki.purpose ?? ''}`)
  if (!html || naZapas || z.metoda !== 'GET') return RODZAJ.plik
  if (z.naglowki['sec-fetch-dest'] === 'iframe') return RODZAJ.wgrze
  return GRA.has(adres) ? RODZAJ.gra : RODZAJ.strona
}

/** Gracze, których właściciel gry wyłączył ze statystyk */
export const BEZ_POMINIETYCH = "gracz NOT IN (SELECT CAST(wartosc AS INTEGER) FROM wykluczenia WHERE rodzaj = 'gracz')"

/** Sumy jednej doby, liczone od początku. Są tu same liczby, więc nie ma po co ich kiedykolwiek kasować. */
export function policzDzien(db: DatabaseSync, dzien: number): void {
  const wstaw = (reszta: string): unknown => db.prepare(`INSERT INTO dni (dzien, nazwa, co, ile) ${reszta}`).run(dzien)
  db.exec('SAVEPOINT dzien')
  try {
    db.prepare('DELETE FROM dni WHERE dzien = ?').run(dzien)
    wstaw("SELECT dzien, 'goscie', kto, count(DISTINCT ifnull(-osoba, gosc)) FROM wizyty WHERE dzien = ? GROUP BY kto")
    wstaw("SELECT dzien, 'wizyty', kto, count(*) FROM wizyty WHERE dzien = ? GROUP BY kto")
    wstaw("SELECT dzien, 'odslony', kto, sum(strony) FROM wizyty WHERE dzien = ? GROUP BY kto")
    wstaw(`SELECT dzien, 'kanal', kanal, count(*) FROM wizyty WHERE dzien = ? AND kto = ${KTO.czlowiek} GROUP BY kanal`)
    wstaw(`SELECT dzien, 'gracze', '', count(*) FROM obecnosc WHERE dzien = ? AND ${BEZ_POMINIETYCH} HAVING count(*) > 0`)
    wstaw(`SELECT dzien, 'sekundy', '', sum(sekundy) FROM obecnosc WHERE dzien = ? AND ${BEZ_POMINIETYCH} HAVING count(*) > 0`)
    wstaw(`SELECT dzien, 'sesje', '', sum(sesje) FROM obecnosc WHERE dzien = ? AND ${BEZ_POMINIETYCH} HAVING count(*) > 0`)
    wstaw(
      `SELECT dzien, 'zdarzenie', nazwa, sum(ile) FROM zdarzenia WHERE dzien = ? AND (gracz IS NULL OR ${BEZ_POMINIETYCH})
         AND nazwa NOT IN ('poziom', 'zakup', 'zwrot') GROUP BY nazwa`
    )
    wstaw("SELECT dzien, 'zdarzenie', nazwa, count(*) FROM zdarzenia WHERE dzien = ? AND nazwa IN ('zakup', 'zwrot') GROUP BY nazwa")
    wstaw("SELECT dzien, 'wplaty', waluta, sum(grosze) FROM zdarzenia WHERE dzien = ? AND nazwa = 'zakup' AND grosze > 0 GROUP BY waluta")
    wstaw("SELECT dzien, 'zwroty', waluta, sum(grosze) FROM zdarzenia WHERE dzien = ? AND nazwa = 'zwrot' AND grosze > 0 GROUP BY waluta")
    wstaw("SELECT dzien, 'zgoda', iif(statystyki, 'tak', 'nie'), count(*) FROM zgody WHERE dzien = ? GROUP BY statystyki")
    db.prepare("INSERT INTO dni (dzien, nazwa, co, ile) VALUES (?, 'zamkniety', '', 1)").run(dzien)
    db.exec('RELEASE dzien')
  } catch (error) {
    db.exec('ROLLBACK TO dzien; RELEASE dzien')
    throw error
  }
}

import type {DatabaseSync, SQLInputValue} from 'node:sqlite'
import {KTO, RODZAJ, WYNIK} from './baza.ts'
import {data, dzienZ} from './dni.ts'
import {BEZ_POMINIETYCH} from './zapis.ts'
import {USTAWIENIA, type Ustawienie, type Wykluczenie} from './wpisy.ts'

/**
 * Wszystko, co panel umie policzyć. Każdy raport to zwykła funkcja od otwartej bazy i zakresu dni; woła je wątek, który
 * tylko czyta. Oddają same liczby i napisy, a wygląd robi `src/server/api/admin/`.
 */

export const GRUPY = {ludzie: [KTO.czlowiek], niepewni: [KTO.niepewny], boty: [KTO.bot], wszyscy: [KTO.czlowiek, KTO.niepewny, KTO.bot]}
export type Grupa = keyof typeof GRUPY

/** Doby od-do, razem z obiema */
export interface Zakres {
  od: number
  do: number
}
export interface Widok extends Zakres {
  kto: Grupa
}

const all = <T>(db: DatabaseSync, sql: string, ...args: SQLInputValue[]): T[] => db.prepare(sql).all(...args) as T[]
const one = <T>(db: DatabaseSync, sql: string, ...args: SQLInputValue[]): T => db.prepare(sql).get(...args) as T
const wGrupie = (kto: Grupa, kolumna = 'kto'): string => `${kolumna} IN (${GRUPY[kto].join(', ')})`
/** Jeden człowiek to jedna przeglądarka, o ile się zgodził, a bez zgody adres z przeglądarką */
const GOSCIE = 'count(DISTINCT ifnull(-osoba, gosc))'
/** Ilu różnych ludzi do tego doszło; kto wraca codziennie, liczy się raz */
const BYLO = (co: number): string => `count(DISTINCT iif(wynik & ${co}, ifnull(-osoba, gosc), NULL))`

export type Kwoty = Record<string, number>
const kwoty = (rows: {waluta: string; suma: number}[]): Kwoty => Object.fromEntries(rows.map(r => [r.waluta, r.suma]))

// --- Przegląd ---

export interface Sumy {
  goscie: number
  wizyty: number
  odslony: number
  gracze: number
  nowe: number
  konta: number
  sekundy: number
  sesje: number
  zakupy: number
  wplaty: Kwoty
  zwroty: Kwoty
  /** Wizyty według tego, kto przyszedł, niezależnie od przełącznika */
  ludzie: number
  niepewni: number
  boty: number
}

function sumy(db: DatabaseSync, {od, do: doDnia, kto}: Widok): Sumy {
  const w = one<Pick<Sumy, 'goscie' | 'wizyty' | 'odslony'>>(
    db,
    `SELECT ${GOSCIE} AS goscie, count(*) AS wizyty, ifnull(sum(strony), 0) AS odslony FROM wizyty WHERE dzien BETWEEN ? AND ? AND ${wGrupie(kto)}`,
    od,
    doDnia
  )
  const o = one<Pick<Sumy, 'gracze' | 'sekundy' | 'sesje'>>(
    db,
    `SELECT count(DISTINCT gracz) AS gracze, ifnull(sum(sekundy), 0) AS sekundy, ifnull(sum(sesje), 0) AS sesje
     FROM obecnosc WHERE dzien BETWEEN ? AND ? AND ${BEZ_POMINIETYCH}`,
    od,
    doDnia
  )
  const ile = (nazwa: string): number =>
    one<{n: number}>(
      db,
      `SELECT ifnull(sum(ile), 0) AS n FROM zdarzenia WHERE dzien BETWEEN ? AND ? AND nazwa = ? AND (gracz IS NULL OR ${BEZ_POMINIETYCH})`,
      od,
      doDnia,
      nazwa
    ).n
  const pieniadze = (nazwa: string): Kwoty =>
    kwoty(
      all(
        db,
        'SELECT waluta, sum(grosze) AS suma FROM zdarzenia WHERE dzien BETWEEN ? AND ? AND nazwa = ? AND grosze > 0 GROUP BY waluta',
        od,
        doDnia,
        nazwa
      )
    )
  const grupy = new Map(
    all<{kto: number; n: number}>(db, 'SELECT kto, count(*) AS n FROM wizyty WHERE dzien BETWEEN ? AND ? GROUP BY kto', od, doDnia).map(
      r => [r.kto, r.n] as const
    )
  )
  return {
    ...w,
    ...o,
    nowe: ile('postac'),
    konta: ile('konto'),
    zakupy: ile('zakup'),
    wplaty: pieniadze('zakup'),
    zwroty: pieniadze('zwrot'),
    ludzie: grupy.get(KTO.czlowiek) ?? 0,
    niepewni: grupy.get(KTO.niepewny) ?? 0,
    boty: grupy.get(KTO.bot) ?? 0
  }
}

export interface Doba {
  dzien: number
  goscie: number
  wizyty: number
  odslony: number
  gracze: number
  nowe: number
  konta: number
  sekundy: number
  sesje: number
  wplaty: Kwoty
}

/** Każda doba zakresu, także pusta. Tam, gdzie nie ma już szczegółów, liczby są z sum zapisanych na zawsze. */
function doby(db: DatabaseSync, {od, do: doDnia, kto}: Widok): Doba[] {
  const out = new Map<number, Doba>()
  for (let dzien = od; dzien <= doDnia; dzien++)
    out.set(dzien, {dzien, goscie: 0, wizyty: 0, odslony: 0, gracze: 0, nowe: 0, konta: 0, sekundy: 0, sesje: 0, wplaty: {}})
  const wpisz = (rows: ({dzien: number} & Partial<Doba>)[]): void => {
    for (const r of rows) Object.assign(out.get(r.dzien)!, r)
  }
  const surowe = one<{d: number | null}>(db, 'SELECT min(dzien) AS d FROM wizyty').d ?? doDnia + 1
  wpisz(
    all(
      db,
      `SELECT dzien, ${GOSCIE} AS goscie, count(*) AS wizyty, sum(strony) AS odslony FROM wizyty
       WHERE dzien BETWEEN ? AND ? AND ${wGrupie(kto)} GROUP BY dzien`,
      od,
      doDnia
    )
  )
  wpisz(
    all(
      db,
      `SELECT dzien, count(*) AS gracze, sum(sekundy) AS sekundy, sum(sesje) AS sesje FROM obecnosc
       WHERE dzien BETWEEN ? AND ? AND ${BEZ_POMINIETYCH} GROUP BY dzien`,
      od,
      doDnia
    )
  )
  wpisz(
    all(
      db,
      `SELECT dzien, sum(iif(nazwa = 'postac', ile, 0)) AS nowe, sum(iif(nazwa = 'konto', ile, 0)) AS konta FROM zdarzenia
       WHERE dzien BETWEEN ? AND ? AND nazwa IN ('postac', 'konto') AND ${BEZ_POMINIETYCH} GROUP BY dzien`,
      od,
      doDnia
    )
  )
  for (const r of all<{dzien: number; waluta: string; suma: number}>(
    db,
    `SELECT dzien, waluta, sum(grosze) AS suma FROM zdarzenia WHERE dzien BETWEEN ? AND ? AND nazwa = 'zakup' AND grosze > 0 GROUP BY dzien, waluta`,
    od,
    doDnia
  ))
    out.get(r.dzien)!.wplaty[r.waluta] = r.suma
  if (surowe <= od) return [...out.values()]
  const grupa = GRUPY[kto].map(String)
  for (const r of all<{dzien: number; nazwa: string; co: string; ile: number}>(
    db,
    'SELECT dzien, nazwa, co, ile FROM dni WHERE dzien BETWEEN ? AND ?',
    od,
    Math.min(doDnia, surowe - 1)
  )) {
    const d = out.get(r.dzien)!
    if (r.nazwa === 'goscie' || r.nazwa === 'wizyty' || r.nazwa === 'odslony') {
      if (grupa.includes(r.co)) d[r.nazwa] += r.ile
    } else if (r.nazwa === 'gracze' || r.nazwa === 'sekundy' || r.nazwa === 'sesje') d[r.nazwa] = r.ile
    else if (r.nazwa === 'wplaty') d.wplaty[r.co] = r.ile
    else if (r.nazwa === 'zdarzenie' && r.co === 'postac') d.nowe = r.ile
    else if (r.nazwa === 'zdarzenie' && r.co === 'konto') d.konta = r.ile
  }
  return [...out.values()]
}

export interface Lejek {
  wizyty: number
  goscie: number
  grala: number
  konto: number
  zakup: number
}
/** Ile osób, a nie wizyt, doszło do każdego kroku */
const lejek = (db: DatabaseSync, {od, do: doDnia, kto}: Widok): Lejek =>
  one(
    db,
    `WITH o AS (SELECT ifnull(-osoba, gosc) AS kim, max((wynik & ${WYNIK.grala}) > 0) AS grala, max((wynik & ${WYNIK.konto}) > 0) AS konto,
       max((wynik & ${WYNIK.zakup}) > 0) AS zakup, count(*) AS n FROM wizyty WHERE dzien BETWEEN ? AND ? AND ${wGrupie(kto)} GROUP BY kim)
     SELECT ifnull(sum(n), 0) AS wizyty, count(*) AS goscie, ifnull(sum(grala), 0) AS grala, ifnull(sum(konto), 0) AS konto, ifnull(sum(zakup), 0) AS zakup FROM o`,
    od,
    doDnia
  )

function przeglad(db: DatabaseSync, z: Widok) {
  const dni = z.do - z.od + 1
  const wczesniej = {...z, od: z.od - dni, do: z.od - 1}
  const pierwszy = one<{d: number | null}>(
    db,
    'SELECT min(d) AS d FROM (SELECT min(dzien) AS d FROM dni UNION ALL SELECT min(dzien) FROM wizyty UNION ALL SELECT min(dzien) FROM obecnosc)'
  ).d
  return {
    teraz: sumy(db, z),
    // Porównanie z czasem, kiedy nikt jeszcze nie liczył, pokazałoby wzrost z niczego
    przedtem: pierwszy !== null && pierwszy <= wczesniej.od ? sumy(db, wczesniej) : null,
    pierwszy,
    dni: doby(db, z),
    lejek: lejek(db, z),
    kanaly: kanaly(db, z)
  }
}

// --- Na żywo ---

const OPIS_GOSCIA = 'g.ip, g.kraj, g.pewny, g.urzadzenie, g.przegladarka, g.system, g.bot, g.jezyk'
export interface OpisGoscia {
  ip: string
  kraj: string
  pewny: number
  urzadzenie: string
  przegladarka: string
  system: string
  bot: string
  jezyk: string
}
export interface ZdarzenieWiersz {
  czas: number
  nazwa: string
  gracz: number | null
  co: string
  ile: number
  grosze: number | null
  waluta: string | null
}

interface NaStronieTeraz extends OpisGoscia {
  gosc: number
  start: number
  koniec: number
  strona: string
  strony: number
  kanal: string
  zrodlo: string
  gracz: number | null
}
interface GraTeraz extends Partial<OpisGoscia> {
  gracz: number
  gosc: number | null
  start: number
  poziom_od: number
  poziom_do: number
}

const NA_ZYWO_MS = 5 * 60_000
function naZywo(db: DatabaseSync, {teraz, kto}: {teraz: number; kto: Grupa}) {
  const dzis = dzienZ(teraz)
  return {
    strony: all<NaStronieTeraz>(
      db,
      `SELECT w.gosc, w.start, w.koniec, s.tekst AS strona, w.strony, w.kanal, w.zrodlo, w.gracz, ${OPIS_GOSCIA}
       FROM wizyty w JOIN goscie g ON g.id = w.gosc JOIN sciezki s ON s.id = w.wyjscie
       WHERE w.dzien >= ? AND w.koniec > ? AND ${wGrupie(kto, 'w.kto')} ORDER BY w.koniec DESC LIMIT 60`,
      dzis - 1,
      teraz - NA_ZYWO_MS
    ),
    graja: all<GraTeraz>(
      db,
      `SELECT x.gracz, x.gosc, x.start, x.poziom_od, x.poziom_do, ${OPIS_GOSCIA}
       FROM sesje x LEFT JOIN goscie g ON g.id = x.gosc WHERE x.trwa = 1 ORDER BY x.start DESC LIMIT 200`
    ),
    zdarzenia: all<ZdarzenieWiersz>(
      db,
      `SELECT czas, nazwa, gracz, co, ile, grosze, waluta FROM zdarzenia WHERE dzien >= ? AND nazwa <> 'odmowa' ORDER BY czas DESC LIMIT 40`,
      dzis - 1
    ),
    /** Odsłony w ostatniej godzinie, co minutę */
    minuty: all<{minuta: number; n: number}>(
      db,
      // Liczba z JS wchodzi do SQLite jako ułamkowa, więc bez CAST każda odsłona miałaby własną „minutę”
      `SELECT CAST((? - z.czas) / 60000 AS INTEGER) AS minuta, count(*) AS n FROM zadania z JOIN wizyty w ON w.id = z.wizyta
       WHERE z.dzien >= ? AND z.rodzaj IN (${RODZAJ.strona}, ${RODZAJ.gra}) AND z.czas > ? AND ${wGrupie(kto, 'w.kto')} GROUP BY minuta`,
      teraz,
      dzis - 1,
      teraz - 3_600_000
    ),
    boty: one<{n: number}>(
      db,
      `SELECT count(*) AS n FROM wizyty WHERE dzien >= ? AND koniec > ? AND kto = ${KTO.bot}`,
      dzis - 1,
      teraz - NA_ZYWO_MS
    ).n
  }
}

// --- Odwiedziny ---

export interface SzukajWizyt extends Widok {
  /** Kawałek adresu IP, strony, źródła albo kraju. Zaczęty ukośnikiem szuka wśród wszystkich stron, które ktoś otworzył. */
  szukaj: string
  kanal: string
  strona: number
}
export const NA_STRONIE = 50

export type WizytaWiersz = OpisGoscia & {
  id: number
  gosc: number
  start: number
  koniec: number
  strony: number
  wejscie: string
  wyjscie: string
  kanal: string
  zrodlo: string
  utm_campaign: string | null
  gracz: number | null
  wynik: number
  adres: string
}
const WIZYTA = `w.id, w.gosc, w.start, w.koniec, w.strony, a.tekst AS wejscie, b.tekst AS wyjscie, w.kanal, w.zrodlo, w.utm_campaign,
  w.gracz, w.wynik, w.ip AS adres, ${OPIS_GOSCIA}`
const ZLACZ = 'JOIN goscie g ON g.id = w.gosc JOIN sciezki a ON a.id = w.wejscie JOIN sciezki b ON b.id = w.wyjscie'

function wizyty(db: DatabaseSync, {od, do: doDnia, kto, szukaj, kanal, strona}: SzukajWizyt) {
  const args: SQLInputValue[] = [od, doDnia]
  let gdzie = `w.dzien BETWEEN ? AND ? AND ${wGrupie(kto, 'w.kto')}`
  if (kanal) {
    gdzie += ' AND w.kanal = ?'
    args.push(kanal)
  }
  if (szukaj.startsWith('/')) {
    gdzie += ` AND EXISTS (SELECT 1 FROM zadania z WHERE z.gosc = w.gosc AND z.wizyta = w.id
      AND z.sciezka IN (SELECT id FROM sciezki WHERE instr(lower(tekst), ?) > 0))`
    args.push(szukaj.toLowerCase())
  } else if (szukaj) {
    // instr, a nie LIKE: procent i podkreślnik w tym, czego ktoś szuka, to zwykłe znaki
    gdzie += " AND instr(lower(concat_ws(' ', w.ip, a.tekst, b.tekst, w.zrodlo, g.kraj, g.agent, w.utm_campaign)), ?) > 0"
    args.push(szukaj.toLowerCase())
  }
  return {
    razem: one<{n: number}>(db, `SELECT count(*) AS n FROM wizyty w ${ZLACZ} WHERE ${gdzie}`, ...args).n,
    wizyty: all<WizytaWiersz>(
      db,
      `SELECT ${WIZYTA} FROM wizyty w ${ZLACZ} WHERE ${gdzie} ORDER BY w.start DESC LIMIT ${NA_STRONIE} OFFSET ?`,
      ...args,
      strona * NA_STRONIE
    )
  }
}

export interface Krok {
  czas: number
  /** Co to było: adres, zdarzenie z gry albo to, co wolno wiedzieć po zgodzie */
  skad: 'adres' | 'gra' | 'zgoda' | 'sesja'
  co: string
  opis: string
  status: number | null
  ms: number | null
}

interface GoscWiersz extends OpisGoscia {
  id: number
  agent: string
  naglowki: string | null
  dowod: number
  pominiety: number
  gracz: number | null
  pierwszy: number
  ostatni: number
}

function gosc(db: DatabaseSync, {id}: {id: number}) {
  const g = one<GoscWiersz | undefined>(
    db,
    `SELECT g.id, g.agent, n.tekst AS naglowki, g.dowod, g.pominiety, g.gracz, g.pierwszy, g.ostatni, ${OPIS_GOSCIA}
     FROM goscie g LEFT JOIN naglowki n ON n.id = g.naglowki WHERE g.id = ?`,
    id
  )
  if (!g) return null
  const osoby = all<{id: number; pierwsze_zrodlo: string | null; ostatnie_zrodlo: string | null; pierwszy: number; ostatni: number}>(
    db,
    'SELECT id, pierwsze_zrodlo, ostatnie_zrodlo, pierwszy, ostatni FROM osoby WHERE id IN (SELECT osoba FROM wizyty WHERE gosc = ?)',
    id
  )
  const gracze = all<{gracz: number}>(
    db,
    'SELECT gracz FROM sesje WHERE gosc = ?1 UNION SELECT gracz FROM wizyty WHERE gosc = ?1 AND gracz IS NOT NULL',
    id
  ).map(r => r.gracz)
  return {
    ...g,
    osoby,
    gracze,
    wizyty: all<WizytaWiersz>(db, `SELECT ${WIZYTA} FROM wizyty w ${ZLACZ} WHERE w.gosc = ? ORDER BY w.start DESC LIMIT 100`, id),
    /** Te same wizyty po zgodzie mogą być z innych adresów */
    inne: all<{id: number; ip: string; kraj: string; urzadzenie: string; przegladarka: string; system: string; ostatni: number}>(
      db,
      `SELECT DISTINCT g.id, g.ip, g.kraj, g.urzadzenie, g.przegladarka, g.system, g.ostatni FROM wizyty w JOIN goscie g ON g.id = w.gosc
       WHERE w.osoba IN (SELECT osoba FROM wizyty WHERE gosc = ?1) AND g.id <> ?1 ORDER BY g.ostatni DESC LIMIT 20`,
      id
    ),
    zestawy: all<{tekst: string; n: number; ostatni: number}>(
      db,
      `SELECT n.tekst, count(*) AS n, max(z.czas) AS ostatni FROM zadania z JOIN naglowki n ON n.id = z.naglowki
       WHERE z.gosc = ? GROUP BY z.naglowki ORDER BY ostatni DESC LIMIT 12`,
      id
    ),
    os: kroki(db, id, gracze)
  }
}

const KROKOW = 400
function kroki(db: DatabaseSync, gosc: number, gracze: readonly number[]): Krok[] {
  const adresy = all<Krok>(
    db,
    `SELECT z.czas, 'adres' AS skad, ifnull(z.metoda || ' ', '') || s.tekst || iif(z.zapytanie IS NULL, '', '?' || z.zapytanie) AS co,
       ifnull(z.odsylacz, '') AS opis, z.status, z.ms FROM zadania z JOIN sciezki s ON s.id = z.sciezka WHERE z.gosc = ? ORDER BY z.czas DESC LIMIT ${KROKOW}`,
    gosc
  )
  const slady = all<Krok>(
    db,
    `SELECT b.czas, 'zgoda' AS skad, b.rodzaj AS co,
       s.tekst || iif(b.co IS NULL, '', ' · ' || b.co) || iif(b.cel IS NULL, '', ' → ' || b.cel) || iif(b.ile IS NULL, '', printf(' (%.10g)', round(b.ile, 2))) AS opis,
       NULL AS status, NULL AS ms
     FROM zachowania b JOIN sciezki s ON s.id = b.sciezka WHERE b.wizyta IN (SELECT id FROM wizyty WHERE gosc = ?) ORDER BY b.czas DESC LIMIT ${KROKOW}`,
    gosc
  )
  const zGry = gracze.flatMap(id => krokiGracza(db, id))
  return [...adresy, ...slady, ...zGry].sort((a, b) => b.czas - a.czas).slice(0, KROKOW)
}

const krokiGracza = (db: DatabaseSync, gracz: number): Krok[] => [
  ...all<Krok>(
    db,
    `SELECT czas, 'gra' AS skad, nazwa AS co, co || iif(ile = 1, '', ' × ' || ile) || iif(grosze > 0, ' · ' || grosze || ' ' || waluta, '') AS opis,
       NULL AS status, NULL AS ms FROM zdarzenia WHERE gracz = ? ORDER BY czas DESC LIMIT ${KROKOW}`,
    gracz
  ),
  ...all<Krok>(
    db,
    `SELECT start AS czas, 'sesja' AS skad, 'wejscie' AS co, 'poziom ' || poziom_od AS opis, NULL AS status, NULL AS ms FROM sesje
     WHERE gracz = ?1 UNION ALL SELECT koniec, 'sesja', 'wyjscie', ifnull(powod, '') || ' · poziom ' || poziom_do, NULL, NULL
     FROM sesje WHERE gracz = ?1 AND trwa = 0 ORDER BY czas DESC LIMIT 200`,
    gracz
  )
]

// --- Źródła ---

export interface ZrodloWiersz {
  co: string
  goscie: number
  wizyty: number
  grala: number
  postac: number
  konto: number
  zakup: number
}
const grupuj = (db: DatabaseSync, {od, do: doDnia, kto}: Widok, kolumna: string, gdzie = '1', ile = 40): ZrodloWiersz[] =>
  all(
    db,
    `SELECT ${kolumna} AS co, ${GOSCIE} AS goscie, count(*) AS wizyty, ${BYLO(WYNIK.grala)} AS grala, ${BYLO(WYNIK.postac)} AS postac,
       ${BYLO(WYNIK.konto)} AS konto, ${BYLO(WYNIK.zakup)} AS zakup
     FROM wizyty WHERE dzien BETWEEN ? AND ? AND ${wGrupie(kto)} AND ${gdzie} GROUP BY co ORDER BY goscie DESC, wizyty DESC, co LIMIT ${ile}`,
    od,
    doDnia
  )
const kanaly = (db: DatabaseSync, z: Widok): ZrodloWiersz[] => grupuj(db, z, 'kanal')

function zrodla(db: DatabaseSync, z: Widok) {
  return {
    kanaly: kanaly(db, z),
    strony: grupuj(db, z, 'zrodlo', "zrodlo <> ''"),
    odsylacze: grupuj(db, z, 'odsylacz', "odsylacz IS NOT NULL AND odsylacz NOT LIKE '/%'"),
    kampanie: grupuj(
      db,
      z,
      "ifnull(utm_source, '–') || ' / ' || ifnull(utm_medium, '–') || ' / ' || ifnull(utm_campaign, '–') || iif(utm_content IS NULL, '', ' / ' || utm_content)",
      '(utm_source IS NOT NULL OR utm_campaign IS NOT NULL)'
    ),
    wejscia: grupuj(db, z, '(SELECT tekst FROM sciezki WHERE id = wejscie)'),
    kliki: grupuj(db, z, "substr(klik, 1, instr(klik, '=') - 1)", 'klik IS NOT NULL'),
    kraje: grupuj(db, z, '(SELECT kraj FROM goscie WHERE id = gosc)'),
    /** Skąd przyszli ci, którzy założyli postać w tym czasie, i ilu z nich kiedykolwiek zapłaciło */
    gracze: all<{kanal: string; zrodlo: string; gracze: number; drugi: number; placi: number}>(
      db,
      `SELECT kanal, zrodlo, count(*) AS gracze,
         sum((SELECT count(*) FROM obecnosc o WHERE o.gracz = gracze.id) > 1) AS drugi,
         sum(EXISTS (SELECT 1 FROM zdarzenia e WHERE e.gracz = gracze.id AND e.nazwa = 'zakup')) AS placi
       FROM gracze WHERE nowy = 1 AND dzien BETWEEN ? AND ? AND id NOT IN (SELECT CAST(wartosc AS INTEGER) FROM wykluczenia WHERE rodzaj = 'gracz')
       GROUP BY kanal, zrodlo ORDER BY gracze DESC LIMIT 40`,
      z.od,
      z.do
    )
  }
}

// --- Strony ---

export interface StronaWiersz {
  sciezka: string
  odslony: number
  goscie: number
  wejscia: number
  wyjscia: number
  /** Średnie z tych, którzy się zgodzili; `pomiary` mówi, z ilu */
  czas: number | null
  przewijanie: number | null
  pomiary: number
}

function strony(db: DatabaseSync, {od, do: doDnia, kto}: Widok) {
  const grupa = wGrupie(kto, 'w.kto')
  const ostatnie = <T>(sql: string): T[] => all<T>(db, sql, od, doDnia)
  return {
    strony: all<StronaWiersz>(
      db,
      `WITH v AS (SELECT z.sciezka, count(*) AS odslony, count(DISTINCT ifnull(-w.osoba, w.gosc)) AS goscie
           FROM zadania z JOIN wizyty w ON w.id = z.wizyta
           WHERE z.dzien BETWEEN ?1 AND ?2 AND z.rodzaj IN (${RODZAJ.strona}, ${RODZAJ.gra}) AND ${grupa} GROUP BY z.sciezka),
         a AS (SELECT wejscie AS s, count(*) AS n FROM wizyty w WHERE dzien BETWEEN ?1 AND ?2 AND ${grupa} GROUP BY s),
         b AS (SELECT wyjscie AS s, count(*) AS n FROM wizyty w WHERE dzien BETWEEN ?1 AND ?2 AND ${grupa} GROUP BY s),
         -- Przeglądarka dosyła czas po kawałku, przy każdym schowaniu karty, więc najpierw suma z jednej wizyty, a potem średnia
         jedna AS (SELECT sciezka AS s, sum(iif(rodzaj = 'czas', ile, NULL)) AS czas, max(iif(rodzaj = 'przewijanie', ile, NULL)) AS przewijanie
           FROM zachowania WHERE dzien BETWEEN ?1 AND ?2 AND rodzaj IN ('czas', 'przewijanie') AND wgrze = 0 GROUP BY sciezka, osoba, wizyta),
         c AS (SELECT s, avg(czas) AS czas, avg(przewijanie) AS przewijanie, count(czas) AS pomiary FROM jedna GROUP BY s)
       SELECT t.tekst AS sciezka, v.odslony, v.goscie, ifnull(a.n, 0) AS wejscia, ifnull(b.n, 0) AS wyjscia, c.czas, c.przewijanie, ifnull(c.pomiary, 0) AS pomiary
       FROM v JOIN sciezki t ON t.id = v.sciezka LEFT JOIN a ON a.s = v.sciezka LEFT JOIN b ON b.s = v.sciezka LEFT JOIN c ON c.s = v.sciezka
       ORDER BY v.odslony DESC, sciezka LIMIT 200`,
      od,
      doDnia
    ),
    wgrze: ostatnie<{sciezka: string; n: number}>(
      `SELECT s.tekst AS sciezka, count(*) AS n FROM zadania z JOIN sciezki s ON s.id = z.sciezka
       WHERE z.dzien BETWEEN ? AND ? AND z.rodzaj = ${RODZAJ.wgrze} GROUP BY z.sciezka ORDER BY n DESC LIMIT 30`
    ),
    kliki: ostatnie<{sciezka: string; co: string; cel: string | null; n: number; osoby: number}>(
      `SELECT s.tekst AS sciezka, b.co, b.cel, count(*) AS n, count(DISTINCT b.osoba) AS osoby FROM zachowania b JOIN sciezki s ON s.id = b.sciezka
       WHERE b.dzien BETWEEN ? AND ? AND b.rodzaj = 'klik' GROUP BY b.sciezka, b.co, b.cel ORDER BY n DESC LIMIT 60`
    ),
    szukania: ostatnie<{co: string; n: number; wyniki: number | null}>(
      `SELECT co, count(*) AS n, round(avg(ile)) AS wyniki FROM zachowania
       WHERE dzien BETWEEN ? AND ? AND rodzaj = 'szukanie' GROUP BY co ORDER BY n DESC LIMIT 60`
    ),
    braki: all<{sciezka: string; n: number; goscie: number; skad: string | null}>(
      db,
      `SELECT s.tekst AS sciezka, count(*) AS n, count(DISTINCT z.gosc) AS goscie, max(z.odsylacz) AS skad
       FROM zadania z JOIN sciezki s ON s.id = z.sciezka JOIN wizyty w ON w.id = z.wizyta
       WHERE z.dzien BETWEEN ? AND ? AND z.rodzaj = ${RODZAJ.brak} AND ${grupa} GROUP BY z.sciezka ORDER BY n DESC LIMIT 60`,
      od,
      doDnia
    ),
    zgodni: one<{n: number}>(db, 'SELECT count(DISTINCT osoba) AS n FROM zachowania WHERE dzien BETWEEN ? AND ?', od, doDnia).n
  }
}

// --- Gracze ---

/** Dla każdej postaci to, czego nie wie sam świat */
function gracze(db: DatabaseSync) {
  return all<{gracz: number; sesje: number; sekundy: number; dni: number; kanal: string | null; zrodlo: string | null}>(
    db,
    `SELECT o.gracz, sum(o.sesje) AS sesje, sum(o.sekundy) AS sekundy, count(*) AS dni, max(g.kanal) AS kanal, max(g.zrodlo) AS zrodlo
     FROM obecnosc o LEFT JOIN gracze g ON g.id = o.gracz GROUP BY o.gracz`
  )
}

function gracz(db: DatabaseSync, {id}: {id: number}) {
  return {
    skad: one<{dzien: number; nowy: number; kanal: string; zrodlo: string; kampania: string | null; wejscie: string | null} | undefined>(
      db,
      'SELECT g.dzien, g.nowy, g.kanal, g.zrodlo, g.kampania, s.tekst AS wejscie FROM gracze g LEFT JOIN sciezki s ON s.id = g.wejscie WHERE g.id = ?',
      id
    ),
    dni: all<{dzien: number; sekundy: number; sesje: number; poziom: number}>(
      db,
      'SELECT dzien, sekundy, sesje, poziom FROM obecnosc WHERE gracz = ? ORDER BY dzien DESC LIMIT 60',
      id
    ),
    sesje: all<{
      id: number
      gosc: number | null
      start: number
      koniec: number
      trwa: number
      powod: string | null
      wersja: string
      poziom_od: number
      poziom_do: number
      ip: string | null
      kraj: string | null
      urzadzenie: string | null
      przegladarka: string | null
      system: string | null
    }>(
      db,
      `SELECT x.id, x.gosc, x.start, x.koniec, x.trwa, x.powod, x.wersja, x.poziom_od, x.poziom_do, ifnull(w.ip, g.ip) AS ip, g.kraj, g.urzadzenie, g.przegladarka, g.system
       FROM sesje x LEFT JOIN goscie g ON g.id = x.gosc LEFT JOIN wizyty w ON w.id = x.wizyta WHERE x.gracz = ? ORDER BY x.start DESC LIMIT 100`,
      id
    ),
    cele: all<{co: string; czas: number; ile: number}>(
      db,
      "SELECT co, czas, ile FROM zdarzenia WHERE gracz = ? AND nazwa = 'cel' ORDER BY czas",
      id
    ),
    os: krokiGracza(db, id)
      .sort((a, b) => b.czas - a.czas)
      .slice(0, KROKOW),
    pominiety: !!db.prepare("SELECT 1 FROM wykluczenia WHERE rodzaj = 'gracz' AND wartosc = ?").get(String(id))
  }
}

// --- Gra ---

export const POWROTY = [1, 3, 7, 14, 30] as const
export interface Kohorta {
  dzien: number
  nowych: number
  /** Ilu wróciło po tylu dniach; null, gdy tyle dni jeszcze nie minęło */
  wrocilo: (number | null)[]
}

function gra(db: DatabaseSync, {od, do: doDnia, dzis}: Zakres & {dzis: number}) {
  const nowi = `SELECT id, dzien FROM gracze WHERE nowy = 1 AND dzien BETWEEN ?1 AND ?2
    AND id NOT IN (SELECT CAST(wartosc AS INTEGER) FROM wykluczenia WHERE rodzaj = 'gracz')`
  const zakres = <T>(sql: string): T[] => all<T>(db, sql, od, doDnia)
  const powroty = zakres<{dzien: number; nowych: number; d1: number; d3: number; d7: number; d14: number; d30: number}>(
    `WITH n AS (${nowi}) SELECT n.dzien, count(*) AS nowych, ${POWROTY.map(
      d => `sum(EXISTS (SELECT 1 FROM obecnosc o WHERE o.dzien = n.dzien + ${d} AND o.gracz = n.id)) AS d${d}`
    ).join(', ')} FROM n GROUP BY n.dzien ORDER BY n.dzien`
  )
  return {
    nowych: one<{n: number}>(db, `SELECT count(*) AS n FROM (${nowi})`, od, doDnia).n,
    /** `sekundy`: po ilu sekundach gry połowa była już za tym celem */
    cele: zakres<{co: string; gracze: number; sekundy: number}>(
      `SELECT e.co, count(DISTINCT e.gracz) AS gracze, median(e.ile) AS sekundy FROM zdarzenia e JOIN (${nowi}) n ON n.id = e.gracz
       WHERE e.nazwa = 'cel' GROUP BY e.co`
    ),
    pierwsze: zakres<{co: string; gracze: number; minuty: number}>(
      `SELECT e.co, count(DISTINCT e.gracz) AS gracze, median((e.czas - p.czas) / 60000.0) AS minuty FROM zdarzenia e JOIN (${nowi}) n ON n.id = e.gracz
       JOIN zdarzenia p ON p.gracz = e.gracz AND p.nazwa = 'postac' WHERE e.nazwa = 'pierwszy' GROUP BY e.co ORDER BY gracze DESC`
    ),
    kohorty: powroty.map(({dzien, nowych, ...r}): Kohorta => {
      return {dzien, nowych, wrocilo: POWROTY.map(d => (dzien + d > dzis ? null : r[`d${d}`]))}
    }),
    /** Ilu różnych graczy w tej dobie, w ostatnich siedmiu i w ostatnich trzydziestu */
    aktywni: aktywni(db, od, doDnia),
    sesje: zakres<{przedzial: number; n: number}>(
      `SELECT CASE WHEN m < 1 THEN 0 WHEN m < 5 THEN 1 WHEN m < 15 THEN 2 WHEN m < 30 THEN 3 WHEN m < 60 THEN 4 WHEN m < 120 THEN 5 ELSE 6 END AS przedzial,
         count(*) AS n FROM (SELECT (koniec - start) / 60000.0 AS m FROM sesje WHERE dzien BETWEEN ? AND ? AND ${BEZ_POMINIETYCH}) GROUP BY przedzial`
    ),
    sesja: one<{mediana: number | null; n: number}>(
      db,
      `SELECT median((koniec - start) / 1000.0) AS mediana, count(*) AS n FROM sesje WHERE dzien BETWEEN ? AND ? AND ${BEZ_POMINIETYCH}`,
      od,
      doDnia
    ),
    wyjscia: zakres<{powod: string; n: number}>(
      `SELECT powod, count(*) AS n FROM sesje WHERE dzien BETWEEN ? AND ? AND trwa = 0 AND ${BEZ_POMINIETYCH} GROUP BY powod ORDER BY n DESC`
    ),
    rzeczy: zakres<{nazwa: string; co: string; n: number; gracze: number}>(
      `SELECT nazwa, co, sum(ile) AS n, count(DISTINCT gracz) AS gracze FROM zdarzenia
       WHERE dzien BETWEEN ? AND ? AND nazwa IN ('zbudowano', 'kupiono', 'ulepszono', 'misja', 'kraksa') AND ${BEZ_POMINIETYCH}
       GROUP BY nazwa, co ORDER BY n DESC`
    ),
    odmowy: zakres<{co: string; n: number; gracze: number}>(
      `SELECT co, sum(ile) AS n, count(DISTINCT gracz) AS gracze FROM zdarzenia
       WHERE dzien BETWEEN ? AND ? AND nazwa = 'odmowa' AND ${BEZ_POMINIETYCH} GROUP BY co ORDER BY gracze DESC, n DESC LIMIT 60`
    ),
    panele: zakres<{co: string; n: number; osoby: number; sekundy: number}>(
      `SELECT co, count(*) AS n, count(DISTINCT osoba) AS osoby, median(ile) AS sekundy FROM zachowania
       WHERE dzien BETWEEN ? AND ? AND rodzaj = 'panel' GROUP BY co ORDER BY n DESC LIMIT 60`
    ),
    objasnienia: zakres<{co: string; n: number; od_razu: number; sekundy: number}>(
      `SELECT co, count(*) AS n, sum(ile < 3) AS od_razu, median(ile) AS sekundy FROM zachowania
       WHERE dzien BETWEEN ? AND ? AND rodzaj = 'objasnienie' GROUP BY co ORDER BY n DESC LIMIT 40`
    ),
    liczby: zakres<{nazwa: string; n: number; gracze: number}>(
      `SELECT nazwa, sum(ile) AS n, count(DISTINCT gracz) AS gracze FROM zdarzenia
       WHERE dzien BETWEEN ? AND ? AND nazwa IN ('czat', 'sms') AND ${BEZ_POMINIETYCH} GROUP BY nazwa`
    ),
    online: online(db, od, doDnia)
  }
}

const aktywni = (db: DatabaseSync, od: number, doDnia: number): {dzien: number; dau: number; wau: number; mau: number}[] => {
  const byli = new Map<number, number[]>()
  for (const r of all<{dzien: number; gracz: number}>(
    db,
    `SELECT dzien, gracz FROM obecnosc WHERE dzien BETWEEN ? AND ? AND ${BEZ_POMINIETYCH}`,
    od - 29,
    doDnia
  ))
    byli.set(r.dzien, [...(byli.get(r.dzien) ?? []), r.gracz])
  const ilu = (dzien: number, dni: number): number => {
    const kto = new Set<number>()
    for (let d = dzien - dni + 1; d <= dzien; d++) for (const g of byli.get(d) ?? []) kto.add(g)
    return kto.size
  }
  return Array.from({length: doDnia - od + 1}, (_, i) => od + i).map(dzien => ({
    dzien,
    dau: byli.get(dzien)?.length ?? 0,
    wau: ilu(dzien, 7),
    mau: ilu(dzien, 30)
  }))
}

/** Najwięcej grających naraz: z krótkiego zakresu co godzinę, z długiego co dobę. `kiedy` to początek godziny albo numer doby. */
function online(db: DatabaseSync, od: number, doDnia: number): {godziny: boolean; punkty: {kiedy: number; n: number}[]} {
  const godziny = doDnia - od < 8
  return {
    godziny,
    punkty: all(
      db,
      godziny
        ? 'SELECT kubelek / 12 * 3600000 AS kiedy, max(online) AS n FROM zdrowie WHERE dzien BETWEEN ? AND ? GROUP BY kubelek / 12 ORDER BY kiedy'
        : 'SELECT dzien AS kiedy, max(online) AS n FROM zdrowie WHERE dzien BETWEEN ? AND ? GROUP BY dzien ORDER BY kiedy',
      od,
      doDnia
    )
  }
}

// --- Technika ---

export interface ZdrowiePunkt {
  kiedy: number
  takt: number
  p99: number
  najgorszy: number
  opoznienie: number
  pamiec: number
  sterta: number
  cpu: number
  zgubione: number
}

function technika(db: DatabaseSync, {od, do: doDnia, kto}: Widok) {
  const zakres = <T>(sql: string): T[] => all<T>(db, sql, od, doDnia)
  const grupa = wGrupie(kto, 'w.kto')
  const ilu = (kolumna: string): {co: string; goscie: number; wizyty: number}[] =>
    zakres(
      `SELECT ${kolumna} AS co, count(DISTINCT w.gosc) AS goscie, count(*) AS wizyty FROM wizyty w JOIN goscie g ON g.id = w.gosc
       WHERE w.dzien BETWEEN ? AND ? AND ${grupa} GROUP BY co ORDER BY goscie DESC, co LIMIT 30`
    )
  // Najwyżej około 300 punktów, bo więcej i tak nie zmieści się na ekranie
  // Dobę liczy się po numerze dnia, bo o północy w Warszawie numer pomiaru nie dzieli się przez całą dobę
  const coIle = doDnia - od < 2 ? 'kubelek' : doDnia - od < 8 ? 'kubelek / 12' : 'dzien'
  return {
    bledy: zakres<{
      id: number
      gdzie: string
      tekst: string
      stos: string
      sciezka: string
      przegladarka: string
      wersja: string
      pierwszy: number
      ostatni: number
      n: number
    }>(
      `SELECT b.id, b.gdzie, b.tekst, b.stos, b.sciezka, b.przegladarka, b.wersja, b.pierwszy, b.ostatni, sum(d.ile) AS n
       FROM bledy_dni d JOIN bledy b ON b.id = d.blad WHERE d.dzien BETWEEN ? AND ? GROUP BY b.id ORDER BY n DESC LIMIT 50`
    ),
    vitals: zakres<{wgrze: number; co: string; p75: number; n: number}>(
      `SELECT wgrze, co, percentile_cont(ile, 0.75) AS p75, count(*) AS n FROM zachowania
       WHERE dzien BETWEEN ? AND ? AND rodzaj = 'vital' GROUP BY wgrze, co`
    ),
    klatki: zakres<{co: string; polowa: number; slabe: number; n: number; osoby: number}>(
      `SELECT co, median(ile) AS polowa, percentile_cont(ile, 0.1) AS slabe, count(*) AS n, count(DISTINCT osoba) AS osoby FROM zachowania
       WHERE dzien BETWEEN ? AND ? AND rodzaj = 'klatki' GROUP BY co ORDER BY n DESC`
    ),
    ekrany: zakres<{co: string; osoby: number}>(
      `SELECT co, count(DISTINCT osoba) AS osoby FROM zachowania WHERE dzien BETWEEN ? AND ? AND rodzaj = 'ekran' GROUP BY co ORDER BY osoby DESC LIMIT 30`
    ),
    przegladarki: ilu('g.przegladarka'),
    urzadzenia: ilu('g.urzadzenie'),
    systemy: ilu('g.system'),
    jezyki: ilu("iif(g.jezyk = '', '–', g.jezyk)"),
    api: zakres<{sciezka: string; metoda: string; n: number; polowa: number; p95: number; zle: number}>(
      `SELECT s.tekst AS sciezka, ifnull(z.metoda, 'GET') AS metoda, count(*) AS n, median(z.ms) AS polowa, percentile_cont(z.ms, 0.95) AS p95,
         sum(z.status >= 500) AS zle FROM zadania z JOIN sciezki s ON s.id = z.sciezka
       WHERE z.dzien BETWEEN ? AND ? AND z.rodzaj = ${RODZAJ.api} GROUP BY z.sciezka, z.metoda ORDER BY p95 DESC LIMIT 40`
    ),
    boty: zakres<{bot: string; goscie: number; zadania: number; ostatni: number}>(
      `SELECT g.bot, count(DISTINCT g.id) AS goscie, count(*) AS zadania, max(z.czas) AS ostatni FROM zadania z JOIN goscie g ON g.id = z.gosc
       WHERE z.dzien BETWEEN ? AND ? AND g.bot <> '' GROUP BY g.bot ORDER BY zadania DESC LIMIT 60`
    ),
    zdrowie: all<ZdrowiePunkt>(
      db,
      `SELECT min(kubelek) * 300000 AS kiedy, avg(takt) AS takt, max(p99) AS p99, max(najgorszy) AS najgorszy, max(opoznienie) AS opoznienie,
         max(pamiec) AS pamiec, max(sterta) AS sterta, avg(cpu) AS cpu, sum(zgubione) AS zgubione
       FROM zdrowie WHERE dzien BETWEEN ? AND ? GROUP BY ${coIle} ORDER BY kiedy`,
      od,
      doDnia
    )
  }
}

// --- Zgody ---

function zgody(db: DatabaseSync, {od, do: doDnia, teraz}: Zakres & {teraz: number}) {
  return {
    dni: all<{dzien: number; tak: number; nie: number}>(
      db,
      'SELECT dzien, sum(statystyki = 1) AS tak, sum(statystyki = 0) AS nie FROM zgody WHERE dzien BETWEEN ? AND ? GROUP BY dzien ORDER BY dzien',
      od,
      doDnia
    ),
    sposoby: all<{jak: string; gdzie: string; n: number; tak: number; reklamy: number}>(
      db,
      `SELECT jak, gdzie, count(*) AS n, sum(statystyki = 1) AS tak, sum(ifnull(reklamy, 0)) AS reklamy FROM zgody
       WHERE dzien BETWEEN ? AND ? GROUP BY jak, gdzie ORDER BY n DESC`,
      od,
      doDnia
    ),
    wazne: one<{n: number}>(db, 'SELECT count(*) AS n FROM osoby WHERE zgoda_do > ?', teraz).n,
    dziennik: all<{
      czas: number
      slad: string | null
      statystyki: number
      reklamy: number | null
      jak: string
      gdzie: string
      jezyk: string
      wersja: number
      gpc: number
      urzadzenie: string
      kraj: string
    }>(
      db,
      `SELECT czas, slad, statystyki, reklamy, jak, gdzie, jezyk, wersja, gpc, urzadzenie, kraj FROM zgody
       WHERE dzien BETWEEN ? AND ? ORDER BY czas DESC LIMIT 1000`,
      od,
      doDnia
    )
  }
}

// --- Sprzedaż ---

/** Kolejne kroki, od chęci po pieniądze; nazwy nadaje krokSprzedazy() w sprzedaz.ts */
const KROKI_SPRZEDAZY = ['bez-konta', 'kasa', 'zamowienie', 'porzucone', 'zakup', 'zwrot', 'spor', 'bilet'] as const
export type KrokSprzedazy = (typeof KROKI_SPRZEDAZY)[number]

/** `proba`: kasa na kluczach próbnych, więc liczą się tylko próby, a przy prawdziwej tylko prawdziwe kroki */
function sprzedaz(db: DatabaseSync, {od, do: doDnia, proba}: Zakres & {proba: boolean}) {
  const koncowka = proba ? '-probny' : ''
  const nazwy = KROKI_SPRZEDAZY.map(n => `'${n}${koncowka}'`).join(', ')
  const bez = (nazwa: string): KrokSprzedazy => (proba ? nazwa.slice(0, -koncowka.length) : nazwa) as KrokSprzedazy
  const pieniadze = `dzien BETWEEN ? AND ? AND nazwa IN ('zakup${koncowka}', 'zwrot${koncowka}') AND grosze > 0`
  return {
    kroki: all<{nazwa: string; co: string; razy: number; ile: number; gracze: number}>(
      db,
      `SELECT nazwa, co, count(*) AS razy, sum(ile) AS ile, count(DISTINCT gracz) AS gracze FROM zdarzenia
       WHERE dzien BETWEEN ? AND ? AND nazwa IN (${nazwy}) GROUP BY nazwa, co ORDER BY razy DESC, co`,
      od,
      doDnia
    ).map(w => ({...w, nazwa: bez(w.nazwa)})),
    /** Ilu ludzi w ogóle chciało: kto najpierw zakładał konto, a potem otworzył kasę, liczy się raz */
    chetni: all<{co: string; gracze: number}>(
      db,
      `SELECT co, count(DISTINCT gracz) AS gracze FROM zdarzenia
       WHERE dzien BETWEEN ? AND ? AND nazwa IN ('bez-konta${koncowka}', 'kasa${koncowka}') GROUP BY co`,
      od,
      doDnia
    ),
    kwoty: all<{nazwa: string; co: string; waluta: string; suma: number}>(
      db,
      `SELECT nazwa, co, waluta, sum(grosze) AS suma FROM zdarzenia WHERE ${pieniadze} GROUP BY nazwa, co, waluta`,
      od,
      doDnia
    ).map(w => ({...w, nazwa: bez(w.nazwa)})),
    dni: all<{dzien: number; n: number; odnowienia: number}>(
      db,
      `SELECT dzien, count(*) AS n, sum(co = 'bilet-dalej') AS odnowienia FROM zdarzenia
       WHERE dzien BETWEEN ? AND ? AND nazwa = 'zakup${koncowka}' GROUP BY dzien`,
      od,
      doDnia
    ),
    /** Przy czym ludzie klikają drogę do biletu; wiadomo to tylko od tych, którzy zgodzili się na statystyki */
    kusi: all<{rzecz: string; n: number; osoby: number}>(
      db,
      `SELECT substr(cel, 7) AS rzecz, count(*) AS n, count(DISTINCT osoba) AS osoby FROM zachowania
       WHERE dzien BETWEEN ? AND ? AND rodzaj = 'klik' AND wgrze = 1 AND cel GLOB 'bilet:*' GROUP BY cel ORDER BY n DESC LIMIT 60`,
      od,
      doDnia
    )
  }
}

// --- Ustawienia ---

function ustawienia(db: DatabaseSync) {
  const ustawione = new Map(all<{nazwa: string; ile: number}>(db, 'SELECT nazwa, ile FROM ustawienia').map(r => [r.nazwa, r.ile]))
  const wartosci = Object.entries(USTAWIENIA).map(([co, u]) => [co, ustawione.get(co) ?? u.start] as const)
  const miejsce = one<{razem: number; wolne: number}>(
    db,
    'SELECT c.page_count * s.page_size AS razem, f.freelist_count * s.page_size AS wolne FROM pragma_page_count c, pragma_freelist_count f, pragma_page_size s'
  )
  const tabele = ['zadania', 'wizyty', 'goscie', 'sesje', 'zdarzenia', 'zachowania', 'osoby', 'zgody', 'bledy', 'zdrowie', 'dni']
  const bajty = new Map(
    all<{tabela: string; bajty: number}>(
      db,
      `SELECT m.tbl_name AS tabela, sum(d.pgsize) AS bajty FROM dbstat d JOIN sqlite_schema m ON m.name = d.name WHERE d.aggregate = TRUE GROUP BY m.tbl_name`
    ).map(r => [r.tabela, r.bajty])
  )
  const dniowe = new Set(['zadania', 'wizyty', 'sesje', 'zdarzenia', 'zachowania', 'zgody', 'zdrowie', 'dni'])
  return {
    wartosci: Object.fromEntries(wartosci) as Record<Ustawienie, number>,
    miejsce,
    tabele: tabele.map(tabela => ({
      tabela,
      wiersze: one<{n: number}>(db, `SELECT count(*) AS n FROM ${tabela}`).n,
      bajty: bajty.get(tabela) ?? 0,
      od: dniowe.has(tabela) ? odKiedy(one<{d: number | null}>(db, `SELECT min(dzien) AS d FROM ${tabela}`).d) : null
    })),
    wykluczenia: all<{rodzaj: Wykluczenie; wartosc: string; czas: number; opis: string | null}>(
      db,
      `SELECT v.rodzaj, v.wartosc, v.czas,
         (SELECT g.ip || ', ' || g.urzadzenie || ', ' || g.przegladarka FROM goscie g WHERE v.rodzaj = 'gosc' AND g.id = CAST(v.wartosc AS INTEGER)) AS opis
       FROM wykluczenia v ORDER BY v.czas DESC`
    ),
    krajeZPliku: one<{n: number}>(db, 'SELECT count(*) AS n FROM goscie WHERE pewny = 1').n
  }
}
const odKiedy = (dzien: number | null): string | null => (dzien === null ? null : data(dzien))

export const RAPORTY = {przeglad, naZywo, wizyty, gosc, zrodla, strony, gracze, gracz, gra, technika, zgody, sprzedaz, ustawienia}
export type Raporty = {
  [K in keyof typeof RAPORTY]: {args: Parameters<(typeof RAPORTY)[K]>[1]; wynik: ReturnType<(typeof RAPORTY)[K]>}
}

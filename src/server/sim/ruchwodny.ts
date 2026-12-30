import {statekType, type StatekType} from '../../shared/catalog/statki.ts'
import {chunkAt, distance, type Point} from '../../shared/geo.ts'
import {drogaHamowania, gdzie, type Rejs, pozaNa, Tor, TYLEM, type Zwrot} from '../../shared/rejs.ts'
import {hullGap, type Pose, seaAt, type SeaView, touches} from '../../shared/zegluga.ts'
import {raised} from '../../shared/zwodzone.ts'
import type {Game} from '../game.ts'
import type {Bridge, Statek} from '../types.ts'
import {podniesRampe, rampaZajeta} from './poklad.ts'
import {afloat, armadaOf, idle, LONGEST, mooringNear, placeStatek, showStatek, tow} from './statki.ts'
import {
  type Brak,
  type Droga,
  type Miejsce,
  komorka,
  komorkiPod,
  miejscePrzy,
  redaBlisko,
  pytaniaOf,
  type Woda,
  type Wynik,
  wytycz,
  zawada
} from './torwodny.ts'

/**
 * Ruch statków z kapitanem. Każdy zajmuje wodę przed sobą aż do miejsca, w którym może stanąć i nikomu nie zagrodzi drogi,
 * więc dwa statki nigdy nie czekają na siebie nawzajem w wąskim gardle. Miejsce statku wynika z zegara (shared/rejs.ts),
 * dlatego sąsiedzi dostają wiadomość tylko wtedy, gdy rusza, staje albo rusza znowu.
 */

/** Brzeg, do którego dobijają statki: pierwsze pole wody i kierunek lądu */
export interface Przystan extends Point {
  id: number
  lx: number
  ly: number
}

/** Co tyle pól trasa ma swój spis pól pod kadłubem */
const KROK = 0.5
/** Tyle kroków do przodu statek zajmuje wodę z zapasem */
const ZAPAS = 36
/** Statek, który nie jest na kursie, dostaje tyle na zejście z drogi, a potem przychodzi holownik */
const CIERPLIWOSC_MS = 25_000
/** Kto stoi tak długo i jeszcze komuś zagradza drogę, tego holownik odprowadza na redę */
const KLINCZ_MS = 20_000
/** A z redy po tylu milisekundach wprowadza go do wolnej przystani, najdalej z tylu pól */
const NA_REDZIE_MS = 12_000
const HOL = 110
/** Tyle wody musi zostać między burtami */
const ODSTEP = 0.15
/** Trasa, której nikt nie używa, po tym czasie wypada z pamięci */
const PAMIEC_MS = 15 * 60_000
const NIE_DA_SIE_MS = 60_000
/** Tyle milisekund wolno liczyć trasy w jednym takcie, a tyle, gdy czeka ich naraz dużo, na przykład po starcie serwera */
const NA_TAKT = 1.5
const W_TLOKU = 4
const TLOK = 20
/** Zwodzony zaczyna się podnosić na tyle sekund przed statkiem */
const DZWONEK_S = 13

/** Trasa jednego rodzaju statku w jedną stronę, razem ze sposobem odbicia od brzegu */
interface Szlak {
  tor: Tor
  droga: Droga
  zwroty?: Rejs['zwroty']
  /** Pola pod kadłubem krok za krokiem, razem w jednej tablicy, bo jest ich milion; krok `i` zaczyna się od `kroki[i]` */
  pod: Int32Array
  kroki: Uint32Array
  /** Kierunek, w którym się przez nie płynie */
  kier: Uint8Array
  /** Czy wolno tu stanąć, nie zagradzając innym; liczone od nowa, gdy przybędzie tras */
  wolno: Int8Array
  wersja: number
  uzyty: number
}

/** Dwie strony tej samej drogi liczą się razem */
interface Uzycie {
  szlak: Szlak
  kier: number
}

interface Para {
  type: StatekType
  wynik: [Wynik, Wynik] | null
  praca: Generator<void, void> | null
  /** Gotowe dopiero wtedy, gdy ktoś naprawdę ma tędy pływać; samo pytanie o drogę nikomu nie zagradza wody */
  szlaki: Map<string, Szlak> | null
  od: number
  uzyta: number
}

export interface Kurs {
  s: Statek
  type: StatekType
  /** Przystań, przy której stoi; null = płynie albo kotwiczy na wodzie */
  przy: number | null
  /** Dokąd płynie */
  cel: number | null
  szlak: Szlak | null
  rejs: Rejs | null
  /** Do którego kroku trasy woda jest zajęta */
  wziete: number
  zajete: Set<number>
  /** Od kiedy stoi i na który statek czeka */
  stoi: number | null
  czekaNa: number | null
  /** Nie ma drogi do następnej przystani */
  brak: boolean
  /** Zwodzony, przed którym stoi */
  most: number | null
  /** Od kiedy zawadza mu statek spoza kursu i który */
  zawada: number | null
  obcy: number | null
  /** Nie chce się minąć z innym, więc stoi na redzie */
  reda: number | null
}

export interface RuchWodny {
  view: Woda
  kursy: Map<number, Kurs>
  /** Pole wody -> statki, które je zajęły: przy nabrzeżu dwa stojące obok siebie dzielą się jednym polem */
  woda: Map<number, Kurs[]>
  pary: Map<string, Para>
  /** Które trasy przechodzą przez pole i w którą stronę. Sąsiednie pola mają zwykle ten sam spis, więc nie wolno do niego dopisywać. */
  uzycie: Map<number, readonly Uzycie[]>
  wersja: number
  kolejka: Set<Para>
  /** Znają już drogę, a statek tylko czeka, aż zapowie ją innym, więc idą przed resztą */
  zaraz: Set<Para>
  /** Ile milisekund zostało w tym takcie statkom, które szukają drogi ze środka wody */
  zapas: number
  /** Stoją i czekają od dawna, więc trzeba sprawdzić, kto im zagradza drogę */
  zator: Set<Kurs>
}

const ruchy = new WeakMap<Game, RuchWodny>()

export function ruchOf(g: Game): RuchWodny {
  let r = ruchy.get(g)
  if (!r)
    ruchy.set(
      g,
      (r = {
        view: pytaniaOf(g.world).view,
        kursy: new Map(),
        woda: new Map(),
        pary: new Map(),
        uzycie: new Map(),
        wersja: 1,
        kolejka: new Set(),
        zaraz: new Set(),
        zapas: NA_TAKT,
        zator: new Set()
      })
    )
  return r
}

// --- Przystanie ---

/** Gdzie staje ten statek przy tej przystani; null, gdy brzeg jest za ciasny albo za płytki */
export function miejsceDla(view: SeaView, type: StatekType, p: Przystan, dziobem: boolean): Miejsce | null {
  for (const jak of dziobem ? [true] : [false, true]) {
    const at = miejscePrzy(type, p.x, p.y, p.lx, p.ly, jak)
    for (const dalej of [0, 0.25, 0.5]) {
      const m = {...at, x: at.x - p.lx * dalej, y: at.y - p.ly * dalej}
      if (!touches(view, type, m).n) return m
    }
  }
  return null
}

/** Prom z autami staje do brzegu końcem, bo inaczej nie miałby jak ich wypuścić */
export const dziobem = (type: StatekType): boolean => !!type.auta

// --- Trasy ---

const kluczPary = (type: StatekType, a: number, b: number): string => `${type.id} ${Math.min(a, b)} ${Math.max(a, b)}`

function paraOf(g: Game, type: StatekType, a: Przystan, b: Przystan): Para {
  const r = ruchOf(g)
  const key = kluczPary(type, a.id, b.id)
  let para = r.pary.get(key)
  if (para?.wynik && para.wynik.every(w => !w.droga) && g.time - para.od > NIE_DA_SIE_MS) para = undefined
  if (!para) {
    const [pierwsza, druga] = a.id < b.id ? [a, b] : [b, a]
    const [ma, mb] = [miejsceDla(r.view, type, pierwsza, dziobem(type)), miejsceDla(r.view, type, druga, dziobem(type))]
    para = {type, wynik: null, praca: null, szlaki: null, od: g.time, uzyta: g.time}
    if (ma && mb) zlec(r.kolejka, para, policz(g, para, ma, mb))
    else {
      const zla = ma ? druga : pierwsza
      const brak: Brak = {text: 'Ten statek się przy tej przystani nie zmieści.', x: zla.x + 0.5, y: zla.y + 0.5}
      para.wynik = [
        {droga: null, brak},
        {droga: null, brak}
      ]
    }
    r.pary.set(key, para)
  }
  para.uzyta = g.time
  return para
}

const zlec = (kolejka: Set<Para>, para: Para, praca: Generator<void, void>): void => {
  para.praca = praca
  kolejka.add(para)
}

/** Trasa z przystani do przystani albo powód, dla którego jej nie ma; null = jeszcze się liczy */
export function trasaWodna(g: Game, type: StatekType, a: Przystan, b: Przystan): Wynik | null {
  return paraOf(g, type, a, b).wynik?.[a.id < b.id ? 0 : 1] ?? null
}

/** Co takt: najwyżej chwila na trasy, choćby czekało ich sto */
export function liczTrasy(g: Game, until?: number): void {
  const {kolejka, zaraz} = ruchOf(g)
  until ??= performance.now() + (kolejka.size > TLOK ? W_TLOKU : NA_TAKT)
  for (const lista of [zaraz, kolejka])
    for (const para of lista) {
      for (;;) {
        if (para.praca!.next().done) {
          para.praca = null
          lista.delete(para)
          break
        }
        if (performance.now() > until) return
      }
      if (performance.now() > until) return
    }
}
const osma = (kat: number): number => ((Math.round((kat * 4) / Math.PI) % 8) + 8) % 8
const przeciw = (a: number, b: number): boolean => Math.min((a - b + 8) % 8, (b - a + 8) % 8) > 1

function* nowySzlak(g: Game, type: StatekType, droga: Droga, zwroty: Rejs['zwroty'], wspolny: boolean): Generator<void, Szlak> {
  const r = ruchOf(g)
  const {tor} = droga
  const n = Math.ceil(tor.dlugosc / KROK)
  const pola: number[] = []
  const kroki = new Uint32Array(n + 2)
  const kier = new Uint8Array(n + 1)
  for (let i = 0; i <= n; i++) {
    if (i % 60 === 59) yield
    const poza = pozaNa(tor, type, Math.min(tor.dlugosc, i * KROK), zwroty)
    for (const key of komorkiPod(type, poza)) pola.push(key)
    kroki[i + 1] = pola.length
    kier[i] = osma(tor.kat(Math.min(tor.dlugosc, i * KROK), 0.6))
  }
  const pod = Int32Array.from(pola)
  const szlak: Szlak = {tor, droga, ...(zwroty && {zwroty}), pod, kroki, kier, wolno: new Int8Array(n + 1), wersja: 0, uzyty: g.time}
  if (!wspolny) return szlak
  r.wersja++
  /** Na kierunek jeden wpis i to, jak wygląda z nim każdy z dotychczasowych spisów */
  const wpisy = Array.from({length: 8}, (_, k) => {
    const wpis: Uzycie = {szlak, kier: k}
    return {wpis, sam: [wpis], razem: new Map<readonly Uzycie[], readonly Uzycie[]>()}
  })
  for (let i = 0; i <= n; i++) {
    const {wpis, sam, razem} = wpisy[kier[i]!]!
    for (let k = kroki[i]!; k < kroki[i + 1]!; k++) {
      const key = pod[k]!
      const tu = r.uzycie.get(key)
      let teraz = tu ? razem.get(tu) : sam
      if (!teraz) razem.set(tu!, (teraz = tu!.includes(wpis) ? tu! : [...tu!, wpis]))
      if (teraz !== tu) r.uzycie.set(key, teraz)
    }
  }
  return szlak
}

function zapomnij(r: RuchWodny, key: string, para: Para): void {
  r.pary.delete(key)
  r.kolejka.delete(para)
  r.zaraz.delete(para)
  if (!para.szlaki) return
  const stare = new Set(para.szlaki.values())
  r.wersja++
  const bez = new Map<readonly Uzycie[], readonly Uzycie[]>()
  for (const szlak of stare)
    for (const pole of szlak.pod) {
      const tu = r.uzycie.get(pole)
      if (!tu) continue
      let zostaje = bez.get(tu)
      if (!zostaje) {
        zostaje = tu.filter(u => !stare.has(u.szlak))
        // Bez zmian zostaje ten sam spis, bo dzielą go też inne pola
        if (zostaje.length === tu.length) zostaje = tu
        bez.set(tu, zostaje)
      }
      if (!zostaje.length) r.uzycie.delete(pole)
      else if (zostaje !== tu) r.uzycie.set(pole, zostaje)
    }
}

/** Ktoś zbudował albo zburzył coś na wodzie: trasy przez to miejsce i te, których nie było, liczą się od nowa */
export function zmianaNaWodzie(g: Game, pola: readonly Point[]): void {
  const r = ruchOf(g)
  r.view.zapomnij(pola)
  if (!r.pary.size) return
  const trafione = new Set<Szlak>()
  for (const p of pola)
    for (let dx = -1; dx <= 2; dx++)
      for (let dy = -1; dy <= 2; dy++) for (const u of r.uzycie.get(komorka(p.x + dx / 2, p.y + dy / 2)) ?? []) trafione.add(u.szlak)
  for (const [key, para] of r.pary) {
    const zla = !para.wynik || !para.szlaki || para.wynik.some(w => !w.droga) || [...para.szlaki.values()].some(s => trafione.has(s))
    if (zla) zapomnij(r, key, para)
  }
  // Kto już płynie taką trasą, ten sprawdza, czy ma jeszcze przed sobą wodę
  for (const k of r.kursy.values()) {
    if (!k.szlak || !k.rejs || !trafione.has(k.szlak)) continue
    const {s} = gdzie(k.rejs, k.type, g.time)
    for (let i = Math.floor(s / KROK); i < k.szlak.kier.length; i++) {
      if (!touches(r.view, k.type, pozaNa(k.szlak.tor, k.type, Math.min(k.szlak.tor.dlugosc, i * KROK), k.szlak.zwroty)).n) continue
      zboczyl(g, k)
      break
    }
  }
}

/** Trasa się urwała: statek staje i szuka drogi od miejsca, w którym jest */
function zboczyl(g: Game, k: Kurs): void {
  const {type, szlak, rejs} = k
  if (szlak && rejs) {
    const at = gdzie(rejs, type, g.time)
    postaw(g, k, pozaNa(szlak.tor, type, at.s, szlak.zwroty))
  }
  stan(g, k, null)
}

// --- Woda na wyłączność ---

function zajmij(r: RuchWodny, k: Kurs, pola: Iterable<number>): void {
  const nowe = new Set(pola)
  for (const key of k.zajete) {
    if (nowe.has(key)) continue
    const tu = r.woda.get(key)!
    if (tu.length < 2) r.woda.delete(key)
    else tu.splice(tu.indexOf(k), 1)
  }
  for (const key of nowe) {
    if (k.zajete.has(key)) continue
    const tu = r.woda.get(key)
    if (tu) tu.push(k)
    else r.woda.set(key, [k])
  }
  k.zajete = nowe
}

/** Kto nie wpuści statku `k` na te pola. Obok stojącego przy nabrzeżu wolno przejść, byle nie burta w burtę. */
function ktoTam(r: RuchWodny, k: Kurs, pola: ArrayLike<number>, poza: () => Pose, od = 0, az = pola.length): Kurs | null {
  let here: Pose | null = null
  let obok: Kurs | null = null
  for (let i = od; i < az; i++) {
    const tu = r.woda.get(pola[i]!)
    if (!tu) continue
    for (const o of tu) {
      if (o === k || o === obok) continue
      if (o.rejs || hullGap(k.type, (here ??= poza()), o.type, o.s).gap < ODSTEP) return o
      obok = o
    }
  }
  return null
}

/** Czy statek stojący w tym kroku trasy nie zagrodzi drogi tym, którzy płyną inaczej niż on */
function wolnoStac(r: RuchWodny, szlak: Szlak, i: number): boolean {
  if (szlak.wersja !== r.wersja) {
    szlak.wolno.fill(0)
    szlak.wersja = r.wersja
  }
  const known = szlak.wolno[i]!
  if (known) return known > 0
  let ok = true
  for (let k = szlak.kroki[i]!; ok && k < szlak.kroki[i + 1]!; k++)
    ok = (r.uzycie.get(szlak.pod[k]!) ?? []).every(u => u.szlak === szlak || !przeciw(u.kier, szlak.kier[i]!))
  szlak.wolno[i] = ok ? 1 : -1
  return ok
}

/** Kto za długo czeka na redzie na tę samą przystań, ma do niej pierwszeństwo: inaczej statki w ruchu nigdy by go nie wpuściły */
function pierwszy(g: Game, r: RuchWodny, k: Kurs): Kurs | null {
  for (const o of r.kursy.values()) if (o !== k && o.reda !== null && o.cel === k.cel && g.time - o.reda > KLINCZ_MS) return o
  return null
}

/** Zajmuje wodę dalej na trasie, aż do następnego miejsca, w którym wolno stać. False = ktoś tam jest. */
function dalejWoda(g: Game, r: RuchWodny, k: Kurs, tu: number, conajmniej = 0): boolean {
  const {szlak} = k
  if (!szlak) return false
  const koniec = szlak.kier.length - 1
  if (k.wziete >= koniec) return true
  let dobry = -1
  let kto: Kurs | null = null
  for (let i = k.wziete + 1; i <= koniec; i++) {
    const poza = (): Pose => pozaNa(szlak.tor, k.type, Math.min(szlak.tor.dlugosc, i * KROK), szlak.zwroty)
    kto = ktoTam(r, k, szlak.pod, poza, szlak.kroki[i], szlak.kroki[i + 1])
    if (i === koniec) kto ??= pierwszy(g, r, k)
    if (kto) break
    if (i === koniec || wolnoStac(r, szlak, i)) dobry = i
    if (dobry >= conajmniej && dobry >= 0 && i > tu + ZAPAS) break
  }
  const ok = dobry >= 0 && dobry >= conajmniej
  k.czekaNa = ok ? null : (kto?.s.id ?? null)
  if (!ok) return false
  k.wziete = dobry
  zajmij(r, k, pasmo(szlak, tu, dobry))
  return true
}

const pasmo = (szlak: Szlak, od: number, az: number): Int32Array => szlak.pod.subarray(szlak.kroki[Math.max(0, od)], szlak.kroki[az + 1])

// --- Kursy ---

/** Kapitan przejmuje statek tam, gdzie ten stoi */
export function zapiszKurs(g: Game, s: Statek, przy: number | null): Kurs {
  const r = ruchOf(g)
  const type = statekType(s.type)
  const k: Kurs = {
    s,
    type,
    przy,
    cel: null,
    szlak: null,
    rejs: null,
    wziete: 0,
    zajete: new Set(),
    stoi: g.time,
    czekaNa: null,
    brak: false,
    most: null,
    zawada: null,
    obcy: null,
    reda: null
  }
  r.kursy.set(s.id, k)
  armadaOf(g).zKapitanem.add(s.id)
  zajmij(r, k, komorkiPod(type, s))
  return k
}

/** Kapitan schodzi: statek staje tam, gdzie jest */
export function wypiszKurs(g: Game, s: Statek): void {
  const r = ruchOf(g)
  const k = r.kursy.get(s.id)
  if (!k) return
  zajmij(r, k, [])
  r.kursy.delete(s.id)
  armadaOf(g).zKapitanem.delete(s.id)
  s.v = 0
}

function postaw(g: Game, k: Kurs, {x, y, angle}: {x: number; y: number; angle: number}): void {
  const przed = chunkAt(k.s.x, k.s.y)
  placeStatek(g, k.s, x, y, angle)
  // Kto patrzy tylko na nowy kawałek, nie dostał wiadomości o ruszeniu
  if (chunkAt(x, y) !== przed) showStatek(g, k.s)
}

/** `dobil`: holownik wprowadził statek prosto do przystani */
export type Wyjscie = 'plynie' | 'liczy' | 'czeka' | 'dobil' | Brak

/** Odbija od brzegu i płynie do przystani `dokad`. Dopóki woda przed nim jest zajęta, stoi i pyta się go jeszcze raz. */
export function wyrusz(g: Game, k: Kurs, od: Przystan | null, dokad: Przystan): Wyjscie {
  const r = ruchOf(g)
  if (!k.szlak || k.cel !== dokad.id) {
    const szlak = od ? miedzy(g, k, od, dokad) : zWody(g, k, dokad)
    if (szlak === 'liczy') return szlak
    k.brak = 'text' in szlak
    // Skąd nie ma drogi, stamtąd zabierze go już tylko holownik
    if ('text' in szlak) return !od && holuj(g, k, dokad) ? 'dobil' : szlak
    k.szlak = szlak
    k.cel = dokad.id
    k.wziete = -1
  }
  k.szlak.uzyty = g.time
  if (rampaZajeta(g, k.s)) return 'czeka'
  const koniec = k.szlak.kier.length - 1
  // Z redy wypływa się dopiero wtedy, gdy wolna jest cała droga: na tej trasie nikt inny się go nie spodziewa
  if (!dalejWoda(g, r, k, 0, od ? undefined : koniec))
    return !od && g.time - (k.stoi ?? g.time) > NA_REDZIE_MS && holuj(g, k, dokad) ? 'dobil' : 'czeka'
  podniesRampe(g, k.s)
  k.przy = null
  k.reda = null
  puszczaj(g, k, 0, 0)
  return 'plynie'
}

/** Holownik wprowadza statek do pobliskiej przystani, o ile nikt przy niej nie stoi ani do niej nie płynie */
export function holuj(g: Game, k: Kurs, dokad: Przystan): boolean {
  const r = ruchOf(g)
  const at = miejsceDla(r.view, k.type, dokad, dziobem(k.type))
  if (!at || distance(at.x, at.y, k.s.x, k.s.y) > HOL || ktoTam(r, k, komorkiPod(k.type, at), () => at)) return false
  if (zawalidrogi(g, k, at, 0).some(o => hullGap(k.type, at, statekType(o.type), o).gap < ODSTEP)) return false
  postaw(g, k, at)
  stan(g, k, dokad.id)
  g.out.chunk(chunkAt(at.x, at.y), 'efekt', {t: 'chlup', x: at.x, y: at.y})
  return true
}

/** Statek stanął przy przystani albo na wodzie i nigdzie teraz nie płynie */
function stan(g: Game, k: Kurs, przy: number | null): void {
  k.przy = przy
  k.cel = null
  k.szlak = k.rejs = null
  k.czekaNa = null
  k.brak = false
  k.zawada = k.obcy = null
  k.reda = null
  k.stoi = g.time
  k.s.v = 0
  zajmij(ruchOf(g), k, komorkiPod(k.type, k.s))
  g.world.touch('statek', k.s)
  showStatek(g, k.s)
}
function miedzy(g: Game, k: Kurs, od: Przystan, dokad: Przystan): Szlak | 'liczy' | Brak {
  const para = paraOf(g, k.type, od, dokad)
  const wynik = para.wynik?.[od.id < dokad.id ? 0 : 1]
  if (!wynik) return 'liczy'
  if (!wynik.droga) return wynik.brak
  if (!para.szlaki) {
    if (!para.praca) zlec(ruchOf(g).zaraz, para, zajmijSzlaki(g, para))
    return 'liczy'
  }
  const strona = od.id < dokad.id ? 0 : 1
  const rufa = Math.abs(krazy(k.s.angle - wynik.droga.tor.kat(0, 0.6))) > 1.5
  return para.szlaki.get(kluczSzlaku(strona, rufa)) ?? para.szlaki.get(kluczSzlaku(strona, !rufa))!
}

/** Zapowiada całą drogę, zanim ktoś nią popłynie; false = jeszcze się liczy */
export function zapowiedz(g: Game, type: StatekType, a: Przystan, b: Przystan): boolean {
  const para = paraOf(g, type, a, b)
  if (para.wynik && !para.szlaki && !para.praca) zlec(ruchOf(g).zaraz, para, zajmijSzlaki(g, para))
  return para.szlaki !== null
}
const kluczSzlaku = (strona: number, rufa: boolean): string => `${strona}${rufa}`

function* policz(g: Game, para: Para, a: Miejsce, b: Miejsce): Generator<void, void> {
  para.wynik = yield* wytycz(g.world, ruchOf(g).view, para.type, a, b)
  para.od = g.time
}

/** Od razu wszystko, co się po drodze zajmuje, w obie strony: nikt nie stanie tam, gdzie zaraz zagrodzi komuś drogę */
function* zajmijSzlaki(g: Game, para: Para): Generator<void, void> {
  const {type} = para
  const {view} = ruchOf(g)
  const szlaki = new Map<string, Szlak>()
  for (const [strona, {droga}] of para.wynik!.entries()) {
    if (!droga) continue
    for (const rufa of odbicia(type, droga)) {
      // Dwustronny płynie raz jednym, raz drugim końcem do przodu, a kto nie ma gdzie się obrócić, ten całą drogę rufą
      const caly = rufa ? [TYLEM] : undefined
      const zawraca = type.rufa
        ? doRampy(droga)
        : rufa && !type.dwustronny && droga.obrotnica
          ? [[Math.PI, ...droga.obrotnica] as const]
          : caly
      const zwroty = zawraca && !zawada(view, type, droga.tor, zawraca) ? zawraca : caly
      szlaki.set(kluczSzlaku(strona, rufa), yield* nowySzlak(g, type, droga, zwroty, true))
    }
  }
  para.szlaki = szlaki
}

/** Prom z rampą na rufie obraca się dopiero przed celem i cofa do pomostu */
const doRampy = ({obrotnica}: Droga): Zwrot[] | undefined => (obrotnica ? [TYLEM, [-Math.PI, ...obrotnica]] : undefined)

/** Czy statek może odbić od brzegu dziobem, a czy rufą: prom, który zawsze staje do brzegu tym samym końcem, tylko drugim */
const odbicia = (type: StatekType, droga: Droga): boolean[] =>
  dziobem(type) && !type.dwustronny && droga.obrotnica ? [!type.rufa] : [false, true]

const zWodyLiczy = new WeakMap<Kurs, {cel: number; praca: Generator<void, Szlak | Brak>}>()

/** Droga z miejsca, w którym statek akurat jest: po zatrudnieniu, po restarcie albo gdy ktoś zagrodził trasę */
function zWody(g: Game, k: Kurs, dokad: Przystan): Szlak | 'liczy' | Brak {
  const r = ruchOf(g)
  const {type, s} = k
  let w = zWodyLiczy.get(k)
  if (w?.cel !== dokad.id) {
    const b = miejsceDla(r.view, type, dokad, dziobem(type))
    if (!b) return {text: 'Ten statek się przy tej przystani nie zmieści.', x: dokad.x + 0.5, y: dokad.y + 0.5}
    const kierunki = [0, 1, 2, 3, 4, 5, 6, 7].map(i => (i * Math.PI) / 4)
    zWodyLiczy.set(k, (w = {cel: dokad.id, praca: policzZWody(g, k, {x: s.x, y: s.y, angle: s.angle, wyjscia: [s.angle, ...kierunki]}, b)}))
  }
  while (r.zapas > 0) {
    const from = performance.now()
    const step = w.praca.next()
    r.zapas -= performance.now() - from
    if (!step.done) continue
    zWodyLiczy.delete(k)
    return step.value
  }
  return 'liczy'
}

function* policzZWody(g: Game, {type, s}: Kurs, a: Miejsce, b: Miejsce): Generator<void, Szlak | Brak> {
  const {view} = ruchOf(g)
  const [{droga, brak}] = yield* wytycz(g.world, view, type, a, b)
  if (!droga) return brak
  const kat = krazy(s.angle - droga.tor.kat(0, 0.6))
  const przez = Math.max(1.6, type.length * 1.15)
  const koniec = (type.rufa && doRampy(droga)) || []
  const sposoby: Zwrot[][] = [[...koniec, [kat, 0, przez]]]
  if (type.dwustronny && Math.abs(kat) > Math.PI / 2) sposoby.unshift([TYLEM, [krazy(kat - Math.PI), 0, przez]])
  const zwroty = sposoby.find(jak => !zawada(view, type, droga.tor, jak))
  if (!zwroty) return {text: 'Tu statek nie ma jak się obrócić.', x: s.x, y: s.y}
  return yield* nowySzlak(g, type, droga, zwroty, false)
}

const krazy = (a: number): number => Math.atan2(Math.sin(a), Math.cos(a))

/** Nowa wiadomość o ruchu: od tej chwili, z tego miejsca i z tą prędkością */
function puszczaj(g: Game, k: Kurs, s: number, v: number, stop?: number): void {
  const {tor, zwroty} = k.szlak!
  const {pace} = seaAt(ruchOf(g).view, k.type, k.s.x, k.s.y, g.time)
  k.rejs = {
    tor: tor.zapis as number[],
    at: g.time,
    s: Math.round(s * 1000) / 1000,
    v: Math.round(v * 1000) / 1000,
    tempo: Math.round(pace * 100) / 100,
    ...(stop !== undefined && {stop: Math.round(stop * 1000) / 1000}),
    ...(zwroty && {zwroty})
  }
  showStatek(g, k.s)
}

/** Statki spoza kursów w okolicy */
function zawalidrogi(g: Game, k: Kurs, at: Point, dalej: number): Statek[] {
  const r = ruchOf(g)
  const out: Statek[] = []
  for (const id of g.world.statekGrid.near(at.x, at.y, dalej + (k.type.length + LONGEST) / 2 + 1)) {
    const o = g.world.statki.get(id)!
    if (o !== k.s && afloat(o) && !r.kursy.has(id)) out.push(o)
  }
  return out
}

/** Pierwsze miejsce trasy, na którym stoi statek spoza kursów */
function obcyNa(g: Game, k: Kurs, od: number, az: number): {s: number; kto: Statek} | null {
  const {tor, zwroty} = k.szlak!
  const inne = zawalidrogi(g, k, tor.punkt((od + az) / 2), (az - od) / 2)

  if (!inne.length) return null
  for (let s = od; s <= az; s += 1) {
    const poza = pozaNa(tor, k.type, s, zwroty)
    for (const o of inne) if (hullGap(k.type, poza, statekType(o.type), o).gap < 0.3) return {s, kto: o}
  }
  return null
}

/** Holownik zabiera statek z drogi tam, gdzie nic nie pływa */
function zDrogi(g: Game, o: Statek): boolean {
  const {uzycie} = ruchOf(g)
  const type = statekType(o.type)
  return tow(g, o, at => komorkiPod(type, at).every(key => !uzycie.has(key)))
}

function plyn(g: Game, r: RuchWodny, k: Kurs): boolean {
  const {type, s: statek, szlak, rejs} = k
  if (!szlak || !rejs) return false
  const {s, v} = gdzie(rejs, type, g.time)
  const poza = pozaNa(szlak.tor, type, s, szlak.zwroty)
  postaw(g, k, poza)
  statek.v = Math.abs(krazy(poza.angle - szlak.tor.kat(s, 0.6))) > Math.PI / 2 ? -v : v
  const wszystko = szlak.tor.dlugosc
  if (s >= wszystko - 1e-3) return true

  const tu = Math.floor(s / KROK)
  const koniec = szlak.kier.length - 1
  if (g.tick % 10 === statek.id % 10) zajmij(r, k, pasmo(szlak, tu, k.wziete))
  // Tyle wody statek potrzebuje, żeby jeszcze stanąć, zanim serwer powie o tym sąsiadom
  const potrzeba = s + drogaHamowania(type, v) * 1.1 + v * 0.5
  if (k.wziete < koniec && k.wziete * KROK - potrzeba < 3 && (g.tick + statek.id) % 3 === 0) dalejWoda(g, r, k, tu)
  let most = k.wziete >= koniec ? wszystko : k.wziete * KROK

  k.most = null
  for (const m of szlak.droga.mosty) {
    if (m.do < s || m.od > potrzeba + type.speed * DZWONEK_S) continue
    const b = g.world.bridges.get(m.id)
    if (!b) continue
    wolaj(g, b, statek)
    if (raised(b, g.time) === 1 || m.od < s) continue
    if (m.od < most) [most, k.most] = [m.od, b.id]
    break
  }

  if ((g.tick + statek.id) % 3 === 0) {
    const obcy = obcyNa(g, k, s, Math.min(wszystko, potrzeba + 5))
    if (!obcy) k.zawada = k.obcy = null
    else {
      k.zawada ??= g.time
      const {kto} = obcy
      k.obcy = kto.id
      const spi = idle(g, kto)
      if (!spi && g.time - k.zawada > 2000 && g.time - k.zawada < 2400)
        g.out.chunk(chunkAt(statek.x, statek.y), 'efekt', {t: 'syrena', statek: statek.id, x: statek.x, y: statek.y})
      if ((spi || g.time - k.zawada > CIERPLIWOSC_MS) && zDrogi(g, kto)) k.zawada = k.obcy = null
      else most = Math.min(most, Math.max(s, obcy.s - 1))
    }
  } else if (k.zawada && rejs.stop !== undefined) most = Math.min(most, rejs.stop)

  const stop = rejs.stop ?? wszystko
  if (most < wszystko && potrzeba >= most) {
    if (Math.abs(stop - most) > 0.05) puszczaj(g, k, s, v, Math.max(s, most))
  } else if (stop < wszystko && (most > stop + 1.5 || most === wszystko)) puszczaj(g, k, s, v)

  k.stoi = v > 0 ? null : (k.stoi ?? g.time)
  return false
}

/** Zwodzone, które mają się podnieść przed statkiem z kapitanem */
const dzwonki = new WeakMap<Game, Map<Bridge, Set<Statek>>>()
function wolaj(g: Game, b: Bridge, s: Statek): void {
  let all = dzwonki.get(g)
  if (!all) dzwonki.set(g, (all = new Map()))
  const kto = all.get(b)
  if (kto) kto.add(s)
  else all.set(b, new Set([s]))
}
/** Kto od ostatniego razu wołał mosty; `stepZwodzone` zabiera całą listę */
export function wolajace(g: Game): Map<Bridge, Set<Statek>> {
  const all = dzwonki.get(g)
  dzwonki.delete(g)
  return all ?? new Map()
}

/** Statek, który nie ma jak ruszyć i sam zagradza komuś drogę, schodzi na redę, więc zator zawsze się kiedyś rozejdzie */
function rozplacz(g: Game, r: RuchWodny): void {
  const utknal = (k: Kurs): boolean => (k.czekaNa !== null || k.brak) && k.stoi !== null && g.time - k.stoi > KLINCZ_MS
  if (g.tick % 50 === 0) for (const k of r.kursy.values()) if (utknal(k)) r.zator.add(k)
  for (const k of r.zator) {
    r.zator.delete(k)
    const o = utknal(k) ? r.kursy.get(k.czekaNa ?? -1) : undefined
    if (!o || o.reda !== null || !utknal(o)) continue
    // Szukanie wolnego miejsca trwa, więc w jednym takcie schodzi najwyżej jeden, a następny w kolejnym
    return naRede(g, r, o)
  }
}
function naRede(g: Game, r: RuchWodny, k: Kurs): void {
  const wolna = (key: number): boolean => !r.uzycie.has(key) && (r.woda.get(key) ?? []).every(o => o === k)
  // Prawie każde zajęte miejsce poznaje się już po środku kadłuba
  const wolne = (p: Pose): boolean => wolna(komorka(p.x, p.y)) && komorkiPod(k.type, p).every(wolna)
  // Gdy cała rzeka jest jednym torem wodnym, holownik wyciąga statek choćby na sąsiednie jezioro
  const at = redaBlisko(r.view, k.type, k.s, wolne) ?? mooringNear(g, k.s, k.type, 60, {me: k.s, ok: wolne})
  if (!at) return
  postaw(g, k, at)
  stan(g, k, null)
  k.reda = g.time
}

/** Statki przesuwają się co drugi takt; między nimi każdy ekran i tak liczy ich miejsce z zegara */
export function stepRuch(g: Game, dobil: (k: Kurs) => void): void {
  const r = ruchOf(g)
  const {zmianyWody} = g.world
  if (zmianyWody.length) {
    const pola = zmianyWody.splice(0)
    zmianaNaWodzie(g, pola)
    g.network.cut('woda', pola)
    g.network.joined('woda', pola)
  }
  r.zapas = NA_TAKT
  if (r.kolejka.size || r.zaraz.size) liczTrasy(g)
  for (const k of r.kursy.values()) {
    if (!k.rejs || (g.tick + k.s.id) % 2) continue
    if (!plyn(g, r, k)) continue
    stan(g, k, k.cel)
    dobil(k)
  }
  rozplacz(g, r)
  if (g.tick % 600 === 0) for (const [key, para] of r.pary) if (g.time - para.uzyta > PAMIEC_MS && !wUzyciu(r, para)) zapomnij(r, key, para)
}

function wUzyciu(r: RuchWodny, para: Para): boolean {
  const szlaki = new Set(para.szlaki?.values())
  for (const k of r.kursy.values()) if (k.szlak && szlaki.has(k.szlak)) return true
  return false
}

/** Jak daleko od przystani jest statek, licząc od jego środka */
export const dalekoOd = (s: Statek, p: Przystan): number => distance(s.x, s.y, p.x + 0.5, p.y + 0.5)

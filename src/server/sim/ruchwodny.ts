import {statekType, type StatekType} from '../../shared/catalog/statki.ts'
import {chunkAt, distance, DX, DY, type Point} from '../../shared/geo.ts'
import {drogaHamowania, gdzie, odchylka, polOf, type Rejs, pozaNa, Tor, TYLEM, type Zwrot} from '../../shared/rejs.ts'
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
const NA_REDZIE_MS = 45_000
const HOL = 110
/** Kto tak długo nie ma jak odbić, ten schodzi na bok, żeby tamten z naprzeciwka mógł przepłynąć */
const USTAP_MS = 4000
/** Po tylu milisekundach czekania na wodzie ma się pierwszeństwo przed tymi, którzy przyszli później */
const KOLEJ_MS = 12_000
/** Kto ma do przystani dalej niż tyle pól, ten jeszcze nie stoi w kolejce */
const POD_DRZWIAMI = 32
/** Tyle kroków trasy musi być wolnych, żeby opłacało się ruszyć ze środka wody */
const ROZRUCH = 8
/** Tyle pól ogląda się w poszukiwaniu miejsca na boku */
const NA_BOK = 700
/** Obrót o tyle radianów w jednym kroku liczy się już na raty */
const OBROT = 0.3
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
  type: StatekType
  /** Kadłub krok za krokiem: x, y i kąt; krok `i` zaczyna się od pozy `poc[i]`, a gdy statek się w nim obraca, ma ich kilka */
  pozy: Float32Array
  poc: Uint32Array
  /** Droga jednego statku z miejsca, w którym akurat jest; znika razem z tym rejsem */
  wlasny?: true
  /** Czy wolno tu stanąć, nie zagradzając innym; liczone od nowa, gdy obok przybędzie tras */
  wolno: Int8Array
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

interface Gardlo {
  szlak: Szlak
  od: number
  az: number
  pola: Set<number>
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
  /** Od którego do którego kroku trasy woda jest zajęta */
  tu: number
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
  /** Nie miał jak się minąć z innym, więc od tej chwili czeka na boku */
  reda: number | null
  /** Właśnie płynie na bok, a nie do przystani */
  naBok: boolean
  /** Ostatnio policzony kawałek trasy, na który czeka */
  gardlo?: Gardlo
}

export interface RuchWodny {
  view: Woda
  kursy: Map<number, Kurs>
  /** Pole wody -> statki, które je zajęły: przy nabrzeżu dwa stojące obok siebie dzielą się jednym polem */
  woda: Map<number, Kurs[]>
  pary: Map<string, Para>
  /** Które trasy przechodzą przez pole i w którą stronę. Sąsiednie pola mają zwykle ten sam spis, więc nie wolno do niego dopisywać. */
  uzycie: Map<number, readonly Uzycie[]>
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
  const pozy: number[] = []
  const poc = new Uint32Array(n + 2)
  const kroki = new Uint32Array(n + 2)
  const kier = new Uint8Array(n + 1)
  const poza = (i: number): Pose => pozaNa(tor, type, Math.min(tor.dlugosc, i * KROK), zwroty)
  for (let i = 0, tu = poza(0); i <= n; i++) {
    if (i % 60 === 59) yield
    const next = poza(i + 1)
    // Na obrotnicy burta zamiata wodę między jednym krokiem a drugim
    const ile = Math.min(5, Math.ceil(Math.abs(krazy(next.angle - tu.angle)) / OBROT) || 1)
    let pod = komorkiPod(type, tu)
    pozy.push(tu.x, tu.y, tu.angle)
    for (let j = 1; j < ile; j++) {
      const p = poza(i + j / ile)
      pozy.push(p.x, p.y, p.angle)
      pod = [...new Set([...pod, ...komorkiPod(type, p)])]
    }
    for (const key of pod) pola.push(key)
    poc[i + 1] = pozy.length / 3
    kroki[i + 1] = pola.length
    kier[i] = osma(tor.kat(Math.min(tor.dlugosc, i * KROK), 0.6))
    tu = next
  }
  const pod = Int32Array.from(pola)
  const wolno = new Int8Array(n + 1)
  const szlak: Szlak = {
    tor,
    droga,
    ...(zwroty && {zwroty}),
    pod,
    kroki,
    kier,
    type,
    pozy: Float32Array.from(pozy),
    poc,
    wolno,
    uzyty: g.time
  }
  if (!wspolny) return szlak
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
  odNowa(wpisy.flatMap(({razem}) => [...razem.keys()]))
  return szlak
}

/** Na tych polach przybyło albo ubyło tras, więc każda z nich sprawdza jeszcze raz, gdzie wolno na niej stanąć */
function odNowa(spisy: Iterable<readonly Uzycie[]>): void {
  const szlaki = new Set<Szlak>()
  for (const spis of spisy) for (const u of spis) szlaki.add(u.szlak)
  for (const s of szlaki) s.wolno.fill(0)
}

function zapomnij(r: RuchWodny, key: string, para: Para): void {
  r.pary.delete(key)
  r.kolejka.delete(para)
  r.zaraz.delete(para)
  if (para.szlaki) wymaz(r, new Set(para.szlaki.values()))
}

/** Te trasy przestają się liczyć: nikt już nie musi się przed nimi usuwać */
function wymaz(r: RuchWodny, stare: ReadonlySet<Szlak>): void {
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
  odNowa(bez.values())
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

/**
 * Czy kadłub w miejscu `at` zawadzi o statek, który przepłynie trasą `o` od kroku do kroku. Komórki mówią tylko, że ktoś jest
 * blisko: w wąskiej rzece dwa promy mijają się burta w burtę, choć dzielą się wtedy tymi samymi komórkami. Z `kierunek` liczą się
 * tylko ci, którzy płyną inaczej, i ci, którzy dopiero wychodzą z przystani.
 */
function wDrodze(type: StatekType, at: Pose, o: Szlak, od: number, az: number, kierunek?: number): boolean {
  const {pozy, poc, kier} = o
  const far = (type.length + o.type.length) / 2 + ODSTEP
  const wyjscie = (o.type.length * 1.5 + 2) / KROK
  for (let i = Math.max(0, od); i <= az; i++) {
    if (kierunek !== undefined && (i > wyjscie || o.wlasny) && !przeciw(kier[i]!, kierunek)) continue
    for (let j = poc[i]!; j < poc[i + 1]!; j++) {
      const [x, y] = [pozy[j * 3]!, pozy[j * 3 + 1]!]
      if (Math.abs(x - at.x) > far || Math.abs(y - at.y) > far) continue
      if (hullGap(type, at, o.type, {x, y, angle: pozy[j * 3 + 2]!}).gap < ODSTEP) return true
    }
  }
  return false
}

/** Kto nie wpuści statku `k` na te pola, gdy ma je minąć w tych pozach. Obok innego wolno przejść, byle nie burta w burtę. */
function ktoTam(r: RuchWodny, k: Kurs, pola: ArrayLike<number>, pozy: () => readonly Pose[], od = 0, az = pola.length): Kurs | null {
  let tutaj: readonly Pose[] | null = null
  let obok: Kurs[] | null = null
  for (let i = od; i < az; i++) {
    const tu = r.woda.get(pola[i]!)
    if (!tu) continue
    for (const o of tu) {
      if (o === k || obok?.includes(o)) continue
      tutaj ??= pozy()
      const {szlak} = o
      if (tutaj.some(p => (o.rejs && szlak ? wDrodze(k.type, p, szlak, o.tu, o.wziete) : hullGap(k.type, p, o.type, o.s).gap < ODSTEP))) return o
      ;(obok ??= []).push(o)
    }
  }
  return null
}

const pozyKroku = ({pozy, poc}: Szlak, i: number): Pose[] =>
  Array.from({length: poc[i + 1]! - poc[i]!}, (_, j) => {
    const at = (poc[i]! + j) * 3
    return {x: pozy[at]!, y: pozy[at + 1]!, angle: pozy[at + 2]!}
  })

/**
 * Czy statek stojący w tym kroku trasy nie zagrodzi drogi tym, którzy płyną inaczej niż on. Za kimś, kto płynie tak samo, wolno
 * stanąć w kolejce, byle nie przed samym wyjściem z przystani.
 */
function wolnoStac(r: RuchWodny, szlak: Szlak, i: number): boolean {
  const known = szlak.wolno[i]!
  if (known) return known > 0
  let inne: Szlak[] | null = null
  for (let k = szlak.kroki[i]!; k < szlak.kroki[i + 1]!; k++)
    for (const u of r.uzycie.get(szlak.pod[k]!) ?? [])
      if (u.szlak !== szlak && !inne?.includes(u.szlak)) (inne ??= []).push(u.szlak)
  const [poza] = pozyKroku(szlak, i)
  const ok = !inne?.some(o => wDrodze(szlak.type, poza!, o, 0, o.kier.length - 1, szlak.kier[i]!))
  szlak.wolno[i] = ok ? 1 : -1
  return ok
}

/** Kto dłużej czeka na wodzie na tę samą przystań, ma do niej pierwszeństwo: inaczej te, które kursują na zmianę, nigdy by go nie wpuściły */
function pierwszy(g: Game, r: RuchWodny, k: Kurs): Kurs | null {
  const od = (o: Kurs): number => (o.przy === null && o.stoi !== null ? Math.min(o.reda ?? g.time, o.stoi) : g.time)
  for (const o of r.kursy.values()) {
    if (o === k || o.cel !== k.cel || !o.szlak || g.time - od(o) < KOLEJ_MS || od(o) >= od(k)) continue
    // Kto ma jeszcze daleko albo stoi za plecami `k`, ten i tak musi poczekać, aż `k` wpłynie
    const [tu, koniec] = [o.rejs ? o.wziete : 0, o.szlak.kier.length - 1]
    if ((koniec - tu) * KROK < POD_DRZWIAMI && !wDrodze(k.type, k.s, o.szlak, tu, koniec)) return o
  }
  return null
}

/** Kawałek trasy, na który statek czeka: aż do najbliższego miejsca, w którym mógłby stanąć */
function chce(r: RuchWodny, o: Kurs): Gardlo | null {
  const {szlak} = o
  if (!szlak) return null
  const od = o.rejs ? o.wziete + 1 : 0
  if (o.gardlo?.szlak === szlak && o.gardlo.od === od) return o.gardlo
  const koniec = szlak.kier.length - 1
  let az = od
  while (az < koniec && !(az > od && wolnoStac(r, szlak, az))) az++
  o.gardlo = {szlak, od, az, pola: new Set(szlak.pod.subarray(szlak.kroki[od], szlak.kroki[az + 1]))}
  return o.gardlo
}

/**
 * Kto dłużej czeka na wodę, którą chce zająć `k`. Bez tego dwa promy kursujące przez wąską rzekę na zmianę nigdy nie wpuściłyby
 * trzeciego. Nie czeka się tylko na tego, komu samemu się zagradza drogę.
 */
function kolejka(g: Game, r: RuchWodny, k: Kurs, od: number, az: number): Kurs | null {
  const {szlak} = k
  if (!szlak || k.stoi === null) return null
  for (const o of r.kursy.values()) {
    if (o === k || o.czekaNa === null || o.stoi === null || o.brak || g.time - o.stoi < KOLEJ_MS || o.stoi >= k.stoi) continue
    const w = chce(r, o)
    if (!w || wDrodze(k.type, k.s, w.szlak, w.od, w.az)) continue
    for (let i = szlak.kroki[od]!; i < szlak.kroki[az + 1]!; i++) if (w.pola.has(szlak.pod[i]!)) return o
  }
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
    kto = ktoTam(r, k, szlak.pod, () => pozyKroku(szlak, i), szlak.kroki[i], szlak.kroki[i + 1])
    if (i === koniec && !k.naBok) kto ??= pierwszy(g, r, k)
    if (kto) break
    if (i === koniec || wolnoStac(r, szlak, i)) dobry = i
    if (dobry >= conajmniej && dobry >= 0 && i > tu + ZAPAS) break
  }
  let ok = dobry >= 0 && dobry >= conajmniej
  // Kto płynie, ten nie hamuje dla kolejki, ale kto stoi, przepuszcza tych, którzy na to samo gardło czekają dłużej
  if (ok && !k.naBok && k.stoi !== null && (kto = kolejka(g, r, k, k.wziete + 1, dobry))) ok = false
  k.czekaNa = ok ? null : (kto?.s.id ?? null)
  if (!ok) return false
  k.tu = tu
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
    tu: 0,
    wziete: 0,
    zajete: new Set(),
    stoi: g.time,
    czekaNa: null,
    brak: false,
    most: null,
    zawada: null,
    obcy: null,
    reda: null,
    naBok: false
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
  porzuc(r, k)
  zajmij(r, k, [])
  r.kursy.delete(s.id)
  armadaOf(g).zKapitanem.delete(s.id)
  s.v = 0
}

/** Statek nie płynie już swoją trasą */
function porzuc(r: RuchWodny, k: Kurs): void {
  if (k.szlak?.wlasny) wymaz(r, new Set([k.szlak]))
  k.szlak = k.rejs = null
  k.naBok = false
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
    porzuc(r, k)
    k.szlak = szlak
    k.cel = dokad.id
    k.wziete = -1
  }
  k.szlak!.uzyty = g.time
  if (rampaZajeta(g, k.s)) return 'czeka'
  // Z wody rusza się dopiero wtedy, gdy jest dokąd podpłynąć: kto drgnie o pół pola, ten tylko straci miejsce na boku
  if (!dalejWoda(g, r, k, 0, od ? 0 : Math.min(k.szlak!.kier.length - 1, ROZRUCH))) {
    const czeka = g.time - (k.stoi ?? g.time)
    if (!od) return czeka > NA_REDZIE_MS && holuj(g, k, dokad) ? 'dobil' : 'czeka'
    if (czeka < USTAP_MS || !ustap(g, r, k, dokad)) return 'czeka'
  }
  podniesRampe(g, k.s)
  k.przy = null
  puszczaj(g, k, 0, 0)
  return 'plynie'
}

const naBokLiczy = new WeakMap<Kurs, {cel: number; praca: Generator<void, Szlak | null>; szlak?: Szlak | null; od: number}>()

/**
 * Dwa promy stoją przy dwóch końcach wąskiej rzeki i każdy czeka na miejsce tego drugiego. Jeden odpływa wtedy na bok: poza
 * wszystkie trasy, najlepiej tuż przy przystani, do której i tak płynie. Dopiero stamtąd wchodzi do niej, gdy ta się zwolni.
 */
function ustap(g: Game, r: RuchWodny, k: Kurs, dokad: Przystan): boolean {
  let w = naBokLiczy.get(k)
  // Kto przez ten czas nie wypłynął, temu ktoś zajął drogę na bok, więc szuka się innej
  if (w?.cel !== dokad.id || g.time - w.od > KLINCZ_MS) naBokLiczy.set(k, (w = {cel: dokad.id, praca: naBok(g, k, dokad), od: g.time}))
  while (w.szlak === undefined && r.zapas > 0) {
    const from = performance.now()
    const step = w.praca.next()
    r.zapas -= performance.now() - from
    if (step.done) w.szlak = step.value
  }
  if (!w.szlak) return false
  const [zwykly, cel] = [k.szlak!, k.cel]
  k.szlak = w.szlak
  k.wziete = -1
  if (dalejWoda(g, r, k, 0, w.szlak.kier.length - 1)) {
    naBokLiczy.delete(k)
    k.naBok = true
    return true
  }
  Object.assign(k, {szlak: zwykly, cel, wziete: -1})
  return false
}

function* naBok(g: Game, {s, type, zajete}: Kurs, dokad: Przystan): Generator<void, Szlak | null> {
  const r = ruchOf(g)
  const {view} = r
  const wolna = (key: number): boolean => !r.uzycie.has(key) && (zajete.has(key) || !r.woda.has(key))
  const ok = (p: Pose): boolean => wolna(komorka(p.x, p.y)) && komorkiPod(type, p).every(wolna)
  const cel = miejsceDla(view, type, dokad, dziobem(type))
  const tutaj = {x: s.x, y: s.y, angle: s.angle}
  const zle: Pose[] = []
  let zapas: {droga: Droga; zwroty: Zwrot[]} | null = null
  for (const blisko of [cel, cel, tutaj, tutaj, tutaj]) {
    const at = blisko && redaBlisko(view, type, blisko, p => !zle.some(z => distance(z.x, z.y, p.x, p.y) < 2) && ok(p), NA_BOK)
    yield
    if (!at) continue
    zle.push(at)
    const tam = yield* drogaZWody(g, type, tutaj, {...at, wyjscia: KIERUNKI}, ok)
    if ('text' in tam) continue
    // Miejsce, z którego nie da się potem wyjść, jest gorsze niż czekanie w przystani
    const stad = pozaNa(tam.droga.tor, type, tam.droga.tor.dlugosc, tam.zwroty)
    const dalej = cel && (yield* drogaZWody(g, type, stad, cel))
    if (dalej && 'text' in dalej) continue
    if (!dalej || przejdzieObok(type, dalej, tutaj)) return yield* nowySzlak(g, type, tam.droga, tam.zwroty, false)
    zapas ??= tam
  }
  return zapas && (yield* nowySzlak(g, type, zapas.droga, zapas.zwroty, false))
}

/** W miejscu, z którego właśnie odpływa, zaraz stanie następny, więc droga z boku do celu ma go omijać */
function przejdzieObok(type: StatekType, {droga: {tor}, zwroty}: {droga: Droga; zwroty: Zwrot[]}, kto: Pose): boolean {
  for (let s = 0; s <= tor.dlugosc; s += KROK) if (hullGap(type, pozaNa(tor, type, s, zwroty), type, kto).gap < ODSTEP) return false
  return true
}

/** Holownik wprowadza statek do pobliskiej przystani, o ile nikt przy niej nie stoi ani do niej nie płynie */
export function holuj(g: Game, k: Kurs, dokad: Przystan): boolean {
  const r = ruchOf(g)
  const at = miejsceDla(r.view, k.type, dokad, dziobem(k.type))
  if (!at || distance(at.x, at.y, k.s.x, k.s.y) > HOL || ktoTam(r, k, komorkiPod(k.type, at), () => [at])) return false
  if (zawalidrogi(g, k, at, 0).some(o => hullGap(k.type, at, statekType(o.type), o).gap < ODSTEP)) return false
  postaw(g, k, at)
  stan(g, k, dokad.id)
  g.out.chunk(chunkAt(at.x, at.y), 'efekt', {t: 'chlup', x: at.x, y: at.y})
  return true
}

/** Statek stanął przy przystani albo na wodzie i nigdzie teraz nie płynie */
function stan(g: Game, k: Kurs, przy: number | null): void {
  porzuc(ruchOf(g), k)
  k.przy = przy
  k.cel = null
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
      const zwroty = zawraca && !zawada(view, type, droga.tor, zawraca, true) ? zawraca : caly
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
    zWodyLiczy.set(k, (w = {cel: dokad.id, praca: policzZWody(g, type, s, b)}))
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

const KIERUNKI = [0, 1, 2, 3, 4, 5, 6, 7].map(i => (i * Math.PI) / 4)

/**
 * Droga z miejsca na wodzie i to, jak statek się na niej obraca. Z `stoi` płynie na bok, więc ma tam stanąć tak, żeby nikomu
 * nie zawadzał, a z której strony ma rampę, nie ma znaczenia.
 */
function* drogaZWody(
  g: Game,
  type: StatekType,
  s: Pose,
  b: Miejsce,
  stoi?: (p: Pose) => boolean
): Generator<void, {droga: Droga; zwroty: Zwrot[]} | Brak> {
  const {view} = ruchOf(g)
  const a = {x: s.x, y: s.y, angle: s.angle, wyjscia: [s.angle, ...KIERUNKI]}
  const [{droga, brak}] = yield* wytycz(g.world, view, type, a, b, true)
  if (!droga) return brak
  const {tor, obrotnica} = droga
  const kat = krazy(s.angle - tor.kat(0, 0.6))
  const przez = Math.max(1.6, type.length * 1.15)
  const przodem: Zwrot[] = [[kat, 0, przez]]
  // W wąskiej rzece nie zawsze jest gdzie zawrócić, a wycofać się można wszędzie
  const tylem: Zwrot[] = [TYLEM, [krazy(kat - Math.PI), 0, przez]]
  const odwrocony = Math.abs(kat) > Math.PI / 2
  const sposoby: Zwrot[][] = []
  if (stoi) {
    for (const jak of odwrocony ? [tylem, przodem] : [przodem, tylem]) {
      sposoby.push(jak)
      const teraz = tor.kat(tor.dlugosc, polOf(type)) + odchylka(jak, tor.dlugosc)
      for (const docelowy of [b.angle, b.angle + Math.PI]) {
        const o = krazy(docelowy - teraz)
        sposoby.push([...jak, [o, 1e6, 1], [-o, Math.max(0, tor.dlugosc - przez), przez]])
      }
    }
  } else {
    const [doPrzodu, doTylu] = type.rufa ? [[...(doRampy(droga) ?? []), ...przodem], tylem] : [przodem, tylem]
    if (type.dwustronny || type.rufa) sposoby.push(...(odwrocony ? [doTylu, doPrzodu] : [doPrzodu, doTylu]))
    else {
      sposoby.push(doPrzodu)
      if (obrotnica) sposoby.push([[krazy(kat - Math.PI), 0, przez], [Math.PI, ...obrotnica]])
      sposoby.push(doTylu)
    }
  }
  for (const gesto of [true, false])
    for (const zwroty of sposoby) {
      yield
      if (!zawada(view, type, tor, zwroty, gesto) && (!stoi || stoi(pozaNa(tor, type, tor.dlugosc, zwroty)))) return {droga, zwroty}
    }
  return {text: 'Tu statek nie ma jak się obrócić.', x: s.x, y: s.y}
}

function* policzZWody(g: Game, type: StatekType, s: Pose, b: Miejsce): Generator<void, Szlak | Brak> {
  const tam = yield* drogaZWody(g, type, {x: s.x, y: s.y, angle: s.angle}, b)
  if ('text' in tam) return tam
  // Od tej chwili inni wiedzą, że ktoś tędy popłynie, i nie staną mu na drodze
  const szlak = yield* nowySzlak(g, type, tam.droga, tam.zwroty, true)
  szlak.wlasny = true
  return szlak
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
  if (g.tick % 10 === statek.id % 10) {
    k.tu = tu
    zajmij(r, k, pasmo(szlak, tu, k.wziete))
  }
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
function rozplacz(g: Game, r: RuchWodny, dobil: (k: Kurs) => void): void {
  const utknal = (k: Kurs): boolean => (k.czekaNa !== null || k.brak) && k.stoi !== null && g.time - k.stoi > KLINCZ_MS
  if (g.tick % 50 === 0) for (const k of r.kursy.values()) if (utknal(k)) r.zator.add(k)
  // Komu zabrakło szczęścia przy wjeździe w wąskie gardło, ten nie może czekać bez końca: holownik wykorzysta pierwszą wolną chwilę
  if (g.tick % 10 === 0)
    for (const k of r.kursy.values()) {
      if (!k.rejs || k.naBok || k.czekaNa === null || k.stoi === null || g.time - k.stoi < NA_REDZIE_MS) continue
      const cel = g.world.stations.get(k.cel ?? -1)
      if (cel && holuj(g, k, {id: cel.id, x: cel.x, y: cel.y, lx: DX[cel.side], ly: DY[cel.side]})) return dobil(k)
    }
  for (const k of r.zator) {
    r.zator.delete(k)
    const o = utknal(k) ? r.kursy.get(k.czekaNa ?? -1) : undefined
    // Kto czeka tylko na swoją kolej, temu odholowanie innego nic nie da
    if (!o || !utknal(o) || !k.szlak || !wDrodze(o.type, o.s, k.szlak, 0, k.szlak.kier.length - 1)) continue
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
    if (k.naBok) {
      stan(g, k, null)
      k.reda = g.time
      continue
    }
    stan(g, k, k.cel)
    dobil(k)
  }
  rozplacz(g, r, dobil)
  if (g.tick % 600 === 0) for (const [key, para] of r.pary) if (g.time - para.uzyta > PAMIEC_MS && !wUzyciu(r, para)) zapomnij(r, key, para)
}

function wUzyciu(r: RuchWodny, para: Para): boolean {
  const szlaki = new Set(para.szlaki?.values())
  for (const k of r.kursy.values()) if (k.szlak && szlaki.has(k.szlak)) return true
  return false
}

/** Jak daleko od przystani jest statek, licząc od jego środka */
export const dalekoOd = (s: Statek, p: Przystan): number => distance(s.x, s.y, p.x + 0.5, p.y + 0.5)

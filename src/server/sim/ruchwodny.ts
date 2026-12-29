import {statekType, type StatekType} from '../../shared/catalog/statki.ts'
import {chunkAt, distance, type Point, tileKey} from '../../shared/geo.ts'
import {drogaHamowania, gdzie, type Rejs, pozaNa, Tor} from '../../shared/rejs.ts'
import {hullGap, type Pose, seaAt, type SeaView, touches} from '../../shared/zegluga.ts'
import {raised} from '../../shared/zwodzone.ts'
import type {Game} from '../game.ts'
import type {Bridge, Statek} from '../types.ts'
import {afloat, armadaOf, crewOn, idle, LONGEST, mooringNear, placeStatek, showStatek, tow} from './statki.ts'
import {type Brak, type Droga, type Miejsce, miejscePrzy, polaPod, redaBlisko, wodaOf, type Wynik, wytycz} from './torwodny.ts'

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
/** Tyle dwa statki mogą na siebie czekać, zanim jeden zejdzie na bok */
const KLINCZ_MS = 20_000
/** Trasa, której nikt nie używa, po tym czasie wypada z pamięci */
const PAMIEC_MS = 15 * 60_000
const NIE_DA_SIE_MS = 60_000
/** Tyle milisekund wolno liczyć trasy w jednym takcie */
const NA_TAKT = 1.5
/** Zwodzony zaczyna się podnosić na tyle sekund przed statkiem */
const DZWONEK_S = 13

/** Trasa jednego rodzaju statku w jedną stronę, razem ze sposobem odbicia od brzegu */
interface Szlak {
  tor: Tor
  droga: Droga
  obrot?: Rejs['obrot']
  /** Pola pod kadłubem w kolejnych krokach i kierunek, w którym się przez nie płynie */
  pod: number[][]
  kier: Uint8Array
  /** Czy wolno tu stanąć, nie zagradzając innym; liczone od nowa, gdy przybędzie tras */
  wolno: Int8Array
  wersja: number
  uzyty: number
}

/** Dwie strony tej samej drogi liczą się razem */
interface Para {
  type: StatekType
  wynik: [Wynik, Wynik] | null
  praca: Generator<void, [Wynik, Wynik]> | null
  szlaki: Map<string, Szlak>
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
  /** Zwodzony, przed którym stoi */
  most: number | null
  /** Od kiedy zawadza mu statek spoza kursu */
  zawada: number | null
  /** Nie chce się minąć z innym, więc stoi na redzie */
  reda: number | null
}

export interface RuchWodny {
  view: SeaView
  kursy: Map<number, Kurs>
  /** Pole wody -> statek, który je zajął */
  woda: Map<number, number>
  pary: Map<string, Para>
  /** Które trasy przechodzą przez pole i w którą stronę */
  uzycie: Map<number, {szlak: Szlak; kier: number}[]>
  wersja: number
  kolejka: Set<Para>
}

const ruchy = new WeakMap<Game, RuchWodny>()

export function ruchOf(g: Game): RuchWodny {
  let r = ruchy.get(g)
  if (!r)
    ruchy.set(
      g,
      (r = {view: wodaOf(g.world), kursy: new Map(), woda: new Map(), pary: new Map(), uzycie: new Map(), wersja: 1, kolejka: new Set()})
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

/** Prom z autami staje dziobem do brzegu, bo inaczej nie miałby jak ich wypuścić */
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
    para = {type, wynik: null, praca: null, szlaki: new Map(), od: g.time, uzyta: g.time}
    if (ma && mb) {
      para.praca = wytycz(g.world, r.view, type, ma, mb)
      r.kolejka.add(para)
    } else {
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

/** Trasa z przystani do przystani albo powód, dla którego jej nie ma; null = jeszcze się liczy */
export function trasaWodna(g: Game, type: StatekType, a: Przystan, b: Przystan): Wynik | null {
  return paraOf(g, type, a, b).wynik?.[a.id < b.id ? 0 : 1] ?? null
}

/** Co takt: najwyżej chwila na trasy, choćby czekało ich sto */
export function liczTrasy(g: Game, until = performance.now() + NA_TAKT): void {
  const {kolejka} = ruchOf(g)
  for (const para of kolejka) {
    for (;;) {
      const step = para.praca!.next()
      if (step.done) {
        para.wynik = step.value
        para.praca = null
        para.od = g.time
        kolejka.delete(para)
        // Od razu wiadomo, którędy popłyną, więc nikt nie stanie tam, gdzie zaraz zagrodzi im drogę
        for (const [i, {droga}] of para.wynik.entries()) if (droga) for (const rufa of odbicia(para.type, droga)) szlakPary(g, para, i, rufa)
        break
      }
      if (performance.now() > until) return
    }
    if (performance.now() > until) return
  }
}

const osma = (kat: number): number => ((Math.round((kat * 4) / Math.PI) % 8) + 8) % 8
const przeciw = (a: number, b: number): boolean => Math.min((a - b + 8) % 8, (b - a + 8) % 8) > 1

function nowySzlak(g: Game, type: StatekType, droga: Droga, obrot: Rejs['obrot'], wspolny: boolean): Szlak {
  const r = ruchOf(g)
  const {tor} = droga
  const n = Math.ceil(tor.dlugosc / KROK)
  const pod: number[][] = []
  const kier = new Uint8Array(n + 1)
  for (let i = 0; i <= n; i++) {
    const poza = pozaNa(tor, type, Math.min(tor.dlugosc, i * KROK), obrot)
    pod.push(polaPod(type, poza))
    kier[i] = osma(tor.kat(Math.min(tor.dlugosc, i * KROK), 0.6))
  }
  const szlak: Szlak = {tor, droga, ...(obrot && {obrot}), pod, kier, wolno: new Int8Array(n + 1), wersja: 0, uzyty: g.time}
  if (!wspolny) return szlak
  r.wersja++
  const byly = new Set<number>()
  for (const [i, pola] of pod.entries())
    for (const key of pola) {
      const id = key * 8 + kier[i]!
      if (byly.has(id)) continue
      byly.add(id)
      const tu = r.uzycie.get(key)
      if (tu) tu.push({szlak, kier: kier[i]!})
      else r.uzycie.set(key, [{szlak, kier: kier[i]!}])
    }
  return szlak
}

function zapomnij(r: RuchWodny, key: string, para: Para): void {
  r.pary.delete(key)
  r.kolejka.delete(para)
  const stare = new Set(para.szlaki.values())
  if (!stare.size) return
  r.wersja++
  for (const szlak of stare)
    for (const pola of szlak.pod)
      for (const pole of pola) {
        const tu = r.uzycie.get(pole)
        if (!tu) continue
        const zostaje = tu.filter(u => !stare.has(u.szlak))
        if (zostaje.length) r.uzycie.set(pole, zostaje)
        else r.uzycie.delete(pole)
      }
}

/** Ktoś zbudował albo zburzył coś na wodzie: trasy przez to miejsce i te, których nie było, liczą się od nowa */
export function zmianaNaWodzie(g: Game, pola: readonly Point[]): void {
  const r = ruchOf(g)
  if (!r.pary.size) return
  const trafione = new Set<Szlak>()
  for (const p of pola)
    for (let dx = -1; dx <= 1; dx++)
      for (let dy = -1; dy <= 1; dy++) for (const u of r.uzycie.get(tileKey(p.x + dx, p.y + dy)) ?? []) trafione.add(u.szlak)
  for (const [key, para] of r.pary) {
    const zla = !para.wynik || para.wynik.some(w => !w.droga) || [...para.szlaki.values()].some(s => trafione.has(s))
    if (zla) zapomnij(r, key, para)
  }
  // Kto już płynie taką trasą, ten sprawdza, czy ma jeszcze przed sobą wodę
  for (const k of r.kursy.values()) {
    if (!k.szlak || !k.rejs || !trafione.has(k.szlak)) continue
    const {s} = gdzie(k.rejs, k.type, g.time)
    for (let i = Math.floor(s / KROK); i < k.szlak.pod.length; i++) {
      if (!touches(r.view, k.type, pozaNa(k.szlak.tor, k.type, Math.min(k.szlak.tor.dlugosc, i * KROK), k.szlak.obrot)).n) continue
      zboczyl(g, k)
      break
    }
  }
}

/** Trasa się urwała: statek staje i szuka drogi od miejsca, w którym jest */
function zboczyl(g: Game, k: Kurs): void {
  const {type, s, szlak, rejs} = k
  if (szlak && rejs) {
    const at = gdzie(rejs, type, g.time)
    Object.assign(s, {v: 0})
    postaw(g, k, pozaNa(szlak.tor, type, at.s, szlak.obrot))
  }
  k.szlak = k.rejs = null
  k.cel = null
  k.przy = null
  zajmij(ruchOf(g), k, polaPod(type, s))
  showStatek(g, s)
}

// --- Woda na wyłączność ---

function zajmij(r: RuchWodny, k: Kurs, pola: Iterable<number>): void {
  const nowe = new Set(pola)
  for (const key of k.zajete) if (!nowe.has(key) && r.woda.get(key) === k.s.id) r.woda.delete(key)
  for (const key of nowe) r.woda.set(key, k.s.id)
  k.zajete = nowe
}

/** Czy statek stojący w tym kroku trasy nie zagrodzi drogi tym, którzy płyną inaczej niż on */
function wolnoStac(r: RuchWodny, szlak: Szlak, i: number): boolean {
  if (szlak.wersja !== r.wersja) {
    szlak.wolno.fill(0)
    szlak.wersja = r.wersja
  }
  const known = szlak.wolno[i]!
  if (known) return known > 0
  const ok = szlak.pod[i]!.every(key => (r.uzycie.get(key) ?? []).every(u => u.szlak === szlak || !przeciw(u.kier, szlak.kier[i]!)))
  szlak.wolno[i] = ok ? 1 : -1
  return ok
}

/** Zajmuje wodę dalej na trasie, aż do następnego miejsca, w którym wolno stać. False = ktoś tam jest. */
function dalejWoda(r: RuchWodny, k: Kurs, tu: number): boolean {
  const {szlak, s} = k
  if (!szlak) return false
  const koniec = szlak.pod.length - 1
  if (k.wziete >= koniec) return true
  let dobry = -1
  let kto: number | null = null
  for (let i = k.wziete + 1; i <= koniec; i++) {
    const obcy = szlak.pod[i]!.find(key => (r.woda.get(key) ?? s.id) !== s.id)
    if (obcy !== undefined) {
      kto = r.woda.get(obcy)!
      break
    }
    if (i === koniec || wolnoStac(r, szlak, i)) dobry = i
    if (dobry >= 0 && i > tu + ZAPAS) break
  }
  k.czekaNa = dobry < 0 ? kto : null
  if (dobry < 0) return false
  k.wziete = dobry
  zajmij(r, k, pasmo(szlak, tu, dobry))
  return true
}

function* pasmo(szlak: Szlak, od: number, az: number): Generator<number> {
  for (let i = Math.max(0, od); i <= az; i++) yield* szlak.pod[i]!
}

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
    most: null,
    zawada: null,
    reda: null
  }
  r.kursy.set(s.id, k)
  armadaOf(g).zKapitanem.add(s.id)
  zajmij(r, k, polaPod(type, s))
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
  k.s.angle = angle
  placeStatek(g, k.s, x, y)
}

export type Wyjscie = 'plynie' | 'liczy' | 'czeka' | Brak

/** Odbija od brzegu i płynie do przystani `do`. Dopóki woda przed nim jest zajęta, stoi i pyta się go jeszcze raz. */
export function wyrusz(g: Game, k: Kurs, od: Przystan | null, dokad: Przystan): Wyjscie {
  const r = ruchOf(g)
  if (!k.szlak || k.cel !== dokad.id) {
    const szlak = od ? miedzy(g, k, od, dokad) : zWody(g, k, dokad)
    if (szlak === 'liczy' || 'text' in szlak) return szlak
    k.szlak = szlak
    k.cel = dokad.id
    k.wziete = -1
  }
  k.szlak.uzyty = g.time
  if (!dalejWoda(r, k, 0)) return 'czeka'
  k.przy = null
  k.reda = null
  puszczaj(g, k, 0, 0)
  return 'plynie'
}

function miedzy(g: Game, k: Kurs, od: Przystan, dokad: Przystan): Szlak | 'liczy' | Brak {
  const para = paraOf(g, k.type, od, dokad)
  const wynik = para.wynik?.[od.id < dokad.id ? 0 : 1]
  if (!wynik) return 'liczy'
  if (!wynik.droga) return wynik.brak
  return szlakPary(g, para, od.id < dokad.id ? 0 : 1, Math.abs(krazy(k.s.angle - wynik.droga.tor.kat(0, 0.6))) > 1.5)
}

/** Czy statek może odbić od brzegu dziobem, a czy rufą: prom, który zawsze staje dziobem do brzegu, tylko rufą */
const odbicia = (type: StatekType, droga: Droga): boolean[] => (dziobem(type) && !type.dwustronny && droga.obrotnica ? [true] : [false, true])

function szlakPary(g: Game, para: Para, strona: number, rufa: boolean): Szlak {
  const key = `${strona}${rufa}`
  let szlak = para.szlaki.get(key)
  if (szlak) return szlak
  const {type} = para
  const droga = para.wynik![strona]!.droga!
  // Dwustronny płynie raz jednym, raz drugim końcem do przodu, a kto nie ma gdzie się obrócić, ten całą drogę rufą
  const obrot: Rejs['obrot'] = !rufa ? undefined : [Math.PI, ...(type.dwustronny || !droga.obrotnica ? ([1e6, 1] as const) : droga.obrotnica)]
  para.szlaki.set(key, (szlak = nowySzlak(g, type, droga, obrot, true)))
  return szlak
}

const zWodyLiczy = new WeakMap<Kurs, {cel: number; praca: Generator<void, [Wynik, Wynik]>}>()

/** Droga z miejsca, w którym statek akurat jest: po zatrudnieniu, po restarcie albo gdy ktoś zagrodził trasę */
function zWody(g: Game, k: Kurs, dokad: Przystan): Szlak | 'liczy' | Brak {
  const r = ruchOf(g)
  const {type, s} = k
  let w = zWodyLiczy.get(k)
  if (w?.cel !== dokad.id) {
    const b = miejsceDla(r.view, type, dokad, dziobem(type))
    if (!b) return {text: 'Ten statek się przy tej przystani nie zmieści.', x: dokad.x + 0.5, y: dokad.y + 0.5}
    const kierunki = [0, 1, 2, 3, 4, 5, 6, 7].map(i => (i * Math.PI) / 4)
    zWodyLiczy.set(
      k,
      (w = {cel: dokad.id, praca: wytycz(g.world, r.view, type, {x: s.x, y: s.y, angle: s.angle, wyjscia: [s.angle, ...kierunki]}, b)})
    )
  }
  const until = performance.now() + NA_TAKT
  for (;;) {
    const step = w.praca.next()
    if (step.done) {
      zWodyLiczy.delete(k)
      const [{droga, brak}] = step.value
      if (!droga) return brak
      const kat = krazy(s.angle - droga.tor.kat(0, 0.6))
      return nowySzlak(g, type, droga, Math.abs(kat) > 0.05 ? [kat, 0, Math.max(1.6, type.length * 1.15)] : undefined, false)
    }
    if (performance.now() > until) return 'liczy'
  }
}

const krazy = (a: number): number => Math.atan2(Math.sin(a), Math.cos(a))

/** Nowa wiadomość o ruchu: od tej chwili, z tego miejsca i z tą prędkością */
function puszczaj(g: Game, k: Kurs, s: number, v: number, stop?: number): void {
  const {tor, obrot} = k.szlak!
  const {pace} = seaAt(ruchOf(g).view, k.type, k.s.x, k.s.y, g.time)
  k.rejs = {
    tor: tor.zapis as number[],
    at: g.time,
    s: Math.round(s * 1000) / 1000,
    v: Math.round(v * 1000) / 1000,
    tempo: Math.round(pace * 100) / 100,
    ...(stop !== undefined && {stop: Math.round(stop * 1000) / 1000}),
    ...(obrot && {obrot})
  }
  showStatek(g, k.s)
}

/** Pierwsze miejsce trasy, na którym stoi statek spoza kursów */
function obcyNa(g: Game, k: Kurs, od: number, az: number): {s: number; kto: Statek} | null {
  const {tor, obrot} = k.szlak!
  const [srodek, reach] = [tor.punkt((od + az) / 2), (az - od) / 2 + (k.type.length + LONGEST) / 2 + 1]
  const r = ruchOf(g)
  const inne: Statek[] = []
  for (const id of g.world.statekGrid.near(srodek.x, srodek.y, reach)) {
    const o = g.world.statki.get(id)!
    if (id !== k.s.id && afloat(o) && !r.kursy.has(id)) inne.push(o)
  }
  if (!inne.length) return null
  for (let s = od; s <= az; s += 1) {
    const poza = pozaNa(tor, k.type, s, obrot)
    for (const o of inne) if (hullGap(k.type, poza, statekType(o.type), o).gap < 0.3) return {s, kto: o}
  }
  return null
}

/** Holownik zabiera statek z drogi tam, gdzie nic nie pływa */
function zDrogi(g: Game, o: Statek): boolean {
  const {uzycie} = ruchOf(g)
  const type = statekType(o.type)
  return tow(g, o, at => polaPod(type, at).every(key => !uzycie.has(key)))
}

function plyn(g: Game, r: RuchWodny, k: Kurs): boolean {
  const {type, s: statek, szlak, rejs} = k
  if (!szlak || !rejs) return false
  const {s, v} = gdzie(rejs, type, g.time)
  const poza = pozaNa(szlak.tor, type, s, szlak.obrot)
  postaw(g, k, poza)
  statek.v = Math.abs(krazy(poza.angle - szlak.tor.kat(s, 0.6))) > Math.PI / 2 ? -v : v
  const wszystko = szlak.tor.dlugosc
  if (s >= wszystko - 1e-3) return true

  const tu = Math.floor(s / KROK)
  const koniec = szlak.pod.length - 1
  if (g.tick % 10 === statek.id % 10) zajmij(r, k, pasmo(szlak, tu, k.wziete))
  // Tyle wody statek potrzebuje, żeby jeszcze stanąć, zanim serwer powie o tym sąsiadom
  const potrzeba = s + drogaHamowania(type, v) * 1.1 + v * 0.5
  if (k.wziete < koniec && k.wziete * KROK - potrzeba < 3 && (g.tick + statek.id) % 3 === 0) dalejWoda(r, k, tu)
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
    if (!obcy) k.zawada = null
    else {
      k.zawada ??= g.time
      const {kto} = obcy
      const spi = idle(g, kto)
      if (!spi && g.time - k.zawada > 2000 && g.time - k.zawada < 2400)
        g.out.chunk(chunkAt(statek.x, statek.y), 'efekt', {t: 'syrena', statek: statek.id, x: statek.x, y: statek.y})
      if ((spi || g.time - k.zawada > CIERPLIWOSC_MS) && zDrogi(g, kto)) k.zawada = null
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

/** Statki czekają na siebie w kółko: ten, który ma mniej do stracenia, schodzi na redę i przepuszcza resztę */
function rozplacz(g: Game, r: RuchWodny): void {
  for (const k of r.kursy.values()) {
    if (k.czekaNa === null || k.stoi === null || g.time - k.stoi < KLINCZ_MS) continue
    const krag: Kurs[] = [k]
    for (let next = r.kursy.get(k.czekaNa); next; next = next.czekaNa === null ? undefined : r.kursy.get(next.czekaNa)) {
      if (next === k) {
        const luzny = krag.reduce((a, b) => ((b.s.guests?.n ?? 0) < (a.s.guests?.n ?? 0) || b.s.id > a.s.id ? b : a))
        naRede(g, r, luzny)
        return
      }
      if (krag.includes(next) || krag.length > 20) break
      krag.push(next)
    }
  }
}

function naRede(g: Game, r: RuchWodny, k: Kurs): void {
  const wolne = (p: Pose): boolean => polaPod(k.type, p).every(key => !r.uzycie.has(key) && (r.woda.get(key) ?? k.s.id) === k.s.id)
  // Gdy cała rzeka jest jednym torem wodnym, holownik wyciąga statek choćby na sąsiednie jezioro
  const at = redaBlisko(r.view, k.type, k.s, wolne) ?? mooringNear(g, k.s, k.type, 60, {me: k.s, ok: wolne})
  if (!at) return
  k.szlak = k.rejs = null
  k.cel = k.przy = null
  k.czekaNa = null
  k.reda = g.time
  k.stoi = g.time
  k.s.v = 0
  postaw(g, k, at)
  zajmij(r, k, polaPod(k.type, k.s))
  showStatek(g, k.s)
}

/** Dwa razy na sekundę zegara symulacji mało, a co takt nikt nie zauważy: statki płyną co drugi takt */
export function stepRuch(g: Game, dobil: (k: Kurs) => void): void {
  const r = ruchOf(g)
  if (r.kolejka.size) liczTrasy(g)
  for (const k of r.kursy.values()) {
    if (!k.rejs || (g.tick + k.s.id) % 2) continue
    const przed = [k.s.x, k.s.y] as const
    const koniec = plyn(g, r, k)
    if (k.s.x !== przed[0] || k.s.y !== przed[1]) for (const p of crewOn(g, k.s)) g.carry(p, k.s.x, k.s.y)
    if (!koniec) continue
    k.przy = k.cel
    k.cel = null
    k.szlak = k.rejs = null
    k.stoi = g.time
    k.s.v = 0
    zajmij(r, k, polaPod(k.type, k.s))
    showStatek(g, k.s)
    g.world.touch('statek', k.s)
    dobil(k)
  }
  if (g.tick % 50 === 0) rozplacz(g, r)
  if (g.tick % 600 === 0) for (const [key, para] of r.pary) if (g.time - para.uzyta > PAMIEC_MS && !wUzyciu(r, para)) zapomnij(r, key, para)
}

function wUzyciu(r: RuchWodny, para: Para): boolean {
  const szlaki = new Set(para.szlaki.values())
  for (const k of r.kursy.values()) if (k.szlak && szlaki.has(k.szlak)) return true
  return false
}

/** Jak daleko od przystani jest statek, licząc od jego środka */
export const dalekoOd = (s: Statek, p: Przystan): number => distance(s.x, s.y, p.x + 0.5, p.y + 0.5)

import {autoType} from '../../shared/catalog/auta.ts'
import {carMask, drogaPod} from '../../shared/drogi.ts'
import {clamp, distance, type Point, tileKey} from '../../shared/geo.ts'
import {type Msg, msg} from '../../shared/i18n/tlumacz.ts'
import {paceAt, topAt} from '../../shared/jazda.ts'
import {
  cenaTaxi,
  CZEKA_MS,
  CZEKA_NA_ZNAJOMEGO_MS,
  DOJSCIE,
  PASY_MS,
  type StanTaxi,
  TAXI_TYP,
  type TaxiInfo,
  type Wycena,
  ZA_BLISKO,
  ZA_DALEKO,
  ZARTY,
  zwrotTaxi
} from '../../shared/taksowka.ts'
import {opens} from '../../shared/zwodzone.ts'
import {plotAt} from '../../shared/ziemia.ts'
import type {Game} from '../game.ts'
import type {Auto, Player} from '../types.ts'
import {crewOf, dropAuto, fleetOf, getOut, pasTrasy, placeAuto, putRobot, sendHome, walkersNear} from './auta.ts'
import {autobusW, rogatkiZamkniete} from './autobusy.ts'
import {doUlicy, ulicami, uprosc} from './drogami.ts'
import {driveRoute, roadAway} from './trasa.ts'

/**
 * Taksówka jedzie po gotowej linii: cała droga, zakręty i hamowanie są policzone przed ruszeniem, więc cena i czas są znane
 * z góry, a w takcie serwera zostaje przesunięcie o kawałek i spojrzenie, czy nic nie stoi na drodze.
 */
export interface Linia {
  path: Point[]
  x: number[]
  y: number[]
  /** Droga i czas od początku do punktu oraz największa prędkość w punkcie */
  s: number[]
  t: number[]
  v: number[]
  /** Kawałki, przed którymi trzeba czasem stanąć: przejazdy przez tory i mosty zwodzone */
  stop: {od: number; do: number; klucze: number[]; most: Point | null}[]
}

interface Kurs extends Wycena {
  linia: Linia
  cel: Point
  kto: number
  /** Skąd i kiedy padło pytanie */
  tu: Point
  at: number
}

export interface Taxi {
  dla: Player
  kurs: Kurs
  stan: StanTaxi
  linia: Linia
  s: number
  i: number
  v: number
  /** Przesunięcie na lewy pas przy wymijaniu, w polach */
  bok: number
  do: number
  zart: number
  oplacona: boolean
  /** Kto chce wysiąść wcześniej; gdy jest wśród nich ten, kto zamówił, kurs się kończy */
  wysiada: Set<number>
  /** Kiedy ostatnio trąbiła */
  trabi: number
}

const TYP = autoType(TAXI_TYP)
const HAMUJE = 11
/** Tyle przyspieszenia w bok wytrzymują opony i pasażer */
const W_BOK = 15
const NAJWOLNIEJ = 2.6
/** Na dziurawej drodze kupione auta zwalniają bardziej, bo taksówkarz zna na pamięć każdą dziurę */
const PO_DZIURACH = 8.5
/** Tak daleko przed torami i mostem staje */
const PRZED = 0.9
/** Przed człowiekiem na jezdni zwalnia do tylu, a potem go objeżdża */
const PRZY_LUDZIACH = 2.2
/** O tyle przesuwa się na lewy pas, gdy kogoś wymija */
const WYMIJANIE = 0.3
/** Z tylu pól drogi nadjeżdża */
const NADJEZDZA = 26

const taksowki = new WeakMap<Game, Map<number, Taxi>>()
/** Auto -> jego kurs */
export function taxiOf(g: Game): Map<number, Taxi> {
  let all = taksowki.get(g)
  if (!all) taksowki.set(g, (all = new Map()))
  return all
}
export const mojaTaxi = (g: Game, p: Player): {a: Auto; taxi: Taxi} | null => {
  for (const [id, taxi] of taxiOf(g)) {
    const a = g.world.autos.get(id)
    if (a && taxi.dla === p) return {a, taxi}
  }
  return null
}

const bend = (from: number, to: number): number => Math.atan2(Math.sin(to - from), Math.cos(to - from))

/** Środki pasa na kolejnych polach, z wygładzonymi rogami i z prędkością, która zdąży opaść przed każdym zakrętem */
export function* linia(g: Game, path: Point[], start: Point | null = null): Generator<void, Linia> {
  let x: number[] = []
  let y: number[] = []
  for (let i = 0; i < path.length; i++) {
    const q = pasTrasy(g, path, i)
    x.push(q.x)
    y.push(q.y)
    if (i % 100 === 99) yield
  }
  if (start && (x.length < 2 || distance(x[0]!, y[0]!, start.x, start.y) > 0.05)) {
    x.unshift(start.x)
    y.unshift(start.y)
  }
  for (let raz = 0; raz < 2 && x.length > 2; raz++) {
    const nx = [x[0]!]
    const ny = [y[0]!]
    for (let i = 0; i + 1 < x.length; i++) {
      const [ax, ay, bx, by] = [x[i]!, y[i]!, x[i + 1]!, y[i + 1]!]
      if (i) {
        nx.push(ax * 0.75 + bx * 0.25)
        ny.push(ay * 0.75 + by * 0.25)
      }
      if (i + 2 < x.length) {
        nx.push(ax * 0.25 + bx * 0.75)
        ny.push(ay * 0.25 + by * 0.75)
      }
    }
    nx.push(x.at(-1)!)
    ny.push(y.at(-1)!)
    x = nx
    y = ny
  }
  const n = x.length
  const s = [0]
  for (let i = 1; i < n; i++) s.push(s[i - 1]! + Math.hypot(x[i]! - x[i - 1]!, y[i]! - y[i - 1]!))
  const v: number[] = []
  const stop: Linia['stop'] = []
  let pole = -1
  let top = TYP.speed
  for (let i = 0; i < n; i++) {
    if (i % 200 === 199) yield
    const [tx, ty] = [Math.floor(x[i]!), Math.floor(y[i]!)]
    const key = tileKey(tx, ty)
    if (key !== pole) {
      pole = key
      const gora = !carMask(g.world, tx, ty) && g.world.spis.na(tx, ty).length > 0
      top = Math.max(PO_DZIURACH, topAt(TYP, paceAt(g.world, x[i]!, y[i]!, gora ? 1 : 0)))
      const most = g.world.bridgeInfo(tx, ty)
      const zwodzony = most !== undefined && opens(most.type)
      if (!gora && (zwodzony || g.world.rail(tx, ty) || g.world.tram(tx, ty))) {
        const last = stop.at(-1)
        if (last && s[i]! - last.do < 1.6) {
          last.do = s[i]! + 1
          last.klucze.push(key)
          if (zwodzony) last.most ??= {x: tx, y: ty}
        } else stop.push({od: s[i]!, do: s[i]! + 1, klucze: [key], most: zwodzony ? {x: tx, y: ty} : null})
      }
    }
    // Promień zakrętu z trzech punktów, po kilka kroków w każdą stronę, bo sąsiednie leżą za blisko siebie
    const [o, q] = [Math.max(0, i - 3), Math.min(n - 1, i + 3)]
    const skret = Math.abs(bend(Math.atan2(y[i]! - y[o]!, x[i]! - x[o]!), Math.atan2(y[q]! - y[i]!, x[q]! - x[i]!)))
    const luk = o === i || q === i || skret < 0.08 ? Infinity : (s[q]! - s[o]!) / 2 / skret
    v.push(Math.min(top, Math.max(NAJWOLNIEJ, Math.sqrt(W_BOK * luk))))
  }
  if (n) v[n - 1] = 0
  for (let i = n - 2; i >= 0; i--) v[i] = Math.min(v[i]!, Math.sqrt(v[i + 1]! ** 2 + 2 * HAMUJE * (s[i + 1]! - s[i]!)))
  const t = [0]
  let teraz = 0
  for (let i = 1; i < n; i++) {
    const ds = s[i]! - s[i - 1]!
    const dalej = Math.min(v[i]!, Math.sqrt(teraz ** 2 + 2 * TYP.acc * ds))
    t.push(t[i - 1]! + ds / Math.max(0.5, (teraz + dalej) / 2))
    teraz = dalej
  }
  return {path, x, y, s, t, v, stop}
}

/** Wycena kursu albo powód, dla którego nikt nie przyjedzie */
export function* wycen(g: Game, p: Player, cel: Point): Generator<void, Kurs | Msg> {
  const {explored} = g.sessions.get(p.id)!
  const prosto = distance(p.x, p.y, cel.x + 0.5, cel.y + 0.5)
  const tu = {x: p.x, y: p.y}
  if (prosto < ZA_BLISKO) return msg('To {n} {n|pole|pola|pól} stąd. Na piechotę będzie szybciej.', {n: Math.max(1, Math.round(prosto))})
  if (prosto > ZA_DALEKO) return 'Aż tak daleko żaden kierowca nie pojedzie.'
  const skad = yield* doUlicy(g, p, DOJSCIE)
  if (!skad) return msg('W promieniu {n} pól nie ma drogi, więc nie ma jak podjechać.', {n: DOJSCIE})
  const {path, reszta} = yield* ulicami(g, explored, skad, cel)
  const dokad = path.at(-1)!
  // Kurs ma coś dać: kto po nim ma dalej iść pół drogi, ten poczuje się oszukany
  if (path.length < 4 || reszta > prosto * 0.55) return 'Nie ma tam drogi, którą dałoby się dojechać.'
  const gotowa = yield* linia(g, path)
  const pola = Math.round(gotowa.s.at(-1)!)
  return {
    cena: cenaTaxi(pola),
    s: Math.round(gotowa.t.at(-1)!),
    pola,
    skad: {x: skad.x, y: skad.y},
    dojscie: skad.far,
    dokad: {x: dokad.x, y: dokad.y},
    reszta: reszta < 4 ? 0 : Math.round(reszta),
    trasa: uprosc(gotowa.x, gotowa.y),
    linia: gotowa,
    cel,
    kto: p.id,
    tu,
    at: g.time
  }
}
export type {Kurs}

export const samaWycena = ({cena, s, pola, skad, dojscie, dokad, reszta, trasa}: Kurs): Wycena => ({
  cena,
  s,
  pola,
  skad,
  dojscie,
  dokad,
  reszta,
  trasa
})

const zaraz = <T>(praca: Generator<void, T>): T => {
  for (;;) {
    const krok = praca.next()
    if (krok.done) return krok.value
  }
}

/** Jedzie na miejsce z drogi za rogiem, a gdy ulica jest na to za krótka, po prostu już na niej stoi */
export function wyslij(g: Game, p: Player, kurs: Kurs): Auto {
  const skad = {x: kurs.skad.x + 0.5, y: kurs.skad.y + 0.5}
  const z = roadAway(g.world, skad, NADJEZDZA, () => g.random())
  const path = (z && driveRoute(g.world, {x: z.x + 0.5, y: z.y + 0.5}, skad, 2500)) ?? [kurs.skad]
  const a = putRobot(g, TAXI_TYP, 'taksowkarz', path, null)
  a.driver = {kind: 'taksowkarz', dla: p.id}
  const dojazd = zaraz(linia(g, path, path.length > 1 ? null : skad))
  const taxi: Taxi = {
    dla: p,
    kurs,
    stan: 'podjezdza',
    linia: dojazd,
    s: 0,
    i: 0,
    v: 0,
    bok: 0,
    do: g.time + (dojazd.t.at(-1) ?? 0) * 1000,
    zart: Math.floor(g.random() * ZARTY.length),
    oplacona: false,
    wysiada: new Set(),
    trabi: 0
  }
  taxiOf(g).set(a.id, taxi)
  fleetOf(g).trips.get(a.id)!.taxi = taxi
  powiedz(g, a, taxi)
  g.autosChanged.add(a)
  return a
}

/** Mówi o kursie temu, kto zamówił, i każdemu, kto siedzi w środku */
export function powiedz(g: Game, a: Auto, taxi: Taxi): void {
  const info: TaxiInfo = {
    ...samaWycena(taxi.kurs),
    auto: a.id,
    dla: taxi.dla.id,
    stan: taxi.stan,
    do: taxi.do,
    cel: taxi.kurs.cel,
    zart: taxi.zart
  }
  for (const p of new Set([taxi.dla, ...crewOf(g, a)])) g.tell(p, {taxi: info})
}

/** Znajomy, który stoi obok i jeszcze może się zabrać */
const ktosObok = (g: Game, a: Auto, p: Player): boolean =>
  p.friends.some(id => {
    const q = g.sessions.get(id)?.player
    return q !== undefined && q.auto === null && q.riding === null && q.statek === null && distance(q.x, q.y, a.x, a.y) < 6
  })

/** Ktoś wsiadł: kto zamówił, ten płaci i kurs się zaczyna, a znajomy jedzie za darmo */
export function wsiadl(g: Game, a: Auto, p: Player): void {
  const taxi = taxiOf(g).get(a.id)
  if (!taxi) return
  if (p === taxi.dla) {
    taxi.stan = 'pasy'
    taxi.do = g.time + (crewOf(g, a).size < 2 && ktosObok(g, a, p) ? CZEKA_NA_ZNAJOMEGO_MS : PASY_MS)
  } else if (taxi.stan === 'pasy') taxi.do = Math.min(taxi.do, g.time + PASY_MS)
  powiedz(g, a, taxi)
}

/** Prośba o postój z tylnego siedzenia */
export function stan(g: Game, a: Auto, p: Player): void {
  const taxi = taxiOf(g).get(a.id)
  if (!taxi) return
  taxi.wysiada.add(p.id)
  if (taxi.stan === 'pasy') wysadz(g, a, taxi)
  else if (taxi.stan === 'wiezie') {
    taxi.stan = 'staje'
    powiedz(g, a, taxi)
  }
}

/** Oddaje za drogę, której taksówka już nie przejedzie. Drugi raz nie odda nic. */
function oddaj(g: Game, taxi: Taxi): number {
  const zwrot = taxi.oplacona ? zwrotTaxi(taxi.kurs.cena, taxi.s) : 0
  taxi.oplacona = false
  if (zwrot) g.earn(taxi.dla, zwrot, 'pojazdy')
  return zwrot
}
/** Zerwane połączenie i zamykany serwer to nie powód, żeby płacić za cały kurs. Bez `dla` rozlicza wszystkie. */
export function rozliczTaxi(g: Game, dla?: Player): void {
  for (const taxi of taxiOf(g).values()) if (!dla || taxi.dla === dla) oddaj(g, taxi)
}

/** Koniec: kto jest w środku, ten wysiada, a taksówka odjeżdża tam, skąd przyjechała */
export function zwolnij(g: Game, a: Auto, taxi: Taxi): void {
  oddaj(g, taxi)
  for (const q of Array.from(crewOf(g, a))) {
    getOut(g, q)
    g.tell(q, {taxi: null})
  }
  g.tell(taxi.dla, {taxi: null})
  taxiOf(g).delete(a.id)
  const t = fleetOf(g).trips.get(a.id)
  if (!t) return dropAuto(g, a)
  delete t.taxi
  const {path} = taxi.linia
  t.path = path
  t.i = clamp(Math.round((taxi.i / Math.max(1, taxi.linia.x.length)) * path.length), 1, path.length)
  a.driver = {kind: 'taksowkarz', dla: 0}
  sendHome(g, a, 2500)
}

/** Stanęła na czyjąś prośbę */
function wysadz(g: Game, a: Auto, taxi: Taxi): void {
  const {dla} = taxi
  if (!taxi.wysiada.has(dla.id) && crewOf(g, a).has(dla)) {
    for (const q of [...crewOf(g, a)].filter(one => taxi.wysiada.has(one.id))) {
      getOut(g, q)
      g.tell(q, {taxi: null})
    }
    taxi.wysiada.clear()
    // Przed ruszeniem nikt jeszcze nie zapłacił, więc taksówka dalej tylko czeka na zapięcie pasów
    if (taxi.oplacona) taxi.stan = 'wiezie'
    return taxi.oplacona ? zmierz(g, a, taxi) : undefined
  }
  const zwrot = oddaj(g, taxi)
  g.toast(dla, zwrot ? msg('Kurs skrócony. Kierowca oddaje {ile:zl}.', {ile: zwrot}) : 'Kurs skrócony.', 'info')
  zwolnij(g, a, taxi)
}

/** Od nowa liczy, kiedy będzie na miejscu, i mówi to pasażerom */
function zmierz(g: Game, a: Auto, taxi: Taxi): void {
  const {t} = taxi.linia
  taxi.do = g.time + (t.at(-1)! - t[taxi.i]!) * 1000
  powiedz(g, a, taxi)
}

function rusz(g: Game, a: Auto, taxi: Taxi): void {
  const {dla, kurs} = taxi
  if (dla.wanted) {
    g.toast(dla, 'Kierowca usłyszał syrenę i nagle przypomniał sobie o obiedzie.', 'zle')
    return zwolnij(g, a, taxi)
  }
  if (dla.money < kurs.cena) {
    g.toast(dla, msg('Kurs kosztuje {ile:zl}. Na kreskę nikt tu nie jeździ.', {ile: kurs.cena}), 'zle')
    return zwolnij(g, a, taxi)
  }
  g.earn(dla, -kurs.cena, 'pojazdy')
  Object.assign(taxi, {
    oplacona: true,
    stan: 'wiezie',
    // Taksówka stoi na swoim pasie, a droga może zaczynać się po drugiej stronie ulicy
    linia: zaraz(linia(g, kurs.linia.path, {x: a.x, y: a.y})),
    s: 0,
    i: 0,
    v: 0,
    bok: 0
  })
  zmierz(g, a, taxi)
}

function dojechala(g: Game, a: Auto, taxi: Taxi): void {
  const {kurs, dla} = taxi
  if (taxi.stan === 'podjezdza') {
    taxi.stan = 'czeka'
    taxi.do = g.time + CZEKA_MS
    g.autosChanged.add(a)
    g.out.chunk(g.world.kawalek(Math.floor(a.x), Math.floor(a.y)).key, 'efekt', {t: 'klakson', x: a.x, y: a.y})
    return powiedz(g, a, taxi)
  }
  a.v = 0
  // Kurs dojechał do końca, więc nie ma czego oddawać
  taxi.oplacona = false
  for (const q of crewOf(g, a))
    g.toast(
      q,
      kurs.reszta
        ? msg('Dalej drogi nie ma. Do celu {n} {n|pole|pola|pól} na piechotę.', {n: kurs.reszta})
        : q === dla
          ? 'Jesteśmy na miejscu. Proszę sprawdzić, czy nic nie zostało, na przykład lewy but.'
          : 'Jesteśmy na miejscu.',
      'dobrze'
    )
  zwolnij(g, a, taxi)
}

/** Ile wolno teraz jechać, gdy coś stoi przed maską */
function przeszkody(g: Game, a: Auto, taxi: Taxi, most: number): number {
  const {linia: l, s, v} = taxi
  const droga = (v * v) / (2 * HAMUJE) + 1.5
  for (const q of l.stop) {
    if (q.od - s > droga + PRZED) break
    // Kto już wjechał, ten zjeżdża z torów, a nie staje na nich
    if (q.od - s < PRZED - 0.4) continue
    const zamkniete =
      q.klucze.some(k => rogatkiZamkniete(g, k)) || (q.most !== null && g.world.bridgeInfo(q.most.x, q.most.y)?.lift !== undefined)
    if (zamkniete) most = Math.min(most, Math.sqrt(2 * HAMUJE * Math.max(0, q.od - s - PRZED)))
  }
  const [c, n] = [Math.cos(a.angle), Math.sin(a.angle)]
  const zasieg = 1.2 + v * 0.45
  let bok = 0
  for (const p of walkersNear(g, a.x, a.y, zasieg)) {
    const [dx, dy] = [p.x - a.x, p.y - a.y]
    const przed = dx * c + dy * n
    if (przed < 0 || przed > zasieg || Math.abs(dy * c - dx * n) > 0.4 || Math.abs((p.z ?? 0) - (a.z ?? 0)) > 0.4) continue
    most = Math.min(most, PRZY_LUDZIACH)
    bok = WYMIJANIE
    if (g.time - taxi.trabi < 2500) continue
    taxi.trabi = g.time
    g.out.chunk(g.world.kawalek(Math.floor(a.x), Math.floor(a.y)).key, 'efekt', {t: 'klakson', x: a.x, y: a.y})
  }
  for (const far of [0.8, 1.7, 2.8]) {
    if (bok) break
    const [x, y] = [a.x + c * far + n * taxi.bok, a.y + n * far - c * taxi.bok]
    if (autobusW(g, x, y, a.z ?? 0, 0.35, -1)) bok = WYMIJANIE
    for (const id of g.world.autoGrid.near(x, y, 0.5)) {
      const b = g.world.autos.get(id)!
      if (b !== a && Math.abs((b.z ?? 0) - (a.z ?? 0)) < 0.4 && distance(b.x, b.y, x, y) < 0.36) bok = WYMIJANIE
    }
  }
  taxi.bok += clamp(bok - taxi.bok, -0.05, 0.09)
  return most
}

/** Łuk węzła i estakada przechodzą też nad polami, na których mapa nie ma wpisanej drogi */
const jestDroga = ({world: w}: Game, x: number, y: number): boolean =>
  drogaPod(w, x, y) !== null || w.spis.na(Math.floor(x), Math.floor(y)).length > 0

/** Zamiast `rollTrip`: po wyznaczonej linii */
export function jedzTaxi(g: Game, a: Auto, taxi: Taxi, dt: number): void {
  const {dla} = taxi
  const wSrodku = crewOf(g, a)
  // Zniknął z gry albo wsiadł w coś innego
  if (!g.sessions.has(dla.id) || (!wSrodku.has(dla) && (taxi.stan === 'pasy' || taxi.stan === 'wiezie' || taxi.stan === 'staje')))
    return zwolnij(g, a, taxi)
  if (taxi.stan === 'czeka' || taxi.stan === 'pasy') {
    if (a.v) a.v = 0
    if (taxi.do > g.time) return
    if (taxi.stan === 'pasy') return rusz(g, a, taxi)
    g.toast(dla, 'Taksówka nie doczekała się pasażera i odjechała.', 'info')
    return zwolnij(g, a, taxi)
  }
  const l = taxi.linia
  const n = l.x.length
  const koniec = l.s.at(-1) ?? 0
  const top = taxi.stan === 'staje' ? 0 : przeszkody(g, a, taxi, l.v[Math.min(n - 1, taxi.i + 1)] ?? 0)
  const mial = taxi.v
  taxi.v = Math.max(
    0,
    mial + clamp(Math.max(top, taxi.stan === 'staje' ? 0 : Math.min(l.v[taxi.i] ?? 0, top)) - mial, -HAMUJE * dt, TYP.acc * dt)
  )
  let krok = taxi.v * dt
  // Ostatni kawałek dojeżdża powoli, a nie staje pół pola przed celem
  if (taxi.stan !== 'staje' && top === 0 && koniec - taxi.s < 1.2) krok = Math.max(krok, 0.06)
  taxi.s = Math.min(koniec, taxi.s + krok)
  while (taxi.i < n - 2 && l.s[taxi.i + 1]! <= taxi.s) taxi.i++
  const i = taxi.i
  const dalej = Math.min(n - 1, i + 1)
  if (!jestDroga(g, l.x[dalej]!, l.y[dalej]!)) {
    for (const p of new Set([dla, ...wSrodku])) g.toast(p, 'Ktoś rozebrał ulicę przed taksówką, więc dalej nie pojedzie.', 'zle')
    return zwolnij(g, a, taxi)
  }
  if (n > 1 && krok) {
    const k = clamp((taxi.s - l.s[i]!) / (l.s[i + 1]! - l.s[i]! || 1), 0, 1)
    const way = Math.atan2(l.y[i + 1]! - l.y[i]!, l.x[i + 1]! - l.x[i]!)
    const to = {
      x: l.x[i]! + (l.x[i + 1]! - l.x[i]!) * k + Math.sin(way) * taxi.bok,
      y: l.y[i]! + (l.y[i + 1]! - l.y[i]!) * k - Math.cos(way) * taxi.bok
    }
    const [ox, oy] = [a.x, a.y]
    // Na wiadukt wjeżdża się krok po kroku, bo z daleka nie widać, czy to górą, czy dołem
    const ile = Math.max(1, Math.ceil(distance(ox, oy, to.x, to.y) / 0.4))
    for (let q = 1; q <= ile; q++) placeAuto(g, a, ox + ((to.x - ox) * q) / ile, oy + ((to.y - oy) * q) / ile)
    a.angle += bend(a.angle, way) * Math.min(1, dt * 9)
    for (const p of wSrodku) {
      g.carry(p, a.x, a.y)
      if (plotAt(ox, oy) !== plotAt(a.x, a.y)) g.explore(p)
    }
  }
  a.v = taxi.v
  g.autosMoved.add(a)
  if (taxi.stan === 'staje') return taxi.v ? undefined : wysadz(g, a, taxi)
  if (taxi.s >= koniec - 0.02) {
    a.v = taxi.v = 0
    return dojechala(g, a, taxi)
  }
  // Postój przed rogatkami przesuwa przyjazd, a pasażer patrzy na zegar
  const naMiejscu = g.time + ((l.t.at(-1) ?? 0) - l.t[i]!) * 1000
  if (g.tick % 10 === 0 && Math.abs(naMiejscu - taxi.do) > 2500) {
    taxi.do = naMiejscu
    powiedz(g, a, taxi)
  }
}

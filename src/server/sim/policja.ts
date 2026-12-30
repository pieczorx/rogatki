import {autoType} from '../../shared/catalog/auta.ts'
import {chunkAt} from '../../shared/geo.ts'
import {msg} from '../../shared/i18n/tlumacz.ts'
import {CRIMES, fineFor} from '../../shared/jazda.ts'
import type {Crime} from '../../shared/protocol.ts'
import type {Random} from '../../shared/random.ts'
import {skutek} from '../../shared/skutki.ts'
import type {Game} from '../game.ts'
import type {Auto, Player} from '../types.ts'
import {type Wheel, bringBack, dropAuto, fleetOf, placeAuto, putRobot, sendHome} from './auta.ts'
import {driveRoute, roadAway} from './trasa.ts'

/** Tylu na stu ucieka. Reszcie radiowóz w końcu zajeżdża drogę. */
export const ESCAPE_ODDS = 0.02
const SHORTEST = 30
const LONGEST = 90
/** Tyle sekund trzeba stać przy radiowozie. Po stłuczce ma być czas wrzucić wsteczny. */
const HELD = 4
/** Po tylu sekundach nikt już nie uwierzy, że to była pomyłka */
const RUNNING = 20
const MOST_CARS = 4
/** Naraz tyle pościgów; dalsze czekają, aż wróci jakiś radiowóz */
const MOST_CHASES = 60

/** Los pościgu znany jest od początku, ale tylko serwerowi: gracz ma się bać do ostatniej sekundy */
export interface Fate {
  seconds: number
  escapes: boolean
}
export const drawFate = (random: Random): Fate => ({
  seconds: SHORTEST + random() * (LONGEST - SHORTEST),
  escapes: random() < ESCAPE_ODDS
})

export interface Chase {
  p: Player
  crimes: Set<Crime>
  since: number
  fate: Fate
  cars: Auto[]
  /** Ile sekund ścigany stoi z radiowozem przy zderzaku */
  held: number
  lost: number
  /** Czas minął: teraz zajeżdżają drogę */
  late: boolean
}

const all = new WeakMap<Game, Map<number, Chase>>()
export function chasesOf(g: Game): Map<number, Chase> {
  let map = all.get(g)
  if (!map) all.set(g, (map = new Map()))
  return map
}

function tellWanted(g: Game, c: Chase): void {
  const {p} = c
  const crime = CRIMES.find(one => c.crimes.has(one))!
  if (p.wanted?.crime === crime && p.wanted.cars === c.cars.length && !!p.wanted.late === c.late) return
  p.wanted = {crime, since: c.since, cars: c.cars.length, ...(c.late && {late: true})}
  g.tell(p, {wanted: p.wanted})
}

/** Ktoś widział przestępstwo: zaczyna się pościg */
export function accuse(g: Game, p: Player, crime: Crime): void {
  const chases = chasesOf(g)
  const known = chases.get(p.id)
  if (known) {
    known.crimes.add(crime)
    tellWanted(g, known)
    return
  }
  if (!g.isOnline(p.id) || chases.size >= MOST_CHASES) return
  const c: Chase = {p, crimes: new Set([crime]), since: g.time, fate: drawFate(g.random), cars: [], held: 0, lost: 0, late: false}
  chases.set(p.id, c)
  callCar(g, c)
  tellWanted(g, c)
}

function callCar(g: Game, c: Chase): void {
  const ahead = c.cars.length ? null : (g.world.autos.get(c.p.auto ?? -1)?.angle ?? null)
  const from = roadAway(g.world, c.p, 15 + c.cars.length * 4, g.random, ahead)
  const path = from && driveRoute(g.world, from, c.p, 2500)
  if (path) c.cars.push(putRobot(g, 'radiowoz', 'policja', path, null, c.p))
}

/** Stojące auto milczy, więc ostatnia zmierzona prędkość szybko przestaje być prawdą */
const drives = (g: Game, w: Wheel | undefined): w is Wheel => w !== undefined && g.time - w.at < 900

/** Jak szybko ucieka: autem mierzy to serwer, a na piechotę wystarczy zgadnąć */
function paceOf(g: Game, p: Player): number {
  if (p.auto === null) return 2.5
  const w = fleetOf(g).wheels.get(p.auto)
  return drives(g, w) ? w.pace : 0
}

function stepChase(g: Game, c: Chase): void {
  const {p, fate} = c
  const {trips} = fleetOf(g)
  if (!g.isOnline(p.id)) return caught(g, c, true)
  const passed = (g.time - c.since) / 1000
  if (passed > RUNNING) c.crimes.add('ucieczka')
  c.cars = c.cars.filter(a => trips.has(a.id))
  if (c.cars.length < Math.min(MOST_CARS, (c.crimes.has('predkosc') ? 1 : 2) + Math.floor(passed / 18))) callCar(g, c)
  const pace = paceOf(g, p)
  const late = (c.late = passed > fate.seconds && !fate.escapes)
  let near = Infinity
  for (const a of c.cars) {
    const t = trips.get(a.id)!
    const far = Math.hypot(a.x - p.x, a.y - p.y)
    // Kto został daleko z tyłu, ten nadjeżdża z innej strony
    if (far > 45) {
      dropAuto(g, a)
      continue
    }
    near = Math.min(near, far)
    // Zawsze trochę szybciej niż ścigany, a pod koniec bez litości
    t.speed = Math.min(16, Math.max(3.4, pace * (late ? 1.7 : 1.12) + 0.7 + Math.max(0, far - 6) * 0.3))
    t.slot = c.cars.indexOf(a)
    t.cutOff = late
    const path = driveRoute(g.world, a, p, 2500)
    if (path) {
      t.path = path
      t.i = Math.min(1, path.length - 1)
    }
  }
  tellWanted(g, c)
  c.held = near < 1.4 && pace < 1 ? c.held + 1 : Math.max(0, c.held - 0.5)
  c.lost = near === Infinity || near > 60 ? c.lost + 1 : 0
  if (c.held >= HELD) return caught(g, c, false)
  if (passed < fate.seconds) return
  if (fate.escapes) escaped(g, c)
  else if (near < 3.2) caught(g, c, false)
  // Szpital, pociąg albo wyspa bez drogi: od poczty nie ucieknie nikt
  else if (passed > fate.seconds + 15) caught(g, c, true)
}

function close(g: Game, c: Chase): void {
  chasesOf(g).delete(c.p.id)
  c.p.wanted = null
  g.tell(c.p, {wanted: null})
  g.sessions.get(c.p.id)?.ready.set('radar', g.time + 25_000)
}

/** Złapanie: mandat, a skradzione auto wraca do właściciela z zadośćuczynieniem wypłaconym z tego mandatu */
function caught(g: Game, c: Chase, byPost: boolean): void {
  const {p} = c
  const amount = fineFor(c.crimes, p.money)
  if (amount) g.earn(p, -amount, 'kary')
  const crime = CRIMES.find(one => c.crimes.has(one))!
  g.out.chunk(chunkAt(p.x, p.y), 'efekt', {t: 'mandat', player: p.id, x: p.x, y: p.y, amount, crime, escaped: false})
  if (byPost) g.toast(p, msg('Mandat przyszedł pocztą: {ile:zl}', {ile: amount}), 'zle')
  g.bump(p, 'mandaty')
  for (const a of fleetOf(g).stolen) {
    if (a.stolen?.by !== p.id) continue
    const owner = g.world.players.get(a.owner)
    const sorry = Math.min(Math.round(amount / 2), 100 + Math.round((autoType(a.type).price ?? 0) * 0.05))
    if (owner && sorry) g.earn(owner, sorry, 'kary')
    bringBack(g, a, sorry ? 'Odzyskane: {auto}. Zadośćuczynienie: {ile:zl}.' : undefined, sorry)
  }
  const mine = p.auto === null ? undefined : g.world.autos.get(p.auto)
  const w = mine && fleetOf(g).wheels.get(mine.id)
  if (mine && w?.player === p) {
    mine.v = 0
    w.pace = w.over = 0
    placeAuto(g, mine, mine.x, mine.y)
    g.tell(p, {x: mine.x, y: mine.y})
  }
  close(g, c)
  for (const a of c.cars) sendHome(g, a, 4000)
}

function escaped(g: Game, c: Chase): void {
  const {p} = c
  const crime = CRIMES.find(one => c.crimes.has(one))!
  g.out.chunk(chunkAt(p.x, p.y), 'efekt', {t: 'mandat', player: p.id, x: p.x, y: p.y, amount: 0, crime, escaped: true})
  g.bump(p, 'ucieczki')
  g.experience(p, 60)
  g.out.all('megafon', msg('Policja przyznaje: {imie} przepada bez śladu. Radiowozy szukają teraz drogi do bazy.', {imie: p.name}))
  close(g, c)
  for (const a of c.cars) sendHome(g, a, 9000)
}

/** Zdjęcie z fotoradaru zamiast pościgu: mandat bez rozmowy */
function snapshot(g: Game, p: Player): void {
  const amount = Math.round(fineFor(['predkosc'], p.money) / 2)
  if (amount) g.earn(p, -amount, 'kary')
  g.out.chunk(chunkAt(p.x, p.y), 'efekt', {t: 'mandat', player: p.id, x: p.x, y: p.y, amount, crime: 'predkosc', escaped: false})
  g.bump(p, 'mandaty')
  g.sessions.get(p.id)?.ready.set('radar', g.time + 20_000)
}

/** Szansa na sekundę, że ktoś zauważy: rośnie z nadwyżką prędkości i bliskością miasta */
export const noticeOdds = (excess: number, inTown: boolean): number => Math.min(0.5, (0.03 + excess * 0.16) * (inTown ? 1.6 : 0.6))

/** Tyle sekund jazdy pod prąd to jeszcze pomyłka */
const POD_PRAD = 4

function watchRoads(g: Game): void {
  for (const w of fleetOf(g).wheels.values()) {
    const p = w.player
    if (
      (w.over < 3 && w.prad < POD_PRAD) ||
      !drives(g, w) ||
      chasesOf(g).has(p.id) ||
      (g.sessions.get(p.id)?.ready.get('radar') ?? 0) > g.time
    )
      continue
    // Tego nie trzeba mierzyć radarem: z naprzeciwka dzwonią wszyscy naraz
    if (w.prad >= POD_PRAD) {
      accuse(g, p, 'podprad')
      continue
    }
    const [x, y] = [Math.floor(p.x), Math.floor(p.y)]
    // W śnieżycę i we mgle patrol widzi głównie własną maskę
    if (g.random() >= noticeOdds(w.excess, g.world.townAt(x, y) !== null) * skutek('policja', g.world.biome(x, y), g.time)) continue
    if (w.excess < 0.4 && g.random() < 0.4) snapshot(g, p)
    else accuse(g, p, 'predkosc')
  }
}

/** Co sekundę: radiowozy, mandaty i te dwa procent, którym się udaje. Każdy pościg w swoim takcie, bo radiowozy szukają drogi. */
export function stepPolice(g: Game): void {
  if (g.tick % 10 === 0) watchRoads(g)
  for (const c of chasesOf(g).values()) if ((g.tick + c.p.id) % 10 === 0) stepChase(g, c)
}

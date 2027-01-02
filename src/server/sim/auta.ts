import {autoType} from '../../shared/catalog/auta.ts'
import {buildingType} from '../../shared/catalog/buildings.ts'
import {statekType} from '../../shared/catalog/statki.ts'
import {carMask, drogaPod} from '../../shared/drogi.ts'
import {chunkAt, chunkKey, clamp, type Dir, DX, DY, hasDir, inWorld, type Point, toChunk, turn, UX, UY} from '../../shared/geo.ts'
import {
  AUTO_RADIUS,
  BUMPER,
  burn,
  farFrom,
  fillCost,
  footing,
  FUELS,
  HOSE,
  marginFor,
  onZebra,
  overLimit,
  paceAt,
  placeFor,
  shoveable,
  RUN_OVER,
  STOLEN_MS,
  topAt
} from '../../shared/jazda.ts'
import {type Msg, msg} from '../../shared/i18n/tlumacz.ts'
import type {AutoDriver} from '../../shared/protocol.ts'
import {czytaj, pasBlisko, podPrad} from '../../shared/pasy.ts'
import {dosun} from '../../shared/poklady.ts'
import {plotAt} from '../../shared/ziemia.ts'
import {barred, opens} from '../../shared/zwodzone.ts'
import type {Game} from '../game.ts'
import type {Auto, Building, Player} from '../types.ts'
import {naBok, odlacz, odlaczZWiescia, type Stanowisko, stepLadowanie, wznow} from './ladowanie.ts'
import {przezBramki} from './myto.ts'
import {nalej, SUCHO} from './paliwo.ts'
import {plow} from './pogoda.ts'
import {accuse, wylowiony} from './policja.ts'
import {jedzRadiowoz, nowyPatrol, type Patrol} from './radiowozy.ts'
import {getOn} from './statki.ts'
import {jedzTaxi, type Taxi} from './taksowka.ts'
import {clearWay, driveRoute, nearestRoad, nearestTile} from './trasa.ts'
import {drogaZWyjazdem} from './ubocze.ts'
import {runOver, sprawcaAuto} from './wypadki.ts'

/** Tyle stoi auto porzucone na środku ulicy, zanim ktoś je zepchnie na pobocze */
const STREET_MS = 8 * 60_000
/** Tyle po wejściu do gry nikt nie ginie, bo jeszcze nie widzi świata */
const NEWCOMER_MS = 8000
/** Odległość pasa od osi jezdni */
const LANE = 0.138

/** Auto prowadzone przez gracza: ile wolno mu przejechać i jak szybko naprawdę jedzie */
export interface Wheel {
  player: Player
  at: number
  stride: number
  most: number
  /** Zmierzona prędkość; tej z wiadomości nie wierzymy, bo decyduje o mandacie */
  pace: number
  /** Droga od ostatniego pomiaru: wiadomości przychodzą nierówno, czasem dwie w jednym takcie */
  gone: number
  measured: number
  /** Ile sekund jedzie za szybko i o jaką część ograniczenia */
  over: number
  excess: number
  /** Ile sekund jedzie pod prąd */
  prad: number
  told: number
  /** Skąd serwer właśnie zabrał auto. Wiadomości wysłane, zanim kierowca się o tym dowiedział, cofałyby je w to samo miejsce. */
  stad: (Point & {until: number}) | null
}

/** Auto, które prowadzi serwer */
export interface Trip {
  path: Point[]
  i: number
  state: 'jedzie' | 'stoi' | 'wraca'
  until: number
  done: ((a: Auto) => void) | null
  /** Radiowóz w pościgu; reszta, kurier i radiowóz w drodze do bazy, jedzie po cichu swoim pasem */
  patrol: Patrol | null
  /** Taksówka z zamówionym kursem; bez niego wraca do domu jak każdy */
  taxi?: Taxi
}

export interface Pump {
  auto: Auto
  stand: Building
  /** Ułamki złotówek, które jeszcze się nie uzbierały */
  owed: number
  share: number
  paid: number
}

export interface Fleet {
  crew: Map<number, Set<Player>>
  wheels: Map<number, Wheel>
  trips: Map<number, Trip>
  owned: Map<number, Set<Auto>>
  /** Auto na jezdni -> kiedy je zepchnąć */
  street: Map<number, number>
  stolen: Set<Auto>
  picks: Map<number, {auto: Auto; until: number}>
  pumps: Map<number, Pump>
  /** Ładowarki, przy których stoi albo czeka auto gracza, według numeru budynku; patrz ladowanie.ts */
  prad: Map<number, Stanowisko>
  walkers: {tick: number; near: Map<number, Player[]>}
}

const fleets = new WeakMap<Game, Fleet>()

export function fleetOf(g: Game): Fleet {
  let f = fleets.get(g)
  if (f) return f
  f = {
    crew: new Map(),
    wheels: new Map(),
    trips: new Map(),
    owned: new Map(),
    street: new Map(),
    stolen: new Set(),
    picks: new Map(),
    pumps: new Map(),
    prad: new Map(),
    walkers: {tick: -1, near: new Map()}
  }
  fleets.set(g, f)
  for (const a of g.world.autos.values()) {
    a.alarm = false
    own(f, a)
    if (a.stolen) f.stolen.add(a)
    naUlicy(g, a)
    if (a.lad) wznow(g, a)
  }
  return f
}

/** Puste auto na jezdni: zaczyna się liczyć czas, po którym ktoś je zepchnie */
export function naUlicy(g: Game, a: Auto): void {
  if (!a.driver && drogaPod(g.world, a.x, a.y)) fleetOf(g).street.set(a.id, g.time + STREET_MS)
}

/** Stanowisko, przy którym auto właśnie tankuje */
export function standOf(g: Game, a: Auto): number | undefined {
  const pump = a.driver?.kind === 'gracz' ? fleetOf(g).pumps.get(a.driver.id) : undefined
  return pump?.auto === a ? pump.stand.id : undefined
}

/** Odwiesza wąż; sąsiedzi też mają zobaczyć, że to koniec */
function unhook(g: Game, player: number): void {
  const {pumps} = fleetOf(g)
  const pump = pumps.get(player)
  if (!pump) return
  pumps.delete(player)
  g.autosChanged.add(pump.auto)
}

export function own(f: Fleet, a: Auto): void {
  if (!a.owner) return
  const set = f.owned.get(a.owner)
  if (set) set.add(a)
  else f.owned.set(a.owner, new Set([a]))
}

/** Najszybciej, jak to auto pojedzie w tym miejscu */
export const topSpeed = (g: Game, a: Auto): number => topAt(autoType(a.type), paceAt(g.world, a.x, a.y, a.z))

export const showAuto = (g: Game, a: Auto): void => g.out.chunk(chunkAt(a.x, a.y), 'auta', [g.autoInfo(a)])

/** Przestawia auto; sąsiedzi ze starego kawałka muszą zobaczyć, że odjechało, inaczej zostałby im duch na granicy */
export function placeAuto(g: Game, a: Auto, x: number, y: number): void {
  const before = chunkAt(a.x, a.y)
  if (a.prom) g.world.przypnij(a)
  g.world.moveAuto(a, x, y)
  if (before !== chunkAt(x, y)) g.out.chunk(before, 'auta', [g.autoInfo(a)])
}

export function dropAuto(g: Game, a: Auto): void {
  const f = fleetOf(g)
  odlacz(g, a)
  for (const p of f.crew.get(a.id) ?? []) getOut(g, p)
  f.trips.delete(a.id)
  f.street.delete(a.id)
  f.stolen.delete(a)
  f.owned.get(a.owner)?.delete(a)
  g.autosMoved.delete(a)
  g.autosChanged.delete(a)
  g.world.removeAuto(a)
  g.out.chunk(chunkAt(a.x, a.y), 'bez-auta', a.id)
}

// --- Parkowanie ---

const SPOTS: readonly Dir[] = [2, 6, 4, 0, 3, 7, 5, 1]

/** Długie auto nie może stać kabiną w cudzym salonie */
function miesciSie(g: Game, type: string, x: number, y: number, angle: number): boolean {
  const pol = placeFor(autoType(type)) / 2
  return [pol, -pol].every(l => footing(g.world, x + Math.cos(angle) * l, y + Math.sin(angle) * l) === 'jedzie')
}

/** Wolne miejsce przy krawężniku najbliższej drogi, a gdy drogi nie ma, kawałek trawy */
export function parkingNear(
  g: Game,
  x: number,
  y: number,
  type: string,
  me: Auto | null = null,
  tu: (q: Point) => boolean = () => true
): {x: number; y: number; angle: number} | null {
  const w = g.world
  const long = placeFor(autoType(type))
  const free = (px: number, py: number): boolean => {
    for (const id of w.autoGrid.near(px, py, 1.5)) {
      const a = w.autos.get(id)!
      if (a !== me && Math.hypot(a.x - px, a.y - py) < (long + placeFor(autoType(a.type))) / 2) return false
    }
    return true
  }
  const open = (tx: number, ty: number): boolean =>
    !w.rail(tx, ty) && !w.tram(tx, ty) && footing(w, tx + 0.5, ty + 0.5) === 'jedzie' && !opens(w.bridgeInfo(tx, ty)?.type ?? '')

  let spot: {x: number; y: number; angle: number} | null = null
  const curb = (tx: number, ty: number): boolean => {
    if (!open(tx, ty) || !carMask(w, tx, ty) || onZebra(w, tx, ty)) return false
    for (const d of SPOTS) {
      if (!hasDir(w.road(tx, ty), d)) continue
      const side = turn(d, 2)
      const [px, py] = [tx + 0.5 + UX[side]! * 0.21, ty + 0.5 + UY[side]! * 0.21]
      const angle = Math.atan2(DY[d], DX[d])
      if (!tu({x: px, y: py}) || !free(px, py) || !miesciSie(g, type, px, py, angle)) continue
      spot = {x: px, y: py, angle}
      return true
    }
    return false
  }
  if (nearestTile({x, y}, 14, curb)) return spot
  const grass =
    (angle: number) =>
    (tx: number, ty: number): boolean =>
      open(tx, ty) && tu({x: tx + 0.5, y: ty + 0.5}) && free(tx + 0.5, ty + 0.5) && miesciSie(g, type, tx + 0.5, ty + 0.5, angle)
  for (const angle of [0, Math.PI / 2]) {
    const q = nearestTile({x, y}, 8, grass(angle))
    if (q) return {x: q.x + 0.5, y: q.y + 0.5, angle}
  }
  return null
}

// --- Wsiadanie ---

export const crewOf = (g: Game, a: Auto): ReadonlySet<Player> => fleetOf(g).crew.get(a.id) ?? new Set<Player>()

export function getIn(g: Game, p: Player, a: Auto): void {
  const f = fleetOf(g)
  const crew = f.crew.get(a.id)
  if (crew) crew.add(p)
  else f.crew.set(a.id, new Set([p]))
  p.auto = a.id
  f.picks.delete(p.id)
  if (!a.driver) {
    a.driver = {kind: 'gracz', id: p.id}
    a.v = 0
    f.street.delete(a.id)
    f.wheels.set(a.id, {
      player: p,
      at: g.time,
      stride: 0.5,
      most: 0,
      pace: 0,
      gone: 0,
      measured: g.time,
      over: 0,
      excess: 0,
      prad: 0,
      told: a.fuel,
      stad: null
    })
  }
  g.carry(p, a.x, a.y)
  g.tell(p, {auto: a.id})
  g.showPlayer(p)
  showAuto(g, a)
}

/** Wysiada kierowca albo pasażer; auto zostaje tam, gdzie stało */
export function getOut(g: Game, p: Player): void {
  const f = fleetOf(g)
  const a = g.world.autos.get(p.auto ?? -1)
  unhook(g, p.id)
  p.auto = null
  g.tell(p, {auto: null})
  if (!a) return
  f.crew.get(a.id)?.delete(p)
  if (a.driver?.kind === 'gracz' && a.driver.id === p.id) {
    a.driver = null
    a.v = 0
    f.wheels.delete(a.id)
    // Auto na kablu nie wraca na jezdnię, dopóki się nie naładuje
    if (a.lad) naBok(g, a)
    else naUlicy(g, a)
    showAuto(g, a)
  }
  const prom = a.prom && g.world.statki.get(a.prom.statek)
  if (a.prom && prom) {
    // W rejsie za drzwiami jest pokład, a nie woda
    const {u, v, a: kat} = a.prom
    getOn(g, p, prom, dosun(statekType(prom.type), {u: u + Math.sin(kat) * 0.42, v: v - Math.cos(kat) * 0.42}))
    return
  }
  let spot: Point = {x: a.x, y: a.y}
  // Drzwi są z boku, a dopiero gdy tam ściana, wysiada się przez bagażnik
  for (const [by, far] of [
    [-Math.PI / 2, 0.42],
    [Math.PI / 2, 0.42],
    [Math.PI, 0.6],
    [0, 0.6],
    [-Math.PI / 2, 0.95],
    [Math.PI / 2, 0.95]
  ] as const) {
    const q = {x: a.x + Math.cos(a.angle + by) * far, y: a.y + Math.sin(a.angle + by) * far}
    if (!g.canStand(q.x, q.y) || g.world.blocked(Math.floor(q.x), Math.floor(q.y))) continue
    spot = q
    break
  }
  g.teleport(p, spot.x, spot.y)
}

// --- Kontrola kierowcy ---

export function walkersNear(g: Game, x: number, y: number, reach: number): Player[] {
  const {walkers} = fleetOf(g)
  // Raz na takt i tylko wtedy, gdy ktoś naprawdę jedzie szybko: inaczej każde auto pytałoby o każdego gracza
  if (walkers.tick !== g.tick) {
    walkers.tick = g.tick
    walkers.near.clear()
    for (const {player: p, since} of g.sessions.values()) {
      if (p.riding !== null || p.auto !== null || p.statek !== null || g.time - since < NEWCOMER_MS) continue
      const key = chunkAt(p.x, p.y)
      const list = walkers.near.get(key)
      if (list) list.push(p)
      else walkers.near.set(key, [p])
    }
  }
  const out: Player[] = []
  for (let cx = toChunk(x - reach); cx <= toChunk(x + reach); cx++)
    for (let cy = toChunk(y - reach); cy <= toChunk(y + reach); cy++) out.push(...(walkers.near.get(chunkKey(cx, cy)) ?? []))
  return out
}

/** Kto stał między starym a nowym miejscem auta, ten już nie stoi */
export function hitPeople(g: Game, a: Auto, x: number, y: number, v: number, by: Player | null, spare: Player | null = null): void {
  if (v < RUN_OVER) return
  const [dx, dy] = [a.x - x, a.y - y]
  const long = dx * dx + dy * dy
  for (const p of walkersNear(g, a.x, a.y, 1.5)) {
    // Kto dopiero co wrócił ze szpitala, przez tego się przejeżdża, więc nie ma i za co ścigać
    if (p === spare || p.auto !== null || Math.abs((p.z ?? 0) - (a.z ?? 0)) > 0.4 || g.sessions.get(p.id)!.safeUntil > g.time) continue
    const t = long ? clamp(((p.x - x) * dx + (p.y - y) * dy) / long, 0, 1) : 0
    if (Math.hypot(p.x - x - dx * t, p.y - y - dy * t) > AUTO_RADIUS + 0.12 || onZebra(g.world, p.x, p.y)) continue
    runOver(g, p, a.angle, v, sprawcaAuto(a))
    if (by) accuse(g, by, 'potracenie')
  }
}

function sendBack(g: Game, p: Player, a: Auto, w: Wheel): void {
  a.v = 0
  w.stride = 0.5
  w.pace = w.gone = 0
  w.measured = g.time
  g.tell(p, {x: a.x, y: a.y})
}

/** Tyle czeka się, aż wieść o przestawieniu dojdzie do kierowcy */
const W_DRODZE = 1500

/** Laweta albo krzepcy pasażerowie stawiają auto razem z załogą w innym miejscu */
export function parkAt(g: Game, a: Auto, spot: {x: number; y: number; angle: number}): void {
  const stad = {x: a.x, y: a.y, until: g.time + W_DRODZE}
  a.angle = spot.angle
  a.v = 0
  placeAuto(g, a, spot.x, spot.y)
  for (const q of crewOf(g, a)) {
    g.carry(q, a.x, a.y)
    g.tell(q, {x: a.x, y: a.y})
  }
  const w = fleetOf(g).wheels.get(a.id)
  if (w) {
    sendBack(g, w.player, a, w)
    w.stad = stad
  }
  // Kto widział je w ruchu, musi się dowiedzieć, że już stoi, inaczej pojechałoby u niego dalej
  g.autosMoved.add(a)
  if (a.owner) g.world.touch('auto', a)
  showAuto(g, a)
}

/** Auto wjechało do wody: laweta wyciąga je na drogę, z której da się odjechać, a kto w nim siedział, ten ocieka obok */
function splash(g: Game, p: Player, a: Auto, x: number, y: number): void {
  g.out.chunk(chunkAt(x, y), 'efekt', {t: 'chlup', x, y})
  const bill = Math.min(Math.max(0, p.money), 80 + Math.round((autoType(a.type).price ?? 0) * 0.01))
  if (bill) g.earn(p, -bill, 'kary')
  const mokrzy = [...crewOf(g, a)]
  parkAt(g, a, drogaZWyjazdem(g, a) ?? parkingNear(g, a.x, a.y, a.type, a) ?? {x: a.x, y: a.y, angle: a.angle})
  for (const q of mokrzy) getOut(g, q)
  wylowiony(g, p)
  g.toast(p, msg('Laweta z nurkiem: {ile:zl}. Auto stoi przy drodze, a wokół ciebie rośnie kałuża.', {ile: bill}), 'zle')
}

/** Położenie prowadzonego auta przysłane przez kierowcę */
export function steerAuto(g: Game, p: Player, x: number, y: number, angle: number, v: number): void {
  const f = fleetOf(g)
  const a = g.world.autos.get(p.auto!)
  const w = a && f.wheels.get(a.id)
  if (!a || !w || w.player !== p || a.prom) return
  const type = autoType(a.type)
  const dt = Math.min(1.5, (g.time - w.at) / 1000)
  w.at = g.time
  if (w.stad) {
    if (w.stad.until > g.time && Math.hypot(x - w.stad.x, y - w.stad.y) < Math.hypot(x - a.x, y - a.y)) return
    w.stad = null
  }
  if (!inWorld(Math.floor(x), Math.floor(y))) return sendBack(g, p, a, w)
  const z = g.world.spis.krok(a.x, a.y, a.z ?? 0, x, y, 0.5, 0.3)
  const high = z !== null && Math.max(z, a.z ?? 0) > 0.03
  const pace = paceAt(g.world, x, y, z ?? 0)
  const top = a.fuel > 0 ? Math.max(topAt(type, pace), topSpeed(g, a)) : 0
  // Auto zjeżdżające z autostrady w pole albo bez paliwa jeszcze się toczy, więc limit opada powoli
  w.most = Math.max(top, w.most - 0.9 * dt)
  w.stride = Math.min(w.most * 1.5 + 0.4, w.stride + w.most * 1.15 * dt)
  const move = Math.hypot(x - a.x, y - a.y)
  if (move > w.stride) return sendBack(g, p, a, w)
  if (z === null) return sendBack(g, p, a, w)
  if (!high && !clearWay(g.world, a, {x, y}, false, true)) {
    // Do wody wjeżdża się naprawdę, a przez ścianę nie
    if (footing(g.world, x, y) === 'woda' && move < 1.6) splash(g, p, a, x, y)
    else sendBack(g, p, a, w)
    return
  }
  if (move && !przezBramki(g, p, a, x, y)) return sendBack(g, p, a, w)
  w.stride -= move
  w.gone += move
  const span = (g.time - w.measured) / 1000
  if (span >= 0.3) {
    w.pace += (w.gone / span - w.pace) * 0.6
    w.gone = 0
    w.measured = g.time
  }
  const [ox, oy] = [a.x, a.y]
  placeAuto(g, a, x, y)
  a.angle = Math.atan2(Math.sin(angle), Math.cos(angle))
  a.v = clamp(v, -w.most, w.most)
  a.fuel = Math.max(0, a.fuel - burn(type, move, w.pace, pace))
  for (const q of crewOf(g, a)) {
    g.carry(q, x, y)
    if (plotAt(ox, oy) !== plotAt(x, y)) g.explore(q)
  }
  g.autosMoved.add(a)
  if (Math.abs(w.told - a.fuel) > 0.02 || (a.fuel === 0 && w.told > 0)) {
    w.told = a.fuel
    g.autosChanged.add(a)
  }
  if (move > 0.03) {
    unhook(g, p.id)
    if (a.lad) odlaczZWiescia(g, a)
  }
  if (move) plow(g, p, a)
  const excess = pace.road ? overLimit(w.pace, pace.limit) : 0
  w.over = excess ? w.over + dt : Math.max(0, w.over - dt * 2)
  w.excess = excess / pace.limit
  const zle = pace.road && a.v > 1.5 && podPrad(g.world.mapa, x, y, z ?? 0, a.angle)
  w.prad = zle ? w.prad + dt : Math.max(0, w.prad - dt)
  if (move) hitPeople(g, a, ox, oy, Math.max(w.pace, Math.abs(a.v)), p)
}

// --- Auta, które prowadzi serwer ---

const bend = (from: number, to: number): number => Math.atan2(Math.sin(to - from), Math.cos(to - from))

/**
 * W którą stronę jedzie się na polu `i` trasy. Tam, gdzie szeroka droga skręca na skos, następne pole leży czasem z boku,
 * więc liczy się kierunek od poprzedniego do następnego, bo inaczej auto brałoby łagodny zakręt pod kątem prostym.
 */
export function kursTrasy(g: Game, path: readonly Point[], i: number): Point {
  const p = path[i]!
  const [o, q] = [path[i - 1], path[i + 1]]
  if (o && q && czytaj(g.world.pasy(p.x, p.y))?.rola === 'zalom') return {x: q.x - o.x, y: q.y - o.y}
  return q ? {x: q.x - p.x, y: q.y - p.y} : o ? {x: p.x - o.x, y: p.y - o.y} : {x: 0, y: 0}
}

/** Miejsce na prawym pasie pola `i` trasy */
export function pasTrasy(g: Game, path: readonly Point[], i: number): Point {
  const p = path[i]!
  const {x: dx, y: dy} = kursTrasy(g, path, i)
  const bok = LANE / (Math.hypot(dx, dy) || 1)
  // Narożne pole załamania leży już na chodniku, a jezdnia ścina je między poprzednim a następnym
  const [o, q] = [path[i - 1], path[i + 1]]
  const scina = o && q && Math.abs(dx) === 1 && Math.abs(dy) === 1 && (q.x === p.x || q.y === p.y)
  const [x, y] = scina ? [(o.x + q.x) / 2, (o.y + q.y) / 2] : [p.x, p.y]
  const spot = {x: x + 0.5 - dy * bok, y: y + 0.5 + dx * bok}
  // Na szerokiej drodze i na węźle pas leży gdzie indziej niż na zwykłej ulicy
  if (!g.world.pasy(p.x, p.y) && !g.world.spis.na(p.x, p.y).length) return spot
  // W załamaniu skrajne pola to sam chodnik, a do najbliższego pasa bywa z nich ponad pole
  const near = czytaj(g.world.pasy(p.x, p.y))?.rola === 'zalom' ? 1.6 : 0.7
  return pasBlisko(g.world.mapa.na(p.x, p.y), spot, Math.atan2(dy, dx), near) ?? spot
}

const lane = (g: Game, t: Trip): Point => pasTrasy(g, t.path, t.i)

/** Puste auto, które stoi kurierowi na drodze. Ten, kto nim przyjechał, właśnie szuka drobnych na parkomat. */
function zawalidroga(g: Game, a: Auto, way: number): Auto | null {
  const [c, n] = [Math.cos(way), Math.sin(way)]
  for (const id of fleetOf(g).street.keys()) {
    const b = g.world.autos.get(id)
    if (!b || b === a || b.v || Math.abs((b.z ?? 0) - (a.z ?? 0)) > 0.3) continue
    const [dx, dy] = [b.x - a.x, b.y - a.y]
    const ahead = dx * c + dy * n
    if (ahead > -0.15 && ahead < 1.3 && Math.abs(dy * c - dx * n) < 0.27) return b
  }
  return null
}

function rollTrip(g: Game, a: Auto, t: Trip, dt: number): void {
  while (t.i < t.path.length && Math.hypot(lane(g, t).x - a.x, lane(g, t).y - a.y) < Math.max(0.16, a.v * dt)) t.i++
  let goal: Point | null = t.i < t.path.length ? lane(g, t) : null
  const stoi = goal && zawalidroga(g, a, Math.atan2(goal.y - a.y, goal.x - a.x))
  if (goal && stoi) {
    const way = Math.atan2(goal.y - a.y, goal.x - a.x)
    // Pas pod zaparkowanym autem się pomija, a mija się je lewą stroną, tam gdzie jest którędy
    while (t.i < t.path.length - 1 && Math.hypot(lane(g, t).x - stoi.x, lane(g, t).y - stoi.y) < 0.8) t.i++
    const [o, p] = [t.path[t.i - 1], t.path[t.i]!]
    const wzdluz = o ? Math.atan2(p.y - o.y, p.x - o.x) : way
    const [c, n] = [Math.cos(wzdluz), Math.sin(wzdluz)]
    // Najpierw na wysokość jego zderzaka, potem dopiero za niego
    const along = (a.x - stoi.x) * c + (a.y - stoi.y) * n < -0.5 ? -0.42 : 0.5
    const obok = (side: number): Point => ({x: stoi.x + c * along - n * side, y: stoi.y + n * along + c * side})
    goal = [obok(-0.33), obok(0.33)].find(s => shoveable(g.world, s.x, s.y, a.z)) ?? goal
  }
  if (!goal) {
    a.v = 0
    g.autosMoved.add(a)
    if (t.state === 'jedzie') arrive(g, a, t)
    return
  }
  const way = Math.atan2(goal.y - a.y, goal.x - a.x)
  const left = Math.hypot(goal.x - a.x, goal.y - a.y)
  const pace = paceAt(g.world, a.x, a.y, a.z)
  const most = Math.min(topAt(autoType(a.type), pace), pace.limit)
  const want = Math.abs(bend(a.angle, way)) > 0.5 ? Math.min(most, 1.8) : most
  a.v += clamp(want - a.v, -9 * dt, autoType(a.type).acc * dt)
  a.angle += bend(a.angle, way) * Math.min(1, dt * 7)
  const step = Math.min(a.v * dt, left)
  const [ox, oy] = [a.x, a.y]
  const to = {x: ox + Math.cos(way) * step, y: oy + Math.sin(way) * step}
  // Przed zwodzonym czeka i kurier, i policja
  if (!a.z && barred(g.world, a, to, g.time, BUMPER)) {
    a.v = 0
    g.autosMoved.add(a)
    return
  }
  placeAuto(g, a, to.x, to.y)
  g.autosMoved.add(a)
  hitPeople(g, a, ox, oy, a.v, null)
}

function arrive(g: Game, a: Auto, t: Trip): void {
  t.state = 'stoi'
  t.until = g.time + 5000
  a.siren = false
  g.autosChanged.add(a)
  t.done?.(a)
  t.done = null
}

/** Zawraca i znika za rogiem, zamiast rozpłynąć się w powietrzu */
export function sendHome(g: Game, a: Auto, wait: number): void {
  const t = fleetOf(g).trips.get(a.id)
  if (!t) return
  t.patrol = null
  delete a.rozbity
  t.state = 'stoi'
  t.until = g.time + wait
  t.path = t.path.slice(Math.max(0, t.i - 40), t.i)
  a.siren = false
  g.autosChanged.add(a)
}

export function putRobot(
  g: Game,
  type: string,
  kind: NonNullable<AutoDriver>['kind'],
  path: Point[],
  done: Trip['done'],
  quarry: Player | null = null
): Auto {
  const [p, q] = [path[0]!, path[1] ?? path[0]!]
  const a: Auto = {
    id: g.world.newId(),
    type,
    color: autoType(type).colors[0]!,
    plate: kind === 'policja' ? 'HPA 112' : kind === 'taksowkarz' ? 'TA XI 1' : 'KU RIER',
    owner: 0,
    x: p.x + 0.5,
    y: p.y + 0.5,
    angle: Math.atan2(q.y - p.y, q.x - p.x),
    // Radiowóz nadjeżdża, a nie rusza spod świateł
    v: kind === 'policja' ? 6 : 0,
    fuel: 1,
    driver: {kind} as AutoDriver,
    siren: kind === 'policja'
  }
  g.world.addAuto(a)
  fleetOf(g).trips.set(a.id, {path, i: 1, state: 'jedzie', until: 0, done, patrol: quarry && nowyPatrol(quarry)})
  showAuto(g, a)
  return a
}

/**
 * Wysyła auto bez gracza drogami z miejsca na miejsce; `done` odpala się po dojechaniu, a auto potem samo znika.
 * Null, gdy nie da się tam dojechać nawet polem, na przykład na wyspę bez mostu.
 */
export function dispatchAuto(
  g: Game,
  type: string,
  kind: NonNullable<AutoDriver>['kind'],
  from: Point,
  to: Point,
  done: (a: Auto) => void
): Auto | null {
  const path = driveRoute(g.world, from, to)
  return path && putRobot(g, type, kind, path, done)
}

function stepTrips(g: Game, dt: number): void {
  const {trips} = fleetOf(g)
  for (const [id, t] of trips) {
    const a = g.world.autos.get(id)
    if (!a) {
      trips.delete(id)
      continue
    }
    if (t.taxi) {
      jedzTaxi(g, a, t.taxi, dt)
      continue
    }
    if (t.state === 'stoi') {
      if (a.v) {
        a.v = 0
        g.autosMoved.add(a)
      }
      if (t.until > g.time) continue
      t.path = t.path.toReversed()
      t.i = 0
      t.state = 'wraca'
      t.until = g.time + 14_000
      a.angle += Math.PI
    }
    if (t.patrol) {
      jedzRadiowoz(g, a, t, t.patrol, dt)
      continue
    }
    rollTrip(g, a, t, dt)
    if (t.state === 'wraca' && (t.until < g.time || t.i >= t.path.length)) dropAuto(g, a)
  }
}

// --- Tankowanie ---

const PUMP_TICKS = 5

function stepPumps(g: Game): void {
  const {pumps} = fleetOf(g)
  for (const [id, pump] of pumps) {
    const {auto: a, stand: b} = pump
    const p = g.sessions.get(id)?.player
    const type = autoType(a.type)
    if (!p || p.auto !== a.id || !g.world.buildings.has(b.id) || farFrom(buildingType(b.type), b, a.x, a.y) > HOSE) {
      unhook(g, id)
      if (p) finish(g, p, pump)
      continue
    }
    const part = Math.min(1 - a.fuel, (PUMP_TICKS / 10 / (FUELS[type.fuel].seconds ?? Infinity)) * (buildingType(b.type).fast ?? 1))
    const nalane = nalej(
      g,
      b,
      p.id,
      a.fuel,
      part,
      ile => fillCost(type, ile),
      marginFor(b, p.id),
      cena => p.money >= pump.owed + cena
    )
    if (nalane === 'brak-pieniedzy') {
      unhook(g, id)
      g.toast(p, 'Karta odrzucona. Brakuje pieniędzy.', 'zle')
      finish(g, p, pump)
      continue
    }
    a.fuel = Math.min(1, a.fuel + nalane.part)
    pump.owed += nalane.cena
    pump.share += nalane.zysk
    const pay = Math.floor(pump.owed)
    if (pay) {
      pump.owed -= pay
      pump.paid += pay
      g.earn(p, -pay, 'pojazdy')
    }
    g.world.touch('auto', a)
    showAuto(g, a)
    if (a.fuel < 1 && !nalane.koniec) continue
    unhook(g, id)
    if (a.fuel < 1) g.toast(p, SUCHO, 'info')
    else g.toast(p, zaTankowanie(b, p.id, pump.paid), 'dobrze')
    finish(g, p, pump)
  }
}

export const zaTankowanie = (b: Building, kto: number, paid: number): Msg =>
  b.owner === kto && !paid ? 'Do pełna, z własnego zbiornika.' : msg('Do pełna: {ile:zl}', {ile: paid})

/** Koniec tankowania: właściciel stanowiska dostaje swoją część */
export const finish = (g: Game, p: Player, {stand, share}: Pump): void => zaplacStand(g, stand, p.id, share)

/** Zysk dla właściciela stanowiska i napis nad nim. `juz` to tyle, ile dostał po drodze, zanim klient skończył. */
export function zaplacStand(g: Game, b: Building, klient: number, ile: number, juz = 0): void {
  const owner = b.owner === null || b.owner === klient ? undefined : g.world.players.get(b.owner)
  const share = Math.round(ile)
  if (!owner || !(share + juz)) return
  if (share) g.earn(owner, share, 'sklepy')
  g.out.chunk(chunkAt(b.x, b.y), 'efekt', {t: 'zarobek', x: b.x, y: b.y, amount: share + juz, people: 1, player: owner.id})
}

// --- Skradzione i porzucone ---

/** Skradzione auto wraca pod dom właściciela, z tym samym bakiem co przed kradzieżą */
export function bringBack(g: Game, a: Auto, text = 'Odzyskane: {auto}.', ile = 0): void {
  const f = fleetOf(g)
  f.stolen.delete(a)
  for (const p of crewOf(g, a)) getOut(g, p)
  const was = a.stolen
  if (!was) return
  delete a.stolen
  a.alarm = false
  a.angle = was.angle
  a.fuel = Math.max(a.fuel, was.fuel)
  placeAuto(g, a, was.x, was.y)
  g.world.touch('auto', a)
  showAuto(g, a)
  const owner = g.world.players.get(a.owner)
  if (owner) g.toast(owner, msg(text, {auto: msg(autoType(a.type).name), ile}), 'dobrze')
}

function stepStreet(g: Game): void {
  const {street, stolen} = fleetOf(g)
  for (const a of stolen) if (a.stolen!.at + STOLEN_MS < g.time) bringBack(g, a, 'Odzyskane: {auto}. Złodziejowi skończyły się pomysły.')
  for (const [id, until] of street) {
    if (until > g.time) continue
    street.delete(id)
    const a = g.world.autos.get(id)
    // Kto się ładuje, ten zostaje: na bok zszedł już przy podłączaniu, o ile było gdzie
    if (!a || a.driver || a.lad) continue
    // Na skraj trawnika od strony ulicy, a nie na sam jego środek
    const spot = ({x, y}: Point): {x: number; y: number; angle: number} => {
      const road = nearestRoad(g.world, {x: x + 0.5, y: y + 0.5}, 2)
      const [dx, dy] = road ? [clamp(road.x - x, -1, 1), clamp(road.y - y, -1, 1)] : [0, 0]
      return {x: x + 0.5 + dx * 0.24, y: y + 0.5 + dy * 0.24, angle: dx ? Math.PI / 2 : dy ? 0 : a.angle}
    }
    const side = nearestTile(a, 4, (x, y) => {
      if (g.world.road(x, y) || g.world.rail(x, y) || g.world.tram(x, y) || footing(g.world, x + 0.5, y + 0.5) !== 'jedzie') return false
      const s = spot({x, y})
      return miesciSie(g, a.type, s.x, s.y, s.angle)
    })
    if (!side) continue
    const {x, y, angle} = spot(side)
    placeAuto(g, a, x, y)
    a.angle = angle
    showAuto(g, a)
  }
}

/** Kogo z auta wyrzucił wypadek, tego nie może ciągnąć za sobą następny kierowca */
function stepCrews(g: Game): void {
  const {crew, wheels, street} = fleetOf(g)
  for (const [id, all] of crew) {
    for (const p of all) if (p.auto !== id) all.delete(p)
    if (!all.size) crew.delete(id)
    if (wheels.get(id)?.player.auto === id) continue
    const a = g.world.autos.get(id)
    if (wheels.delete(id) && a && !a.lad && drogaPod(g.world, a.x, a.y)) street.set(id, g.time + STREET_MS)
  }
}

/** Co takt: auta bez gracza (policja, kurierzy) jadą dalej */
export function stepAutos(g: Game, dt: number): void {
  const f = fleetOf(g)
  stepCrews(g)
  if (f.trips.size) stepTrips(g, dt)
  if (f.pumps.size && g.tick % PUMP_TICKS === 0) stepPumps(g)
  stepLadowanie(g)
  if (g.tick % 50 === 0) stepStreet(g)
}

import {
  countDirs,
  type Dir,
  DIRS,
  dirsOf,
  dirTo,
  DX,
  DY,
  hasDir,
  inWorld,
  isDiagonal,
  opposite,
  type Point,
  turn,
  turnBetween
} from './geo.ts'
import {type BridgeType, type Carry, isShared, type Placed} from './catalog/mosty.ts'
import {MinHeap} from './heap.ts'
import {type Msg, msg} from './i18n/tlumacz.ts'
import {isRock, isWater, Terrain} from './worldgen.ts'

/** Po czym jeździ linia. Autobus i trolejbus mają warstwę `bus`, czyli zwykłe drogi, a nie własne tory. */
export type Layer = 'rail' | 'tram' | 'bus'
/** Warstwy, które naprawdę mają szyny */
export type Szyny = Exclude<Layer, 'bus'>

/** Wszystko, co reguły torów muszą wiedzieć o świecie. Serwer i klient podają to ze swoich danych. */
export interface TileView {
  kind(x: number, y: number): Terrain
  /** Maski kierunków */
  rail(x: number, y: number): number
  tram(x: number, y: number): number
  road(x: number, y: number): number
  /** Dom, fabryka, złoże albo inna rzecz, przez którą nie przejedzie pociąg */
  blocked(x: number, y: number): boolean
  /** Most nad tym polem wody */
  bridge(x: number, y: number): {type: BridgeType; dir: Dir} | undefined
  /** Dlaczego tor nie przejdzie tędy w stronę `d`: węzeł, za niska estakada albo pasy szerokiej drogi */
  bezToru?(x: number, y: number, kolej: boolean, d: Dir | null): TrackError | null
  /** Nad polem wisi jezdnia: nic wysokiego tu nie stanie */
  podEstakada?(x: number, y: number): boolean
}

/** Czy most na tym polu wpuści kogoś jadącego w kierunku `d`. Po moście jeździ się tylko wzdłuż. */
export const bridgeTakes = (view: Pick<TileView, 'bridge'>, x: number, y: number, d: Dir, who: Carry): boolean => {
  const b = view.bridge(x, y)
  return b !== undefined && b.type.carries.includes(who) && (b.dir & 3) === (d & 3)
}

export type Structure = 'ziemia' | 'most' | 'tunel'

export const structureAt = (kind: Terrain): Structure => (isWater(kind) ? 'most' : isRock(kind) ? 'tunel' : 'ziemia')

/** Na moście płaci się tylko za szyny, bo sam most stoi już i swoje kosztował */
export const RAIL_COST: Record<Structure, number> = {ziemia: 10, most: 10, tunel: 110}
export const TRAM_COST: Record<Structure, number> = {ziemia: 14, most: 14, tunel: 130}
/** Bity warstwy `wire`. Zapisy sprzed trolejbusów mają w niej zero albo jeden, czyli dokładnie to samo co dziś. */
export const DRUT_KOLEI = 1
export const DRUT_ULICY = 2
export const WIRE_COST = 12
/** Dopłata do jezdni za każde pole przebite przez skałę: rura jest szersza niż kolejowa i trzeba ją wybrukować */
export const ROAD_TUNNEL = 150
export const drillCost = (kind: Terrain): number => (kind === Terrain.PEAK ? ROAD_TUNNEL * 2 : isRock(kind) ? ROAD_TUNNEL : 0)
/** Ocean jest za głęboki na filary */
export const isBridgeable = (kind: Terrain): boolean => isWater(kind) && kind !== Terrain.OCEAN

export function tileCost(kind: Terrain, layer: Layer): number {
  const costs = layer === 'rail' ? RAIL_COST : TRAM_COST
  const base = costs[structureAt(kind)]
  if (kind === Terrain.FOREST) return base + 4
  if (kind === Terrain.HILL) return base + 12
  if (kind === Terrain.PEAK) return base * 2
  return base
}

/** Dlaczego most tu nie stanie, albo null, gdy stanie */
export function bridgeError(
  view: Pick<TileView, 'kind' | 'bridge' | 'blocked' | 'podEstakada'>,
  type: BridgeType,
  b: Omit<Placed, 'type'>
): Msg | null {
  if (b.n > type.max) return msg('Za szeroko: ten most sięga na {n} {n|pole|pola|pól}', {n: type.max})
  if (b.n < type.min) return msg('Za wąsko: ten most chce rzeki na {n} {n|pole|pola|pól}', {n: type.min})
  const at = (i: number, d: Dir = b.dir, k = 0): [number, number] => [b.x + DX[b.dir] * i + DX[d] * k, b.y + DY[b.dir] * i + DY[d] * k]
  for (let i = 0; i < b.n; i++) {
    const kind = view.kind(...at(i))
    if (!isWater(kind)) return 'Most stawia się nad wodą, od brzegu do brzegu'
    if (!isBridgeable(kind)) return TRACK_ERRORS['za-gleboko']
    if (view.bridge(...at(i))) return 'Tu już stoi most'
    if (view.podEstakada?.(...at(i))) return 'Nad tą wodą wisi już estakada'
  }
  for (const end of [-1, b.n]) {
    if (structureAt(view.kind(...at(end))) !== 'ziemia') return 'Most musi dojść do brzegu'
    if (view.blocked(...at(end))) return 'Na brzegu coś stoi i nie da się zejść'
  }
  // Dwa skosy krzyżują się między polami, więc żadne pole tego nie zauważy
  if (isDiagonal(b.dir))
    for (let i = 0; i <= b.n; i++) {
      const [p, q] = [view.bridge(...at(i, turn(b.dir, 3), 1)), view.bridge(...at(i, turn(b.dir, -3), 1))]
      for (const other of [p, q])
        if (other && isDiagonal(other.dir) && (other.dir & 3) !== (b.dir & 3)) return 'Dwa mosty nie mogą się przeciąć'
    }
  return null
}

export type TrackError =
  | 'za-krotki'
  | 'nie-sasiad'
  | 'za-swiatem'
  | 'zajete'
  | 'za-gleboko'
  | 'wzdluz-drogi'
  | 'skos-na-skos'
  | 'zla-stacja'
  | 'potrzebny-most'
  | 'brak-tuneli'
  | 'w-skale'
  | 'wezel'
  | 'pasy'

export const TRACK_ERRORS: Record<TrackError, string> = {
  'za-krotki': 'Tor potrzebuje co najmniej dwóch pól',
  'nie-sasiad': 'Tor nie może przeskakiwać pól',
  'za-swiatem': 'Tam kończy się świat',
  zajete: 'Coś tu stoi',
  'za-gleboko': 'Za głęboko na filary mostu',
  'wzdluz-drogi': 'Tor może drogę tylko przeciąć, i to na wprost',
  'skos-na-skos': 'Dwa skosy nie mogą się tu przeciąć',
  'zla-stacja': 'Przy peronie tor musi biec prosto',
  'potrzebny-most': 'Najpierw most: ten musi utrzymać pociąg',
  'brak-tuneli': 'Tunel zrobi się sam od poziomu 4, a na razie objedź tę górę',
  'w-skale': 'W skale jest już droga, a dwa tunele się nie skrzyżują',
  wezel: 'Tor zahaczy tu o węzeł drogowy',
  pasy: 'Wzdłuż pasów szerokiej drogi tor się nie zmieści. Aleja z torowiskiem ma na niego miejsce.'
}

export interface TrackLimits {
  tunnels: boolean
}

const maskOf = (view: TileView, layer: Layer, x: number, y: number): number => (layer === 'rail' ? view.rail(x, y) : view.tram(x, y))

/** Czy z pola da się wyjechać prosto w obie strony: tylko tam mieści się peron */
export const straightAxis = (mask: number): Dir | null => {
  const dirs = dirsOf(mask)
  if (!dirs.length || dirs.length > 2) return null
  if (dirs.length === 2 && opposite(dirs[0]!) !== dirs[1]) return null
  return dirs[0]!
}

const isStraight = (mask: number): boolean => countDirs(mask) === 2 && hasDir(mask, opposite(dirsOf(mask)[0]!))

/** Dwie drogi przecinają się czysto: obie biegną prosto i żadna nie idzie wzdłuż drugiej */
export const crossesCleanly = (mask: number, other: number): boolean =>
  !mask || !other || (isStraight(mask) && isStraight(other) && !(mask & other))

/**
 * Czy tor i droga o takich maskach zmieszczą się na jednym polu. Na lądzie tylko na krzyż, na moście dla wszystkich
 * biegną razem, a na jego przyczółku rozchodzą się: jedno prosto, drugie w bok.
 */
export function roadMeetsRail(view: Pick<TileView, 'bridge'>, x: number, y: number, rail: number, road: number): boolean {
  if (crossesCleanly(rail, road)) return true
  const here = view.bridge(x, y)
  if (here) return isShared(here.type)
  const common = rail & road
  if (countDirs(common) !== 1 || countDirs(rail) > 2 || countDirs(road) > 2) return false
  const d = dirsOf(common)[0]!
  const next = view.bridge(x + DX[d], y + DY[d])
  return next !== undefined && isShared(next.type) && (next.dir & 3) === (d & 3)
}

/** Przejazd ze szlabanem jest tylko tam, gdzie tor i droga się krzyżują, a nie tam, gdzie razem idą przez most */
export const isCrossing = (rail: number, road: number): boolean => rail !== 0 && road !== 0 && crossesCleanly(rail, road)

/** Kolej może ulicę i tramwaj tylko przeciąć. Tramwaj jeździ ulicą, jak chce, ale kolej też tylko przecina. */
const fits = (view: TileView, layer: Layer, x: number, y: number, mask: number): boolean =>
  layer === 'rail'
    ? roadMeetsRail(view, x, y, mask, view.road(x, y)) && crossesCleanly(mask, view.tram(x, y))
    : crossesCleanly(mask, view.rail(x, y))

/** Dlaczego nie da się połączyć pola z sąsiadem, albo null, gdy się da */
export function linkError(view: TileView, layer: Layer, x: number, y: number, d: Dir, limits: TrackLimits): TrackError | null {
  const nx = x + DX[d]
  const ny = y + DY[d]
  if (!inWorld(nx, ny)) return 'za-swiatem'
  if (view.blocked(nx, ny)) return 'zajete'
  const wall = view.bezToru?.(nx, ny, layer === 'rail', d) ?? view.bezToru?.(x, y, layer === 'rail', d)
  if (wall) return wall
  const kind = view.kind(nx, ny)
  if (isWater(kind) && !bridgeTakes(view, nx, ny, d, 'pociag')) return isBridgeable(kind) ? 'potrzebny-most' : 'za-gleboko'
  if (isWater(view.kind(x, y)) && !bridgeTakes(view, x, y, d, 'pociag')) return 'potrzebny-most'
  if (isRock(kind) && !limits.tunnels) return 'brak-tuneli'
  if (isRock(kind) && view.road(nx, ny)) return 'w-skale'
  if (isDiagonal(d)) {
    // Drugi skos łączyłby te same cztery pola na krzyż, a tam nie ma pola, na którym mogłaby stanąć zwrotnica
    const side = turn(d, 2)
    const ax = x + DX[turn(d, -1)]
    const ay = y + DY[turn(d, -1)]
    if (hasDir(view.rail(ax, ay) | view.tram(ax, ay) | view.road(ax, ay), side)) return 'skos-na-skos'
  }
  return null
}

export interface TrackCheck {
  error: TrackError | null
  /** Numer pola, na którym plan się wykłada */
  at: number
  cost: number
  /** Ile nowych pól toru powstanie */
  added: number
  bridges: number
  tunnels: number
  crossings: Point[]
}

/** Sprawdza i wycenia tor biegnący przez kolejne pola. Pola, na których tor już leży, są za darmo. */
export function checkTrack(view: TileView, layer: Layer, path: readonly Point[], limits: TrackLimits): TrackCheck {
  const out: TrackCheck = {error: null, at: 0, cost: 0, added: 0, bridges: 0, tunnels: 0, crossings: []}
  const fail = (error: TrackError, at: number): TrackCheck => ({...out, error, at})
  if (path.length < 2) return fail('za-krotki', 0)
  const first = path[0]!
  if (!inWorld(first.x, first.y)) return fail('za-swiatem', 0)
  if (view.blocked(first.x, first.y)) return fail('zajete', 0)
  const wall = view.bezToru?.(first.x, first.y, layer === 'rail', null)
  if (wall) return fail(wall, 0)
  const firstKind = view.kind(first.x, first.y)
  if (isWater(firstKind) && !view.bridge(first.x, first.y)) return fail(isBridgeable(firstKind) ? 'potrzebny-most' : 'za-gleboko', 0)
  if (isRock(firstKind) && !limits.tunnels) return fail('brak-tuneli', 0)
  if (isRock(firstKind) && view.road(first.x, first.y)) return fail('w-skale', 0)

  const masks = new Map<string, number>()
  const key = (p: Point): string => `${p.x},${p.y}`
  const maskAt = (p: Point): number => masks.get(key(p)) ?? maskOf(view, layer, p.x, p.y)
  for (let i = 1; i < path.length; i++) {
    const a = path[i - 1]!
    const b = path[i]!
    const d = dirTo(a.x, a.y, b.x, b.y)
    if (d === null) return fail('nie-sasiad', i)
    const had = hasDir(maskAt(a), d)
    const error = had ? null : linkError(view, layer, a.x, a.y, d, limits)
    if (error) return fail(error, i)
    masks.set(key(a), maskAt(a) | (1 << d))
    masks.set(key(b), maskAt(b) | (1 << opposite(d)))
  }
  const seen = new Set<string>()
  for (let i = 0; i < path.length; i++) {
    const p = path[i]!
    if (seen.has(key(p))) continue
    seen.add(key(p))
    if (!fits(view, layer, p.x, p.y, maskAt(p))) return fail('wzdluz-drogi', i)
    if (maskOf(view, layer, p.x, p.y)) continue
    const kind = view.kind(p.x, p.y)
    out.cost += tileCost(kind, layer)
    out.added++
    if (isWater(kind)) out.bridges++
    if (isRock(kind)) out.tunnels++
    if (layer === 'rail' && isCrossing(maskAt(p), view.road(p.x, p.y))) out.crossings.push(p)
  }
  return out
}

/** Najdłuższy odcinek, jaki da się położyć za jednym razem */
export const MAX_TILES = 400

const MAX_STATES = 60_000

/** Upodobania planisty ponad zwykłą cenę; tramwaj trzyma się dzięki nim ulicy */
export interface TrackTaste {
  /** Dopłata za wjazd na pole w kierunku `d`; Infinity = tędy nie */
  cost(x: number, y: number, d: Dir): number
  /** Czy na tym polu wolno skręcić pod kątem prostym */
  sharp?(x: number, y: number): boolean
}

/** Najtańszy tor między dwoma polami. Woli proste i łagodne łuki, chętnie korzysta z tego, co już leży. */
export function planTrack(view: TileView, layer: Layer, from: Point, to: Point, limits: TrackLimits, taste?: TrackTaste): Point[] | null {
  const steps = trackSteps(view, layer, from, to, limits, taste)
  let step = steps.next()
  while (!step.done) step = steps.next()
  return step.value
}

/** Co tyle sprawdzonych pól szukanie toru daje się przerwać: to około milisekundy, więc nie wydłuża taktu serwera */
const PAUSE = 500

/** To samo co `planTrack`, ale po kawałku */
export function* trackSteps(
  view: TileView,
  layer: Layer,
  from: Point,
  to: Point,
  limits: TrackLimits,
  taste?: TrackTaste
): Generator<undefined, Point[] | null, undefined> {
  if (from.x === to.x && from.y === to.y) return null
  const pad = 10
  const x0 = Math.min(from.x, to.x) - pad
  const y0 = Math.min(from.y, to.y) - pad
  const w = Math.max(from.x, to.x) + pad - x0 + 1
  const h = Math.max(from.y, to.y) + pad - y0 + 1
  if (w * h > 40_000) return null
  const best = new Float32Array(w * h * 8).fill(Infinity)
  const back = new Int32Array(w * h * 8).fill(-1)
  const heap = new MinHeap()
  const start = (from.y - y0) * w + from.x - x0
  const goal = (to.y - y0) * w + to.x - x0
  if (view.blocked(from.x, from.y) || view.blocked(to.x, to.y)) return null
  const startMask = maskOf(view, layer, from.x, from.y)
  const straight = RAIL_COST.ziemia

  for (const d of DIRS) {
    // Z istniejącego toru trzeba umieć wyjechać, a nie tylko go dotknąć
    if (
      startMask &&
      !hasDir(startMask, d) &&
      !dirsOf(startMask).some(s => Math.abs(turnBetween(opposite(s), d)) <= (taste?.sharp?.(from.x, from.y) ? 2 : 1))
    )
      continue
    best[start * 8 + d] = 0
    heap.push(start * 8 + d, 0)
  }
  let visited = 0
  while (heap.size && visited++ < MAX_STATES) {
    if (visited % PAUSE === 0) yield
    const state = heap.pop()
    const tile = state >> 3
    const heading = (state & 7) as Dir
    const g = best[state]!
    if (tile === goal) {
      const out: Point[] = []
      for (let s = state; s >= 0; s = back[s]!) out.push({x: x0 + ((s >> 3) % w), y: y0 + Math.floor((s >> 3) / w)})
      return out.reverse()
    }
    const x = x0 + (tile % w)
    const y = y0 + Math.floor(tile / w)
    const crossing = layer === 'rail' ? view.road(x, y) || view.tram(x, y) : view.rail(x, y)
    const bend = tile === start ? 0 : taste?.sharp?.(x, y) ? 2 : 1
    for (let by = -bend; by <= bend; by++) {
      const d = turn(heading, by)
      const nx = x + DX[d]
      const ny = y + DY[d]
      if (nx < x0 || ny < y0 || nx >= x0 + w || ny >= y0 + h) continue
      const mask = maskOf(view, layer, x, y)
      const exists = hasDir(mask, d)
      // Na przejeździe tor idzie prosto, a skręcić może tylko tam, gdzie wjeżdża na most obok drogi
      if (crossing && tile !== start && !fits(view, layer, x, y, mask | (1 << opposite(heading)) | (1 << d))) continue
      if (!exists && linkError(view, layer, x, y, d, limits)) continue
      const there = maskOf(view, layer, nx, ny) | (1 << opposite(d))
      if (!fits(view, layer, nx, ny, there | (1 << d)) && !fits(view, layer, nx, ny, there)) continue
      const road = layer === 'rail' && view.road(nx, ny)
      const step = isDiagonal(d) ? Math.SQRT2 : 1
      const price = exists ? 1 : maskOf(view, layer, nx, ny) ? straight * 0.6 : tileCost(view.kind(nx, ny), layer)
      const next = g + price * step + Math.abs(by) * 7 + (road ? 8 : 0) + (taste?.cost(nx, ny, d) ?? 0)
      const n = ((ny - y0) * w + nx - x0) * 8 + d
      if (next >= best[n]!) continue
      best[n] = next
      back[n] = state
      const rx = Math.abs(nx - to.x)
      const ry = Math.abs(ny - to.y)
      heap.push(n, next + (Math.max(rx, ry) + 0.414 * Math.min(rx, ry)) * straight * 0.98)
    }
  }
  return null
}

/** Dokąd można pojechać z pola, wjeżdżając w kierunku `heading`. Od najprostszego, skręt najwyżej 90°. */
export function exits(mask: number, heading: Dir): Dir[] {
  const out: Dir[] = []
  for (const by of [0, 1, -1, 2, -2]) if (hasDir(mask, turn(heading, by))) out.push(turn(heading, by))
  return out
}

/** Wybór na zwrotnicy: -1 w lewo, 0 prosto, 1 w prawo */
export type Steer = -1 | 0 | 1

export function chooseExit(options: readonly Dir[], heading: Dir, steer: Steer): Dir | null {
  if (!options.length) return null
  if (steer === 0) return options[0]!
  // Najbardziej skrajny tor po wybranej stronie; gdy takiego nie ma, ten najbliższy
  return options.reduce((best, d) => (turnBetween(heading, d) * steer > turnBetween(heading, best) * steer ? d : best))
}

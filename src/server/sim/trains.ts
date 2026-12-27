import {TRACK_FEE} from '../../shared/balance.ts'
import {type Vehicle, vehicleLength} from '../../shared/catalog/types.ts'
import {vehicle} from '../../shared/catalog/vehicles.ts'
import {type Dir, DX, DY, opposite, type Point, tileKey} from '../../shared/geo.ts'
import {
  advance,
  brakingDistance,
  headTile,
  headingAt,
  type Motion,
  reverse,
  roomAhead,
  segmentLength,
  tileAt,
  tilesIn,
  trimTail
} from '../../shared/motion.ts'
import {chooseExit, exits} from '../../shared/rail.ts'
import type {Game} from '../game.ts'
import type {Car, Station, Train} from '../types.ts'
import {bump, lookAhead} from './crossings.ts'
import {stationOf} from './passengers.ts'

const BRAKE = 3
const COAST = 0.4
/** Pociąg stojący i jadący bez zmian też przypomina o sobie, żeby klient nie rozjechał się z serwerem */
const RESYNC_TICKS = 30
const GAP = 0.12

export interface Spec {
  lead: Vehicle
  length: number
  speed: number
  acc: number
  seats: number
  comfort: number
  electric: boolean
  /** Ile wagonów z drzwiami: od tego zależy tempo wsiadania */
  doors: number
}

const specs = new WeakMap<Train, Spec>()

export function specOf(t: Train): Spec {
  const known = specs.get(t)
  if (known) return known
  const all = t.cars.map(c => vehicle(c.type))
  const lead = all[0]!
  const has = (c: Car, name: string): boolean => c.upgrades?.some(u => u === name) ?? false
  let seats = 0
  let comfort = 0
  t.cars.forEach((c, i) => {
    const v = all[i]!
    const own = v.seats
    seats += own
    comfort += own * v.comfort * (has(c, 'fotele') ? 1.15 : 1) * (has(c, 'klima') ? 1.1 : 1)
  })
  const wagons = all.length - 1
  const spec: Spec = {
    lead,
    length: all.reduce((sum, v) => sum + vehicleLength(v), 0) + GAP * wagons,
    speed: lead.speed * (has(t.cars[0]!, 'silnik') ? 1.15 : 1),
    // Im bliżej granicy uciągu, tym ospalej rusza
    acc: 1.9 / (1 + wagons / Math.max(1, lead.pull)),
    seats,
    comfort: seats ? comfort / seats : 1,
    electric: lead.traction === 'elektryczny' && t.layer === 'rail',
    doors: all.reduce((sum, v) => sum + (v.seats ? v.look.sections : 0), 0)
  }
  specs.set(t, spec)
  return spec
}

/** Po zmianie składu trzeba policzyć pociąg od nowa */
export const refit = (t: Train): void => void specs.delete(t)

/** Pola, na których stoi pociąg, od czoła do ogona */
export function tilesUnder(t: Train): Point[] {
  const m = t.motion
  const out = [headTile(m)]
  let rest = specOf(t).length - m.d
  for (let i = m.seg - 1; i >= 0 && rest > 0; i--) {
    out.push(tileAt(m, i))
    rest -= segmentLength(m, i)
  }
  return out
}

/** Ustawia pociąg czołem przy peronie, a wagony cofa po torze za nim */
export function placeAt(g: Game, s: Station, length: number): Motion {
  const tryFrom = (back: Dir): {dirs: Dir[]; at: Point; covered: number} => {
    const dirs: Dir[] = []
    let at: Point = {x: s.x, y: s.y}
    let covered = 0
    let heading = back
    let options = exits(g.world.mask(s.layer, at.x, at.y), heading)
    while (covered < length + 1 && options.length) {
      heading = options[0]!
      at = {x: at.x + DX[heading], y: at.y + DY[heading]}
      dirs.push(heading)
      covered += heading & 1 ? Math.SQRT2 : 1
      options = exits(g.world.mask(s.layer, at.x, at.y), heading)
    }
    return {dirs, at, covered}
  }
  const a = tryFrom(s.axis)
  const b = tryFrom(opposite(s.axis))
  const best = a.covered >= b.covered ? a : b
  const m: Motion = {
    x: best.at.x,
    y: best.at.y,
    dirs: best.dirs.reverse().map(opposite),
    seg: best.dirs.length,
    d: 0,
    v: 0,
    target: 0,
    acc: 1,
    brake: BRAKE
  }
  m.d = segmentLength(m, m.seg)
  return m
}

const setTarget = (g: Game, t: Train, target: number, brake: number): void => {
  const m = t.motion
  if (m.target === target && Math.abs(m.brake - brake) < 0.02) return
  m.target = target
  m.brake = brake
  g.motionChanged.add(t)
}

/** Dokłada przed pociągiem kolejne pole. False, gdy tor się skończył albo dalej nie ma prądu. */
function extend(g: Game, t: Train): boolean {
  const m = t.motion
  const last = tilesIn(m) - 1
  const at = tileAt(m, last)
  const heading = headingAt(m, last)
  let next: Dir | null
  if (t.driver?.kind === 'maszynista') {
    next = t.route[0] ?? null
    if (next !== null && !(g.world.mask(t.layer, at.x, at.y) & (1 << next))) {
      // Ktoś rozebrał tor na trasie: do następnego postoju poszuka nowej
      t.route = []
      next = null
    }
  } else {
    const mask = g.world.mask(t.layer, at.x, at.y)
    next = heading === null ? null : chooseExit(exits(mask, heading), heading, t.steer)
  }
  if (next === null) return false
  const to = {x: at.x + DX[next], y: at.y + DY[next]}
  if (specOf(t).electric && !g.world.wire(to.x, to.y)) return false
  if (t.driver?.kind === 'maszynista') t.route.shift()
  m.dirs.push(next)
  g.motionChanged.add(t)
  lookAhead(g, t, to)
  return true
}

export function stepTrain(g: Game, t: Train, dt: number): void {
  const m = t.motion
  if (t.driver === null && m.v === 0) return
  if (t.waitUntil > g.time) return

  if (t.driver?.kind === 'maszynista' && m.v === 0 && !dispatch(g, t)) return

  const spec = specOf(t)
  const wants = t.driver !== null && t.throttle > 0
  if (wants) {
    m.acc = spec.acc
    // Zapas, żeby zdążyć wyhamować i żeby klient znał drogę na kilka sekund naprzód
    const need = brakingDistance(spec.speed, BRAKE) + 5
    let open = true
    while (open && roomAhead(m) < need) open = extend(g, t)
    const room = roomAhead(m)
    if (!open && room <= brakingDistance(m.v, BRAKE) + m.v * dt + 0.05) {
      // Hamulec dobrany tak, żeby stanąć równo na końcu znanego toru, a nie pół pola przed nim
      if (m.v === 0 && room < 0.05) setTarget(g, t, 0, BRAKE)
      else if (m.target > 0) setTarget(g, t, 0, Math.max(0.5, (m.v * m.v) / (2 * Math.max(0.05, room))))
    } else {
      setTarget(g, t, spec.speed, BRAKE)
    }
  } else {
    setTarget(g, t, 0, t.throttle < 0 || t.driver === null ? BRAKE : COAST)
  }

  if (m.v === 0 && m.target === 0) {
    if (t.status === 'jazda') arrive(g, t)
    return
  }
  if (t.status !== 'jazda') {
    t.status = 'jazda'
    g.trainsChanged.add(t)
  }

  const from = m.seg
  const passed = advance(m, dt)
  for (let i = from + 1; i <= from + passed; i++) {
    const tile = tileAt(m, i)
    const obstacle = g.world.obstacles.get(tileKey(tile.x, tile.y))
    if (obstacle) {
      m.seg = i
      m.d = 0
      bump(g, t, obstacle)
      return
    }
    payForTrack(g, t, tile)
  }
  if (passed) trimTail(m, spec.length)
  if ((g.tick + t.id) % RESYNC_TICKS === 0) {
    g.motionChanged.add(t)
    g.world.touch('pociag', t)
  }
  if (m.v === 0) arrive(g, t)

  const riders = g.riders(t)
  if (riders.length) {
    const spot = g.trainSpot(t)
    for (const p of riders) {
      g.carry(p, spot.x, spot.y)
      if (passed) g.explore(p)
    }
  }
}

function arrive(g: Game, t: Train): void {
  const s = stationOf(g, t)
  t.status = s ? 'stacja' : 'postoj'
  if (t.driver?.kind === 'maszynista') {
    if (s && s.id === t.stops[t.next]) t.next = (t.next + 1) % t.stops.length
    // Chwila na otwarcie drzwi; resztę postoju przedłuża wsiadanie
    t.waitUntil = g.time + 1800
  }
  g.trainsChanged.add(t)
  g.motionChanged.add(t)
  g.world.touch('pociag', t)
}

/** Maszynista rusza ze stacji: szuka trasy, w razie potrzeby zmienia kabinę. False, gdy nie ma dokąd jechać. */
function dispatch(g: Game, t: Train): boolean {
  if (t.route.length || roomAhead(t.motion) > 0.6) return true
  const idle = (status: Train['status']): false => {
    if (t.status !== status) {
      t.status = status
      g.trainsChanged.add(t)
    }
    t.waitUntil = g.time + 4000
    return false
  }
  if (!g.isActive(t.owner)) return idle('bocznica')
  t.stops = t.stops.filter(id => g.world.stations.has(id))
  const goal = g.world.stations.get(t.stops[(t.next %= Math.max(1, t.stops.length))] ?? -1)
  if (!goal || t.stops.length < 2) return idle('brak-trasy')

  const {electric, length} = specOf(t)
  const m = t.motion
  const head = headTile(m)
  if (head.x === goal.x && head.y === goal.y) {
    t.next = (t.next + 1) % t.stops.length
    return false
  }
  const flipped: Motion = {...m, dirs: [...m.dirs]}
  reverse(flipped, length)
  const ahead = g.network.route(t.layer, head, headingAt(m, m.seg), goal, electric)
  const tail = tileAt(flipped, tilesIn(flipped) - 1)
  const behind = g.network.route(t.layer, tail, headingAt(flipped, tilesIn(flipped) - 1), goal, electric)
  if (!ahead && !behind) {
    // Trasa bez drutu to inny kłopot niż brak torów i inaczej się go naprawia
    const possible = electric && g.network.route(t.layer, head, null, goal, false)
    return idle(possible ? 'brak-pradu' : 'brak-trasy')
  }
  if (!ahead || (behind && behind.length + length < ahead.length)) {
    t.motion = flipped
    t.route = behind!
  } else {
    t.route = ahead
  }
  t.throttle = 1
  g.motionChanged.add(t)
  return true
}

/** Zmiana kabiny: tylko na postoju */
export function turnAround(g: Game, t: Train): void {
  reverse(t.motion, specOf(t).length)
  t.route = []
  g.motionChanged.add(t)
  g.world.touch('pociag', t)
}

const fees = new WeakMap<Train, Map<number, number>>()

/** Opłata za cudzy tor zbiera się po trochu i schodzi z konta, gdy uzbiera się cała złotówka */
function payForTrack(g: Game, t: Train, tile: Point): void {
  const owner = g.world.trackOwner(tile.x, tile.y)
  if (!owner || owner === t.owner) return
  let due = fees.get(t)
  if (!due) fees.set(t, (due = new Map()))
  const sum = (due.get(owner) ?? 0) + TRACK_FEE * specOf(t).length
  const whole = Math.floor(sum)
  due.set(owner, sum - whole)
  const payer = g.world.players.get(t.owner)
  const taker = g.world.players.get(owner)
  if (!whole || !payer || !taker) return
  // Bez pieniędzy jedzie się na gapę: dług zatrzymałby pociąg na cudzym torze i zablokował go innym
  const paid = Math.min(whole, Math.max(0, payer.money))
  if (!paid) return
  g.earn(payer, -paid)
  g.earn(taker, paid)
}

import {RUN_SPEED, SWIM_SPEED, WALK_SPEED} from '../shared/balance.ts'
import {type Dir, DIRS, DX, DY, inWorld, isDiagonal, type Point, tileKey, tileOf, turn} from '../shared/geo.ts'
import {strideAt} from '../shared/drogi.ts'
import {MinHeap} from '../shared/heap.ts'
import {barred} from '../shared/zwodzone.ts'
import {omin} from './przeszkody.ts'
import {world} from './world.ts'

const SIZE = 0.12
/** Czy ten krok kończy się na rogatce zwodzonego mostu */
const gated = (from: Point, x: number, y: number): boolean => barred(world, from, {x, y}, world.now, SIZE)
/** Wpław jest wolniej, więc rzekę opłaca się przepłynąć dopiero, gdy most jest daleko */
const WET = RUN_SPEED / SWIM_SPEED

const open = (x: number, y: number, z = 0): boolean => world.walkable(x, y, z) || world.swims(x, y, z)

/** Czy postać o swojej grubości zmieści się w tym punkcie */
const fits = (x: number, y: number, z: number): boolean =>
  open(x - SIZE, y, z) && open(x + SIZE, y, z) && open(x, y - SIZE, z) && open(x, y + SIZE, z)

/** Krok w dowolną stronę; o ścianę postać się ślizga, zamiast stanąć */
export function stepBy(at: {x: number; y: number; z?: number}, dx: number, dy: number): void {
  // Ktoś mógł postawić dom tam, gdzie stoimy: wtedy wolno wyjść w każdą stronę
  const z = world.spis.poziom(at.x, at.y, at.z ?? 0)
  const free = !fits(at.x, at.y, z)
  const {x: x0, y: y0} = at
  const ok = (x: number, y: number): boolean =>
    (z > 0 || !gated({x: x0, y: y0}, x, y)) && (fits(x, y, z) || (free && inWorld(Math.floor(x), Math.floor(y))))
  if (ok(at.x + dx, at.y + dy)) {
    at.x += dx
    at.y += dy
  } else if (ok(at.x + dx, at.y)) at.x += dx
  else if (ok(at.x, at.y + dy)) at.y += dy
  const {x, y} = at
  // Drobiazgi stoją na ziemi, więc na estakadzie nikt się o nie nie potyka
  if (!z) omin(at, x0, y0, dx, dy)
  // Drobiazg przy samej ścianie nie wypycha w ścianę
  if (!ok(at.x, at.y)) {
    at.x = x
    at.y = y
  }
  at.z = world.spis.krok(x0, y0, z, at.x, at.y) ?? z
}

/** Czy krok na skos prowadzi po moście, a nie obok niego */
const bridged = (a: Point, b: Point, d: Dir): boolean =>
  [a, b].some(q => {
    const bridge = world.bridge(q.x, q.y)
    return bridge !== undefined && bridge.dir % 4 === d % 4
  })

/** Czy prosto między dwoma suchymi miejscami trzeba by przejść przez wodę */
function soaks(a: Point, b: Point): boolean {
  if (world.swims(a.x, a.y) || world.swims(b.x, b.y)) return false
  const n = Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / 0.08)
  for (let i = 1; i < n; i++) if (world.swims(a.x + ((b.x - a.x) * i) / n, a.y + ((b.y - a.y) * i) / n)) return true
  return false
}

const middle = (p: Point): Point => ({x: Math.floor(p.x) + 0.5, y: Math.floor(p.y) + 0.5})
/** Pomost ma pół pola szerokości, więc z rogu pola wchodzi się na niego przez środek, a nie na skos przez wodę */
const legs = (a: Point, b: Point): Point[] => (soaks(a, b) ? [middle(a), middle(b), b] : [b])

/**
 * Droga piechotą albo wpław, żeby kliknięcie za domem nie kończyło się na ścianie.
 * Tyle pól ma wczytana mapa: mniejszy `limit` odmawiał drogi dookoła jeziora.
 */
export function findPath(from: Point, to: Point, limit = 26_000): Point[] | null {
  const start = {x: Math.floor(from.x), y: Math.floor(from.y)}
  const goal = {x: Math.floor(to.x), y: Math.floor(to.y)}
  // O to samo pole pyta ośmiu sąsiadów, a odpowiedź kosztuje: lód, most i deski pomostu
  const known = new Map<number, 'ląd' | 'woda' | null>()
  const under = (x: number, y: number): 'ląd' | 'woda' | null => {
    const key = tileKey(x, y)
    let what = known.get(key)
    if (what === undefined)
      known.set(key, (what = world.walkable(x + 0.5, y + 0.5) ? 'ląd' : world.swims(x + 0.5, y + 0.5) ? 'woda' : null))
    return what
  }
  const free = (x: number, y: number): boolean => under(x, y) !== null
  const wet = (x: number, y: number): boolean => under(x, y) === 'woda'
  if (!free(goal.x, goal.y)) return null
  const best = new Map<number, number>([[tileKey(start.x, start.y), 0]])
  const back = new Map<number, number>()
  const heap = new MinHeap()
  const end = tileKey(goal.x, goal.y)
  heap.push(tileKey(start.x, start.y), 0)
  for (let visited = 0; heap.size && visited < limit; visited++) {
    const key = heap.pop()
    if (key === end) {
      const out: Point[] = [{x: to.x, y: to.y}]
      for (let k = back.get(key); k !== undefined && back.has(k); k = back.get(k)) {
        const p = tileOf(k)
        out.push({x: p.x + 0.5, y: p.y + 0.5})
      }
      out.reverse()
      return out.flatMap((p, i) => (i === 0 || i === out.length - 1 ? legs(out[i - 1] ?? from, p) : [p]))
    }
    const p = tileOf(key)
    const g = best.get(key)!
    for (const d of DIRS) {
      const x = p.x + DX[d]
      const y = p.y + DY[d]
      if (!free(x, y)) continue
      // Na skos tylko wtedy, gdy oba rogi są wolne, inaczej postać zahaczy o ścianę. Skośny most ma pod rogiem deski.
      if (isDiagonal(d)) {
        const [a, b] = [turn(d, 1), turn(d, -1)].map(s => ({x: p.x + DX[s], y: p.y + DY[s]})) as [Point, Point]
        if (!(free(a.x, a.y) && free(b.x, b.y)) && !bridged(p, {x, y}, d)) continue
        // Między dwoma suchymi polami nie ścina się rogu przez wodę, skoro obok jest sucho
        if (wet(a.x, a.y) !== wet(b.x, b.y) && !wet(p.x, p.y) && !wet(x, y)) continue
      }
      const next = g + ((isDiagonal(d) ? Math.SQRT2 : 1) * (wet(x, y) ? WET : 1)) / strideAt(world, x + 0.5, y + 0.5, null)
      const n = tileKey(x, y)
      if (next >= (best.get(n) ?? Infinity)) continue
      best.set(n, next)
      back.set(n, key)
      heap.push(n, next + Math.hypot(x - goal.x, y - goal.y))
    }
  }
  return null
}

/** Marsz po wyznaczonej drodze */
export class Stroll {
  #path: Point[] = []
  #stuck = 0

  get active(): boolean {
    return this.#path.length > 0
  }

  get goal(): Point | null {
    return this.#path.at(-1) ?? null
  }

  start(from: Point & {z?: number}, to: Point): boolean {
    // Na estakadzie są barierki, więc idzie się po prostu przed siebie
    this.#path = from.z ? [{x: to.x, y: to.y}] : (findPath(from, to) ?? [])
    this.#stuck = 0
    return this.active
  }

  stop(): void {
    this.#path = []
  }

  /** Zwraca, czy biegnie; daleką drogę pokonuje biegiem */
  step(at: {x: number; y: number; z: number}, dt: number, swim = SWIM_SPEED): boolean {
    const goal = this.#path[0]
    if (!goal) return false
    const dx = goal.x - at.x
    const dy = goal.y - at.y
    const far = Math.hypot(dx, dy)
    const wet = world.swims(at.x, at.y, at.z)
    const run = !wet && this.#path.length > 5
    const step = (wet ? swim : run ? RUN_SPEED : WALK_SPEED) * dt
    if (far < Math.max(0.12, step)) {
      this.#path.shift()
      return run
    }
    const {x, y} = at
    stepBy(at, (dx / far) * step, (dy / far) * step)
    // Przed rogatką się czeka, a potem idzie dalej, zamiast zapominać, dokąd
    const waits = !at.z && gated({x, y}, x + (dx / far) * step, y + (dy / far) * step)
    this.#stuck = !waits && Math.hypot(at.x - x, at.y - y) < step * 0.25 ? this.#stuck + dt : 0
    if (this.#stuck > 0.4) this.stop()
    return run
  }
}

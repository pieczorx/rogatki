import {RUN_SPEED, SWIM_SPEED, WALK_SPEED} from '../shared/balance.ts'
import {type Dir, DIRS, DX, DY, isDiagonal, type Point, tileKey, tileOf, turn} from '../shared/geo.ts'
import {MinHeap} from '../shared/heap.ts'
import {isWater} from '../shared/worldgen.ts'
import {world} from './world.ts'

const SIZE = 0.12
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
  const ok = (x: number, y: number): boolean => fits(x, y, z) || (free && !isWater(world.kind(Math.floor(x), Math.floor(y))))
  const [x, y] = [at.x, at.y]
  if (ok(at.x + dx, at.y + dy)) {
    at.x += dx
    at.y += dy
  } else if (ok(at.x + dx, at.y)) at.x += dx
  else if (ok(at.x, at.y + dy)) at.y += dy
  at.z = world.spis.krok(x, y, z, at.x, at.y) ?? z
}

/** Czy krok na skos prowadzi po moście, a nie obok niego */
const bridged = (a: Point, b: Point, d: Dir): boolean =>
  [a, b].some(q => {
    const bridge = world.bridge(q.x, q.y)
    return bridge !== undefined && bridge.dir % 4 === d % 4
  })

/** Droga piechotą albo wpław, żeby kliknięcie za domem nie kończyło się na ścianie */
export function findPath(from: Point, to: Point): Point[] | null {
  const start = {x: Math.floor(from.x), y: Math.floor(from.y)}
  const goal = {x: Math.floor(to.x), y: Math.floor(to.y)}
  const free = (x: number, y: number): boolean => open(x + 0.5, y + 0.5)
  if (!free(goal.x, goal.y)) return null
  const best = new Map<number, number>([[tileKey(start.x, start.y), 0]])
  const back = new Map<number, number>()
  const heap = new MinHeap()
  const end = tileKey(goal.x, goal.y)
  heap.push(tileKey(start.x, start.y), 0)
  for (let visited = 0; heap.size && visited < 9000; visited++) {
    const key = heap.pop()
    if (key === end) {
      const out: Point[] = [{x: to.x, y: to.y}]
      for (let k = back.get(key); k !== undefined && back.has(k); k = back.get(k)) {
        const p = tileOf(k)
        out.push({x: p.x + 0.5, y: p.y + 0.5})
      }
      return out.reverse()
    }
    const p = tileOf(key)
    const g = best.get(key)!
    for (const d of DIRS) {
      const x = p.x + DX[d]
      const y = p.y + DY[d]
      if (!free(x, y)) continue
      // Na skos tylko wtedy, gdy oba rogi są wolne, inaczej postać zahaczy o ścianę. Skośny most ma pod rogiem deski.
      const corner = [turn(d, 1), turn(d, -1)].every(s => free(p.x + DX[s], p.y + DY[s]))
      if (isDiagonal(d) && !corner && !bridged(p, {x, y}, d)) continue
      const next = g + (isDiagonal(d) ? Math.SQRT2 : 1) * (world.swims(x + 0.5, y + 0.5) ? WET : 1)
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
  step(at: {x: number; y: number; z: number}, dt: number): boolean {
    const goal = this.#path[0]
    if (!goal) return false
    const dx = goal.x - at.x
    const dy = goal.y - at.y
    const far = Math.hypot(dx, dy)
    const wet = world.swims(at.x, at.y, at.z)
    const run = !wet && this.#path.length > 5
    const step = (wet ? SWIM_SPEED : run ? RUN_SPEED : WALK_SPEED) * dt
    if (far < Math.max(0.12, step)) {
      this.#path.shift()
      return run
    }
    const {x, y} = at
    stepBy(at, (dx / far) * step, (dy / far) * step)
    this.#stuck = Math.hypot(at.x - x, at.y - y) < step * 0.25 ? this.#stuck + dt : 0
    if (this.#stuck > 0.4) this.stop()
    return run
  }
}

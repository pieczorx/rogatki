import {type Dir, dirsOf, DX, DY, opposite, tileKey, tileOf, turnBetween} from '../../shared/geo.ts'
import {MinHeap} from '../../shared/heap.ts'
import {exits, type Layer} from '../../shared/rail.ts'
import type {World} from '../world.ts'

/**
 * Które tory są ze sobą połączone. Etykiety liczą się dopiero na pytanie, a dołożony tor tylko je rozszerza,
 * dlatego budowanie na końcu wielkiej sieci nie każe przeglądać jej od nowa.
 */
class Components {
  readonly #world: World
  readonly #layer: Layer
  readonly #labels = new Map<number, number>()
  readonly #sizes = new Map<number, number>()
  #next = 1

  constructor(world: World, layer: Layer) {
    this.#world = world
    this.#layer = layer
  }

  /** Numer spójnego kawałka sieci albo 0, gdy na polu nie ma toru */
  of(x: number, y: number): number {
    if (!this.#world.mask(this.#layer, x, y)) return 0
    const label = this.#labels.get(tileKey(x, y))
    if (label !== undefined && this.#sizes.has(label)) return label
    const fresh = this.#next++
    this.#sizes.set(fresh, this.#flood(x, y, fresh))
    return fresh
  }

  #flood(x: number, y: number, label: number): number {
    const stack = [tileKey(x, y)]
    this.#labels.set(stack[0]!, label)
    let size = 0
    while (stack.length) {
      const p = tileOf(stack.pop()!)
      size++
      for (const d of dirsOf(this.#world.mask(this.#layer, p.x, p.y))) {
        const key = tileKey(p.x + DX[d], p.y + DY[d])
        if (this.#labels.get(key) === label) continue
        this.#labels.set(key, label)
        stack.push(key)
      }
    }
    return size
  }

  /** Po dołożeniu toru: scala kawałki, przemalowując mniejszy */
  joined(tiles: readonly {x: number; y: number}[]): void {
    const live = (key: number): number | undefined => {
      const label = this.#labels.get(key)
      return label !== undefined && this.#sizes.has(label) ? label : undefined
    }
    const found = new Set<number>()
    for (const p of tiles) {
      const own = live(tileKey(p.x, p.y))
      if (own) found.add(own)
    }
    // Nowy tor niczego nie dotyka: policzy się na pierwsze pytanie
    if (!found.size) return
    const main = [...found].reduce((a, b) => (this.#sizes.get(b)! > this.#sizes.get(a)! ? b : a))
    let size = this.#sizes.get(main)!
    for (const p of tiles) {
      const key = tileKey(p.x, p.y)
      const label = live(key)
      if (label === main) continue
      if (label !== undefined) this.#sizes.delete(label)
      if (label === undefined) {
        this.#labels.set(key, main)
        size++
      } else {
        size += this.#flood(p.x, p.y, main)
      }
    }
    this.#sizes.set(main, size)
  }

  /** Po rozebraniu toru: kawałek mógł się rozpaść, więc zapominamy jego etykietę */
  cut(tiles: readonly {x: number; y: number}[]): void {
    for (const p of tiles) {
      const label = this.#labels.get(tileKey(p.x, p.y))
      if (label !== undefined) this.#sizes.delete(label)
    }
  }
}

const MAX_VISITED = 400_000

export class Network {
  readonly #world: World
  readonly #parts: Record<Layer, Components>
  /** Rośnie przy każdej zmianie torów. Po nim pociągi poznają, że trasa mogła się zmienić. */
  version = 1

  constructor(world: World) {
    this.#world = world
    this.#parts = {rail: new Components(world, 'rail'), tram: new Components(world, 'tram')}
  }

  component(layer: Layer, x: number, y: number): number {
    return this.#parts[layer].of(x, y)
  }

  joined(layer: Layer, tiles: readonly {x: number; y: number}[]): void {
    this.#parts[layer].joined(tiles)
    this.version++
  }

  cut(layer: Layer, tiles: readonly {x: number; y: number}[]): void {
    this.#parts[layer].cut(tiles)
    this.version++
  }

  /**
   * Najkrótsza trasa po torach do pola docelowego, jako kolejne kierunki od pola startowego.
   * `heading` to kierunek jazdy; null = pociąg stoi i może ruszyć w dowolną stronę.
   */
  route(layer: Layer, from: {x: number; y: number}, heading: Dir | null, to: {x: number; y: number}, electric: boolean): Dir[] | null {
    if (from.x === to.x && from.y === to.y) return []
    if (this.component(layer, from.x, from.y) !== this.component(layer, to.x, to.y)) return null
    const best = new Map<number, number>()
    const back = new Map<number, number>()
    const heap = new MinHeap()
    const state = (x: number, y: number, d: Dir): number => tileKey(x, y) * 8 + d
    const guess = (x: number, y: number): number => {
      const dx = Math.abs(x - to.x)
      const dy = Math.abs(y - to.y)
      return Math.max(dx, dy) + 0.414 * Math.min(dx, dy)
    }
    const step = (x: number, y: number, d: Dir, g: number, parent: number | null, bend: number): void => {
      const nx = x + DX[d]
      const ny = y + DY[d]
      if (electric && !this.#world.wire(nx, ny)) return
      const cost = g + (d & 1 ? Math.SQRT2 : 1) + bend * 0.1
      const s = state(nx, ny, d)
      if (cost >= (best.get(s) ?? Infinity)) return
      best.set(s, cost)
      if (parent !== null) back.set(s, parent)
      heap.push(s, cost + guess(nx, ny))
    }
    const startMask = this.#world.mask(layer, from.x, from.y)
    for (const d of heading === null ? dirsOf(startMask) : exits(startMask, heading)) step(from.x, from.y, d, 0, null, 0)
    for (let visited = 0; heap.size && visited < MAX_VISITED; visited++) {
      const s = heap.pop()
      const p = tileOf(Math.floor(s / 8))
      const d = (s % 8) as Dir
      if (p.x === to.x && p.y === to.y) {
        const out: Dir[] = []
        for (let at: number | undefined = s; at !== undefined; at = back.get(at)) out.push((at % 8) as Dir)
        return out.reverse()
      }
      const g = best.get(s)!
      for (const next of exits(this.#world.mask(layer, p.x, p.y), d)) step(p.x, p.y, next, g, s, Math.abs(turnBetween(d, next)))
    }
    return null
  }
}

/** Czy z pola da się wyjechać prosto w obie strony: tylko tam mieści się peron */
export const straightAxis = (mask: number): Dir | null => {
  const dirs = dirsOf(mask)
  if (!dirs.length || dirs.length > 2) return null
  if (dirs.length === 2 && opposite(dirs[0]!) !== dirs[1]) return null
  return dirs[0]!
}

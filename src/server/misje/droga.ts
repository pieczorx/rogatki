import {DIRS, DX, DY, inWorld, isDiagonal, type Point, stepLength, tileKey, tileOf} from '../../shared/geo.ts'
import {MinHeap} from '../../shared/heap.ts'
import {isWater, Terrain} from '../../shared/worldgen.ts'
import type {Game} from '../game.ts'

/** Tyle pól najwyżej ogląda szukanie jednej drogi: za górą i za oceanem misji nie ma */
const NAJWIECEJ = 5000
/** Wpław jest dwa razy wolniej, więc droga woli most */
const WPLAW = 2.2

export interface Droga {
  /** Długość w polach */
  pola: number
  /** Środki pól, tylko w miejscach skrętu */
  trasa: [number, number][]
}

/** 0 = nie przejdzie, 1 = suchą nogą, 2 = wpław. Zajętych pól nie liczymy, bo dom omija się bokiem. */
export function podloga(g: Game, x: number, y: number): 0 | 1 | 2 {
  if (!inWorld(x, y) || g.world.blocked(x, y)) return 0
  if (g.canStand(x + 0.5, y + 0.5)) return 1
  // Z oceanu wyrzuca fala, więc przez niego nikogo nie posyłamy
  const kind = g.world.kind(x, y)
  return isWater(kind) && kind !== Terrain.OCEAN ? 2 : 0
}

/** Droga pieszo z pola na pole albo null. Nie musi być najkrótsza, bo liczy się tylko, czy jest i jak długa. */
export function droga(g: Game, od: Point, cel: Point, sucho = false): Droga | null {
  const [sx, sy, ex, ey] = [Math.floor(od.x), Math.floor(od.y), Math.floor(cel.x), Math.floor(cel.y)]
  const start = tileKey(sx, sy)
  const end = tileKey(ex, ey)
  const cost = new Map<number, number>([[start, 0]])
  const from = new Map<number, number>()
  const floor = new Map<number, 0 | 1 | 2>()
  const under = (x: number, y: number): 0 | 1 | 2 => {
    const key = tileKey(x, y)
    let f = floor.get(key)
    if (f === undefined) {
      f = podloga(g, x, y)
      if (sucho && f === 2) f = 0
      floor.set(key, f)
    }
    return f
  }
  if (!under(ex, ey)) return null
  const heap = new MinHeap()
  heap.push(start, 0)
  const done = new Set<number>()
  for (let i = 0; i < NAJWIECEJ && heap.size; i++) {
    const key = heap.pop()
    if (key === end) return zloz(from, start, end)
    if (done.has(key)) continue
    done.add(key)
    const {x, y} = tileOf(key)
    const paid = cost.get(key)!
    for (const d of DIRS) {
      const [nx, ny] = [x + DX[d], y + DY[d]]
      const f = under(nx, ny)
      if (!f || (isDiagonal(d) && (!under(nx, y) || !under(x, ny)))) continue
      const next = tileKey(nx, ny)
      const c = paid + stepLength(d) * (f === 2 ? WPLAW : 1)
      if (c >= (cost.get(next) ?? Infinity)) continue
      cost.set(next, c)
      from.set(next, key)
      heap.push(next, c + Math.hypot(ex - nx, ey - ny) * 1.6)
    }
  }
  return null
}

function zloz(from: ReadonlyMap<number, number>, start: number, end: number): Droga {
  const path: Point[] = []
  for (let key: number | undefined = end; key !== undefined; key = key === start ? undefined : from.get(key)) path.push(tileOf(key))
  path.reverse()
  let pola = 0
  const trasa: [number, number][] = []
  path.forEach((q, i) => {
    const a = path[i - 1]
    const b = path[i + 1]
    if (a) pola += Math.hypot(q.x - a.x, q.y - a.y)
    if (!a || !b || b.x - q.x !== q.x - a.x || b.y - q.y !== q.y - a.y) trasa.push([q.x + 0.5, q.y + 0.5])
  })
  return {pola, trasa}
}

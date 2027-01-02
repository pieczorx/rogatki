import {carMask} from '../../shared/drogi.ts'
import {type Dir, DIRS, DX, DY, hasDir, opposite, type Point, SIDES, SKOSY, stepLength, tileKey, tileOf} from '../../shared/geo.ts'
import {MinHeap} from '../../shared/heap.ts'
import {type DriveView, footing, shoveable} from '../../shared/jazda.ts'
import {czytaj} from '../../shared/pasy.ts'
import {rzad} from '../../shared/ukos.ts'
import {barred, LAG} from '../../shared/zwodzone.ts'

/** Dokąd auto bez kierowcy może pojechać: drogą, a gdy drogi nie ma, na przełaj */

/** Czy na tym polu wolno jechać w tę stronę: szeroka droga ma na jednym polu pasy tylko w jedną */
export function wolno(w: DriveView, x: number, y: number, d: Dir): boolean {
  const z = czytaj(w.pasy?.(x, y) ?? 0)
  if (z?.rola === 'skos' && (d & 3) === (z.dir & 3)) {
    // Na skos pas rzadko biegnie środkiem pola, więc liczy się każdy, który o nie zahacza
    const o = rzad(z.przekroj.wide, z.kol) + z.przekroj.wide / 2
    return z.przekroj.pasy.some(k => Math.abs(k.at - o) < 0.5 && k.way === (d === z.dir ? 1 : -1))
  }
  if (z?.rola !== 'prosta' || (d & 3) !== (z.dir & 3)) return true
  return z.przekroj.pasy.some(k => Math.floor(k.at) === z.kol && k.way === (d === z.dir ? 1 : -1))
}

/** Czy z pola da się pojechać drogą na sąsiednie: po ziemi albo estakadą */
export const tedy = (w: DriveView, x: number, y: number, d: Dir): boolean => {
  const [nx, ny] = [x + DX[d], y + DY[d]]
  if (w.spis?.przejazd(x, y, d)) return true
  return hasDir(carMask(w, x, y), d) && hasDir(w.road(nx, ny), opposite(d)) && wolno(w, x, y, d) && goes(w, nx, ny)
}

const goes = (w: DriveView, x: number, y: number): boolean => footing(w, x + 0.5, y + 0.5) === 'jedzie'

/** Najbliższe pole w kwadracie o rosnącym boku, które spełnia warunek */
export function nearestTile(from: Point, reach: number, ok: (x: number, y: number) => boolean): Point | null {
  const [x0, y0] = [Math.floor(from.x), Math.floor(from.y)]
  for (let r = 0; r <= reach; r++) {
    let best: Point | null = null
    let near = Infinity
    for (let dx = -r; dx <= r; dx++) {
      for (let dy = -r; dy <= r; dy += Math.abs(dx) === r ? 1 : Math.max(1, r * 2)) {
        const far = Math.hypot(dx, dy)
        if (far >= near || !ok(x0 + dx, y0 + dy)) continue
        near = far
        best = {x: x0 + dx, y: y0 + dy}
      }
    }
    if (best) return best
  }
  return null
}

export const nearestRoad = (w: DriveView, from: Point, reach: number): Point | null =>
  nearestTile(from, reach, (x, y) => carMask(w, x, y) !== 0 && goes(w, x, y))

/** Strony, w które z tego pola prowadzi droga. Bez skosu nie ma po co pytać o osiem. */
const strony = (w: DriveView, p: Point): readonly Dir[] => (w.road(p.x, p.y) & SKOSY ? DIRS : SIDES)

function search(
  from: Point,
  to: Point,
  most: number,
  step: (p: Point, d: Dir) => number,
  dirs: (p: Point) => readonly Dir[] = () => SIDES
): Point[] | null {
  const start = tileKey(from.x, from.y)
  const goal = tileKey(to.x, to.y)
  const best = new Map<number, number>([[start, 0]])
  const back = new Map<number, number>()
  const heap = new MinHeap()
  heap.push(start, 0)
  for (let visited = 0; heap.size && visited < most; visited++) {
    const key = heap.pop()
    const p = tileOf(key)
    if (key === goal) {
      const out = [p]
      for (let k = back.get(key); k !== undefined; k = back.get(k)) out.push(tileOf(k))
      return out.reverse()
    }
    const g = best.get(key)!
    for (const d of dirs(p)) {
      const price = step(p, d)
      if (price === Infinity) continue
      const [x, y] = [p.x + DX[d], p.y + DY[d]]
      const n = tileKey(x, y)
      const next = g + price
      if (next >= (best.get(n) ?? Infinity)) continue
      best.set(n, next)
      back.set(n, key)
      heap.push(n, next + Math.abs(x - to.x) + Math.abs(y - to.y))
    }
  }
  return null
}

/** Kolejne pola trasy. Najpierw same drogi, bo to tanie i ładne; null, gdy nie dojedzie nawet polem. */
export function driveRoute(w: DriveView, from: Point, to: Point, most = 7000): Point[] | null {
  const a = nearestRoad(w, from, 6)
  const b = a && nearestRoad(w, to, 8)
  if (a && b) {
    const linked = (p: Point, d: Dir): number => (tedy(w, p.x, p.y, d) ? stepLength(d) : Infinity)
    const path = search(a, b, most, linked, p => strony(w, p))
    if (path) return path
  }
  const c = nearestTile(from, 4, (x, y) => goes(w, x, y))
  const d = nearestTile(to, 6, (x, y) => goes(w, x, y))
  if (!c || !d) return null
  return search(c, d, most, (p, s) => {
    const [x, y] = [p.x + DX[s], p.y + DY[s]]
    return goes(w, x, y) ? (carMask(w, x, y) ? 1 : 2.5) : Infinity
  })
}

/**
 * Czy między dwoma punktami da się przejechać prosto: bez ściany, wody i opuszczonej rogatki. `szeroko` liczy też boki auta,
 * a `las` wpuszcza między drzewa: pnie widzi ten, kto prowadzi.
 */
export function clearWay(w: DriveView, from: Point, to: Point, szeroko = false, las = false): boolean {
  const n = Math.ceil(Math.hypot(to.x - from.x, to.y - from.y) / 0.2)
  for (let i = 1; i <= n; i++) {
    const p = {x: from.x + ((to.x - from.x) * i) / n, y: from.y + ((to.y - from.y) * i) / n}
    if (!(szeroko ? shoveable(w, p.x, p.y) : footing(w, p.x, p.y, 0, las) === 'jedzie') || barred(w, from, p, (w.now ?? 0) - LAG)) return false
  }
  return true
}

/** Pole drogi mniej więcej tyle przejazdu dalej: stąd rusza radiowóz, żeby nie wyskoczył zza pleców */
export function roadAway(w: DriveView, from: Point, far: number, random: () => number, ahead: number | null = null): Point | null {
  const start = nearestRoad(w, from, 10)
  if (!start) return null
  const seen = new Set([tileKey(start.x, start.y)])
  let ring = [start]
  let last = ring
  for (let step = 0; step < far && ring.length; step++) {
    last = ring
    const next: Point[] = []
    for (const p of ring) {
      for (const d of strony(w, p)) {
        const q = {x: p.x + DX[d], y: p.y + DY[d]}
        if (seen.has(tileKey(q.x, q.y)) || !tedy(w, p.x, p.y, d)) continue
        seen.add(tileKey(q.x, q.y))
        next.push(q)
      }
    }
    ring = next
  }
  const all = ring.length ? ring : last
  // Pościg zaczyna się w lusterku, a nie na masce
  const behind = ahead === null ? [] : all.filter(p => (p.x - from.x) * Math.cos(ahead) + (p.y - from.y) * Math.sin(ahead) < 0)
  const ends = behind.length ? behind : all
  const spot = ends[Math.floor(random() * ends.length)]!
  // Ślepa uliczka jest za krótka, żeby skądś nadjechać
  return Math.hypot(spot.x - from.x, spot.y - from.y) > 6 ? spot : null
}

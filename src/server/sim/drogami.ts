import {carMask, roadType} from '../../shared/drogi.ts'
import {chunkAt, chunkOf, distance, DIRS, DX, DY, inWorld, type Point, SIDES, SKOSY, stepLength, tileKey, tileOf} from '../../shared/geo.ts'
import {MinHeap} from '../../shared/heap.ts'
import {footing} from '../../shared/jazda.ts'
import type {Game} from '../game.ts'
import type {Player} from '../types.ts'
import {tedy} from './trasa.ts'

/**
 * Daleka droga ulicami: dla taksówki i dla nawigacji za kierownicą. Liczy się z przerwami, bo ogląda tysiące pól, i tylko po
 * tym, co gracz ma już na mapie, więc nie zdradzi drogi przez nieodkrytą krainę. Krótkie przejazdy robotów liczy trasa.ts.
 */
export interface Ulicami {
  path: Point[]
  /** Ile pól w linii prostej zostaje z końca drogi do celu */
  reszta: number
}

/** Co tyle pól robi się przerwę */
const PORCJA = 120
const NAJWIECEJ = 50_000
/** Im więcej, tym prościej do celu i tym mniej pól do obejrzenia, za to droga bywa o kilka pól dłuższa niż najkrótsza */
const PROSTO = 1.2
/** Na drodze szybszej niż ta i tak każdy jedzie tyle samo */
const SZYBKA = 9.5
/** O tyle pól dłuższa musi być droga do przodu, żeby warto było zawracać na środku ulicy */
const ZAWRACANIE = 16
/** Tyle pól od celu szuka się drogi */
const PRZY_CELU = 30

/** O pola tego kawałka można już pytać; false, gdy gracz go nie odkrył */
function* gotowe(g: Game, explored: ReadonlySet<number>, x: number, y: number): Generator<void, boolean> {
  const key = chunkAt(x, y)
  if (!inWorld(x, y) || !explored.has(key)) return false
  if (g.world.wPamieci(key)) return true
  const {x: cx, y: cy} = chunkOf(key)
  yield* g.world.prepare(cx, cy)
  yield
  return true
}

const jezdnia = (g: Game, x: number, y: number): boolean =>
  carMask(g.world, x, y) !== 0 && footing(g.world, x + 0.5, y + 0.5) === 'jedzie'

/** Najbliższe pole ulicy, liczone w linii prostej, kwadratami coraz dalej od środka */
export function* ulicaObok(g: Game, explored: ReadonlySet<number>, od: Point, reach: number): Generator<void, Point | null> {
  const [x0, y0] = [Math.floor(od.x), Math.floor(od.y)]
  let best: Point | null = null
  let near = Infinity
  for (let r = 0; r <= reach && r < near; r++) {
    for (let dx = -r; dx <= r; dx++)
      for (let dy = -r; dy <= r; dy += Math.abs(dx) === r ? 1 : Math.max(1, r * 2)) {
        const far = Math.hypot(dx, dy)
        const [x, y] = [x0 + dx, y0 + dy]
        if (far >= near || far > reach || !(yield* gotowe(g, explored, x, y)) || !jezdnia(g, x, y)) continue
        near = far
        best = {x, y}
      }
    if (r % 6 === 5) yield
  }
  return best
}

/** Najbliższa ulica, do której gracz dojdzie suchą nogą, i ile kroków tam ma */
export function* doUlicy(g: Game, p: Player, reach: number): Generator<void, (Point & {far: number}) | null> {
  const {explored} = g.sessions.get(p.id)!
  const start = tileKey(Math.floor(p.x), Math.floor(p.y))
  const kroki = new Map([[start, 0]])
  let nr = 0
  for (const [key, far] of kroki) {
    const q = tileOf(key)
    if (jezdnia(g, q.x, q.y)) return {...q, far: Math.round(far)}
    if (++nr % PORCJA === 0) yield
    for (const d of SIDES) {
      const [x, y] = [q.x + DX[d], q.y + DY[d]]
      const k = tileKey(x, y)
      if (kroki.has(k) || distance(x + 0.5, y + 0.5, p.x, p.y) > reach || !(yield* gotowe(g, explored, x, y))) continue
      // Wzdłuż i wszerz chodzi się trochę dalej niż na skos
      if (g.canStand(x + 0.5, y + 0.5) && !g.world.blocked(x, y)) kroki.set(k, far + 0.85)
    }
  }
  return null
}

/** Ulicami z pola na pole. Gdy do samego celu nie ma drogi, kończy się tam, skąd jest do niego najbliżej. */
export function* ulicami(
  g: Game,
  explored: ReadonlySet<number>,
  from: Point,
  cel: Point,
  kurs: number | null = null,
  /** Ile dolicza się za wjazd z pola na pole, na przykład za płatne bramki */
  doplata: ((z: number, na: number) => number) | null = null
): Generator<void, Ulicami> {
  const w = g.world
  const meta = (yield* ulicaObok(g, explored, cel, PRZY_CELU)) ?? {x: Math.floor(cel.x), y: Math.floor(cel.y)}
  const goal = tileKey(meta.x, meta.y)
  const start = tileKey(from.x, from.y)
  const best = new Map<number, number>([[start, 0]])
  const back = new Map<number, number>()
  const heap = new MinHeap()
  heap.push(start, 0)
  let koniec = start
  let blisko = distance(from.x, from.y, meta.x, meta.y)
  const zrobione = new Set<number>()
  while (heap.size && zrobione.size < NAJWIECEJ) {
    const key = heap.pop()
    if (zrobione.has(key)) continue
    zrobione.add(key)
    if (zrobione.size % PORCJA === 0) yield
    const p = tileOf(key)
    const far = distance(p.x, p.y, meta.x, meta.y)
    if (far < blisko) {
      blisko = far
      koniec = key
    }
    if (key === goal) break
    const juz = best.get(key)!
    for (const d of w.road(p.x, p.y) & SKOSY ? DIRS : SIDES) {
      const [x, y] = [p.x + DX[d], p.y + DY[d]]
      if (!(yield* gotowe(g, explored, x, y)) || !tedy(w, p.x, p.y, d)) continue
      const limit = Math.min(SZYBKA, roadType(w.surface(x, y)).limit)
      let price = stepLength(d) * (1 + (SZYBKA - limit) * 0.1)
      if (key === start && kurs !== null && DX[d] * Math.cos(kurs) + DY[d] * Math.sin(kurs) < -0.3) price += ZAWRACANIE
      const n = tileKey(x, y)
      if (doplata) price += doplata(key, n)
      if (juz + price >= (best.get(n) ?? Infinity)) continue
      best.set(n, juz + price)
      back.set(n, key)
      const [dx, dy] = [Math.abs(x - meta.x), Math.abs(y - meta.y)]
      heap.push(n, juz + price + (Math.max(dx, dy) + Math.min(dx, dy) * 0.41) * PROSTO)
    }
  }
  const path = [tileOf(koniec)]
  for (let k = back.get(koniec); k !== undefined; k = back.get(k)) path.push(tileOf(k))
  const ostatnie = path[0]!
  return {path: path.reverse(), reszta: distance(ostatnie.x + 0.5, ostatnie.y + 0.5, cel.x + 0.5, cel.y + 0.5)}
}

/** Kolejne x i y, bez punktów, które leżą na prostej między sąsiadami */
export function uprosc(xs: ArrayLike<number>, ys: ArrayLike<number>, zapas = 0.3): number[] {
  const n = xs.length
  const out: number[] = []
  const daj = (i: number): void => void out.push(Math.round(xs[i]! * 10) / 10, Math.round(ys[i]! * 10) / 10)
  if (!n) return out
  let od = 0
  daj(0)
  for (let i = 2; i < n; i++) {
    const [dx, dy] = [xs[i]! - xs[od]!, ys[i]! - ys[od]!]
    const long = Math.hypot(dx, dy) || 1
    let krzywo = false
    // Na długiej prostej wystarczy spojrzeć na kilka punktów
    for (let k = od + 1, co = Math.max(1, Math.floor((i - od) / 12)); k < i && !krzywo; k += co)
      krzywo = Math.abs((xs[k]! - xs[od]!) * dy - (ys[k]! - ys[od]!) * dx) / long > zapas
    if (!krzywo) continue
    od = i - 1
    daj(od)
  }
  if (n > 1) daj(n - 1)
  return out
}

import type {Garment} from '../../../shared/catalog/ubrania.ts'
import {shade} from '../kit.ts'
import {waistSkin} from './anatomy.ts'
import {B} from './bones.ts'
import {bend, type Clay, type P3, ringAt} from './clay.ts'
import {type Chest, collar, dye, type HumanRig, shell, type SleevePlan, sleeves} from './krawiec.ts'

/** Kieszenie, klapy, guziki, suwaki, kołnierze i kaptury: wspólne dla bluzek, spodni, kurtek i sukienek */

const {PI, abs, ceil, cos, max, min, sin} = Math
export type Cloth = Clay['facets']

/** Punkt na tułowiu o danym `x`, z przodu albo z tyłu */
export function front(rig: HumanRig, x: number, y: number, grow: number, back = false): P3 {
  const r = ringAt(rig.torso, y)
  const pow = r.pow ?? 2.3
  const t = min(0.985, abs(x) / (r.x + grow))
  const z = (1 - t ** pow) ** (1 / pow)
  return [x, y, (r.z ?? 0) + (back ? -(r.b + grow) : r.f + grow) * z]
}

/** Wysokość i dwa brzegi w poziomie, od dołu do góry */
export type Row = readonly [y: number, x0: number, x1: number]
export interface SewPlan {
  thick?: number
  edge?: string
  back?: boolean
}

/** Naszyty kawałek, który idzie za krzywizną tułowia: klapa, listwa z guzikami, kieszeń, suwak */
export function sew(rig: HumanRig, rows: readonly Row[], grow: number, color: string, o: SewPlan = {}): Cloth {
  const {c} = rig
  const {thick = 0.5, edge = shade(color, 0.86), back = false} = o
  const dense: Row[] = [rows[0]!]
  for (let k = 1; k < rows.length; k++) {
    const [a, b] = [rows[k - 1]!, rows[k]!]
    const n = max(1, ceil((b[0] - a[0]) / 3.4))
    for (let i = 1; i <= n; i++) dense.push([0, 1, 2].map(j => a[j]! + ((b[j]! - a[j]!) * i) / n) as unknown as Row)
  }
  const cols = max(1, ceil(max(...rows.map(r => r[2] - r[1])) / 3))
  const last = dense.length - 1
  const p = (k: number, i: number, out: number): P3 => {
    const [y, x0, x1] = dense[k]!
    // Z tyłu lewo i prawo zamieniają się miejscami, więc ścianki też muszą
    const t = (back ? cols - i : i) / cols
    return front(rig, x0 + (x1 - x0) * t, y, grow + out, back)
  }
  return c.part(() => {
    c.bone(waistSkin(c))
    for (let i = 0; i < cols; i++) {
      for (let k = 0; k < last; k++) c.quad(p(k, i, thick), p(k, i + 1, thick), p(k + 1, i + 1, thick), p(k + 1, i, thick), color)
      c.quad(p(0, i, 0), p(0, i + 1, 0), p(0, i + 1, thick), p(0, i, thick), edge)
      c.quad(p(last, i, thick), p(last, i + 1, thick), p(last, i + 1, 0), p(last, i, 0), edge)
    }
    for (let k = 0; k < last; k++) {
      c.quad(p(k, cols, thick), p(k, cols, 0), p(k + 1, cols, 0), p(k + 1, cols, thick), edge)
      c.quad(p(k, 0, 0), p(k, 0, thick), p(k + 1, 0, thick), p(k + 1, 0, 0), edge)
    }
  })
}

/** Rządek guzików od góry do dołu */
export function buttons(rig: HumanRig, x: number, from: number, to: number, n: number, grow: number, color: string, r = 0.62): void {
  const {c} = rig
  c.bone(waistSkin(c)).as({gloss: 0.35}, () => {
    for (let i = 0; i < n; i++) {
      const y = n > 1 ? from + ((to - from) * i) / (n - 1) : from
      c.disc(front(rig, x, y, grow), [x * 0.05, 0, 1], r, 0.5, color, {sides: 6, bevel: 0.15})
    }
  })
}

/** Suwak: błyszcząca listwa z uchwytem u góry */
export function zip(rig: HumanRig, low: number, high: number, grow: number, color: string): void {
  const {c} = rig
  c.as({gloss: 0.6}, () => {
    sew(
      rig,
      [
        [low, -0.42, 0.42],
        [high, -0.42, 0.42]
      ],
      grow,
      color,
      {thick: 0.3}
    )
    const [x, y, z] = front(rig, 0, high - 0.9, grow + 0.5)
    c.bone(waistSkin(c)).slab([x, y - 0.6, z], [0.9, 1.7, 0.4], color, {r: 0.2})
  })
}

/** Miejsce na znak obok suwaka: na sercu, a nie na zamku */
export const heart = (rig: HumanRig, size = 2.2): Chest => {
  const {waist, high} = rig.wear
  return {x: 3.5, y: waist + (high - waist) * 0.62, w: size, h: size}
}

/** Naszyta kieszeń z klapką po obu stronach albo tylko po lewej */
export function pocket(
  rig: HumanRig,
  x: number,
  y: number,
  size: readonly [number, number],
  grow: number,
  color: string,
  one = false
): void {
  const [w, h] = size
  const draw = (): void => {
    sew(
      rig,
      [
        [y - h, x - w * 0.88, x + w * 0.88],
        [y, x - w, x + w]
      ],
      grow,
      color,
      {thick: 0.4}
    )
    sew(
      rig,
      [
        [y - h * 0.34, x - w * 1.08, x + w * 1.08],
        [y + 0.3, x - w * 1.08, x + w * 1.08]
      ],
      grow + 0.35,
      shade(color, 1.08),
      {thick: 0.35}
    )
  }
  if (one) draw()
  else rig.c.pair(draw)
}

/** Wykładany kołnierzyk: stójka i dwa rogi. `long` mówi, jak nisko schodzą, a `spread`, jak szeroko są rozłożone. */
export function points(rig: HumanRig, color: string, grow: number, long = 2.6, spread = 0.5): void {
  const {high} = rig.wear
  collar(rig, color, 1.1, grow, 0.15)
  rig.c.pair(() =>
    sew(
      rig,
      [
        [high - long, spread + 1.1, spread + 1.9],
        [high - long * 0.55, spread * 0.6 + 0.35, 3.3],
        [high + 0.3, 0.15, 3.1]
      ],
      grow + 0.25,
      color,
      {thick: 0.55}
    )
  )
}

/** Stójka dookoła szyi: golf, kurtka zapięta pod brodę, komin */
export function standing(rig: HumanRig, color: string, tall: number, grow: number, fold = false): void {
  const {c, neck, chin, wear} = rig
  const base = ringAt(rig.torso, wear.high)
  const [low, top] = [wear.high - 0.6, min(wear.high + tall, chin + 1.8)]
  const wide = (y: number): {y: number; x: number; f: number; b: number; z: number; pow: number} => {
    const t = (y - low) / (top - low)
    const mix = (a: number): number => a + (neck.r + 0.35 - a) * min(1, t * 1.3) + grow
    return {y, x: mix(base.x), f: mix(base.f), b: mix(base.b), z: (base.z ?? 0) * (1 - t) - 0.1, pow: 2}
  }
  const ys = fold ? [low, low + (top - low) * 0.42, low + (top - low) * 0.5, top] : [low, top]
  const rings = ys.map((y, i) => (fold && i === 2 ? {...wide(y), x: wide(y).x + 0.5, f: wide(y).f + 0.5, b: wide(y).b + 0.5} : wide(y)))
  const inside = {...rings.at(-1)!, y: top - 1.4}
  const slim = {...inside, x: inside.x - 0.8, f: inside.f - 0.8, b: inside.b - 0.8}
  c.bone(bend(B.CHEST, B.HEAD, 1, wear.high + tall * 0.4, wear.high + tall * 1.4)).loft(
    [...rings, {...slim, y: top}, slim].map(r => ringLoopOf(r, 9)),
    [...rings.slice(1).map((_, i) => (i % 2 ? shade(color, 1.05) : color)), color, shade(color, 0.7)],
    {caps: 'brak'}
  )
}
const ringLoopOf = (r: {y: number; x: number; f: number; b: number; z: number}, sides: number): P3[] =>
  Array.from({length: sides}, (_, i): P3 => {
    const a = ((i + 0.5) / sides) * PI * 2
    return [sin(a) * r.x, r.y, r.z + cos(a) * (cos(a) > 0 ? r.f : r.b)]
  })

/** Kaptur zrzucony na plecy: wałek dookoła karku i worek z tyłu */
export function hoodDown(rig: HumanRig, color: string, lining: string): void {
  const {c, wear} = rig
  const y = wear.high - 0.5
  const r = ringAt(rig.torso, y)
  const n = 8
  c.bone(B.CHEST).limb(
    Array.from({length: n + 1}, (_, i) => {
      const a = 0.42 + ((PI * 2 - 0.84) * i) / n
      const back = (1 - cos(a)) / 2
      return {
        p: [
          sin(a) * (r.x + 1.1 + back * 0.8),
          y - 0.9 + back * 1.5,
          (r.z ?? 0) + cos(a) * ((cos(a) > 0 ? r.f : r.b) + 0.9 + back * 0.5)
        ] as P3,
        r: 0.75 + back * 1.05
      }
    }),
    Array.from({length: n + 2}, (_, i) => (i % 2 ? color : shade(color, 1.06))),
    {sides: 6}
  )
  const deep = ringAt(rig.torso, y - 3)
  const z = (deep.z ?? 0) - deep.b - 1.1
  c.ball([0, y - 2.4, z], [r.x * 0.95 + 0.9, 3.5, 1.9], [color, color, shade(color, 1.05), color], {sides: 8, rings: 5, pow: 2.4})
  c.ball([0, y - 0.1, z + 0.3], [r.x * 0.66, 1.1, 1.1], lining, {sides: 7, rings: 3})
}

/** Troczki od kaptura albo sznurek w pasie */
export function strings(rig: HumanRig, y: number, long: number, grow: number, color: string, x = 1.1): void {
  const {c} = rig
  c.pair(() => {
    const [a, b] = [front(rig, x, y, grow + 0.2), front(rig, x + 0.25, y - long, grow + 0.3)]
    c.bone(waistSkin(c)).limb(
      [
        {p: a, r: 0.28},
        {p: b, r: 0.28}
      ],
      color,
      {sides: 4}
    )
    c.ball([b[0], b[1] - 0.25, b[2]], [0.42, 0.55, 0.42], shade(color, 0.8), {sides: 5, rings: 3})
  })
}

export interface ShirtPlan {
  low?: number
  grow?: number
  /** O ile luźniejszy jest dół */
  loose?: number
  /** Bez rękawów: `null` */
  sleeve?: Partial<SleevePlan> | null
  /** Ściągacz na dole */
  rib?: string
}

/** Tors i rękawy. Pod zapiętą kurtką zostaje tylko to, co wystaje, więc materiału może nie być wcale. */
export function shirt(rig: HumanRig, g: Garment, o: ShirtPlan = {}): Cloth {
  const {grow = 0.7, loose = 0.7, low = rig.leg.at[1] - 0.6} = o
  if (o.sleeve !== null) sleeves(rig, {color: dye(g), grow: grow - 0.1, ...o.sleeve})
  if (rig.hides('tors')) return []
  // Materiał kończy się nad ściągaczem i lekko się na nim wybrzusza
  const cloth = shell(rig, o.rib ? low + 1.5 : low, rig.wear.high + 0.4, t => grow + (1 - t) ** 2 * loose, dye(g))
  if (o.rib) shell(rig, low - 0.3, low + 1.9, grow + loose * 0.55, o.rib, {steps: 1})
  return cloth
}

export interface CoatPlan {
  low: number
  high: number
  /** Jak daleko od środka jest brzeg poły na danej wysokości; 0 = zapięte */
  gap: (y: number) => number
  grow: number | ((t: number, a: number) => number)
  color: string | ((k: number, i: number) => string)
  edge?: string
  cols?: number
  rows?: number
  thick?: number
}

/** Kąt, pod którym leży brzeg oddalony od środka o `x` */
export function angleAt(rig: HumanRig, x: number, y: number, grow: number): number {
  const r = ringAt(rig.torso, y)
  return Math.asin(min(0.98, max(0, x) / (r.x + grow)) ** ((r.pow ?? 2.3) / 2))
}

/** Rozpinany przód: brzegi pół idą własną linią, więc klapy mogą się schodzić do guzika i rozchodzić pod nim */
export function coat(rig: HumanRig, o: CoatPlan): Cloth {
  const {c} = rig
  const {cols = 11, rows = 5, thick = 0.8} = o
  const grow = (t: number, a: number): number => (typeof o.grow === 'number' ? o.grow : o.grow(t, a))
  const paint = (k: number, i: number): string => (typeof o.color === 'string' ? o.color : o.color(k, i))
  const spot = (i: number, k: number, out: number): P3 => {
    const y = o.low + ((o.high - o.low) * k) / rows
    const from = angleAt(rig, o.gap(y), y, grow(k / rows, 0))
    const a = from + ((PI * 2 - from * 2) * i) / cols
    const g = grow(k / rows, a) + out
    const r = ringAt(rig.torso, y)
    const e = 2 / (r.pow ?? 2.3)
    const pow = (v: number): number => Math.sign(v) * abs(v) ** e
    const s = pow(cos(a))
    return [pow(sin(a)) * (r.x + g), y, (r.z ?? 0) + s * ((s > 0 ? r.f : r.b) + g)]
  }
  return c.part(() => {
    c.bone(waistSkin(c))
    for (let i = 0; i < cols; i++) {
      for (let k = 0; k < rows; k++) c.quad(spot(i, k, 0), spot(i + 1, k, 0), spot(i + 1, k + 1, 0), spot(i, k + 1, 0), paint(k, i))
      c.quad(spot(i, rows, 0), spot(i + 1, rows, 0), spot(i + 1, rows, -thick), spot(i, rows, -thick), o.edge ?? paint(rows - 1, i))
      c.quad(spot(i, 0, -thick), spot(i + 1, 0, -thick), spot(i + 1, 0, 0), spot(i, 0, 0), o.edge ?? paint(0, i))
    }
    for (let k = 0; k < rows; k++) {
      c.quad(spot(cols, k, 0), spot(cols, k, -thick), spot(cols, k + 1, -thick), spot(cols, k + 1, 0), o.edge ?? paint(k, cols - 1))
      c.quad(spot(0, k, -thick), spot(0, k, 0), spot(0, k + 1, 0), spot(0, k + 1, -thick), o.edge ?? paint(k, 0))
    }
  })
}

/** Klapy marynarki, płaszcza i szlafroka: od guzika do karku, a u góry łączą się z kołnierzem */
export function lapels(
  rig: HumanRig,
  gap: (y: number) => number,
  low: number,
  grow: number,
  wide: number,
  color: string,
  notch = true
): void {
  const {high} = rig.wear
  const at = (t: number): number => low + (high - low) * t
  rig.c.pair(() => {
    sew(
      rig,
      [
        [low, gap(low), gap(low) + 0.35],
        [at(0.62), gap(at(0.62)), gap(at(0.62)) + wide],
        ...(notch ? ([[at(0.68), gap(at(0.68)), gap(at(0.68)) + wide * 0.62]] as const) : []),
        [high, gap(high), min(gap(high) + wide * 0.75, ringAt(rig.torso, high).x + grow - 0.5)]
      ],
      grow,
      color,
      {thick: 0.6}
    )
  })
  // Z tyłu kołnierz leży na karku
  shell(rig, high - 1.3, high + 0.6, t => grow + 0.5 + (1 - t) * 0.6, color, {steps: 1})
}

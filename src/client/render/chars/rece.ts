import {B} from './bones.ts'
import type {Figure} from './figure.ts'
import {CHANNELS, type Pose, type Side} from './pose.ts'

// Ręka, która naprawdę trzyma: dłoń leży na uchwycie, a łokieć wypada tam, gdzie musi. Jedna dla drezyn i dla wszystkiego
// z kierownicą. Miary w setnych pola rzeźby względem stóp postaci, oś Z do przodu.

const {sin, cos, asin, acos, atan2, hypot, max, min} = Math
export type V3 = readonly [number, number, number]
/** Macierz obrotu wierszami */
export type M3 = readonly [number, number, number, number, number, number, number, number, number]

export const unit = ([x, y, z]: V3): V3 => {
  const l = hypot(x, y, z) || 1
  return [x / l, y / l, z / l]
}
export const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
export const apply = (m: M3, [x, y, z]: V3): V3 => [
  m[0] * x + m[1] * y + m[2] * z,
  m[3] * x + m[4] * y + m[5] * z,
  m[6] * x + m[7] * y + m[8] * z
]
export const columns = (a: V3, b: V3, c: V3): M3 => [a[0], b[0], c[0], a[1], b[1], c[1], a[2], b[2], c[2]]
export const column = (m: M3, k: 0 | 1 | 2): V3 => [m[k], m[k + 3]!, m[k + 6]!]
export const times = (a: M3, b: M3): M3 => columns(apply(a, column(b, 0)), apply(a, column(b, 1)), apply(a, column(b, 2)))
/** Odwrotność obrotu to zamiana wierszy z kolumnami */
export const back = (m: M3): M3 => [m[0], m[3], m[6], m[1], m[4], m[7], m[2], m[5], m[8]]
/** Obrót kości z trzech kątów, tak jak składa go `matrix` z pose.ts */
export const euler = (x: number, y: number, z: number): M3 => {
  const [a, b, c, d, e, f] = [cos(x), sin(x), cos(y), sin(y), cos(z), sin(z)]
  return [c * e + d * b * f, d * b * e - c * f, d * a, a * f, a * e, -b, c * b * f - d * e, d * f + c * b * e, c * a]
}
export const pitch = (a: number): M3 => [1, 0, 0, 0, cos(a), -sin(a), 0, sin(a), cos(a)]
/** Najkrótszy obrót z kierunku `a` na `b` */
export function swing(a: V3, b: V3): M3 {
  const [p, q] = [unit(a), unit(b)]
  const [x, y, z] = cross(p, q)
  const c = p[0] * q[0] + p[1] * q[1] + p[2] * q[2]
  const k = 1 / max(1e-6, 1 + c)
  return [
    x * x * k + c,
    x * y * k - z,
    x * z * k + y,
    x * y * k + z,
    y * y * k + c,
    y * z * k - x,
    x * z * k - y,
    y * z * k + x,
    z * z * k + c
  ]
}
/** Odwrotnie: kąty z macierzy */
export const angles = (m: M3): V3 => [asin(max(-1, min(1, -m[5]))), atan2(m[2], m[8]), atan2(m[3], m[4])]
export const sum = (a: V3, b: V3, k = 1): V3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k]

export const jointOf = (fig: Figure, bone: number): V3 => {
  const i = bone * 3
  return [fig.pivot[i]! * 100, fig.pivot[i + 1]! * 100, fig.pivot[i + 2]! * 100]
}

// --- Miary postaci ---

export interface Limbs {
  /** Od barku do łokcia, od łokcia do środka drążka i najdalszy sięg */
  upper: V3
  fore: V3
  reach: number
  /** Jak szeroko trzyma: łokcie muszą minąć brzuch */
  wide: number
  hips: V3
  chest: V3
  shoulder: V3
  /** Od biodra do kostki */
  leg: number
}
const known = new WeakMap<Figure, Limbs>()
export function limbsOf(fig: Figure): Limbs {
  let made = known.get(fig)
  if (!made) {
    const [shoulder, elbow] = [jointOf(fig, B.ARM_L), jointOf(fig, B.HAND_L)]
    const upper = sum(elbow, shoulder, -1)
    const fore = sum([fig.grip[0] * 100, fig.grip[1] * 100, fig.grip[2] * 100], elbow, -1)
    const long = hypot(...upper)
    const out = long * sin(min(0.5, fig.rest * 0.45))
    made = {
      upper,
      fore,
      reach: Math.sqrt(long * long - out * out) + hypot(fore[0], fore[1]),
      wide: shoulder[0] + out,
      hips: jointOf(fig, B.ROOT),
      chest: jointOf(fig, B.CHEST),
      shoulder,
      leg: jointOf(fig, B.LEG_L)[1] - jointOf(fig, B.FOOT_L)[1]
    }
    known.set(fig, made)
  }
  return made
}

// --- Tułów i dłoń ---

export interface Trunk {
  hips: V3
  low: M3
  chest: V3
  high: M3
}
/** Gdzie w tej pozie są biodra i klatka piersiowa i jak są obrócone */
export function trunk({v}: Pose, fig: Figure): Trunk {
  const l = limbsOf(fig)
  const turn = (bone: number): M3 => euler(v[bone * CHANNELS]!, v[bone * CHANNELS + 1]!, v[bone * CHANNELS + 2]!)
  const moved = (bone: number): V3 => [v[bone * CHANNELS + 3]!, v[bone * CHANNELS + 4]!, v[bone * CHANNELS + 5]!]
  const hips = sum(l.hips, moved(B.ROOT))
  const low = turn(B.ROOT)
  const chest = sum(hips, apply(low, sum(sum(l.chest, l.hips, -1), moved(B.CHEST))))
  return {hips, low, chest, high: times(low, turn(B.CHEST))}
}
export function shoulderOf(fig: Figure, {chest, high}: Trunk, s: Side): V3 {
  const l = limbsOf(fig)
  return sum(chest, apply(high, sum([s * l.shoulder[0], l.shoulder[1], l.shoulder[2]], l.chest, -1)))
}

/** O ile palce zawijają się wokół drewna */
const CURL = 1.65

/** W którą stronę patrzy przedramię, gdy łokieć odchyli się o `out` na zewnątrz wokół prostej bark–uchwyt */
function facingOf({upper, fore}: Limbs, s: Side, way: V3, out: number): number {
  const far = hypot(...way)
  const n = unit(way)
  const along = max(0, min(1, (far * far + hypot(...upper) ** 2 - hypot(...fore) ** 2) / (2 * far * hypot(...upper)))) * hypot(...upper)
  const high = Math.sqrt(hypot(...upper) ** 2 - along * along)
  const down = unit(sum([0, -1, 0], n, n[1]))
  const side = cross(n, down)
  const elbow = (k: 0 | 2): number => n[k] * along + (down[k] * cos(out) + s * side[k] * sin(out)) * high
  return atan2(way[0] - elbow(0), way[2] - elbow(2))
}

/**
 * Kładzie dłoń z góry na poprzecznym uchwycie w punkcie `grip`. Wołać, gdy tułów stoi już w swojej pozie. `splay` odchyla
 * łokieć na zewnątrz; bez niego dłoń leży na drewnie dokładnie w poprzek. Oddaje, ile ręki zabrakło; ujemne znaczy, że
 * został zapas.
 */
export function grasp(p: Pose, fig: Figure, body: Trunk, s: Side, grip: V3, splay = 0): number {
  const l = limbsOf(fig)
  const shoulder = shoulderOf(fig, body, s)
  const facing = euler(0, splay && facingOf(l, s, sum(grip, shoulder, -1), splay), 0)
  const [gx, gy, gz] = l.fore
  // Nadgarstek jest nad drążkiem, a nie w jego środku, więc przedramię działa jak trochę dłuższa, przekręcona kość
  const fore = hypot(gx, gy)
  const skew = atan2(-gx, -gy)
  const [wx, wy, wz] = apply(back(facing), sum(shoulder, grip, -1))
  const aside = s * gz - wx
  const upper = Math.sqrt(max(0.5, hypot(...l.upper) ** 2 - aside * aside))
  const far = hypot(wy, wz)
  const open = acos(max(-1, min(1, (fore * fore + far * far - upper * upper) / (2 * fore * max(0.01, far)))))
  // Z dwóch rozwiązań bierzemy łokieć pod linią bark–drążek
  const lean = atan2(-wz, wy) + open + skew
  // Osie dłoni: kciuk do środka, grzbiet do góry, palce od siebie
  const wrist: V3 = [0, cos(lean), -sin(lean)]
  const thumb: V3 = [-s, 0, 0]
  const hand = times(facing, columns(cross(wrist, thumb), wrist, thumb))
  const elbow = sum(grip, apply(hand, [s * gx, gy, gz]), -1)
  const bone: V3 = [s * l.upper[0], l.upper[1], l.upper[2]]
  const arm = times(swing(apply(hand, bone), sum(elbow, shoulder, -1)), hand)
  p.turn(s > 0 ? B.ARM_L : B.ARM_R, ...angles(times(back(body.high), arm)))
    .turn(s > 0 ? B.HAND_L : B.HAND_R, ...angles(times(back(arm), hand)))
    .turn(s > 0 ? B.FINGERS_L : B.FINGERS_R, 0, 0, -s * CURL)
  return far - fore - upper
}

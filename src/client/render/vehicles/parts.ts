import {type Shape, shade, type Vec} from '../kit.ts'
import type {End} from './hull.ts'

export const GLASS = '#2a3b4e'
export const GLASS_LIGHT = '#6f93ab'
export const DARK = '#25272d'
export const FRAME = '#383b42'
export const STEEL = '#a9b0b8'
export const GOLD = '#f2b92e'
export const LAMP = '#fff6d0'
export const RED = '#d8322a'
export const WHITE = '#f7f5ee'

/** Środek szyny leży 0.155 od osi toru, więc koło wystaje trochę na zewnątrz */
const WHEEL_Z = 0.185
/** Drut wisi 0.905 nad główką szyny (tracks.ts), a ślizg ma go dotykać od spodu */
export const WIRE = 0.9

const cross = (a: Vec, b: Vec): Vec => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
const unit = (a: Vec): Vec => {
  const l = Math.hypot(a[0], a[1], a[2]) || 1
  return [a[0] / l, a[1] / l, a[2] / l]
}

/** Układ na powierzchni: r w prawo i u w górę dla kogoś, kto patrzy na nią z zewnątrz, n do niego */
export interface Frame {
  o: Vec
  r: Vec
  u: Vec
  n: Vec
}

export function frame(o: Vec, normal: Vec, up: Vec = [0, 1, 0]): Frame {
  const n = unit(normal)
  const r = unit(cross(up, n))
  return {o, r, u: cross(n, r), n}
}

export const place = (f: Frame, a: number, b: number, c = 0): Vec => [
  f.o[0] + f.r[0] * a + f.u[0] * b + f.n[0] * c,
  f.o[1] + f.r[1] * a + f.u[1] * b + f.n[1] * c,
  f.o[2] + f.r[2] * a + f.u[2] * b + f.n[2] * c
]

export function fan(s: Shape, points: readonly Vec[], color: string, glow = 0): void {
  for (let i = 1; i < points.length - 1; i++) s.tri(points[0]!, points[i]!, points[i + 1]!, color, glow)
}

/** Wielokąt wypukły na powierzchni; punkty przeciwnie do ruchu wskazówek zegara */
export function flat(s: Shape, f: Frame, points: readonly (readonly [number, number])[], color: string, lift = 0, glow = 0): void {
  fan(
    s,
    points.map(([a, b]) => place(f, a, b, lift)),
    color,
    glow
  )
}

export const circle = (r: number, sides: number, x = 0, y = 0, turn = 0): [number, number][] =>
  Array.from({length: sides}, (_, i) => {
    const a = turn + (i / sides) * Math.PI * 2
    return [x + Math.cos(a) * r, y + Math.sin(a) * r]
  })

/** Krążek o grubości `depth`, denkiem do patrzącego; cap = null zostawia go bez denka, bo zaraz coś je zakryje */
export function drum(
  s: Shape,
  f: Frame,
  r: number,
  depth: number,
  sides: number,
  color: string,
  cap: string | null = color,
  glow = 0,
  r2 = r
): void {
  const low = circle(r, sides)
  const high = circle(r2, sides)
  for (let i = 0; i < sides; i++) {
    const j = (i + 1) % sides
    s.quad(place(f, ...low[i]!), place(f, ...low[j]!), place(f, ...high[j]!, depth), place(f, ...high[i]!, depth), color)
  }
  if (cap !== null) flat(s, f, high, cap, depth, glow)
}

/** Pręt między dwoma punktami */
export function beam(s: Shape, a: Vec, b: Vec, t: number, color: string, sides = 3): void {
  const d = unit([b[0] - a[0], b[1] - a[1], b[2] - a[2]])
  const f = frame(a, d, Math.abs(d[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0])
  const l = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2])
  const ring = circle(t / 2, sides, 0, 0, Math.PI / 2)
  for (let i = 0; i < sides; i++) {
    const j = (i + 1) % sides
    s.quad(place(f, ...ring[i]!), place(f, ...ring[j]!), place(f, ...ring[j]!, l), place(f, ...ring[i]!, l), color)
  }
}

/** Obwarzanek leżący na wysokości y: koło ratunkowe, flaming, ogniwo */
export function donut(
  s: Shape,
  x: number,
  y: number,
  z: number,
  big: number,
  small: number,
  colors: readonly string[],
  sides = 8,
  wide = 1
): void {
  const at = (i: number, k: number): Vec => {
    const a = (i / sides) * Math.PI * 2
    const b = (k / 4) * Math.PI * 2
    const q = big + Math.cos(b) * small
    return [x + Math.cos(a) * q * wide, y + Math.sin(b) * small, z - Math.sin(a) * q]
  }
  for (let i = 0; i < sides; i++) {
    const c = colors[i % colors.length]!
    // Spodu nikt nie zobaczy
    for (const k of [0, 1]) s.quad(at(i, k), at(i + 1, k), at(i + 1, k + 1), at(i, k + 1), c)
  }
}

/** Kawałek walca bez denek wzdłuż osi X: od kąta `from` do `to`, licząc od prawej burty w górę, w segmentach */
export function tube(s: Shape, x0: number, x1: number, y: number, r: number, n: number, from: number, to: number, color: string): void {
  const at = (i: number, x: number): Vec => {
    const a = (i / n) * Math.PI * 2
    return [x, y + Math.sin(a) * r, Math.cos(a) * r]
  }
  for (let i = from; i < to; i++) s.quad(at(i, x0), at(i, x1), at(i + 1, x1), at(i + 1, x0), color)
}

export interface WheelStyle {
  r: number
  face?: string
  tread?: string
  sides?: number
  z?: number
}

/** Koła jednej osi: tarcze od zewnątrz i dolna część obręczy, bo resztę zasłania pudło */
export function axle(s: Shape, x: number, o: WheelStyle): void {
  const n = o.sides ?? 8
  const r = o.r
  const z = o.z ?? WHEEL_Z
  const face = o.face ?? '#8b919b'
  const tread = o.tread ?? '#3a3d45'
  const at = (i: number, side: End, deep: number): Vec => {
    const a = -Math.PI / 2 + (i / n) * Math.PI * 2
    return [x + Math.cos(a) * r, r + Math.sin(a) * r, side * (z - deep)]
  }
  for (const side of [1, -1] as const) {
    const rim = Array.from({length: n}, (_, i) => at(i, side, 0))
    fan(s, side > 0 ? rim : rim.reverse(), face)
    const reach = n < 7 ? 1 : 2
    for (let i = -reach; i < reach; i++) {
      const [a, b] = side > 0 ? [i, i + 1] : [i + 1, i]
      s.quad(at(a, side, 0.045), at(b, side, 0.045), at(b, side, 0), at(a, side, 0), tread)
    }
  }
}

export function bogie(
  s: Shape,
  x: number,
  o: {r?: number; base?: number; axles?: number; color?: string; face?: string; sides?: number} = {}
): void {
  const r = o.r ?? 0.062
  const n = o.axles ?? 2
  const base = o.base ?? 0.2
  for (let i = 0; i < n; i++) axle(s, x + (i / (n - 1) - 0.5) * base, {r, face: o.face, sides: o.sides ?? 6})
  s.box(x, 0.055, 0, base * 0.8, 0.07, 0.39, o.color ?? FRAME)
}

/** Dwa zderzaki i hak na końcu pojazdu; talerze sięgają dokładnie do `x` */
export function buffers(
  s: Shape,
  x: number,
  end: End,
  o: {y?: number; z?: number; reach?: number; color?: string; sides?: number} = {}
): void {
  const reach = o.reach ?? 0.055
  const y = o.y ?? 0.17
  const z = o.z ?? 0.14
  const sides = o.sides ?? 6
  for (const side of [1, -1]) {
    drum(s, frame([x - end * reach, y, side * z], [end, 0, 0]), 0.018, reach, sides, FRAME, o.color ?? STEEL, 0, 0.037)
  }
}

/** Odbierak prądu: romb w starym taborze, połówka w nowym */
export function pantograph(
  s: Shape,
  x: number,
  y: number,
  kind: 'romb' | 'polowka',
  o: {turn?: End; color?: string; top?: number} = {}
): void {
  const color = o.color ?? '#b3372d'
  const top = o.top ?? WIRE
  const h = top - y
  const t = 0.018
  const turn = o.turn ?? 1
  s.box(x, y - 0.012, 0, 0.18, 0.036, 0.25, '#d9dde2', {top: FRAME})
  if (kind === 'romb') {
    const wide = Math.min(0.17, 0.07 + h * 0.36)
    const mid = y + 0.02 + (h - 0.03) * 0.48
    for (const e of [1, -1]) {
      for (const z of [0.09, -0.09]) {
        beam(s, [x + e * 0.03, y + 0.02, z], [x + e * wide, mid, z * 0.8], t, color)
        beam(s, [x + e * wide, mid, z * 0.8], [x + e * 0.02, top - 0.02, z * 0.55], t, color)
      }
      beam(s, [x + e * wide, mid, -0.075], [x + e * wide, mid, 0.075], t, color)
    }
  } else {
    const knee: Vec = [x - turn * 0.17, y + 0.03 + h * 0.42, 0]
    beam(s, [x + turn * 0.06, y + 0.02, 0], knee, 0.032, color)
    for (const z of [0.05, -0.05]) beam(s, [knee[0], knee[1], z * 0.3], [x + turn * 0.02, top - 0.02, z], t, color)
  }
  const pan = kind === 'romb' ? x : x + turn * 0.02
  s.box(pan, top - 0.022, 0, 0.05, 0.022, 0.22, '#2f3138')
  for (const side of [1, -1]) {
    // Rogi ślizgu opadają, żeby drut nie wskoczył pod spód
    beam(s, [pan, top - 0.011, side * 0.11], [pan, top - 0.05, side * 0.165], 0.026, '#2f3138')
  }
}

/** Klimatyzator: skrzynka z wentylatorami */
export function cooler(s: Shape, x: number, y: number, color: string, o: {w?: number; d?: number; h?: number; fans?: number} = {}): void {
  const w = o.w ?? 0.3
  const d = o.d ?? 0.27
  const h = o.h ?? 0.05
  const fans = o.fans ?? 2
  s.box(x, y - 0.015, 0, w, h + 0.015, d, shade(color, 0.92), {top: color, taper: 0.93})
  for (let i = 0; i < fans; i++) {
    const cx = x + ((i + 0.5) / fans - 0.5) * w * 0.9
    const r = Math.min(d * 0.36, (w / fans) * 0.4)
    fan(
      s,
      circle(r, 7).map(([a, b]): Vec => [cx + a, y + h + 0.004, -b]),
      '#3b3f47'
    )
    s.quad(
      [cx - r * 0.8, y + h + 0.007, 0.01],
      [cx + r * 0.8, y + h + 0.007, 0.01],
      [cx + r * 0.8, y + h + 0.007, -0.01],
      [cx - r * 0.8, y + h + 0.007, -0.01],
      '#8a909a'
    )
  }
}

export function vent(s: Shape, x: number, y: number, z = 0, color = '#c4c8cc'): void {
  s.box(x, y - 0.012, z, 0.062, 0.036, 0.07, color, {top: shade(color, 1.12), taper: 0.62})
}

/** Komin albo rura wydechowa */
export function exhaust(s: Shape, x: number, y: number, z: number, h: number, r = 0.022, color = '#33353b'): void {
  s.cylinder(x, y - 0.02, z, r, h + 0.02, color, {sides: 6, top: '#121317'})
}

export function bell(s: Shape, x: number, y: number, z: number, k = 1): void {
  s.lathe(
    x,
    y,
    z,
    [
      [0.042 * k, 0],
      [0.03 * k, 0.03 * k],
      [0.016 * k, 0.05 * k],
      [0, 0.055 * k]
    ],
    [GOLD, GOLD, '#ffd970'],
    6
  )
}

/** Okrągła latarnia z przodu; `up` pochyla ją do nieba, żeby było ją widać z góry */
export function lantern(s: Shape, at: Vec, end: End, r = 0.045, rim = '#3a3c42', up = 0.35): void {
  const f = frame(at, [end, up, 0])
  drum(s, f, r, r * 0.8, 7, rim, null, 0, r * 0.84)
  flat(s, f, circle(r * 0.84, 7), LAMP, r * 0.8, 1)
}

/** Biało-czerwona na drzewcu; dwustronna, bo materiał świata rysuje tylko przód */
export function flag(s: Shape, x: number, y: number, z: number, o: {h?: number; way?: End; top?: string; low?: string} = {}): void {
  const h = o.h ?? 0.2
  const way = o.way ?? -1
  const top = y + h
  beam(s, [x, y - 0.01, z], [x, top + 0.012, z], 0.014, '#c9a23a')
  const wave = [0, 0.02, -0.006]
  const at = (i: number, dy: number): Vec => [x + (way * i * 0.17) / 2, top - dy - i * 0.004, z + wave[i]!]
  for (let i = 0; i < 2; i++) {
    for (const [a, b, c] of [
      [0, 0.055, o.top ?? WHITE],
      [0.055, 0.11, o.low ?? RED]
    ] as const) {
      const p = [at(i, b), at(i + 1, b), at(i + 1, a), at(i, a)] as const
      s.quad(p[0], p[1], p[2], p[3], c).quad(p[3], p[2], p[1], p[0], c)
    }
  }
}

/** Poręcz: słupki i jedna rura na górze, wzdłuż łamanej */
export function railing(s: Shape, points: readonly Vec[], h: number, color: string, t = 0.014): void {
  for (const [i, p] of points.entries()) {
    beam(s, p, [p[0], p[1] + h, p[2]], t, color)
    const next = points[i + 1]
    if (next) beam(s, [p[0], p[1] + h, p[2]], [next[0], next[1] + h, next[2]], t, color)
  }
}

export const luminance = (color: string): number => {
  const n = Number.parseInt(color.slice(1), 16)
  return (0.3 * (n >> 16) + 0.59 * ((n >> 8) & 255) + 0.11 * (n & 255)) / 255
}

/** Kolor, który odcina się od tła */
export const against = (background: string, dark: string, light: string): string => (luminance(background) > 0.42 ? dark : light)

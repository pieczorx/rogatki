import {Shape, shade, type Vec} from '../kit.ts'
import {C, stick, turned, warp} from './tools.ts'

/** Parasol z klinami w dwóch kolorach */
export function parasol(s: Shape, x: number, y: number, z: number, r: number, a: string, b: string = C.white, h = 0.3): Shape {
  stick(s, [x, y, z], [x, y + h, z], 0.012, C.white)
  const at = (i: number): Vec => [x + Math.cos((i / 6) * Math.PI * 2) * r, y + h - r * 0.32, z - Math.sin((i / 6) * Math.PI * 2) * r]
  for (let i = 0; i < 6; i++) s.tri(at(i), at(i + 1), [x, y + h + 0.02, z], i % 2 ? b : a)
  for (let i = 1; i < 5; i++) s.tri(at(0), at(i + 1), at(i), shade(a, 0.7))
  return s
}

/** Biało-czerwona flaga na maszcie, widoczna z obu stron */
export function flag(s: Shape, x: number, y: number, z: number, w: number, h: number): Shape {
  for (const [k, c] of [C.red, C.white].entries()) {
    const low = y + (k * h) / 2
    const a: Vec = [x, low, z]
    const b: Vec = [x + w, low, z]
    const d: Vec = [x + w, low + h / 2, z]
    const e: Vec = [x, low + h / 2, z]
    s.quad(a, b, d, e, c).quad(b, a, e, d, c)
  }
  return s
}

/** Zegar z tarczą po obu stronach: czerwona wskazówka pokazuje godzinę prawdziwą, czarna rozkładową */
export function clock(s: Shape, x: number, y: number, z: number, r: number, sides = 9): Shape {
  s.barrel(x, y, z, r, 0.06, C.navy, {along: 'z', sides, cap: '#fffaf0'})
  for (const k of [1, -1]) {
    const p = z + k * 0.036
    for (const [a, l, c] of [
      [0, 0.7, C.black],
      [2.1, 0.82, C.red]
    ] as const) {
      const [dx, dy] = [Math.sin(a) * k, Math.cos(a)]
      const [nx, ny] = [dy * r * 0.09 * k, -dx * r * 0.09 * k]
      const tip: Vec = [x + dx * l * r, y + dy * l * r, p]
      s.tri([x - nx, y - ny, p], [x + nx, y + ny, p], tip, c)
    }
  }
  return s
}

/** Pionek jak z makiety: tułów i głowa */
export function peg(s: Shape, x: number, y: number, z: number, h: number, body: string, head = '#f0c39a'): Shape {
  const r = h * 0.24
  s.lathe(
    x,
    y,
    z,
    [
      [r, 0],
      [r * 0.55, h * 0.66]
    ],
    body,
    4,
    0.6
  )
  return s.lathe(
    x,
    y + h * 0.6,
    z,
    [
      [0, 0],
      [h * 0.17, h * 0.2],
      [0, h * 0.4]
    ],
    head,
    4,
    0.6
  )
}

/** Kula z kilku ścianek */
export const ball = (s: Shape, x: number, y: number, z: number, r: number, color: string | readonly string[], sides = 6): Shape =>
  s.lathe(
    x,
    y,
    z,
    [
      [0, 0],
      [r * 0.8, r * 0.45],
      [r * 0.8, r * 1.45],
      [0, r * 1.9]
    ],
    color,
    sides
  )

export function lamp(s: Shape, x: number, z: number, h = 0.5): Shape {
  stick(s, [x, 0, z], [x, h, z], 0.016, C.steelDark)
  return s.box(x, h, z, 0.075, 0.07, 0.075, C.lamp, {glow: 1, taper: 0.7, bottom: true})
}

export function bench(s: Shape, x: number, z: number, turn = 0): Shape {
  const one = new Shape()
  one.box(0, 0.07, 0, 0.26, 0.025, 0.08, C.wood)
  one.box(0, 0.11, -0.045, 0.26, 0.06, 0.018, C.wood)
  for (const k of [-0.09, 0.09])
    one.quad([k - 0.015, 0, 0.03], [k + 0.015, 0, 0.03], [k + 0.015, 0.07, 0.03], [k - 0.015, 0.07, 0.03], C.steelDark)
  return s.add(one, x, 0, z, turn)
}

/** Komin w biało-czerwone pasy, widoczny z trzech powiatów */
export function stack(s: Shape, x: number, z: number, r: number, h: number, base: string = C.brick, sides = 6): Shape {
  const k = (t: number): number => r * (1 - 0.35 * t)
  s.lathe(
    x,
    0,
    z,
    [
      [k(0), 0],
      [k(0.58), h * 0.58],
      [k(0.72), h * 0.72],
      [k(0.86), h * 0.86],
      [k(1), h]
    ],
    [base, C.white, C.red, C.white],
    sides
  )
  return s.cylinder(x, h - 0.02, z, k(1) * 1.12, 0.05, C.red, {sides, top: C.black})
}

/** Ryba wzdłuż X, głową w lewo */
export function fish(r: number, body: readonly [string, string, string]): Shape {
  const raw = new Shape().lathe(
    0,
    0,
    0,
    [
      [0, -1.05 * r],
      [0.36 * r, -0.7 * r],
      [0.5 * r, -0.1 * r],
      [0.32 * r, 0.65 * r],
      [0.1 * r, 1.05 * r]
    ],
    [body[0], body[1], body[1], body[2]],
    6,
    Math.PI / 6
  )
  const s = new Shape()
  // Bryła obrotowa stoi, a ryba ma leżeć i być płaska z boków
  s.add(warp(turned(raw, 0, 0, -Math.PI / 2), ([x, y, z]) => [x, y, z * 0.62]))
  const flap = (a: Vec, b: Vec, c: Vec, color: string): void => {
    s.tri(a, b, c, color).tri(a, c, b, color)
  }
  flap([1 * r, 0, 0], [1.5 * r, 0.42 * r, 0], [1.3 * r, 0, 0], body[2])
  flap([1 * r, 0, 0], [1.5 * r, -0.42 * r, 0], [1.3 * r, 0, 0], body[2])
  flap([-0.25 * r, 0.42 * r, 0], [0.55 * r, 0.3 * r, 0], [0.3 * r, 0.78 * r, 0], body[2])
  for (const k of [-1, 1]) {
    const z = k * 0.21 * r
    ball(s, -0.66 * r, -0.02 * r, z, 0.14 * r, C.white, 4)
    ball(s, -0.7 * r, 0.05 * r, z + k * 0.07 * r, 0.08 * r, C.black, 4)
  }
  return s
}

/** Gładka rura przez kolejne punkty: sąsiednie odcinki mają wspólny pierścień, więc na zakrętach nie ma szpar */
export function tube(s: Shape, points: readonly Vec[], r: number, color: string | readonly string[], sides = 5): Shape {
  const rings = points.map((p, i) => {
    const a = points[Math.max(0, i - 1)]!
    const b = points[Math.min(points.length - 1, i + 1)]!
    const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]] as const
    const l = Math.hypot(...d)
    const level = Math.hypot(d[0], d[2]) || 1
    // u leży w poziomie, v dopełnia je do płaszczyzny prostopadłej do rury
    const u: Vec = [-d[2] / level, 0, d[0] / level]
    const v: Vec = [(-d[1] * u[2]) / l, (d[0] * u[2] - d[2] * u[0]) / l, (d[1] * u[0]) / l]
    return Array.from({length: sides}, (_, k): Vec => {
      const t = (k / sides) * Math.PI * 2 + Math.PI / 4
      const [c, n] = [Math.cos(t) * r, Math.sin(t) * r]
      return [p[0] + u[0] * c + v[0] * n, p[1] + v[1] * n, p[2] + u[2] * c + v[2] * n]
    })
  })
  for (let i = 1; i < rings.length; i++) {
    const [a, b] = [rings[i - 1]!, rings[i]!]
    const paint = typeof color === 'string' ? color : color[i % color.length]!
    for (let k = 0; k < sides; k++) {
      const j = (k + 1) % sides
      s.quad(a[j]!, a[k]!, b[k]!, b[j]!, paint)
    }
  }
  return s
}

/** Dach z jednym spadkiem, używany przez wiaty i szopy */
export function shed(s: Shape, x: number, y: number, z: number, w: number, d: number, front: number, back: number, color: string): Shape {
  const l = x - w / 2
  const r = x + w / 2
  const f = z + d / 2
  const n = z - d / 2
  const a = y + front
  const b = y + back
  s.quad([l, a, f], [r, a, f], [r, b, n], [l, b, n], color)
  s.quad([l, b - 0.02, n], [r, b - 0.02, n], [r, a - 0.02, f], [l, a - 0.02, f], shade(color, 0.6))
  return s.quad([l, a - 0.03, f], [r, a - 0.03, f], [r, a, f], [l, a, f], shade(color, 0.8))
}

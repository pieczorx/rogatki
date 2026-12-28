import {hash} from '../../../../../shared/random.ts'
import {Shape, shade, type Vec} from '../../../kit.ts'
import {globe, on, patch, plate, shine, slab, type Wall, wall} from '../../miasto/klocki.ts'

// Wspólne części słynnych budowli: łuki, kolumny, kopuły, blanki, skały i światło reflektorów

/** Mury w świetle reflektorów: po zmroku świecą własnym kolorem, a w dzień prawie tego nie widać */
export const flood = (s: Shape, power: number, draw: (s: Shape) => void): Shape => s.as({neon: power * 0.65}, draw)

/** Punkt na okręgu; kąt 0 to przód (+Z), dalej w prawo */
export const polar = (r: number, a: number, rz = r): [number, number] => [Math.sin(a) * r, Math.cos(a) * rz]

export function around(n: number, each: (a: number, i: number) => void, shift = 0): void {
  for (let i = 0; i < n; i++) each(((i + shift) / n) * Math.PI * 2, i)
}

/** Ściana styczna do okręgu, zwrócona na zewnątrz */
export const ringSide = (x: number, z: number, r: number, a: number, y = 0): Wall => wall(x + Math.sin(a) * r, z + Math.cos(a) * r, a, y)

// --- Łuki ---

export type Bow = 'okragly' | 'ostry' | 'prosty'

/** Łuk nad otworem: punkty (a, y) od lewej nasady do prawej; `h` to cała wysokość otworu */
export function bow(a: number, y: number, wide: number, h: number, kind: Bow = 'okragly', n = 6): [number, number][] {
  const r = wide / 2
  if (kind === 'prosty')
    return [
      [a - r, y + h],
      [a + r, y + h]
    ]
  const rise = Math.min(h, kind === 'ostry' ? wide * 0.8 : r)
  const from = y + h - rise
  const out: [number, number][] = []
  for (let i = 0; i <= n; i++) {
    const t = i / n
    if (kind === 'okragly') out.push([a - r * Math.cos(t * Math.PI), from + rise * Math.sin(t * Math.PI)])
    else {
      const k = t < 0.5 ? t * 2 : (1 - t) * 2
      const x = r - wide * Math.cos((k * Math.PI) / 3)
      out.push([t < 0.5 ? a + x : a - x, from + (rise * Math.sin((k * Math.PI) / 3)) / Math.sin(Math.PI / 3)])
    }
  }
  return out
}

interface Arch {
  kind?: Bow
  out?: number
  glow?: number
  n?: number
  /** Obramowanie wokół, o tyle szersze */
  frame?: string
  edge?: number
  /** Laski w środku */
  bars?: number
  gloss?: number
}

/** Płaskie okno albo ślepa arkada z łukiem u góry; `y` to dół */
export function arch(s: Shape, w: Wall, a: number, y: number, wide: number, h: number, color: string, o: Arch = {}): Shape {
  const out = o.out ?? 0.012
  const kind = o.kind ?? 'okragly'
  const fill = (q: Shape, grow: number, c: string, at: number, glow: number): void => {
    const p = bow(a, y, wide + grow * 2, h + grow, kind, o.n ?? 6)
    const left = on(w, a - wide / 2 - grow, y, at)
    q.tri(left, on(w, a + wide / 2 + grow, y, at), on(w, ...p.at(-1)!, at), c, glow)
    for (let i = p.length - 1; i > 0; i--) q.tri(left, on(w, ...p[i]!, at), on(w, ...p[i - 1]!, at), c, glow)
  }
  if (o.frame) fill(s, o.edge ?? 0.025, o.frame, out - 0.005, 0)
  s.as({neon: 0, season: 'czysty', gloss: o.gloss ?? 0.5}, q => fill(q, 0, color, out, o.glow ?? 0))
  const bars = o.bars ?? 0
  for (let i = 1; i <= bars; i++)
    plate(s, w, a - wide / 2 + (wide * i) / (bars + 1), y, wide * 0.07, h * (kind === 'prosty' ? 1 : 0.86), o.frame ?? color, out + 0.004)
  return s
}

export interface Hole {
  a: number
  wide: number
  h: number
  kind?: Bow
}

/**
 * Mur z otworami na wylot, od `from` do `to` wzdłuż ściany i od `y0` do `y1` w górę. Lico leży na ścianie, a grubość idzie w głąb.
 * Otwory zaczynają się na `y0`, od lewej do prawej.
 */
export function pierced(
  s: Shape,
  w: Wall,
  from: number,
  to: number,
  y0: number,
  y1: number,
  deep: number,
  holes: readonly Hole[],
  color: string,
  o: {inner?: string; n?: number; ends?: boolean; top?: boolean; back?: boolean} = {}
): Shape {
  const inner = o.inner ?? shade(color, 0.86)
  const face = (a: number, b: number, low0: number, low1: number): void => {
    s.quad(on(w, a, low0, 0), on(w, b, low1, 0), on(w, b, y1, 0), on(w, a, y1, 0), color)
    if (o.back !== false) s.quad(on(w, b, low1, -deep), on(w, a, low0, -deep), on(w, a, y1, -deep), on(w, b, y1, -deep), color)
  }
  let at = from
  for (const h of holes) {
    const l = h.a - h.wide / 2
    const r = h.a + h.wide / 2
    if (l > at) face(at, l, y0, y0)
    const p = bow(h.a, y0, h.wide, h.h, h.kind, o.n ?? 8)
    for (let i = 1; i < p.length; i++) face(p[i - 1]![0], p[i]![0], p[i - 1]![1], p[i]![1])
    const path: [number, number][] = [[l, y0], ...p, [r, y0]]
    for (let i = 1; i < path.length; i++) {
      const [q, e] = [path[i - 1]!, path[i]!]
      if (Math.hypot(q[0] - e[0], q[1] - e[1]) > 0.001)
        s.quad(on(w, ...q, 0), on(w, ...q, -deep), on(w, ...e, -deep), on(w, ...e, 0), inner)
    }
    at = r
  }
  if (at < to) face(at, to, y0, y0)
  if (o.top !== false) s.quad(on(w, from, y1, 0), on(w, to, y1, 0), on(w, to, y1, -deep), on(w, from, y1, -deep), shade(color, 1.05))
  if (o.ends !== false) {
    s.quad(on(w, to, y0, 0), on(w, to, y0, -deep), on(w, to, y1, -deep), on(w, to, y1, 0), color)
    s.quad(on(w, from, y0, -deep), on(w, from, y0, 0), on(w, from, y1, 0), on(w, from, y1, -deep), color)
  }
  return s
}

// --- Kolumny, kopuły, wieżyczki ---

/** Kolumna z bazą i głowicą */
export function column(
  s: Shape,
  x: number,
  y: number,
  z: number,
  r: number,
  h: number,
  color: string,
  o: {sides?: number; cap?: number; turn?: number} = {}
): Shape {
  const c = o.cap ?? r * 0.5
  s.lathe(
    x,
    y,
    z,
    [
      [r, 0],
      [r * 0.86, h - c]
    ],
    color,
    o.sides ?? 7,
    o.turn ?? 0
  )
  return c ? s.box(x, y + h - c, z, r * 2.3, c, r * 2.3, shade(color, 1.04), {bottom: true}) : s
}

/** Kopuła z żebrami i latarnią na czubku; zwraca wysokość samego szczytu */
export function dome(
  s: Shape,
  x: number,
  y: number,
  z: number,
  r: number,
  h: number,
  color: string,
  o: {sides?: number; rib?: string; lantern?: number; stone?: string; ball?: string | null; steps?: number; tip?: number} = {}
): number {
  const sides = o.sides ?? 12
  const steps = o.steps ?? 5
  const end = (Math.PI / 2) * (1 - (o.tip ?? 0.16) * 0.6)
  const rings: [number, number][] = []
  for (let i = 0; i <= steps; i++) {
    const t = (i / steps) * end
    rings.push([r * Math.cos(t), (h * Math.sin(t)) / Math.sin(end)])
  }
  s.lathe(
    x,
    y,
    z,
    rings,
    rings.map((_, i) => shade(color, 0.94 + i * 0.035)),
    sides
  )
  const last = rings.at(-1)![0]
  s.cylinder(x, y + h - 0.01, z, last, 0.011, color, {sides})
  if (o.rib) {
    around(sides, a => {
      const [cx, cz] = [Math.cos(a), -Math.sin(a)]
      const t = r * 0.035
      const at = (k: number, m: number): Vec => {
        const [pr, py] = rings[k]!
        return [x + cx * pr * 1.02 - cz * t * m, y + py + 0.008, z + cz * pr * 1.02 + cx * t * m]
      }
      for (let i = 1; i < rings.length; i++) s.quad(at(i - 1, 1), at(i - 1, -1), at(i, -1), at(i, 1), o.rib!)
    })
  }
  let top = y + h
  if (o.lantern) {
    const [l, lr] = [o.lantern, Math.max(last, r * 0.14)]
    const stone = o.stone ?? '#efe6d2'
    s.cylinder(x, top - 0.02, z, lr * 1.15, l * 0.14, stone, {sides: 8})
    s.cylinder(x, top + l * 0.1, z, lr * 0.7, l * 0.42, '#6b5a48', {sides: 8, glow: 0.8})
    around(6, a => {
      const [px, pz] = polar(lr * 0.86, a)
      s.box(x + px, top + l * 0.1, z + pz, lr * 0.26, l * 0.42, lr * 0.26, stone)
    })
    s.lathe(
      x,
      top + l * 0.5,
      z,
      [
        [lr * 1.18, 0],
        [lr * 1.05, l * 0.06],
        [lr * 0.4, l * 0.26],
        [0, l * 0.5]
      ],
      [stone, color, shade(color, 1.08)],
      8
    )
    top += l
  }
  if (o.ball !== null && (o.lantern || o.ball)) {
    s.as({gloss: 0.7}, q => q.ico(x, top, z, r * 0.055 + 0.012, o.ball ?? '#e0a92e'))
    top += r * 0.055
  }
  return top
}

/** Bryła obrotowa malowana kafel po kaflu i skręcona jak lód z automatu */
export function swirl(
  s: Shape,
  x: number,
  y: number,
  z: number,
  rings: readonly (readonly [number, number])[],
  color: (side: number, ring: number) => string | readonly [string, number],
  sides: number,
  twist = 0,
  bump = 0
): Shape {
  const at = (i: number, k: number): Vec => {
    const a = ((i + k * twist) / sides) * Math.PI * 2
    const r = rings[k]![0] * (1 + (i % 2 ? bump : 0))
    return [x + Math.cos(a) * r, y + rings[k]![1], z - Math.sin(a) * r]
  }
  for (let k = 0; k < rings.length - 1; k++) {
    for (let i = 0; i < sides; i++) {
      const paint = color(i, k)
      const [c, glow] = typeof paint === 'string' ? [paint, 0] : paint
      if (rings[k]![0] > 0) s.tri(at(i, k), at(i + 1, k), at(i + 1, k + 1), c, glow)
      if (rings[k + 1]![0] > 0) s.tri(at(i, k), at(i + 1, k + 1), at(i, k + 1), c, glow)
    }
  }
  return s
}

/** Krzyż, frontem do +Z */
export const crux = (s: Shape, x: number, y: number, z: number, h: number, color = '#e0b04a', t = h * 0.1): Shape =>
  s.box(x, y, z, t, h, t, color).box(x, y + h * 0.6, z, h * 0.56, t, t, color, {bottom: true})

/** Sterczyna: słupek z ostrosłupem */
export const pinnacle = (s: Shape, x: number, y: number, z: number, w: number, h: number, color: string, tip = shade(color, 0.92)): Shape =>
  s.box(x, y, z, w, h * 0.45, w, color).lathe(
    x,
    y + h * 0.45,
    z,
    [
      [w * 0.86, 0],
      [0, h * 0.55]
    ],
    tip,
    4,
    Math.PI / 4
  )

/** Lizena: pas na murze bez spodu i wierzchu, bo jedno i drugie ginie w gzymsach */
export function rib(s: Shape, w: Wall, a: number, y: number, wide: number, h: number, out: number, color: string): Shape {
  const [l, r, dark] = [a - wide / 2, a + wide / 2, shade(color, 0.95)]
  s.quad(on(w, l, y, out), on(w, r, y, out), on(w, r, y + h, out), on(w, l, y + h, out), color)
  s.quad(on(w, r, y, out), on(w, r, y, 0), on(w, r, y + h, 0), on(w, r, y + h, out), dark)
  return s.quad(on(w, l, y, 0), on(w, l, y, out), on(w, l, y + h, out), on(w, l, y + h, 0), dark)
}

/** Posąg: tyle ciała, ile widać z ulicy */
export function statue(s: Shape, x: number, y: number, z: number, h: number, color: string, o: {turn?: number; arms?: number} = {}): Shape {
  const one = new Shape()
  one.lathe(
    0,
    0,
    0,
    [
      [h * 0.17, 0],
      [h * 0.13, h * 0.42],
      [h * 0.17, h * 0.68],
      [h * 0.06, h * 0.82]
    ],
    [shade(color, 0.94), color, shade(color, 1.04)],
    6
  )
  one.ico(0, h * 0.89, 0, h * 0.095, shade(color, 1.03))
  if (o.arms !== undefined) {
    for (const m of [-1, 1])
      one.tube(
        [
          [m * h * 0.13, h * 0.7, 0],
          [m * h * 0.32, h * (0.7 + o.arms * 0.12), h * 0.06],
          [m * h * 0.44, h * (0.7 + o.arms * 0.3), h * 0.1]
        ],
        h * 0.045,
        color,
        {sides: 4}
      )
  }
  return s.add(one, x, y, z, o.turn ?? 0)
}

/** Koń na cokole albo w zaprzęgu, pyskiem do +Z */
export function horse(s: Shape, x: number, y: number, z: number, h: number, color: string, turn = 0): Shape {
  const q = new Shape()
  q.box(0, h * 0.42, 0, h * 0.24, h * 0.27, h * 0.66, color, {bottom: true, taperZ: 0.92, taper: 0.8})
  q.box(0, h * 0.6, h * 0.3, h * 0.13, h * 0.32, h * 0.2, color, {taper: 0.8})
  q.box(0, h * 0.84, h * 0.4, h * 0.12, h * 0.14, h * 0.3, color, {bottom: true, taper: 0.8})
  for (const [a, b] of [
    [-1, 0.24],
    [1, 0.3],
    [-1, -0.26],
    [1, -0.22]
  ] as const)
    q.box(a * h * 0.08, 0, b * h, h * 0.07, h * 0.44, h * 0.08, shade(color, 0.92))
  q.box(0, h * 0.35, -h * 0.36, h * 0.05, h * 0.3, h * 0.07, shade(color, 0.85))
  return s.add(q, x, y, z, turn)
}

/** Okrągła albo kanciasta baszta ze stożkiem lub blankami */
export function turret(
  s: Shape,
  x: number,
  y: number,
  z: number,
  r: number,
  h: number,
  color: string,
  o: {sides?: number; roof?: string; cone?: number; merlons?: boolean; flare?: number; ball?: string | null; turn?: number} = {}
): Shape {
  const sides = o.sides ?? 8
  const turn = o.turn ?? Math.PI / sides
  const f = o.flare ?? 1.14
  s.lathe(
    x,
    y,
    z,
    [
      [r * 1.03, 0],
      [r, h * 0.12],
      [r, h * 0.84],
      [r * f, h * 0.9],
      [r * f, h]
    ],
    [shade(color, 0.92), color, shade(color, 0.85), shade(color, 1.04)],
    sides,
    turn
  )
  if (o.merlons) {
    s.cylinder(x, y + h - 0.012, z, r * f, 0.012, shade(color, 0.8), {sides, turn})
    around(
      sides,
      a => {
        const [px, pz] = [Math.cos(a + turn) * r * f * 0.86, -Math.sin(a + turn) * r * f * 0.86]
        s.box(x + px, y + h, z + pz, r * 0.36, r * 0.42, r * 0.36, shade(color, 1.05))
      },
      0.5
    )
  }
  if (o.roof) {
    const c = o.cone ?? r * 2.4
    s.lathe(
      x,
      y + h,
      z,
      [
        [r * f, -0.001],
        [r * f * 1.16, -0.02],
        [r * f * 0.52, c * 0.5],
        [0, c]
      ],
      [shade(o.roof, 0.6), shade(o.roof, 0.96), shade(o.roof, 1.08)],
      sides,
      turn
    )
    if (o.ball !== null) s.box(x, y + h + c - 0.03, z, 0.025, 0.09, 0.025, o.ball ?? '#e0a92e')
  }
  return s
}

/** Zęby blanków wzdłuż odcinka, na górze muru */
export function merlons(
  s: Shape,
  x0: number,
  z0: number,
  x1: number,
  z1: number,
  y: number,
  color: string,
  o: {size?: number; h?: number; t?: number} = {}
): Shape {
  const l = Math.hypot(x1 - x0, z1 - z0)
  const size = o.size ?? 0.12
  const n = Math.max(2, Math.round(l / (size * 1.9)))
  const [ux, uz] = [Math.abs(x1 - x0) / l, Math.abs(z1 - z0) / l]
  const t = o.t ?? 0.06
  const h = o.h ?? size
  for (let i = 0; i < n; i++) {
    const k = (i + 0.5) / n
    s.box(x0 + (x1 - x0) * k, y, z0 + (z1 - z0) * k, size * ux + t * uz, h, size * uz + t * ux, color, {top: shade(color, 1.08)})
  }
  return s
}

/** Mur obronny wzdłuż osi, z blankami */
export function rampart(
  s: Shape,
  x0: number,
  z0: number,
  x1: number,
  z1: number,
  h: number,
  color: string,
  o: {t?: number; y?: number; teeth?: number} = {}
): Shape {
  const t = o.t ?? 0.16
  const y = o.y ?? 0
  const [w, d] = [Math.abs(x1 - x0) || t, Math.abs(z1 - z0) || t]
  s.box((x0 + x1) / 2, y, (z0 + z1) / 2, w, h, d, color, {top: shade(color, 1.08)})
  return merlons(s, x0, z0, x1, z1, y + h, color, {size: o.teeth ?? 0.12, t: t * 0.55})
}

// --- Teren ---

/** Rzeźba terenu w kwadracie o boku 2 × `half`: wysokość i kolor podaje przepis */
export function relief(
  s: Shape,
  half: number,
  n: number,
  height: (x: number, z: number) => number,
  color: (x: number, y: number, z: number, up: number) => string,
  skip?: (x: number, z: number) => boolean
): Shape {
  const step = (half * 2) / n
  const at = (i: number, j: number): Vec => {
    const [x, z] = [-half + i * step, -half + j * step]
    return [x, height(x, z), z]
  }
  const face = (a: Vec, b: Vec, c: Vec): void => {
    if (a[1] < 0.004 && b[1] < 0.004 && c[1] < 0.004) return
    const [ux, uy, uz, vx, vy, vz] = [b[0] - a[0], b[1] - a[1], b[2] - a[2], c[0] - a[0], c[1] - a[1], c[2] - a[2]]
    const ny = uz * vx - ux * vz
    const up = ny / (Math.hypot(uy * vz - uz * vy, ny, ux * vy - uy * vx) || 1)
    s.tri(a, b, c, color((a[0] + b[0] + c[0]) / 3, (a[1] + b[1] + c[1]) / 3, (a[2] + b[2] + c[2]) / 3, up))
  }
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      if (skip?.(-half + (i + 0.5) * step, -half + (j + 0.5) * step)) continue
      const [a, b, c, d] = [at(i, j + 1), at(i + 1, j + 1), at(i + 1, j), at(i, j)]
      if ((i + j) % 2) {
        face(a, b, c)
        face(a, c, d)
      } else {
        face(a, b, d)
        face(b, c, d)
      }
    }
  }
  return s
}

/** Powtarzalny szum 0-1 dla skał */
export const rough = (x: number, z: number, seed = 1): number => (hash(Math.round(x * 53), Math.round(z * 53), seed) & 1023) / 1023

// --- Plac ---

/** Trawę zimą zasypuje, a bruk ktoś odśnieża, więc jedno i drugie nie może bieleć tak samo */
const grassy = (c: string): boolean => {
  const at = (i: number): number => Number.parseInt(c.slice(i, i + 2), 16)
  return at(3) > at(1) && at(3) - at(5) > 50
}

/**
 * Bruk na polach planu. `paint` dostaje środek płyty i to, czy pole jest zajęte; null zostawia trawę.
 * Płyty są duże, bo pod wielką budowlą jest ich kilkaset.
 */
export function plaza(
  s: Shape,
  plan: readonly string[] | number,
  paint: (x: number, z: number, solid: boolean) => string | null,
  div = 2,
  lift = 0
): Shape {
  const n = typeof plan === 'number' ? plan : plan.length
  for (let i = 0; i < n * div; i++) {
    for (let j = 0; j < n * div; j++) {
      const mark = typeof plan === 'number' ? '#' : plan[Math.floor(j / div)]![Math.floor(i / div)]!
      if (mark === ' ') continue
      const [x, z] = [(i + 0.5) / div - n / 2, (j + 0.5) / div - n / 2]
      const c = paint(x, z, mark !== '.')
      if (c) patch(s, x, z, 1 / div, 1 / div, shade(c, 0.95 + (hash(i, j, n) % 5) * 0.02), lift, grassy(c) ? 'trawa' : undefined)
    }
  }
  return s
}

/** Latarnia ze światłem na bruku */
export function lamp(s: Shape, x: number, z: number, h = 0.62, r = 0.9): Shape {
  return shine(globe(s, x, z, h), x, z, r, '#ffc98a', 0.55)
}

/** Reflektor w bruku, skierowany na mury */
export function spot(s: Shape, x: number, z: number, r = 1.3, color = '#ffcf8f', power = 0.9): Shape {
  s.box(x, 0, z, 0.09, 0.05, 0.09, '#3b3f49')
  s.as({neon: 0.9, season: 'czysty'}, q => q.box(x, 0.05, z, 0.06, 0.012, 0.06, '#ffe6b0'))
  return shine(s, x, z, r, color, power)
}

/** Schody wzdłuż ściany: coraz szersze ku dołowi */
export function stairs(s: Shape, w: Wall, a: number, wide: number, h: number, n: number, step: number, color: string, side = step): Shape {
  for (let i = 0; i < n; i++)
    slab(s, w, a, 0, wide + side * 2 * i, (h * (n - i)) / (n + 1), step, i % 2 ? shade(color, 0.95) : color, {
      from: step * i,
      bottom: false
    })
  return s
}

/** Tafla wody w obrębie działki */
export const pond = (s: Shape, x: number, z: number, w: number, d: number, color = '#4a9cbd', y = 0.012): Shape =>
  s.as({gloss: 0.95, season: 'czysty'}, q =>
    q.quad([x - w / 2, y, z + d / 2], [x + w / 2, y, z + d / 2], [x + w / 2, y, z - d / 2], [x - w / 2, y, z - d / 2], color)
  )

/** Turysta z plecakiem, czasem z aparatem przy oku */
export function tourist(s: Shape, x: number, z: number, seed = 1, y = 0.012): Shape {
  const pick = <V>(list: readonly V[], salt: number): V => list[hash(seed, salt) % list.length]!
  const q = new Shape().look({season: 'czysty'})
  const h = 0.31 + (hash(seed, 2) % 4) * 0.012
  q.box(0, 0, 0, h * 0.24, h * 0.36, h * 0.15, pick(['#3f4757', '#5b7f9c', '#c9b48a'], 3))
  q.box(0, h * 0.36, 0, h * 0.31, h * 0.34, h * 0.19, pick(['#d8453a', '#f0bf2a', '#2f78b0', '#2f8a5c', '#e98fa8'], 4), {taper: 0.85})
  q.box(0, h * 0.7, 0, h * 0.21, h * 0.23, h * 0.21, pick(['#f0c39a', '#c98a5f', '#8a5a3c'], 5), {
    top: pick(['#4a3222', '#d9a441', '#2a2b33'], 6)
  })
  q.box(0, h * 0.38, -h * 0.13, h * 0.2, h * 0.26, h * 0.1, pick(['#2f5f3a', '#6f4a2c', '#33343c'], 7))
  if (hash(seed, 8) % 3 === 0) q.box(0, h * 0.78, h * 0.14, h * 0.13, h * 0.08, h * 0.07, '#26262e')
  return s.add(q, x, y, z, (hash(seed, 9) % 628) / 100)
}

/** Rozeta: witraż z płatków w kamiennym kole, nocą świeci od środka */
export function rose(s: Shape, w: Wall, a: number, y: number, r: number, frame: string, colors: readonly string[], n = 12): Shape {
  const at = (i: number, k: number, out: number): Vec =>
    on(w, a + Math.cos((i / n) * Math.PI * 2) * r * k, y + Math.sin((i / n) * Math.PI * 2) * r * k, out)
  for (let i = 0; i < n; i++) s.tri(on(w, a, y, 0.01), at(i, 1.16, 0.01), at(i + 1, 1.16, 0.01), frame)
  s.as({neon: 0, gloss: 0.6, season: 'czysty'}, q => {
    for (let i = 0; i < n; i++) {
      q.quad(
        at(i + 0.08, 0.5, 0.016),
        at(i + 0.04, 0.96, 0.016),
        at(i + 0.96, 0.96, 0.016),
        at(i + 0.92, 0.5, 0.016),
        colors[i % colors.length]!,
        1
      )
      q.tri(on(w, a, y, 0.016), at(i + 0.1, 0.42, 0.016), at(i + 0.9, 0.42, 0.016), colors[(i + 1) % colors.length]!, 1)
    }
  })
  return s
}

/** Przypory przy ścianie: skośny grzbiet i sterczyna na czubku */
export function buttresses(
  s: Shape,
  w: Wall,
  at: readonly number[],
  h: number,
  deep: number,
  color: string,
  o: {wide?: number; pin?: number; y?: number} = {}
): Shape {
  const wide = o.wide ?? 0.1
  const y = o.y ?? 0
  for (const a of at) {
    slab(s, w, a, y, wide, h * 0.62, deep, color, {bottom: false})
    const [l, r, m, t] = [a - wide / 2, a + wide / 2, y + h * 0.62, y + h]
    s.quad(on(w, l, m, deep), on(w, r, m, deep), on(w, r, t, deep * 0.35), on(w, l, t, deep * 0.35), shade(color, 1.05))
    s.tri(on(w, r, m, deep), on(w, r, m, 0), on(w, r, t, deep * 0.35), color).tri(
      on(w, l, m, 0),
      on(w, l, m, deep),
      on(w, l, t, deep * 0.35),
      color
    )
    if (o.pin) {
      const [x, py, z] = on(w, a, t - 0.05, deep * 0.3)
      pinnacle(s, x, py, z, wide * 0.8, o.pin, color)
    }
  }
  return s
}

/** Domek w miasteczku pod wielką budowlą: cztery ściany, dach i zapalone okna */
export function cottage(
  s: Shape,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  turn: number,
  color: string,
  roof: string
): Shape {
  const q = new Shape()
  q.box(0, 0, 0, w, h, d, color)
  q.gable(0, h, 0, w + 0.03, w * 0.55, d + 0.05, roof, {along: 'z', wall: color})
  q.as({neon: 0, season: 'czysty', gloss: 0.6}, g => {
    for (const side of [0, 2] as const) {
      const front = wall(0, side ? -d / 2 : d / 2, side ? Math.PI : 0)
      for (const m of [-1, 1]) plate(g, front, m * w * 0.22, h * 0.52, w * 0.2, h * 0.3, '#5a7f98', 0.004, 1)
    }
  })
  plate(q, wall(0, d / 2, 0), 0, 0, w * 0.24, h * 0.42, '#6f4a2c', 0.005)
  return s.add(q, x, y, z, turn)
}

/** Zegar wieżowy: podświetlona tarcza nie gaśnie nigdy, bo ktoś musi pilnować czasu */
export function dial(s: Shape, w: Wall, a: number, y: number, r: number, frame = '#c9a03c', face = '#f7efd6', n = 14): Shape {
  const at = (i: number, k: number, out: number): Vec =>
    on(w, a + Math.sin((i / n) * Math.PI * 2) * r * k, y + Math.cos((i / n) * Math.PI * 2) * r * k, out)
  for (let i = 0; i < n; i++) s.tri(on(w, a, y, 0.012), at(i + 1, 1.14, 0.012), at(i, 1.14, 0.012), frame)
  s.as({neon: 0.5, season: 'czysty'}, q => {
    for (let i = 0; i < n; i++) q.tri(on(w, a, y, 0.02), at(i + 1, 1, 0.02), at(i, 1, 0.02), face)
  })
  s.as({neon: 0, season: 'czysty'}, q => {
    for (let i = 0; i < 12; i++) {
      const [x, h] = [a + Math.sin((i / 6) * Math.PI) * r * 0.84, y + Math.cos((i / 6) * Math.PI) * r * 0.84]
      plate(q, w, x, h - r * 0.05, r * 0.07, r * 0.1, '#26262e', 0.026)
    }
    for (const [turn, l, t] of [
      [0.45, 0.76, 0.05],
      [-1.35, 0.5, 0.075]
    ] as const) {
      const [dx, dy] = [Math.sin(turn), Math.cos(turn)]
      const p = (u: number, v: number): Vec => on(w, a + dx * u * r + dy * v * r, y + dy * u * r - dx * v * r, 0.032)
      q.quad(p(-0.14, t), p(l, t * 0.5), p(l, -t * 0.5), p(-0.14, -t), '#26262e').quad(
        p(-0.14, -t),
        p(l, -t * 0.5),
        p(l, t * 0.5),
        p(-0.14, t),
        '#26262e'
      )
    }
  })
  return s
}

/** Pasy okien na wieżowcu: siatka szyb na ścianie wyznaczonej czterema rogami, lewy dolny pierwszy */
export function curtain(
  s: Shape,
  a: Vec,
  b: Vec,
  c: Vec,
  d: Vec,
  cols: number,
  rows: number,
  paint: (col: number, row: number) => readonly [string, number]
): Shape {
  const mix = (p: Vec, q: Vec, k: number): Vec => [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k, p[2] + (q[2] - p[2]) * k]
  const at = (u: number, v: number): Vec => mix(mix(a, b, u / cols), mix(d, c, u / cols), v / rows)
  for (let v = 0; v < rows; v++)
    for (let u = 0; u < cols; u++) s.quad(at(u, v), at(u + 1, v), at(u + 1, v + 1), at(u, v + 1), ...paint(u, v))
  return s
}

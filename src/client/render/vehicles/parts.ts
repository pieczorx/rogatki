import {ShapeUtils, Vector2} from 'three'
import {hash} from '../../../shared/random.ts'
import {shade, type Shape, type Vec} from '../kit.ts'
import type {Bryla} from './bryla.ts'
import type {End} from './hull.ts'

/** Szyba za dnia: na tyle jasna, żeby było widać ludzi, na tyle ciemna, żeby odcinała się od lakieru */
export const GLASS = '#37536a'
export const GLASS_LIGHT = '#4d7690'
export const DARK = '#23252b'
export const FRAME = '#3a3d45'
export const IRON = '#4c515b'
export const STEEL = '#aab1ba'
export const CHROME = '#d5dae0'
export const GOLD = '#e8a92c'
export const LAMP = '#fff6d0'
export const RED = '#d0342a'
export const WHITE = '#f4f1e8'
export const RUBBER = '#1d1f24'

/** Środek szyny leży 0.155 od osi toru, więc koło wystaje trochę na zewnątrz */
export const WHEEL_Z = 0.182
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

/** Prostokąt na powierzchni: środek (a, b), szerokość, wysokość */
export const pane = (s: Shape, f: Frame, a: number, b: number, w: number, h: number, color: string, lift = 0, glow = 0): void =>
  flat(
    s,
    f,
    [
      [a - w / 2, b - h / 2],
      [a + w / 2, b - h / 2],
      [a + w / 2, b + h / 2],
      [a - w / 2, b + h / 2]
    ],
    color,
    lift,
    glow
  )

/** Wypukła ramka dookoła prostokąta: na niej łapie się światło, a szyba wygląda na cofniętą */
export function rim(s: Shape, f: Frame, a: number, b: number, w: number, h: number, wide: number, out: number, color: string): void {
  const at = (grow: number, lift: number): Vec[] =>
    [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1]
    ].map(([u, v]) => place(f, a + u! * (w / 2 + grow), b + v! * (h / 2 + grow), lift))
  const outer = at(wide, 0)
  const ridge = at(wide * 0.4, out)
  const inner = at(0, 0.0012)
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4
    s.quad(outer[i]!, outer[j]!, ridge[j]!, ridge[i]!, color)
    s.quad(ridge[i]!, ridge[j]!, inner[j]!, inner[i]!, color)
  }
}

/** Listwa na powierzchni: przód i dwa boki, bez końców */
export function slat(
  s: Shape,
  f: Frame,
  a: number,
  b: number,
  w: number,
  h: number,
  out: number,
  color: string,
  top = shade(color, 1.15)
): void {
  const p = (u: number, v: number, lift: number): Vec => place(f, a + (u * w) / 2, b + (v * h) / 2, lift)
  s.quad(p(-1, -1, out), p(1, -1, out), p(1, 1, out), p(-1, 1, out), color)
  s.quad(p(-1, 1, out), p(1, 1, out), p(1, 1, 0), p(-1, 1, 0), top)
  s.quad(p(-1, -1, 0), p(1, -1, 0), p(1, -1, out), p(-1, -1, out), color)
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
  r2 = r,
  from = 0
): void {
  const low = circle(r, sides)
  const high = circle(r2, sides)
  for (let i = 0; i < sides; i++) {
    const j = (i + 1) % sides
    s.quad(place(f, ...low[i]!, from), place(f, ...low[j]!, from), place(f, ...high[j]!, depth), place(f, ...high[i]!, depth), color)
  }
  if (cap !== null) flat(s, f, high, cap, depth, glow)
}

/** Bryła obrotowa na dowolnej osi: pierścienie [promień, wysunięcie] */
export function turned(s: Shape, f: Frame, rings: readonly (readonly [number, number])[], sides: number, colors: readonly string[]): void {
  for (let k = 0; k < rings.length - 1; k++) {
    const [r1, d1] = rings[k]!
    const [r2, d2] = rings[k + 1]!
    const a = circle(r1, sides)
    const b = circle(r2, sides)
    const c = colors[Math.min(k, colors.length - 1)]!
    for (let i = 0; i < sides; i++) {
      const j = (i + 1) % sides
      if (r1 > 0) s.tri(place(f, ...a[i]!, d1), place(f, ...a[j]!, d1), place(f, ...b[j]!, d2), c)
      if (r2 > 0) s.tri(place(f, ...a[i]!, d1), place(f, ...b[j]!, d2), place(f, ...b[i]!, d2), c)
    }
  }
}

/** Pręt między dwoma punktami */
export function beam(s: Shape, a: Vec, b: Vec, t: number, color: string, sides = 3): void {
  const d = unit([b[0] - a[0], b[1] - a[1], b[2] - a[2]])
  const f = frame(a, d, Math.abs(d[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0])
  const l = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2])
  const ring = circle(t / 2, sides, 0, 0, sides === 4 ? Math.PI / 4 : Math.PI / 2)
  for (let i = 0; i < sides; i++) {
    const j = (i + 1) % sides
    s.quad(place(f, ...ring[i]!), place(f, ...ring[j]!), place(f, ...ring[j]!, l), place(f, ...ring[i]!, l), color)
  }
}

/** Łamana z prętów: kabel, wąż, poręcz */
export function wire(s: Shape, points: readonly Vec[], t: number, color: string, sides = 3): void {
  for (let i = 1; i < points.length; i++) beam(s, points[i - 1]!, points[i]!, t, color, sides)
}

/** To samo po obu burtach */
export const both = (draw: (side: End) => void): void => {
  draw(1)
  draw(-1)
}

/** Blacha wycięta w kształt widziany z boku; punkty [x, y] przeciwnie do zegara dla patrzącego z prawej. Stoi po obu stronach. */
export function blacha(
  s: Shape,
  points: readonly (readonly [number, number])[],
  z: number,
  t: number,
  color: string,
  edge = color,
  back = false
): void {
  const faces = ShapeUtils.triangulateShape(
    points.map(([x, y]) => new Vector2(x, y)),
    []
  )
  both(side => {
    const at = (i: number, deep: number): Vec => [points[i]![0], points[i]![1], side * (z - deep)]
    for (const [a, b, c] of faces) {
      const [i, j, k] = side > 0 ? [a!, b!, c!] : [c!, b!, a!]
      s.tri(at(i, 0), at(j, 0), at(k, 0), color)
      if (back) s.tri(at(k, t), at(j, t), at(i, t), shade(color, 0.8))
    }
    for (let i = 0; i < points.length; i++) {
      const j = (i + 1) % points.length
      if (side > 0) s.quad(at(i, t), at(j, t), at(j, 0), at(i, 0), edge)
      else s.quad(at(j, t), at(i, t), at(i, 0), at(j, 0), edge)
    }
  })
}

/** Prostokąt na ścianie bocznej, po obu stronach */
export function sides(s: Shape, x0: number, x1: number, y0: number, y1: number, z: number, color: string, glow = 0): void {
  s.quad([x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z], color, glow)
  s.quad([x1, y0, -z], [x0, y0, -z], [x0, y1, -z], [x1, y1, -z], color, glow)
}

/** Prostokąt na ścianie prostopadłej do toru */
export function plate(s: Shape, x: number, end: End, z0: number, z1: number, y0: number, y1: number, color: string, glow = 0): void {
  if (end > 0) s.quad([x, y0, z1], [x, y0, z0], [x, y1, z0], [x, y1, z1], color, glow)
  else s.quad([x, y0, z0], [x, y0, z1], [x, y1, z1], [x, y1, z0], color, glow)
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
  n = 8,
  wide = 1
): void {
  const at = (i: number, k: number): Vec => {
    const a = (i / n) * Math.PI * 2
    const b = (k / 5) * Math.PI * 2 - 0.3
    const q = big + Math.cos(b) * small
    return [x + Math.cos(a) * q * wide, y + Math.sin(b) * small, z - Math.sin(a) * q]
  }
  for (let i = 0; i < n; i++) {
    const c = colors[i % colors.length]!
    for (const k of [0, 1, 2]) s.quad(at(i, k), at(i + 1, k), at(i + 1, k + 1), at(i, k + 1), k === 1 ? shade(c, 1.08) : c)
  }
}

/** Kawałek walca bez denek wzdłuż osi X: od kąta `from` do `to`, licząc od prawej burty w górę, w segmentach */
export function tube(
  s: Shape,
  x0: number,
  x1: number,
  y: number,
  r: number,
  n: number,
  from: number,
  to: number,
  color: string | ((i: number) => string),
  r2 = r
): void {
  const at = (i: number, x: number, radius: number): Vec => {
    const a = (i / n) * Math.PI * 2
    return [x, y + Math.sin(a) * radius, Math.cos(a) * radius]
  }
  for (let i = from; i < to; i++) {
    const c = typeof color === 'string' ? color : color(i)
    s.quad(at(i, x0, r), at(i, x1, r2), at(i + 1, x1, r2), at(i + 1, x0, r), c)
  }
}

// --- Podwozie ---

export interface WheelStyle {
  r: number
  face?: string
  tread?: string
  hub?: string
  n?: number
  z?: number
  /** Szprychy zamiast tarczy */
  spokes?: number
  /** Przeciwwaga i czop korby: koło napędne parowozu */
  crank?: number
}

/** Jedno koło. Kąt rośnie w stronę patrzącego z danej burty, więc obie strony mają tę samą kolejność punktów. */
function wheel(s: Bryla, x: number, side: End, o: WheelStyle): void {
  const n = o.n ?? 10
  const {r} = o
  const z = o.z ?? WHEEL_Z
  const face = o.face ?? '#7d838d'
  const tread = o.tread ?? '#aeb5bf'
  const at = (a: number, radius: number, deep: number): Vec => [x + Math.cos(a) * radius, r + Math.sin(a) * radius, side * (z - deep)]
  const step = ((Math.PI * 2) / n) * side
  const rim = r * 0.8
  for (let i = 0; i < n; i++) {
    const a = i * step
    const b = a + step
    s.quad(at(a, r, 0.045), at(b, r, 0.045), at(b, r, 0), at(a, r, 0), tread)
    s.quad(at(a, r, 0), at(b, r, 0), at(b, rim, 0.002), at(a, rim, 0.002), tread)
    if (!o.spokes) s.tri(at(a, rim, 0.002), at(b, rim, 0.002), at(0, 0, 0.012), i % 5 < 2 ? shade(face, 0.72) : face)
  }
  const hub = r * 0.3
  if (o.spokes) {
    const w = r * 0.075
    for (let i = 0; i < o.spokes; i++) {
      const a = ((i + 0.5) / o.spokes) * Math.PI * 2 * side
      const [cx, cy] = [Math.cos(a), Math.sin(a)]
      const p = (d: number, k: number): Vec => [x + cx * d - cy * k * side, r + cy * d + cx * k * side, side * (z - 0.008)]
      s.quad(p(hub * 0.8, -w), p(rim, -w * 0.8), p(rim, w * 0.8), p(hub * 0.8, w), face)
    }
  }
  if (o.crank) {
    // Przeciwwaga po drugiej stronie niż czop
    const arc = (k: number): number => (Math.PI + (k - 1.5) * 0.52) * side
    for (let k = 0; k < 3; k++)
      s.quad(at(arc(k), rim, 0.004), at(arc(k + 1), rim, 0.004), at(arc(k + 1), r * 0.5, 0.004), at(arc(k), r * 0.5, 0.004), face)
    s.quad(
      at(-0.5 * side, hub, 0.003),
      at(-0.12 * side, o.crank * 1.25, 0.003),
      at(0.12 * side, o.crank * 1.25, 0.003),
      at(0.5 * side, hub, 0.003),
      face
    )
  }
  s.drobne(() => {
    const f = frame([x, r, side * (z - 0.012)], [0, 0, side])
    drum(s, f, hub, 0.017, 6, shade(face, 0.8), o.hub ?? shade(face, 1.15), 0, hub * 0.72)
  })
}

/** Koła jednej osi: toczą się same */
export function axle(s: Bryla, x: number, o: WheelStyle): void {
  s.look({gloss: 0.35})
  s.ruch('kolo', x, o.r, 0, () => both(side => wheel(s, x, side, o)))
  s.look({gloss: 0})
}

/** Resor: pióra, im niżej, tym krótsze */
export function leafSpring(s: Shape, x: number, y: number, z: number, l: number, color = IRON): void {
  both(side => {
    for (const [k, w] of [1, 0.72, 0.42].entries())
      s.box(x, y - k * 0.009, side * z, l * w, 0.008, 0.02, shade(color, 1 + k * 0.12), {bottom: k === 2})
  })
}

/** Sprężyna między ramą a maźnicą */
function coil(s: Shape, x: number, y: number, z: number, h: number, color: string): void {
  s.cylinder(x, y, z, 0.017, h * 0.46, color, {sides: 5, r2: 0.013})
  s.cylinder(x, y + h * 0.46, z, 0.013, h * 0.46, shade(color, 1.2), {sides: 5, r2: 0.017})
}

export interface BogieStyle {
  r?: number
  base?: number
  axles?: number
  color?: string
  face?: string
  tread?: string
  n?: number
  /** Połowa szerokości ramy */
  z?: number
  /** Nowoczesny: miechy zamiast sprężyn, zabudowany */
  modern?: boolean
}

/** Wózek: rama z blachy, maźnice, resory, klocki hamulcowe i toczące się koła */
export function bogie(s: Bryla, x: number, o: BogieStyle = {}): void {
  s.ruch('wozek', 0, 0, 0, () => frameAndWheels(s, x, o))
}

function frameAndWheels(s: Bryla, x: number, o: BogieStyle): void {
  const r = o.r ?? 0.064
  const n = o.axles ?? 2
  const base = o.base ?? 0.22
  const color = o.color ?? IRON
  const z = o.z ?? 0.215
  for (let i = 0; i < n; i++) axle(s, x + (i / (n - 1) - 0.5) * base, {r, face: o.face, tread: o.tread, n: o.n ?? 9})
  const b = base / 2
  const l = b + 0.06
  const y = r - 0.004
  blacha(
    s,
    [
      [x - l, y + 0.012],
      [x - l + 0.018, y - 0.012],
      [x - b + 0.036, y - 0.01],
      [x - b * 0.4, y - 0.034],
      [x + b * 0.4, y - 0.034],
      [x + b - 0.036, y - 0.01],
      [x + l - 0.018, y - 0.012],
      [x + l, y + 0.012],
      [x + l - 0.01, y + 0.034],
      [x - l + 0.01, y + 0.034]
    ],
    z,
    0.026,
    color,
    shade(color, 1.25)
  )
  s.box(x, y - 0.01, 0, base * 0.5, 0.04, 0.36, shade(color, 0.8))
  s.drobne(() => {
    both(side => {
      for (let i = 0; i < n; i++) {
        const at = x + (i / (n - 1) - 0.5) * base
        s.bevel(at, r - 0.02, side * (z + 0.006), 0.05, 0.042, 0.026, shade(color, 1.35), {r: 0.01})
      }
      if (o.modern) s.cylinder(x, y + 0.03, side * (z - 0.035), 0.036, 0.035, '#1b1c20', {sides: 8, r2: 0.03})
      else for (const k of [-0.03, 0.03]) coil(s, x + k, y - 0.012, side * (z + 0.002), 0.06, '#8f7a4e')
      // Klocki hamulcowe
      for (let i = 0; i < n; i++) {
        const at = x + (i / (n - 1) - 0.5) * base
        const way = at > x ? 1 : -1
        s.box(at - way * (r + 0.008), r - 0.014, side * 0.17, 0.012, 0.036, 0.03, '#6d4a3a')
      }
    })
  })
}

/** Pojedyncza oś w widłach, jak w starym wagonie: czerwona blacha, resor i maźnica */
export function pedestal(s: Bryla, x: number, o: WheelStyle & {top: number; fork?: string}): void {
  axle(s, x, o)
  const color = o.fork ?? '#6e2f28'
  blacha(
    s,
    [
      [x - 0.075, o.top],
      [x - 0.036, o.r - 0.03],
      [x - 0.016, o.r - 0.03],
      [x - 0.016, o.r + 0.02],
      [x + 0.016, o.r + 0.02],
      [x + 0.016, o.r - 0.03],
      [x + 0.036, o.r - 0.03],
      [x + 0.075, o.top]
    ],
    0.206,
    0.012,
    color,
    shade(color, 1.3)
  )
  s.drobne(() => {
    both(side => s.bevel(x, o.r - 0.022, side * 0.214, 0.036, 0.042, 0.03, '#33353c', {r: 0.008}))
    leafSpring(s, x, o.r + 0.032, 0.214, 0.17)
  })
}

/** Skrzynki, zbiorniki i kable pod podłogą; ziarno decyduje, co gdzie wisi */
export function belly(s: Bryla, x0: number, x1: number, y: number, seed: number, o: {z?: number; color?: string; low?: number} = {}): void {
  const z = o.z ?? 0.2
  const color = o.color ?? '#4a4e57'
  const low = o.low ?? 0.045
  const l = x1 - x0
  if (l < 0.14) return
  s.box((x0 + x1) / 2, low + 0.02, 0, l * 0.96, y - low - 0.02, z * 1.1, shade(color, 0.6))
  both(side => {
    let x = x0
    for (let i = 0; x < x1 - 0.07; i++) {
      const pick = hash(seed, i, side > 0 ? 1 : 2)
      const w = Math.min(x1 - x, 0.12 + (pick % 7) * 0.025)
      const cx = x + w / 2
      if (pick % 5 === 1 && w > 0.13) {
        s.barrel(cx, low + 0.046, side * (z - 0.036), 0.034, w * 0.86, '#6d737e', {sides: 8, cap: '#8b919b'})
        s.drobne(() => {
          for (const k of [-0.28, 0.28]) s.box(cx + k * w, low + 0.008, side * (z - 0.036), 0.01, 0.078, 0.072, '#33363d')
        })
      } else {
        const h = y - low - (pick % 3) * 0.008
        const c = pick % 4 === 0 ? '#5c6069' : pick % 4 === 2 ? shade(color, 1.15) : color
        s.box(cx, y - h, side * (z - 0.045), w * 0.92, h, 0.09, c, {bottom: true, taper: 1, taperZ: 0.98})
        const face = side * z
        s.drobne(() => {
          if (pick % 3 === 0) {
            for (const k of [0.25, 0.45, 0.65]) s.box(cx, y - h + h * k, face, w * 0.7, 0.006, 0.006, shade(c, 0.6))
          } else {
            s.box(cx + w * 0.25, y - h * 0.6, face, 0.012, 0.012, 0.012, '#c4c9d1')
            s.box(cx, y - h * 0.18, face, w * 0.86, 0.005, 0.004, shade(c, 1.4))
          }
          if (pick % 6 === 5) s.box(cx - w * 0.2, y - h * 0.62, face, 0.034, 0.024, 0.004, '#e8c02c')
        })
      }
      x += w + 0.012
    }
  })
}

/** Stopień pod drzwiami */
export function step(s: Bryla, x: number, y: number, z: number, w: number, color = '#5b6069'): void {
  s.drobne(() =>
    both(side => {
      s.box(x, y, side * (z + 0.006), w, 0.012, 0.05, color, {top: '#9aa1ab', bottom: true})
      for (const k of [-0.42, 0.42]) s.box(x + w * k, y + 0.012, side * z, 0.01, 0.04, 0.012, color)
    })
  )
}

/** Zderzaki, hak, śruba i węże na końcu pojazdu; talerze sięgają dokładnie do `x` */
export function buffers(
  s: Bryla,
  x: number,
  end: End,
  o: {y?: number; z?: number; reach?: number; color?: string; hook?: boolean} = {}
): void {
  const reach = o.reach ?? 0.06
  const y = o.y ?? 0.158
  const z = o.z ?? 0.145
  s.look({gloss: 0.5})
  for (const side of [1, -1]) {
    const f = frame([x - end * reach, y, side * z], [end, 0, 0])
    turned(
      s,
      f,
      [
        [0.03, 0],
        [0.024, reach * 0.55],
        [0.014, reach * 0.6],
        [0.014, reach - 0.013]
      ],
      6,
      [FRAME, FRAME, CHROME]
    )
    drum(s, f, 0.04, reach, 8, '#5d636d', o.color ?? '#878e98', 0, 0.034, reach - 0.013)
  }
  s.look({gloss: 0})
  if (o.hook === false) return
  s.drobne(() => {
    s.box(x - end * reach * 0.6, y - 0.012, 0, reach * 0.8, 0.026, 0.022, IRON, {bottom: true})
    // Śruba zwisa, bo nikt jej nie podwiesił
    wire(
      s,
      [
        [x - end * 0.018, y, 0.018],
        [x - end * 0.02, y - 0.05, 0.018],
        [x - end * 0.02, y - 0.05, -0.018],
        [x - end * 0.018, y, -0.018]
      ],
      0.009,
      STEEL
    )
    for (const [side, c] of [
      [1, '#2d2f35'],
      [-1, '#a33a2e']
    ] as const)
      wire(
        s,
        [
          [x - end * reach, y + 0.008, side * 0.07],
          [x - end * 0.02, y - 0.012, side * 0.075],
          [x - end * 0.026, y - 0.062, side * 0.066],
          [x - end * reach * 0.8, y - 0.07, side * 0.06]
        ],
        0.013,
        c
      )
  })
}

/** Sprzęg samoczynny z przodu zespołu */
export function autoCoupler(s: Bryla, x: number, end: End, y = 0.115): void {
  s.box(x - end * 0.05, y - 0.02, 0, 0.1, 0.03, 0.05, IRON, {bottom: true})
  s.bevel(x - end * 0.02, y - 0.034, 0, 0.04, 0.056, 0.072, '#6d737e', {r: 0.012, bottom: true})
  s.drobne(() => drum(s, frame([x - end * 0.004, y - 0.006, 0.014], [end, 0, 0]), 0.014, 0.012, 6, DARK, '#9aa1ab'))
}

/** Odgarniacz: lemiesz pod zderzakiem */
export function guard(s: Shape, x: number, end: End, o: {y0?: number; y1?: number; d?: number; color?: string; deep?: number} = {}): void {
  const y0 = o.y0 ?? 0.022
  const y1 = o.y1 ?? 0.09
  const d = o.d ?? 0.4
  const deep = o.deep ?? 0.05
  const c = o.color ?? '#3a3d45'
  const nose: Vec[] = [
    [x, y0, 0],
    [x - end * 0.012, y1, 0]
  ]
  for (const side of [1, -1]) {
    const tail: Vec[] = [
      [x - end * deep, y0, (side * d) / 2],
      [x - end * (deep + 0.012), y1, (side * d) / 2]
    ]
    const q = [nose[0]!, tail[0]!, tail[1]!, nose[1]!] as const
    const back = q.map((v): Vec => [v[0] - end * 0.012, v[1], v[2]]) as [Vec, Vec, Vec, Vec]
    if (side * end < 0) s.quad(q[0], q[1], q[2], q[3], c).quad(back[3], back[2], back[1], back[0], shade(c, 0.7))
    else s.quad(q[3], q[2], q[1], q[0], c).quad(back[0], back[1], back[2], back[3], shade(c, 0.7))
    s.quad(...((side * end < 0 ? [q[3], q[2], back[2], back[3]] : [q[2], q[3], back[3], back[2]]) as [Vec, Vec, Vec, Vec]), shade(c, 1.5))
  }
}

// --- Dach ---

const insulator = (s: Shape, x: number, y: number, z: number, h = 0.024): void => {
  s.cylinder(x, y, z, 0.012, h, '#8f3f2c', {sides: 5, r2: 0.008, top: '#c06a4a'})
}

/** Odbierak prądu: romb w starym taborze, połówka w nowym. Złożony leży na dachu. */
export function pantograph(
  s: Bryla,
  x: number,
  y: number,
  kind: 'romb' | 'polowka',
  o: {turn?: End; color?: string; top?: number; folded?: boolean} = {}
): void {
  const color = o.color ?? '#b63a2c'
  const top = o.folded ? y + 0.075 : (o.top ?? WIRE)
  const turn = o.turn ?? 1
  const base = y + 0.026
  s.look({gloss: 0.25})
  for (const dx of [-0.075, 0.075]) for (const z of [0.1, -0.1]) insulator(s, x + dx, y - 0.004, z, 0.03)
  for (const z of [0.1, -0.1]) s.box(x, base, z, 0.19, 0.014, 0.018, shade(color, 0.85))
  for (const dx of [-0.075, 0.075]) s.box(x + dx, base + 0.002, 0, 0.016, 0.014, 0.2, shade(color, 0.85))
  const h = top - base
  const pan = kind === 'romb' ? x : o.folded ? x + turn * 0.12 : x + turn * 0.03
  if (kind === 'romb') {
    const wide = o.folded ? 0.17 : Math.min(0.17, 0.07 + h * 0.36)
    const mid = base + 0.012 + (h - 0.03) * 0.47
    for (const e of [1, -1]) {
      for (const z of [0.092, -0.092]) {
        beam(s, [x + e * 0.035, base + 0.012, z], [x + e * wide, mid, z * 0.86], 0.017, color)
        beam(s, [x + e * wide, mid, z * 0.86], [x + e * 0.018, top - 0.02, z * 0.55], 0.013, color)
      }
      beam(s, [x + e * wide, mid, -0.08], [x + e * wide, mid, 0.08], 0.013, color)
      s.drobne(() => beam(s, [x + e * wide, mid, 0.079], [x + e * 0.018, top - 0.02, -0.05], 0.008, color))
    }
    beam(s, [x - 0.035, base + 0.014, -0.092], [x - 0.035, base + 0.014, 0.092], 0.016, color)
    beam(s, [x + 0.035, base + 0.014, -0.092], [x + 0.035, base + 0.014, 0.092], 0.016, color)
  } else {
    const knee: Vec = o.folded ? [x - turn * 0.16, base + 0.026, 0] : [x - turn * 0.18, base + 0.012 + h * 0.42, 0]
    beam(s, [x + turn * 0.06, base + 0.014, 0], knee, 0.034, color, 4)
    s.drobne(() => beam(s, [x + turn * 0.085, base + 0.012, 0.022], [knee[0], knee[1] - 0.012, 0.022], 0.009, '#7d828b'))
    for (const z of [0.055, -0.055]) beam(s, [knee[0], knee[1], z * 0.35], [pan, top - 0.02, z], 0.016, color)
    s.barrel(x + turn * 0.075, base + 0.018, 0, 0.018, 0.1, '#7d828b', {along: 'z', sides: 6})
  }
  // Na piętrowym tramwaju drut leży tuż nad dachem, więc odbierak pracuje złożony
  if (!o.folded || o.top) s.marks.push({kind: 'drut', at: [pan, top, 0]})
  // Ślizg: dwa węgle i opadające rogi, żeby drut nie wskoczył pod spód
  for (const dx of [-0.016, 0.016]) s.box(pan + dx, top - 0.018, 0, 0.014, 0.017, 0.2, '#2c2e35', {bottom: true, top: '#5a4a42'})
  both(side => {
    beam(s, [pan, top - 0.01, side * 0.1], [pan, top - 0.022, side * 0.14], 0.02, '#c9a24a')
    beam(s, [pan, top - 0.022, side * 0.14], [pan, top - 0.055, side * 0.165], 0.018, '#c9a24a')
  })
  s.look({gloss: 0})
}

/** Kabel na izolatorach wzdłuż dachu */
export function roofCable(s: Bryla, x0: number, x1: number, y: number, z: number, color = '#c2632f'): void {
  s.drobne(() => {
    const n = Math.max(2, Math.round((x1 - x0) / 0.17))
    for (let i = 0; i <= n; i++) insulator(s, x0 + ((x1 - x0) * i) / n, y - 0.01, z, 0.026)
    beam(s, [x0, y + 0.02, z], [x1, y + 0.02, z], 0.01, color)
  })
}

/** Klimatyzator: skrzynka z kratką i wentylatorami, które się kręcą */
export function cooler(s: Bryla, x: number, y: number, color: string, o: {w?: number; d?: number; h?: number; fans?: number} = {}): void {
  const w = o.w ?? 0.32
  const d = o.d ?? 0.28
  const h = o.h ?? 0.055
  const fans = o.fans ?? 2
  s.bevel(x, y - 0.02, 0, w, h + 0.02, d, shade(color, 0.92), {r: 0.02, top: color, edge: shade(color, 1.05)})
  for (let i = 0; i < fans; i++) {
    const cx = x + ((i + 0.5) / fans - 0.5) * w * 0.9
    const r = Math.min(d * 0.36, (w / fans) * 0.4)
    const f = frame([cx, y + h, 0], [0, 1, 0], [0, 0, -1])
    drum(s, f, r, 0.007, 9, shade(color, 0.75), '#2f333b', 0, r * 0.94)
    s.ruch('wiatrak', cx, 0, 0, () => {
      for (let k = 0; k < 3; k++) {
        const a = (k / 3) * Math.PI * 2
        const p = (q: number, t: number): [number, number] => [Math.cos(q) * r * t, Math.sin(q) * r * t]
        flat(s, f, [[0, 0], p(a, 0.86), p(a + 0.7, 0.86)], '#8d949e', 0.011)
      }
    })
  }
  s.drobne(() =>
    both(side => {
      for (const k of [0.25, 0.5]) s.box(x, y + h * k, side * (d / 2), w * 0.8, 0.006, 0.006, shade(color, 0.6))
    })
  )
}

/** Opornik hamulcowy: żeberka w klatce, czerwieniejące od środka */
export function resistor(s: Bryla, x: number, y: number, w: number, d = 0.24, color = '#8a9099'): void {
  s.box(x, y - 0.015, 0, w, 0.025, d, shade(color, 0.7), {top: '#6b3324'})
  const n = Math.max(3, Math.round(w / 0.045))
  for (let i = 0; i <= n; i++) s.box(x - w / 2 + (w * i) / n, y + 0.005, 0, 0.012, 0.042, d, color, {top: shade(color, 1.2)})
  both(side => s.box(x, y + 0.034, (side * d) / 2, w, 0.014, 0.014, shade(color, 0.85)))
}

/** Podłużna owiewka albo skrzynia z aparaturą, sfazowana */
export function roofBox(s: Bryla, x: number, y: number, w: number, h: number, d: number, color: string): void {
  s.bevel(x, y - 0.02, 0, w, h + 0.02, d, shade(color, 0.9), {r: 0.022, top: color, edge: shade(color, 1.06)})
  s.drobne(() => {
    const n = Math.max(1, Math.round(w / 0.2))
    for (let i = 1; i < n; i++) s.box(x - w / 2 + (w * i) / n, y + h - 0.004, 0, 0.008, 0.006, d * 0.86, shade(color, 0.72))
    both(side => {
      for (let i = 0; i < n; i++)
        for (const k of [0.34, 0.6])
          s.box(x - w / 2 + (w * (i + 0.5)) / n, y + h * k, (side * d) / 2, (w / n) * 0.6, 0.006, 0.005, shade(color, 0.6))
    })
  })
}

export function vent(s: Shape, x: number, y: number, z = 0, color = '#c4c8cc'): void {
  s.box(x, y - 0.012, z, 0.05, 0.03, 0.05, shade(color, 0.85))
  s.box(x, y + 0.016, z, 0.085, 0.022, 0.075, color, {top: shade(color, 1.12), taper: 0.66, bottom: true})
}

/** Komin albo rura wydechowa */
export function exhaust(
  s: Bryla,
  x: number,
  y: number,
  z: number,
  h: number,
  r = 0.024,
  color = '#33353b',
  kind: 'spaliny' | 'kuchnia' = 'spaliny'
): void {
  s.marks.push({kind, at: [x, y + h, z]})
  s.cylinder(x, y - 0.02, z, r, h + 0.02, color, {sides: 7})
  s.cylinder(x, y + h - 0.012, z, r * 1.25, 0.018, shade(color, 1.4), {sides: 7, top: '#0f1013'})
}

/** Trąbki na dachu */
export function horns(s: Bryla, x: number, y: number, end: End, z = 0.07): void {
  s.drobne(() => {
    s.look({gloss: 0.7})
    for (const [dz, l] of [
      [0, 0.075],
      [0.034, 0.055]
    ] as const) {
      const f = frame([x, y + 0.016, z + dz], [end, 0.04, 0])
      turned(
        s,
        f,
        [
          [0.007, 0],
          [0.009, l * 0.7],
          [0.018, l]
        ],
        6,
        [CHROME, '#f2f5f8']
      )
      flat(s, f, circle(0.018, 6), DARK, l)
    }
    s.look({gloss: 0})
  })
}

export function antenna(s: Bryla, x: number, y: number, z = 0): void {
  s.drobne(() => {
    s.box(x, y - 0.006, z, 0.05, 0.02, 0.03, WHITE, {taper: 0.6})
    beam(s, [x, y, z], [x - 0.03, y + 0.09, z], 0.007, DARK)
  })
}

export function bell(s: Shape, x: number, y: number, z: number, k = 1): void {
  s.look({gloss: 0.8})
  s.lathe(
    x,
    y,
    z,
    [
      [0.046 * k, 0],
      [0.034 * k, 0.018 * k],
      [0.028 * k, 0.042 * k],
      [0.014 * k, 0.056 * k],
      [0, 0.06 * k]
    ],
    [GOLD, '#ffce5a', GOLD, '#ffce5a'],
    7
  )
  s.look({gloss: 0})
}

// --- Światła i drobiazgi ---

/** Reflektor w oprawie, który sam wie, czy ma świecić; `red` to lampka końca pociągu */
export function headlight(
  s: Bryla,
  at: Vec,
  normal: Vec,
  r: number,
  end: End,
  o: {rim?: string; red?: boolean; n?: number; depth?: number; hood?: boolean} = {}
): void {
  const f = frame(at, normal)
  const n = o.n ?? 8
  const depth = o.depth ?? r * 0.55
  const rim = o.rim ?? CHROME
  s.look({gloss: 0.7})
  turned(
    s,
    f,
    [
      [r, 0],
      [r, depth],
      [r * 0.78, depth * 0.9]
    ],
    n,
    [shade(rim, 0.8), rim]
  )
  s.ruch(o.red ? 'czerwona' : 'biala', end, 0, 0, () => flat(s, f, circle(r * 0.8, n), o.red ? RED : LAMP, depth * 0.88))
  if (o.hood) {
    // Daszek nad szkłem
    const top = circle(r * 1.08, n)
    for (let i = 0; i < n / 2; i++) {
      const [a, b] = [top[i]!, top[(i + 1) % n]!]
      s.quad(place(f, ...a, depth * 0.4), place(f, ...b, depth * 0.4), place(f, ...b, depth * 1.9), place(f, ...a, depth * 1.9), rim)
      s.quad(
        place(f, ...b, depth * 0.4),
        place(f, ...a, depth * 0.4),
        place(f, ...a, depth * 1.9),
        place(f, ...b, depth * 1.9),
        shade(rim, 0.6)
      )
    }
  }
  s.look({gloss: 0})
}

/** Stara latarnia: korpus na nóżce, daszek z kominkiem i duże szkło */
export function lantern(s: Bryla, at: Vec, end: End, r = 0.045, rim = '#3a3c42', o: {red?: boolean} = {}): void {
  const [x, y, z] = at
  s.look({gloss: 0.6})
  s.box(x - end * r * 0.5, y - r * 1.35, z, r * 0.7, r * 0.5, r * 0.8, shade(rim, 0.7))
  s.barrel(x - end * r * 0.4, y, z, r, r * 1.3, rim, {sides: 9, cap: shade(rim, 0.7)})
  s.box(x - end * r * 0.4, y + r * 0.92, z, r * 0.8, r * 0.4, r * 0.8, rim, {top: shade(rim, 1.3), taper: 0.7})
  const f = frame([x + end * r * 0.25, y, z], [end, 0, 0])
  turned(
    s,
    f,
    [
      [r * 1.12, 0],
      [r * 1.12, r * 0.2],
      [r * 0.86, r * 0.18]
    ],
    9,
    [GOLD, '#ffce5a']
  )
  s.ruch(o.red ? 'czerwona' : 'biala', end, 0, 0, () => flat(s, f, circle(r * 0.88, 9), o.red ? RED : LAMP, r * 0.17))
  s.look({gloss: 0})
}

/** Lusterko na wysięgniku */
export function mirror(s: Bryla, x: number, y: number, z: number, end: End, color: string): void {
  s.drobne(() =>
    both(side => {
      beam(s, [x - end * 0.02, y, side * z], [x, y - 0.005, side * (z + 0.022)], 0.01, DARK)
      s.box(x, y - 0.034, side * (z + 0.026), 0.014, 0.052, 0.024, color, {bottom: true})
      plate(s, x - end * 0.0075, -end as End, side * (z + 0.026) - 0.009, side * (z + 0.026) + 0.009, y - 0.03, y + 0.014, '#a9c6d8')
    })
  )
}

/** Wycieraczka leżąca na szybie od punktu `a` do `b`, odsunięta o normalną */
export function wiper(s: Bryla, a: Vec, b: Vec, n: Vec): void {
  s.drobne(() => {
    const l = unit(n)
    const up = (p: Vec, k: number): Vec => [p[0] + l[0] * k, p[1] + l[1] * k, p[2] + l[2] * k]
    beam(s, up(a, 0.004), up(b, 0.012), 0.008, RUBBER)
    const d = unit([b[0] - a[0], b[1] - a[1], b[2] - a[2]])
    const w = 0.034
    beam(
      s,
      up([b[0] - d[0] * w, b[1] - d[1] * w, b[2] - d[2] * w], 0.007),
      up([b[0] + d[0] * w * 0.6, b[1] + d[1] * w * 0.6, b[2] + d[2] * w * 0.6], 0.007),
      0.011,
      RUBBER
    )
  })
}

/** Pionowa poręcz przy drzwiach, odsunięta od burty */
export function grab(s: Bryla, x: number, y0: number, y1: number, z: number, color = '#e4e8ec'): void {
  s.drobne(() =>
    both(side => {
      beam(s, [x, y0, side * (z + 0.012)], [x, y1, side * (z + 0.012)], 0.009, color)
      for (const y of [y0 + 0.004, y1 - 0.004]) beam(s, [x, y, side * (z - 0.004)], [x, y, side * (z + 0.012)], 0.008, color)
    })
  )
}

/** Biało-czerwona na drzewcu, łopocze na wietrze; dwustronna, bo materiał rysuje tylko przód */
export function flag(s: Shape, x: number, y: number, z: number, o: {h?: number; way?: End; top?: string; low?: string} = {}): void {
  const h = o.h ?? 0.2
  const way = o.way ?? -1
  const top = y + h
  beam(s, [x, y - 0.01, z], [x, top + 0.012, z], 0.012, '#c9a23a')
  s.box(x, top + 0.008, z, 0.018, 0.018, 0.018, GOLD, {taper: 0.4})
  const waves = [0, 0.016, -0.012, 0.008]
  const at = (i: number, dy: number): Vec => [x + (way * i * 0.18) / 3, top - dy - i * 0.004, z + waves[i]!]
  for (let i = 0; i < 3; i++) {
    s.as({sway: 0.12 + i * 0.24}, () => {
      for (const [a, b, c] of [
        [0, 0.055, o.top ?? WHITE],
        [0.055, 0.11, o.low ?? RED]
      ] as const) {
        const p = [at(i, b), at(i + 1, b), at(i + 1, a), at(i, a)] as const
        s.quad(p[0], p[1], p[2], p[3], c).quad(p[3], p[2], p[1], p[0], c)
      }
    })
  }
}

/** Poręcz: słupki i dwie rury, wzdłuż łamanej */
export function railing(s: Bryla, points: readonly Vec[], h: number, color: string, t = 0.013): void {
  for (const [i, p] of points.entries()) {
    beam(s, p, [p[0], p[1] + h, p[2]], t, color)
    const next = points[i + 1]
    if (!next) continue
    beam(s, [p[0], p[1] + h, p[2]], [next[0], next[1] + h, next[2]], t, color)
    s.drobne(() => beam(s, [p[0], p[1] + h * 0.52, p[2]], [next[0], next[1] + h * 0.52, next[2]], t * 0.7, color))
  }
}

/** Drabinka po obu stronach */
export function ladder(s: Bryla, x: number, y0: number, y1: number, z0: number, z1 = z0, color = STEEL, wide = 0.055): void {
  s.drobne(() =>
    both(side => {
      for (const dx of [-wide / 2, wide / 2]) beam(s, [x + dx, y0, side * z0], [x + dx, y1, side * z1], 0.009, color)
      const n = Math.max(2, Math.round((y1 - y0) / 0.055))
      for (let i = 0; i < n; i++) {
        const t = (i + 0.5) / n
        s.box(x, y0 + (y1 - y0) * t, side * (z0 + (z1 - z0) * t), wide, 0.007, 0.012, color)
      }
    })
  )
}

/** Oparcie fotela za szybą, na obu burtach */
export function chair(s: Shape, o: {x: number; y: number; z: number; w: number; h: number}, color: string): void {
  const cloth = shade(color, luminance(color) > 0.6 ? 0.62 : 0.8)
  const low = o.y - o.h / 2
  const [a, b] = [o.w / 2, o.w * 0.36]
  both(side => {
    const f = frame([o.x, low, side * o.z], [0, 0, side])
    const h = o.h * 0.5
    flat(
      s,
      f,
      [
        [-a, 0.002],
        [a, 0.002],
        [a, h * 0.8],
        [b, h],
        [-b, h],
        [-a, h * 0.8]
      ],
      cloth,
      0.0075
    )
    pane(s, f, 0, h * 0.86, o.w * 0.6, h * 0.24, '#e9e2d0', 0.009)
  })
}

/** Futro, pyszczek i kształt uszu: lis, miś, kot, królik, pies, mysz */
const FOLK = [
  {fur: '#d0702f', muzzle: '#f7e6cf', ear: 'szpic'},
  {fur: '#9a6a42', muzzle: '#e0bd92', ear: 'kulka'},
  {fur: '#a3a5b3', muzzle: '#eceaf0', ear: 'szpic'},
  {fur: '#e6d8c4', muzzle: '#fbf4ea', ear: 'dlugie'},
  {fur: '#c79a5e', muzzle: '#f4e2c2', ear: 'klapki'},
  {fur: '#b9aca6', muzzle: '#f3e3dc', ear: 'kulka'}
] as const
const COATS = ['#c2414a', '#3f73b0', '#4f9a64', '#e0a83a', '#8a66b8', '#4a5672', '#e8824a'] as const

/** Głowa i ramiona pasażera za szybą: zwierzak, bo w Rogatkach jeżdżą zwierzaki. Rysuje się na płaszczyźnie `f`. */
export function passenger(s: Bryla, f: Frame, a: number, b: number, k: number, seed: number, order: number): void {
  const h = hash(seed, 17)
  const who = FOLK[h % FOLK.length]!
  const coat = COATS[(h >>> 4) % COATS.length]!
  const p = (x: number, y: number): [number, number] => [a + x * k, b + y * k]
  const lift = 0.0016
  s.ruch('pasazer', 0, 0, order, () => {
    flat(s, f, [p(-0.036, 0), p(0.036, 0), p(0.027, 0.029), p(-0.027, 0.029)], coat, lift)
    for (const e of [-1, 1]) {
      const ear: [number, number][] =
        who.ear === 'szpic'
          ? [p(e * 0.004, 0.062), p(e * 0.025, 0.054), p(e * 0.022, 0.086)]
          : who.ear === 'dlugie'
            ? [p(e * 0.002, 0.06), p(e * 0.016, 0.058), p(e * 0.02, 0.1), p(e * 0.009, 0.102)]
            : who.ear === 'klapki'
              ? [p(e * 0.014, 0.066), p(e * 0.034, 0.034), p(e * 0.024, 0.03)]
              : [p(e * 0.008, 0.064), p(e * 0.026, 0.058), p(e * 0.028, 0.074), p(e * 0.015, 0.08)]
      flat(s, f, e > 0 ? ear : [...ear].reverse(), shade(who.fur, 0.8), who.ear === 'klapki' ? lift * 1.8 : lift)
    }
    flat(s, f, circle(0.0255 * k, 8, a, b + 0.046 * k, 0.39), who.fur, lift * 1.5)
    flat(s, f, [p(-0.013, 0.03), p(0.013, 0.03), p(0.011, 0.043), p(-0.011, 0.043)], who.muzzle, lift * 2)
    flat(s, f, [p(-0.0045, 0.0385), p(0.0045, 0.0385), p(0, 0.044)], '#2a2024', lift * 2.5)
    for (const e of [-1, 1]) {
      const x = e * 0.0105
      flat(s, f, [p(x - 0.0034, 0.046), p(x + 0.0034, 0.046), p(x + 0.0034, 0.0545), p(x - 0.0034, 0.0545)], '#1d1a20', lift * 2.2)
    }
    if (order > 1.5 || (h >>> 9) % 5 === 0) {
      // Czapka: służbowa u maszynisty, wełniana u reszty
      const cap = order > 1.5 ? '#23356b' : coat
      flat(s, f, [p(-0.024, 0.06), p(0.024, 0.06), p(0.021, 0.079), p(-0.021, 0.079)], cap, lift * 2.6)
      flat(s, f, [p(-0.028, 0.0565), p(0.028, 0.0565), p(0.027, 0.062), p(-0.027, 0.062)], shade(cap, order > 1.5 ? 0.55 : 1.4), lift * 3)
    }
  })
}
/** Maszynista z krwi i futra: kombinezon, uszy i czapka z daszkiem. `way` to kierunek, w który patrzy. */
export function crew(
  s: Bryla,
  x: number,
  y: number,
  z: number,
  way: End,
  o: {coat?: string; fur?: string; cap?: string; k?: number; order?: number} = {}
): void {
  const k = o.k ?? 1
  const coat = o.coat ?? '#2f4f78'
  const fur = o.fur ?? '#8a5230'
  const cap = o.cap ?? '#1f2430'
  s.ruch('pasazer', 0, 0, o.order ?? 2, () =>
    s.as({gloss: 0}, () => {
      s.box(x, y, z, 0.075 * k, 0.09 * k, 0.11 * k, coat, {taper: 0.82})
      const hy = y + 0.13 * k
      s.ico(x, hy, z, 0.052 * k, [fur, shade(fur, 1.12)])
      s.box(x + way * 0.045 * k, hy - 0.022 * k, z, 0.04 * k, 0.026 * k, 0.036 * k, shade(fur, 1.5), {taper: 0.7, bottom: true})
      s.box(x + way * 0.066 * k, hy - 0.004 * k, z, 0.012 * k, 0.012 * k, 0.014 * k, '#17181d')
      for (const e of [1, -1]) {
        s.box(x + way * 0.042 * k, hy + 0.004 * k, z + e * 0.022 * k, 0.012 * k, 0.017 * k, 0.012 * k, '#17181d')
        s.box(x - way * 0.012 * k, hy + 0.034 * k, z + e * 0.036 * k, 0.022 * k, 0.034 * k, 0.022 * k, shade(fur, 0.85), {taper: 0.3})
      }
      s.cylinder(x, hy + 0.026 * k, z, 0.047 * k, 0.03 * k, cap, {sides: 7, r2: 0.052 * k})
      s.box(x + way * 0.055 * k, hy + 0.026 * k, z, 0.045 * k, 0.007 * k, 0.066 * k, shade(cap, 0.7), {bottom: true})
    })
  )
}

/** Dach łukowy z okapem: wierzch, spód i sierpy na końcach */
export function arch(
  s: Shape,
  x0: number,
  x1: number,
  y: number,
  half: number,
  rise: number,
  color: string,
  o: {t?: number; n?: number; under?: string; edge?: string; flat?: number} = {}
): void {
  const n = o.n ?? 6
  const t = o.t ?? 0.016
  const under = o.under ?? shade(color, 0.6)
  const edge = o.edge ?? shade(color, 1.15)
  const curve = (i: number): [number, number] => {
    const u = -1 + (2 * i) / n
    // Pierwiastek daje pełniejszy łuk niż parabola: boki opadają szybciej
    const h = o.flat ? 1 - Math.abs(u) ** o.flat : (Math.sqrt(1.35 - u * u) - Math.sqrt(0.35)) / (Math.sqrt(1.35) - Math.sqrt(0.35))
    return [u * half, y + h * rise]
  }
  for (let i = 0; i < n; i++) {
    const [za, ya] = curve(i)
    const [zb, yb] = curve(i + 1)
    const c = i % 2 ? color : shade(color, 1.05)
    s.quad([x0, yb, zb], [x1, yb, zb], [x1, ya, za], [x0, ya, za], c)
    s.quad([x0, ya - t, za], [x1, ya - t, za], [x1, yb - t, zb], [x0, yb - t, zb], under)
    s.quad([x1, ya - t, za], [x1, ya, za], [x1, yb, zb], [x1, yb - t, zb], edge)
    s.quad([x0, ya, za], [x0, ya - t, za], [x0, yb - t, zb], [x0, yb, zb], edge)
  }
  s.quad([x0, y - t, half], [x1, y - t, half], [x1, y, half], [x0, y, half], edge)
  s.quad([x1, y - t, -half], [x0, y - t, -half], [x0, y, -half], [x1, y, -half], edge)
}

/** Bryły węgla, rudy, kamieni: usypane w kopiec na prostokącie */
export function lumps(
  s: Bryla,
  x: number,
  y: number,
  w: number,
  d: number,
  h: number,
  colors: readonly string[],
  o: {seed?: number; size?: number; many?: number; round?: boolean} = {}
): void {
  const many = o.many ?? Math.max(4, Math.round((w * d) / 0.012))
  const seed = o.seed ?? 1
  for (let i = 0; i < many; i++) {
    const r = (o.size ?? 0.055) * (0.75 + ((hash(seed, i, 1) & 255) / 255) * 0.6)
    const u = (((i * 0.618 + (hash(seed, i, 2) & 63) / 400) % 1) * 2 - 1) * 0.94
    const v = (((i * 0.382 + (hash(seed, i, 3) & 63) / 400) % 1) * 2 - 1) * 0.94
    const heap = 1 - 0.55 * Math.max(Math.abs(u), Math.abs(v)) ** 2
    s.ico(x + u * Math.max(0, w / 2 - r), y + h * heap - r * 0.35, v * Math.max(0, d / 2 - r), r, colors, {
      jag: o.round ? 0.06 : 0.24,
      squash: 0.82,
      seed: seed * 7 + i,
      flat: 0.4
    })
  }
}

export const luminance = (color: string): number => {
  const n = Number.parseInt(color.slice(1), 16)
  return (0.3 * (n >>> 16) + 0.59 * ((n >>> 8) & 255) + 0.11 * (n & 255)) / 255
}

/** Kolor, który odcina się od tła */
export const against = (background: string, dark: string, light: string): string => (luminance(background) > 0.42 ? dark : light)

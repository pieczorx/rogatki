import {hash} from '../../../../../shared/random.ts'
import {type Shape, shade, type Vec} from '../../../kit.ts'
import {figure, on, plate, type Wall, wall} from '../../miasto/klocki.ts'
import {beam, stick} from '../../tools.ts'

// Klocki, z których stoją cuda świata: wieże z pasów, kopuły, łuki na wylot, azjatyckie dachy i palmy

export type Pt = readonly [number, number]
export interface Level {
  y: number
  p: readonly Pt[]
}
export interface Paint {
  color: string
  glow?: number
  gloss?: number
  neon?: number
}

/** Wielokąt foremny, punkty przeciwnie do ruchu wskazówek patrząc z góry */
export const ngon = (n: number, r: number, turn = 0, x = 0, z = 0, rz = r): Pt[] =>
  Array.from({length: n}, (_, i): Pt => {
    const a = (i / n) * Math.PI * 2 + turn
    return [x + Math.cos(a) * r, z - Math.sin(a) * rz]
  })

export const rect = (w: number, d: number, x = 0, z = 0): Pt[] => [
  [x - w / 2, z + d / 2],
  [x + w / 2, z + d / 2],
  [x + w / 2, z - d / 2],
  [x - w / 2, z - d / 2]
]

/** Prostokąt ze ściętymi albo wciętymi narożnikami */
export const cut = (w: number, d: number, c: number, x = 0, z = 0): Pt[] => {
  const [a, b] = [w / 2, d / 2]
  return [
    [x - a + c, z + b],
    [x + a - c, z + b],
    [x + a, z + b - c],
    [x + a, z - b + c],
    [x + a - c, z - b],
    [x - a + c, z - b],
    [x - a, z - b + c],
    [x - a, z + b - c]
  ]
}

/** Ściany między kolejnymi przekrojami o tej samej liczbie punktów: z tego są wieże, żagle i skręcone kominy */
export function loft(
  s: Shape,
  levels: readonly Level[],
  paint: string | ((k: number, i: number) => Paint | string | null),
  top?: string
): Shape {
  for (let k = 0; k < levels.length - 1; k++) {
    const [low, high] = [levels[k]!, levels[k + 1]!]
    const n = low.p.length
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n
      const c = typeof paint === 'string' ? paint : paint(k, i)
      // Bok, który narysuje kto inny
      if (c === null) continue
      const [a, b, d, e] = [low.p[i]!, low.p[j]!, high.p[j]!, high.p[i]!]
      const draw = (q: Shape, color: string, glow = 0): Shape =>
        q.quad([a[0], low.y, a[1]], [b[0], low.y, b[1]], [d[0], high.y, d[1]], [e[0], high.y, e[1]], color, glow)
      if (typeof c === 'string') draw(s, c)
      else
        s.as({gloss: c.gloss ?? 0, neon: c.neon ?? 0, ...(c.glow || c.neon ? {season: 'czysty' as const} : {})}, q =>
          draw(q, c.color, c.glow)
        )
    }
  }
  const last = levels.at(-1)!
  return top ? s.prism(last.p, last.y - 0.001, 0.001, top) : s
}

export interface Skin {
  glass: string
  wall: string
  /** Ile kondygnacji udaje jeden pas */
  floors: number
  /** Udział okien, które świecą nocą */
  lit?: number
  /** Jaka część pasa to szkło */
  part?: number
  /** Najdłuższa szyba; krótsze szyby to więcej osobnych świateł w nocy */
  pane?: number
  seed?: number
  /** Pionowe żebra na każdym narożniku i co tyle szyb */
  ribs?: string
  rib?: number
  /** Numery boków do narysowania, gdy resztę i tak zasłania sąsiednia bryła */
  only?: readonly number[]
}

/** Elewacja wieżowca: pas muru, pas szkła, i tak do góry. Przekrój zmienia się liniowo z `from` w `to`. */
export function tower(s: Shape, from: readonly Pt[], to: readonly Pt[], y0: number, y1: number, o: Skin): Shape {
  const n = from.length
  const part = o.part ?? 0.62
  const at = (i: number, u: number, t: number, out = 0): Vec => {
    const j = (i + 1) % n
    const [a, b, c, d] = [from[i]!, from[j]!, to[i]!, to[j]!]
    const lx = a[0] + (b[0] - a[0]) * u
    const lz = a[1] + (b[1] - a[1]) * u
    const hx = c[0] + (d[0] - c[0]) * u
    const hz = c[1] + (d[1] - c[1]) * u
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1
    return [lx + (hx - lx) * t - ((b[1] - a[1]) / l) * out, y0 + (y1 - y0) * t, lz + (hz - lz) * t + ((b[0] - a[0]) / l) * out]
  }
  for (let i = 0; i < n; i++) {
    if (o.only && !o.only.includes(i)) continue
    const [a, b] = [from[i]!, from[(i + 1) % n]!]
    const m = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / (o.pane ?? 0.6)))
    for (let k = 0; k < o.floors; k++) {
      const [t0, t1, t2] = [k / o.floors, (k + 1 - part) / o.floors, (k + 1) / o.floors]
      s.quad(at(i, 0, t0), at(i, 1, t0), at(i, 1, t1), at(i, 0, t1), o.wall)
      s.as({gloss: 0.85, neon: 0, season: 'czysty'}, q => {
        for (let j = 0; j < m; j++) {
          const h = hash(k, i * 31 + j, (o.seed ?? 1) + 77)
          const lit = (h & 255) / 255 < (o.lit ?? 0.55) ? 1 : 0
          // Każda szyba odbija inny kawałek nieba
          const tone = shade(o.glass, 0.93 + ((h >>> 9) & 7) * 0.02)
          q.quad(at(i, j / m, t1), at(i, (j + 1) / m, t1), at(i, (j + 1) / m, t2), at(i, j / m, t2), tone, lit)
        }
      })
    }
    if (o.ribs) {
      const w = (o.rib ?? 0.03) / Math.hypot(b[0] - a[0], b[1] - a[1])
      for (let j = 0; j < m; j++) {
        const u = j / m
        s.quad(at(i, u, 0, 0.012), at(i, u + w, 0, 0.012), at(i, u + w, 1, 0.012), at(i, u, 1, 0.012), o.ribs)
      }
    }
  }
  return s
}

/** Światło reflektorów na murze: w dzień prawie go nie ma, a nocą budowla wychodzi z ciemności */
export function flood(s: Shape, draw: (s: Shape) => void, power = 0.1): Shape {
  const from = s.fx.length
  draw(s)
  // Dopiero po fakcie, bo części doklejone przez `add` mają własne cechy. Szyby i lampy świecą po swojemu.
  for (let i = from; i < s.fx.length; i += 4) if (!s.fx[i] && s.fx[i + 1]! < 128) s.fx[i] = 128 + Math.round(power * 127)
  return s
}

export const lit = (s: Shape, draw: (s: Shape) => void, power = 1): Shape => s.as({neon: power, season: 'czysty'}, draw)

export const water = (s: Shape, draw: (s: Shape) => void): Shape => s.as({gloss: 0.9, season: 'czysty'}, draw)

/** Płaski wielokąt na ziemi */
export const field = (s: Shape, p: readonly Pt[], y: number, color: string): Shape => s.prism(p, y - 0.002, 0.002, color)

const DOMES = {
  // Cebula: brzuch szerszy od bębna, potem szpic
  cebula: [
    [0.86, 0],
    [1, 0.16],
    [1.02, 0.3],
    [0.93, 0.48],
    [0.7, 0.67],
    [0.38, 0.83],
    [0.12, 0.93],
    [0, 1]
  ],
  polowa: [
    [1, 0],
    [0.96, 0.26],
    [0.84, 0.52],
    [0.62, 0.77],
    [0.33, 0.94],
    [0, 1]
  ],
  helm: [
    [1, 0],
    [0.97, 0.22],
    [0.84, 0.46],
    [0.6, 0.68],
    [0.28, 0.87],
    [0, 1]
  ]
} as const

export function dome(
  s: Shape,
  x: number,
  y: number,
  z: number,
  r: number,
  h: number,
  color: string,
  kind: keyof typeof DOMES = 'polowa',
  sides = 14
): Shape {
  const rings = DOMES[kind].map(([a, b]) => [a * r, b * h] as const)
  const tones = rings.map((_, i) => shade(color, 0.94 + i * 0.018))
  return s.lathe(x, y, z, rings, tones, sides, Math.PI / sides)
}

/** Złota szpica z kulkami */
export function finial(s: Shape, x: number, y: number, z: number, h: number, color = '#e0ae3a'): Shape {
  s.lathe(
    x,
    y,
    z,
    [
      [h * 0.05, 0],
      [h * 0.16, h * 0.18],
      [h * 0.05, h * 0.34],
      [h * 0.1, h * 0.46],
      [h * 0.03, h * 0.58],
      [0, h]
    ],
    color,
    5
  )
  return s
}

interface Hole {
  a: number
  wide: number
  /** Do tej wysokości ściany otworu są pionowe */
  spring: number
  rise: number
  kind?: 'okragly' | 'ostry' | 'prosty'
  n?: number
}

/** Górny brzeg otworu od lewej do prawej, jako (wzdłuż ściany, w górę) */
function outline(h: Hole): Pt[] {
  const r = h.wide / 2
  if (h.kind === 'prosty')
    return [
      [h.a - r, h.spring],
      [h.a + r, h.spring]
    ]
  const n = h.n ?? 8
  return Array.from({length: n + 1}, (_, i): Pt => {
    const t = (i / n) * 2 - 1
    const up = h.kind === 'ostry' ? 1 - Math.abs(t) ** 1.9 * 0.55 - Math.abs(t) * 0.45 : 0
    const a = Math.PI * (1 - i / n)
    return h.kind === 'ostry' ? [h.a + r * t, h.spring + h.rise * up] : [h.a + Math.cos(a) * r, h.spring + Math.sin(a) * h.rise]
  })
}

/** Ściana z otworem. `deep` ujemne w głąb: glify otworu, a z `back` także ślepa ściana na jego końcu. */
export function pierced(
  s: Shape,
  w: Wall,
  a0: number,
  a1: number,
  y1: number,
  hole: Hole,
  color: string,
  o: {deep?: number; inside?: string; back?: string; glow?: number; y0?: number} = {}
): Shape {
  const y0 = o.y0 ?? 0
  const arc = outline(hole)
  const [l, r] = [arc[0]![0], arc.at(-1)![0]]
  if (l > a0) s.quad(on(w, a0, y0, 0), on(w, l, y0, 0), on(w, l, y1, 0), on(w, a0, y1, 0), color)
  if (r < a1) s.quad(on(w, r, y0, 0), on(w, a1, y0, 0), on(w, a1, y1, 0), on(w, r, y1, 0), color)
  for (let i = 1; i < arc.length; i++) {
    const [p, q] = [arc[i - 1]!, arc[i]!]
    s.quad(on(w, p[0], p[1], 0), on(w, q[0], q[1], 0), on(w, q[0], y1, 0), on(w, p[0], y1, 0), color)
  }
  const d = -(o.deep ?? 0)
  if (!d) return s
  const inside = o.inside ?? shade(color, 0.8)
  const rim: Pt[] = [[l, y0], ...arc, [r, y0]]
  for (let i = 1; i < rim.length; i++) {
    const [p, q] = [rim[i - 1]!, rim[i]!]
    s.quad(on(w, p[0], p[1], d), on(w, q[0], q[1], d), on(w, q[0], q[1], 0), on(w, p[0], p[1], 0), inside)
  }
  if (o.back) {
    const mid = on(w, hole.a, y0, d)
    for (let i = 1; i < rim.length; i++) {
      const [p, q] = [rim[i - 1]!, rim[i]!]
      s.tri(mid, on(w, q[0], q[1], d), on(w, p[0], p[1], d), o.back, o.glow ?? 0)
    }
  }
  return s
}

/** Sam otwór jako ciemna naklejka: okna i wnęki, na które nie patrzy się z bliska */
export function niche(s: Shape, w: Wall, hole: Hole, y0: number, color: string, out = 0.008, glow = 0): Shape {
  const rim: Pt[] = [[hole.a - hole.wide / 2, y0], ...outline(hole), [hole.a + hole.wide / 2, y0]]
  const mid = on(w, hole.a, y0, out)
  for (let i = 1; i < rim.length; i++) {
    const [p, q] = [rim[i - 1]!, rim[i]!]
    s.tri(mid, on(w, q[0], q[1], out), on(w, p[0], p[1], out), color, glow)
  }
  return s
}

/** Mur z bramą na wylot wzdłuż osi Z (`axis` 0) albo X (1); prześwit zostaje pusty aż do ziemi */
export function gate(
  s: Shape,
  x: number,
  z: number,
  w: number,
  d: number,
  h: number,
  hole: Hole,
  color: string,
  o: {axis?: 0 | 1; inside?: string; top?: string; taper?: number} = {}
): Shape {
  const turn = o.axis ? Math.PI / 2 : 0
  const front = wall(x + Math.sin(turn) * (d / 2), z + Math.cos(turn) * (d / 2), turn)
  const back = wall(x - Math.sin(turn) * (d / 2), z - Math.cos(turn) * (d / 2), turn + Math.PI)
  pierced(s, front, -w / 2, w / 2, h, hole, color, {deep: d, inside: o.inside ?? shade(color, 0.72)})
  pierced(s, back, -w / 2, w / 2, h, {...hole, a: -hole.a}, color)
  for (const m of [-1, 1]) {
    const side = wall(
      front.x + front.rx * ((m * w) / 2) - (front.ox * d) / 2,
      front.z + front.rz * ((m * w) / 2) - (front.oz * d) / 2,
      turn + (m * Math.PI) / 2
    )
    plate(s, side, 0, 0, d, h, shade(color, 0.96), 0)
  }
  const [bw, bd] = o.axis ? [d, w] : [w, d]
  return s.prism(rect(bw, bd, x, z), h - 0.001, 0.001, o.top ?? color)
}

/** Blanki wzdłuż prostej */
export function merlons(s: Shape, a: Pt, b: Pt, y: number, n: number, color: string, h = 0.1, t = 0.06): Shape {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1])
  const alongX = Math.abs(b[0] - a[0]) > Math.abs(b[1] - a[1])
  for (let i = 0; i < n; i++) {
    const k = (i + 0.5) / n
    const wide = (l / n) * 0.58
    s.box(a[0] + (b[0] - a[0]) * k, y, a[1] + (b[1] - a[1]) * k, alongX ? wide : t, h, alongX ? t : wide, color)
  }
  return s
}

/**
 * Azjatycki dach: wklęsła połać i narożniki zadarte do góry. (w, d) to mury, `over` okap, `ridge` kalenica
 * wzdłuż X (ujemna wzdłuż Z), `y` to dół okapu.
 */
export function swoop(
  s: Shape,
  x: number,
  y: number,
  z: number,
  w: number,
  d: number,
  h: number,
  color: string,
  o: {over?: number; lift?: number; ridge?: number; rim?: string; under?: string; steps?: number; crest?: string; flat?: number} = {}
): Shape {
  const over = o.over ?? 0.14
  const lift = o.lift ?? 0.1
  const m = 4
  const [W, D] = [w / 2 + over, d / 2 + over]
  // `flat` ucina dach w tej części wysokości: na nim stoi następne piętro
  const stop = o.flat ?? 1
  const [rx, rz] = [Math.max(0, o.ridge ?? 0) / 2, Math.max(0, -(o.ridge ?? 0)) / 2]
  const ring = (t: number, y1: number): Vec[] => {
    const [a, b] = [W + (rx - W) * t, D + (rz - D) * t]
    const corner: Pt[] = [
      [-a, b],
      [a, b],
      [a, -b],
      [-a, -b]
    ]
    return corner.flatMap((p, k) => {
      const q = corner[(k + 1) % 4]!
      return Array.from({length: m}, (_, i): Vec => {
        const u = i / m
        const bent = Math.abs(u * 2 - 1) ** 2.4 * lift * (1 - t) ** 2
        return [x + p[0] + (q[0] - p[0]) * u, y + y1 + bent, z + p[1] + (q[1] - p[1]) * u]
      })
    })
  }
  const steps = o.steps ?? 3
  const rings = Array.from({length: steps + 1}, (_, k) => {
    const t = (k / steps) * stop
    return ring(t, 0.03 + h * t ** 1.45)
  })
  const n = m * 4
  for (let k = 0; k < steps; k++)
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n
      const [a, b, c, e] = [rings[k]![i]!, rings[k]![j]!, rings[k + 1]![j]!, rings[k + 1]![i]!]
      s.quad(a, b, c, e, shade(color, (k % 2 ? 1.05 : 0.97) + (i % 2) * 0.04))
    }
  const rim = o.rim ?? shade(color, 0.7)
  const low = ring(0, 0)
  const inner = ring(over / Math.min(W, D), 0)
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n
    s.quad(low[i]!, low[j]!, rings[0]![j]!, rings[0]![i]!, rim)
    s.quad(low[j]!, low[i]!, inner[i]!, inner[j]!, o.under ?? shade(rim, 0.75))
  }
  const crest = o.crest ?? rim
  const thick = Math.min(0.05, h * 0.12)
  // Grzbiety na krawędziach połaci i kalenica z łbami smoków na końcach
  for (let k = 0; k < 4; k++) {
    for (let j = 0; j < steps; j++) {
      const [a, b] = [rings[j]![k * m]!, rings[j + 1]![k * m]!]
      beam(s, [a[0], a[1] + thick * 0.3, a[2]], [b[0], b[1] + thick * 0.3, b[2]], thick, thick, crest, {caps: j === 0})
    }
  }
  if (stop < 1) {
    const last = rings[steps]!
    for (let i = 0; i < n; i++) s.tri(last[i]!, last[(i + 1) % n]!, [x, last[m / 2]![1], z], crest)
  }
  if (stop === 1 && (rx || rz)) {
    const top = y + 0.03 + h
    s.box(x, top - thick * 0.3, z, rx ? rx * 2 : thick * 1.5, thick * 1.6, rz ? rz * 2 : thick * 1.5, crest)
    for (const e of [-1, 1]) s.box(x + e * rx, top, z + e * rz, thick * 1.8, thick * 3.4, thick * 1.8, crest, {taper: 0.6})
  }
  return s
}

/** Rząd kolumn między dwoma punktami */
export function columns(
  s: Shape,
  a: Pt,
  b: Pt,
  n: number,
  y: number,
  h: number,
  r: number,
  color: string,
  o: {sides?: number; cap?: string} = {}
): Shape {
  for (let i = 0; i < n; i++) {
    const k = n === 1 ? 0.5 : i / (n - 1)
    const [x, z] = [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]
    s.lathe(
      x,
      y,
      z,
      [
        [r, 0],
        [r * 0.84, h]
      ],
      color,
      o.sides ?? 6
    )
    if (o.cap) s.box(x, y + h - r * 0.9, z, r * 2.7, r * 0.9, r * 2.7, o.cap, {bottom: true})
  }
  return s
}

/** Palma: pochylony pień i pióropusz */
export function palm(s: Shape, x: number, z: number, h: number, seed = 1, y = 0): Shape {
  const k = hash(seed, 17)
  const a = ((k & 255) / 255) * Math.PI * 2
  const lean = 0.05 + ((k >>> 8) & 7) * 0.012
  const [tx, tz] = [x + Math.cos(a) * h * lean, z + Math.sin(a) * h * lean]
  s.tube(
    [
      [x, y, z],
      [x + (tx - x) * 0.3, y + h * 0.5, z + (tz - z) * 0.3],
      [tx, y + h, tz]
    ],
    h * 0.045,
    '#9a7a52',
    {sides: 4, r2: h * 0.028, caps: false}
  )
  s.as({season: 'igly', sway: 0.22}, q => {
    for (let i = 0; i < 7; i++) {
      const b = a + (i / 7) * Math.PI * 2
      const [c, d] = [Math.cos(b), Math.sin(b)]
      const l = h * (0.36 + ((k >>> (i + 3)) & 3) * 0.03)
      const w = h * 0.075
      const mid: Vec = [tx + c * l * 0.55, y + h * 1.1, tz + d * l * 0.55]
      const end: Vec = [tx + c * l, y + h * 0.88, tz + d * l]
      const p: Vec = [mid[0] - d * w, mid[1] - h * 0.05, mid[2] + c * w]
      const r: Vec = [mid[0] + d * w, mid[1] - h * 0.05, mid[2] - c * w]
      const root: Vec = [tx, y + h, tz]
      const [m, n] = i % 2 ? ['#5f9a3c', '#4d8436'] : ['#6ca844', '#568f3a']
      q.tri(root, p, mid, m!).tri(root, mid, r, n!).tri(p, end, mid, m!).tri(mid, end, r, n!)
      q.tri(root, mid, p, '#3f6e30').tri(root, r, mid, '#3f6e30').tri(p, mid, end, '#3f6e30').tri(mid, r, end, '#3f6e30')
    }
  })
  return s
}

const COATS = ['#d2563f', '#3f7fb5', '#e3b23c', '#5f9a5a', '#a56bb0', '#e9e2d2', '#e08a4a', '#4aa3a0'] as const
const FUR = ['#5a3f2c', '#c98a3f', '#33343c', '#cfd0cc'] as const

/** Turyści: bez nich nie widać, jak to jest wielkie */
export function tourists(s: Shape, spots: readonly Pt[], seed: number, y = 0.012): Shape {
  for (const [i, [x, z]] of spots.entries()) {
    const k = hash(i, seed, 5)
    figure(s, x, z, 0.3 + (k & 3) * 0.015, COATS[(k >>> 3) % COATS.length]!, {y, hair: FUR[(k >>> 7) % FUR.length]!})
  }
  return s
}

/** Reflektor w trawniku, który oświetla budowlę */
export function spotlight(s: Shape, x: number, z: number, y = 0): Shape {
  s.box(x, y, z, 0.07, 0.04, 0.07, '#3a3d46')
  return lit(s, q => q.box(x, y + 0.04, z, 0.05, 0.012, 0.05, '#ffe9b8'), 0.8)
}

/** Kratownica między dwoma przekrojami: krzyżulce na każdej ściance i pas na górze */
export function lattice(s: Shape, low: Level, high: Level, t: number, color: string, o: {cross?: boolean; ring?: boolean} = {}): Shape {
  const n = low.p.length
  const v = (l: Level, i: number): Vec => [l.p[i % n]![0], l.y, l.p[i % n]![1]]
  for (let i = 0; i < n; i++) {
    beam(s, v(low, i), v(high, i), t, t, color)
    if (o.cross !== false) {
      stick(s, v(low, i), v(high, i + 1), t * 0.42, color)
      stick(s, v(low, i + 1), v(high, i), t * 0.42, color)
    }
    if (o.ring !== false) beam(s, v(high, i), v(high, i + 1), t * 0.7, t * 0.7, color)
  }
  return s
}

/** Czerwone światełka dla samolotów */
export const beacon = (s: Shape, x: number, y: number, z: number, r = 0.05): Shape =>
  lit(s, q => q.box(x, y, z, r, r, r, '#ff4a3a', {bottom: true}))

export interface Rock {
  seed: number
  colors: readonly string[]
  /** Bok jednej ścianki */
  step?: number
  /** Kolor płaskich miejsc, np. trawa na półkach */
  flat?: string
  jag?: number
}

/** Góra z siatki wysokości. `height` dostaje (x, z); poniżej zera nic nie ma, więc zbocze samo kończy się na ziemi. */
export function crag(s: Shape, w: number, d: number, x0: number, z0: number, height: (x: number, z: number) => number, o: Rock): Shape {
  const step = o.step ?? 0.4
  const [nx, nz] = [Math.max(1, Math.round(w / step)), Math.max(1, Math.round(d / step))]
  const jag = o.jag ?? 0.12
  const at = (i: number, j: number): Vec => {
    const edge = i === 0 || j === 0 || i === nx || j === nz
    const h = hash(i, j, o.seed)
    const [dx, dz] = edge ? [0, 0] : [((h & 255) / 255 - 0.5) * step * 0.55, (((h >>> 8) & 255) / 255 - 0.5) * step * 0.55]
    const x = x0 - w / 2 + (w * i) / nx + dx
    const z = z0 - d / 2 + (d * j) / nz + dz
    const y = height(x, z)
    return [x, y <= 0 ? 0 : Math.max(0, y + (((h >>> 16) & 255) / 255 - 0.5) * jag), z]
  }
  const tri = (a: Vec, b: Vec, c: Vec, k: number): void => {
    if (a[1] + b[1] + c[1] < 0.001) return
    const [ux, uy, uz] = [b[0] - a[0], b[1] - a[1], b[2] - a[2]]
    const [vx, vy, vz] = [c[0] - a[0], c[1] - a[1], c[2] - a[2]]
    const [nx1, ny, nz1] = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx]
    const up = ny / (Math.hypot(nx1, ny, nz1) || 1)
    s.tri(a, b, c, o.flat && up > 0.72 ? shade(o.flat, 0.94 + (k % 5) * 0.03) : o.colors[k % o.colors.length]!)
  }
  for (let i = 0; i < nx; i++)
    for (let j = 0; j < nz; j++) {
      const [a, b, c, e] = [at(i, j + 1), at(i + 1, j + 1), at(i + 1, j), at(i, j)]
      const k = hash(i, j, o.seed + 9)
      if (k & 32) {
        tri(a, b, c, k)
        tri(a, c, e, k >>> 6)
      } else {
        tri(a, b, e, k)
        tri(b, c, e, k >>> 6)
      }
    }
  return s
}

/** Bryła z przekrojów (x, y) ustawionych wzdłuż osi Z, od tyłu do przodu; punkty przeciwnie do wskazówek patrząc od +Z */
export function hull(
  s: Shape,
  sections: readonly {z: number; p: readonly Pt[]}[],
  paint: string | ((k: number, i: number) => string)
): Shape {
  for (let k = 0; k < sections.length - 1; k++) {
    const [a, b] = [sections[k]!, sections[k + 1]!]
    const n = a.p.length
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n
      const c = typeof paint === 'string' ? paint : paint(k, i)
      s.quad([b.p[i]![0], b.p[i]![1], b.z], [a.p[i]![0], a.p[i]![1], a.z], [a.p[j]![0], a.p[j]![1], a.z], [b.p[j]![0], b.p[j]![1], b.z], c)
    }
  }
  for (const [e, m] of [
    [sections[0]!, -1],
    [sections.at(-1)!, 1]
  ] as const) {
    const mid = e.p.reduce(([x, y], [px, py]): [number, number] => [x + px / e.p.length, y + py / e.p.length], [0, 0] as [number, number])
    for (let i = 0; i < e.p.length; i++) {
      const [p, q] = [e.p[i]!, e.p[(i + 1) % e.p.length]!]
      const [u, v] = m > 0 ? [p, q] : [q, p]
      s.tri([mid[0], mid[1], e.z], [u[0], u[1], e.z], [v[0], v[1], e.z], typeof paint === 'string' ? paint : paint(0, i))
    }
  }
  return s
}

/** Skała o pionowych ścianach w warstwach: obrys poszarpany, każda warstwa odrobinę inna i odrobinę węższa */
export function cliff(
  s: Shape,
  p: readonly Pt[],
  y0: number,
  y1: number,
  seed: number,
  colors: readonly string[],
  o: {jag?: number; step?: number; layer?: number; lean?: number; top?: string; bottom?: string} = {}
): Shape {
  const step = o.step ?? 0.45
  const jag = o.jag ?? 0.07
  const edge: Pt[] = p.flatMap((a, i): Pt[] => {
    const b = p[(i + 1) % p.length]!
    const m = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / step))
    return Array.from({length: m}, (_, j): Pt => [a[0] + ((b[0] - a[0]) * j) / m, a[1] + ((b[1] - a[1]) * j) / m])
  })
  const [cx, cz] = [p.reduce((t, q) => t + q[0], 0) / p.length, p.reduce((t, q) => t + q[1], 0) / p.length]
  const n = Math.max(1, Math.round((y1 - y0) / (o.layer ?? 0.42)))
  const levels = Array.from({length: n + 1}, (_, k): Level => {
    const t = k / n
    return {
      y: y0 + (y1 - y0) * t,
      p: edge.map(([x, z], i): Pt => {
        const h = hash(i, k, seed)
        const l = Math.hypot(x - cx, z - cz) || 1
        // Tylko do środka: po drugiej stronie skały bywa tor
        const inward = (jag * ((h & 255) / 255) + (o.lean ?? 0) * t) / l
        return [x + (cx - x) * inward, z + (cz - z) * inward]
      })
    }
  })
  loft(s, levels, (k, i) => shade(colors[k % colors.length]!, 0.97 + (hash(i, k, seed + 1) % 7) * 0.01))
  if (o.bottom) s.prism([...levels[0]!.p].reverse(), y0, 0, o.bottom)
  return s.prism(levels.at(-1)!.p, y1 - 0.001, 0.001, o.top ?? colors[0]!)
}

/** Trójkąt albo czworokąt widoczny z obu stron: liście, tkaniny, płetwy */
export function flap(s: Shape, p: readonly Vec[], color: string, back: string = color): Shape {
  for (let i = 1; i < p.length - 1; i++) s.tri(p[0]!, p[i]!, p[i + 1]!, color).tri(p[0]!, p[i + 1]!, p[i]!, back)
  return s
}

/** Płaskorzeźba z siatki: `f` daje wysunięcie dla (u, v) z przedziału 0-1 albo null tam, gdzie nic nie ma */
export function relief(
  s: Shape,
  w: Wall,
  a: number,
  y: number,
  wide: number,
  h: number,
  nu: number,
  nv: number,
  f: (u: number, v: number) => number,
  paint: (u: number, v: number, out: number) => string
): Shape {
  const at = (i: number, j: number): Vec => on(w, a + (i / nu - 0.5) * wide, y + (j / nv) * h, f(i / nu, j / nv))
  for (let i = 0; i < nu; i++)
    for (let j = 0; j < nv; j++) {
      const [u, v] = [(i + 0.5) / nu, (j + 0.5) / nv]
      const c = paint(u, v, f(u, v))
      const [p, q, r, e] = [at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)]
      if (u < 0.5) s.tri(p, q, r, c).tri(p, r, e, c)
      else s.tri(p, q, e, c).tri(q, r, e, c)
    }
  return s
}

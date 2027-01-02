import {hash, type Random} from '../../../../shared/random.ts'
import {Shape, shade, type Vec} from '../../kit.ts'
import {
  door,
  figure,
  glass,
  letters,
  neon,
  nth,
  ogien,
  on,
  pane,
  plate,
  spin,
  spread,
  T,
  textWidth,
  wall,
  wallOf
} from '../miasto/klocki.ts'
import {beam, stick, turned} from '../tools.ts'
import {DECHY, DESKI} from './port-klocki.ts'

// Drobiazgi morskich kurortów: pokłady, strzecha, kapcie, dmuchany flaming, ryby, rekin w okularach i ośmiornica

const {PI} = Math
export const TAU = PI * 2
/** Tafla wody względem lądu */
export const WODA = -0.22
type P2 = readonly [number, number]

// --- Pale i pokłady ---

/** Pale od dna do `top`; zielone kończy się tam, gdzie sięga fala */
export function slupy(s: Shape, at: readonly P2[], top: number, r = 0.05, color = '#7a634a', czubek = false, boki = 4): Shape {
  for (const [x, z] of at)
    s.lathe(
      x,
      0,
      z,
      [[r * 1.3, -0.6], [r * 1.24, -0.15], [r * 1.16, top], ...(czubek ? ([[0, top]] as const) : [])],
      ['#4f6b3f', color, shade(color, 1.3)],
      boki,
      PI / boki
    )
  return s
}

/** Pokład z desek: każda deska ma wierzch i boki, a spód robi im jedna wspólna płyta. `along` to kierunek chodzenia. */
export function poklad(
  s: Shape,
  x0: number,
  z0: number,
  x1: number,
  z1: number,
  o: {along?: 'x' | 'z'; board?: number; colors?: readonly string[]; seed?: number; y?: number; spod?: string} = {}
): Shape {
  const y = o.y ?? DESKI
  const colors = o.colors ?? DECHY
  const wzdluzZ = (o.along ?? 'z') === 'z'
  const [u0, u1, v0, v1] = wzdluzZ ? [z0, z1, x0, x1] : [x0, x1, z0, z1]
  const n = Math.max(1, Math.round((u1 - u0) / (o.board ?? 0.22)))
  const w = (u1 - u0) / n
  return s.as({season: 'odsniezany'}, q => {
    q.box((x0 + x1) / 2, y - 0.09, (z0 + z1) / 2, x1 - x0 - 0.05, 0.055, z1 - z0 - 0.02, o.spod ?? '#5f4c3a', {bottom: true})
    for (let i = 0; i < n; i++) {
      const h = hash(i, o.seed ?? 1, 23)
      const u = u0 + (i + 0.5) * w
      const long = v1 - v0 - 0.03 + ((h & 7) / 7) * 0.05
      const c = nth(colors, h >> 4)
      const t = 0.036 + ((h >> 8) & 3) * 0.0015
      if (wzdluzZ) q.box((v0 + v1) / 2, y - 0.036, u, long, t, w * 0.9, c)
      else q.box(u, y - 0.036, (v0 + v1) / 2, w * 0.9, t, long, c)
    }
  })
}

/** Drabinka, po której wychodzi się z morza; `dx`, `dz` pokazują od burty w wodę */
export function zejscie(s: Shape, x: number, z: number, y: number, dx: number, dz: number, color = '#d5dade'): Shape {
  for (const m of [-0.06, 0.06]) {
    const [px, pz] = [x + dz * m, z + dx * m]
    stick(s, [px, y + 0.16, pz], [px + dx * 0.05, -0.34, pz + dz * 0.05], 0.011, color)
    stick(s, [px, y + 0.16, pz], [px - dx * 0.1, y, pz - dz * 0.1], 0.011, color)
  }
  for (let i = 0; i < 3; i++) {
    const t = -0.24 + (i * (y + 0.22)) / 2.5
    const [px, pz] = [x + dx * 0.04, z + dz * 0.04]
    stick(s, [px + dz * 0.06, t, pz + dx * 0.06], [px - dz * 0.06, t, pz - dx * 0.06], 0.009, color)
  }
  return s
}

// --- Strzecha ---

/** Narożniki kwadratu przeciwnie do zegara, licząc od frontu */
const rog = (k: number): P2 => nth([[-1, 1] as const, [1, 1] as const, [1, -1] as const, [-1, -1] as const], k)

const SLOMA = ['#c2a264', '#b39155', '#cfb277', '#a5834a'] as const

/**
 * Strzecha: kilka warstw trawy, każda zachodzi na poprzednią i ma postrzępiony brzeg. Kopertowa z kalenicą wzdłuż X,
 * a z `okragla` stożek. (x, y, z) to środek na wysokości muru, `w` i `d` liczą się razem z okapem.
 */
export function strzecha(
  s: Shape,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  o: {ridge?: number; okragla?: boolean; warstwy?: number; paski?: number; kolory?: readonly string[]; seed?: number; czub?: string} = {}
): Shape {
  const T0 = o.warstwy ?? 3
  const m = o.paski ?? 6
  const boki = o.okragla ? 1 : 4
  const n = o.okragla ? m * 3 : m * 4
  const kolory = o.kolory ?? SLOMA
  const ridge = (o.ridge ?? 0) / 2
  const at = (i: number, t: number, py: number): Vec => {
    if (boki === 1) {
      const g = (i / n) * TAU
      return [x + Math.cos(g) * (w / 2) * (1 - t), y + py, z - Math.sin(g) * (d / 2) * (1 - t)]
    }
    const k = Math.floor(i / m)
    const f = i / m - k
    const [a, b] = [rog(k), rog(k + 1)]
    const [W, D] = [w / 2 + (ridge - w / 2) * t, (d / 2) * (1 - t)]
    return [x + (a[0] + (b[0] - a[0]) * f) * W, y + py, z + (a[1] + (b[1] - a[1]) * f) * D]
  }
  // U dołu dach się wypłaszcza, więc deszcz skacze z niego prosto do morza
  const wys = (t: number): number => h * t ** 1.22
  const grubo = 0.055
  for (let k = 0; k < T0; k++) {
    const [low, high] = [k ? k / T0 - 0.07 : 0, (k + 1) / T0]
    for (let i = 0; i < n; i++) {
      const g = hash(i, k, o.seed ?? 1)
      const c = shade(nth(kolory, g >> 3), 0.9 + k * 0.05 + ((g >> 9) & 3) * 0.02)
      // Źdźbło wydłuża się po własnej prostej, więc między sąsiadami nie robią się szpary
      const e = 1 + ((g >> 12) & 7) * (k ? 0.024 : 0.012)
      const t0 = high + (low - high) * e
      const y1 = wys(high) + 0.012
      const y0 = y1 + (wys(low) + grubo - y1) * e
      s.quad(at(i, t0, y0), at(i + 1, t0, y0), at(i + 1, high, y1), at(i, high, y1), c)
      if (!k) s.quad(at(i, 0.035, -0.03), at(i + 1, 0.035, -0.03), at(i + 1, t0, y0), at(i, t0, y0), shade(c, 0.7))
    }
  }
  const krok = o.okragla ? 1 : m
  for (let i = krok; i + krok < n; i += krok) s.tri(at(0, 0.035, -0.03), at(i + krok, 0.035, -0.03), at(i, 0.035, -0.03), '#6f5836')
  const top = y + h
  const ciemna = shade(nth(kolory, 1), 0.8)
  if (ridge) {
    s.barrel(x, top + 0.005, z, 0.055, ridge * 2 + 0.16, nth(kolory, 2), {sides: 6, cap: ciemna})
    for (const a of [-1, 0, 1]) s.barrel(x + a * ridge * 0.9, top + 0.006, z, 0.064, 0.035, ciemna, {sides: 6})
  } else
    s.lathe(
      x,
      top - 0.07,
      z,
      [
        [0.1, 0],
        [0.05, 0.09],
        [0.085, 0.15],
        [0, 0.27]
      ],
      [nth(kolory, 2), o.czub ?? ciemna, nth(kolory, 0)],
      6
    )
  return s
}

// --- Kapcie ---

export interface Kapec {
  /** Kolor kratki na przyszwie: rząd od palców do kostki, kolumna w poprzek */
  wzor: (row: number, col: number) => string
  podeszwa: string
  wkladka: string
  futro: string
  ozdoba?: 'pompon' | 'krolik' | 'kotwica'
  /** Kolor ozdoby */
  akcent: string
}

export const KAPCIE: readonly Kapec[] = [
  // Te, które każdy dziadek ma od zawsze
  {
    wzor: (r, c) => (r % 2 && c % 2 ? '#7d2420' : r % 2 || c % 2 ? '#c23a30' : '#e9dcc0'),
    podeszwa: '#5a3a28',
    wkladka: '#e8c98a',
    futro: '#f4ead2',
    ozdoba: 'pompon',
    akcent: '#f4ead2'
  },
  {
    wzor: (r, c) => (r === 3 && c > 1 && c < 4 ? '#f6d5dd' : '#f3b6c6'),
    podeszwa: '#d9829a',
    wkladka: '#fbe6ea',
    futro: '#fff6f4',
    ozdoba: 'krolik',
    akcent: '#fbe6ea'
  },
  {
    wzor: (r, c) => (r % 2 ? '#2f6fa0' : c % 2 ? '#3c83b6' : '#387cae'),
    podeszwa: '#e9e2d0',
    wkladka: '#f0bf2a',
    futro: '#f4f1e6',
    ozdoba: 'kotwica',
    akcent: '#f4f1e6'
  }
]

const pol = (t: number): number => {
  // Połowa szerokości stopy od pięty (-0.5) do palców (0.5)
  const at: readonly P2[] = [
    [-0.5, 0.08],
    [-0.42, 0.15],
    [-0.12, 0.145],
    [0.2, 0.2],
    [0.38, 0.17],
    [0.5, 0.07]
  ]
  for (let i = 1; i < at.length; i++) {
    const [[a, p], [b, q]] = [at[i - 1]!, at[i]!]
    if (t <= b) return p + ((q - p) * (t - a)) / (b - a)
  }
  return 0.07
}

const przyszwa = (s: Shape, o: Kapec, rows: number, cols: number): void => {
  const at = (r: number, c: number): Vec => {
    const t = 0.5 - (r / rows) * 0.52
    const g = (c / cols) * PI
    return [Math.cos(g) * pol(t) * 1.03, 0.06 + Math.sin(g) * (0.24 - ((t + 0.02) / 0.52) ** 2 * 0.15), t]
  }
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < cols; c++) {
      const k = [at(r, c + 1), at(r, c), at(r + 1, c), at(r + 1, c + 1)] as const
      s.quad(...k, o.wzor(rows > 1 ? r : 1, c))
      if (r === rows - 1) s.quad(k[1], k[0], k[3], k[2], shade(o.wkladka, 0.7))
    }
  // Noska nie widać z boku, ale z przodu byłaby dziura
  for (let c = 0; c < cols; c++) s.tri([0, 0.06, 0.5], at(0, c), at(0, c + 1), o.wzor(0, c))
}

/** Kapeć noskiem na +Z, długi na 1 */
export function kapec(o: Kapec): Shape {
  const s = new Shape()
  const t = [0.5, 0.38, 0.2, -0.12, -0.42, -0.5]
  const plan: P2[] = [...t.map((v): P2 => [pol(v), v]), ...t.toReversed().map((v): P2 => [-pol(v), v])]
  s.prism(plan, 0, 0.065, o.podeszwa, {top: o.wkladka, bottom: true})
  przyszwa(s, o, 4, 5)
  const brzeg = Array.from({length: 6}, (_, i): Vec => {
    const g = (i / 5) * PI
    return [Math.cos(g) * pol(-0.02) * 1.06, 0.06 + Math.sin(g) * 0.24, -0.03]
  })
  s.tube(brzeg, 0.036, o.futro, {sides: 4})
  if (o.ozdoba === 'pompon') s.ico(0, 0.32, 0.12, 0.085, [o.akcent, shade(o.akcent, 0.92)], {jag: 0.2, seed: 3})
  if (o.ozdoba === 'krolik') {
    for (const m of [1, -1]) {
      const ucho = new Shape()
        .box(0, 0, 0, 0.085, 0.3, 0.045, o.wzor(0, 0), {taper: 0.6})
        .box(0, 0.03, 0.022, 0.045, 0.2, 0.006, o.akcent, {taper: 0.6})
      s.add(turned(ucho, -0.35, 0, -0.16 * m), 0.07 * m, 0.26, 0.05)
      s.box(0.06 * m, 0.2, 0.33, 0.03, 0.035, 0.03, T.czern)
    }
    s.box(0, 0.15, 0.415, 0.05, 0.035, 0.04, '#d9607a')
  }
  if (o.ozdoba === 'kotwica') {
    const k = new Shape()
    k.box(0, 0, 0, 0.025, 0.01, 0.16, o.akcent).box(0, 0, -0.045, 0.1, 0.01, 0.025, o.akcent).box(0, 0, 0.075, 0.13, 0.01, 0.028, o.akcent)
    for (const m of [1, -1]) k.box(0.06 * m, 0, 0.05, 0.026, 0.01, 0.05, o.akcent)
    s.add(turned(k, 0.42), 0, 0.256, 0.2)
  }
  return s
}

/** Mały kapeć na sznurku: wisi piętą do góry i kapie */
export function kapciuszek(o: Kapec): Shape {
  const s = new Shape()
  s.box(0, 0, 0, 0.32, 0.07, 0.98, o.podeszwa, {top: o.wkladka, bottom: true})
  przyszwa(s, o, 1, 3)
  return turned(s, PI / 2)
}

// --- Woda i zabawa ---

/** Hamak od punktu do punktu, w paski; zwis liczy się w dół od prostej */
export function hamak(s: Shape, a: Vec, b: Vec, wide: number, sag: number, colors: readonly string[]): Shape {
  const n = 5
  const l = Math.hypot(b[0] - a[0], b[2] - a[2])
  const [nx, nz] = [-(b[2] - a[2]) / l, (b[0] - a[0]) / l]
  const mid = (i: number): Vec => {
    const t = 0.14 + (i / n) * 0.72
    return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - sag * Math.sin(PI * t), a[2] + (b[2] - a[2]) * t]
  }
  const at = (i: number, m: number): Vec => {
    const [p, t] = [mid(i), i / n]
    const w = (wide / 2) * (0.35 + 0.65 * Math.sin(PI * (0.12 + t * 0.76)))
    return [p[0] + nx * w * m, p[1] + 0.045 * Math.abs(m), p[2] + nz * w * m]
  }
  s.as({sway: 0.12, season: 'czysty'}, q => {
    for (let i = 0; i < n; i++)
      for (const m of [-1, 0]) {
        const k = [at(i, m), at(i, m + 1), at(i + 1, m + 1), at(i + 1, m)] as const
        q.quad(...k, nth(colors, i)).quad(k[3], k[2], k[1], k[0], shade(nth(colors, i), 0.85))
      }
  })
  for (const m of [-1, 1]) {
    stick(s, a, at(0, m), 0.006, '#e8dcc0')
    stick(s, b, at(n, m), 0.006, '#e8dcc0')
  }
  return s
}

/** Zjeżdżalnia: rynna przez kolejne punkty, prosto do wody */
export function zjezdzalnia(s: Shape, points: readonly Vec[], wide: number, color: string): Shape {
  const n = points.length
  const ring = points.map((p, i) => {
    const [a, b] = [points[Math.max(0, i - 1)]!, points[Math.min(n - 1, i + 1)]!]
    const l = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1
    const [nx, nz] = [(b[2] - a[2]) / l, -(b[0] - a[0]) / l]
    const w = wide * 0.5
    return [-1, -0.62, 0.62, 1].map((m): Vec => [p[0] + nx * w * m, p[1] + (Math.abs(m) === 1 ? 0.085 : 0), p[2] + nz * w * m])
  })
  return s.as({gloss: 0.7, season: 'czysty'}, q => {
    for (let i = 1; i < n; i++)
      for (let k = 0; k < 3; k++) {
        const e = [ring[i - 1]![k]!, ring[i]![k]!, ring[i]![k + 1]!, ring[i - 1]![k + 1]!] as const
        const c = k === 1 ? '#8fe0ee' : color
        q.quad(e[0], e[1], e[2], e[3], shade(c, k ? 1 : 1.08)).quad(e[3], e[2], e[1], e[0], shade(color, 0.8))
      }
  })
}

/** Dmuchany flaming z gościem w środku; pływa, więc stoi na tafli. Dziobem w +X. */
export function flaming(ring: string, guest: string | null): Shape {
  const s = new Shape().look({season: 'czysty', gloss: 0.5})
  s.lathe(
    0,
    0,
    0,
    [
      [0.2, -0.02],
      [0.24, 0.045],
      [0.2, 0.09],
      [0.135, 0.09],
      [0.1, 0.03]
    ],
    [ring, shade(ring, 1.06), shade(ring, 1.1), ring],
    8
  )
  s.tube(
    [
      [0.19, 0.06, 0],
      [0.27, 0.16, 0],
      [0.235, 0.27, 0],
      [0.235, 0.35, 0],
      [0.3, 0.385, 0]
    ],
    0.034,
    ring,
    {sides: 5, r2: 0.028}
  )
  s.ico(0.31, 0.385, 0, 0.05, shade(ring, 1.05))
    .box(0.365, 0.355, 0, 0.055, 0.035, 0.03, '#fff3e0')
    .box(0.4, 0.338, 0, 0.03, 0.04, 0.026, T.czern)
  for (const m of [1, -1]) s.box(0.322, 0.395, 0.042 * m, 0.016, 0.018, 0.012, T.czern)
  for (const m of [1, -1]) s.box(-0.12, 0.085, 0.13 * m, 0.17, 0.055, 0.05, shade(ring, 1.12), {taper: 0.5})
  if (guest) {
    s.box(-0.04, 0.0, 0, 0.1, 0.14, 0.13, guest, {taper: 0.9}).box(-0.05, 0.14, 0, 0.1, 0.1, 0.1, '#8a6242')
    s.box(0, 0.18, 0, 0.012, 0.028, 0.106, T.czern).box(-0.05, 0.235, 0, 0.2, 0.05, 0.2, '#e8c878', {taper: 0.5})
  }
  return s
}

/** Pochodnia na bambusie: nie gaśnie, gdy burza zabierze prąd */
export function pochodnia(s: Shape, x: number, z: number, y = DESKI, h = 0.5): Shape {
  stick(s, [x, y, z], [x, y + h, z], 0.02, '#b89a5a').cylinder(x, y + h, z, 0.022, 0.06, '#5a3f2a', {sides: 4, r2: 0.04})
  return ogien(s, q =>
    q.lathe(
      x,
      y + h + 0.05,
      z,
      [
        [0.026, 0],
        [0.032, 0.035],
        [0, 0.12]
      ],
      ['#ffb02e', '#ff7a2a'],
      4
    )
  )
}

// --- Ryby ---

type Przekroj = readonly [x: number, y: number, ry: number, rz: number]

/** Bryła z przekrojów wzdłuż X, od nosa do ogona */
function tusza(s: Shape, k: readonly Przekroj[], sides: number, color: (i: number, up: number) => string): Shape {
  const ring = (i: number): Vec[] =>
    Array.from({length: sides}, (_, j): Vec => {
      const g = ((j + 0.5) / sides) * TAU
      const [x, y, ry, rz] = k[i]!
      return [x, y + Math.sin(g) * ry, Math.cos(g) * rz]
    })
  for (let i = 1; i < k.length; i++) {
    const [a, b] = [ring(i - 1), ring(i)]
    for (let j = 0; j < sides; j++) {
      const m = (j + 1) % sides
      s.quad(a[j]!, a[m]!, b[m]!, b[j]!, color(i, Math.sin(((j + 1) / sides) * TAU)))
    }
  }
  return s
}

const pletwa = (s: Shape, a: Vec, b: Vec, c: Vec, color: string): Shape => s.tri(a, b, c, color).tri(a, c, b, shade(color, 0.9))

/** Rybka długa na 1, pyskiem w +X: tylko tyle ścianek, ile widać przez szybę */
export function rybka(color: string, fin: string, pasek = color, tall = 0.3): Shape {
  const s = new Shape().look({season: 'czysty', gloss: 0.4, neon: 0.16})
  tusza(
    s,
    [
      [0.5, 0, 0.001, 0.001],
      [0.2, 0, tall, 0.13],
      [-0.06, 0, tall * 0.95, 0.12],
      [-0.34, 0, 0.05, 0.03]
    ],
    4,
    (i, up) => (i === 2 ? pasek : up > 0.5 ? shade(color, 1.1) : color)
  )
  pletwa(s, [-0.3, 0, 0], [-0.56, 0.24, 0], [-0.46, 0, 0], fin)
  pletwa(s, [-0.3, 0, 0], [-0.46, 0, 0], [-0.56, -0.24, 0], fin)
  pletwa(s, [0.2, tall * 0.7, 0], [-0.14, tall * 1.5, 0], [-0.2, tall * 0.5, 0], fin)
  for (const m of [1, -1])
    for (const [x, y, r, z, c] of [
      [0.27, 0.08, 0.062, 0.115, '#fffdf4'],
      [0.285, 0.085, 0.034, 0.12, T.czern]
    ] as const) {
      const k: Vec[] = [
        [x - r * m, y - r, z * m],
        [x + r * m, y - r, z * m],
        [x + r * m, y + r, z * m],
        [x - r * m, y + r, z * m]
      ]
      s.quad(k[0]!, k[1]!, k[2]!, k[3]!, c)
    }
  return s
}

/** Rekin w okularach, długi na 1, pyskiem w +X */
export function rekin(color = '#6f8798', okulary = '#1d1d24'): Shape {
  const s = new Shape().look({season: 'czysty', gloss: 0.45, neon: 0.1})
  const brzuch = '#eef2ee'
  tusza(
    s,
    [
      [0.5, 0.03, 0.012, 0.014],
      [0.42, 0.022, 0.062, 0.06],
      [0.26, 0.008, 0.11, 0.098],
      [0.06, 0, 0.13, 0.108],
      [-0.14, 0, 0.105, 0.082],
      [-0.32, 0.012, 0.056, 0.042],
      [-0.45, 0.024, 0.022, 0.016]
    ],
    8,
    (i, up) => (up < -0.3 ? brzuch : up > 0.8 ? shade(color, 0.9) : i % 2 ? color : shade(color, 1.05))
  )
  // Płetwa, na którą wszyscy czekają
  for (const m of [1, -1]) {
    const z = 0.014 * m
    const tri = (a: Vec, b: Vec, c: Vec): Shape => (m > 0 ? s.tri(a, b, c, shade(color, 0.95)) : s.tri(a, c, b, shade(color, 0.86)))
    tri([0.12, 0.1, z], [-0.1, 0.1, z], [-0.1, 0.29, 0])
    tri([-0.4, 0.03, z], [-0.48, 0.02, z], [-0.64, 0.24, 0])
    tri([-0.41, 0.03, z], [-0.58, -0.12, 0], [-0.47, 0.03, z])
    pletwa(s, [0.16, -0.03, 0.08 * m], [-0.06, -0.12, 0.27 * m], [0.02, -0.03, 0.09 * m], shade(color, 0.88))
    // Uśmiech z zębami
    const y = -0.032
    s.quad([0.24, y - 0.03, 0.104 * m], [0.43, y + 0.004, 0.064 * m], [0.43, y + 0.016, 0.066 * m], [0.24, y + 0.008, 0.108 * m], '#8a2f3a')
    s.quad([0.43, y + 0.004, 0.064 * m], [0.24, y - 0.03, 0.104 * m], [0.24, y + 0.008, 0.108 * m], [0.43, y + 0.016, 0.066 * m], '#8a2f3a')
    for (let i = 0; i < 4; i++) {
      const [a, w] = [0.27 + i * 0.04, 0.108 - i * 0.0085]
      const p = (dx: number, dy: number, dz: number): Vec => [a + dx, y + dy, (w + dz) * m]
      pletwa(s, p(-0.018, 0.012, 0.006), p(0.018, 0.012, 0.001), p(0, -0.024, 0.004), '#ffffff')
    }
  }
  s.as({gloss: 0.9, neon: 0}, q => {
    q.box(0.345, 0.05, 0, 0.055, 0.05, 0.19, okulary, {bottom: true, taperZ: 0.92, taper: 0.9})
    for (const m of [1, -1])
      q.box(0.27, 0.074, 0.1 * m, 0.16, 0.014, 0.012, okulary, {bottom: true}).box(0.376, 0.07, 0.05 * m, 0.006, 0.018, 0.03, '#8fd0e8')
  })
  return s
}

/** Sama płetwa: reszta domyśla się sama */
export const pletwaNaWodzie = (s: Shape, x: number, z: number, turn: number, color: string, k = 1): Shape => {
  const one = new Shape().look({season: 'czysty', gloss: 0.5})
  for (const m of [1, -1]) {
    const [a, b, c]: Vec[] = [
      [0.07, 0, 0.014 * m],
      [-0.07, 0, 0.014 * m],
      [-0.085, 0.14, 0]
    ]
    if (m > 0) one.tri(a!, b!, c!, color)
    else one.tri(a!, c!, b!, shade(color, 0.85))
  }
  one.tri([-0.07, 0, 0.014], [-0.07, 0, -0.014], [-0.085, 0.14, 0], shade(color, 0.8))
  return s.add(one, x, WODA - 0.01, z, turn, k)
}

/** Macka przez kolejne punkty; `srodek` to oś, do której zwrócone są jasne przyssawki */
export function macka(s: Shape, points: readonly Vec[], r0: number, r1: number, color: string, spod: string, srodek: P2 = [0, 0]): Shape {
  const sides = 6
  const n = points.length
  const ring = points.map((p, k) => {
    const [a, b] = [points[Math.max(0, k - 1)]!, points[Math.min(n - 1, k + 1)]!]
    const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]] as const
    const l = Math.hypot(...d)
    const e = d.map(v => v / l) as [number, number, number]
    // u patrzy od osi, v leży w poprzek
    const out: Vec = [p[0] - srodek[0], 0.35, p[2] - srodek[1]]
    const dot = out[0] * e[0] + out[1] * e[1] + out[2] * e[2]
    const raw = [out[0] - e[0] * dot, out[1] - e[1] * dot, out[2] - e[2] * dot] as const
    const ul = Math.hypot(...raw) || 1
    const u = raw.map(v => v / ul) as [number, number, number]
    const v: Vec = [e[1] * u[2] - e[2] * u[1], e[2] * u[0] - e[0] * u[2], e[0] * u[1] - e[1] * u[0]]
    const r = r0 + ((r1 - r0) * k) / (n - 1)
    return Array.from({length: sides}, (_, i): Vec => {
      const g = ((i + 0.5) / sides) * TAU
      const [c, q] = [Math.cos(g) * r, Math.sin(g) * r]
      return [p[0] + u[0] * c + v[0] * q, p[1] + u[1] * c + v[1] * q, p[2] + u[2] * c + v[2] * q]
    })
  })
  for (let k = 1; k < n; k++)
    for (let i = 0; i < sides; i++) {
      const j = (i + 1) % sides
      const w = i === 2 || i === 3 ? spod : shade(color, k % 2 ? 1 : 0.95)
      s.quad(ring[k - 1]![i]!, ring[k - 1]![j]!, ring[k]![j]!, ring[k]![i]!, w)
    }
  const end = points[n - 1]!
  for (let i = 0; i < sides; i++) s.tri(ring[n - 1]![i]!, ring[n - 1]![(i + 1) % sides]!, end, color)
  return s
}

// --- Dwór ---

/** Kontur czajnika na siatce o boku mniej więcej 1, środek w (0, 0): brzuch, dziobek, ucho i pokrywka */
const CZAJNIK: readonly (readonly P2[])[] = [
  [
    [-0.24, -0.36],
    [0.24, -0.36],
    [0.34, -0.1],
    [0.22, 0.16],
    [-0.22, 0.16],
    [-0.34, -0.1]
  ],
  [
    [0.3, -0.16],
    [0.46, 0.02],
    [0.58, 0.18],
    [0.46, 0.2],
    [0.28, 0.02]
  ],
  [
    [-0.17, 0.19],
    [0.17, 0.19],
    [0.08, 0.29],
    [-0.08, 0.29]
  ],
  [
    [-0.045, 0.3],
    [0.045, 0.3],
    [0.045, 0.39],
    [-0.045, 0.39]
  ],
  [
    [-0.3, 0.02],
    [-0.26, 0.1],
    [-0.5, 0.14],
    [-0.56, 0.06]
  ],
  [
    [-0.56, 0.06],
    [-0.5, 0.14],
    [-0.46, -0.16],
    [-0.54, -0.2]
  ],
  [
    [-0.54, -0.2],
    [-0.46, -0.16],
    [-0.3, -0.2],
    [-0.31, -0.28]
  ]
]

/** Czajnik płaski jak herb: `put` zamienia punkt herbu na miejsce w świecie, a `back` rysuje go od drugiej strony */
export function czajnik(s: Shape, put: (a: number, y: number) => Vec, color: string, back = false): Shape {
  for (const list of CZAJNIK)
    for (let i = 1; i < list.length - 1; i++) {
      const [a, b, c] = [list[0]!, list[i]!, list[i + 1]!].map(([u, v]) => put(u, v)) as [Vec, Vec, Vec]
      // Ucho obchodzi brzuch w drugą stronę, więc zwrot trójkąta bierze się z planu, a nie z kolejności punktów
      const [[ax, ay], [bx, by], [cx, cy]] = [list[0]!, list[i]!, list[i + 1]!]
      const ccw = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax) > 0
      if (ccw !== back) s.tri(a, b, c, color)
      else s.tri(a, c, b, color)
    }
  return s
}

/** Korona na pierścieniu o promieniu `r` */
export function korona(s: Shape, x: number, y: number, z: number, r: number, color = '#f0bf2a', perla = '#cf3a2e'): Shape {
  return s.as({gloss: 0.7, season: 'czysty'}, q => {
    q.cylinder(x, y, z, r, r * 0.5, color, {sides: 6, r2: r * 1.08, top: '#7a2f5a'})
    for (let i = 0; i < 6; i++) {
      const g = ((i + 0.5) / 6) * TAU
      const [px, pz, c] = [x + Math.cos(g) * r * 0.94, z + Math.sin(g) * r * 0.94, i % 2 ? color : shade(color, 1.1)]
      q.box(px, y + r * 0.45, pz, r * 0.42, r * 0.62, r * 0.42, c, {taper: 0.1})
    }
    q.box(x, y + r * 0.12, z + r * 0.9, r * 0.3, r * 0.3, r * 0.12, perla)
  })
}

// --- Wieża akwarium ---

/** Ścianki wieży: front to środek ścianki, a nie narożnik */
export const BOKI = 12
export const SKOS = PI / BOKI
/** Dno i góra szklanego zbiornika */
export const [DNO_AKW, GORA_AKW] = [0.78, 2.56]
export const biegun = (g: number, r: number, y: number): Vec => [Math.sin(g) * r, y, Math.cos(g) * r]

/** Napis po łuku: każda litera stoi na własnym kawałku walca */
export function napisDookola(s: Shape, text: string, r: number, y: number, h: number, color: string, start = 0): void {
  let a = (-textWidth(text) * h) / 2
  neon(
    s,
    q => {
      for (const c of text) {
        const w = textWidth(c) * h
        const g = start + (a + w / 2) / r
        if (c !== ' ') letters(q, wall(Math.sin(g) * r, Math.cos(g) * r, g), c, 0, y, h, color, {bold: 1.3})
        a += w + h * 0.2
      }
    },
    0.85
  )
}

/**
 * Zbiornik bez szyby: ściany mają tylko wewnętrzną stronę, więc z każdego boku widać wnętrze i tylną ścianę, a nie przednią.
 * Szkło udają słupki i ukośne błyski.
 */
export function zbiornik(s: Shape, tla: readonly string[], dno: readonly [string, string], sufit: string, rama: string, moc: number): void {
  const pasy = [GORA_AKW, 2.16, 1.66, 1.16, DNO_AKW] as const
  neon(
    s,
    q => {
      for (let i = 0; i < BOKI; i++) {
        const at = (k: number, y: number): Vec => biegun((k / BOKI) * TAU + SKOS, 1.17, y)
        for (let k = 1; k < pasy.length; k++) {
          const [low, high] = [pasy[k]!, pasy[k - 1]!]
          q.quad(at(i + 1, low), at(i, low), at(i, high), at(i + 1, high), shade(tla[k - 1]!, i % 2 ? 1 : 0.95))
        }
      }
    },
    moc
  )
  s.as({season: 'czysty', neon: moc * 0.7}, q =>
    q.lathe(
      0,
      DNO_AKW,
      0,
      [
        [1.2, 0],
        [0.8, 0.015],
        [0, 0.03]
      ],
      dno,
      BOKI,
      SKOS
    )
  )
  neon(
    s,
    q =>
      q.lathe(
        0,
        0,
        0,
        [
          [0, GORA_AKW - 0.01],
          [1.19, GORA_AKW - 0.01]
        ],
        sufit,
        BOKI,
        SKOS
      ),
    0.5
  )
  for (let i = 0; i < BOKI; i++) {
    const [p, q] = [biegun((i / BOKI) * TAU + SKOS, 1.2, DNO_AKW), biegun((i / BOKI) * TAU + SKOS, 1.2, GORA_AKW)]
    stick(s, p, q, 0.036, rama)
    if (i % 2) continue
    const g = (i / BOKI) * TAU
    const w = wall(Math.sin(g) * 1.166, Math.cos(g) * 1.166, g)
    s.as({season: 'czysty', gloss: 0.9, neon: 0.15}, k => {
      for (const [a, b] of [
        [-0.14, 0.055],
        [-0.045, 0.022]
      ] as const)
        k.quad(on(w, a, 1.72, 0), on(w, a + b, 1.72, 0), on(w, a + b + 0.2, 2.34, 0), on(w, a + 0.2, 2.34, 0), '#eafcff')
    })
  }
}

type Plywak = readonly [ryba: Shape, r: number, kat: number, y: number, skala: number]
/** Ryby w ruchu: każda krąży wokół osi wieży pyskiem w swoją stronę */
export function lawica(s: Shape, list: readonly Plywak[], spins: number): void {
  const all = new Shape()
  for (const [f, r, g, h, k] of list) all.add(f, Math.cos(g) * r, h, -Math.sin(g) * r, g + (spins > 0 ? PI / 2 : -PI / 2), k)
  spin(s, {shape: all, x: 0, y: 0, z: 0, axis: 'y', spins})
}

/** Dno morza na wystawie: koralowce, wodorosty i jeden zgubiony kapeć z hotelu obok */
export function rafa(s: Shape, v: number): void {
  const y = DNO_AKW + 0.02
  s.as({season: 'czysty', neon: 0.14}, q => {
    for (const [i, [g, r]] of (
      [
        [0.35, 0.78],
        [1.7, 0.84],
        [2.9, 0.72],
        [4.3, 0.84],
        [5.6, 0.8]
      ] as const
    ).entries()) {
      const [x, , z] = biegun(g, r, 0)
      const c = nth(['#ff6f61', '#ffb13d', '#e85d9c', '#ff8a4a'], i + v)
      q.ico(x, y + 0.05, z, 0.14, ['#8a7a86', '#7a6c7c'], {squash: 0.7, jag: 0.2, seed: i})
      for (const [a, h] of [
        [0, 0.42],
        [2.1, 0.3],
        [4.2, 0.34]
      ] as const)
        beam(q, [x, y + 0.06, z], [x + Math.cos(a + i) * 0.13, y + h, z + Math.sin(a + i) * 0.13], 0.06, 0.06, c, {tip: 0.5, caps: true})
    }
    for (const [i, g] of [1.05, 2.3, 3.6, 4.95, 0].entries()) {
      const [x, , z] = biegun(g, 0.95, 0)
      q.as({sway: 0.3}, k => {
        const c = i % 2 ? '#3fae6a' : '#2f9a72'
        for (const m of [-0.06, 0.05]) beam(k, [x + m, y, z + m], [x + m * 2.4, y + 0.75 + i * 0.07, z - m], 0.07, 0.02, c, {tip: 0.3})
      })
    }
    // Skrzynia, do której wszyscy mają klucz, ale nikt nie umie nurkować
    q.box(0.1, y, 0.5, 0.3, 0.14, 0.18, '#8a5a33', {top: '#ffd23c'}).box(0.1, y + 0.13, 0.4, 0.3, 0.16, 0.05, '#7a4f2c')
  })
  s.add(kapec(nth(KAPCIE, v)), -0.42, y + 0.04, 0.55, 0.7, 0.32)
}

/** Salon na wystawie: fotel, telewizor, kapcie i człowiek, który udaje, że nikt nie patrzy */
export function salon(s: Shape, random: Random): void {
  const y = DNO_AKW + 0.03
  s.as({season: 'czysty', neon: 0.12}, q => {
    q.cylinder(0, y - 0.01, 0.15, 0.62, 0.02, '#c9574b', {sides: 10, top: '#d8705f'}).cylinder(0, y, 0.15, 0.42, 0.016, '#f0d9a8', {
      sides: 10
    })
    for (const [x, t] of [[-0.42, 0.5]] as const) {
      const f = new Shape().look({season: 'czysty', neon: 0.12})
      f.bevel(0, 0.06, 0, 0.46, 0.2, 0.42, '#2f8f8a', {r: 0.04}).bevel(0, 0.16, -0.2, 0.46, 0.44, 0.13, '#2a827d', {r: 0.04})
      for (const m of [-0.24, 0.24]) f.bevel(m, 0.06, 0.02, 0.11, 0.34, 0.42, '#37a09a', {r: 0.04})
      figure(f, 0, 0.02, 0.56, '#f0bf2a', {y: 0.08, hair: '#5a3f2c'})
      f.box(0, 0.26, 0.2, 0.34, 0.24, 0.012, '#f2eee4')
      q.add(f, x, y, -0.1, t)
    }
    // Telewizor pokazuje ryby, bo w środku tygodnia nic innego nie ma
    q.box(0.5, y, 0.36, 0.34, 0.2, 0.2, '#8a5a33').box(0.5, y + 0.2, 0.36, 0.36, 0.28, 0.16, '#3a3d48', {taper: 0.95})
    q.box(-0.02, y, 0.34, 0.2, 0.12, 0.16, '#a8753f').cylinder(-0.02, y + 0.12, 0.34, 0.03, 0.06, '#f2eee4', {sides: 6})
  })
  neon(s, q => plate(q, wall(0.5, 0.45, 0, y), 0, 0.24, 0.2, 0.2, '#5fd0f0', 0), 0.8)
  s.add(rybka('#ffa52e', '#fff3d6'), 0.5, y + 0.34, 0.46, 0, 0.13)
  // Drugi okaz przykleja nos do szyby
  figure(s, 0.3, 0.86, 0.5, '#c9577a', {y, hair: '#c98a3f'})
  stick(s, [-0.74, y, 0.42], [-0.74, y + 0.95, 0.42], 0.018, '#4b505b')
  neon(
    s,
    q =>
      q.lathe(
        -0.74,
        y + 0.9,
        0.42,
        [
          [0.17, 0],
          [0.09, 0.2],
          [0, 0.2]
        ],
        ['#ffe2a0', '#ffd08a'],
        8
      ),
    0.8
  )
  s.cylinder(0.78, y, -0.3, 0.09, 0.14, '#c67c5b', {sides: 7, r2: 0.12})
  s.as({season: 'czysty', neon: 0.1}, q => {
    for (let i = 0; i < 6; i++) {
      const g = (i / 6) * TAU + random()
      const lisc: Vec = [0.78 + Math.cos(g) * 0.2, y + 0.5 + (i % 3) * 0.1, -0.3 + Math.sin(g) * 0.2]
      beam(q, [0.78, y + 0.12, -0.3], lisc, 0.11, 0.02, i % 2 ? '#4f9a52' : '#3f8a4a', {tip: 0.2})
    }
  })
}

/** Kopuła ze szkła w złotych żebrach */
export function kopula(s: Shape, y: number, r: number, szklo: string, zebro: string): void {
  const k = [
    [1, 0],
    [0.93, 0.34],
    [0.72, 0.62],
    [0.4, 0.82],
    [0.12, 0.88]
  ] as const
  const at = (i: number, j: number, m = 1): Vec => biegun((i / BOKI) * TAU + SKOS, r * k[j]![0] * m, y + r * k[j]![1] * m)
  glass(s, q => {
    for (let i = 0; i < BOKI; i++)
      for (let j = 1; j < k.length; j++) {
        const c = shade(szklo, 0.9 + ((i + j) % 2) * 0.12 + j * 0.03)
        q.quad(at(i, j - 1), at(i + 1, j - 1), at(i + 1, j), at(i, j), c, i % 3 ? 0.5 : 0)
      }
  })
  for (let i = 0; i < BOKI; i += 2) for (let j = 1; j < k.length; j++) stick(s, at(i, j - 1, 1.01), at(i, j, 1.01), 0.022, zebro)
  s.cylinder(0, y + r * 0.86, 0, r * 0.16, 0.08, zebro, {sides: 8})
}

/** Ośmiornica na dachu: osiem ramion, jedna lornetka i cały dzień wolnego */
export function osmiornica(s: Shape, y: number, color: string, spod: string): void {
  s.as({season: 'czysty', gloss: 0.4, neon: 0.07}, q => {
    q.ico(0, y + 0.62, -0.1, 0.68, [color, shade(color, 1.07), shade(color, 0.95)], {detail: 1, squash: 1.05, jag: 0.02, seed: 4})
    q.lathe(
      0,
      y - 0.04,
      0,
      [
        [0.95, 0],
        [0.8, 0.12],
        [0.56, 0.3]
      ],
      [shade(color, 0.92), color],
      BOKI,
      SKOS
    )
    for (const m of [1, -1]) {
      q.ico(0.3 * m, y + 0.62, 0.5, 0.2, '#fffdf4', {detail: 1})
      q.ico(0.3 * m, y + 0.59, 0.64, 0.105, T.czern).box(0.34 * m, y + 0.63, 0.735, 0.035, 0.04, 0.02, '#ffffff')
      beam(q, [0.15 * m, y + 0.95, 0.6], [0.45 * m, y + 0.89, 0.5], 0.09, 0.05, shade(color, 0.8), {caps: true})
    }
    for (const [a, b] of [
      [-0.3, 1.1],
      [0.34, 1.02],
      [0.05, 1.24]
    ] as const)
      q.ico(a, y + b, -0.1 + a * 0.3, 0.09, spod, {squash: 0.6})
    // Cztery ramiona spływają po szybie, dwa trzymają się attyki, a dwa ostatnie mają bilety
    for (const g of [1.15, 1.95, -1.15, -1.95]) {
      const m = Math.sign(g)
      macka(
        q,
        [
          [0.6, y + 0.12, 0],
          [1.1, y + 0.16, 0],
          [1.46, 3.14, 0],
          [1.5, 2.72, 0.03],
          [1.36, 2.36, 0.1],
          [1.33, 1.96, 0.16],
          [1.42, 1.62, 0.26],
          [1.56, 1.56, 0.42],
          [1.5, 1.72, 0.52]
        ].map(([r, h, t]): Vec => biegun(g + t! * m, r!, h!)),
        0.17,
        0.05,
        color,
        spod
      )
    }
    for (const g of [2.75, -2.75])
      macka(
        q,
        [
          [0.6, y + 0.1, 0],
          [1.0, y + 0.02, 0.05],
          [1.3, 3.24, 0.14],
          [1.44, 3.32, 0.3],
          [1.36, 3.5, 0.42]
        ].map(([r, h, t]): Vec => biegun(g - t! * Math.sign(g), r!, h!)),
        0.16,
        0.05,
        color,
        spod
      )
    for (const m of [1, -1])
      macka(
        q,
        [
          [0.5 * m, y + 0.08, 0.46],
          [0.84 * m, y + 0.1, 0.76],
          [1.0 * m, y + 0.34, 0.94],
          [0.84 * m, y + 0.58, 1.06],
          [0.54 * m, y + 0.6, 1.12],
          [0.3 * m, y + 0.53, 1.12]
        ],
        0.16,
        0.055,
        color,
        color,
        [0, -6]
      )
  })
  s.as({season: 'czysty', gloss: 0.7}, q => {
    for (const m of [1, -1]) q.barrel(0.15 * m, y + 0.5, 1.08, 0.13, 0.34, '#33343c', {along: 'z', sides: 8, cap: '#8fd0e8'})
    q.box(0, y + 0.47, 1.02, 0.14, 0.07, 0.12, '#4b505b', {bottom: true})
  })
}

/** Lornetka na monetę, tańsza i w dwie strony */
export function luneta(s: Shape, x: number, z: number, turn: number, color: string): void {
  const one = new Shape().look({season: 'czysty', gloss: 0.6})
  one
    .box(0, 0, 0, 0.09, 0.03, 0.09, T.grafit)
    .box(0, 0.03, 0, 0.035, 0.24, 0.035, color)
    .box(0, 0.27, -0.01, 0.13, 0.085, 0.17, color, {bottom: true})
  for (const m of [1, -1]) one.box(0.034 * m, 0.285, 0.1, 0.045, 0.05, 0.07, T.grafit, {bottom: true})
  s.add(one, x, DESKI, z, turn)
}

// --- Państwo na platformie ---

/** Wierzch stalowej platformy, na której mieści się całe państwo */
export const PLYTA = 1.84

export interface Panstwo {
  sciana: string
  dach: string
  zloto: string
  flaga: string
  herb: string
}

/** Flaga z czajnikiem, czytelna z obu stron; sam czajnik jest w kraju jeden */
export function flagaKsiestwa(s: Shape, x: number, z: number, h: number, o: Panstwo, w = 0.92, y = PLYTA): void {
  s.cylinder(x, y, z, 0.032, h, '#dfe2e4', {sides: 6, r2: 0.022})
  s.as({gloss: 0.7}, q => q.ico(x, y + h + 0.03, z, 0.055, o.zloto))
  const [t, k] = [y + h - 0.04, w * 0.64]
  const at = (a: number, b: number, lift: number): Vec => [x + 0.03 + a, t - b - a * 0.06, z + Math.sin(a * 5) * 0.035 + lift]
  s.as({sway: 0.16, season: 'czysty'}, q => {
    for (const m of [1, -1]) {
      const n = 4
      for (let i = 0; i < n; i++)
        for (const [b0, b1, c] of [
          [0, 0.16, o.herb],
          [0.16, 0.84, o.flaga],
          [0.84, 1, o.herb]
        ] as const) {
          const [u, v] = [(w * i) / n, (w * (i + 1)) / n]
          const e = [at(u, b1 * k, 0), at(v, b1 * k, 0), at(v, b0 * k, 0), at(u, b0 * k, 0)] as const
          if (m > 0) q.quad(...e, i % 2 ? c : shade(c, 0.94))
          else q.quad(e[1], e[0], e[3], e[2], shade(c, 0.9))
        }
      czajnik(q, (a, b) => at(w / 2 + a * k * 0.66, k * (0.5 - b * 0.62), 0.016 * m), o.herb, m < 0)
    }
  })
}

/** Tron z widokiem na całe państwo i jeszcze trochę wody */
export function tron(s: Shape, x: number, y: number, z: number, turn: number, o: Panstwo): void {
  const t = new Shape().look({season: 'czysty'})
  t.box(0, 0, 0.06, 0.56, 0.06, 0.5, o.dach).box(0, 0.06, 0, 0.42, 0.06, 0.38, shade(o.dach, 1.2))
  t.as({gloss: 0.6}, q => {
    q.box(0, 0.12, -0.02, 0.28, 0.14, 0.26, o.zloto).box(0, 0.12, -0.13, 0.3, 0.52, 0.05, o.zloto, {taper: 0.86})
    for (const m of [1, -1])
      q.box(0.14 * m, 0.24, 0, 0.045, 0.09, 0.24, shade(o.zloto, 1.1)).ico(0.13 * m, 0.67, -0.13, 0.035, shade(o.zloto, 1.15))
  })
  t.box(0, 0.26, -0.01, 0.2, 0.03, 0.2, '#b8304a').box(0, 0.3, -0.1, 0.19, 0.26, 0.012, '#b8304a')
  // Książę: gronostaj, korona i kubek herbaty
  t.box(0, 0.28, 0.0, 0.17, 0.19, 0.13, '#b8304a', {taper: 0.8}).box(0, 0.42, 0.0, 0.17, 0.05, 0.14, '#fffaf0')
  t.box(0, 0.47, 0, 0.13, 0.12, 0.12, '#8a6242').box(0, 0.48, 0.07, 0.07, 0.05, 0.04, '#eadfc6')
  for (const m of [1, -1])
    t.box(0.035 * m, 0.535, 0.061, 0.018, 0.02, 0.006, T.czern).box(0.045 * m, 0.18, 0.13, 0.05, 0.11, 0.05, '#33343c')
  korona(t, 0, 0.585, 0, 0.065, o.zloto)
  t.box(0.12, 0.35, 0.1, 0.045, 0.05, 0.045, T.biel, {top: '#9a5a2c'})
  s.add(t, x, y, z, turn)
}

/** Armata na korki: trzyma w szachu wszystkie mewy i jednego listonosza */
export function armataNaKorki(s: Shape, x: number, y: number, z: number, turn: number, o: Panstwo): void {
  const a = new Shape()
  a.box(0, 0.08, -0.06, 0.2, 0.08, 0.36, T.drewno, {bottom: true})
  for (const m of [1, -1]) a.barrel(0.13 * m, 0.1, 0.02, 0.1, 0.045, T.drewnoC, {along: 'x', sides: 8, cap: o.zloto})
  a.as({gloss: 0.6}, q => {
    q.tube(
      [
        [0, 0.17, -0.24],
        [0, 0.22, -0.02],
        [0, 0.3, 0.32]
      ],
      0.085,
      '#3b3f4b',
      {sides: 7, r2: 0.065}
    )
    q.tube(
      [
        [0, 0.285, 0.26],
        [0, 0.305, 0.34]
      ],
      0.085,
      o.zloto,
      {sides: 7}
    )
  })
  a.tube(
    [
      [0, 0.303, 0.33],
      [0, 0.325, 0.42]
    ],
    0.055,
    '#d9b27a',
    {sides: 6, r2: 0.066}
  )
  a.cylinder(0.3, 0, -0.1, 0.07, 0.11, '#8b94a1', {sides: 7, r2: 0.085, top: '#c99a5c'})
  for (const [i, cx] of [0.28, 0.33, 0.3].entries())
    a.box(cx, 0.1 + i * 0.012, -0.12 + i * 0.03, 0.04, 0.045, 0.04, '#d9b27a', {taper: 0.85})
  s.add(a, x, y, z, turn)
}

/** Pranie na sznurku: w państwie tej wielkości nie ma spraw wewnętrznych */
export function pranie(s: Shape, a: Vec, b: Vec, o: Panstwo): void {
  const at = (t: number, down: number): Vec => [
    a[0] + (b[0] - a[0]) * t,
    a[1] + (b[1] - a[1]) * t - Math.sin(PI * t) * 0.07 - down,
    a[2] + (b[2] - a[2]) * t
  ]
  for (let i = 0; i < 4; i++) stick(s, at(i / 4, 0), at((i + 1) / 4, 0), 0.007, '#e8e2d0')
  const l = Math.hypot(b[0] - a[0], b[2] - a[2])
  const platek = (t: number, du: number, w: number, y0: number, y1: number, c: string, lift = 0): void => {
    const [u0, u1] = [t + (du - w / 2) / l, t + (du + w / 2) / l]
    const od = ([x, y, z]: Vec, m: number): Vec => [x, y, z + lift * m]
    const [a0, b0, b1, a1] = [at(u0, y1), at(u1, y1), at(u1, y0), at(u0, y0)]
    s.quad(od(a0, 1), od(b0, 1), od(b1, 1), od(a1, 1), c)
    s.quad(od(b0, -1), od(a0, -1), od(a1, -1), od(b1, -1), shade(c, 0.9))
  }
  s.as({sway: 0.14, season: 'czysty'}, () => {
    // Gacie w kropki, koszula, dwie różne skarpety i peleryna
    platek(0.15, 0, 0.2, 0, 0.07, '#f4f1e8')
    for (const m of [-0.056, 0.056]) platek(0.15, m, 0.088, 0.07, 0.2, '#f4f1e8')
    for (const [i, d] of [-0.06, 0.03, -0.05, 0.06].entries()) platek(0.15, d, 0.026, 0.03 + i * 0.033, 0.056 + i * 0.033, '#d2382c', 0.005)
    platek(0.4, 0, 0.16, 0, 0.24, o.herb)
    for (const m of [-0.12, 0.12]) platek(0.4, m, 0.08, 0.01, 0.09, shade(o.herb, 0.92))
    platek(0.58, 0, 0.055, 0, 0.17, '#2f8a5c')
    platek(0.65, 0, 0.055, 0, 0.12, '#f0bf2a')
    platek(0.84, 0, 0.26, 0, 0.05, '#fffaf0')
    platek(0.84, 0, 0.26, 0.05, 0.3, '#b8304a')
  })
}

/** Wartownik w czapie wyższej od niego */
export function wartownik(s: Shape, x: number, y: number, z: number, color: string, turn = 0): void {
  const one = new Shape()
  figure(one, 0, 0, 0.32, color, {y: 0, hair: '#33343c'})
  one.as({season: 'czysty'}, q => {
    q.box(0, 0.285, -0.005, 0.11, 0.15, 0.11, '#26262e', {taper: 0.85})
    q.box(0.09, 0.0, 0.06, 0.018, 0.46, 0.018, T.drewno).box(0.09, 0.44, 0.06, 0.09, 0.08, 0.012, '#c3cad0', {taper: 0.5})
  })
  s.add(one, x, y, z, turn)
}

/** Pałac Czajnik: herb, w którym da się mieszkać. Dziobek to komin. */
export function palacCzajnik(s: Shape, x: number, z: number, m: 1 | -1, o: Panstwo): void {
  const y = PLYTA
  s.cylinder(x, y, z, 0.66, 0.1, '#8b94a1', {sides: 12, turn: SKOS, top: '#a9b0b6'})
  s.as({gloss: 0.5}, q => {
    q.lathe(
      x,
      y + 0.1,
      z,
      [
        [0.56, 0],
        [0.76, 0.2],
        [0.84, 0.5],
        [0.78, 0.8],
        [0.56, 1.04],
        [0.44, 1.1],
        [0.44, 1.16],
        [0.5, 1.17],
        [0.47, 1.22],
        [0.36, 1.34],
        [0.14, 1.42],
        [0, 1.43]
      ],
      [
        ...[0.86, 1, 1, 1.06, 1.1].map(k => shade(o.sciana, k)),
        ...[1, 1, 1].map(k => shade(o.zloto, k)),
        ...[1, 1.12, 1.2].map(k => shade(o.dach, k))
      ],
      BOKI,
      SKOS
    )
    q.ico(x, y + 1.6, z, 0.11, o.zloto)
    q.tube(
      [
        [x + 0.62 * m, y + 0.42, z],
        [x + 0.98 * m, y + 0.58, z],
        [x + 1.12 * m, y + 0.86, z],
        [x + 1.28 * m, y + 1.1, z]
      ],
      0.2,
      o.sciana,
      {sides: 8, r2: 0.1}
    )
    q.tube(
      [
        [x + 1.24 * m, y + 1.05, z],
        [x + 1.3 * m, y + 1.13, z]
      ],
      0.125,
      o.zloto,
      {sides: 8}
    )
    q.tube(
      [
        [x - 0.58 * m, y + 1.02, z],
        [x - 0.94 * m, y + 1.12, z],
        [x - 1.12 * m, y + 0.88, z],
        [x - 1.06 * m, y + 0.52, z],
        [x - 0.76 * m, y + 0.36, z]
      ],
      0.072,
      o.dach,
      {sides: 6}
    )
  })
  s.as({season: 'czysty'}, q => {
    const para = ['#f4f2ec', '#e6e3dc', '#ffffff']
    for (let i = 0; i < 4; i++)
      q.ico(x + (1.36 + i * 0.09) * m, y + 1.28 + i * 0.19, z - i * 0.03, 0.075 + i * 0.028, para, {jag: 0.12, seed: i})
  })
  // Kropki na emalii, a między nimi okna
  for (let i = 0; i < BOKI; i++) {
    const g = (i / BOKI) * TAU
    const w = wall(x + Math.sin(g) * 0.8, z + Math.cos(g) * 0.8, g, y + 0.1)
    const kropka = (a: number, b: number, r: number, c: string, out: number, glow = 0): void => {
      const p = (k: number): Vec => on(w, a + Math.cos((k / 6) * TAU) * r, b + Math.sin((k / 6) * TAU) * r, out)
      for (let k = 1; k < 5; k++) s.tri(p(0), p(k), p(k + 1), c, glow)
    }
    const bok = Math.abs(Math.sin(g)) > 0.9
    if (i && !bok && i % 2 === 0) {
      kropka(0, 0.56, 0.125, o.zloto, 0.03)
      s.as({gloss: 0.9, season: 'czysty'}, () => kropka(0, 0.56, 0.095, '#7fb8c8', 0.036, 1))
    } else if (i && !bok) kropka(0, 0.58 + (i % 4 === 1 ? 0.06 : -0.06), 0.075, '#fff6e4', 0.03)
  }
  s.box(x, y + 0.06, z + 0.74, 0.42, 0.56, 0.24, o.sciana, {top: o.dach})
  s.box(x, y + 0.6, z + 0.76, 0.5, 0.05, 0.3, o.dach, {bottom: true})
  door(s, wall(x, z + 0.86, 0, y + 0.06), 0, o.dach, {wide: 0.24, h: 0.44, frame: o.zloto, step: false, lamp: true})
  s.box(x, y, z + 0.94, 0.44, 0.05, 0.18, '#a9b0b6')
}

/** Kontener mieszkalny: kiedyś pływał, teraz ma widok */
export function kontenerek(
  s: Shape,
  x: number,
  y: number,
  z: number,
  w: number,
  d: number,
  color: string,
  turn: number,
  random: Random
): void {
  const c = new Shape()
  const h = 0.52
  c.box(0, 0, 0, w, h, d, color, {top: shade(color, 1.12)})
  for (const k of [0, 2] as const) {
    const q = wallOf(0, 0, w, d, k)
    for (const a of spread(Math.round(w / 0.1), w)) plate(c, q, a, 0.03, 0.04, h - 0.06, shade(color, 0.84), 0.005)
  }
  for (const a of [-1, 1]) for (const b of [-1, 1]) c.box((a * w) / 2, 0, (b * d) / 2, 0.05, h + 0.015, 0.05, shade(color, 0.7))
  const f = wallOf(0, 0, w, d, 0)
  pane(c, f, -w * 0.2, 0.18, w * 0.3, 0.2, random, {frame: T.biel, lit: 1, bars: [1, 0], flowers: true})
  door(c, f, w * 0.26, T.biel, {wide: 0.2, h: 0.42, step: false})
  pane(c, wallOf(0, 0, w, d, 2), 0, 0.18, 0.24, 0.18, random, {frame: T.biel, lit: 1})
  s.add(c, x, y, z, turn)
}

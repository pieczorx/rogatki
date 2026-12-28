import {Matrix4} from 'three'
import {hash, type Random} from '../../../../shared/random.ts'
import {FLOOR} from '../../../../shared/skala.ts'
import {type Seasonal, Shape, shade, type Vec} from '../../kit.ts'
import {glass, neon, nth, on, plate, shine, sign, slab, spotsOf, T, type Wall, wallOf} from '../miasto/klocki.ts'
import {variants, warp} from '../tools.ts'

// Klocki domów i wieżowców: bryła z dowolnego planu, okna całymi piętrami, wejście w skali człowieka i graty z podwórka

type Make = (s: Shape, v: number, random: Random) => void

/** Odmiany modelu; `lustro` odbija co drugą, więc z trzech pomysłów robi się sześć domów (nie dla modeli z napisem) */
export const odmiany = (n: number, make: Make, lustro = false): ((seed: number) => Shape) =>
  variants(lustro ? n * 2 : n, (v, random) => {
    const s = new Shape()
    make(s, v % n, random)
    if (!lustro || v < n) return s
    const other = new Shape().place(s, new Matrix4().makeScale(-1, 1, 1))
    for (const p of spotsOf(s)) shine(other, -p.x, p.z, p.r, p.color, p.power)
    return other
  })

// --- Plan i bryła ---

/** Rzut budynku: punkty (x, z) przeciwnie do ruchu wskazówek, patrząc z góry; bok 0 to front */
export type Plan = readonly (readonly [number, number])[]

export const prostokat = (w: number, d = w, x = 0, z = 0): Plan => [
  [x - w / 2, z + d / 2],
  [x + w / 2, z + d / 2],
  [x + w / 2, z - d / 2],
  [x - w / 2, z - d / 2]
]
/** Prostokąt ze ściętymi rogami */
export const sciety = (w: number, d: number, c: number, x = 0, z = 0): Plan => [
  [x - w / 2 + c, z + d / 2],
  [x + w / 2 - c, z + d / 2],
  [x + w / 2, z + d / 2 - c],
  [x + w / 2, z - d / 2 + c],
  [x + w / 2 - c, z - d / 2],
  [x - w / 2 + c, z - d / 2],
  [x - w / 2, z - d / 2 + c],
  [x - w / 2, z + d / 2 - c]
]
/** Wielokąt foremny, płaską ścianą do przodu; rz spłaszcza go w elipsę */
export const kolo = (n: number, r: number, x = 0, z = 0, rz = r): Plan =>
  Array.from({length: n}, (_, i) => {
    const a = -Math.PI / 2 - Math.PI / n + (i / n) * Math.PI * 2
    return [x + Math.cos(a) * r, z - Math.sin(a) * rz] as const
  })
export const obroc = (plan: Plan, a: number, k = 1, dx = 0, dz = 0): Plan => {
  const [c, n] = [Math.cos(a) * k, Math.sin(a) * k]
  return plan.map(([x, z]) => [x * c + z * n + dx, -x * n + z * c + dz] as const)
}

export const scianyPlanu = (plan: Plan, y = 0): {w: Wall; wide: number}[] =>
  plan.map(([ax, az], i) => {
    const [bx, bz] = plan[(i + 1) % plan.length]!
    const wide = Math.hypot(bx - ax, bz - az)
    const [rx, rz] = [(bx - ax) / wide, (bz - az) / wide]
    return {wide, w: {x: (ax + bx) / 2, y, z: (az + bz) / 2, rx, rz, ox: -rz, oz: rx}}
  })

export interface Fasada {
  mur: string
  szklo?: string | readonly string[]
  /** Szerokość okna razem ze słupkiem */
  co?: number
  /** Jaką część tej szerokości i wysokości piętra zajmuje szyba */
  okno?: number
  wys?: number
  lit?: number
  /** Listwa pod każdym piętrem i jej wysunięcie */
  pas?: string
  pasDeep?: number
  /** Pionowe żebra między oknami, co ile okien i jak głębokie */
  zebro?: string
  zebroCo?: number
  zebroDeep?: number
  /** Ślepe ściany */
  bez?: readonly number[]
}

const szyba = (szklo: Fasada['szklo'], k: number, r: number, c: number): string => {
  const list = szklo ?? T.szyba
  const color = typeof list === 'string' ? list : nth(list, hash(k, r, c))
  return shade(color, 0.92 + ((c * 3 + r * 5 + k) % 4) * 0.05)
}

/** Ściany z oknami na n pięter. Zwraca wysokość, na której kończy się mur. */
export function pietra(s: Shape, plan: Plan, y: number, n: number, f: Fasada, random: Random, step: number = FLOOR): number {
  const {co = 0.24, okno = 0.62, wys = 0.6, lit = 0.6} = f
  const h = n * step
  const moc = okno > 0.8 ? 0.45 : 1
  for (const [k, {w, wide}] of scianyPlanu(plan, y).entries()) {
    plate(s, w, 0, 0, wide, h, f.mur, 0)
    if (f.bez?.includes(k)) continue
    const cols = Math.max(1, Math.round(wide / co))
    const cw = wide / cols
    if (wide > 0.1)
      glass(s, q => {
        for (let r = 0; r < n; r++)
          for (let c = 0; c < cols; c++)
            plate(
              q,
              w,
              (c + 0.5) * cw - wide / 2,
              (r + (1 - wys) * 0.55) * step,
              cw * okno,
              step * wys,
              szyba(f.szklo, k, r, c),
              0.008,
              random() < lit ? moc : 0
            )
      })
    if (f.pas) {
      const deep = f.pasDeep ?? 0
      for (let r = 0; r < n; r++) {
        if (deep) slab(s, w, 0, r * step - 0.015, wide + deep, 0.035, deep, f.pas, {bottom: deep > 0.05})
        else plate(s, w, 0, r * step - 0.015, wide, step * (1 - wys) * 0.55, f.pas, 0.005)
      }
    }
    if (f.zebro)
      for (let c = 0; c <= cols; c += f.zebroCo ?? 1)
        slab(s, w, c * cw - wide / 2, 0, 0.032, h, f.zebroDeep ?? 0.035, f.zebro, {bottom: false})
  }
  return y + h
}

export interface Pierscien {
  plan: Plan
  y: number
}

/**
 * Szklana skorupa rozpięta na kolejnych pierścieniach: tak powstają wieże skręcone, brzuchate i pochylone.
 * Tafle stykają się ze sobą, więc świecą różnie i słabiej niż okna, inaczej nocą cała wieża zlewa się w biel.
 */
export function skorupa(s: Shape, rings: readonly Pierscien[], f: Omit<Fasada, 'mur'>, random: Random): Shape {
  const {co = 0.26, wys = 0.78, lit = 0.55} = f
  for (let i = 1; i < rings.length; i++) {
    const [low, top] = [rings[i - 1]!, rings[i]!]
    for (let k = 0; k < low.plan.length; k++) {
      const j = (k + 1) % low.plan.length
      const [a, b, c, d] = [low.plan[k]!, low.plan[j]!, top.plan[k]!, top.plan[j]!]
      const at = (u: number, t: number): Vec => {
        const x0 = a[0] + (b[0] - a[0]) * u
        const z0 = a[1] + (b[1] - a[1]) * u
        return [x0 + (c[0] + (d[0] - c[0]) * u - x0) * t, low.y + (top.y - low.y) * t, z0 + (c[1] + (d[1] - c[1]) * u - z0) * t]
      }
      const sill = f.pas ? 1 - wys : 0
      if (f.pas) s.quad(at(0, 0), at(1, 0), at(1, sill), at(0, sill), f.pas)
      const cols = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / co))
      glass(s, q => {
        for (let n = 0; n < cols; n++)
          q.quad(
            at(n / cols, sill),
            at((n + 1) / cols, sill),
            at((n + 1) / cols, 1),
            at(n / cols, 1),
            szyba(f.szklo, k, i, n),
            random() < lit ? 0.14 + random() * 0.4 : 0
          )
      })
    }
  }
  return s
}

/** Pełna bryła na pierścieniach, bez okien: strzecha, kopiec, dach. `color` wybiera barwę poziomu. */
export function bryla(s: Shape, rings: readonly Pierscien[], color: (level: number, side: number) => string, lid = true): Shape {
  for (let i = 1; i < rings.length; i++) {
    const [low, top] = [rings[i - 1]!, rings[i]!]
    const n = low.plan.length
    for (let k = 0; k < n; k++) {
      const p = (r: Pierscien, m: number): Vec => [r.plan[m % n]![0], r.y, r.plan[m % n]![1]]
      s.quad(p(low, k), p(low, k + 1), p(top, k + 1), p(top, k), color(i - 1, k))
    }
  }
  if (lid) wieko(s, rings.at(-1)!.plan, rings.at(-1)!.y, color(rings.length - 1, 0))
  return s
}

/** Płaska pokrywa wypukłego planu; `down` daje spód */
export function wieko(s: Shape, plan: Plan, y: number, color: string, down = false): Shape {
  for (let i = 1; i < plan.length - 1; i++) {
    const [a, b, c] = [plan[0]!, plan[i]!, plan[i + 1]!].map(([x, z]): Vec => [x, y, z]) as [Vec, Vec, Vec]
    if (down) s.tri(a, c, b, color)
    else s.tri(a, b, c, color)
  }
  return s
}

/** Płyta z planu: strop, okap, taras */
export function plyta(s: Shape, plan: Plan, y: number, h: number, color: string, top = color): Shape {
  for (const {w, wide} of scianyPlanu(plan, y)) plate(s, w, 0, 0, wide, h, color, 0)
  return wieko(wieko(s, plan, y + h, top), plan, y, shade(color, 0.7), true)
}

/** Dach z murkiem na dowolnym wypukłym planie */
export function attyka(s: Shape, plan: Plan, y: number, color: string, o: {h?: number; t?: number; floor?: string} = {}): Shape {
  const {h = 0.08, t = 0.05} = o
  const [cx, cz] = plan.reduce(([a, b], [x, z]) => [a + x / plan.length, b + z / plan.length] as const, [0, 0] as const)
  const inner = plan.map(([x, z]) => {
    const l = Math.hypot(x - cx, z - cz)
    return [x - ((x - cx) / l) * t, z - ((z - cz) / l) * t] as const
  })
  const n = plan.length
  for (let i = 0; i < n; i++) {
    const [a, b, c, d] = [plan[i]!, plan[(i + 1) % n]!, inner[(i + 1) % n]!, inner[i]!]
    s.quad([a[0], y, a[1]], [b[0], y, b[1]], [b[0], y + h, b[1]], [a[0], y + h, a[1]], color)
    s.quad([a[0], y + h, a[1]], [b[0], y + h, b[1]], [c[0], y + h, c[1]], [d[0], y + h, d[1]], shade(color, 1.08))
    s.quad([c[0], y + 0.01, c[1]], [d[0], y + 0.01, d[1]], [d[0], y + h, d[1]], [c[0], y + h, c[1]], shade(color, 0.85))
  }
  return wieko(s, inner, y + 0.01, o.floor ?? T.papa)
}

// --- Parter i ulica ---

/** Wejście do dużego budynku: jasny hol, drzwi na wysokość człowieka, daszek i szyld */
export function wejscie(
  s: Shape,
  w: Wall,
  color: string,
  o: {wide?: number; h?: number; deep?: number; a?: number; napis?: string; litery?: string; hol?: boolean} = {}
): Shape {
  const {wide = 0.7, h = 0.52, deep = 0.18, a = 0} = o
  if (o.hol !== false) glass(s, q => plate(q, w, a, 0.03, wide, h - 0.03, '#9cc4d0', 0.012, 1))
  slab(s, w, a, 0, 0.32, 0.46, 0.03, color, {bottom: false})
  glass(s, q => {
    for (const m of [-0.07, 0.07]) plate(q, w, a + m, 0.03, 0.12, 0.4, '#b4d3da', 0.034, 1)
  })
  slab(s, w, a, 0, 0.46, 0.022, deep, T.beton, {bottom: false})
  slab(s, w, a, h + 0.01, wide + 0.1, 0.045, deep, color)
  neon(s, q => {
    for (const m of [-0.2, 0.2]) slab(q, w, a + m, h, 0.05, 0.012, 0.05, '#ffe2b0', {from: deep * 0.5})
  })
  if (o.napis)
    sign(s, {...w, x: w.x + w.ox * deep, z: w.z + w.oz * deep}, o.napis, a, h + 0.12, 0.09, null, o.litery ?? '#ffe6b0', {neon: 0.9})
  return shine(s, w.x + w.rx * a + w.ox * 0.35, w.z + w.rz * a + w.oz * 0.35, 1.3, '#ffd9a0', 0.9)
}

/** Tanie drzewko: dwie kanciaste kule na patyku */
export function drzewko(s: Shape, x: number, z: number, h: number, seed = 1, y = 0): Shape {
  s.box(x, y, z, h * 0.07, h * 0.5, h * 0.07, '#7a5638', {taper: 0.7})
  const list = nth(
    [
      ['#6fa53c', '#7fb347', '#5f9636'],
      ['#4f8a3a', '#5c983f', '#457c35']
    ],
    seed
  )
  return s.as({season: 'lisc', hue: hash(seed, 5) & 31, sway: 0.2}, q =>
    q
      .ico(x, y + h * 0.7, z, h * 0.27, list, {jag: 0.14, seed})
      .ico(x + h * 0.15, y + h * 0.54, z + h * 0.1, h * 0.18, list, {jag: 0.14, seed: seed + 3})
  )
}

/** Kępa zieleni na tarasie albo balkonie */
export const kepa = (s: Shape, x: number, y: number, z: number, r: number, seed = 1): Shape =>
  s.as({season: 'lisc', hue: hash(seed, 9) & 31, sway: 0.12}, q =>
    q.ico(x, y + r * 0.6, z, r, ['#5f9636', '#6fa53c', '#4f8a3a'], {jag: 0.18, squash: 0.9, seed})
  )

/** Maszt z czerwonym światłem, żeby nikt w to nie wleciał */
export function maszt(s: Shape, x: number, y: number, z: number, h: number, color = '#c9cdd0'): Shape {
  s.box(x, y, z, 0.06, h * 0.45, 0.06, color, {taper: 0.6}).box(x, y + h * 0.45, z, 0.028, h * 0.55, 0.028, T.czerwien, {taper: 0.5})
  return neon(s, q => q.box(x, y + h, z, 0.045, 0.045, 0.045, '#ff4a35'))
}

/** Pionowy szyld przy ścianie: litery jedna pod drugą */
export function pionowy(s: Shape, w: Wall, text: string, a: number, y: number, h: number, board: string, color: string): Shape {
  const n = text.length
  slab(s, w, a, y, h * 1.15, n * h * 1.25 + h * 0.3, 0.05, board)
  const face: Wall = {...w, x: w.x + w.ox * 0.05, z: w.z + w.oz * 0.05}
  for (const [i, c] of [...text].entries()) sign(s, face, c, a, y + (n - 1 - i) * h * 1.25 + h * 0.75, h, null, color, {neon: 1})
  return s
}

// --- Graty z biednego podwórka ---

/** Nierówny placek błota albo piasku; `half` to połowa działki, za którą się nie wylewa */
export function placek(s: Shape, x: number, z: number, r: number, color: string, seed = 1, y = 0.012, half = 0.49): Shape {
  const n = 8
  const at = (i: number): Vec => {
    const a = (i / n) * Math.PI * 2
    const k = r * (0.78 + ((hash(i % n, seed) & 255) / 255) * 0.36)
    return [Math.max(-half, Math.min(half, x + Math.cos(a) * k)), y, Math.max(-half, Math.min(half, z - Math.sin(a) * k * 0.8))]
  }
  return s.as({season: 'odsniezany'}, q => {
    for (let i = 0; i < n; i++) q.tri([x, y, z], at(i), at(i + 1), color)
  })
}

/** Ściana z desek albo falistej blachy; góra może iść na skos. `rowno` układa kolory na zmianę. */
export function deski(
  s: Shape,
  w: Wall,
  wide: number,
  left: number,
  right: number,
  colors: readonly string[],
  n: number,
  seed: number,
  rowno = false
): Shape {
  for (let i = 0; i < n; i++) {
    const [l, r] = [(i / n - 0.5) * wide, ((i + 1) / n - 0.5) * wide]
    const [a, b] = [left + ((right - left) * i) / n, left + ((right - left) * (i + 1)) / n]
    const c = rowno ? nth(colors, i) : shade(nth(colors, hash(i, seed)), 0.9 + (hash(i, seed, 3) % 5) * 0.05)
    s.quad(on(w, l, 0, 0), on(w, r, 0, 0), on(w, r, b, 0), on(w, l, a, 0), c)
  }
  return s
}

/** Cztery ściany budy z jednospadowym dachem: przód i tył różnej wysokości */
export function buda(
  s: Shape,
  x: number,
  z: number,
  w: number,
  d: number,
  front: number,
  back: number,
  colors: readonly string[],
  co: number,
  seed: number,
  rowno = false
): Shape {
  const n = (wide: number): number => Math.max(2, Math.round(wide / co))
  deski(s, wallOf(x, z, w, d, 0), w, front, front, colors, n(w), seed, rowno)
  deski(s, wallOf(x, z, w, d, 1), d, front, back, colors, n(d), seed + 1, rowno)
  deski(s, wallOf(x, z, w, d, 2), w, back, back, colors, n(w), seed + 2, rowno)
  return deski(s, wallOf(x, z, w, d, 3), d, back, front, colors, n(d), seed + 3, rowno)
}

/** Dach z jednym spadkiem nad budą. Zwraca wysokość wierzchu w punkcie, żeby było gdzie położyć cegłę. */
export function pulpit(
  s: Shape,
  x: number,
  z: number,
  w: number,
  d: number,
  front: number,
  back: number,
  colors: readonly string[],
  o: {over?: number; t?: number; n?: number} = {}
): (pz: number) => number {
  const {over = 0.05, t = 0.022, n = 5} = o
  const [l, r, f] = [x - w / 2 - over, x + w / 2 + over, z + d / 2 + over]
  const slope = (front - back) / d
  const y = (pz: number): number => front + (pz - z - d / 2) * slope
  const e = z - d / 2 - over
  const at = (px: number, pz: number, lift: number): Vec => [px, y(pz) + lift, pz]
  for (let i = 0; i < n; i++) {
    const [a, b] = [l + ((r - l) * i) / n, l + ((r - l) * (i + 1)) / n]
    s.quad(at(a, f, t), at(b, f, t), at(b, e, t), at(a, e, t), nth(colors, i))
  }
  const edge = shade(colors[0]!, 0.75)
  s.quad(at(l, f, 0), at(r, f, 0), at(r, f, t), at(l, f, t), edge).quad(at(r, e, 0), at(l, e, 0), at(l, e, t), at(r, e, t), edge)
  s.quad(at(r, f, 0), at(r, e, 0), at(r, e, t), at(r, f, t), edge).quad(at(l, e, 0), at(l, f, 0), at(l, f, t), at(l, e, t), edge)
  s.quad(at(l, e, 0), at(r, e, 0), at(r, f, 0), at(l, f, 0), shade(edge, 0.7))
  return pz => y(pz) + t
}

/** Krzywizna z dobrych chęci: cała chata trochę się kładzie i faluje, a ziemi nadal dotyka */
export const krzywo = (src: Shape, k: number, seed: number): Shape =>
  warp(src, ([x, y, z]) => {
    const h = Math.max(0, y)
    return [
      x + h * k * (Math.sin(seed * 2.1) + 0.5 * Math.sin(z * 6 + seed)),
      y + Math.min(h, 0.5) * k * 0.7 * Math.sin(x * 5 + seed * 1.7),
      z + h * k * 0.6 * Math.cos(seed * 1.3 + x * 4)
    ]
  })

/** Rura od pieca zamiast komina, z kolankiem i daszkiem */
export function rura(s: Shape, x: number, y: number, z: number, h: number, color = '#7d8086'): Shape {
  s.box(x, y, z, 0.045, h, 0.045, color)
  s.box(x + 0.012, y + h * 0.72, z, 0.055, 0.02, 0.055, shade(color, 0.75))
  return s.box(x, y + h + 0.02, z, 0.09, 0.03, 0.09, shade(color, 0.7), {taper: 0.2, bottom: true})
}

export const cegla = (s: Shape, x: number, y: number, z: number, turn = 0): Shape =>
  s.add(new Shape().box(0, 0, 0, 0.07, 0.032, 0.036, '#b0573f'), x, y - 0.002, z, turn)

/** Wychodek z serduszkiem, najważniejszy budynek na działce */
export function wychodek(s: Shape, x: number, z: number, turn: number, seed = 1): Shape {
  const one = new Shape()
  const c = nth(['#9a7650', '#8b8378', '#7d6a52'], seed)
  buda(one, 0, 0, 0.17, 0.17, 0.4, 0.35, [c, shade(c, 0.88), shade(c, 1.08)], 0.045, seed)
  pulpit(one, 0, 0, 0.17, 0.17, 0.4, 0.35, ['#4c4b52'], {over: 0.025, n: 1})
  const f = wallOf(0, 0, 0.17, 0.17, 0)
  slab(one, f, 0, 0.01, 0.12, 0.34, 0.01, shade(c, 0.75), {bottom: false})
  const y = 0.27
  one.tri(on(f, -0.018, y, 0.012), on(f, 0, y - 0.022, 0.012), on(f, 0.018, y, 0.012), '#2a2420')
  for (const m of [-0.009, 0.009]) one.tri(on(f, m - 0.009, y, 0.012), on(f, m + 0.009, y, 0.012), on(f, m, y + 0.011, 0.012), '#2a2420')
  return s.add(krzywo(one, 0.07, seed), x, 0, z, turn)
}

/** Sznur z praniem między dwoma punktami, z paroma rzeczami, których nikt nie szuka */
export function sznur(s: Shape, a: Vec, b: Vec, seed = 1, n = 5): Shape {
  const at = (t: number): Vec => [
    a[0] + (b[0] - a[0]) * t,
    a[1] + (b[1] - a[1]) * t - Math.sin(t * Math.PI) * 0.03,
    a[2] + (b[2] - a[2]) * t
  ]
  s.tube([a, at(0.5), b], 0.004, '#d9d4c6', {sides: 3, caps: false})
  const colors = ['#f2eee4', '#c9574b', '#6f93b8', '#e3c055', '#8fae8a', '#f2eee4', '#d8a497']
  return s.as({sway: 0.35, season: 'czysty'}, q => {
    for (let i = 0; i < n; i++) {
      const t = (i + 0.5) / n
      const [p, r] = [at(t - 0.32 / n), at(t + 0.32 / n)]
      const h = 0.09 + (hash(i, seed) % 4) * 0.022
      const c = nth(colors, hash(i, seed, 2))
      const [p2, r2]: [Vec, Vec] = [
        [p[0], p[1] - h, p[2]],
        [r[0], r[1] - h, r[2]]
      ]
      q.quad(p2, r2, r, p, c).quad(r2, p2, p, r, shade(c, 0.85))
    }
  })
}

export const slupek = (s: Shape, x: number, z: number, h: number, color: string = T.drewnoC): Shape =>
  s.box(x, 0, z, 0.022, h, 0.022, color)

export function beczka(s: Shape, x: number, z: number, color = '#4a78a0', h = 0.17): Shape {
  s.cylinder(x, 0, z, 0.055, h, color, {sides: 7, top: '#5c87a0'})
  return s.cylinder(x, h * 0.6, z, 0.058, 0.012, shade(color, 0.75), {sides: 7})
}

export const opona = (s: Shape, x: number, y: number, z: number, r = 0.075): Shape =>
  s.cylinder(x, y, z, r, 0.045, '#2f3036', {sides: 8, top: '#3b3c43'}).cylinder(x, y + 0.004, z, r * 0.5, 0.043, '#55504a', {sides: 6})

/** Stos drewna na opał */
export function szczapy(s: Shape, x: number, z: number, w: number, turn = 0): Shape {
  const one = new Shape()
  const n = Math.max(3, Math.round(w / 0.055))
  for (let r = 0; r < 3; r++)
    for (let i = 0; i < n - (r % 2); i++) {
      const px = (i - (n - 1 - (r % 2)) / 2) * 0.055
      one.box(px, r * 0.045, 0, 0.05, 0.043, 0.13, nth(['#c69a62', '#b5854f', '#d5ad74'], i * 2 + r), {top: '#7a5a3c'})
    }
  return s.add(one, x, 0, z, turn)
}

/** Kura: jedyny pełnoetatowy pracownik podwórka */
export function kura(s: Shape, x: number, z: number, turn: number, color = '#c98a4b', y = 0.01): Shape {
  const one = new Shape().look({season: 'czysty'})
  one
    .box(0, 0.02, 0, 0.034, 0.036, 0.056, color, {taper: 0.75, bottom: true})
    .box(0, 0.045, -0.026, 0.012, 0.03, 0.022, shade(color, 0.7), {taper: 0.5})
  one.box(0, 0.045, 0.024, 0.02, 0.032, 0.02, color).box(0, 0.075, 0.024, 0.007, 0.012, 0.016, '#d8322a')
  one.box(0, 0.058, 0.037, 0.008, 0.008, 0.012, '#f0bf2a')
  return s.add(one, x, y, z, turn)
}

/** Koza na dachu widzi więcej niż sołtys */
export function koza(s: Shape, x: number, y: number, z: number, turn: number, color = '#ece6da'): Shape {
  const one = new Shape().look({season: 'czysty'})
  for (const a of [-0.045, 0.045]) for (const b of [-0.022, 0.022]) one.box(a, 0, b, 0.014, 0.07, 0.014, shade(color, 0.7))
  one.box(0, 0.06, 0, 0.13, 0.07, 0.065, color, {bottom: true})
  one.box(0.075, 0.1, 0, 0.045, 0.075, 0.045, color).box(0.1, 0.13, 0, 0.055, 0.04, 0.036, shade(color, 0.93), {bottom: true})
  for (const b of [-0.014, 0.014]) one.box(0.075, 0.172, b, 0.01, 0.04, 0.01, '#6f675c', {taper: 0.4})
  return s.add(one, x, y, z, turn)
}

/** Schodki z desek albo betonu przed progiem */
export function schodki(s: Shape, w: Wall, a: number, wide: number, h: number, n: number, color: string, deep = 0.06): Shape {
  for (let i = 0; i < n; i++) slab(s, w, a, 0, wide, (h * (n - i)) / n, deep, color, {from: i * deep, bottom: false})
  return s
}

/** Ściany, na których stoi się tyłem do frontu, też mają okna; skrót na wszystkie cztery strony */
export const boki = (x: number, z: number, w: number, d: number, y = 0): [Wall, Wall, Wall, Wall] => [
  wallOf(x, z, w, d, 0, y),
  wallOf(x, z, w, d, 1, y),
  wallOf(x, z, w, d, 2, y),
  wallOf(x, z, w, d, 3, y)
]

/** Koło na ścianie: okrągłe okno, drzwi, tarcza */
export function krag(s: Shape, w: Wall, a: number, y: number, r: number, color: string, out = 0.008, glow = 0, n = 10): Shape {
  const at = (i: number): Vec => on(w, a + Math.cos((i / n) * Math.PI * 2) * r, y + Math.sin((i / n) * Math.PI * 2) * r, out)
  for (let i = 0; i < n; i++) s.tri(on(w, a, y, out), at(i), at(i + 1), color, glow)
  return s
}

/** Okno zamknięte łukiem, z ramą i szprosem */
export function lukowe(s: Shape, w: Wall, a: number, y: number, wide: number, h: number, frame: string, random: Random, lit = 0.7): Shape {
  const shape = (q: Shape, k: number, color: string, out: number, glow: number): void => {
    const r = wide / 2 + k
    plate(q, w, a, y - k, r * 2, h + k, color, out, glow)
    const at = (i: number): Vec => on(w, a + Math.cos((i / 5) * Math.PI) * r, y + h + Math.sin((i / 5) * Math.PI) * r, out)
    for (let i = 0; i < 5; i++) q.tri(on(w, a, y + h, out), at(i), at(i + 1), color, glow)
  }
  shape(s, 0.018, frame, 0.006, 0)
  const on1 = random() < lit ? 1 : 0
  glass(s, q => shape(q, 0, T.szyba, 0.01, on1))
  plate(s, w, a, y, 0.012, h + wide * 0.45, frame, 0.014)
  return plate(s, w, a, y + h, wide, 0.012, frame, 0.0145)
}

/** Palma: krzywy pień i siedem liści */
export function palma(s: Shape, x: number, z: number, h: number, seed = 1, y = 0, season: Seasonal = 'igly'): Shape {
  const lean = ((hash(seed, 3) & 255) / 255 - 0.5) * h * 0.4
  const top: Vec = [x + lean, y + h, z + lean * 0.4]
  s.tube([[x, y, z], [x + lean * 0.3, y + h * 0.5, z + lean * 0.1], top], h * 0.045, '#9a7a52', {sides: 5, r2: h * 0.028, caps: false})
  return s.as({season, sway: 0.4}, q => {
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2 + seed
      const [c, n] = [Math.cos(a), Math.sin(a)]
      const l = h * (0.42 + (i % 3) * 0.05)
      const p = (d: number, side: number, up: number): Vec => [
        top[0] + c * d * l - n * side,
        top[1] + up * l,
        top[2] + n * d * l + c * side
      ]
      const wide = h * 0.07
      const [m, tip] = [p(0.5, 0, 0.3), p(1, 0, -0.12)]
      const paint = i % 2 ? '#5f9a45' : '#4f8a3f'
      for (const k of [1, -1]) {
        const e = p(0.5, k * wide, 0.2)
        const [u, v] = k > 0 ? [e, m] : [m, e]
        q.tri(top, u, v, paint).tri(top, v, u, shade(paint, 0.7))
        q.tri(u, tip, v, shade(paint, 1.12)).tri(v, tip, u, shade(paint, 0.75))
      }
    }
    q.ico(top[0], top[1] - h * 0.03, top[2], h * 0.05, '#7a5a38')
  })
}

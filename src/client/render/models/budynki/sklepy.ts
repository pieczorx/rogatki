import type {Random} from '../../../../shared/random.ts'
import {type Look3D, Shape, shade, type Vec} from '../../kit.ts'
import {
  ac,
  awning,
  bench,
  bin,
  bush,
  clockFace,
  clutter,
  door,
  fence,
  fenced,
  figure,
  flagpole,
  flatRoof,
  gableRoof,
  glass,
  globe,
  lawn,
  letters,
  neon,
  nth,
  on,
  pane,
  panes,
  parked,
  patch,
  paving,
  plate,
  shell,
  shine,
  shopfront,
  sign,
  slab,
  solar,
  spin,
  spread,
  T,
  table,
  thuja,
  tree,
  type Wall,
  wall,
  wallOf
} from '../miasto/klocki.ts'
import {turned, variants, wheel} from '../tools.ts'

// Każdy sklep poznaje się z góry po jednej wielkiej rzeczy: bucie, okularach, torcie albo akwarium. Front na +Z.

const ZLOTO = '#d9a93c'
const TEKTURA = '#c59a63'
/** Auta z katalogu ulicy są narysowane większe niż na jezdni */
const AUTO = 0.72

// --- Klocki tylko dla sklepów ---

/** Osobna część, którą potem się obraca. Śnieg na niej nie leży, bo to po niej poznaje się sklep. */
export const part = (look: Partial<Look3D> = {}): Shape => new Shape().look({season: 'odsniezany', ...look})

/** Płaska wycinanka postawiona pionowo; punkty (x, y) przeciwnie do ruchu wskazówek, licem na +Z */
export const cut = (
  points: readonly (readonly [number, number])[],
  thick: number,
  color: string,
  edge = shade(color, 0.85),
  look: Partial<Look3D> = {}
): Shape =>
  turned(
    part(look).prism(
      points.map(([x, y]) => [x, -y] as const),
      -thick / 2,
      thick,
      edge,
      {top: color, bottom: true}
    ),
    Math.PI / 2
  )

/** Poziome elipsy [y, x, z, rx, rz] jedna nad drugą: but, szynka, suknia */
export function loft(
  s: Shape,
  rings: readonly (readonly [number, number, number, number, number])[],
  color: readonly string[],
  sides = 10
): void {
  const at = (i: number, k: number): Vec => {
    const [y, x, z, rx, rz] = rings[k]!
    const a = (i / sides) * Math.PI * 2
    return [x + Math.cos(a) * rx, y, z - Math.sin(a) * rz]
  }
  const last = rings.length - 1
  for (let i = 0; i < sides; i++) {
    for (let k = 0; k < last; k++) s.quad(at(i, k), at(i + 1, k), at(i + 1, k + 1), at(i, k + 1), nth(color, Math.min(k, color.length - 1)))
    s.tri(at(i, last), at(i + 1, last), [rings[last]![1], rings[last]![0], rings[last]![2]], color.at(-1)!)
  }
}

/** Kółko na ścianie */
function disk(s: Shape, w: Wall, a: number, y: number, r: number, color: string, out = 0.012, glow = 0, n = 10): void {
  const at = (i: number): Vec => on(w, a + Math.cos((i / n) * Math.PI * 2) * r, y + Math.sin((i / n) * Math.PI * 2) * r, out)
  for (let i = 0; i < n; i++) s.tri(on(w, a, y, out), at(i), at(i + 1), color, glow)
}

/** Obręcz stojąca jak koło: oprawka, rakieta, kosz */
function hoop(s: Shape, x: number, y: number, z: number, r: number, thick: number, deep: number, color: string, n = 12, squash = 1): void {
  const at = (i: number, k: number, dz: number): Vec => {
    const a = (i / n) * Math.PI * 2
    return [x + Math.cos(a) * k, y + Math.sin(a) * k * squash, z + dz]
  }
  const [q, d] = [r - thick, deep / 2]
  for (let i = 0; i < n; i++) {
    const j = i + 1
    s.quad(at(i, q, d), at(i, r, d), at(j, r, d), at(j, q, d), color)
      .quad(at(i, r, -d), at(i, q, -d), at(j, q, -d), at(j, r, -d), color)
      .quad(at(i, r, -d), at(j, r, -d), at(j, r, d), at(i, r, d), shade(color, 0.9))
      .quad(at(j, q, -d), at(i, q, -d), at(i, q, d), at(j, q, d), shade(color, 0.75))
  }
}

/** Ściana okrągłego budynku w kierunku `turn` od frontu */
const round = (z: number, r: number, turn: number): Wall => wall(Math.sin(turn) * r, z + Math.cos(turn) * r, turn)

const LOW: readonly (readonly [number, number])[] = [
  [-0.28, 0.035],
  [0.28, 0.035],
  [0.31, 0.055],
  [0.22, 0.092],
  [0.03, 0.12],
  [-0.24, 0.138],
  [-0.31, 0.115]
]
const DROP: readonly (readonly [number, number])[] = [
  [-0.26, 0.04],
  [0.26, 0.04],
  [0.285, 0.1],
  [0.2, 0.15],
  [-0.2, 0.17],
  [-0.28, 0.13]
]

/** Auto z salonu przodem do +X: płaski bolid albo elektryczna kropla */
function wozek(color: string, low: boolean): Shape {
  const s = new Shape()
  s.look({gloss: 0.95, season: 'odsniezany'})
  s.add(cut(low ? LOW : DROP, 0.27, color, shade(color, 1.06), {gloss: 0.95}))
  if (low) {
    s.box(-0.04, 0.108, 0, 0.3, 0.062, 0.24, '#20242f', {taper: 0.42, taperZ: 0.72, top: color})
    s.box(-0.27, 0.13, 0.1, 0.02, 0.05, 0.02, '#20242f').box(-0.27, 0.13, -0.1, 0.02, 0.05, 0.02, '#20242f')
    s.box(-0.28, 0.178, 0, 0.075, 0.012, 0.3, color, {bottom: true})
    s.box(0.12, 0.096, 0, 0.1, 0.01, 0.07, '#20242f')
  } else {
    s.box(-0.01, 0.15, 0, 0.4, 0.1, 0.24, '#2a3a4c', {taper: 0.55, taperZ: 0.78, top: '#dfe8ec'})
  }
  const [r, y] = low ? [0.062, 0.062] : [0.055, 0.055]
  for (const x of [-0.18, 0.185]) for (const m of [1, -1] as const) wheel(s, x, y, m * 0.13, r, 0.05, m, '#23252c', low ? ZLOTO : '#d5dade')
  for (const m of [-1, 1]) {
    neon(s, q => q.box(low ? 0.265 : 0.255, low ? 0.07 : 0.11, m * 0.09, 0.035, 0.016, 0.06, '#eaf6ff'), 0.7)
    neon(s, q => q.box(low ? -0.3 : -0.27, 0.1, m * 0.09, 0.02, 0.018, 0.07, '#ff4a3a'), 0.6)
  }
  return s
}

/** Cena na patyku, zawsze z dopiskiem drobnym drukiem */
function price(s: Shape, x: number, z: number, text: string, color: string): void {
  s.box(x, 0, z, 0.014, 0.16, 0.014, T.stal).box(x, 0.13, z, 0.2, 0.11, 0.014, T.biel, {bottom: true})
  letters(s, wall(x, z + 0.007, 0), text, 0, 0.185, 0.06, color, {out: 0.004})
}

export interface Store {
  text: string
  wall: string
  trim: string
  letters: string
  goods: readonly string[]
  /** Wysokość liter */
  size?: number
  h?: number
  z?: number
  d?: number
  door?: number
  awning?: readonly [string, string]
  floor?: string
}
/** Zwykły lokal na jedno pole. Oddaje wysokość dachu, bo na nim stoi to, po czym sklep poznaje się z góry. */
export function store(s: Shape, random: Random, o: Store): number {
  const {z = -0.14, d = 0.62, h = 0.55} = o
  const w = 0.88
  paving(s, 0, 0, 0.99, 0.99, 0.25, o.floor ?? '#c6c0b3')
  shell(s, 0, 0, z, w, h, d, o.wall, shade(o.wall, 0.94))
  const f = wallOf(0, z, w, d, 0)
  shopfront(s, f, 0, 0, w - 0.1, 0.4, o.trim, {door: o.door ?? 0.24, goods: o.goods})
  if (o.awning) awning(s, f, 0, 0.42, w - 0.04, o.awning[0], o.awning[1], 0.13, 8)
  sign(s, f, o.text, 0, 0.485, o.size ?? 0.075, o.trim, o.letters, {wide: w, deep: 0.035, pad: 0.018, neon: 1})
  flatRoof(s, 0, h, z, w, d, o.trim, {h: 0.05})
  for (const k of [1, 3] as const) pane(s, wallOf(0, z, w, d, k), 0, 0.15, 0.24, 0.2, random, {frame: o.trim})
  door(s, wallOf(0, z, w, d, 2), 0, o.trim, {step: false, pane: false})
  shine(s, 0, 0.35, 1.3, '#ffd6a0', 1)
  return h + 0.012
}

// --- Jedno pole ---

export const kram = variants(3, v => {
  const s = new Shape()
  const cloth = nth(
    [
      ['#c9574b', '#e8c15a', '#5f8f86'],
      ['#4f7fa8', '#efe6d2', '#c67c5b'],
      ['#7b9a55', '#e2a24a', '#b5506a']
    ] as const,
    v
  )
  patch(s, 0, 0.02, 0.92, 0.84, '#a88f60', 0)
  patch(s, 0.05, 0.3, 0.6, 0.24, '#97804f', 1)
  // Każdy słupek z innego płotu, więc dach też jest, jaki jest
  const top = [0.6, 0.53, 0.82, 0.72]
  for (const [i, [x, z]] of (
    [
      [-0.36, 0.2],
      [0.37, 0.18],
      [-0.35, -0.26],
      [0.36, -0.25]
    ] as const
  ).entries())
    s.box(x, 0, z, 0.036, top[i]!, 0.036, nth([T.drewno, '#8f9aa0', T.drewnoC], i))
  const at = (i: number, k: number): Vec => {
    const [u, t] = [i / 5, k / 3]
    const y = (top[0]! * (1 - u) + top[1]! * u) * t + (top[2]! * (1 - u) + top[3]! * u) * (1 - t)
    return [-0.43 + u * 0.87, y - Math.sin(u * Math.PI) * 0.055 - Math.sin(t * Math.PI) * 0.03 - (k === 3 ? 0.05 : 0), -0.33 + t * 0.62]
  }
  for (let i = 0; i < 5; i++)
    for (let k = 0; k < 3; k++) {
      const c = nth(cloth, i * 2 + k + (i === 3 ? 1 : 0))
      s.quad(at(i, k + 1), at(i + 1, k + 1), at(i + 1, k), at(i, k), c)
      s.quad(at(i, k), at(i + 1, k), at(i + 1, k + 1), at(i, k + 1), shade(c, 0.62))
    }
  // Lada z desek na skrzynkach
  for (const x of [-0.24, 0.24]) s.box(x, 0, 0.14, 0.17, 0.18, 0.17, '#b98a50')
  for (const [i, c] of [T.drewno, T.drewnoJ, '#9c6c3a'].entries())
    s.box((i - 1) * 0.012, 0.18, 0.07 + i * 0.068, 0.74, 0.024, 0.062, c, {bottom: true})
  for (const [i, c] of ['#d8453a', '#7fb347', '#e8791e'].entries()) {
    const x = -0.25 + i * 0.2
    s.box(x, 0.204, 0.14, 0.15, 0.05, 0.14, T.drewnoC, {taper: 1.12})
    for (const [k, [a, b]] of (
      [
        [-0.035, 0.03],
        [0.035, 0.02],
        [0, -0.035]
      ] as const
    ).entries())
      s.ico(x + a, 0.265, 0.14 + b, 0.036, c, {seed: k})
  }
  for (const x of [0.29, 0.345]) s.cylinder(x, 0.204, 0.15, 0.024, 0.065, '#f0a81c', {sides: 6, top: T.biel})
  sign(s, wall(-0.02, 0.275, 0), 'KRAM', 0, 0.44, 0.08, T.drewnoJ, '#7a2f22', {neon: 0.35, deep: 0.02})
  figure(s, 0.04, -0.09, 0.34, '#5f7f9a', {hair: '#e2c15a'})
  neon(s, q => q.ico(-0.12, 0.42, 0, 0.028, '#ffd27a'))
  s.box(0.36, 0, 0.4, 0.15, 0.2, 0.014, '#33363f', {taperZ: 0.4})
  letters(s, wall(0.36, 0.409, 0), 'TANIO', 0, 0.11, 0.032, T.biel, {out: 0.002})
  s.cylinder(-0.38, 0, 0.36, 0.075, 0.13, '#b98a50', {sides: 8, r2: 0.09, top: '#efe0b4'})
  return shine(s, 0, 0.2, 0.9, '#ffc77a', 0.7)
})

export const pamiatki = variants(2, (v, random) => {
  const s = new Shape()
  const a = v ? '#2f6f8a' : '#a8452f'
  const y = store(s, random, {
    text: 'PAMIĄTKI',
    wall: '#e8d9b8',
    trim: a,
    letters: '#ffe2a0',
    size: 0.07,
    goods: ['#f0bf2a', '#c9574b', '#5f9ac0', '#7fb347'],
    awning: [a, T.biel]
  })
  // Śnieżna kula: szkło udają łuki i odblask, żeby zamek było widać
  const z = -0.14
  s.lathe(
    0,
    y,
    z,
    [
      [0.27, 0],
      [0.29, 0.05],
      [0.22, 0.13],
      [0.25, 0.17],
      [0, 0.17]
    ],
    ['#5a3a26', '#6f4a2c', '#5a3a26', T.biel],
    12
  )
  s.box(0.01, y + 0.17, z, 0.1, 0.17, 0.09, '#d9c3a0').box(0.01, y + 0.34, z, 0.13, 0.03, 0.11, '#b8a07c')
  for (const m of [-1, 1]) {
    s.cylinder(0.01 + m * 0.085, y + 0.16, z, 0.042, 0.24, '#e4d2b2', {sides: 6})
    s.cylinder(0.01 + m * 0.085, y + 0.4, z, 0.055, 0.1, '#a8452f', {sides: 6, r2: 0})
  }
  s.cylinder(-0.15, y + 0.17, z + 0.08, 0.05, 0.14, '#3f7a55', {sides: 6, r2: 0})
  s.as({gloss: 1, season: 'odsniezany'}, q => {
    const c = y + 0.33
    for (let k = 0; k < 3; k++) {
      const t = (k / 3) * Math.PI + 0.5
      q.tube(
        Array.from({length: 8}, (_, i): Vec => {
          const p = -0.62 + (i / 7) * (Math.PI + 1.24)
          return [Math.cos(p) * Math.cos(t) * 0.265, c + Math.sin(p) * 0.265, z + Math.cos(p) * Math.sin(t) * 0.265]
        }),
        0.008,
        '#dff2f7',
        {sides: 3, caps: false}
      )
    }
    for (let i = 0; i < 9; i++) {
      const [t, p, r] = [i * 2.4, -0.2 + (i % 5) * 0.27, 0.2]
      q.box(Math.cos(t) * r * Math.cos(p), c + Math.sin(p) * r, z + Math.sin(t) * r * Math.cos(p), 0.018, 0.018, 0.018, '#ffffff', {
        bottom: true
      })
    }
  })
  // Ciupaga wyższa od górala
  const axe = part()
  axe.box(0, 0, 0, 0.026, 0.62, 0.026, T.drewnoJ)
  axe.add(
    cut(
      [
        [-0.1, 0.5],
        [-0.015, 0.53],
        [0.08, 0.545],
        [0.08, 0.585],
        [-0.015, 0.6],
        [-0.12, 0.64]
      ],
      0.018,
      '#c3cbd2'
    )
  )
  s.add(turned(axe, 0, 0, -0.16), -0.43, 0.01, 0.32)
  // Obrotowy stojak z pocztówkami z innego miasta
  s.box(0.38, 0, 0.36, 0.016, 0.34, 0.016, T.stal)
  for (const [i, c] of ['#5fa8d0', '#f0bf2a', '#7fb347', '#e98fa8'].entries())
    s.box(0.38, 0.09 + (i % 2) * 0.12, 0.36 + (i < 2 ? 0.035 : -0.035), 0.12, 0.09, 0.012, c, {bottom: true})
  figure(s, 0.2, 0.4, 0.34, '#e8c15a')
  return s
})

export const obuwniczy = variants(3, v => {
  const s = new Shape()
  const [a, b] = nth(
    [
      ['#b8402f', '#f2dfae'],
      ['#8a5a33', '#e8c15a'],
      ['#3f6f8a', '#f2eee4']
    ] as const,
    v
  )
  paving(s, 0, 0, 0.99, 0.99, 0.25, '#c6c0b3')
  const boot = new Shape()
  loft(
    boot,
    [
      [0, 0.02, 0, 0.44, 0.21],
      [0.07, 0.02, 0, 0.455, 0.225],
      [0.071, 0.02, 0, 0.425, 0.2],
      [0.2, 0, 0, 0.405, 0.2],
      [0.31, -0.07, 0, 0.31, 0.19],
      [0.41, -0.15, 0, 0.22, 0.18],
      [0.78, -0.17, 0, 0.2, 0.18],
      [0.78, -0.17, 0, 0.235, 0.215],
      [0.9, -0.17, 0, 0.245, 0.225],
      [0.9, -0.17, 0, 0.19, 0.17],
      [0.82, -0.17, 0, 0.17, 0.15]
    ],
    [T.czern, T.czern, a, a, shade(a, 1.06), a, b, b, shade(b, 1.05), shade(b, 0.6), '#33262a'],
    14
  )
  boot.box(-0.33, 0, 0, 0.2, 0.05, 0.36, '#3a3036')
  // Nosek i sznurówki
  loft(
    boot,
    [
      [0.072, 0.3, 0, 0.16, 0.17],
      [0.17, 0.29, 0, 0.15, 0.155],
      [0.23, 0.25, 0, 0.09, 0.1]
    ],
    [b, shade(b, 1.05), shade(b, 1.05)],
    10
  )
  for (const [x, y] of [
    [0.16, 0.3],
    [0.09, 0.385],
    [0.045, 0.5],
    [0.04, 0.6],
    [0.04, 0.7]
  ] as const)
    boot.box(x, y, 0, 0.05, 0.026, 0.24, '#f7f3ea', {bottom: true})
  for (const m of [-1, 1]) boot.add(turned(new Shape().box(0, 0, 0, 0.03, 0.15, 0.05, '#f7f3ea'), m * 1.1), 0.075, 0.71, m * 0.02)
  const z = -0.12
  s.add(boot, 0, 0.01, z)
  // Wejście przez kostkę
  s.box(-0.17, 0, z + 0.17, 0.25, 0.47, 0.14, b, {top: shade(a, 0.8)})
  door(s, wall(-0.17, z + 0.24, 0), 0, shade(a, 0.7), {wide: 0.18, h: 0.41, lamp: true})
  s.box(0.17, 0.06, z + 0.15, 0.32, 0.2, 0.14, b, {top: shade(b, 0.85)})
  const w = wall(0.17, z + 0.22, 0)
  glass(s, q => plate(q, w, 0, 0.09, 0.27, 0.14, '#86aebd', 0.006, 1))
  for (const [i, c] of ['#c9574b', '#2a2b33', '#e8c15a'].entries())
    slab(s, w, -0.085 + i * 0.085, 0.09, 0.05, 0.03, 0.012, c).box(0.17 - 0.1 + i * 0.085, 0.12, z + 0.226, 0.02, 0.05, 0.012, c)
  sign(s, wall(-0.17, z + 0.2, 0), 'BUTY', 0, 0.66, 0.1, T.czern, '#ffd27a', {neon: 1, deep: 0.035, pad: 0.025})
  // Kapcie przed drzwiami: do środka wchodzi się w skarpetkach
  for (const [i, x] of [-0.42, -0.34, 0.06, 0.14].entries())
    s.box(x, 0.012, 0.36, 0.05, 0.03, 0.12, nth(['#e98fa8', '#e98fa8', '#5f8f86', '#5f8f86'], i), {taperZ: 0.75})
  figure(s, 0.34, 0.34, 0.34, '#6f93b8')
  bench(s, 0.32, 0.45, Math.PI)
  bush(s, 0.42, -0.42, 0.07, 1)
  return shine(s, 0, 0.3, 1.2, '#ffd6a0', 1)
})

export const cukiernia = variants(3, (v, random) => {
  const s = new Shape()
  const [icing, dough, accent] = nth(
    [
      ['#f2a7b8', '#f4e6cb', '#cf3a5a'],
      ['#7a4a30', '#f0dcb8', '#f0a83c'],
      ['#a8d8c8', '#f7efdc', '#e0708c']
    ] as const,
    v
  )
  paving(s, 0, 0, 0.99, 0.99, 0.25, '#e2d5bf')
  const z = -0.07
  // Talerz, trzy piętra, a na każdym polewa, która nie zdążyła zastygnąć
  s.cylinder(0, 0, z, 0.47, 0.03, '#f7f3ea', {sides: 14, r2: 0.485})
  let y = 0.03
  for (const [k, [r, h]] of (
    [
      [0.41, 0.42],
      [0.29, 0.25],
      [0.17, 0.18]
    ] as const
  ).entries()) {
    s.cylinder(0, y, z, r, h, k === 1 ? shade(dough, 0.95) : dough, {sides: 14})
    s.as({season: 'odsniezany'}, q => {
      q.lathe(
        0,
        y + h,
        z,
        [
          [r + 0.028, -0.045],
          [r + 0.03, 0.005],
          [r - 0.01, 0.032],
          [0, 0.032]
        ],
        [icing, shade(icing, 1.05), shade(icing, 1.03)],
        14
      )
      for (let i = 0; i < 14; i += k === 0 ? 1 : 2) {
        const w = round(z, r * Math.cos(Math.PI / 14), (i / 14) * Math.PI * 2)
        const long = 0.05 + ((i * 5 + k * 3) % 4) * 0.022
        if (k || (i !== 0 && i !== 1 && i !== 13)) slab(q, w, 0, h + y - 0.045 - long, 0.05, long, 0.024, icing)
      }
    })
    y += h + 0.03
  }
  s.as({season: 'odsniezany'}, q => {
    for (let i = 0; i < 7; i++) {
      const t = (i / 7) * Math.PI * 2 + 0.2
      q.ico(Math.cos(t) * 0.345, 0.53, z + Math.sin(t) * 0.345, 0.036, accent, {seed: i})
    }
    for (const [i, x] of [-0.08, 0, 0.08].entries()) {
      q.cylinder(x, y - 0.01, z + (i % 2 ? -0.05 : 0.04), 0.017, 0.15, nth(['#7fb8d8', '#f0bf2a', '#e98fa8'], i), {sides: 6})
      neon(q, p => p.ico(x, y + 0.175, z + (i % 2 ? -0.05 : 0.04), 0.027, '#ffc24a', {squash: 1.5}))
    }
  })
  const f = round(z, 0.41 * Math.cos(Math.PI / 14), 0)
  door(s, f, 0, accent, {wide: 0.17, h: 0.38, frame: '#f7f3ea'})
  for (const m of [-1, 1])
    for (const k of [2, 3, 5])
      pane(s, round(z, 0.41 * Math.cos(Math.PI / 14), (m * k * Math.PI * 2) / 14), 0, 0.13, 0.11, 0.18, random, {frame: accent, lit: 1})
  sign(s, wall(0, z + 0.42, 0), 'TORTY', 0, 0.49, 0.085, accent, '#fff3d6', {neon: 1, deep: 0.035, pad: 0.02})
  table(s, -0.32, 0.39, '#f7f3ea', 0.012)
  figure(s, 0.3, 0.4, 0.34, icing, {hair: '#c98a3f'})
  figure(s, 0.42, 0.33, 0.24, '#6fa53c')
  return shine(s, 0, 0.35, 1.3, '#ffcfb8', 1)
})

export const odziezowy = variants(3, (v, random) => {
  const s = new Shape()
  const [a, b, c] = nth(
    [
      ['#3f5f78', '#e2743c', '#f2eee4'],
      ['#6a4a63', '#e8c15a', '#5f8f86'],
      ['#3f6f5a', '#d8506a', '#f0dcae']
    ] as const,
    v
  )
  const y = store(s, random, {text: 'U KRYSI', wall: '#e4dccb', trim: a, letters: '#ffe2a0', goods: [b, c, '#8b94a1', b], awning: [a, c]})
  // Koszulka w rozmiarze XXXXL na wieszaku
  const z = -0.14
  const shirt = part()
  shirt.add(
    cut(
      [
        [-0.2, 0],
        [0.2, 0],
        [0.2, 0.32],
        [0.31, 0.25],
        [0.4, 0.38],
        [0.17, 0.54],
        [0.08, 0.54],
        [0, 0.48],
        [-0.08, 0.54],
        [-0.17, 0.54],
        [-0.4, 0.38],
        [-0.31, 0.25],
        [-0.2, 0.32]
      ],
      0.13,
      b
    )
  )
  for (const m of [0, Math.PI]) {
    const w = wall(0, m ? -0.065 : 0.065, m)
    plate(shirt, w, 0, 0.11, 0.4, 0.05, c, 0.004)
    plate(shirt, w, 0, 0.21, 0.4, 0.05, c, 0.004)
  }
  shirt.tube(
    [
      [-0.2, 0.5, 0],
      [0, 0.62, 0],
      [0.2, 0.5, 0]
    ],
    0.018,
    T.drewnoJ
  )
  shirt.tube(
    [
      [0, 0.61, 0],
      [0, 0.68, 0],
      [0.055, 0.73, 0],
      [0.03, 0.79, 0],
      [-0.04, 0.775, 0]
    ],
    0.012,
    T.stal
  )
  for (const x of [-0.12, 0.12]) s.box(x, y, z, 0.03, 0.09, 0.03, T.stal)
  s.add(shirt, 0, y + 0.08, z, 0, 1.02)
  // Wieszak „wszystko po cztery złote”
  s.box(-0.3, 0.3, 0.37, 0.34, 0.014, 0.014, T.stal, {bottom: true})
  for (const x of [-0.46, -0.14]) s.box(x, 0, 0.37, 0.014, 0.3, 0.014, T.stal)
  for (let i = 0; i < 6; i++)
    s.box(-0.42 + i * 0.048, 0.13, 0.37, 0.028, 0.17, 0.12, nth([b, '#7fa8c0', c, '#8a6a9a', '#e8c15a', a], i), {taperZ: 0.6})
  figure(s, 0.1, 0.38, 0.34, c, {hair: '#33343c'})
  return s
})

export const kapelusznik = variants(3, (v, random) => {
  const s = new Shape()
  const [hat, band, face] = nth(
    [
      ['#33343f', '#b8402f', '#e6cfa6'],
      ['#6a4630', '#e2a24a', '#c9d3c0'],
      ['#e0c27a', '#3f6f8a', '#e2b8a0']
    ] as const,
    v
  )
  paving(s, 0, 0, 0.99, 0.99, 0.25, '#c6c0b3')
  const [z, r, h] = [-0.05, 0.36, 0.72]
  const side = r * Math.cos(Math.PI / 12)
  s.cylinder(0, 0, z, r, h, face, {sides: 12, turn: Math.PI / 12})
  s.cylinder(0, 0, z, r + 0.02, 0.06, shade(face, 0.7), {sides: 12, turn: Math.PI / 12})
  const f = round(z, side, 0)
  door(s, f, 0, band, {wide: 0.18, h: 0.4})
  // Budynek ma oczy, nos i wąsy, więc kapelusz mu się należał
  for (const m of [-1, 1]) {
    const w = round(z, side, (m * Math.PI) / 6)
    disk(s, w, 0, 0.56, 0.088, T.biel, 0.01)
    glass(s, q => disk(q, w, 0, 0.56, 0.068, T.szyba, 0.016, 1))
    disk(s, w, m * -0.02, 0.555, 0.028, T.czern, 0.02, 0, 7)
    pane(s, round(z, side, m * Math.PI * 0.5), 0, 0.16, 0.13, 0.24, random, {frame: band})
    pane(s, round(z, side, m * Math.PI * 0.8333), 0, 0.16, 0.13, 0.24, random, {frame: band})
  }
  neon(s, q => q.ico(0, 0.535, z + side + 0.03, 0.045, '#f0a07a'), 0.35)
  const tash: (readonly [number, number])[] = [
    [0, 0],
    [0.08, -0.03],
    [0.19, -0.005],
    [0.25, 0.06],
    [0.17, 0.045],
    [0.08, 0.06],
    [0, 0.035],
    [-0.08, 0.06],
    [-0.17, 0.045],
    [-0.25, 0.06],
    [-0.19, -0.005],
    [-0.08, -0.03]
  ]
  s.add(cut(tash, 0.06, hat === '#e0c27a' ? '#7a4a30' : shade(hat, 0.9)), 0, 0.44, z + side + 0.04)
  s.as({season: 'odsniezany'}, q => {
    const crown = nth(
      [
        [
          [0.28, 0.03],
          [0.3, 0.46],
          [0.28, 0.48],
          [0, 0.48]
        ],
        [
          [0.3, 0.03],
          [0.3, 0.16],
          [0.23, 0.29],
          [0.11, 0.35],
          [0, 0.36]
        ],
        [
          [0.29, 0.03],
          [0.25, 0.24],
          [0.18, 0.3],
          [0.06, 0.25],
          [0, 0.25]
        ]
      ] as const,
      v
    )
    q.lathe(
      0,
      h,
      z,
      [
        [0, -0.02],
        [0.36, -0.02],
        [0.5, 0.025],
        [0.51, 0.045],
        [0.36, 0.03],
        [0.27, 0.03]
      ],
      [shade(hat, 0.6), shade(hat, 0.75), shade(hat, 1.2), shade(hat, 1.1), hat],
      14
    )
    q.lathe(0, h, z, crown, [hat, shade(hat, 1.12), shade(hat, 1.18), shade(hat, 1.18)], 12)
    q.cylinder(0, h + 0.035, z, 0.302, 0.085, band, {sides: 12})
    // Pióro za wstążką
    q.add(
      turned(
        cut(
          [
            [0, 0],
            [0.045, 0.1],
            [0.05, 0.28],
            [0, 0.38],
            [-0.03, 0.2]
          ],
          0.012,
          nth(['#e8c15a', '#7fb347', '#e98fa8'], v)
        ),
        0,
        0.5,
        -0.45
      ),
      0.27,
      h + 0.08,
      z + 0.1
    )
  })
  sign(s, wall(0.3, 0.44, 0), 'KAPELUSZE', 0, 0.23, 0.036, band, '#ffe9c0', {neon: 0.8, deep: 0.015})
  for (const x of [0.16, 0.44]) s.box(x, 0, 0.445, 0.014, 0.2, 0.014, T.stal)
  figure(s, -0.3, 0.38, 0.34, '#8a6a9a', {hair: hat})
  globe(s, -0.44, 0.44, 0.42)
  return shine(s, 0, 0.35, 1.1, '#ffd6a0', 0.9)
})

export const ksiegarnia = variants(3, (v, random) => {
  const s = new Shape()
  const covers = nth(
    [
      ['#8a3f3a', '#3f6f78', '#d0a048', '#4a5a86'],
      ['#4a6a4a', '#b8653f', '#6a4a78', '#c9a24a'],
      ['#3f5078', '#c08a4a', '#8a3f4f', '#5f8f7a']
    ] as const,
    v
  )
  paving(s, 0, 0, 0.99, 0.99, 0.25, '#c6c0b3')
  const z = -0.1
  let y = 0
  for (const [i, [w, h, d, turn]] of (
    [
      [0.88, 0.24, 0.64, 0],
      [0.84, 0.22, 0.62, 0],
      [0.8, 0.2, 0.6, 0.12],
      [0.74, 0.16, 0.54, -0.14]
    ] as const
  ).entries()) {
    const c = covers[i]!
    const book = new Shape()
    // Okładka wystaje poza kartki, grzbiet jest z lewej
    book.box(0, 0, 0, w, 0.026, d, c, {bottom: true}).box(0, h - 0.026, 0, w, 0.026, d, c, {bottom: true, top: shade(c, 1.1)})
    book.box(0.01, 0.026, 0, w - 0.05, h - 0.052, d - 0.05, '#efe4c8')
    book.box(-w / 2 + 0.012, 0, 0, 0.03, h, d + 0.004, shade(c, 0.9))
    for (const k of [0.36, 0.64])
      for (const m of [0, 2] as const) plate(book, wallOf(0.01, 0, w - 0.05, d - 0.05, m), 0, h * k, w - 0.06, 0.007, '#cdbf9c')
    for (const k of [-0.3, 0.3]) plate(book, wallOf(0, 0, w + 0.012, d, 3), k * d, 0.02, 0.03, h - 0.04, '#e8c96a', 0.004)
    s.add(book, 0, y, z, turn)
    y += h
  }
  const f = wall(0.01, z + 0.297, 0)
  door(s, f, 0.24, covers[1]!, {wide: 0.18, h: 0.4, frame: T.biel, lamp: true})
  slab(s, f, -0.12, 0.05, 0.44, 0.34, 0.03, shade(covers[1]!, 0.8))
  const w = wall(-0.11, z + 0.327, 0)
  glass(s, q => plate(q, w, 0, 0.08, 0.38, 0.28, '#86aebd', 0.006, 1))
  for (let i = 0; i < 9; i++)
    plate(s, w, -0.165 + i * 0.041, 0.09 + (i % 5 === 3 ? 0.13 : 0), 0.03, 0.1 + ((i * 3) % 4) * 0.012, nth(covers, i * 3 + 1), 0.01, 0.4)
  sign(s, wall(0, z + 0.33, 0), 'KSIĄŻKI', 0, 0.56, 0.08, null, '#7a2f22', {neon: 0.5})
  // Dach z otwartej książki, grzbietem do góry: ktoś zaznaczył, gdzie skończył
  s.as({season: 'odsniezany'}, q => {
    const top = y + 0.2
    for (const m of [1, -1]) {
      const p = (k: number, dz: number, lift: number): Vec => [m * k * 0.45, top - k * 0.19 + lift, z + m * dz * 0.31]
      q.quad(p(1, 1, 0), p(1, -1, 0), p(0, -1, 0), p(0, 1, 0), covers[0]!)
      q.quad(p(0, 0.94, -0.03), p(0, -0.94, -0.03), p(0.96, -0.94, -0.03), p(0.96, 0.94, -0.03), '#d8caa6')
      q.quad(p(0, 1, -0.035), p(1, 1, -0.035), p(1, 1, 0), p(0, 1, 0), '#efe4c8')
      q.quad(p(1, -1, -0.035), p(0, -1, -0.035), p(0, -1, 0), p(1, -1, 0), '#efe4c8')
      q.quad(p(1, 1, -0.035), p(1, -1, -0.035), p(1, -1, 0), p(1, 1, 0), shade(covers[0]!, 0.8))
      q.quad(p(0.3, 0.55, 0.004), p(0.3, -0.55, 0.004), p(0.2, -0.55, 0.004), p(0.2, 0.55, 0.004), '#e8c96a')
      q.quad(p(0.82, 0.55, 0.004), p(0.82, -0.55, 0.004), p(0.72, -0.55, 0.004), p(0.72, 0.55, 0.004), '#e8c96a')
    }
  })
  s.box(0, y, z, 0.05, 0.17, 0.4, '#d8caa6')
  // Skrzynia z przecenionymi, w niej wciąż ten sam poradnik
  s.box(-0.33, 0, 0.36, 0.26, 0.13, 0.14, T.drewno, {top: T.drewnoC})
  for (let i = 0; i < 6; i++) s.box(-0.43 + i * 0.04, 0.1, 0.36, 0.028, 0.07, 0.1, nth(covers, i))
  figure(s, 0.0, 0.4, 0.34, nth(covers, 3), {hair: random() < 0.5 ? '#cfd0cc' : '#5a3f2c'})
  return shine(s, 0, 0.35, 1.2, '#ffd9a0', 1)
})

export const optyk = variants(2, (v, random) => {
  const s = new Shape()
  const a = v ? '#2f7f86' : '#c8452f'
  const y = store(s, random, {
    text: 'OPTYK',
    wall: '#f0eee8',
    trim: '#3f4a5a',
    letters: '#ffffff',
    size: 0.085,
    goods: ['#33343f', a, '#33343f', '#8a5a33', a],
    floor: '#d3d6d6'
  })
  const z = -0.02
  s.as({season: 'odsniezany'}, q => {
    for (const m of [-1, 1]) {
      const x = m * 0.235
      hoop(q, x, y + 0.25, z, 0.215, 0.045, 0.06, a, 14, 0.92)
      for (const back of [0, Math.PI]) {
        glass(q, p => disk(p, wall(x, z, back), 0, y + 0.25, 0.175, '#a5d8e6', 0.012, 1, 14))
        // Odblask jak w kreskówce, gdy ktoś wpadł na pomysł
        const w = wall(x, z, back)
        q.quad(
          on(w, -0.09, y + 0.17, 0.02),
          on(w, -0.05, y + 0.15, 0.02),
          on(w, 0.08, y + 0.33, 0.02),
          on(w, 0.03, y + 0.36, 0.02),
          '#f4fcff'
        )
      }
      q.box(m * 0.44, y + 0.29, z - 0.2, 0.03, 0.045, 0.44, shade(a, 0.85), {bottom: true})
      q.add(turned(new Shape().box(0, -0.12, 0, 0.03, 0.14, 0.045, shade(a, 0.85), {bottom: true}), 0.45), m * 0.44, y + 0.32, z - 0.42)
    }
    q.box(0, y + 0.29, z, 0.09, 0.045, 0.05, a, {bottom: true})
  })
  // Tablica, na której ostatni rząd widzi tylko optyk
  s.box(-0.34, 0, 0.35, 0.02, 0.1, 0.02, T.stal).box(-0.34, 0.1, 0.35, 0.22, 0.32, 0.02, T.biel, {bottom: true})
  const w = wall(-0.34, 0.36, 0)
  letters(s, w, 'E', 0, 0.36, 0.075, T.czern, {out: 0.003})
  letters(s, w, 'FP', 0, 0.27, 0.05, T.czern, {out: 0.003})
  letters(s, w, 'TOZ', 0, 0.2, 0.034, T.czern, {out: 0.003})
  letters(s, w, 'LPED', 0, 0.145, 0.022, T.czern, {out: 0.003})
  figure(s, 0.08, 0.4, 0.34, '#e8c15a', {hair: '#5a3f2c'})
  s.box(0.38, 0, 0.36, 0.16, 0.1, 0.16, '#8b94a1')
  bush(s, 0.38, 0.36, 0.09, v + 1, undefined, 0.17)
  return s
})

export const paczki = variants(3, (v, random) => {
  const s = new Shape()
  const a = nth(['#e0a02c', '#3f8f78', '#c9574b'], v)
  paving(s, 0, 0, 0.99, 0.99, 0.25, '#bdb9b0')
  const [z, w, d, h] = [-0.15, 0.84, 0.6, 0.64]
  shell(s, 0, 0, z, w, h, d, TEKTURA, shade(TEKTURA, 0.92))
  s.quad(
    [-w / 2, h - 0.05, z + d / 2],
    [w / 2, h - 0.05, z + d / 2],
    [w / 2, h - 0.05, z - d / 2],
    [-w / 2, h - 0.05, z - d / 2],
    '#7d5f3a'
  )
  // Klapy kartonu, taśma i zawartość, której nikt nie zamawiał
  const flap = (p: readonly [Vec, Vec, Vec, Vec]): void => {
    s.quad(...p, shade(TEKTURA, 1.1)).quad(p[3], p[2], p[1], p[0], shade(TEKTURA, 0.75))
  }
  const [l, f, n] = [w / 2, z + d / 2, z - d / 2]
  flap([
    [l, h, f],
    [l, h, n],
    [l + 0.1, h + 0.17, n + 0.03],
    [l + 0.1, h + 0.17, f - 0.03]
  ])
  flap([
    [-l, h, n],
    [-l, h, f],
    [-l - 0.09, h + 0.2, f - 0.03],
    [-l - 0.09, h + 0.2, n + 0.03]
  ])
  flap([
    [l, h, n],
    [-l, h, n],
    [-l + 0.03, h + 0.2, n - 0.1],
    [l - 0.03, h + 0.2, n - 0.1]
  ])
  s.as({season: 'odsniezany'}, q => {
    for (const [i, [x, dz, size, tall]] of (
      [
        [-0.24, -0.1, 0.24, 0.24],
        [0.04, -0.13, 0.22, 0.34],
        [0.28, -0.1, 0.2, 0.16],
        [-0.22, 0.14, 0.26, 0.13],
        [0.16, 0.14, 0.28, 0.2]
      ] as const
    ).entries()) {
      const c = nth(['#d8b07a', a, '#e6cfa6', '#b98a50', '#7fa8c0'], i)
      q.add(
        new Shape().box(0, 0, 0, size, tall, size * 0.82, c).box(0, 0.001, 0, 0.04, tall + 0.002, size * 0.82 + 0.006, shade(c, 0.75)),
        x,
        h - 0.05,
        z + dz,
        i * 0.23 - 0.4
      )
    }
  })
  const front = wallOf(0, z, w, d, 0)
  slab(s, front, 0, h - 0.13, w, 0.13, 0.03, a)
  sign(s, wall(0, z + d / 2 + 0.03, 0), 'PACZKI', 0, h - 0.065, 0.082, null, '#fff6dc', {neon: 1})
  // Ściana skrytek; jedna zawsze otwarta i zawsze cudza
  for (let i = 0; i < 5; i++)
    for (let k = 0; k < 4; k++) {
      const [x, y] = [-0.335 + i * 0.1, 0.035 + k * 0.11]
      const open = i === 3 && k === 1
      plate(s, front, x, y, 0.09, 0.1, open ? T.czern : (i + k) % 3 ? '#e8e4da' : a, 0.012)
      if (!open) plate(s, front, x + 0.028, y + 0.04, 0.012, 0.02, T.stal, 0.016)
    }
  slab(s, wall(-0.035 + 0.045, z + d / 2, -1.2), 0.05, 0.145, 0.09, 0.1, 0.008, '#e8e4da')
  neon(s, q => plate(q, front, 0.13, 0.26, 0.07, 0.1, '#7fe0c8', 0.014), 0.8)
  door(s, front, 0.29, shade(a, 0.8), {wide: 0.18, h: 0.41})
  // Strzałka „góra” pokazuje dół
  const arrow = cut(
    [
      [0, 0],
      [0.07, 0.08],
      [0.03, 0.08],
      [0.03, 0.22],
      [-0.03, 0.22],
      [-0.03, 0.08],
      [-0.07, 0.08]
    ],
    0.01,
    '#7a2f22'
  )
  for (const m of [-1, 1])
    s.add(arrow, m * (w / 2 + 0.006), 0.2, z - 0.08, (m * Math.PI) / 2).add(arrow, m * (w / 2 + 0.006), 0.2, z + 0.1, (m * Math.PI) / 2)
  figure(s, 0.02, 0.38, 0.34, a, {hair: '#33343c'})
  s.box(-0.28, 0, 0.36, 0.2, 0.14, 0.15, '#d8b07a').box(-0.28, 0.14, 0.36, 0.05, 0.004, 0.152, '#a87c46')
  s.add(new Shape().box(0, 0, 0, 0.13, 0.1, 0.12, a), -0.3, 0.14, 0.36, 0.3 + random() * 0.4)
  return shine(s, 0, 0.35, 1.1, '#ffe0b0', 0.9)
})

export const zoologiczny = variants(2, (v, random) => {
  const s = new Shape()
  const a = v ? '#5a7f4a' : '#3f7f8f'
  const y = store(s, random, {
    text: 'RYBKI',
    wall: '#ecdfc4',
    trim: a,
    letters: '#ffe2a0',
    size: 0.085,
    goods: ['#5fc0dc', '#e8791e', '#5fc0dc', '#7fb347'],
    awning: [a, '#f7efdc']
  })
  const z = -0.14
  // Kula z wodą po brzegi; rybka pływa w kółko i za każdym razem dziwi się na nowo
  s.as({gloss: 0.9, season: 'czysty'}, q => {
    q.lathe(
      0,
      y,
      z,
      [
        [0.16, 0],
        [0.27, 0.09],
        [0.315, 0.21],
        [0.29, 0.33],
        [0.25, 0.39]
      ],
      ['#e8c98a', '#58b4d4', '#6cc4e0', '#a8e0ee'],
      14
    )
    q.lathe(
      0,
      y,
      z,
      [
        [0.25, 0.39],
        [0.295, 0.415],
        [0.255, 0.42],
        [0.24, 0.36],
        [0, 0.36]
      ],
      ['#d8f2f7', '#eefafc', '#a8e0ee', '#4fb0d2'],
      14
    )
  })
  for (const [i, t] of [0.6, 2.4, 4].entries()) {
    const [x, dz] = [Math.cos(t) * 0.3, Math.sin(t) * 0.3]
    s.box(x, y + 0.02, z + dz, 0.02, 0.16 + i * 0.05, 0.02, '#4f9a55', {taper: 0.4})
  }
  const fish = new Shape()
  fish.as({gloss: 0.6, season: 'czysty'}, q => {
    q.ico(0, 0, 0.13, 0.085, ['#ee7a1e', '#f59432'], {squash: 0.75, seed: 2})
    for (const [t, h] of [
      [1, 0.075],
      [-1, 0.02]
    ] as const)
      q.tri([-0.065, 0, 0.13], [-0.17, h, 0.13], [-0.13, h - 0.06, 0.13], '#f7b04a')
        .tri([-0.13, h - 0.06, 0.13], [-0.17, h, 0.13], [-0.065, 0, 0.13], '#f7b04a')
        .box(0.05, 0.015, 0.13 + t * 0.055, 0.025, 0.025, 0.012, T.czern)
    q.tri([-0.04, 0.05, 0.13], [0.03, 0.055, 0.13], [-0.03, 0.12, 0.13], '#f7b04a').tri(
      [-0.03, 0.12, 0.13],
      [0.03, 0.055, 0.13],
      [-0.04, 0.05, 0.13],
      '#f7b04a'
    )
  })
  spin(s, {shape: fish, x: 0, y: y + 0.4, z, axis: 'y', spins: 90})
  // Buda z tabliczką „wynajmę”
  s.box(-0.32, 0, 0.37, 0.18, 0.13, 0.17, '#c98a4b')
  gableRoof(s, -0.32, 0.13, 0.37, 0.18, 0.08, 0.17, '#a8452f', {along: 'z', eave: 0.02, verge: 0.015, wall: '#c98a4b', thick: 0.016})
  disk(s, wall(-0.32, 0.455, 0), 0, 0.07, 0.045, T.czern, 0.004, 0, 8)
  figure(s, 0.02, 0.38, 0.34, '#c9574b')
  // Papuga na żerdzi powtarza ceny
  s.box(0.38, 0, 0.38, 0.018, 0.3, 0.018, T.drewnoC).box(0.38, 0.29, 0.38, 0.14, 0.014, 0.014, T.drewnoC)
  s.ico(0.36, 0.35, 0.38, 0.04, '#d8453a', {squash: 1.3})
    .ico(0.36, 0.41, 0.385, 0.027, '#3fa05a', {seed: 1})
    .box(0.36, 0.4, 0.415, 0.014, 0.018, 0.022, T.zolty)
  return s
})

export const zabawki = variants(3, (v, random) => {
  const s = new Shape()
  const [a, b, c] = nth(
    [
      ['#d8574a', '#4a86b8', '#eeb93a'],
      ['#e08a3a', '#5f9a6a', '#7a6ab0'],
      ['#4a9aa0', '#e2708c', '#eec24a']
    ] as const,
    v
  )
  paving(s, 0, 0, 0.99, 0.99, 0.25, '#d8cdb8')
  const block = (x: number, y: number, z: number, size: number, color: string, text: string, turn: number): void => {
    const one = new Shape()
    one.bevel(0, 0, 0, size, size, size, color, {r: 0.035, edge: shade(color, 1.15)})
    for (const k of [0, 1, 2, 3] as const) {
      const w = wallOf(0, 0, size, size, k)
      if (!turn && k === 0) continue
      plate(one, w, 0, size * 0.18, size * 0.64, size * 0.64, '#f7f0dc', 0.004)
      letters(one, w, text, 0, size / 2, size * 0.42, color, {out: 0.009, bold: 1.5})
    }
    s.add(one, x, y, z, turn)
  }
  // Mury z klocków, bo tynk się nudził
  block(-0.225, 0, -0.17, 0.45, a, 'A', 0)
  block(0.225, 0, -0.17, 0.45, b, 'B', 0)
  block(0.24, 0.45, -0.2, 0.27, c, 'C', 0.35)
  const w = wall(0, 0.055, 0)
  door(s, w, -0.225, b, {wide: 0.18, h: 0.38, frame: '#f7f0dc'})
  glass(s, q => plate(q, w, 0.225, 0.08, 0.34, 0.25, '#86aebd', 0.012, 1))
  for (const [i, t] of ['#eec24a', '#d8453a', '#7fb347', '#e98fa8'].entries())
    plate(s, w, 0.105 + i * 0.08, 0.085, 0.05, 0.07 + (i % 2) * 0.04, t, 0.017, 0.5)
  awning(s, w, 0.225, 0.39, 0.42, c, T.biel, 0.11, 6)
  sign(s, wall(0, 0.055, 0), 'ZABAWKI', 0, 0.475, 0.075, c, '#7a2f22', {neon: 0.7, deep: 0.03, pad: 0.018})
  // Miś, którego nikt nie kupił, bo nie mieści się w drzwiach
  s.as({season: 'odsniezany'}, q => {
    const [x, y, z, f, m] = [-0.2, 0.45, -0.2, '#b07a48', '#e2c194']
    q.ico(x, y + 0.17, z, 0.18, [f, shade(f, 1.06)], {detail: 1, squash: 1.05, flat: 0.92})
    q.ico(x, y + 0.17, z + 0.07, 0.13, m, {detail: 0})
    q.ico(x, y + 0.45, z + 0.01, 0.145, [f, shade(f, 1.06)], {detail: 1})
    q.ico(x, y + 0.41, z + 0.13, 0.062, m, {squash: 0.8}).box(x, y + 0.42, z + 0.18, 0.04, 0.028, 0.02, T.czern)
    for (const k of [-1, 1]) {
      q.ico(x + k * 0.115, y + 0.57, z, 0.05, f, {seed: 1})
      q.box(x + k * 0.055, y + 0.475, z + 0.128, 0.024, 0.03, 0.014, T.czern)
      q.ico(x + k * 0.17, y + 0.22, z + 0.07, 0.07, shade(f, 0.94), {squash: 1.3, seed: 2})
      q.ico(x + k * 0.1, y + 0.05, z + 0.17, 0.068, shade(f, 0.94), {seed: 3}).ico(x + k * 0.1, y + 0.055, z + 0.225, 0.036, m, {seed: 1})
    }
    q.box(x, y + 0.3, z + 0.1, 0.15, 0.05, 0.05, a).box(x, y + 0.305, z + 0.13, 0.04, 0.045, 0.03, shade(a, 0.8))
  })
  // Kolejka dla wnuka
  for (const [i, t] of [a, c, b].entries()) {
    s.box(-0.3 + i * 0.13, 0.03, 0.33, 0.11, 0.06, 0.07, t).box(-0.3 + i * 0.13, 0.012, 0.33, 0.08, 0.02, 0.085, T.czern)
    if (!i) s.box(-0.27, 0.09, 0.33, 0.05, 0.05, 0.06, t).cylinder(-0.335, 0.09, 0.33, 0.014, 0.05, T.czern, {sides: 6})
  }
  figure(s, 0.16, 0.4, 0.23, '#7fa8c0', {hair: '#c98a3f'})
  figure(s, 0.32, 0.38, 0.34, random() < 0.5 ? '#8a6a9a' : '#6a7f5a', {hair: '#cfd0cc'})
  return shine(s, 0, 0.35, 1.2, '#ffe0a8', 1)
})

export const muzyczny = variants(3, (v, random) => {
  const s = new Shape()
  const a = nth(['#b8382f', '#2f6a8f', '#3f7a5a'], v)
  paving(s, 0, 0, 0.99, 0.99, 0.25, '#c6c0b3')
  const [z, r, h, n] = [-0.07, 0.4, 0.62, 14]
  const side = r * Math.cos(Math.PI / n)
  s.cylinder(0, 0, z, r, h, a, {sides: n})
  for (const [y, k] of [
    [0, 0.09],
    [h - 0.07, 0.1]
  ] as const)
    s.as({gloss: 0.7}, q =>
      q.lathe(
        0,
        y,
        z,
        [
          [r, 0],
          [r + 0.035, 0.01],
          [r + 0.035, k],
          [r - 0.02, k + 0.012]
        ],
        [shade(ZLOTO, 0.8), ZLOTO, shade(ZLOTO, 1.15)],
        n
      )
    )
  s.as({season: 'odsniezany'}, q => {
    q.cylinder(0, h, z, r - 0.02, 0.035, '#f4ecd8', {sides: n})
    q.cylinder(0, h + 0.035, z, 0.13, 0.002, '#e2d6bc', {sides: n})
  })
  // Sznury naciągu w zygzak
  for (let i = 1; i < n; i++) {
    const w = round(z, side, (i / n) * Math.PI * 2)
    const half = r * Math.sin(Math.PI / n)
    if (i === 1 || i === n - 1) pane(s, w, 0, 0.17, 0.12, 0.26, random, {frame: '#f4ecd8', lit: 1})
    else {
      const [p, q] = i % 2 ? [0.1, h - 0.08] : [h - 0.08, 0.1]
      s.tube([on(w, -half, p, 0.014), on(w, half, q, 0.014)], 0.011, '#f4ecd8', {sides: 3, caps: false})
    }
  }
  const f = round(z, side, 0)
  door(s, f, 0, '#33343f', {wide: 0.17, h: 0.4, frame: '#f4ecd8'})
  // Klawiatura zamiast markizy, a na niej nuty
  slab(s, f, 0, 0.44, 0.62, 0.025, 0.2, '#33343f')
  for (let i = 0; i < 9; i++) slab(s, wall(0, z + side, 0, 0.465), -0.272 + i * 0.068, 0, 0.062, 0.022, 0.196, '#fbf7ec', {bottom: false})
  for (const i of [0, 1, 3, 4, 5, 7])
    slab(s, wall(0, z + side, 0, 0.487), -0.238 + i * 0.068, 0, 0.036, 0.018, 0.12, '#2a2b33', {bottom: false})
  sign(s, wall(0, z + side + 0.06, 0), 'NUTY', 0, 0.565, 0.085, '#33343f', '#ffd27a', {neon: 1, deep: 0.03, pad: 0.018})
  for (const m of [-1, 1]) {
    const stick = part()
    stick.barrel(0, 0, 0, 0.024, 0.66, T.drewnoJ, {sides: 6}).ico(0.35, 0, 0, 0.05, '#efe0b8', {squash: 0.85})
    s.add(turned(stick, 0, 0, m > 0 ? 0.1 : 0.06), 0, h + (m > 0 ? 0.11 : 0.075), z, m * 0.62)
  }
  // Nuta, która wypadła z taktu
  neon(
    s,
    q => {
      q.ico(0.27, h + 0.32, z - 0.2, 0.075, '#ffd27a', {squash: 0.8}).box(0.33, h + 0.32, z - 0.2, 0.034, 0.36, 0.034, '#ffd27a')
      q.box(0.385, h + 0.58, z - 0.2, 0.14, 0.1, 0.034, '#ffd27a', {bottom: true, taper: 0.8})
    },
    0.8
  )
  s.box(0.27, h, z - 0.2, 0.02, 0.28, 0.02, T.stal)
  figure(s, -0.3, 0.4, 0.34, '#5a4a6a', {hair: '#33343c'})
  // Gitara do próbowania: zawsze ten sam kawałek
  s.as({gloss: 0.6}, q => {
    for (const [y, k] of [
      [0.08, 0.075],
      [0.18, 0.055]
    ] as const)
      q.barrel(0.36, y, 0.4, k, 0.04, '#c98a3f', {along: 'z', sides: 9, cap: '#e2a85a'})
    q.box(0.36, 0.18, 0.4, 0.026, 0.24, 0.02, '#5a3a26').box(0.36, 0.42, 0.4, 0.045, 0.05, 0.02, '#33262a')
    q.barrel(0.36, 0.12, 0.421, 0.024, 0.004, T.czern, {along: 'z', sides: 7})
  })
  return shine(s, 0, 0.35, 1.2, '#ffd08a', 1)
})

export const zegarmistrz = variants(2, (v, random) => {
  const s = new Shape()
  const [wood, leaf] = v ? ['#6f4630', '#8a9a4a'] : ['#8a5a36', '#5f8a4f']
  const [z, w, d, h] = [-0.14, 0.62, 0.5, 0.98]
  paving(s, 0, 0, 0.99, 0.99, 0.25, '#c6c0b3')
  shell(s, 0, 0, z, w, h, d, wood, shade(wood, 0.9))
  for (const k of [0, 1, 2, 3] as const)
    for (const y of [0.44, 0.9]) slab(s, wallOf(0, z, w, d, k), 0, y, (k % 2 ? d : w) + 0.03, 0.03, 0.02, shade(wood, 0.7))
  gableRoof(s, 0, h, z, w, 0.36, d, '#7a3b2c', {along: 'z', eave: 0.12, verge: 0.09, wall: wood})
  const f = wallOf(0, z, w, d, 0)
  door(s, f, 0.12, '#4a2e20', {wide: 0.18, h: 0.4, lamp: true})
  pane(s, f, -0.14, 0.13, 0.2, 0.24, random, {frame: '#e8c98a', lit: 1})
  for (const k of [1, 3] as const) panes(s, wallOf(0, z, w, d, k), [0], [0.14, 0.58], 0.16, 0.2, random, {frame: '#e8c98a', bars: [1, 1]})
  clockFace(s, wall(0, z + d / 2 + 0.03, 0), 0, 0.7, 0.18, ZLOTO)
  slab(s, f, 0, 0.47, 0.5, 0.42, 0.028, shade(wood, 1.15))
  // Kukułka wychodzi co godzinę i co godzinę żałuje
  slab(s, f, 0, 1.02, 0.15, 0.16, 0.02, '#4a2e20')
  slab(s, f, 0, 1.0, 0.18, 0.018, 0.15, '#c98a4b')
  s.ico(0, 1.06, z + d / 2 + 0.11, 0.042, '#6f93b8', {squash: 0.9}).ico(0, 1.11, z + d / 2 + 0.135, 0.03, '#6f93b8', {seed: 1})
  s.box(0, 1.1, z + d / 2 + 0.17, 0.014, 0.012, 0.03, T.zolty)
  for (const m of [-1, 1])
    s.add(
      turned(
        cut(
          [
            [0, 0],
            [0.07, 0.06],
            [0.09, 0.17],
            [0.02, 0.28],
            [-0.05, 0.16],
            [-0.05, 0.06]
          ],
          0.03,
          leaf
        ),
        0,
        0,
        m * -0.75
      ),
      m * 0.09,
      1.22,
      z + d / 2 + 0.1
    )
  // Szyszki na łańcuchach zamiast rynny
  for (const [x, y] of [
    [-0.36, 0.5],
    [0.36, 0.32]
  ] as const) {
    s.box(x, y + 0.14, z + d / 2 + 0.02, 0.01, h - y - 0.2, 0.01, T.stal)
    s.lathe(
      x,
      y,
      z + d / 2 + 0.02,
      [
        [0.012, 0],
        [0.055, 0.05],
        [0.045, 0.12],
        [0, 0.17]
      ],
      ['#5a3a26', '#7a5232', '#6a4629'],
      7
    )
  }
  // Tryby, które zostały po naprawie
  for (const [i, [x, y, r, n, spins]] of (
    [
      [-0.34, 0.2, 0.13, 10, 60],
      [-0.17, 0.37, 0.09, 7, -86]
    ] as const
  ).entries()) {
    const cog = new Shape()
    cog.as({gloss: 0.8}, q => {
      hoop(q, 0, 0, 0, r * 0.84, r * 0.26, 0.035, i ? '#b87a4a' : ZLOTO, n)
      for (let k = 0; k < n; k++) {
        const t = ((k + 0.5) / n) * Math.PI * 2
        q.add(turned(new Shape().box(0, r * 0.76, 0, r * 0.24, r * 0.26, 0.035, i ? '#b87a4a' : ZLOTO, {taper: 0.7, taperZ: 1}), 0, 0, t))
      }
      for (const t of [0, Math.PI / 2])
        q.add(turned(new Shape().box(0, -r * 0.62, 0, r * 0.16, r * 1.24, 0.022, shade(ZLOTO, 0.8)), 0, 0, t))
    })
    spin(s, {shape: cog, x, y, z: 0.27 + i * 0.045, axis: 'z', spins})
  }
  s.box(-0.34, 0, 0.27, 0.03, 0.2, 0.02, T.drewnoC)
  sign(s, wall(0, z + d / 2 + 0.03, 0), 'ZEGARY', 0, 0.455, 0.06, '#4a2e20', '#ffd27a', {neon: 1, deep: 0.03, pad: 0.014})
  figure(s, 0.28, 0.36, 0.34, '#6a7f5a', {hair: '#cfd0cc'})
  thuja(s, 0.42, -0.4, 0.3, v)
  return shine(s, 0, 0.3, 1.1, '#ffca80', 0.9)
})

export const jubiler = variants(2, v => {
  const s = new Shape()
  const [stone, gem] = v ? ['#2f3a44', '#8fe0c8'] : ['#2b2a38', '#a8dcf4']
  paving(s, 0, 0, 0.99, 0.99, 0.33, '#d8d2ce')
  const [z, w, d, h] = [-0.14, 0.8, 0.56, 0.66]
  s.as({gloss: 0.6}, q => {
    q.box(0, 0, z, w + 0.1, 0.045, d + 0.1, '#4a4a58')
    shell(q, 0, 0.045, z, w, h, d, stone, shade(stone, 1.1))
  })
  const f = wallOf(0, z, w, d, 0, 0.045)
  s.as({gloss: 0.9}, q => {
    for (const k of [0, 1, 2, 3] as const) {
      const [wide, face] = [k % 2 ? d : w, wallOf(0, z, w, d, k, 0.045)]
      for (const t of k % 2 ? [-0.46, 0, 0.46] : [-0.47, -0.2, 0.2, 0.47]) slab(q, face, t * wide, 0, 0.034, h - 0.04, 0.026, ZLOTO)
      slab(q, face, 0, h - 0.05, wide + 0.06, 0.05, 0.04, ZLOTO)
    }
  })
  for (const t of [-0.27, 0.27]) {
    glass(s, q => plate(q, f, t, 0.12, 0.15, 0.24, '#b8d8dc', 0.01, 1))
    for (const [i, c] of [gem, '#ffc72e', '#e0506a'].entries())
      neon(s, q => plate(q, f, t - 0.045 + i * 0.045, 0.16 + (i % 2) * 0.05, 0.026, 0.04, c, 0.016), 0.6)
    slab(s, f, t, 0.1, 0.18, 0.02, 0.03, ZLOTO)
  }
  door(s, f, 0, '#1d1c26', {wide: 0.2, h: 0.42, frame: ZLOTO, step: false})
  sign(s, wall(0, z + d / 2 + 0.026, 0, 0.045), 'KARAT', 0, 0.53, 0.1, stone, '#ffd96a', {neon: 1, deep: 0.02, pad: 0.02})
  const y = h + 0.045
  flatRoof(s, 0, y, z, w, d, stone, {h: 0.04, floor: '#4a4a58'})
  s.as({gloss: 0.9}, q => {
    q.cylinder(0, y + 0.012, z, 0.2, 0.06, ZLOTO, {sides: 8, r2: 0.15}).cylinder(0, y + 0.07, z, 0.045, 0.06, ZLOTO, {sides: 6})
  })
  // Kamień węgielny
  const stoneBig = new Shape()
  stoneBig.as({gloss: 1, neon: 0.28, season: 'czysty'}, q => {
    for (let i = 0; i < 8; i++) {
      const at = (k: number, r: number, py: number): Vec => [Math.cos((k / 8) * Math.PI * 2) * r, py, -Math.sin((k / 8) * Math.PI * 2) * r]
      const c = nth([gem, shade(gem, 0.78), shade(gem, 1.12), shade(gem, 0.9)], i * 3)
      q.tri(at(i, 0.29, 0.3), [0, 0, 0], at(i + 1, 0.29, 0.3), c)
      q.quad(at(i, 0.29, 0.3), at(i + 1, 0.29, 0.3), at(i + 1, 0.18, 0.41), at(i, 0.18, 0.41), shade(c, 1.12))
      q.tri(at(i, 0.18, 0.41), at(i + 1, 0.18, 0.41), [0, 0.415, 0], shade(gem, 1.18))
    }
  })
  spin(s, {shape: stoneBig, x: 0, y: y + 0.12, z, axis: 'y', spins: 50})
  // Dywan, sznur i ktoś, kto patrzy na buty
  s.box(0, 0, 0.33, 0.24, 0.018, 0.34, '#a82a38')
  s.as({gloss: 0.9}, q => {
    for (const x of [-0.17, 0.17]) {
      for (const k of [0.24, 0.45]) q.cylinder(x, 0, k, 0.02, 0.17, ZLOTO, {sides: 6}).ico(x, 0.185, k, 0.022, ZLOTO)
      q.tube(
        [
          [x, 0.165, 0.24],
          [x, 0.11, 0.345],
          [x, 0.165, 0.45]
        ],
        0.011,
        '#a82a38',
        {sides: 4, caps: false}
      )
    }
  })
  figure(s, 0.29, 0.3, 0.36, '#23242c', {hair: '#33343c'})
  for (const x of [-0.41, 0.42]) {
    s.box(x, 0, 0.4, 0.12, 0.1, 0.12, stone)
    s.ico(x, 0.17, 0.4, 0.08, ['#4f8a4f', '#5f9a58'], {seed: v})
  }
  return shine(s, 0, 0.35, 1.3, '#ffe0a0', 1.2)
})

// --- Dwa na dwa ---

/** Stragan na targu: pasiasty dach z płótna i skrzynki z tym, co urosło */
function stall(a: string, b: string, goods: readonly string[], seller: string): Shape {
  const s = new Shape()
  for (const x of [-0.25, 0.25])
    for (const [z, h] of [
      [-0.13, 0.52],
      [0.15, 0.44]
    ] as const)
      s.box(x, 0, z, 0.022, h, 0.022, T.drewnoC)
  const n = 6
  for (let i = 0; i < n; i++) {
    const [l, r, c] = [-0.29 + (i * 0.58) / n, -0.29 + ((i + 1) * 0.58) / n, i % 2 ? b : a]
    s.quad([l, 0.41, 0.24], [r, 0.41, 0.24], [r, 0.6, -0.02], [l, 0.6, -0.02], c)
    s.quad([r, 0.5, -0.2], [l, 0.5, -0.2], [l, 0.6, -0.02], [r, 0.6, -0.02], c)
    s.quad([l, 0.36, 0.242], [r, 0.36, 0.242], [r, 0.41, 0.24], [l, 0.41, 0.24], shade(c, 0.92))
  }
  s.quad([0.29, 0.405, 0.24], [-0.29, 0.405, 0.24], [-0.29, 0.595, -0.02], [0.29, 0.595, -0.02], shade(a, 0.6))
  s.quad([-0.29, 0.495, -0.2], [0.29, 0.495, -0.2], [0.29, 0.595, -0.02], [-0.29, 0.595, -0.02], shade(a, 0.6))
  s.box(0, 0, 0.08, 0.5, 0.17, 0.16, T.drewnoJ, {top: T.drewno})
  for (const [i, c] of goods.entries()) {
    const x = -0.165 + i * 0.165
    s.box(x, 0.17, 0.09, 0.14, 0.035, 0.14, T.drewnoC, {taper: 1.1, top: shade(c, 0.8)})
    for (const [k, dx] of [-0.032, 0.034].entries()) s.ico(x + dx, 0.22, 0.09 + (k ? 0.025 : -0.02), 0.038, c, {seed: k + i})
  }
  figure(s, 0.04, -0.09, 0.34, seller)
  neon(s, q => q.box(-0.15, 0.43, 0.02, 0.03, 0.035, 0.03, '#ffd27a', {bottom: true}))
  return s
}

export const targ = variants(3, (v, random) => {
  const s = new Shape()
  paving(s, 0, 0, 1.96, 1.96, 0.33, '#c4b79c')
  const cloth: readonly (readonly [string, string])[] = [
    ['#c9574b', '#f4ecd8'],
    ['#4f7f6a', '#f4ecd8'],
    ['#d39a3a', '#f4ecd8'],
    ['#4f7298', '#f4ecd8']
  ]
  const goods: readonly (readonly string[])[] = [
    ['#e8791e', '#7fb347', '#d8453a'],
    ['#f0a81c', '#8a5a33', '#4a4f9c'],
    ['#f2c21a', '#a8629c', '#c4283a'],
    ['#8d78cf', '#efe0b4', '#8f5a32']
  ]
  for (const [i, [x, z, turn]] of (
    [
      [-0.62, -0.66, 0],
      [0.02, -0.7, 0],
      [0.66, -0.66, 0],
      [-0.7, 0.05, Math.PI / 2],
      [0.72, 0.08, -Math.PI / 2],
      [-0.66, 0.7, Math.PI / 2]
    ] as const
  ).entries()) {
    const [a, b] = nth(cloth, i + v)
    s.add(stall(a, b, nth(goods, i * 3 + v), nth(['#6f93b8', '#c98a4b', '#7a9a5a', '#a8627c'], i)), x, 0.01, z, turn)
  }
  // Kosz z tym, z czego kraina słynie najbardziej
  const [bx, bz] = [0.02, 0.06]
  s.lathe(
    bx,
    0,
    bz,
    [
      [0.24, 0],
      [0.31, 0.12],
      [0.33, 0.22],
      [0.36, 0.24],
      [0.33, 0.27],
      [0, 0.25]
    ],
    ['#b5803f', '#c99450', '#a87338', '#d8a860', '#7a5230'],
    12
  )
  s.as({season: 'odsniezany'}, q => {
    q.lathe(
      bx - 0.13,
      0.24,
      bz + 0.09,
      [
        [0.09, 0],
        [0.17, 0.08],
        [0.16, 0.17],
        [0.06, 0.23],
        [0, 0.21]
      ],
      ['#d86a18', '#ec8226', '#e8791e', '#c96014'],
      9
    ).box(bx - 0.13, 0.44, bz + 0.09, 0.035, 0.07, 0.035, '#5f7f3a')
    q.cylinder(bx + 0.15, 0.24, bz + 0.05, 0.075, 0.2, '#f0e4c8', {sides: 8, r2: 0.055})
    q.lathe(
      bx + 0.15,
      0.42,
      bz + 0.05,
      [
        [0.05, 0],
        [0.17, 0.02],
        [0.15, 0.09],
        [0, 0.15]
      ],
      ['#d8c49a', '#7a4a28', '#8f5a32'],
      9
    )
    q.cylinder(bx, 0.24, bz - 0.14, 0.12, 0.26, '#f0a81c', {sides: 9}).cylinder(bx, 0.5, bz - 0.14, 0.13, 0.05, '#c9574b', {sides: 9})
    plate(q, wall(bx, bz - 0.018, 0), 0, 0.31, 0.12, 0.12, '#f7f0dc', 0.004)
  })
  // Brama z girlandą
  for (const x of [0.06, 0.9]) s.box(x, 0, 0.88, 0.045, 0.74, 0.045, T.drewnoC).box(x, 0.74, 0.88, 0.07, 0.03, 0.07, T.drewno)
  sign(s, wall(0.48, 0.88, 0), 'TARG', 0, 0.63, 0.13, T.drewnoJ, '#8a2f22', {neon: 0.6, wide: 0.8, deep: 0.03})
  neon(s, q => {
    for (let i = 0; i <= 14; i++) {
      const t = i / 14
      q.box(
        -0.72 + t * 1.44,
        0.72 - Math.sin(t * Math.PI) * 0.12,
        -0.33,
        0.026,
        0.032,
        0.026,
        nth(['#ffd27a', '#ff8a6a', '#8ad0ff', '#b8f08a'], i),
        {bottom: true}
      )
    }
  })
  for (const x of [-0.74, 0.74]) s.box(x, 0, -0.33, 0.02, 0.74, 0.02, T.stal)
  figure(s, 0.36, 0.52, 0.34, '#d39a3a')
  figure(s, -0.24, 0.5, 0.34, '#6f7f9a', {hair: '#c98a3f'})
  figure(s, 0.12, 0.6, 0.24, '#c9574b')
  if (random() < 0.6) s.box(0.62, 0, 0.62, 0.2, 0.12, 0.14, T.drewnoJ).box(0.62, 0.12, 0.62, 0.17, 0.05, 0.11, '#7fb347', {taper: 0.7})
  return shine(shine(s, 0, -0.3, 1.8, '#ffc77a', 0.9), 0.4, 0.6, 1.2, '#ffc77a', 0.6)
})

export const komis = variants(3, (v, random) => {
  const s = new Shape()
  lawn(s, 0, 0, 1.98, 1.98, '#86a84c')
  patch(s, 0.1, 0.42, 0.44, 1.1, '#94805a', 1)
  patch(s, -0.2, 0.1, 1.2, 0.3, '#94805a', 1)
  fenced(s, 0, 0, 1.92, 1.92, 'siatka', '#9aa3a8', [0.1, 0.5], 0.2)
  // Każde jeździło dziadkowi, tylko w niedziele i tylko z górki
  const cars = [0, 9, 2, 13, 10, 8, 3, 1]
  for (const [i, [x, z]] of (
    [
      [-0.68, 0.52],
      [-0.28, 0.56],
      [0.64, 0.5],
      [-0.68, -0.28]
    ] as const
  ).entries()) {
    parked(s, x, z, -Math.PI / 2 + (i % 2 ? 0.12 : -0.08), nth(cars, i * 2 + v), AUTO)
    price(s, x + 0.02, z + 0.36 > 0.9 ? 0.88 : z + 0.36, nth(['999', '1500', 'PILNE', '2+1'], i + v), '#c8302a')
  }
  // Gwiazda komisu: na cegłach, bez kół, „do lekkich poprawek”
  for (const x of [0.35, 0.69]) for (const z of [-0.18, -0.02]) s.box(x, 0, z, 0.08, 0.09, 0.06, T.cegla)
  s.add(cut(DROP, 0.26, '#b5683c', '#a85a34'), 0.52, 0.05, -0.1).box(0.5, 0.2, -0.1, 0.34, 0.09, 0.22, '#5a7080', {
    taper: 0.6,
    top: '#b5683c'
  })
  s.box(0.72, 0.17, -0.1, 0.12, 0.012, 0.2, '#6f8f9a')
  for (let i = 0; i < 4; i++) s.cylinder(0.84, 0.01 + i * 0.05, -0.08, 0.075, 0.045, i % 2 ? '#33343c' : '#2a2b33', {sides: 9})
  // Biuro w przyczepie
  const [bx, bz, a] = [-0.12, -0.7, nth(['#d8a43a', '#5f8fa8', '#b5684a'], v)]
  s.box(bx, 0.08, bz, 0.92, 0.46, 0.36, '#ece4d2', {top: '#c9c2b2'})
  s.box(bx, 0.54, bz, 0.98, 0.035, 0.42, shade(a, 0.9))
  const f = wallOf(bx, bz, 0.92, 0.36, 0)
  slab(s, f, 0, 0.08, 0.93, 0.12, 0.008, a)
  door(s, f, 0.28, shade(a, 0.7), {wide: 0.18, h: 0.4, y: 0.09})
  panes(s, f, [-0.28, -0.02], [0.24], 0.19, 0.19, random, {frame: T.biel, lit: 1})
  sign(s, wall(bx, bz, 0, 0.575), 'KOMIS', 0, 0.17, 0.2, '#b8302a', '#ffe08a', {neon: 1, deep: 0.04, pad: 0.05})
  // Chorągiewki, bez których żadne auto się nie sprzeda
  for (const x of [-0.92, 0.92]) s.box(x, 0, 0.9, 0.024, 0.8, 0.024, T.stal)
  for (const [x0, z0, x1, z1] of [
    [-0.92, 0.9, 0.92, 0.9],
    [-0.92, 0.9, -0.5, -0.62],
    [0.92, 0.9, 0.3, -0.62]
  ] as const)
    for (let i = 0; i < 9; i++) {
      const p = (t: number, low: number): Vec => [x0 + (x1 - x0) * t, 0.78 - Math.sin(t * Math.PI) * 0.1 - low, z0 + (z1 - z0) * t]
      const [l, r, m, c] = [
        p(i / 9 + 0.012, 0),
        p((i + 1) / 9 - 0.012, 0),
        p((i + 0.5) / 9, 0.1),
        nth(['#d8453a', '#f0bf2a', '#4a86b8', '#f2eee4'], i + v)
      ]
      s.as({sway: 0.4, season: 'czysty'}, q => q.tri(l, m, r, c).tri(r, m, l, shade(c, 0.85)))
    }
  figure(s, 0.24, 0.62, 0.34, '#8a7a5a', {hair: '#cfd0cc'})
  figure(s, 0.02, 0.24, 0.34, '#4f7298')
  for (const [x, z] of [
    [0.86, -0.6],
    [-0.86, -0.86]
  ] as const)
    bush(s, x, z, 0.09, v + 2)
  tree(s, 0.72, -0.76, 0.62, v)
  return shine(shine(s, -0.1, -0.4, 1.5, '#ffd08a', 1), 0, 0.7, 1.4, '#ffe0b0', 0.6)
})

export const sportowy = variants(2, (v, random) => {
  const s = new Shape()
  const [a, b] = v ? ['#2f6f9a', '#e8c23a'] : ['#c8492f', '#f0e6d0']
  paving(s, 0, 0, 1.98, 1.98, 0.4, '#bcb8ae')
  const [z, w, d, h] = [-0.42, 1.74, 1, 0.7]
  shell(s, 0, 0, z, w, h, d, '#ece8de', '#ddd8cc')
  const f = wallOf(0, z, w, d, 0)
  shopfront(s, f, -0.02, 0, 1.6, 0.44, '#3f4a5a', {door: 0.5, goods: [a, '#7fb347', b, '#5f8fb8', a, '#f0a03a', '#33343f']})
  slab(s, f, 0, 0.48, w, 0.24, 0.05, a)
  sign(s, wall(0, z + d / 2 + 0.05, 0), 'SPORT', -0.2, 0.6, 0.15, null, '#fff6dc', {neon: 1})
  for (let i = 0; i < 3; i++) {
    // Trzy skośne pasy, żadnej znanej firmy
    const [x, y] = [0.42 + i * 0.12, 0.5]
    const w3 = wall(0, z + d / 2 + 0.05, 0)
    s.quad(on(w3, x, y, 0.004), on(w3, x + 0.06, y, 0.004), on(w3, x + 0.14, y + 0.2, 0.004), on(w3, x + 0.08, y + 0.2, 0.004), b)
  }
  for (const k of [1, 3] as const) panes(s, wallOf(0, z, w, d, k), spread(3, d * 0.9), [0.2], 0.2, 0.24, random, {frame: '#3f4a5a'})
  flatRoof(s, 0, h, z, w, d, '#3f4a5a', {h: 0.06})
  // Piłka wpadła w dach za Euro i tak już została
  s.as({season: 'odsniezany', gloss: 0.3}, q =>
    q.ico(-0.36, h + 0.27, z, 0.42, ['#f7f5ee', '#f1eee4', '#f7f5ee', '#33343f'], {detail: 1, seed: 11})
  )
  for (let i = 0; i < 6; i++) {
    const t = i * 1.05 + 0.3
    s.add(
      turned(new Shape().box(0, 0, 0, 0.1, 0.07, 0.02, '#8f8e95'), 0.5, t),
      -0.36 + Math.sin(t) * 0.42,
      h + 0.01,
      z + Math.cos(t) * 0.42
    )
  }
  ac(s, 0.6, h + 0.012, z - 0.25, 0.24)
  // Rakieta większa niż forehand
  const racket = part()
  hoop(racket, 0, 0.78, 0, 0.26, 0.04, 0.045, b === '#f0e6d0' ? '#e8c23a' : '#d8453a', 14, 1.2)
  for (const k of [-0.14, -0.07, 0, 0.07, 0.14]) {
    const long = Math.sqrt(0.225 ** 2 - k ** 2)
    racket
      .box(k, 0.78 - long * 1.2, 0, 0.01, long * 2.4, 0.01, '#fbf7ec')
      .box(0, 0.78 + k * 1.2, 0, long * 2, 0.01, 0.01, '#fbf7ec', {bottom: true})
  }
  racket.box(0, 0, 0, 0.06, 0.32, 0.05, '#33343f').box(0, 0.32, 0, 0.045, 0.16, 0.04, '#e8c23a')
  s.add(turned(racket, -0.22, 0, 0.2), 0.62, h, z + 0.36)
  // Boisko próbne
  patch(s, -0.36, 0.52, 1.12, 0.76, '#c06a45', 2)
  for (const [x, dz, pw, pd] of [
    [-0.36, 0.15, 1.04, 0.02],
    [-0.36, 0.89, 1.04, 0.02],
    [-0.87, 0.52, 0.02, 0.76],
    [0.15, 0.52, 0.02, 0.76],
    [-0.36, 0.52, 0.02, 0.74]
  ] as const)
    patch(s, x, dz, pw, pd, '#f7f0dc', 3)
  s.box(-0.9, 0, 0.52, 0.035, 0.72, 0.035, T.stal).box(-0.86, 0.62, 0.52, 0.02, 0.24, 0.36, T.biel, {bottom: true})
  s.lathe(
    -0.76,
    0.64,
    0.52,
    [
      [0.05, -0.1],
      [0.075, 0],
      [0.09, 0.012],
      [0.07, 0.012]
    ],
    ['#f2eee4', '#e2622c', '#e2622c'],
    9
  )
  s.ico(-0.7, 0.86, 0.52, 0.055, '#e2822c', {seed: 2})
  figure(s, -0.5, 0.56, 0.34, a, {hair: '#c98a3f'})
  figure(s, -0.08, 0.38, 0.34, '#6fa53c')
  figure(s, 0.52, 0.42, 0.34, '#5f7f9a', {hair: '#33343c'})
  for (const [i, c] of ['#5f8fb8', '#e2a24a', '#c9574b'].entries()) {
    // Rowery z promocji, każdy po jednym kole
    const x = 0.4 + i * 0.2
    for (const k of [0.68, 0.9]) s.add(cog(0.075), x, 0.08, k, Math.PI / 2)
    s.tube(
      [
        [x, 0.08, 0.9],
        [x, 0.18, 0.84],
        [x, 0.17, 0.74],
        [x, 0.08, 0.68]
      ],
      0.01,
      c,
      {sides: 4}
    )
    s.box(x, 0.19, 0.84, 0.05, 0.016, 0.07, T.czern).box(x, 0.2, 0.71, 0.13, 0.014, 0.016, T.stal)
  }
  return shine(shine(s, -0.3, 0.4, 1.6, '#ffe0b0', 1), 0.6, 0.4, 1.1, '#ffe0b0', 0.8)
})

/** Koło roweru */
function cog(r: number): Shape {
  const s = new Shape()
  hoop(s, 0, 0, 0, r, 0.016, 0.02, T.czern, 9)
  return s
}

export const elektronika = variants(2, (v, random) => {
  const s = new Shape()
  const a = v ? '#e2743c' : '#58c4b4'
  paving(s, 0, 0, 1.98, 1.98, 0.4, '#b4b3b2')
  const [z, w, d, h] = [-0.36, 1.76, 1.08, 0.8]
  shell(s, 0, 0, z, w, h, d, '#3d4452', '#363c49')
  const f = wallOf(0, z, w, d, 0)
  // Ściana telewizorów: na każdym leci co innego, na jednym powtórki
  slab(s, f, -0.38, 0.06, 0.9, 0.48, 0.03, '#23262f')
  const tv = wall(-0.38, z + d / 2 + 0.03, 0)
  for (let i = 0; i < 4; i++)
    for (let k = 0; k < 2; k++) {
      const c = nth(['#5fa8e0', '#e86a5a', '#7fd07a', '#f0c04a', '#a87fe0', '#5fd0c8', '#f090b0', '#dfe8f0'], i * 3 + k * 5 + v)
      const [x, y] = [-0.33 + i * 0.22, 0.09 + k * 0.22]
      neon(
        s,
        q => {
          plate(q, tv, x, y, 0.2, 0.19, c, 0.006)
          plate(q, tv, x - 0.03 + (i % 3) * 0.02, y, 0.07, 0.1 + (k + i) * 0.012, shade(c, 0.55), 0.009)
          plate(q, tv, x, y, 0.2, 0.03, shade(c, 0.75), 0.011)
        },
        0.7
      )
    }
  shopfront(s, f, 0.47, 0, 0.66, 0.5, a, {door: 0.47, goods: ['#dfe8f0', a, '#dfe8f0', '#7fa8d0']})
  slab(s, f, 0, 0.58, w, 0.24, 0.05, '#2a2e39')
  sign(s, wall(0, z + d / 2 + 0.05, 0), 'WTYCZKA', 0, 0.7, 0.15, null, v ? '#ffb070' : '#8ff0e0', {neon: 1})
  flatRoof(s, 0, h, z, w, d, '#2a2e39', {h: 0.07})
  for (const k of [1, 3] as const) panes(s, wallOf(0, z, w, d, k), spread(2, d * 0.8), [0.24], 0.3, 0.26, random, {frame: a})
  clutter(s, -0.05, h + 0.012, z - 0.3, 0.7, 0.36, random, 0.8)
  // Telefon: pęknięty w rogu od pierwszego dnia
  const phone = part()
  phone.as({gloss: 0.8, season: 'odsniezany'}, q => q.bevel(0, 0, 0, 0.52, 1.02, 0.09, '#23262f', {r: 0.04, edge: '#8b94a1', bottom: true}))
  const screen = wall(0, 0.045, 0)
  neon(
    phone,
    q => {
      plate(q, screen, 0, 0.08, 0.44, 0.86, '#2f5f8f', 0.004)
      for (let i = 0; i < 12; i++)
        plate(
          q,
          screen,
          -0.14 + (i % 3) * 0.14,
          0.22 + Math.floor(i / 3) * 0.14,
          0.095,
          0.095,
          nth(['#f0c04a', '#e86a5a', '#7fd07a', '#f7f3ea', '#a87fe0'], i * 2 + v),
          0.008
        )
      plate(q, screen, 0, 0.12, 0.3, 0.05, '#8fd0f0', 0.008)
    },
    0.75
  )
  letters(phone, screen, '12:00', 0, 0.86, 0.075, '#ffffff', {out: 0.009})
  for (const [x0, y0, x1, y1] of [
    [0.22, 0.94, 0.1, 0.8],
    [0.1, 0.8, 0.13, 0.7],
    [0.1, 0.8, 0.02, 0.77]
  ] as const)
    phone.tube(
      [
        [x0, y0, 0.054],
        [x1, y1, 0.054]
      ],
      0.004,
      '#dfe8f0',
      {sides: 3, caps: false}
    )
  s.add(turned(phone, -0.24), 0.46, h + 0.02, z + 0.24)
  s.box(0.46, h, z - 0.06, 0.06, 0.5, 0.06, T.stal)
  // Wtyczka od całego sklepu wisi na zewnątrz
  s.tube(
    [
      [-0.62, h + 0.1, z],
      [-0.62, h + 0.16, z + 0.36],
      [-0.7, h + 0.1, z + 0.6],
      [-0.72, 0.4, z + 0.7],
      [-0.72, 0.05, z + 0.82],
      [-0.5, 0.03, z + 1.0],
      [-0.2, 0.03, z + 0.96]
    ],
    0.03,
    '#f2eee4',
    {sides: 5}
  )
  s.barrel(-0.06, 0.11, z + 0.95, 0.1, 0.26, a, {sides: 9, cap: shade(a, 0.8)})
  for (const m of [-1, 1]) s.barrel(0.14, 0.11, z + 0.95 + m * 0.045, 0.018, 0.17, '#c9ced2', {sides: 6})
  s.cylinder(-0.62, h + 0.012, z, 0.11, 0.1, a, {sides: 9})
  // Pralki z zewnątrz też są na raty
  for (const [i, x] of [0.6, 0.79].entries()) {
    s.bevel(x, 0.01, 0.42, 0.17, 0.22, 0.17, '#f2f2ee', {r: 0.015})
    disk(s, wall(x, 0.505, 0), 0, 0.1, 0.058, T.stal, 0.004)
    glass(s, q => disk(q, wall(x, 0.505, 0), 0, 0.1, 0.042, i ? '#7fb8d0' : '#4a6a80', 0.008))
  }
  s.box(0.6, 0.23, 0.42, 0.13, 0.05, 0.13, TEKTURA)
  figure(s, 0.42, 0.62, 0.34, '#e8c15a')
  figure(s, -0.62, 0.62, 0.34, '#7a6a9a', {hair: '#33343c'})
  figure(s, -0.36, 0.56, 0.24, '#c9574b')
  parked(s, 0.62, 0.8, 0, v ? 12 : 4, AUTO)
  return shine(shine(s, -0.35, 0.4, 1.5, v ? '#ffc09a' : '#a8e0f0', 1.2), 0.5, 0.4, 1.1, '#ffe8c8', 0.9)
})

export const delikatesy = variants(2, (v, random) => {
  const s = new Shape()
  const a = v ? '#5a2f3a' : '#2f5a48'
  paving(s, 0, 0, 1.98, 1.98, 0.33, '#d2c8b4')
  const [z, w, d, h] = [-0.34, 1.7, 1.06, 0.72]
  shell(s, 0, 0, z, w, h, d, '#eee2c8', '#e4d6ba')
  const f = wallOf(0, z, w, d, 0)
  shopfront(s, f, 0, 0, 1.58, 0.46, a, {door: 0, goods: ['#d88a7a', '#f0c84a', '#7a3f5a', '#e6cfa0', '#8a5a33', '#c9574b', '#9ab05a']})
  for (const x of [-0.82, -0.28, 0.28, 0.82]) slab(s, f, x, 0, 0.06, 0.56, 0.04, shade(a, 1.15), {bottom: false})
  awning(s, f, -0.55, 0.52, 0.5, a, '#efe2c2', 0.17, 6)
  awning(s, f, 0.55, 0.52, 0.5, a, '#efe2c2', 0.17, 6)
  slab(s, f, 0, 0.55, w + 0.02, 0.18, 0.05, a)
  sign(s, wall(0, z + d / 2 + 0.05, 0), 'DELIKATESY', 0, 0.64, 0.115, null, '#ffdc8a', {neon: 1})
  slab(s, f, 0, 0.73, w + 0.06, 0.03, 0.07, ZLOTO)
  for (const k of [1, 3] as const) panes(s, wallOf(0, z, w, d, k), spread(3, d * 0.9), [0.18], 0.2, 0.28, random, {frame: a, brow: a})
  flatRoof(s, 0, h, z, w, d, a, {h: 0.06})
  // Kosz na święta dla kogoś, kto może wszystko załatwić
  const y = h + 0.012
  s.lathe(
    0,
    y,
    z,
    [
      [0.38, 0],
      [0.46, 0.14],
      [0.49, 0.25],
      [0.53, 0.28],
      [0.48, 0.31],
      [0, 0.29]
    ],
    ['#a87338', '#c08a48', '#a87338', '#d8a860', '#7a5230'],
    14
  )
  s.as({season: 'odsniezany'}, q => {
    const t = y + 0.27
    // Szynka z kością
    const ham = part()
    loft(
      ham,
      [
        [0, 0, 0, 0.09, 0.07],
        [0.09, 0, 0, 0.21, 0.16],
        [0.24, 0, 0, 0.22, 0.17],
        [0.4, 0, 0, 0.12, 0.1],
        [0.47, 0, 0, 0.05, 0.05]
      ],
      ['#c06a58', '#d07a66', '#dc8c74', '#e6a58a', '#e6a58a'],
      11
    )
    ham.box(0, 0.45, 0, 0.05, 0.16, 0.05, '#f4ecd8').ico(-0.03, 0.62, 0, 0.042, '#f4ecd8').ico(0.03, 0.62, 0, 0.042, '#f4ecd8', {seed: 1})
    q.add(turned(ham, 0.5, 0, 0.35), -0.16, t - 0.02, z + 0.08)
    // Ser z dziurami w cenie
    q.add(turned(part().cylinder(0, 0, 0, 0.2, 0.13, '#f0c84a', {sides: 12, top: '#f6d868'}), 0.75), 0.2, t + 0.05, z + 0.2)
    // Butelka stoi, więc jeszcze nieotwarta
    q.as({gloss: 0.8}, p =>
      p.lathe(
        0.2,
        t,
        z - 0.18,
        [
          [0.1, 0],
          [0.105, 0.36],
          [0.04, 0.5],
          [0.04, 0.68],
          [0, 0.68]
        ],
        ['#3a5a3a', '#44664a', '#b8402f', '#b8402f'],
        9
      )
    )
    q.cylinder(0.2, t + 0.12, z - 0.18, 0.108, 0.16, '#f4e6c4', {sides: 9})
    for (const [i, x] of [-0.3, -0.21, -0.12].entries())
      q.tube(
        [
          [x, t - 0.05, z - 0.18],
          [x - 0.05 + i * 0.03, t + 0.3, z - 0.22],
          [x - 0.12 + i * 0.06, t + 0.58 - i * 0.05, z - 0.25]
        ],
        0.042,
        nth(['#d89a52', '#c98a45', '#dfa55c'], i),
        {sides: 6}
      )
    for (let i = 0; i < 9; i++)
      q.ico(
        0.36 + ((i * 5) % 3) * 0.045,
        t + 0.07 - Math.floor(i / 3) * 0.055,
        z + ((i % 3) - 1) * 0.07,
        0.045,
        nth(['#6a4a8a', '#7a5a9a'], i),
        {seed: i}
      )
  })
  // Przed drzwiami stoliki i beczka ogórków, bez której nie ma luksusu
  for (const x of [-0.66, 0.66]) {
    table(s, x, 0.62, '#f4ecd8', 0.012)
    table(s, x * 0.62, 0.8, '#f4ecd8', 0.012)
  }
  s.cylinder(-0.84, 0, 0.3, 0.09, 0.2, T.drewno, {sides: 9, top: '#7a9a4a'}).cylinder(-0.84, 0.07, 0.3, 0.094, 0.02, T.stal, {sides: 9})
  for (const x of [-0.18, 0.18]) thuja(s, x, 0.34, 0.34, v)
  figure(s, 0.04, 0.56, 0.34, a, {hair: '#cfd0cc'})
  figure(s, 0.84, 0.36, 0.34, '#c98a4b')
  figure(s, -0.78, 0.72, 0.3, '#6f93b8', {y: 0.03})
  globe(s, -0.93, 0.92, 0.5)
  globe(s, 0.93, 0.92, 0.5)
  return shine(shine(s, -0.5, 0.45, 1.4, '#ffd9a0', 1), 0.5, 0.45, 1.4, '#ffd9a0', 1)
})

// --- Trzy na trzy ---

/** Szklany pawilon: szyb się nie rysuje, tylko słupki, dzięki czemu auta w środku naprawdę widać */
function pavilion(s: Shape, x: number, z: number, w: number, d: number, h: number, frame: string, floor: string, back: string): void {
  s.box(x, 0, z, w, 0.03, d, floor)
  s.quad([x - w / 2, 0, z - d / 2], [x + w / 2, 0, z - d / 2], [x + w / 2, h, z - d / 2], [x - w / 2, h, z - d / 2], back, 0.7)
  s.quad(
    [x + w / 2, 0, z - d / 2 - 0.02],
    [x - w / 2, 0, z - d / 2 - 0.02],
    [x - w / 2, h, z - d / 2 - 0.02],
    [x + w / 2, h, z - d / 2 - 0.02],
    shade(back, 0.8)
  )
  const n = Math.round(w / 0.42)
  s.as({gloss: 0.8}, q => {
    for (let i = 0; i <= n; i++) q.box(x - w / 2 + (i * w) / n, 0.03, z + d / 2, 0.024, h, 0.024, frame)
    for (const m of [-1, 1]) for (const t of [-0.5, -0.17, 0.17]) q.box(x + (m * w) / 2, 0.03, z + t * d, 0.024, h, 0.024, frame)
    for (const y of [h * 0.56]) q.box(x, y, z + d / 2, w, 0.018, 0.018, frame, {bottom: true})
  })
}

export const salon = variants(2, (v, random) => {
  const s = new Shape()
  const a = v ? '#2f6a9a' : '#c8492f'
  patch(s, 0, 0, 2.98, 2.98, '#8a8c92', 0)
  patch(s, 0, 0.86, 2.9, 1.2, '#74767e', 1)
  const [z, w, d, h] = [-0.68, 2.6, 1.36, 0.86]
  pavilion(s, 0, z, w, d, h, '#f2f2ee', '#dcdcd6', '#e8e2d4')
  // Dach zakrywa tylko tył, a przód osłaniają belki, więc z góry auta też widać
  s.box(0, h, z - 0.38, w + 0.12, 0.1, d - 0.7, '#f2f2ee', {bottom: true, top: '#c9c9c4'})
  s.box(0, h, z + d / 2 + 0.02, w + 0.12, 0.1, 0.09, a, {bottom: true})
  for (const t of spread(7, w + 0.02)) s.box(t, h + 0.02, z + 0.32, 0.035, 0.06, 0.76, '#f2f2ee', {bottom: true})
  sign(s, wall(0, z + d / 2 + 0.065, 0, h), 'FURA', 0, 0.19, 0.26, a, '#fff6dc', {neon: 1, deep: 0.04, pad: 0.05})
  neon(s, q => {
    for (const t of spread(5, w - 0.3)) q.box(t, h - 0.03, z - 0.1, 0.3, 0.02, 0.05, '#fff3da', {bottom: true})
  })
  const paint = ['#c8302a', '#2f78b0', '#e6b83a', '#e8e6de', '#4a7a52', '#33363f']
  for (const [i, x] of [-0.86, 0, 0.86].entries()) {
    s.cylinder(x, 0.03, z + 0.24, 0.42, 0.03, '#f7f5ee', {sides: 14})
    s.add(wozek(nth(paint, i * 2 + v), false), x, 0.06, z + 0.24, i === 1 ? -0.5 : -0.9)
  }
  // Biurko, przy którym rata robi się mała, a okres długi
  s.box(1.02, 0.03, z - 0.42, 0.32, 0.13, 0.14, '#c98a4b').box(-0.9, 0.03, z - 0.46, 0.4, 0.1, 0.16, a)
  figure(s, 1.02, z - 0.55, 0.34, '#33363f', {hair: '#5a3f2c'})
  figure(s, 0.44, z + 0.46, 0.34, '#6f93b8', {y: 0.03})
  door(s, wall(0.43, z + d / 2 + 0.01, 0), 0, a, {wide: 0.2, h: 0.42})
  // Plac przed salonem i jedno na obrotnicy, żeby widać było obie strony ceny
  const turntable = part()
  turntable.cylinder(0, 0, 0, 0.42, 0.05, '#f2f2ee', {sides: 16, top: a}).add(wozek(nth(paint, v + 1), false), 0, 0.05, 0)
  s.cylinder(0, 0, 0.78, 0.46, 0.05, '#4b505b', {sides: 16})
  spin(s, {shape: turntable, x: 0, y: 0.05, z: 0.78, axis: 'y', spins: 60})
  for (let i = 0; i <= 3; i++) for (const m of [-1, 1]) patch(s, m * (0.56 + i * 0.28), 0.9, 0.016, 0.66, T.biel, 2)
  for (const [i, x] of [-1.26, -0.98, -0.7, 0.7, 1.26].entries())
    s.add(wozek(nth(paint, i + v * 2 + 2), false), x, 0.012, 0.9, -Math.PI / 2 + (random() < 0.3 ? 0.06 : 0))
  // Pylon i maszty
  s.box(1.3, 0, 1.33, 0.26, 1.15, 0.08, '#33363f')
  sign(s, wall(1.3, 1.37, 0), 'FURA', 0, 1, 0.07, null, '#fff6dc', {neon: 1})
  neon(s, q => plate(q, wall(1.3, 1.37, 0), 0, 0.1, 0.18, 0.72, a, 0.006), 0.4)
  for (const x of [-1.32, -1.06, -0.8]) flagpole(s, x, 1.36, 0.95, 0, [a, T.biel])
  figure(s, 0.46, 1.16, 0.34, '#e8c15a')
  figure(s, 0.6, 1.2, 0.34, '#8a6a9a', {hair: '#33343c'})
  return shine(shine(shine(s, -0.6, -0.1, 1.7, '#fff0d8', 1.2), 0.6, -0.1, 1.7, '#fff0d8', 1.2), 0, 0.8, 1.4, '#fff0d8', 0.8)
})

export const bzyk = variants(2, (v, random) => {
  const s = new Shape()
  const a = v ? '#3f9ac0' : '#5fae4a'
  paving(s, 0, 0, 2.96, 2.96, 0.5, '#cfd2cd')
  const [z, w, d, h] = [-0.76, 2.3, 1.16, 0.74]
  pavilion(s, -0.2, z, w, d, h, '#dfe5e2', '#eef0ea', '#d8e4d8')
  // Dach jak liść: panele na wierzchu, więc rachunek za prąd wystawia się słońcu
  const leaf: (readonly [number, number])[] = [
    [-1.44, -0.72],
    [-1.2, -0.28],
    [-0.5, -0.02],
    [0.5, -0.04],
    [1.24, -0.36],
    [1.44, -0.92],
    [0.9, -1.36],
    [-0.1, -1.44],
    [-1.0, -1.3]
  ]
  s.prism(leaf, h, 0.07, '#f4f6f0', {top: '#e6ebe2', bottom: true})
  s.prism(
    leaf.map(([x, dz]) => [x * 0.93, -0.76 + (dz + 0.76) * 0.9] as const),
    h + 0.07,
    0.03,
    a,
    {top: '#f4f6f0'}
  )
  solar(s, -0.1, h + 0.1, -0.86, 1.5, 3, 0.24, 0.19)
  sign(s, wall(-0.2, z + d / 2 + 0.16, 0, h), 'BZYK', 0, -0.14, 0.18, '#26343a', v ? '#8fe0ff' : '#c8ff8a', {neon: 1, pad: 0.04})
  for (const x of [-0.62, 0.22]) s.box(x, h - 0.04, z + d / 2 + 0.16, 0.02, 0.05, 0.02, T.stal)
  const paint = ['#f2f4f0', '#5fa8a0', '#e2e6ea', '#8fb0c8', '#d8dcc8', '#e0785a']
  for (const [i, x] of [-0.92, -0.2, 0.52].entries()) {
    neon(s, q => q.cylinder(x, 0.03, z + 0.16, 0.36, 0.012, a, {sides: 14}), 0.6)
    s.cylinder(x, 0.034, z + 0.16, 0.34, 0.02, '#f7f8f4', {sides: 14})
    s.add(wozek(nth(paint, i + v), false), x, 0.054, z + 0.16, -0.7 + i * 0.2)
  }
  figure(s, 0.86, z + 0.3, 0.34, a, {y: 0.03})
  // Błyskawica, po której poznaje się, że cisza też kosztuje
  const bolt = cut(
    [
      [-0.06, 0],
      [0.2, 0.44],
      [0.04, 0.44],
      [0.14, 0.86],
      [-0.2, 0.34],
      [-0.02, 0.34]
    ],
    0.09,
    '#ffd84a',
    '#e8a82c',
    {neon: 0.85}
  )
  s.box(1.16, h, -0.66, 0.05, 0.16, 0.05, T.stal)
  s.add(bolt, 1.16, h + 0.14, -0.66)
  // Ładowarki: jedna wolna, reszta „za pięć minut”
  for (const [i, x] of [-1.05, -0.35, 0.35, 1.05].entries()) {
    patch(s, x, 0.86, 0.46, 0.86, i === 2 ? shade(a, 0.9) : '#8f979a', 1)
    s.bevel(x + 0.29, 0, 0.42, 0.11, 0.46, 0.1, '#f4f6f0', {r: 0.025})
    neon(s, q => plate(q, wall(x + 0.29, 0.47, 0), 0, 0.3, 0.07, 0.1, i === 2 ? '#8aff8a' : '#ffb04a', 0.005))
    if (i === 2) continue
    s.add(wozek(nth(paint, i * 2 + 1 + v), false), x, 0.012, 0.86, Math.PI / 2)
    s.tube(
      [
        [x + 0.29, 0.24, 0.48],
        [x + 0.26, 0.05, 0.54],
        [x + 0.13, 0.12, 0.62]
      ],
      0.011,
      '#33363f',
      {sides: 4, caps: false}
    )
  }
  tree(s, -1.3, 1.3, 0.62, v)
  tree(s, 1.34, 0.12, 0.7, v + 1)
  bench(s, 0.35, 1.1, Math.PI)
  figure(s, 0.3, 0.86, 0.34, random() < 0.5 ? '#c98a4b' : '#7a6a9a')
  figure(s, -0.7, 1.3, 0.34, '#4f7298', {hair: '#c98a3f'})
  return shine(
    shine(shine(s, -0.8, -0.1, 1.5, '#e8f4e0', 1.1), 0.4, -0.1, 1.5, '#e8f4e0', 1.1),
    0,
    0.8,
    1.5,
    v ? '#a8e0ff' : '#c8f0a0',
    0.7
  )
})

export const gablota = variants(2, v => {
  const s = new Shape()
  const [dark, glow] = v ? ['#2a2433', '#c8a0ff'] : ['#22262e', '#ffd98a']
  paving(s, 0, 0, 2.96, 2.96, 0.5, '#54565f')
  const [z, w, d, h] = [-0.66, 2.7, 1.4, 0.95]
  pavilion(s, 0, z, w, d, h, ZLOTO, '#3a3c46', '#4a3f4a')
  // Skośny dach z czarnego kamienia, złoty brzeg
  s.as({gloss: 0.85}, q => {
    const [l, r, b, m, y] = [-1.44, 1.44, -1.42, -0.62, h]

    q.quad([l, y + 0.05, m], [r, y + 0.05, m], [r, y + 0.4, b], [l, y + 0.4, b], shade(dark, 1.25))
    q.quad([l, y, b], [r, y, b], [r, y, m], [l, y, m], shade(dark, 0.8))
    q.quad([l, y, m], [r, y, m], [r, y + 0.05, m], [l, y + 0.05, m], ZLOTO)
    q.quad([r, y, b], [l, y, b], [l, y + 0.4, b], [r, y + 0.4, b], dark)
    for (const [x, k] of [
      [r, 1],
      [l, -1]
    ] as const) {
      const p: readonly [Vec, Vec, Vec, Vec] = [
        [x, y, m],
        [x, y, b],
        [x, y + 0.4, b],
        [x, y + 0.05, m]
      ]
      if (k > 0) q.quad(...p, dark)
      else q.quad(p[3], p[2], p[1], p[0], dark)
    }
    q.box(0, h, z + d / 2 + 0.02, w + 0.14, 0.07, 0.07, ZLOTO, {bottom: true})
    for (const t of spread(5, w)) q.box(t, h + 0.01, z + 0.38, 0.03, 0.045, 0.7, dark, {bottom: true})
  })
  sign(s, wall(0, z + d / 2 + 0.055, 0, h), 'GABLOTA', 0, 0.2, 0.22, dark, glow, {neon: 1, deep: 0.03, pad: 0.05})
  const paint = v ? ['#7a3fd0', '#e8e6de', '#2fb09a'] : ['#d8281e', '#f0b81c', '#1f5fd0']
  for (const [i, x] of [-0.88, 0, 0.88].entries()) {
    neon(s, q => q.cylinder(x, 0.03, z + 0.24, 0.41, 0.05, glow, {sides: 16}), 0.8)
    s.cylinder(x, 0.034, z + 0.24, 0.39, 0.055, '#2a2b33', {sides: 16})
    s.add(wozek(paint[i]!, true), x, 0.089, z + 0.24, i === 1 ? -0.4 : -0.95 + i * 0.2, 1.08)
  }
  // Najdroższe stoi na dworze: szkoda, żeby nie padało na nie czyjeś spojrzenie
  const stage = part()
  stage.as({gloss: 0.9}, q => q.cylinder(0, 0, 0, 0.46, 0.05, ZLOTO, {sides: 16, top: '#2a2b33'}))
  stage.add(wozek(v ? '#f0b81c' : '#e8e6de', true), 0, 0.05, 0, 0, 1.15)
  s.cylinder(0, 0, 0.78, 0.56, 0.06, '#2a2b33', {sides: 18}).cylinder(0, 0.06, 0.78, 0.5, 0.05, '#3a3c46', {sides: 18})
  neon(
    s,
    q =>
      q.lathe(
        0,
        0.056,
        0.78,
        [
          [0.5, 0],
          [0.555, 0],
          [0.555, 0.012],
          [0.5, 0.014]
        ],
        glow,
        18
      ),
    0.9
  )
  spin(s, {shape: stage, x: 0, y: 0.11, z: 0.78, axis: 'y', spins: 70})
  // Wodne lustra po bokach i palmy, które marzną służbowo
  for (const m of [-1, 1]) {
    s.box(m * 1.04, 0, 0.72, 0.62, 0.05, 0.94, '#3a3c46')
    s.as({gloss: 1, season: 'czysty'}, q =>
      q.quad(
        [m * 1.04 - 0.27, 0.052, 1.15],
        [m * 1.04 + 0.27, 0.052, 1.15],
        [m * 1.04 + 0.27, 0.052, 0.29],
        [m * 1.04 - 0.27, 0.052, 0.29],
        '#2f7f9a'
      )
    )
    for (const k of [0.45, 0.98]) {
      s.box(m * 1.04, 0.04, k, 0.13, 0.07, 0.13, ZLOTO)
      s.tube(
        [
          [m * 1.04, 0.1, k],
          [m * 1.05, 0.38, k],
          [m * 1.02, 0.66, k]
        ],
        0.03,
        '#8a6a48',
        {sides: 5, r2: 0.02}
      )
      for (let i = 0; i < 7; i++) {
        const t = (i / 7) * Math.PI * 2 + k
        const [cx, sz] = [Math.cos(t), Math.sin(t)]
        const p = (r: number, y: number, side: number): Vec => [m * 1.02 + cx * r - sz * side, y, k + sz * r + cx * side]
        s.as({season: 'igly', sway: 0.4}, q => {
          q.quad(p(0, 0.66, -0.02), p(0, 0.66, 0.02), p(0.17, 0.7, 0.04), p(0.17, 0.7, -0.04), '#4f8f4a').quad(
            p(0.17, 0.7, -0.04),
            p(0.17, 0.7, 0.04),
            p(0, 0.66, 0.02),
            p(0, 0.66, -0.02),
            '#3f7540'
          )
          q.tri(p(0.17, 0.7, -0.04), p(0.17, 0.7, 0.04), p(0.29, 0.58, 0), '#5a9a50').tri(
            p(0.17, 0.7, 0.04),
            p(0.17, 0.7, -0.04),
            p(0.29, 0.58, 0),
            '#3f7540'
          )
        })
      }
    }
  }
  s.box(0.44, 0, 0.1, 0.22, 0.016, 0.3, '#a82a38')
  door(s, wall(0.44, z + d / 2 + 0.01, 0), 0, ZLOTO, {wide: 0.22, h: 0.46, step: false})
  figure(s, 0.24, 0.16, 0.38, '#1d1c24', {hair: '#33343c'})
  figure(s, 0.64, 0.16, 0.38, '#1d1c24', {hair: '#33343c'})
  figure(s, 0.1, 1.38, 0.34, '#e8c15a')
  price(s, -0.42, 1.36, '?', '#c8302a')
  return shine(shine(shine(s, -0.7, -0.1, 1.7, glow, 1.3), 0.7, -0.1, 1.7, glow, 1.3), 0, 0.8, 1.6, glow, 1)
})

export const meble = variants(2, (v, random) => {
  const s = new Shape()
  const [a, b] = v ? ['#3f7a78', '#f0b04a'] : ['#b8562f', '#f2dfae']
  patch(s, 0, 0, 2.98, 2.98, '#7f828a', 0)
  const [z, w, d, h] = [-0.42, 2.74, 1.96, 1.05]
  shell(s, 0, 0, z, w, h, d, a, shade(a, 0.92))
  for (const k of [0, 1, 2, 3] as const) {
    const [face, wide] = [wallOf(0, z, w, d, k), k % 2 ? d : w]
    slab(s, face, 0, 0, wide + 0.02, 0.1, 0.02, shade(a, 0.6), {bottom: false})
    slab(s, face, 0, h - 0.16, wide + 0.04, 0.1, 0.02, b)
    // Blacha falista z daleka to po prostu paski
    for (const t of spread(k % 2 ? 9 : 13, wide)) plate(s, face, t, 0.1, 0.03, h - 0.27, shade(a, 0.86), 0.004)
  }
  const f = wallOf(0, z, w, d, 0)
  sign(s, wall(0, z + d / 2, 0), 'MEBLOŚCIAN', -0.12, 0.68, 0.21, b, '#7a2f22', {neon: 0.8, deep: 0.05, pad: 0.06})
  shopfront(s, f, 0.98, 0, 0.62, 0.46, b, {door: 0.98, goods: ['#c98a4b', '#8b94a1', '#c98a4b']})
  slab(s, f, 0.98, 0.5, 0.78, 0.05, 0.22, '#7a2f22')
  for (const x of [-1.04, -0.46, 0.12]) {
    slab(s, f, x, 0.02, 0.46, 0.46, 0.02, '#4b505b')
    for (let i = 0; i < 4; i++) plate(s, f, x, 0.05 + i * 0.105, 0.4, 0.085, i % 2 ? '#cdd1d3' : '#d9dddf', 0.024)
    slab(s, f, x, 0.02, 0.5, 0.05, 0.07, T.zolty)
  }
  flatRoof(s, 0, h, z, w, d, shade(a, 0.8), {h: 0.08})
  // Kluczyk, który zostaje po każdej szafie
  s.as({gloss: 0.8, season: 'odsniezany'}, q =>
    q.tube(
      [
        [-1.05, h + 0.12, z + 0.36],
        [0.02, h + 0.12, z + 0.36],
        [0.2, h + 0.12, z + 0.28],
        [0.26, h + 0.12, z + 0.1],
        [0.26, h + 0.12, z - 0.26]
      ],
      0.09,
      '#4f5663',
      {sides: 6}
    )
  )
  // Krzesło zgodnie z instrukcją, czyli prawie
  const [cx, cz, y] = [0.86, z - 0.18, h + 0.012]
  s.as({season: 'odsniezany'}, q => {
    q.box(cx, y + 0.36, cz, 0.52, 0.06, 0.5, T.drewnoJ, {bottom: true})
    for (const [mx, mz] of [
      [-1, 1],
      [-1, -1],
      [1, -1]
    ] as const)
      q.box(cx + mx * 0.22, y, cz + mz * 0.21, 0.06, 0.36, 0.06, T.drewno)
    for (const m of [-1, 1]) q.box(cx + m * 0.22, y + 0.42, cz - 0.21, 0.06, 0.56, 0.05, T.drewno)
    for (const k of [0.6, 0.82]) q.box(cx, y + k, cz - 0.21, 0.42, 0.1, 0.035, T.drewnoJ, {bottom: true})
    q.box(cx + 0.36, y, cz + 0.4, 0.06, 0.06, 0.38, T.drewno)
  })
  clutter(s, -0.72, h + 0.012, z - 0.45, 1, 0.5, random, 0.7)
  // Parking, na którym widać, że się nie zmieści
  for (let i = 0; i <= 4; i++) patch(s, 0.22 + i * 0.3, 1.02, 0.018, 0.66, T.biel, 1)
  parked(s, 0.37, 1.02, Math.PI / 2, 11, AUTO)
  parked(s, 0.97, 1.02, -Math.PI / 2, 1, AUTO)
  s.box(0.97, 0.21, 1.06, 0.2, 0.09, 0.62, TEKTURA).box(0.98, 0.3, 1.04, 0.24, 0.06, 0.5, shade(TEKTURA, 1.1))
  parked(s, -0.46, 0.98, Math.PI / 2, v ? 12 : 4, AUTO)
  for (const [i, x] of [-1.22, -1.0].entries()) {
    s.box(x, 0.012, 0.9, 0.17, 0.05, 0.32, T.stal)
    for (let k = 0; k < 3 - i; k++) s.box(x, 0.062 + k * 0.05, 0.9, 0.16, 0.045, 0.3, shade(TEKTURA, 1 + k * 0.06))
  }
  figure(s, 0.7, 0.72, 0.34, '#6f93b8')
  figure(s, 0.64, 1.1, 0.34, '#c9574b', {hair: '#c98a3f'})
  figure(s, -1.1, 1.18, 0.34, b, {hair: '#33343c'})
  bin(s, 1.36, 0.68, a)
  fence(s, -1.44, 1.42, 1.44, 1.42, 'prety', '#8b94a1', 0.12)
  return shine(shine(s, 0.98, 0.8, 1.4, '#ffe8c0', 1), -0.5, 0.8, 1.7, '#ffe0a8', 0.8)
})

export const szyk = variants(2, (v, random) => {
  const s = new Shape()
  const [stone, a, gown] = v ? ['#e6dccb', '#3a4a5f', '#c8304a'] : ['#efe8dc', '#4a3a48', '#2f8f8a']
  paving(s, 0, 0, 2.96, 2.96, 0.5, '#d8d2c8')
  const [z, w, d] = [-0.52, 2.5, 1.66]
  s.box(0, 0, z, w + 0.1, 0.04, d + 0.1, '#bdb6aa')
  shell(s, 0, 0.04, z, w, 0.6, d, a, shade(a, 0.9))
  shell(s, 0, 0.64, z, w, 0.9, d, stone, shade(stone, 0.94))
  shell(s, 0, 1.54, z - 0.12, w - 0.6, 0.44, d - 0.5, stone, shade(stone, 0.94))
  // Witryny z manekinami, które noszą to lepiej
  const f = wallOf(0, z, w, d, 0, 0.04)
  for (const x of [-0.95, -0.48, 0.48, 0.95]) {
    slab(s, f, x, 0.03, 0.42, 0.48, 0.02, ZLOTO)
    glass(s, q => plate(q, f, x, 0.06, 0.37, 0.42, '#c8dce0', 0.024, 1))
    for (const [i, c] of [gown, '#33343f'].entries()) {
      const t = x - 0.09 + i * 0.18
      s.quad(
        on(f, t - 0.065, 0.07, 0.03),
        on(f, t + 0.065, 0.07, 0.03),
        on(f, t + 0.022, 0.26, 0.03),
        on(f, t - 0.022, 0.26, 0.03),
        c,
        0.35
      )
      plate(s, f, t, 0.26, 0.075, 0.1, c, 0.03, 0.35)
      plate(s, f, t, 0.37, 0.04, 0.05, '#f4ecd8', 0.03, 0.35)
    }
  }
  door(s, f, 0, '#23242c', {wide: 0.3, h: 0.5, frame: ZLOTO, step: false})
  slab(s, f, 0, 0.56, w + 0.08, 0.06, 0.07, ZLOTO)
  slab(s, f, 0, 0.54, 0.7, 0.05, 0.3, '#23242c')
  sign(s, wall(0, z + d / 2 + 0.3, 0, 0.59), 'SZYK', 0, 0.12, 0.19, null, '#ffe2a0', {neon: 1})
  // Piętra: wysokie okna między pilastrami
  for (const k of [0, 1, 3] as const) {
    const [face, wide, n] = [wallOf(0, z, w, d, k), k ? d : w, k ? 4 : 6]
    panes(s, face, spread(n, wide - 0.1), [0.74, 1.14], 0.2, 0.3, random, {frame: a})
    for (let i = 0; i <= n; i++)
      slab(s, face, -wide / 2 + 0.05 + ((wide - 0.1) * i) / n, 0.64, 0.05, 0.86, 0.025, shade(stone, 1.06), {bottom: false})
    slab(s, face, 0, 1.5, wide + 0.08, 0.06, 0.06, shade(stone, 0.85))
  }
  panes(s, wallOf(0, z - 0.12, w - 0.6, d - 0.5, 0), spread(5, w - 0.8), [1.6], 0.2, 0.28, random, {frame: a, lit: 1})
  flatRoof(s, 0, 1.54, z, w, d, stone, {h: 0.04, floor: '#b8b0a4'})
  flatRoof(s, 0, 1.98, z - 0.12, w - 0.6, d - 0.5, a, {h: 0.07})
  // Suknia wieczorowa w rozmiarze kamienicy
  const y = 2
  s.cylinder(0, y, z - 0.1, 0.5, 0.06, ZLOTO, {sides: 16})
  s.as({season: 'odsniezany', gloss: 0.4}, q => {
    const folds = 16
    const ring = (i: number, r: number, h: number, deep: number): Vec => {
      const k = i % 2 ? r : r * (1 - deep)
      return [Math.cos((i / folds) * Math.PI * 2) * k, y + 0.06 + h, z - 0.1 - Math.sin((i / folds) * Math.PI * 2) * k]
    }
    const cuts = [
      [0.56, 0, 0.18],
      [0.42, 0.3, 0.16],
      [0.24, 0.62, 0.1],
      [0.115, 0.82, 0],
      [0.2, 1.06, 0],
      [0.17, 1.16, 0]
    ] as const
    for (let k = 0; k < cuts.length - 1; k++)
      for (let i = 0; i < folds; i++) {
        const [[r, h, e], [r2, h2, e2]] = [cuts[k]!, cuts[k + 1]!]
        q.quad(
          ring(i, r, h, e),
          ring(i + 1, r, h, e),
          ring(i + 1, r2, h2, e2),
          ring(i, r2, h2, e2),
          shade(gown, 0.86 + (i % 2) * 0.12 + k * 0.03)
        )
      }
    q.lathe(
      0,
      y + 1.22,
      z - 0.1,
      [
        [0.17, 0],
        [0.13, 0.06],
        [0.05, 0.1],
        [0.045, 0.2],
        [0.07, 0.22],
        [0, 0.24]
      ],
      ['#e6cfa6', '#e6cfa6', '#d8bd90', ZLOTO, ZLOTO],
      10
    )
    q.cylinder(0, y + 0.86, z - 0.1, 0.135, 0.05, ZLOTO, {sides: 12})
    // Kokarda z tyłu, bo z przodu byłoby skromnie
    for (const m of [-1, 1])
      q.add(
        cut(
          [
            [0, -0.03],
            [m > 0 ? 0.24 : 0, m > 0 ? -0.12 : 0.03],
            [m > 0 ? 0.24 : -0.24, 0.12],
            [m > 0 ? 0 : -0.24, m > 0 ? 0.03 : -0.12]
          ],
          0.06,
          shade(gown, 1.1)
        ),
        0,
        y + 0.9,
        z - 0.26
      )
  })
  // Wybieg przez pół chodnika
  s.box(0, 0, 0.88, 0.46, 0.08, 1.14, '#f4f0e8', {top: '#a82a38'})
  neon(s, q => {
    for (const m of [-1, 1]) for (let i = 0; i < 8; i++) q.box(m * 0.245, 0.05, 0.4 + i * 0.137, 0.03, 0.045, 0.03, '#fff0c8')
  })
  for (const [i, dz] of [0.56, 0.94, 1.3].entries())
    figure(s, i % 2 ? 0.08 : -0.07, dz, 0.38, nth([gown, '#e8c15a', '#33343f'], i), {
      y: 0.08,
      hair: nth(['#33343c', '#c98a3f', '#cfd0cc'], i)
    })
  for (const [i, [x, dz]] of (
    [
      [-0.5, 0.7],
      [-0.46, 1.04],
      [-0.52, 1.3],
      [0.5, 0.62],
      [0.48, 0.96],
      [0.54, 1.26]
    ] as const
  ).entries()) {
    figure(s, x, dz, 0.33, nth(['#5a6a7a', '#7a5a6a', '#6a7a5a'], i))
    if (i % 2) neon(s, q => q.box(x * 0.86, 0.25, dz, 0.04, 0.04, 0.04, '#f4fbff'))
  }
  for (const m of [-1, 1]) {
    s.box(m * 1.1, 0, 0.92, 0.5, 0.09, 0.26, '#bdb6aa')
    for (const t of [-0.14, 0.14]) s.cylinder(m * 1.1 + t, 0.09, 0.92, 0.09, 0.26, '#4f8a4f', {sides: 7, r2: 0.02})
    s.as({season: 'czysty'}, q => slab(q, wallOf(0, z, w, d, 0), m * 1.21, 0.68, 0.13, 0.78, 0.09, gown))
    globe(s, m * 1.36, 1.36, 0.55)
  }
  return shine(shine(shine(s, -0.8, 0.5, 1.6, '#ffe8c0', 1.1), 0.8, 0.5, 1.6, '#ffe8c0', 1.1), 0, 1, 1.3, '#ffe0b0', 0.9)
})

/** Sklepy i salony. Klucz to id z katalogu; front patrzy w +Z, środek kwadratu leży w (0, 0). */
export const MODELE_SKLEPY: Record<string, (seed: number) => Shape> = {
  kram,
  pamiatki,
  'targ-krainy': targ,
  obuwniczy,
  cukiernia,
  odziezowy,
  kapelusznik,
  komis,
  ksiegarnia,
  optyk,
  'poczta-paczki': paczki,
  zoologiczny,
  zabawki,
  muzyczny,
  sportowy,
  zegarmistrz,
  magazyn: meble,
  elektronika,
  delikatesy,
  salon,
  'salon-prad': bzyk,
  'jubiler-lux': jubiler,
  'dom-mody': szyk,
  'salon-lux': gablota
}

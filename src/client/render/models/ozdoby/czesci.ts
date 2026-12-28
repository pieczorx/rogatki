import {Shape, shade, type Vec} from '../../kit.ts'
import {turned} from '../tools.ts'
import type {Forma} from './forma.ts'

// Części, z których składa się większość drobiazgów: słupy, płomienie, rurki neonów, sznury żarówek i płaskie tablice

export const TAU = Math.PI * 2
export const Z = {
  zelazo: '#2c3440',
  grafit: '#454c58',
  stal: '#8b95a3',
  chrom: '#c3ccd6',
  biel: '#f3efe6',
  krem: '#eadfc6',
  drewno: '#a8753f',
  drewnoC: '#6f4a2c',
  drewnoJ: '#cfa268',
  beton: '#bdb8ad',
  betonC: '#938f88',
  kamien: '#a29ba0',
  cegla: '#a5563f',
  mosiadz: '#c9963c',
  czerwien: '#cf3a2e',
  zolty: '#f0bf2a',
  zielen: '#2f8a5c',
  blekit: '#2f78b0',
  granat: '#1d3157',
  czern: '#26262e',
  lisc: '#5f9636',
  igly: '#356a48',
  ziemia: '#7d5d40',
  miedz: '#5fa08c',
  roz: '#ef8f9f',
  pomarancz: '#e5822c',
  zar: '#ffcf8a'
} as const

export const both = (run: (m: 1 | -1) => void): void => {
  run(1)
  run(-1)
}

/** Punkty na okręgu: cos, sin i numer */
export const around = (n: number, run: (c: number, s: number, i: number) => void, start = 0): void => {
  for (let i = 0; i < n; i++) run(Math.cos(start + (i / n) * TAU), Math.sin(start + (i / n) * TAU), i)
}

interface Post {
  x?: number
  y?: number
  z?: number
  r?: number
  foot?: number
  color?: string
  sides?: number
}
/** Toczony słup na stopie, u góry cieńszy */
export function post(s: Shape, h: number, o: Post = {}): Shape {
  const r = o.r ?? 0.014
  const foot = o.foot ?? r * 3
  return s.lathe(
    o.x ?? 0,
    o.y ?? 0,
    o.z ?? 0,
    [
      [foot, 0],
      [foot * 0.92, 0.022],
      [r * 1.5, 0.055],
      [r * 1.2, 0.13],
      [r, h]
    ],
    o.color ?? Z.zelazo,
    o.sides ?? 6
  )
}

export const pipe = (s: Shape, points: readonly Vec[], r: number, color: string, sides = 4): Shape => s.tube(points, r, color, {sides})

/** Stojąca płyta o dowolnym obrysie [x, w górę], punkty przeciwnie do wskazówek zegara, licem do +Z */
export function slate(
  s: Shape,
  points: readonly (readonly [number, number])[],
  thick: number,
  side: string,
  face = side,
  z = 0,
  y = 0
): Shape {
  const lying = new Shape().prism(
    points.map(([px, py]) => [px, -py]),
    -thick / 2,
    thick,
    side,
    {top: face, bottom: true}
  )
  return s.add(turned(lying, Math.PI / 2), 0, y, z)
}
export const oval = (rx: number, ry: number, n = 12, cy = 0): [number, number][] =>
  Array.from({length: n}, (_, i) => [Math.cos((i / n) * TAU) * rx, cy + Math.sin((i / n) * TAU) * ry])

/** Płomień: pomarańczowy z jasnym środkiem, kołysze się na wietrze */
export function flame(
  f: Forma,
  x: number,
  y: number,
  z: number,
  size: number,
  colors: readonly [string, string] = ['#ff8226', '#ffd75e']
): void {
  f.neon(
    s => {
      s.lathe(
        x,
        y,
        z,
        [
          [size * 0.12, 0],
          [size * 0.3, size * 0.28],
          [size * 0.2, size * 0.62],
          [0, size * 1.15]
        ],
        colors[0],
        5
      )
      s.lathe(
        x,
        y + size * 0.05,
        z + size * 0.14,
        [
          [size * 0.08, 0],
          [size * 0.19, size * 0.2],
          [0, size * 0.66]
        ],
        colors[1],
        4
      )
    },
    1,
    {sway: 0.35}
  )
}

/** Kreska rysunku z neonowej rurki: punkty [x, y], kolor albo „kolor gracza” */
export interface Rurka {
  p: readonly (readonly [number, number])[]
  c?: string
  /** Łączy koniec z początkiem */
  zamknij?: boolean
}
/** Neon narysowany z rurek, odsunięty od ściany, z ciemnymi uchwytami */
export function tubes(f: Forma, list: readonly Rurka[], o: {y?: number; z?: number; k?: number; r?: number} = {}): void {
  const [y, z, k, r] = [o.y ?? 0, o.z ?? 0.035, o.k ?? 1, o.r ?? 0.0085]
  let [left, right, low, high] = [9, -9, 9, -9]
  for (const {p, c, zamknij} of list) {
    const points = (zamknij ? [...p, p[0]!] : p).map(([px, py]): Vec => [px * k, y + py * k, z])
    for (const [px, py] of points) {
      left = Math.min(left, px)
      right = Math.max(right, px)
      low = Math.min(low, py)
      high = Math.max(high, py)
    }
    f.neon(s => s.tube(points, r, c ?? f.c, {sides: 4}), 0.95)
  }
  // Rurka wisi na dwóch szynach, a z przodu ich prawie nie widać
  for (const t of [0.28, 0.72])
    f.s.box((left + right) / 2, low + (high - low) * t, z - 0.02, (right - left) * 0.45, 0.008, 0.008, Z.grafit, {bottom: true})
  const mid = (low + high) / 2
  f.bulb((left + right) / 2, mid, z + 0.02, Math.max(right - left, high - low) * 2.1)
}
export const arc = (cx: number, cy: number, r: number, from: number, to: number, n = 8, ry = r): [number, number][] =>
  Array.from({length: n + 1}, (_, i) => {
    const a = ((from + ((to - from) * i) / n) * Math.PI) / 180
    return [cx + Math.cos(a) * r, cy + Math.sin(a) * ry]
  })

/** Sznur żarówek zwisający między dwoma punktami; `paint` dostaje numer żarówki, a brak koloru to kolor gracza */
export function chain(
  f: Forma,
  a: Vec,
  b: Vec,
  sag: number,
  n: number,
  paint: (i: number) => string | undefined,
  size = 0.017,
  halo = 0.34
): void {
  const at = (t: number): Vec => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - sag * 4 * t * (1 - t), a[2] + (b[2] - a[2]) * t]
  f.s.tube(
    Array.from({length: 9}, (_, i) => at(i / 8)),
    0.0035,
    Z.czern,
    {sides: 3, caps: false}
  )
  for (let i = 0; i < n; i++) {
    const [x, y, z] = at((i + 0.5) / n)
    const c = paint(i)
    f.s.box(x, y - 0.014, z, 0.011, 0.014, 0.011, Z.czern)
    f.neon(s => s.ico(x, y - 0.014 - size * 0.9, z, size, c ?? f.c, {squash: 1.25}), 0.95)
    // Co druga poświata wystarcza: sąsiednie i tak się zlewają
    if (i % 2 === 0) f.bulb(x, y - 0.02, z, halo, c)
  }
}

export const ZARY = ['#ff4b3e', '#ffd23f', '#3fd07a', '#4aa8ff', '#ff7ad1'] as const
export const zar = (i: number): string => ZARY[i % ZARY.length]!

/** Klosz latarni: stożkowy daszek z jasną szybą pod spodem, świeci w dół */
export function shadeLamp(f: Forma, x: number, y: number, z: number, r: number, color: string, h = r * 0.6): void {
  f.s.lathe(
    x,
    y,
    z,
    [
      [r * 0.96, 0.002],
      [r, 0],
      [r * 0.34, h],
      [0, h * 1.25]
    ],
    [shade(color, 0.6), color, shade(color, 1.15)],
    8
  )
  f.neon(s => s.ico(x, y - r * 0.02, z, r * 0.5, f.c, {squash: 0.7}), 0.95)
  f.bulb(x, y - r * 0.1, z, Math.max(0.5, r * 9))
}

/** Klosz z mlecznego szkła */
export function globe(f: Forma, x: number, y: number, z: number, r: number, halo = r * 9): void {
  f.neon(s => s.ico(x, y, z, r, f.c, {detail: 1}), 0.85)
  f.bulb(x, y, z, halo)
}

/** Miska z ziemią i kwiatami */
export function blooms(s: Shape, x: number, y: number, z: number, r: number, colors: readonly string[], seed = 1): void {
  s.as({season: 'lisc', sway: 0.12}, q =>
    q.ico(x, y + r * 0.3, z, r, ['#5f9636', '#6fa53c', '#4f8a3a'], {jag: 0.15, squash: 0.72, flat: 0.4, seed})
  )
  s.as({season: 'kwiat', sway: 0.12}, q =>
    around(
      7,
      (c, n, i) => {
        const k = i ? 0.72 : 0.1
        q.ico(x + c * r * k, y + r * (0.62 + (i % 3) * 0.14), z + n * r * k, r * 0.24, colors[(i + seed) % colors.length]!, {
          squash: 0.8,
          seed: i
        })
      },
      seed
    )
  )
}

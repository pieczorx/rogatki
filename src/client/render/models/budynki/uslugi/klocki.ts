import type {Random} from '../../../../../shared/random.ts'
import {type Look3D, Shape, shade, type Vec} from '../../../kit.ts'
import {
  awning,
  door,
  figure,
  flatRoof,
  letters,
  neon,
  nth,
  pane,
  paving,
  shell,
  shine,
  shopfront,
  sign,
  T,
  type Wall,
  wall,
  wallOf
} from '../../miasto/klocki.ts'
import {turned} from '../../tools.ts'

// Klocki wspólne dla usług i nowych domów: rzecz-szyld na dachu, okrągłe ściany, płomień, girlanda i zwykły lokal

/** Osobna część, którą potem się obraca. Śnieg na niej nie leży, bo to po niej poznaje się lokal. */
export const czesc = (look: Partial<Look3D> = {}): Shape => new Shape().look({season: 'odsniezany', ...look})

/** Płaska wycinanka postawiona pionowo; punkty (x, y) przeciwnie do ruchu wskazówek, licem na +Z */
export const wycinanka = (
  points: readonly (readonly [number, number])[],
  thick: number,
  color: string,
  edge = shade(color, 0.85),
  look: Partial<Look3D> = {}
): Shape =>
  turned(
    czesc(look).prism(
      points.map(([x, y]) => [x, -y] as const),
      -thick / 2,
      thick,
      edge,
      {top: color, bottom: true}
    ),
    Math.PI / 2
  )

/** Poziome elipsy [y, x, z, rx, rz] jedna nad drugą: maskotka, świnka, balon */
export function elipsy(
  s: Shape,
  rings: readonly (readonly [number, number, number, number, number])[],
  color: readonly string[],
  sides = 10
): Shape {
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
  return s
}

/** Obwarzanek stojący przodem do +Z; `kolor` dostaje numer kawałka i ścianki przekroju (0 na zewnątrz, ćwierć `m` z przodu). `kat` mniejszy od pełnego daje pałąk. */
export function obwarzanek(
  s: Shape,
  x: number,
  y: number,
  z: number,
  R: number,
  r: number,
  kolor: (i: number, j: number) => string,
  n = 14,
  m = 7,
  kat = Math.PI * 2
): Shape {
  const at = (i: number, j: number): Vec => {
    const [a, b] = [(i / n) * kat, (j / m) * Math.PI * 2]
    const k = R + r * Math.cos(b)
    return [x + Math.cos(a) * k, y + Math.sin(a) * k, z + r * Math.sin(b)]
  }
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) s.quad(at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1), kolor(i, j))
  return s
}

/** Kładzie stojącą część na plecach, licem do nieba */
export const lezac = (s: Shape): Shape => turned(s, -Math.PI / 2)

/** Ściana okrągłego budynku w kierunku `turn` od frontu */
export const okragla = (x: number, z: number, r: number, turn = 0, y = 0): Wall =>
  wall(x + Math.sin(turn) * r, z + Math.cos(turn) * r, turn, y)

/** Płomień z paru brył, świeci dzień i noc */
export const plomien = (
  s: Shape,
  x: number,
  y: number,
  z: number,
  k: number,
  colors: readonly [string, string] = ['#ff7a2a', '#ffd24a']
): Shape =>
  neon(s, q =>
    q
      .ico(x, y + k * 0.7, z, k * 0.62, colors[0], {squash: 1.35, jag: 0.12, seed: 2})
      .ico(x + k * 0.1, y + k * 1.5, z, k * 0.3, colors[0], {squash: 1.5, seed: 4})
      .ico(x, y + k * 0.6, z + k * 0.3, k * 0.38, colors[1], {squash: 1.3, seed: 6})
  )

/** Ognisko w kręgu kamieni */
export function ognisko(s: Shape, x: number, z: number, k = 0.07): Shape {
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2
    s.ico(x + Math.cos(a) * k * 1.7, k * 0.25, z + Math.sin(a) * k * 1.7, k * 0.5, nth(['#8f8a86', '#a39c94', '#7d7874'], i), {
      squash: 0.7,
      seed: i
    })
  }
  for (const t of [0.4, 1.9, 3]) s.add(new Shape().box(0, 0.01, 0, k * 2.4, k * 0.4, k * 0.4, T.drewnoC), x, 0, z, t)
  plomien(s, x, 0.02, z, k)
  return shine(s, x, z, 0.9, '#ff9a4a', 0.8)
}

/** Falująca smużka: para nad kubkiem, zapach z pieca */
export const smuzka = (s: Shape, x: number, y: number, z: number, h: number, color = '#ffffff', r = 0.014): Shape =>
  s.as({season: 'czysty', neon: 0.25}, q =>
    q.tube(
      Array.from({length: 6}, (_, i): Vec => [x + Math.sin(i * 1.5) * h * 0.12, y + (h * i) / 5, z]),
      r,
      color,
      {sides: 4, r2: r * 0.4}
    )
  )

/** Girlanda żarówek między dwoma punktami */
export function zarowki(s: Shape, a: Vec, b: Vec, n = 7, colors: readonly string[] = ['#ffd27a', '#ff8a6a', '#8ad0ff', '#b8f08a']): Shape {
  const at = (t: number): Vec => [
    a[0] + (b[0] - a[0]) * t,
    a[1] + (b[1] - a[1]) * t - Math.sin(t * Math.PI) * 0.06,
    a[2] + (b[2] - a[2]) * t
  ]
  s.tube([a, at(0.33), at(0.67), b], 0.004, '#3a3b42', {sides: 3, caps: false})
  return neon(s, q => {
    for (let i = 0; i < n; i++) {
      const p = at((i + 0.5) / n)
      q.box(p[0], p[1] - 0.026, p[2], 0.024, 0.026, 0.024, nth(colors, i), {bottom: true})
    }
  })
}

const LUDZIE = ['#c9574b', '#f0bf2a', '#2f78b0', '#6fa53c', '#8c6bb8', '#e8875a'] as const
const WLOSY = ['#5a3f2c', '#c98a3f', '#33343c', '#cfd0cc'] as const
/** Kolejka albo grupka ludzi w rzędzie */
export function kolejka(s: Shape, x: number, z: number, n: number, v = 0, step = 0.13): Shape {
  for (let i = 0; i < n; i++)
    figure(s, x + i * step, z + (i % 2) * 0.025, i % 3 === 1 ? 0.28 : 0.33, nth(LUDZIE, i * 2 + v), {hair: nth(WLOSY, i + v)})
  return s
}

/** Beczka z obręczami, leżąca wzdłuż `along` */
export function antalek(
  s: Shape,
  x: number,
  y: number,
  z: number,
  r: number,
  l: number,
  along: 'x' | 'z' = 'z',
  color: string = T.drewno
): Shape {
  s.barrel(x, y, z, r, l, color, {along, sides: 10, cap: shade(color, 0.8)})
  for (const k of [-0.32, 0.32])
    s.barrel(x + (along === 'x' ? l * k : 0), y, z + (along === 'z' ? l * k : 0), r * 1.05, l * 0.09, '#4b4f58', {along, sides: 10})
  return s
}

/** Beczka stojąca, wybrzuszona w pasie */
export function beka(s: Shape, x: number, z: number, r: number, h: number, color: string = T.drewno, y = 0): Shape {
  s.lathe(
    x,
    y,
    z,
    [
      [r * 0.82, 0],
      [r, h * 0.35],
      [r, h * 0.65],
      [r * 0.82, h],
      [0, h]
    ],
    [color, shade(color, 1.08), color, shade(color, 0.7)],
    9
  )
  for (const k of [0.16, 0.76]) s.cylinder(x, y + h * k, z, r * 0.99, h * 0.07, '#4b4f58', {sides: 9})
  return s
}

export interface Lokal {
  napis: string
  mur: string
  rama: string
  litery: string
  towar: readonly string[]
  /** Wysokość liter */
  litera?: number
  x?: number
  z?: number
  w?: number
  d?: number
  h?: number
  drzwi?: number
  markiza?: readonly [string, string]
  bruk?: string
  /** Pole pod lokalem; 1 = całe */
  pole?: number
  dach?: string
}

/** Zwykły lokal z witryną, szyldem i płaskim dachem. Oddaje wysokość dachu, bo na nim stoi to, po czym poznaje się go z góry. */
export function lokal(s: Shape, random: Random, o: Lokal): number {
  const {x = 0, z = -0.14, w = 0.88, d = 0.62, h = 0.55, pole = 1} = o
  if (pole) paving(s, 0, 0, pole - 0.01, pole - 0.01, 0.25, o.bruk ?? '#c6c0b3')
  shell(s, x, 0, z, w, h, d, o.mur, shade(o.mur, 0.94))
  const f = wallOf(x, z, w, d, 0)
  shopfront(s, f, 0, 0, w - 0.1, 0.4, o.rama, {door: o.drzwi ?? 0.24, goods: o.towar})
  if (o.markiza) awning(s, f, 0, 0.42, w - 0.04, o.markiza[0], o.markiza[1], 0.13, 8)
  sign(s, f, o.napis, 0, h - 0.065, o.litera ?? 0.075, o.rama, o.litery, {wide: w, deep: 0.035, pad: 0.018, neon: 1})
  flatRoof(s, x, h, z, w, d, o.rama, {h: 0.05, ...(o.dach && {floor: o.dach})})
  for (const k of [1, 3] as const) pane(s, wallOf(x, z, w, d, k), 0, 0.15, 0.24, 0.2, random, {frame: o.rama})
  door(s, wallOf(x, z, w, d, 2), 0, o.rama, {step: false, pane: false})
  shine(s, x, z + d / 2 + 0.18, 1.3, '#ffd6a0', 1)
  return h + 0.012
}

/** Punkty gwiazdy do wycinanki */
export const gwiazda = (r: number, n = 5, k = 0.45): [number, number][] =>
  Array.from({length: n * 2}, (_, i) => {
    const a = Math.PI / 2 + (i / n) * Math.PI
    const q = i % 2 ? r * k : r
    return [Math.cos(a) * q, Math.sin(a) * q]
  })

/** Punkty serca do wycinanki, czubek w dół */
export const serce = (r: number): [number, number][] =>
  Array.from({length: 16}, (_, i) => {
    const a = (i / 16) * Math.PI * 2
    const [c, n] = [Math.cos(a), Math.sin(a)]
    return [r * n * n * n * -1, (r * (13 * c - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a))) / 16]
  })

/** Okrągły namiot w pasy; oddaje wysokość czubka */
export function pasiak(s: Shape, x: number, z: number, r: number, mur: number, dach: number, a: string, b: string, n = 12, y = 0): number {
  const at = (i: number, k: number, h: number): Vec => {
    const t = ((i - 0.5) / n) * Math.PI * 2 - Math.PI / 2
    return [x + Math.cos(t) * k, y + h, z - Math.sin(t) * k]
  }
  for (let i = 0; i < n; i++) {
    const c = i % 2 ? b : a
    s.quad(at(i, r, 0), at(i + 1, r, 0), at(i + 1, r * 0.96, mur), at(i, r * 0.96, mur), shade(c, 0.94))
    s.quad(
      at(i, r * 1.1, mur - 0.03),
      at(i + 1, r * 1.1, mur - 0.03),
      at(i + 1, r * 0.42, mur + dach * 0.5),
      at(i, r * 0.42, mur + dach * 0.5),
      c
    )
    s.tri(at(i, r * 0.42, mur + dach * 0.5), at(i + 1, r * 0.42, mur + dach * 0.5), [x, y + mur + dach, z], c)
    s.quad(
      at(i + 1, r * 1.1, mur - 0.03),
      at(i, r * 1.1, mur - 0.03),
      at(i, r * 0.95, mur - 0.02),
      at(i + 1, r * 0.95, mur - 0.02),
      shade(c, 0.7)
    )
    // Falbanka
    s.tri(at(i, r * 1.1, mur - 0.03), at(i + 0.5, r * 1.1, mur - 0.085), at(i + 1, r * 1.1, mur - 0.03), shade(b, 0.95))
  }
  return y + mur + dach
}

/** Moneta stojąca na krawędzi, z napisem po obu stronach */
export function moneta(r: number, napis: string, color = '#f3bb34'): Shape {
  const q = czesc({gloss: 0.8})
  q.barrel(0, 0, 0, r, r * 0.26, shade(color, 0.85), {along: 'z', sides: 14, cap: color})
  for (const [z, turn] of [
    [r * 0.13, 0],
    [-r * 0.13, Math.PI]
  ] as const) {
    const w = wall(0, z, turn)
    for (let i = 0; i < 14; i++) {
      const p = (k: number, m: number): Vec => {
        const a = ((i + k) / 14) * Math.PI * 2
        return [Math.cos(a) * r * m * (turn ? -1 : 1), Math.sin(a) * r * m, z + (turn ? -0.006 : 0.006)]
      }
      q.quad(p(0, 0.78), p(0, 0.92), p(1, 0.92), p(1, 0.78), shade(color, 0.72))
    }
    letters(q, w, napis, 0, 0, r * 0.7, shade(color, 0.6), {out: 0.008, bold: 1.5})
  }
  return q
}

/** Nutka z grubej wycinanki, świeci na kolorowo */
export const nutka = (k: number, color: string): Shape => {
  const q = czesc({neon: 0.6})
  q.ico(0, k * 0.12, 0, k * 0.17, color, {squash: 0.75, detail: 1}).box(k * 0.13, k * 0.12, 0, k * 0.06, k * 0.7, k * 0.06, color)
  return q.add(
    turned(new Shape().look({season: 'odsniezany', neon: 0.6}).box(0, 0, 0, k * 0.3, k * 0.1, k * 0.06, color), 0, 0, -0.5),
    k * 0.24,
    k * 0.72,
    0
  )
}

const przyciete = new WeakSet<Shape>()
/** Model przycięty do działki: liść drzewa nie wchodzi sąsiadowi w ścianę, a zakopany głaz nie sięga pod ziemię */
export function przytnij(s: Shape, size: number): Shape {
  if (przyciete.has(s)) return s
  const max = size / 2 + 0.099
  const p = s.position
  for (let i = 0; i < p.length; i += 3) {
    p[i] = Math.min(max, Math.max(-max, p[i]!))
    p[i + 1] = Math.max(-0.05, p[i + 1]!)
    p[i + 2] = Math.min(max, Math.max(-max, p[i + 2]!))
  }
  przyciete.add(s)
  return s
}

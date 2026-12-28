import {Shape, shade, type Vec} from '../../kit.ts'
import {
  bench,
  bush,
  fence,
  fenced,
  flowers,
  gableRoof,
  globe,
  hedge,
  hipRoof,
  lawn,
  neon,
  nth,
  patch,
  paving,
  plate,
  shell,
  shine,
  slab,
  spin,
  spread,
  T,
  tree,
  type Wall,
  wall,
  wallOf
} from '../miasto/klocki.ts'
import {variants} from '../tools.ts'
import {arch, column, dome, lamp, rose} from './cuda/czesci.ts'
import {swoop} from './cudaswiata/klocki.ts'
import {ktos, placka, pochyl, TAU, ZLOTO} from './publiczne-czesci.ts'

// Miejsca, w których mówi się ciszej. Każde z własną architekturą, zielenią i ludźmi. Front na +Z.

/** Krzyż łaciński stojący na (x, y, z) */
function krzyzyk(s: Shape, x: number, y: number, z: number, h: number, color = ZLOTO, t = 0.02): Shape {
  return s.box(x, y, z, t, h, t, color).box(x, y + h * 0.62, z, h * 0.58, t, t, color, {bottom: true})
}
/** Krzyż prawosławny: trzy belki, dolna ukośna */
function krzyzTroisty(s: Shape, x: number, y: number, z: number, h: number, color = ZLOTO): Shape {
  const t = 0.018
  s.box(x, y, z, t, h, t, color).box(x, y + h * 0.82, z, h * 0.26, t, t, color, {bottom: true})
  s.box(x, y + h * 0.62, z, h * 0.54, t, t, color, {bottom: true})
  return s.tube(
    [
      [x - h * 0.15, y + h * 0.36, z],
      [x + h * 0.15, y + h * 0.25, z]
    ],
    0.009,
    color,
    {sides: 4}
  )
}
/** Gołąb na dachu albo w locie */
function golab(s: Shape, x: number, y: number, z: number, color = '#e6e8ea'): Shape {
  return s.box(x, y, z, 0.035, 0.035, 0.065, color).box(x, y + 0.03, z + 0.03, 0.022, 0.026, 0.024, shade(color, 0.85))
}
/** Znicz: czerwony płomyk w szkle */
const znicz = (s: Shape, x: number, z: number, y = 0.012, c = '#ff6a3a'): Shape => {
  s.cylinder(x, y, z, 0.014, 0.012, '#8a6a3a', {sides: 5})
  return s.as({neon: 1}, q => q.cylinder(x, y + 0.012, z, 0.016, 0.03, c, {sides: 5, r2: 0.012}))
}

/** Wiejska kapliczka na rozstajach: brzozy, świeże kwiaty i rower kogoś, kto wstąpił na chwilę */
export const kaplica = variants(3, v => {
  const s = new Shape()
  const [mur, dach] = nth(
    [
      ['#fbf6ea', '#b8533c'],
      ['#e6eef2', '#5a6f86'],
      ['#f3e2bd', '#7a5a3a']
    ] as const,
    v
  )
  lawn(s, 0, 0, 0.99, 0.99)
  s.as({season: 'odsniezany'}, q => q.box(0, 0, 0.32, 0.2, 0.012, 0.34, T.sciezka))
  const z = -0.08
  s.box(0, 0, z, 0.52, 0.07, 0.5, '#a39c90')
  shell(s, 0, 0.07, z, 0.44, 0.62, 0.42, mur)
  gableRoof(s, 0, 0.69, z, 0.44, 0.3, 0.42, dach, {along: 'z', wall: mur, eave: 0.06, verge: 0.05})
  const f = wall(0, z + 0.21, 0, 0.07)
  for (const m of [-1, 1]) slab(s, f, m * 0.19, 0, 0.05, 0.62, 0.02, shade(mur, 0.93), {bottom: false})
  // Otwarta wnęka: w środku figura, świece i kwiaty; w nocy świeci ciepło
  arch(s, f, 0, 0.04, 0.24, 0.42, '#7fa8c8', {frame: '#ffffff', edge: 0.03, glow: 0.7, out: 0.012})
  s.lathe(
    0,
    0.12,
    z + 0.25,
    [
      [0.055, 0],
      [0.04, 0.12],
      [0.03, 0.17],
      [0, 0.18]
    ],
    ['#6f9fd0', '#7fb0dc', '#6f9fd0'],
    8
  )
  s.ico(0, 0.32, z + 0.25, 0.03, '#f0d3b4').lathe(
    0,
    0.29,
    z + 0.238,
    [
      [0.05, 0],
      [0.04, 0.05],
      [0, 0.085]
    ],
    '#8fbce4',
    8
  )
  s.box(0, 0.07, z + 0.27, 0.26, 0.045, 0.1, '#f2ece0')
  for (const m of [-0.09, 0.09]) znicz(s, m, z + 0.29, 0.115, '#ffb03a')
  s.as({season: 'kwiat'}, q => {
    for (let i = 0; i < 9; i++)
      q.box(
        -0.16 + i * 0.04,
        0.07 + (i % 3) * 0.015,
        z + 0.33 + (i % 2) * 0.02,
        0.032,
        0.05,
        0.032,
        nth(['#e98fa8', '#f0bf2a', '#ffffff', '#cf4a5a'], i + v)
      )
  })
  // Dzwonek i krzyż
  s.box(0, 0.93, z, 0.13, 0.13, 0.13, mur).box(0, 1.06, z, 0.18, 0.025, 0.18, dach, {bottom: true})
  s.as({season: 'czysty'}, q => plate(q, wall(0, z + 0.065, 0), 0, 0.95, 0.07, 0.09, '#4a3f36', 0.004))
  s.as({gloss: 0.6}, q =>
    q.lathe(
      0,
      0.965,
      z + 0.07,
      [
        [0.026, 0],
        [0.016, 0.03],
        [0, 0.045]
      ],
      ZLOTO,
      6
    )
  )
  krzyzyk(s, 0, 1.08, z, 0.19)
  for (const k of [1, 3] as const)
    arch(s, wallOf(0, z, 0.44, 0.42, k, 0.07), 0, 0.2, 0.12, 0.26, T.szyba, {frame: '#ffffff', edge: 0.02, glow: 0.8})
  // Brzozy: pnie w paski, bo to brzozy
  for (const [x, pz, h] of [
    [-0.37, -0.34, 1],
    [0.38, -0.3, 0.86]
  ] as const) {
    s.cylinder(x, 0, pz, 0.026, h * 0.55, '#f2f0ea', {sides: 6, r2: 0.018})
    for (let i = 0; i < 4; i++) s.cylinder(x, 0.08 + i * h * 0.12, pz, 0.0275 - i * 0.002, 0.014, '#3a3a3a', {sides: 6})
    s.as({season: 'lisc', sway: 0.35}, q =>
      q
        .ico(x, h * 0.7, pz, 0.19 * h, ['#8fbf4f', '#a0cc5c'], {seed: 3, jag: 0.12, squash: 1.35})
        .ico(x + 0.07, h * 0.5, pz + 0.05, 0.11 * h, '#84b548', {seed: 5, jag: 0.12})
    )
  }
  // Gospodyni zmienia kwiaty, gołębie krążą
  ktos(s, 0.2, 0.3, 3 + v, {h: 0.25, turn: Math.PI + 0.5, color: '#8a5a8a', hair: '#cfd0cc'})
  const lot = new Shape().look({season: 'czysty'})
  for (let i = 0; i < 2; i++) {
    const t = i * 2.4
    const p = new Shape()
    p.box(0, 0, 0, 0.035, 0.03, 0.08, '#ffffff', {bottom: true})
    for (const m of [-1, 1])
      p.tri([0, 0.02, -0.03], [m * 0.11, 0.05, 0], [0, 0.02, 0.03], '#ffffff').tri(
        [0, 0.02, 0.03],
        [m * 0.11, 0.05, 0],
        [0, 0.02, -0.03],
        '#dfe3e6'
      )
    lot.add(p, Math.cos(t) * 0.36, i * 0.08, -Math.sin(t) * 0.36, t)
  }
  spin(s, {shape: lot, x: 0, y: 1.12, z, axis: 'y', spins: 62})
  bench(s, -0.3, 0.28, 0.5)
  fence(s, -0.48, 0.48, -0.14, 0.48, 'sztachety', '#ffffff', 0.12)
  fence(s, 0.14, 0.48, 0.48, 0.48, 'sztachety', '#ffffff', 0.12)
  return shine(s, 0, 0.25, 0.9, '#ffc27a', 1)
})

/** Cmentarz: stare drzewa, znicze i ktoś, kto przyszedł porozmawiać */
export const cmentarz = variants(3, v => {
  const s = new Shape()
  lawn(s, 0, 0, 1.99, 1.99)
  s.as({season: 'odsniezany'}, q => q.box(0, 0, 0.1, 0.24, 0.014, 1.74, T.sciezka).box(0, 0, -0.06, 1.74, 0.013, 0.2, T.sciezka))
  // Kaplica w głębi
  const z = -0.72
  shell(s, 0, 0, z, 0.4, 0.5, 0.36, '#d9d2c3')
  gableRoof(s, 0, 0.5, z, 0.4, 0.28, 0.36, '#6f7f78', {along: 'z', wall: '#d9d2c3', eave: 0.05, verge: 0.04})
  arch(s, wall(0, z + 0.18, 0), 0, 0, 0.17, 0.34, '#5a3f2c', {kind: 'ostry', frame: '#f2eee4', edge: 0.025, glow: 0.25})
  rose(s, wall(0, z + 0.18, 0), 0, 0.52, 0.065, '#f2eee4', ['#5f8fc0', '#c9574b', '#e0b04a'], 8)
  krzyzyk(s, 0, 0.79, z, 0.2, '#6a7278')
  // Nagrobki: krzyże, tablice, jeden z kotem
  const kamien = ['#a8a9ac', '#8f9296', '#b9b2a4', '#7f868c'] as const
  let n = 0
  for (const x of [-0.78, -0.52, -0.27, 0.27, 0.52, 0.78])
    for (const pz of [-0.36, 0.22, 0.54]) {
      n++
      if ((n * 7 + v) % 9 === 0) continue
      const c = nth(kamien, n * 3 + v)
      s.box(x, 0, pz + 0.07, 0.14, 0.035, 0.24, shade(c, 0.95), {top: n % 3 ? shade(c, 1.1) : '#7a9a4a'})
      const typ = (n + v) % 4
      if (typ === 0) krzyzyk(s, x, 0.03, pz - 0.06, 0.24, c, 0.032)
      else if (typ === 1) {
        s.box(x, 0.03, pz - 0.06, 0.13, 0.14, 0.035, c)
        s.place(new Shape().cylinder(0, -0.0175, 0, 0.065, 0.035, c, {sides: 10}), pochyl(x, 0.17, pz - 0.06, Math.PI / 2))
      } else if (typ === 2) s.box(x, 0.03, pz - 0.06, 0.12, 0.2, 0.04, c, {taper: 0.75})
      else krzyzyk(s, x, 0.03, pz - 0.06, 0.22, '#6a4a30', 0.026)
      if (n % 2) znicz(s, x - 0.035, pz + 0.13, 0.035)
      if (n % 3 !== 1) znicz(s, x + 0.035, pz + 0.1, 0.035, n % 4 ? '#ffb03a' : '#8fd0ff')
      if (n % 2 === 0)
        s.as({season: 'kwiat'}, q => q.box(x + 0.02, 0.035, pz + 0.03, 0.05, 0.04, 0.05, nth(['#f0d04a', '#e6e6f2', '#c95a8a'], n)))
    }
  // Anioł na środku, z rozłożonymi skrzydłami
  const [ax, az] = [0, -0.06]
  s.cylinder(ax, 0, az, 0.17, 0.05, '#b9b2a4', {sides: 10}).box(ax, 0.05, az, 0.16, 0.2, 0.16, '#c9c2b4', {taper: 0.86})
  s.lathe(
    ax,
    0.25,
    az,
    [
      [0.075, 0],
      [0.05, 0.13],
      [0.055, 0.2],
      [0.02, 0.24]
    ],
    '#dcd8ce',
    8
  ).ico(ax, 0.525, az, 0.038, '#e6e2d8')
  for (const m of [-1, 1]) {
    const p: Vec[] = [
      [ax + m * 0.02, 0.44, az - 0.045],
      [ax + m * 0.13, 0.62, az - 0.08],
      [ax + m * 0.19, 0.5, az - 0.09],
      [ax + m * 0.1, 0.32, az - 0.06]
    ]
    s.quad(p[0]!, p[1]!, p[2]!, p[3]!, '#e6e2d8').quad(p[3]!, p[2]!, p[1]!, p[0]!, '#cfcac0')
  }
  // Kto przychodzi, ten zostaje chwilę dłużej
  bench(s, -0.17, 0.42, Math.PI / 2)
  ktos(s, -0.16, 0.42, 1 + v, {h: 0.23, y: 0.05, turn: Math.PI / 2, hair: '#e2e2dc'})
  ktos(s, 0.4, 0.44, 5 + v, {h: 0.27, turn: 2.6, color: '#4a4f5a'})
  ktos(s, 0.05, 0.72, 2, {h: 0.27, turn: Math.PI, color: '#5a4a5a'})
  s.as({season: 'kwiat'}, q => q.box(0.05, 0.14, 0.68, 0.06, 0.07, 0.05, '#f0d04a', {bottom: true}))
  // Rudzik na nagrobku pilnuje ciszy; liście wirują pod starym dębem
  golab(s, 0.52, 0.27, 0.48, '#a8623a')
  for (const [x, pz, h, k] of [
    [-0.8, -0.76, 1.15, 4],
    [0.8, -0.74, 1, 7],
    [0.82, 0.84, 0.76, 3]
  ] as const)
    tree(s, x, pz, h, k + v)
  const liscie = new Shape().look({season: 'czysty'})
  for (let i = 0; i < 7; i++) {
    const t = i * 0.9
    liscie.box(
      Math.cos(t) * (0.2 + i * 0.02),
      0.06 + ((i * 3) % 5) * 0.09,
      Math.sin(t) * (0.2 + i * 0.02),
      0.028,
      0.008,
      0.022,
      nth(['#e0a03a', '#c9703a', '#a8b04a'], i),
      {bottom: true}
    )
  }
  spin(s, {shape: liscie, x: -0.76, y: 0.02, z: -0.6, axis: 'y', spins: 46})
  // Brama i mur
  fenced(s, 0, 0, 1.92, 1.92, 'mur', '#a8a196', [-0.2, 0.2], 0.17)
  for (const m of [-1, 1]) s.box(m * 0.23, 0, 0.96, 0.1, 0.42, 0.1, '#b9b2a4', {top: '#d9d2c3'}).ico(m * 0.23, 0.46, 0.96, 0.05, '#c9c2b4')
  s.tube(
    Array.from({length: 7}, (_, i): Vec => [-0.2 + (i / 6) * 0.4, 0.42 + Math.sin((i / 6) * Math.PI) * 0.13, 0.96]),
    0.013,
    '#2e3032',
    {sides: 4, caps: false}
  )
  return shine(shine(shine(s, -0.5, 0.3, 1.1, '#ff9a5a', 0.8), 0.5, 0.3, 1.1, '#ff9a5a', 0.8), 0, -0.4, 0.7, '#ffd9a0', 0.4)
})

/** Drewniany kościół: gonty, sobota i dzwonnica obok, wszystko bez jednego gwoździa */
export const kosciolek = variants(2, v => {
  const s = new Shape()
  const [bale, gont] = v ? (['#8a6038', '#5f5a50'] as const) : (['#6f4a2c', '#8a7a66'] as const)
  lawn(s, 0, 0, 1.99, 1.99)
  s.as({season: 'odsniezany'}, q => q.box(-0.1, 0, 0.72, 0.28, 0.014, 0.52, T.sciezka))
  const belki = (w: Wall, long: number, h: number): void => {
    for (let i = 1; i < h / 0.075; i++) plate(s, w, 0, i * 0.075, long, 0.012, shade(bale, 0.72), 0.004)
  }
  // Nawa z sobotami, prezbiterium i wieża
  const x = -0.1
  s.box(x, 0, -0.26, 0.96, 0.06, 1.2, '#9a948a')
  shell(s, x, 0.06, -0.2, 0.62, 0.62, 0.96, bale)
  shell(s, x, 0.06, -0.78, 0.44, 0.5, 0.26, bale)
  for (const k of [1, 2, 3] as const) belki(wallOf(x, -0.2, 0.62, 0.96, k, 0.06), k % 2 ? 0.96 : 0.62, 0.62)
  belki(wallOf(x, -0.78, 0.44, 0.26, 2, 0.06), 0.44, 0.5)
  gableRoof(s, x, 0.68, -0.2, 0.62, 0.56, 0.96, gont, {along: 'z', wall: bale, eave: 0.09, verge: 0.06, thick: 0.03})
  gableRoof(s, x, 0.56, -0.78, 0.44, 0.38, 0.26, gont, {along: 'z', wall: bale, eave: 0.07, verge: 0.05, thick: 0.03})
  // Soboty: niski dach na słupkach dookoła
  for (const m of [-1, 1]) {
    const [a, b] = [x + m * 0.31, x + m * 0.5]
    const pts: Vec[] = [
      [a, 0.42, 0.28],
      [b, 0.28, 0.28],
      [b, 0.28, -0.68],
      [a, 0.42, -0.68]
    ]
    if (m > 0) s.quad(pts[0]!, pts[1]!, pts[2]!, pts[3]!, gont).quad(pts[3]!, pts[2]!, pts[1]!, pts[0]!, shade(gont, 0.6))
    else s.quad(pts[3]!, pts[2]!, pts[1]!, pts[0]!, gont).quad(pts[0]!, pts[1]!, pts[2]!, pts[3]!, shade(gont, 0.6))
    for (let i = 0; i < 6; i++) s.box(b - m * 0.02, 0.06, 0.26 - i * 0.184, 0.026, 0.23, 0.026, shade(bale, 0.85))
  }
  for (const k of [1, 3] as const)
    for (const a of [-0.28, 0, 0.28])
      arch(s, wallOf(x, -0.2, 0.62, 0.96, k, 0.06), a, 0.4, 0.09, 0.17, T.szyba, {frame: '#e6cf9a', edge: 0.018, glow: 0.8})
  // Wieża na słup
  const tz = 0.42
  s.quad([x - 0.24, 0, tz + 0.2], [x + 0.24, 0, tz + 0.2], [x + 0.19, 0.92, tz + 0.16], [x - 0.19, 0.92, tz + 0.16], bale)
  s.quad([x + 0.24, 0, tz + 0.2], [x + 0.24, 0, tz - 0.2], [x + 0.19, 0.92, tz - 0.16], [x + 0.19, 0.92, tz + 0.16], shade(bale, 0.94))
  s.quad([x - 0.24, 0, tz - 0.2], [x - 0.24, 0, tz + 0.2], [x - 0.19, 0.92, tz + 0.16], [x - 0.19, 0.92, tz - 0.16], shade(bale, 0.94))
  for (let i = 1; i < 12; i++) {
    const y = i * 0.076
    const w = 0.48 - (y / 0.92) * 0.1
    s.box(x, y, tz + 0.2 - (y / 0.92) * 0.04, w, 0.01, 0.006, shade(bale, 0.7))
  }
  s.box(x, 0.9, tz, 0.5, 0.26, 0.44, shade(bale, 1.08), {bottom: true})
  for (const k of [0, 1, 2, 3] as const)
    for (const a of [-0.1, 0.1])
      arch(s, wallOf(x, tz, 0.5, 0.44, k), a, 0.94, 0.09, 0.15, '#2a2018', {frame: '#e6cf9a', edge: 0.014, glow: 0.35})
  hipRoof(s, x, 1.16, tz, 0.5, 0.2, 0.44, gont, 0.02, 0.05)
  s.cylinder(x, 1.32, tz, 0.09, 0.12, shade(bale, 1.05), {sides: 8})
  s.lathe(
    x,
    1.44,
    tz,
    [
      [0.13, 0],
      [0.14, 0.06],
      [0.06, 0.18],
      [0.02, 0.3],
      [0, 0.32]
    ],
    gont,
    8
  )
  krzyzyk(s, x, 1.74, tz, 0.2)
  arch(s, wall(x, tz + 0.197, 0), 0, 0.02, 0.19, 0.38, '#4a2f1c', {frame: '#e6cf9a', edge: 0.028, out: 0.012, glow: 0.2})
  s.box(x, 0, tz + 0.26, 0.34, 0.035, 0.12, '#a39c90')
  // Dzwonnica: dzwon się buja, a w niedzielę słychać go w sąsiedniej gminie
  const [dx, dz] = [0.66, 0.42]
  for (const a of [-0.13, 0.13])
    for (const b of [-0.13, 0.13])
      s.tube(
        [
          [dx + a, 0, dz + b],
          [dx + a * 0.8, 0.62, dz + b * 0.8]
        ],
        0.022,
        bale,
        {sides: 4}
      )
  s.box(dx, 0.6, dz, 0.3, 0.03, 0.3, shade(bale, 1.1), {bottom: true})
  hipRoof(s, dx, 0.63, dz, 0.3, 0.2, 0.3, gont, 0, 0.07)
  krzyzyk(s, dx, 0.82, dz, 0.12)
  const dzwon = new Shape()
  dzwon.as({gloss: 0.6}, q =>
    q.lathe(
      0,
      -0.2,
      0,
      [
        [0.095, 0],
        [0.07, 0.04],
        [0.05, 0.12],
        [0.03, 0.16],
        [0, 0.17]
      ],
      ZLOTO,
      9
    )
  )
  dzwon.box(0, -0.24, 0, 0.022, 0.06, 0.022, T.czern).box(0.05, -0.05, 0, 0.12, 0.014, 0.014, T.czern)
  spin(s, {shape: dzwon, x: dx, y: 0.58, z: dz, axis: 'y', spins: 40})
  // Ludzie po mszy: najdłużej stoją przy furtce
  for (const [i, [a, b, t]] of (
    [
      [-0.02, 0.82, 1.2],
      [0.1, 0.8, -1.4],
      [-0.42, 0.6, 0.6],
      [-0.3, 0.72, -0.8],
      [0.4, 0.62, 2]
    ] as const
  ).entries())
    ktos(s, a, b, i * 2 + v, {h: i === 3 ? 0.18 : 0.27, turn: t})
  // Lipy starsze niż parafia
  tree(s, -0.78, 0.28, 1.05, 4 + v)
  tree(s, 0.74, -0.56, 1.15, 7 + v)
  tree(s, -0.8, -0.72, 0.84, 2)
  flowers(s, 0.46, 0.86, 0.3, 0.12, 3)
  fenced(s, 0, 0, 1.93, 1.93, 'deski', '#a8845a', [-0.28, 0.1], 0.13)
  return shine(shine(s, x, 0.7, 1, '#ffcf90', 0.9), x + 0.2, -0.2, 1.2, '#ffcf90', 0.5)
})

/** Cebula: hełm cerkwi, z krzyżem na czubku */
function cebula(s: Shape, x: number, y: number, z: number, r: number, color: string, krzyz: number): void {
  s.as({gloss: 0.7}, q => {
    q.lathe(
      x,
      y,
      z,
      [
        [r * 0.78, 0],
        [r, r * 0.32],
        [r * 1.02, r * 0.62],
        [r * 0.74, r * 1.12],
        [r * 0.32, r * 1.6],
        [r * 0.1, r * 2],
        [0, r * 2.2]
      ],
      [color, shade(color, 1.08), color, shade(color, 1.1), color, color],
      12
    )
    krzyzTroisty(q, x, y + r * 2.05, z, krzyz)
  })
}

/** Cerkiew: pięć złotych cebul, a pod nimi cisza, zapach miodu i świece */
export const cerkiew = variants(3, v => {
  const s = new Shape()
  const [mur, pas, kopuly] = nth(
    [
      ['#f4efe2', '#7fb0a8', ZLOTO],
      ['#dbe8ee', '#ffffff', '#3f6fb0'],
      ['#e8cfa0', '#fff6e0', '#3f8f6a']
    ] as const,
    v
  )
  lawn(s, 0, 0, 1.99, 1.99)
  s.as({season: 'odsniezany'}, q => q.box(0, 0, 0.62, 0.34, 0.014, 0.72, T.sciezka))
  const z = -0.24
  s.box(0, 0, z, 1.14, 0.08, 1.14, '#a39c90')
  shell(s, 0, 0.08, z, 1.04, 0.78, 1.04, mur)
  for (const k of [0, 1, 2, 3] as const) {
    const q = wallOf(0, z, 1.04, 1.04, k, 0.08)
    for (const m of [-1, -0.34, 0.34, 1]) slab(s, q, m * 0.49, 0, 0.06, 0.78, 0.022, pas, {bottom: false})
    slab(s, q, 0, 0.74, 1.12, 0.05, 0.05, pas)
    // Zakomary: półkola nad każdym polem ściany
    for (const a of [-0.33, 0, 0.33]) {
      arch(s, q, a, 0.79, 0.31, 0.2, mur, {kind: 'okragly', frame: pas, edge: 0.024, out: 0.02})
      if (k || a) arch(s, q, a, 0.24, 0.12, 0.34, T.szyba, {frame: pas, edge: 0.024, glow: 0.9})
    }
  }
  hipRoof(s, 0, 0.88, z, 1.0, 0.24, 1.0, shade(kopuly, 0.8), 0, 0.02)
  for (const [x, dz, r, h] of [
    [-0.32, -0.32, 0.13, 0.24],
    [0.32, -0.32, 0.13, 0.24],
    [-0.32, 0.32, 0.13, 0.24],
    [0.32, 0.32, 0.13, 0.24],
    [0, 0, 0.2, 0.46]
  ] as const) {
    const y = 0.92
    s.cylinder(x, y, z + dz, r * 0.8, h, mur, {sides: 10})
    for (let i = 0; i < 5; i++) {
      const t = ((i * 2 + 1) / 10) * TAU
      s.as({neon: 0.6}, q =>
        plate(
          q,
          wall(x + Math.sin(t) * r * 0.765, z + dz + Math.cos(t) * r * 0.765, t, y),
          0,
          h * 0.35,
          r * 0.24,
          h * 0.42,
          '#ffe0a0',
          0.004
        )
      )
    }
    s.cylinder(x, y + h, z + dz, r * 0.92, 0.03, pas, {sides: 10})
    cebula(s, x, y + h + 0.03, z + dz, r, kopuly, r * 1.3)
  }
  // Kruchta z małą cebulką
  s.box(0, 0.08, 0.36, 0.38, 0.48, 0.24, mur)
  gableRoof(s, 0, 0.56, 0.36, 0.38, 0.2, 0.24, shade(kopuly, 0.8), {along: 'z', wall: mur, eave: 0.04, verge: 0.04})
  arch(s, wall(0, 0.48, 0, 0.08), 0, 0, 0.19, 0.36, '#5a3a26', {frame: pas, edge: 0.03, glow: 0.3, out: 0.01})
  for (let i = 0; i < 2; i++) s.box(0, 0, 0.52 + (1 - i) * 0.05, 0.42, 0.04 * (i + 1), 0.1, '#b5ab98')
  // Dzwony na belce
  const [dx, dz] = [0.72, 0.5]
  for (const m of [-0.17, 0.17]) s.box(dx + m, 0, dz, 0.035, 0.46, 0.035, '#7a5a3a')
  s.box(dx, 0.46, dz, 0.46, 0.035, 0.05, '#7a5a3a', {bottom: true})
  gableRoof(s, dx, 0.495, dz, 0.46, 0.09, 0.14, shade(kopuly, 0.8), {wall: '#7a5a3a', eave: 0.03, verge: 0.02, thick: 0.02})
  for (const [m, r] of [
    [-0.1, 0.05],
    [0.02, 0.04],
    [0.1, 0.03]
  ] as const)
    s.as({gloss: 0.6}, q =>
      q.lathe(
        dx + m,
        0.44 - r * 2.2,
        dz,
        [
          [r, 0],
          [r * 0.7, r * 0.6],
          [r * 0.4, r * 1.7],
          [0, r * 2]
        ],
        ZLOTO,
        7
      )
    )
  // Batiuszka, chusty w kwiaty i gołębie, które mieszkają pod kopułą
  ktos(s, 0.2, 0.68, 4, {h: 0.3, color: '#2a2b33', turn: -0.6})
  s.lathe(
    0.2,
    0.012,
    0.68,
    [
      [0.075, 0],
      [0.045, 0.17]
    ],
    '#2a2b33',
    7
  ).box(0.182, 0.17, 0.72, 0.04, 0.06, 0.02, '#cfd0cc')
  for (let i = 0; i < 3; i++) {
    const [a, b] = [-0.08 + i * 0.09, 0.84 + (i % 2) * 0.06]
    ktos(s, a, b, i * 3 + v, {h: 0.25, turn: Math.PI - 0.3})
    s.lathe(
      a,
      0.165,
      b,
      [
        [0.055, 0],
        [0.045, 0.06],
        [0, 0.095]
      ],
      nth(['#cf4a4a', '#e8b04a', '#4a8ab0'], i),
      7
    )
  }
  const lot = new Shape().look({season: 'czysty'})
  for (let i = 0; i < 4; i++) {
    const t = i * 1.2
    const p = new Shape()
    p.box(0, 0, 0, 0.03, 0.028, 0.075, '#ffffff', {bottom: true})
    for (const m of [-1, 1])
      p.tri([0, 0.02, -0.03], [m * 0.1, 0.05, 0], [0, 0.02, 0.03], '#ffffff').tri(
        [0, 0.02, 0.03],
        [m * 0.1, 0.05, 0],
        [0, 0.02, -0.03],
        '#dfe3e6'
      )
    lot.add(p, Math.cos(t) * 0.62, i * 0.05, -Math.sin(t) * 0.62, t)
  }
  spin(s, {shape: lot, x: 0, y: 1.42, z, axis: 'y', spins: 54})
  tree(s, -0.8, 0.5, 0.86, 3 + v)
  tree(s, 0.84, -0.8, 0.8, 5, 'swierk')
  tree(s, -0.84, -0.8, 0.9, 6, 'swierk')
  flowers(s, -0.44, 0.7, 0.26, 0.16, 2)
  fenced(s, 0, 0, 1.93, 1.93, 'prety', '#4a4f58', [-0.24, 0.24], 0.16)
  return shine(shine(s, 0, 0.6, 1.1, '#ffd08a', 1), 0, -0.2, 1.4, '#ffd9a0', 0.5)
})

/** Synagoga: podcienia, wielkie okna i świecznik, który wieczorem widać z drugiego końca ulicy */
export const synagoga = variants(2, v => {
  const s = new Shape()
  const [mur, trim, dach] = v ? (['#e6cfa0', '#fff6e0', '#5f7f8a'] as const) : (['#c98a62', '#f6e6c8', '#4f8a7a'] as const)
  const blekit = '#3f74b8'
  paving(s, 0, 0, 1.99, 1.99, 0.33, '#cbc2b0')
  const [z, w, d, h] = [-0.34, 1.24, 1.06, 0.92]
  s.box(0, 0, z, w + 0.06, 0.08, d + 0.06, '#a39a88')
  shell(s, 0, 0.08, z, w, h, d, mur)
  for (const k of [0, 1, 2, 3] as const) {
    const q = wallOf(0, z, w, d, k, 0.08)
    const long = k % 2 ? d : w
    for (const m of [-1, 1]) slab(s, q, m * (long / 2 - 0.05), 0, 0.1, h, 0.026, trim, {bottom: false})
    slab(s, q, 0, h - 0.05, long + 0.06, 0.06, 0.05, trim)
    if (k) for (const a of spread(3, long * 0.82)) arch(s, q, a, 0.3, 0.17, 0.46, T.szyba, {frame: trim, edge: 0.03, glow: 0.95, bars: 1})
  }
  // Łamany dach w dwóch kondygnacjach
  hipRoof(s, 0, h + 0.08, z, w, 0.28, d, dach, 0.5, 0.08)
  shell(s, 0, h + 0.2, z, 0.72, 0.22, 0.56, mur)
  hipRoof(s, 0, h + 0.42, z, 0.72, 0.34, 0.56, dach, 0.2, 0.07)
  // Fasada: trzy wysokie okna, rozeta z gwiazdą i tablice
  const f = wall(0, z + d / 2, 0, 0.08)
  for (const a of [-0.36, 0.36]) arch(s, f, a, 0.3, 0.19, 0.5, '#9cc6e8', {frame: trim, edge: 0.03, glow: 1, bars: 1})
  s.box(0, 0.08, z + d / 2 + 0.06, 0.5, h + 0.14, 0.12, mur)
  gableRoof(s, 0, h + 0.22, z + d / 2 + 0.06, 0.5, 0.2, 0.12, dach, {along: 'z', wall: mur, eave: 0.04, verge: 0.04})
  const g = wall(0, z + d / 2 + 0.12, 0, 0.08)
  arch(s, g, 0, 0, 0.24, 0.42, '#5a3a26', {frame: trim, edge: 0.034, glow: 0.35, out: 0.01})
  rose(s, g, 0, 0.72, 0.17, trim, [blekit, '#8fbce4', '#e0b04a'], 12)
  s.as({neon: 0.8}, q => {
    for (const up of [1, -1])
      for (let i = 0; i < 3; i++) {
        const [t0, t1] = [Math.PI / 2 + (i / 3) * TAU, Math.PI / 2 + ((i + 1) / 3) * TAU]
        const p = (t: number, r: number): Vec => [Math.cos(t) * r, 0.8 + up * Math.sin(t) * r, z + d / 2 + 0.148 + (up > 0 ? 0.002 : 0)]
        const c = [p(t0, 0.14), p(t1, 0.14), p(t1, 0.108), p(t0, 0.108)] as const
        if (up > 0) q.quad(c[0], c[1], c[2], c[3], '#fff2c8')
        else q.quad(c[3], c[2], c[1], c[0], '#fff2c8')
      }
  })
  // Tablice przymierza nad szczytem
  for (const m of [-0.04, 0.04])
    s.box(m, h + 0.42, z + d / 2 + 0.06, 0.075, 0.13, 0.03, trim).cylinder(m, h + 0.55, z + d / 2 + 0.06, 0.02, 0.012, trim, {sides: 6})
  // Podcień po bokach wejścia
  for (const m of [-1, 1]) {
    for (const a of [0.3, 0.58]) column(s, m * a, 0.05, z + d / 2 + 0.24, 0.03, 0.34, trim, {sides: 7})
    s.box(m * 0.44, 0.39, z + d / 2 + 0.13, 0.36, 0.045, 0.28, trim, {bottom: true, top: dach})
    s.box(m * 0.44, 0, z + d / 2 + 0.13, 0.38, 0.05, 0.3, '#b5ab98')
  }
  // Menora na dziedzińcu
  const [mx, mz] = [0.6, 0.66]
  s.cylinder(mx, 0, mz, 0.15, 0.09, trim, {sides: 10}).cylinder(mx, 0.09, mz, 0.09, 0.05, ZLOTO, {sides: 8, r2: 0.04})
  s.as({gloss: 0.7}, q => {
    q.box(mx, 0.12, mz, 0.022, 0.46, 0.022, ZLOTO)
    for (const r of [0.075, 0.15, 0.225])
      q.tube(
        Array.from({length: 8}, (_, i): Vec => [mx - Math.cos((i / 7) * Math.PI) * r, 0.56 - Math.sin((i / 7) * Math.PI) * r * 1.1, mz]),
        0.011,
        ZLOTO,
        {sides: 4}
      )
  })
  neon(s, q => {
    for (let i = -3; i <= 3; i++)
      q.lathe(
        mx + i * 0.075,
        0.57,
        mz,
        [
          [0.012, 0],
          [0.018, 0.018],
          [0, 0.06]
        ],
        '#ffd05a',
        5
      )
  })
  // Ludzie w drodze na szabat; dzieci tańczą w kole
  for (const [i, [a, b, t]] of (
    [
      [-0.12, 0.66, Math.PI],
      [0.06, 0.7, Math.PI],
      [0.18, 0.5, -1.2]
    ] as const
  ).entries()) {
    ktos(s, a, b, i * 3, {h: 0.28, turn: t, color: i === 1 ? '#6a5a8a' : '#2a2b33'})
    if (i !== 1) s.box(a, 0.275, b, 0.13, 0.014, 0.13, '#22242b', {bottom: true}).box(a, 0.285, b, 0.07, 0.055, 0.07, '#22242b')
  }
  const kolo = new Shape()
  for (let i = 0; i < 5; i++) {
    const t = (i / 5) * TAU
    ktos(kolo, Math.cos(t) * 0.17, -Math.sin(t) * 0.17, i * 2 + v, {h: 0.17, y: 0, turn: t - Math.PI / 2})
  }
  placka(s, -0.6, 0.62, 0.27, '#dcd2bd', {n: 12})
  spin(s, {shape: kolo, x: -0.6, y: 0.016, z: 0.62, axis: 'y', spins: 88})
  tree(s, 0.84, 0.1, 0.62, 4, 'owoc')
  tree(s, -0.84, -0.02, 0.7, 6, 'owoc')
  tree(s, -0.84, -0.82, 0.8, 3)
  bench(s, 0.24, 0.88, 0)
  hedge(s, -0.94, 0.94, -0.3, 0.94, 0.12, 0.06)
  globe(s, -0.24, 0.84, 0.5)
  globe(s, 0.34, 0.4, 0.5)
  return shine(shine(s, 0, 0.5, 1.3, '#ffe0a0', 1), mx, mz, 0.9, '#ffcf6a', 0.8)
})

/** Meczet: turkusowa kopuła, minaret, chłodna fontanna i równy rządek butów przy wejściu */
export const meczet = variants(2, v => {
  const s = new Shape()
  const [mur, kopula, wzor] = v ? (['#efe2c6', '#3f9f8f', '#2f5f8f'] as const) : (['#f7f3e8', '#3f8fb8', '#d9b24a'] as const)
  paving(s, 0, 0, 1.99, 1.99, 0.25, '#ded5c2')
  const z = -0.32
  s.box(0, 0, z, 1.18, 0.09, 1.1, '#b9ae9a')
  shell(s, 0, 0.09, z, 1.06, 0.66, 0.98, mur)
  s.box(0, 0.75, z, 1.14, 0.05, 1.06, '#ffffff', {bottom: true})
  for (const k of [1, 2, 3] as const) {
    const q = wallOf(0, z, 1.06, 0.98, k, 0.09)
    for (const a of [-0.32, 0, 0.32]) arch(s, q, a, 0.16, 0.15, 0.38, T.szyba, {kind: 'ostry', frame: '#ffffff', edge: 0.026, glow: 0.9})
    for (let i = 0; i < 9; i++) plate(s, q, -0.44 + i * 0.11, 0.58, 0.07, 0.045, i % 2 ? kopula : wzor, 0.005)
  }
  // Kopuła na bębnie z oknami
  s.cylinder(0, 0.8, z, 0.44, 0.15, mur, {sides: 16})
  for (let i = 0; i < 16; i += 2) {
    const t = ((i + 0.5) / 16) * TAU
    s.as({neon: 0.6}, q => plate(q, wall(Math.sin(t) * 0.432, z + Math.cos(t) * 0.432, t, 0.8), 0, 0.035, 0.08, 0.085, '#ffe6a8', 0.004))
  }
  s.as({gloss: 0.55}, q =>
    q.lathe(
      0,
      0.95,
      z,
      [
        [0.45, 0],
        [0.47, 0.07],
        [0.42, 0.24],
        [0.26, 0.4],
        [0.09, 0.49],
        [0, 0.52]
      ],
      [kopula, shade(kopula, 1.06), kopula, shade(kopula, 1.08), kopula],
      16
    )
  )
  polksiezyc(s, 0, 1.46, z, 0.075)
  for (const [a, b] of [
    [-0.42, -0.38],
    [0.42, -0.38],
    [-0.42, 0.38],
    [0.42, 0.38]
  ] as const)
    s.as({gloss: 0.5}, q =>
      q.lathe(
        a,
        0.8,
        z + b,
        [
          [0.12, 0],
          [0.12, 0.05],
          [0.07, 0.14],
          [0, 0.18]
        ],
        kopula,
        10
      )
    )
  // Portal z ostrym łukiem
  s.box(0, 0.05, z + 0.55, 0.46, 0.86, 0.16, '#ffffff')
  const f = wall(0, z + 0.63, 0, 0.09)
  arch(s, f, 0, 0, 0.3, 0.62, wzor, {kind: 'ostry', frame: kopula, edge: 0.03, out: 0.008})
  arch(s, f, 0, 0, 0.18, 0.4, '#5a3a26', {kind: 'ostry', frame: ZLOTO, edge: 0.018, glow: 0.4, out: 0.018})
  for (let i = 0; i < 5; i++) plate(s, f, -0.16 + i * 0.08, 0.72, 0.05, 0.05, i % 2 ? wzor : kopula, 0.006)
  // Minaret z balkonem
  const [mx, mz] = [0.76, 0.04]
  s.box(mx, 0, mz, 0.26, 0.36, 0.26, mur, {top: '#ffffff'})
  s.cylinder(mx, 0.36, mz, 0.1, 1.0, mur, {sides: 10, r2: 0.088})
  for (const y of [0.62, 0.94]) s.cylinder(mx, y, mz, 0.104, 0.035, kopula, {sides: 10})
  s.cylinder(mx, 1.36, mz, 0.1, 0.05, '#ffffff', {sides: 10, r2: 0.17}).cylinder(mx, 1.41, mz, 0.17, 0.05, '#ffffff', {sides: 10})
  s.cylinder(mx, 1.42, mz, 0.075, 0.26, mur, {sides: 8})
  s.as({neon: 0.9}, q => q.cylinder(mx, 1.5, mz, 0.079, 0.08, '#ffe6a8', {sides: 8}))
  s.as({gloss: 0.5}, q =>
    q.lathe(
      mx,
      1.68,
      mz,
      [
        [0.11, 0],
        [0.08, 0.1],
        [0.02, 0.3],
        [0, 0.32]
      ],
      kopula,
      10
    )
  )
  polksiezyc(s, mx, 1.99, mz, 0.05)
  // Fontanna do obmycia: woda w ośmiokącie i obracająca się kaskada
  const [ox, oz] = [-0.46, 0.62]
  s.cylinder(ox, 0, oz, 0.26, 0.1, '#ffffff', {sides: 8, top: '#cfc6b4'})
  s.as({gloss: 0.9, season: 'czysty'}, q => q.cylinder(ox, 0.06, oz, 0.215, 0.05, '#5fc0d8', {sides: 8}))
  s.cylinder(ox, 0.1, oz, 0.035, 0.17, '#ffffff', {sides: 7})
  s.lathe(
    ox,
    0.25,
    oz,
    [
      [0.03, 0],
      [0.11, 0.035],
      [0.1, 0.045],
      [0, 0.03]
    ],
    '#ffffff',
    9
  )
  const woda = new Shape().look({season: 'czysty', neon: 0.12})
  for (let i = 0; i < 6; i++) {
    const t = (i / 6) * TAU
    woda.tube(
      [
        [Math.cos(t) * 0.03, 0.05, Math.sin(t) * 0.03],
        [Math.cos(t) * 0.1, 0.07, Math.sin(t) * 0.1],
        [Math.cos(t) * 0.17, -0.17, Math.sin(t) * 0.17]
      ],
      0.009,
      '#c6eefa',
      {sides: 4}
    )
  }
  spin(s, {shape: woda, x: ox, y: 0.28, z: oz, axis: 'y', spins: 48})
  // Buty: równo, parami, kolorami
  s.box(0.38, 0, 0.42, 0.42, 0.05, 0.12, '#c9a878')
  for (let i = 0; i < 8; i++)
    for (const m of [-0.009, 0.009])
      s.box(0.2 + i * 0.05 + m, 0.05, 0.42, 0.014, 0.02, 0.045, nth(['#7a3a2a', '#2f4f7a', '#33363f', '#c9a03c'], i))
  patch(s, 0, 0.6, 0.3, 0.44, '#a83a48', 1)
  patch(s, 0, 0.6, 0.22, 0.36, wzor, 2)
  for (const [i, [a, b, t]] of (
    [
      [-0.04, 0.5, Math.PI],
      [0.08, 0.66, Math.PI],
      [-0.72, 0.58, 1.5],
      [0.36, 0.6, -2]
    ] as const
  ).entries())
    ktos(s, a, b, i * 2 + v, {h: 0.27, turn: t, color: i < 2 ? '#f6f2e6' : undefined})
  for (const [x, pz, k] of [
    [-0.84, 0.1, 1],
    [0.8, 0.72, 2],
    [-0.84, -0.78, 3]
  ] as const)
    tree(s, x, pz, 0.8, k, 'topola')
  flowers(s, 0.42, 0.86, 0.36, 0.12, 5, ['#d8453a', '#e98fa8', '#ffffff'])
  lamp(s, 0.22, 0.88, 0.5, 0.7)
  return shine(shine(s, 0, 0.45, 1.3, '#ffe2a8', 1), ox, oz, 0.8, '#a8ecff', 0.6)
})

/** Złoty półksiężyc na szpicy */
function polksiezyc(s: Shape, x: number, y: number, z: number, r: number): void {
  s.box(x, y, z, 0.014, r * 1.2, 0.014, ZLOTO)
  const [cy, n] = [y + r * 2, 9]
  for (const back of [0, Math.PI]) {
    const w = wall(x, z + (back ? -0.008 : 0.008), back)
    const m = back ? -1 : 1
    for (let i = 0; i < n; i++) {
      const at = (k: number): [[number, number], [number, number]] => {
        const t = Math.PI / 2 + 0.5 + (k / n) * (TAU - 1)
        const g = Math.sin((k / n) * Math.PI) * 0.42
        return [
          [m * Math.cos(t) * r, cy + Math.sin(t) * r],
          [m * Math.cos(t) * r * (1 - g), cy + Math.sin(t) * r * (1 - g)]
        ]
      }
      const [[a, b], [c, d]] = [at(i), at(i + 1)]
      const p = [a, c, d, b].map(([u, h]) => [w.x + u * Math.cos(back), h, w.z] as Vec)
      if (m > 0) s.quad(p[0]!, p[1]!, p[2]!, p[3]!, ZLOTO)
      else s.quad(p[3]!, p[2]!, p[1]!, p[0]!, ZLOTO)
    }
  }
}

/** Cicha pagoda: pięć dachów, staw z karpiami, które pływają w kółko i nigdzie się nie spieszą */
export const pagodamiejska = variants(2, v => {
  const s = new Shape()
  const [slup, dach] = v ? (['#8a3a34', '#3f6f68'] as const) : (['#b8402f', '#4a5568'] as const)
  lawn(s, 0, 0, 1.99, 1.99)
  const [x, z] = [-0.24, -0.26]
  s.box(x, 0, z, 1.06, 0.12, 1.06, '#b0a998', {top: '#cfc7b4'})
  let y = 0.12
  for (let i = 0; i < 5; i++) {
    const w = 0.62 - i * 0.085
    const h = 0.27 - i * 0.012
    shell(s, x, y, z, w, h, w, '#f4ead2')
    for (const k of [0, 1, 2, 3] as const) {
      const q = wallOf(x, z, w, w, k, y)
      for (const m of [-1, -0.36, 0.36, 1]) slab(s, q, m * (w / 2 - 0.018), 0, 0.034, h, 0.016, slup, {bottom: false})
      slab(s, q, 0, h - 0.04, w + 0.03, 0.04, 0.03, slup)
      s.as({season: 'czysty', neon: 0.3}, g => plate(g, q, 0, i ? 0.05 : 0.0, w * 0.26, i ? 0.12 : 0.2, i ? '#ffdf9a' : '#5a2f24', 0.008))
    }
    swoop(s, x, y + h - 0.01, z, w, w, 0.12, dach, {
      over: 0.2,
      lift: 0.07,
      ridge: 0,
      rim: '#d9b24a',
      under: '#7a3a2c',
      steps: 3,
      flat: 0.62
    })
    y += h + 0.085
  }
  s.as({gloss: 0.7}, q => {
    q.box(x, y - 0.02, z, 0.026, 0.42, 0.026, ZLOTO)
    for (let i = 0; i < 5; i++) q.cylinder(x, y + 0.06 + i * 0.055, z, 0.056 - i * 0.007, 0.016, ZLOTO, {sides: 8})
  })
  // Brama torii, ścieżka z kamieni i lampiony
  const [bx, bz] = [0.02, 0.8]
  for (const m of [-0.2, 0.2]) s.cylinder(bx + m, 0, bz, 0.026, 0.5, slup, {sides: 7})
  s.box(bx, 0.38, bz, 0.46, 0.035, 0.035, slup, {bottom: true}).box(bx, 0.5, bz, 0.56, 0.05, 0.06, slup, {bottom: true, top: '#33363f'})
  for (const m of [-1, 1]) s.box(bx + m * 0.29, 0.52, bz, 0.05, 0.045, 0.06, slup, {bottom: true, top: '#33363f'})
  for (let i = 0; i < 5; i++) placka(s, 0.0 - i * 0.05 + (i % 2) * 0.05, 0.66 - i * 0.1, 0.05, '#c4beb0', {n: 7})
  for (const [a, b] of [
    [-0.28, 0.44],
    [0.2, 0.36]
  ] as const) {
    s.box(a, 0, b, 0.07, 0.16, 0.07, '#a8a294', {taper: 0.7}).box(a, 0.24, b, 0.15, 0.035, 0.15, '#a8a294', {bottom: true, taper: 0.5})
    s.as({neon: 0.9}, q => q.box(a, 0.16, b, 0.075, 0.08, 0.075, '#ffd98a'))
  }
  // Staw z mostkiem i karpiami
  const [px, pz] = [0.62, 0.3]
  s.as({season: 'zwykly'}, q => q.cylinder(px, 0, pz, 0.35, 0.035, '#a8a294', {sides: 11}))
  s.as({gloss: 0.92, season: 'czysty'}, q => q.cylinder(px, 0.01, pz, 0.31, 0.03, '#3f8f9f', {sides: 11}))
  const karpie = new Shape().look({season: 'czysty'})
  for (let i = 0; i < 4; i++) {
    const t = i * 1.7
    const r = 0.13 + (i % 2) * 0.1
    karpie.add(
      new Shape()
        .box(0, 0, 0, 0.034, 0.012, 0.1, nth(['#f07a2a', '#ffffff', '#f0b02a', '#cf3a2e'], i), {taperZ: 0.7})
        .box(0, 0.002, 0.065, 0.05, 0.006, 0.04, nth(['#f0a05a', '#f07a2a', '#fff2d0', '#ffffff'], i)),
      Math.cos(t) * r,
      0,
      -Math.sin(t) * r,
      t
    )
  }
  spin(s, {shape: karpie, x: px, y: 0.042, z: pz, axis: 'y', spins: 24})
  s.tube(
    Array.from({length: 7}, (_, i): Vec => [px - 0.4 + (i / 6) * 0.8, 0.04 + Math.sin((i / 6) * Math.PI) * 0.12, pz - 0.02]),
    0.05,
    slup,
    {sides: 4}
  )
  s.as({season: 'lisc'}, q => {
    for (const [a, b] of [
      [0.16, 0.16],
      [-0.14, 0.2],
      [0.05, -0.24]
    ] as const)
      q.cylinder(px + a, 0.04, pz + b, 0.05, 0.006, '#5f9a4a', {sides: 7})
  })
  s.as({season: 'kwiat'}, q => q.ico(px + 0.16, 0.06, pz + 0.16, 0.024, '#f4a8c4'))
  // Kwitnąca wiśnia, bambus i mnich, który zamiata od wschodu
  for (const [a, b, h] of [
    [0.72, -0.66, 0.9],
    [-0.82, 0.62, 0.72]
  ] as const) {
    s.tube(
      [
        [a, 0, b],
        [a + 0.04, h * 0.32, b],
        [a - 0.03, h * 0.55, b + 0.03]
      ],
      0.04,
      '#5a3a30',
      {sides: 5, r2: 0.02}
    )
    s.as({season: 'lisc', sway: 0.35}, q =>
      q
        .ico(a, h * 0.72, b, 0.24 * h, ['#f4b0c8', '#f9c8d8', '#ee9ab8'], {seed: 4, jag: 0.14, squash: 0.8})
        .ico(a + 0.16 * h, h * 0.56, b + 0.06, 0.15 * h, '#f7bcd0', {seed: 7, jag: 0.14})
        .ico(a - 0.15 * h, h * 0.6, b - 0.05, 0.15 * h, '#f2a6c0', {seed: 2, jag: 0.14})
    )
  }
  s.as({season: 'igly', sway: 0.4}, q => {
    for (let i = 0; i < 7; i++)
      q.cylinder(-0.86 + (i % 3) * 0.05, 0, -0.84 + i * 0.05, 0.012, 0.6 + (i % 4) * 0.1, i % 2 ? '#7fae4a' : '#6a9a3f', {sides: 4})
  })
  ktos(s, 0.3, 0.62, 3, {h: 0.27, color: '#e08a2a', turn: 0.8})
  s.tube(
    [
      [0.36, 0.2, 0.66],
      [0.42, 0.02, 0.74]
    ],
    0.008,
    T.drewno,
    {sides: 3}
  ).box(0.425, 0.012, 0.745, 0.06, 0.035, 0.03, '#d9b27a')
  ktos(s, 0.02, 0.94, 1 + v, {h: 0.27, turn: Math.PI})
  ktos(s, -0.42, 0.5, 5 + v, {h: 0.21, turn: Math.PI, color: '#c9574b'})
  return shine(shine(s, 0, 0.45, 1.2, '#ffcf80', 0.9), px, pz, 0.8, '#8ae0d8', 0.4)
})

/** Świątynia hinduska: trzy wieże w rzeźbach, girlandy z aksamitek i słoń, który ma tu swoje miejsce */
export const mandir = variants(2, v => {
  const s = new Shape()
  const kamien = v ? '#e8b888' : '#f2e2c4'
  const akcent = v ? '#cf5a3a' : '#e08a3a'
  paving(s, 0, 0, 1.99, 1.99, 0.33, '#dccbb0')
  const z = -0.3
  s.box(0, 0, z, 1.44, 0.14, 1.2, shade(kamien, 0.82)).box(0, 0.14, z, 1.34, 0.08, 1.1, kamien)
  // Shikhara: wieża z pierścieni, każdy trochę węższy
  const wieza = (x: number, pz: number, w: number, n: number): void => {
    let y = 0.22
    s.box(x, y, pz, w, w * 0.9, w, kamien)
    for (const k of [0, 1, 2, 3] as const) {
      const q = wallOf(x, pz, w, w, k, y)
      arch(s, q, 0, 0.02, w * 0.36, w * 0.62, k ? '#7a4a30' : '#5a3424', {kind: 'ostry', frame: akcent, edge: 0.02, glow: 0.4})
      for (const m of [-1, 1]) slab(s, q, m * w * 0.4, 0, w * 0.13, w * 0.86, 0.02, shade(kamien, 1.05), {bottom: false})
    }
    y += w * 0.9
    s.box(x, y, pz, w * 1.12, 0.035, w * 1.12, akcent, {bottom: true})
    y += 0.035
    for (let i = 0; i < n; i++) {
      const t = i / n
      const g = w * (1 - 0.72 * t ** 1.5)
      s.box(x, y, pz, g, 0.085, g, i % 2 ? shade(kamien, 0.94) : kamien, {taper: 0.94})
      for (const k of [0, 1, 2, 3] as const)
        slab(s, wallOf(x, pz, g, g, k), 0, y, g * 0.36, 0.085, 0.022, shade(kamien, 1.07), {bottom: false})
      y += 0.085
    }
    s.as({gloss: 0.6}, q =>
      q.lathe(
        x,
        y - 0.01,
        pz,
        [
          [w * 0.2, 0],
          [w * 0.24, 0.03],
          [w * 0.16, 0.06],
          [w * 0.05, 0.09],
          [w * 0.1, 0.13],
          [0, 0.2]
        ],
        [akcent, akcent, ZLOTO, ZLOTO, ZLOTO],
        10
      )
    )
    s.box(x, y + 0.17, pz, 0.012, 0.2, 0.012, T.drewnoC)
    s.as({sway: 0.7, season: 'czysty'}, q => {
      q.tri([x, y + 0.36, pz], [x, y + 0.25, pz], [x + 0.17, y + 0.3, pz], '#f07a2a').tri(
        [x + 0.17, y + 0.3, pz],
        [x, y + 0.25, pz],
        [x, y + 0.36, pz],
        '#f07a2a'
      )
    })
  }
  wieza(0, z - 0.14, 0.56, 11)
  wieza(-0.48, z - 0.02, 0.32, 6)
  wieza(0.48, z - 0.02, 0.32, 6)
  // Mandapa: kolumnada z kopułą
  for (const a of [-0.25, 0.25]) for (const b of [0.3, 0.56]) column(s, a, 0.22, z + b, 0.034, 0.36, shade(kamien, 1.04), {sides: 8})
  s.box(0, 0.58, z + 0.43, 0.64, 0.06, 0.42, akcent, {bottom: true, top: kamien})
  dome(s, 0, 0.64, z + 0.43, 0.2, 0.2, kamien, {sides: 12, rib: akcent, ball: ZLOTO, tip: 0.08})
  for (let i = 0; i < 4; i++) s.box(0, 0, z + 0.64 + (3 - i) * 0.055, 0.5, 0.055 * (i + 1), 0.08, shade(kamien, 0.86 + i * 0.03))
  // Girlandy z aksamitek
  s.as({season: 'kwiat'}, q => {
    for (let i = 0; i < 13; i++) {
      const t = i / 12
      q.ico(-0.27 + t * 0.54, 0.54 - Math.abs(Math.sin(t * Math.PI * 3)) * 0.07, z + 0.65, 0.022, i % 2 ? '#f0a01a' : '#e5622c')
    }
  })
  for (const m of [-1, 1]) {
    s.cylinder(m * 0.36, 0, 0.5, 0.05, 0.1, ZLOTO, {sides: 7, r2: 0.03})
    s.as({neon: 1}, q =>
      q.lathe(
        m * 0.36,
        0.1,
        0.5,
        [
          [0.018, 0],
          [0.024, 0.02],
          [0, 0.07]
        ],
        '#ffb83a',
        5
      )
    )
  }
  // Słoń w czapraku, ogonem do ściany, trąbą do gości
  const [ex, ez] = [-0.68, 0.62]
  const szary = '#9a9ba4'
  s.box(ex, 0.13, ez, 0.2, 0.2, 0.32, szary, {taper: 0.9, bottom: true})
  for (const a of [-0.06, 0.06]) for (const b of [-0.1, 0.1]) s.box(ex + a, 0, ez + b, 0.065, 0.14, 0.065, shade(szary, 0.92))
  s.box(ex, 0.2, ez + 0.21, 0.15, 0.16, 0.13, szary, {bottom: true})
  for (const m of [-1, 1])
    s.box(ex + m * 0.105, 0.21, ez + 0.19, 0.075, 0.13, 0.02, shade(szary, 1.1), {bottom: true})
      .box(ex + m * 0.05, 0.17, ez + 0.3, 0.014, 0.02, 0.07, '#f7f2e6', {bottom: true})
      .box(ex + m * 0.045, 0.3, ez + 0.277, 0.018, 0.022, 0.008, T.czern)
  s.tube(
    [
      [ex, 0.26, ez + 0.27],
      [ex, 0.16, ez + 0.33],
      [ex, 0.06, ez + 0.32],
      [ex, 0.05, ez + 0.38]
    ],
    0.032,
    szary,
    {sides: 6, r2: 0.02}
  )
  s.box(ex, 0.31, ez - 0.02, 0.22, 0.03, 0.22, akcent, {bottom: true}).box(ex, 0.34, ez - 0.02, 0.13, 0.03, 0.14, ZLOTO)
  for (const m of [-1, 1]) plate(s, wall(ex + m * 0.107, ez - 0.02, (m * Math.PI) / 2), 0, 0.2, 0.2, 0.12, akcent, 0.004)
  // Koło barw: rangoli z proszków, które rysuje się od rana
  const [rx, rz] = [0.5, 0.72]
  for (const [i, c] of ['#cf3a6a', '#f0b82a', '#3f8fb0', '#f4f0e6', '#e5622c'].entries())
    placka(s, rx, rz, 0.24 - i * 0.045, c, {n: 12, y: 0.0162 + i * 0.0008})
  const wiatraczek = new Shape().look({season: 'czysty'})
  for (let i = 0; i < 8; i++) {
    const t = (i / 8) * TAU
    wiatraczek.ico(Math.cos(t) * 0.27, 0, Math.sin(t) * 0.27, 0.018, i % 2 ? '#f0a01a' : '#ffffff')
  }
  spin(s, {shape: wiatraczek, x: rx, y: 0.03, z: rz, axis: 'y', spins: 20})
  for (const [i, [a, b, t]] of (
    [
      [0.02, 0.76, Math.PI],
      [0.14, 0.82, Math.PI],
      [-0.4, 0.8, -1.1],
      [0.78, 0.6, -1.8]
    ] as const
  ).entries())
    ktos(s, a, b, i, {h: 0.27, turn: t, color: nth(['#e08a2a', '#cf3a6a', '#3f8f8a', '#f0c02a'], i + v)})
  tree(s, 0.86, -0.82, 0.6, 3)
  bush(s, -0.88, -0.84, 0.09, 4)
  flowers(s, 0.16, 0.94, 0.4, 0.08, 1, ['#f0a01a', '#e5622c'])
  return shine(shine(s, 0, 0.45, 1.3, '#ffc870', 1), 0, z, 1.5, '#ffd9a0', 0.4)
})

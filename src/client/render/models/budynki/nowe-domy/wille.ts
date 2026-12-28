import type {Random} from '../../../../../shared/random.ts'
import {Shape, shade, type Vec} from '../../../kit.ts'
import {
  ac,
  balcony,
  bench,
  chimney,
  door,
  dormer,
  fence,
  fenced,
  figure,
  flagpole,
  flatRoof,
  flowers,
  gableRoof,
  glass,
  globe,
  hedge,
  hipRoof,
  lawn,
  neon,
  nth,
  type Pane,
  pane,
  panes,
  parasol,
  parked,
  patch,
  paving,
  plate,
  pool,
  shell,
  shine,
  slab,
  spire,
  spread,
  T,
  thuja,
  tree,
  wall,
  wallOf
} from '../../miasto/klocki.ts'
import {beam, stick, turned} from '../../tools.ts'
import {attyka, krag, lukowe, odmiany, palma, prostokat, schodki} from '../czesci.ts'
import {czesc, gwiazda, moneta, okragla, serce, smuzka, wycinanka} from '../uslugi/klocki.ts'

// Wille, pałace i zamki: dla tych, którzy się dorobili, i dla tych, którzy tak mówią. Front na +Z.

const {PI, cos, sin} = Math
const TAU = PI * 2

/** Tralki schodów i tarasów na odcinku wzdłuż X */
function tralki(s: Shape, x0: number, x1: number, z: number, y: number, color: string, h = 0.12, step = 0.07): Shape {
  const n = Math.max(1, Math.round((x1 - x0) / step))
  for (let i = 0; i <= n; i++) s.box(x0 + ((x1 - x0) * i) / n, y, z, 0.02, h, 0.02, color)
  return s.box((x0 + x1) / 2, y + h, z, x1 - x0 + 0.03, 0.02, 0.035, color, {bottom: true})
}

/** Lew z kamienia, trochę obrażony */
function lew(s: Shape, x: number, z: number, turn: number, color = '#f2eee4', y = 0, k = 1): Shape {
  const q = new Shape()
  q.box(0, 0, 0, 0.13, 0.1, 0.17, '#cfcabd')
  q.box(0, 0.1, -0.03, 0.08, 0.1, 0.09, color).box(0, 0.1, 0.02, 0.075, 0.13, 0.05, color)
  q.ico(0, 0.25, 0.025, 0.06, shade(color, 0.9), {jag: 0.12, seed: 3})
    .box(0, 0.225, 0.075, 0.05, 0.05, 0.035, color, {bottom: true})
    .box(0, 0.255, 0.094, 0.022, 0.014, 0.008, '#8a7a6a')
  for (const m of [-0.025, 0.025]) q.box(m, 0.1, 0.06, 0.022, 0.035, 0.05, color)
  return s.add(q, x, y, z, turn, k)
}

/** Gargamel: każda wieżyczka z innego katalogu, a łuki kupione na promocji */
export const gargamel = odmiany(2, (s, v, random) => {
  const [mur, dach, det] = v ? ['#ef9a7a', '#3f7a5a', '#f7e08a'] : ['#f0a0b8', '#6a4a9a', '#8ae0d0']
  lawn(s, 0, 0, 1.99, 1.99, '#8ab04a')
  patch(s, 0, 0.66, 0.5, 0.66, '#d8b8a8', 1)
  const biel = '#fbf6ea'
  const [w, d, h, z] = [1.1, 0.86, 1.02, -0.3]
  shell(s, 0, 0, z, w, h, d, mur)
  const f = wallOf(0, z, w, d, 0)
  // Pas boazerii z kamyków, bo zostało z piwnicy
  s.box(0, 0, z, w + 0.03, 0.16, d + 0.03, '#a89a84')
  for (let i = 0; i < 16; i++)
    plate(
      s,
      wallOf(0, z, w + 0.03, d + 0.03, 0),
      -0.5 + (i % 8) * 0.143,
      0.02 + Math.floor(i / 8) * 0.07,
      0.1,
      0.05,
      nth(['#c9b898', '#8f8270', '#b8a488'], i),
      0.004
    )
  // Wykusz łukowy obok okna wąskiego obok okrągłego
  lukowe(s, f, -0.36, 0.24, 0.22, 0.22, biel, random, 1)
  pane(s, f, 0.38, 0.2, 0.1, 0.32, random, {frame: det, lit: 1})
  krag(s, f, 0.38, 0.76, 0.09, biel, 0.006, 0, 12)
  s.as({season: 'czysty'}, q => krag(q, f, 0.38, 0.76, 0.068, '#8fb8c8', 0.011, 1, 12))
  pane(s, f, -0.36, 0.64, 0.26, 0.24, random, {frame: '#7a4e2c', bars: [2, 1], lit: 1, shutters: '#7a4e2c'})
  // Portyk na cztery kolumny, każda w innym porządku
  for (const [i, x] of [-0.21, -0.075, 0.075, 0.21].entries()) {
    s.cylinder(x, 0.08, z + d / 2 + 0.2, 0.038, 0.8, biel, {sides: i % 2 ? 6 : 10, r2: i === 2 ? 0.045 : 0.03})
    s.box(x, 0.05, z + d / 2 + 0.2, 0.1, 0.05, 0.1, nth([biel, det, '#f3bb34', biel], i)).box(
      x,
      0.86,
      z + d / 2 + 0.2,
      0.1,
      0.05,
      0.1,
      nth(['#f3bb34', biel, det, '#f3bb34'], i),
      {bottom: true}
    )
  }
  s.box(0, 0, z + d / 2 + 0.14, 0.62, 0.06, 0.34, '#dcd6c8')
  s.box(0, 0.9, z + d / 2 + 0.12, 0.58, 0.07, 0.26, biel, {bottom: true})
  gableRoof(s, 0, 0.97, z + d / 2 + 0.12, 0.58, 0.22, 0.26, dach, {along: 'z', wall: det, eave: 0.03, verge: 0.02})
  s.add(turned(moneta(0.055, 'ZŁ'), 0), 0, 1.06, z + d / 2 + 0.27)
  door(s, f, 0, '#7a3f1f', {wide: 0.3, h: 0.5, y: 0.06, frame: '#f3bb34', step: false})
  tralki(s, -0.27, 0.27, z + d / 2 + 0.24, 0.97, biel, 0.07)
  for (const k of [1, 3] as const) {
    const q = wallOf(0, z, w, d, k)
    lukowe(s, q, -0.2, 0.24, 0.16, 0.2, biel, random)
    pane(s, q, 0.2, 0.24, 0.2, 0.2, random, {frame: det})
    pane(s, q, 0, 0.66, 0.3, 0.2, random, {frame: '#7a4e2c', bars: [2, 0]})
  }
  panes(s, wallOf(0, z, w, d, 2), [-0.3, 0.3], [0.24, 0.66], 0.2, 0.22, random, {frame: biel})
  hipRoof(s, 0, h, z, w, 0.5, d, dach, 0.3, 0.08)
  dormer(s, -0.2, h + 0.06, z + d / 2 - 0.1, 0.24, 0.2, 0.3, det, '#d8742a', random)
  chimney(s, 0.12, h + 0.3, z - 0.1, 0.36, '#c9743a', 0.13)
  // Trzy wieżyczki: okrągła, kwadratowa i ta trzecia
  s.cylinder(-0.6, 0, z + d / 2 - 0.1, 0.19, 1.42, shade(mur, 1.1), {sides: 12})
  for (const y of [0.5, 0.98, 1.4]) s.cylinder(-0.6, y, z + d / 2 - 0.1, 0.205, 0.04, biel, {sides: 12})
  for (const t of [-0.8, 0, 0.8])
    for (const y of [0.2, 0.62, 1.1]) pane(s, okragla(-0.6, z + d / 2 - 0.1, 0.187, t), 0, y, 0.08, 0.2, random, {frame: biel, lit: 0.9})
  spire(s, -0.6, 1.44, z + d / 2 - 0.1, 0.26, 0.66, dach, 12, '#f3bb34')
  s.box(0.62, 0, z + 0.1, 0.32, 1.2, 0.36, det)
  for (const y of [0.24, 0.7]) pane(s, wall(0.62, z + 0.28, 0), 0, y, 0.16, 0.26, random, {frame: biel, lit: 1})
  pane(s, wall(0.78, z + 0.1, PI / 2), 0, 0.7, 0.16, 0.26, random, {frame: biel})
  for (let i = 0; i < 4; i++) for (const k of [-0.15, 0.15]) s.box(0.62 - 0.13 + i * 0.087, 1.2, z + 0.1 + k, 0.05, 0.08, 0.05, det)
  s.cylinder(0.62, 1.2, z + 0.1, 0.1, 0.2, biel, {sides: 8})
  s.as({season: 'odsniezany', gloss: 0.7}, q =>
    q.lathe(
      0.62,
      1.4,
      z + 0.1,
      [
        [0.12, 0],
        [0.16, 0.08],
        [0.13, 0.18],
        [0.03, 0.26],
        [0, 0.34]
      ],
      ['#f3bb34', '#ffd05a', '#f3bb34', '#e0a22c'],
      10
    )
  )
  // Orzeł, lwy, fontanna z delfinem i brama z kutych słoneczników
  const o = czesc({gloss: 0.6})
  o.ico(0, 0.08, 0, 0.06, '#f3bb34', {squash: 1.3}).ico(0, 0.18, 0.02, 0.035, '#f3bb34')
  for (const m of [-1, 1])
    o.tri([0, 0.12, 0], [m * 0.2, 0.22, 0], [m * 0.13, 0.05, 0], '#e8a92c').tri(
      [m * 0.2, 0.22, 0],
      [0, 0.12, 0],
      [m * 0.13, 0.05, 0],
      '#e8a92c'
    )
  s.add(o, 0, h + 0.5, z + 0.02, 0, 1.3)
  lew(s, -0.3, 0.42, 0.2)
  lew(s, 0.3, 0.42, -0.2)
  s.cylinder(0.58, 0, 0.52, 0.2, 0.07, biel, {sides: 12, top: '#5fc0d8'}).cylinder(0.58, 0.07, 0.52, 0.035, 0.12, biel, {sides: 7})
  s.add(
    turned(
      new Shape().look({season: 'odsniezany', gloss: 0.6}).lathe(
        0,
        0,
        0,
        [
          [0, 0],
          [0.04, 0.05],
          [0.045, 0.13],
          [0.02, 0.22],
          [0, 0.24]
        ],
        ['#6f9ab0', '#7fb0c8', '#7fb0c8', '#6f9ab0'],
        7
      ),
      0,
      0,
      0.5
    ),
    0.6,
    0.17,
    0.52
  )
  for (const x of [-0.78, -0.5]) {
    s.box(x, 0, 0.6, 0.12, 0.1, 0.12, det, {top: '#6b4a33'})
    thuja(s, x, 0.6, 0.42, v)
  }
  parked(s, -0.64, 0.8, PI / 2, 3)
  for (const [x0, x1] of [
    [-0.95, -0.3],
    [0.3, 0.95]
  ] as const) {
    tralki(s, x0, x1, 0.95, 0.06, biel, 0.13, 0.08)
    s.box((x0 + x1) / 2, 0, 0.95, x1 - x0 + 0.03, 0.06, 0.05, '#dcd6c8')
  }
  for (const x of [-0.27, 0.27]) s.box(x, 0, 0.95, 0.08, 0.34, 0.08, biel).ico(x, 0.39, 0.95, 0.05, '#f3bb34', {detail: 1})
  figure(s, 0.08, 0.7, 0.35, '#6a3f8a', {hair: '#33343c'})
  tree(s, 0.82, -0.8, 0.7, v)
  shine(s, 0, 0.4, 1.4, '#ffd8a0', 0.9)
  shine(s, 0.58, 0.52, 0.8, '#a8e0ff', 0.6)
})

/** Riad: mur bez okien, a za murem basen, mozaika i cytrusy */
export const riad = odmiany(2, (s, v, random) => {
  const [mur, zel, akc] = v ? ['#d88a6a', '#2f7a86', '#f0c04a'] : ['#e2b07a', '#2f6fa8', '#d8543a']
  s.as({season: 'odsniezany'}, q => q.box(0, 0, 0, 1.99, 0.02, 1.99, '#d8c49a'))
  // Cztery skrzydła wokół dziedzińca
  const [R, G, h] = [0.86, 0.36, 0.6]
  const z0 = -0.12
  const skrzydlo = (x: number, z: number, w: number, d: number, hh: number): void => {
    shell(s, x, 0.02, z, w, hh, d, mur, shade(mur, 0.93))
    flatRoof(s, x, hh + 0.02, z, w, d, shade(mur, 1.06), {h: 0.1, floor: '#e8d4a8'})
  }
  skrzydlo(0, z0 - (R - G / 2 + 0.0) + 0.0, R * 2, G, h + 0.12)
  skrzydlo(-(R - G / 2), z0 + 0.0, G, (R - G) * 2, h)
  skrzydlo(R - G / 2, z0, G, (R - G) * 2, h)
  skrzydlo(0, z0 + (R - G / 2), R * 2, G, h - 0.18)
  // Ząbki na narożnikach
  for (const x of [-0.8, 0.8])
    for (const k of [-0.8, 0.8])
      for (let i = 0; i < 2; i++) s.box(x, h + (k > 0 ? -0.07 : 0.21) + i * 0.05, z0 + k, 0.11 - i * 0.05, 0.05, 0.11 - i * 0.05, '#f4ead0')
  // Brama w podkowę z mozaiką
  const f = wall(0, z0 + R, 0, 0.02)
  slab(s, f, 0, 0, 0.62, 0.68, 0.04, '#f4ead0', {bottom: false})
  const g = wall(0, z0 + R + 0.04, 0, 0.02)
  for (let i = 0; i < 10; i++)
    for (const y of [0.56, 0.61]) plate(s, g, -0.27 + i * 0.06, y, 0.045, 0.04, (i + (y > 0.6 ? 1 : 0)) % 2 ? zel : akc, 0.004)
  krag(s, g, 0, 0.34, 0.19, zel, 0.005, 0, 16)
  plate(s, g, 0, 0, 0.3, 0.3, zel, 0.005)
  krag(s, g, 0, 0.33, 0.155, '#6b3f22', 0.01, 0, 16)
  plate(s, g, 0, 0, 0.24, 0.3, '#6b3f22', 0.01)
  for (let i = 0; i < 9; i++)
    s.as({gloss: 0.7}, q => plate(q, g, -0.08 + (i % 3) * 0.08, 0.07 + Math.floor(i / 3) * 0.1, 0.018, 0.018, '#f3bb34', 0.014))
  neon(s, q => {
    for (const m of [-0.36, 0.36]) q.box(m, 0.46, z0 + R + 0.08, 0.07, 0.1, 0.07, '#ffb04a', {taper: 0.6, bottom: true})
  })
  for (const m of [-0.36, 0.36]) s.box(m, 0.56, z0 + R + 0.06, 0.02, 0.03, 0.08, T.czern)
  for (const x of [-0.6, 0.6]) lukowe(s, f, x, 0.18, 0.08, 0.1, '#f4ead0', random, 1)
  for (const k of [1, 3] as const)
    for (const a of [-0.45, 0, 0.45]) lukowe(s, wallOf(0, z0, R * 2, R * 2, k, 0.02), a, 0.26, 0.09, 0.12, '#f4ead0', random, 0.8)
  panes(s, wallOf(0, z0, R * 2, R * 2, 2, 0.02), [-0.5, 0, 0.5], [0.3], 0.12, 0.2, random, {frame: '#f4ead0'})
  // Dziedziniec: basen, mozaika, drzewka
  const c = R - G
  s.as({season: 'odsniezany'}, q => {
    for (let i = 0; i < 6; i++)
      for (let k = 0; k < 6; k++)
        q.box(
          -c + ((i + 0.5) * c) / 3,
          0.02,
          z0 - c + ((k + 0.5) * c) / 3,
          c / 3 - 0.006,
          0.012,
          c / 3 - 0.006,
          (i + k) % 2 ? '#f4ead0' : zel
        )
  })
  s.box(0, 0.02, z0, 0.44, 0.05, 0.44, '#f4ead0')
  s.as({gloss: 1, season: 'czysty', neon: 0.2}, q => q.box(0, 0.05, z0, 0.36, 0.03, 0.36, '#3fb0c8', {top: '#4fc0d4'}))
  s.cylinder(0, 0.05, z0, 0.03, 0.16, '#f4ead0', {sides: 7}).cylinder(0, 0.2, z0, 0.05, 0.035, '#f4ead0', {
    sides: 9,
    r2: 0.09,
    top: '#4fc0d4'
  })
  for (const [x, k] of [
    [-0.33, -0.33],
    [0.33, -0.33],
    [-0.33, 0.33],
    [0.33, 0.33]
  ] as const) {
    s.cylinder(x, 0.03, z0 + k, 0.02, 0.26, '#7a5a38', {sides: 5})
    s.as({season: 'igly'}, q => q.ico(x, 0.4, z0 + k, 0.12, ['#4f8a45', '#5f9a4f'], {jag: 0.12, seed: 3}))
    for (let i = 0; i < 4; i++) s.ico(x + cos(i * 1.7) * 0.1, 0.38 + (i % 2) * 0.07, z0 + k + sin(i * 1.7) * 0.1, 0.024, '#f08a1c')
  }
  // Życie na dachu: dywany, leżanki, talerz i kot
  const y = h + 0.034
  for (const [x, k, wi, di, kol] of [
    [-0.65, z0 - 0.15, 0.24, 0.36, '#a8344a'],
    [0.65, z0 + 0.2, 0.24, 0.34, zel]
  ] as const)
    s.as({season: 'odsniezany'}, q =>
      q
        .box(x, y, k, wi, 0.012, di, kol)
        .box(x, y, k, wi - 0.06, 0.014, di - 0.06, '#f0c04a')
        .box(x, y, k, wi - 0.1, 0.016, di - 0.1, kol)
    )
  s.box(-0.65, y + 0.01, z0 - 0.22, 0.2, 0.06, 0.1, '#f0c04a').box(-0.65, y + 0.01, z0 - 0.05, 0.05, 0.05, 0.05, '#c98a4b')
  figure(s, -0.65, z0 - 0.21, 0.27, '#f2eee4', {y: y + 0.04, hair: '#c9483a'})
  // Pergola z tkaniną
  for (const x of [0.52, 0.8]) for (const k of [-0.32, -0.02]) s.box(x, y, z0 + k, 0.022, 0.34, 0.022, T.drewno)
  s.quad([0.5, y + 0.34, z0 + 0.0], [0.82, y + 0.34, z0 + 0.0], [0.82, y + 0.34, z0 - 0.34], [0.5, y + 0.34, z0 - 0.34], '#f7efd8').quad(
    [0.82, y + 0.335, z0 + 0.0],
    [0.5, y + 0.335, z0 + 0.0],
    [0.5, y + 0.335, z0 - 0.34],
    [0.82, y + 0.335, z0 - 0.34],
    '#c9bfa0'
  )
  // Wieżyczka z zielonym daszkiem
  s.box(-0.62, h + 0.13, z0 - 0.64, 0.34, 0.42, 0.34, shade(mur, 1.04))
  for (const [w2, a] of [
    [wall(-0.62, z0 - 0.47, 0), 0],
    [wall(-0.45, z0 - 0.64, PI / 2), 0]
  ] as const)
    lukowe(s, w2, a, h + 0.24, 0.14, 0.12, '#f4ead0', random, 1)
  spire(s, -0.62, h + 0.55, z0 - 0.64, 0.29, 0.26, zel, 4, '#f3bb34')
  // Ulica: wielbłąd na parkingu i stragan z przyprawami
  const w = new Shape()
  w.box(0, 0.2, 0, 0.3, 0.13, 0.13, '#c99a5a', {bottom: true})
    .ico(-0.02, 0.36, 0, 0.09, '#c99a5a', {squash: 1.1})
    .tube(
      [
        [0.14, 0.28, 0],
        [0.22, 0.28, 0],
        [0.26, 0.44, 0]
      ],
      0.035,
      '#c99a5a',
      {sides: 6}
    )
    .box(0.3, 0.43, 0, 0.11, 0.055, 0.055, '#c99a5a', {bottom: true})
  for (const x of [-0.11, 0.11]) for (const m of [-0.04, 0.04]) w.box(x, 0, m, 0.028, 0.22, 0.028, '#b0834a')
  w.box(-0.02, 0.33, 0, 0.12, 0.05, 0.15, '#c9483a')
    .box(0.27, 0.485, 0.02, 0.014, 0.025, 0.012, '#b0834a')
    .box(0.27, 0.485, -0.02, 0.014, 0.025, 0.012, '#b0834a')
  s.add(w, -0.62, 0.02, 0.88, 0.15)
  s.box(0.62, 0.02, 0.87, 0.42, 0.12, 0.14, '#8a5a33')
  for (let i = 0; i < 5; i++)
    s.cylinder(0.45 + i * 0.085, 0.14, 0.87, 0.036, 0.055, nth(['#d8742a', '#c9283a', '#f0b41c', '#6f8f3a', '#8a4a2a'], i), {
      sides: 7,
      r2: 0
    })
  figure(s, 0.9, 0.84, 0.33, '#f2eee4', {y: 0.02, hair: '#2f6fa8'})
  figure(s, 0.12, 0.88, 0.33, '#8c6bb8', {y: 0.02})
  palma(s, -0.8, 0.86, 0.6, v)
  shine(s, 0, z0, 1.1, '#8ae8ff', 0.8)
  shine(s, 0, 0.9, 0.9, '#ffb86a', 0.9)
})

/** Willa toskańska: cyprysy, pergola i wuj, który zna cenę oliwy */
export const willatoskanska = odmiany(2, (s, v, random) => {
  const mur = v ? '#e8c48a' : '#dfa878'
  lawn(s, 0, 0, 1.99, 1.99, '#a3b45a')
  patch(s, 0.05, 0.45, 1.5, 0.8, '#d8c49a', 1)
  const kam = '#e8dcc0'
  const okno = {frame: kam, shutters: '#5f7a4a', bars: [1, 1], lit: 0.9} as const
  // Bryła niska, wyższa i wieża gołębnika
  const [z, d] = [-0.38, 0.8]
  shell(s, -0.2, 0, z, 1.1, 0.98, d, mur)
  const f = wallOf(-0.2, z, 1.1, d, 0)
  lukowe(s, f, 0, 0, 0.28, 0.36, kam, random, 1)
  door(s, wall(-0.2, z + d / 2 + 0.012, 0), 0, '#6b4526', {wide: 0.22, h: 0.42, step: false})
  panes(s, f, [-0.36, 0.34], [0.16], 0.17, 0.26, random, okno)
  panes(s, f, [-0.36, 0, 0.34], [0.62], 0.15, 0.22, random, {...okno, flowers: true})
  for (const k of [2, 3] as const) panes(s, wallOf(-0.2, z, 1.1, d, k), [-0.24, 0.24], [0.16, 0.62], 0.15, 0.22, random, okno)
  hipRoof(s, -0.2, 0.98, z, 1.1, 0.34, d, '#c4683f', 0.4, 0.09)
  shell(s, 0.56, 0, z + 0.04, 0.46, 0.56, 0.7, shade(mur, 1.06))
  panes(s, wallOf(0.56, z + 0.04, 0.46, 0.7, 0), [0], [0.16], 0.18, 0.24, random, okno)
  panes(s, wallOf(0.56, z + 0.04, 0.46, 0.7, 1), [-0.16, 0.16], [0.16], 0.15, 0.22, random, okno)
  hipRoof(s, 0.56, 0.56, z + 0.04, 0.46, 0.2, 0.7, '#c4683f', 0, 0.07)
  shell(s, 0.24, 0.6, z - 0.14, 0.4, 0.94, 0.4, shade(mur, 1.04))
  for (const k of [0, 1, 2, 3] as const)
    for (const a of [-0.09, 0.09]) lukowe(s, wallOf(0.24, z - 0.14, 0.4, 0.4, k), a, 1.2, 0.1, 0.14, kam, random, 1)
  hipRoof(s, 0.24, 1.54, z - 0.14, 0.4, 0.2, 0.4, '#c4683f', 0, 0.07)
  chimney(s, -0.5, 1.14, z - 0.1, 0.24, kam, 0.11)
  smuzka(s, -0.5, 1.44, z - 0.1, 0.22, '#f2efe8', 0.02)
  // Pergola z winoroślą nad długim stołem
  for (const x of [-0.6, -0.12, 0.36]) for (const k of [0.24, 0.62]) s.cylinder(x, 0, k, 0.032, 0.5, kam, {sides: 7})
  for (const k of [0.24, 0.62]) s.box(-0.12, 0.5, k, 1.12, 0.03, 0.04, T.drewno, {bottom: true})
  for (let i = 0; i < 8; i++) s.box(-0.62 + i * 0.143, 0.53, 0.43, 0.024, 0.024, 0.52, T.drewno, {bottom: true})
  s.as({season: 'lisc', hue: 8}, q => {
    for (let i = 0; i < 9; i++)
      q.ico(-0.6 + i * 0.12, 0.57, 0.3 + ((i * 5) % 4) * 0.09, 0.09, ['#7fa044', '#6f8f3a', '#8fb04c'], {squash: 0.5, jag: 0.2, seed: i})
  })
  s.box(-0.12, 0.12, 0.43, 0.8, 0.02, 0.15, '#f7f3ea', {bottom: true})
  for (const m of [-0.34, 0.34]) s.box(-0.12 + m, 0, 0.43, 0.03, 0.12, 0.12, T.drewnoC)
  for (const [i, x] of [-0.4, -0.2, 0.0, 0.18].entries())
    for (const m of [-1, 1])
      if ((i + m) % 3)
        figure(s, x, 0.43 + m * 0.14, 0.27, nth(['#d8453a', '#f0bf2a', '#5f9ac0', '#f2eee4', '#6fa53c'], i * 2 + m + 1), {
          y: 0.04,
          hair: nth(['#33343c', '#cfd0cc', '#5a3f2c'], i + m + 1)
        })
  s.as({gloss: 0.6, season: 'czysty'}, q => {
    for (const x of [-0.3, -0.05, 0.14])
      q.cylinder(x, 0.14, 0.43, 0.016, 0.06, '#5a2438', {sides: 5}).cylinder(x + 0.07, 0.14, 0.43, 0.035, 0.012, '#d8a04a', {sides: 7})
  })
  // Cyprysy wzdłuż drogi i Vespa pod murkiem
  for (const [x, k, hh] of [
    [-0.88, 0.8, 0.9],
    [-0.88, 0.34, 1.0],
    [-0.88, -0.12, 1.1],
    [0.9, 0.82, 0.85],
    [0.92, 0.42, 0.95]
  ] as const) {
    s.cylinder(x, 0, k, 0.02, 0.08, T.drewnoC, {sides: 5})
    s.as({season: 'igly'}, q =>
      q.lathe(
        x,
        0.06,
        k,
        [
          [0.03, 0],
          [0.085, hh * 0.22],
          [0.07, hh * 0.6],
          [0, hh]
        ],
        ['#2f5f3a', '#386b42', '#417648'],
        7
      )
    )
  }
  const ves = new Shape().look({season: 'czysty', gloss: 0.5})
  for (const x of [-0.1, 0.1]) ves.barrel(x, 0.045, 0, 0.045, 0.03, '#23242b', {along: 'z', sides: 8, cap: '#c3ccd8'})
  ves
    .box(-0.07, 0.06, 0, 0.13, 0.08, 0.07, '#8fd0c0', {bottom: true})
    .box(0.02, 0.045, 0, 0.1, 0.014, 0.05, '#8fd0c0', {bottom: true})
    .box(0.085, 0.05, 0, 0.02, 0.15, 0.09, '#8fd0c0', {bottom: true})
    .box(-0.06, 0.14, 0, 0.12, 0.02, 0.055, '#6b3f22', {bottom: true})
    .box(0.08, 0.2, 0, 0.014, 0.014, 0.12, '#33343c', {bottom: true})
  s.add(ves, 0.62, 0.01, 0.5, 0.6, 1.2)
  tree(s, 0.72, 0.86, 0.6, v, 'owoc')
  s.box(-0.35, 0, 0.93, 0.9, 0.1, 0.06, '#c9b48c')
  for (const x of [-0.7, -0.2, 0.05])
    s.cylinder(x, 0.1, 0.93, 0.04, 0.07, '#b5593a', {sides: 7, r2: 0.05}).ico(x, 0.2, 0.93, 0.05, '#d8453a', {jag: 0.15})
  shine(s, -0.1, 0.45, 1.3, '#ffcf8a', 0.9)
})

/** Dom w samolocie: salon w klasie biznes, kuchnia w luku */
export const samolotdom = odmiany(2, (s, v, random) => {
  const a = v ? '#2f7a86' : '#d8443a'
  lawn(s, 0, 0, 1.99, 1.99, '#8ab04a')
  patch(s, 0.1, 0.55, 1.2, 0.7, '#c9bda6', 1)
  // Kadłub na podporach wzdłuż X
  const [y, z, r] = [0.52, -0.22, 0.24]
  s.as({season: 'odsniezany', gloss: 0.45}, q => {
    const n = 14
    const prof: [number, number, number][] = [
      [-0.93, 0.02, 0.1],
      [-0.86, 0.06, 0.08],
      [-0.6, 0.17, 0.03],
      [-0.3, r, 0],
      [0.58, r, 0],
      [0.76, 0.2, -0.01],
      [0.88, 0.12, -0.03],
      [0.95, 0.02, -0.05]
    ]
    const p = (i: number, k: number): Vec => {
      const [x, R, dy] = prof[k]!
      const t = (i / n) * TAU
      return [x, y + dy + cos(t) * R, z + sin(t) * R]
    }
    for (let k = 0; k < prof.length - 1; k++)
      for (let i = 0; i < n; i++)
        q.quad(p(i, k), p(i + 1, k), p(i + 1, k + 1), p(i, k + 1), i === 3 || i === 10 ? a : i > 4 && i < 10 ? '#c9ced4' : '#f4f3ee')
    // Skrzydła i statecznik
    const skrz = (m: number): void => {
      const [p0, p1, p2, p3]: Vec[] = [
        [-0.1, y - 0.12, z + m * 0.16],
        [0.26, y - 0.12, z + m * 0.16],
        [0.02, y - 0.04, z + m * 0.74],
        [-0.14, y - 0.04, z + m * 0.74]
      ] as Vec[]
      const [t0, t1, t2, t3] = [p0, p1, p2, p3].map((w): Vec => [w![0], w![1] + 0.03, w![2]]) as [Vec, Vec, Vec, Vec]
      if (m > 0) q.quad(t0, t3, t2, t1, '#e4e6ea').quad(p0!, p1!, p2!, p3!, '#b9bec6')
      else q.quad(t0, t1, t2, t3, '#e4e6ea').quad(p0!, p3!, p2!, p1!, '#b9bec6')
      for (const [u, w, ut, wt] of [
        [p1!, p2!, t1, t2],
        [p2!, p3!, t2, t3],
        [p3!, p0!, t3, t0]
      ] as const)
        q.quad(u, w, wt, ut, a).quad(w, u, ut, wt, a)
    }
    skrz(1)
    q.box(0.08, y - 0.12, z - 0.42, 0.3, 0.03, 0.5, '#e4e6ea', {taperZ: 1, bottom: true})
    q.add(
      wycinanka(
        [
          [-0.93, 0.1],
          [-0.62, 0.17],
          [-0.78, 0.56],
          [-0.92, 0.56]
        ],
        0.035,
        a,
        shade(a, 0.85)
      ),
      0,
      y,
      z
    )
    q.box(-0.84, y + 0.1, z, 0.14, 0.022, 0.56, '#e4e6ea', {bottom: true})
    q.barrel(0.12, y - 0.2, z + 0.46, 0.075, 0.24, a, {sides: 10, cap: '#33343c'})
  })
  // Okna, kokpit i drzwi ze schodkami
  const w = wall(0, z + r + 0.001, 0)
  s.as({season: 'czysty', gloss: 0.7}, q => {
    for (let i = 0; i < 8; i++) if (i !== 5) krag(q, w, -0.26 + i * 0.11, y + 0.04, 0.03, '#ffcf8a', 0.004, random() < 0.85 ? 1 : 0, 8)
    q.quad([0.785, y + 0.02, z + 0.186], [0.89, y - 0.0, z + 0.1], [0.87, y + 0.09, z + 0.08], [0.78, y + 0.13, z + 0.13], '#33506a', 0.6)
    q.quad([0.893, y - 0.0, z + 0.09], [0.893, y - 0.0, z - 0.09], [0.875, y + 0.09, z - 0.07], [0.875, y + 0.09, z + 0.07], '#33506a', 0.6)
  })
  door(s, wall(0.29, z + r + 0.004, 0), 0, a, {wide: 0.13, h: 0.3, y: y - 0.14, frame: '#c3ccd8', step: false})
  for (let i = 0; i < 6; i++) s.box(0.29, i * 0.062, z + r + 0.4 - i * 0.06, 0.18, 0.02, 0.07, '#8f9aa5', {bottom: true})
  for (const m of [-0.09, 0.09]) beam(s, [0.29 + m, 0.16, z + r + 0.42], [0.29 + m, 0.54, z + r + 0.06], 0.014, 0.014, '#5a626f')
  for (const x of [-0.42, 0.02, 0.5])
    for (const m of [-0.13, 0.13]) stick(s, [x + m * 0.4, 0, z + m * 1.3], [x, y - r + 0.04, z + m * 0.4], 0.022, '#5a626f')
  // Taras na skrzydle z leżakiem i parasolem
  tralki(s, -0.12, 0.0, z + 0.72, y - 0.02, '#c3ccd8', 0.1, 0.05)
  parasol(s, -0.02, z + 0.5, 0.17, a, '#f7f3ea', 0.34, y - 0.07)
  figure(s, 0.04, z + 0.44, 0.27, '#f0bf2a', {y: y - 0.05, hair: '#c98a3f'})
  // Ogródek: silnik jako donica, rękaw na wiatr, walizki
  s.cylinder(-0.62, 0, 0.46, 0.15, 0.17, '#c3ccd8', {sides: 12, top: '#6b4a33'}).cylinder(-0.62, 0.0, 0.46, 0.155, 0.03, a, {sides: 12})
  s.as({season: 'kwiat'}, q => {
    for (let i = 0; i < 7; i++)
      q.ico(-0.62 + cos(i * 2.4) * 0.09, 0.2, 0.46 + sin(i * 2.4) * 0.09, 0.045, nth(['#d8453a', '#f0bf2a', '#ef8fa6', '#6fa53c'], i))
  })
  for (const [i, x] of [0.62, 0.72, 0.83].entries())
    s.box(x, 0.0, 0.5 + (i % 2) * 0.05, 0.08, 0.13 - i * 0.02, 0.05, nth(['#8a5a33', a, '#3f6f9a'], i)).box(
      x,
      0.13 - i * 0.02,
      0.5 + (i % 2) * 0.05,
      0.035,
      0.024,
      0.012,
      '#33343c'
    )
  figure(s, 0.02, 0.62, 0.35, '#24406e', {hair: '#24406e'})
  figure(s, 0.52, 0.66, 0.33, a, {hair: '#e8c15a'})
  s.box(-0.86, 0, 0.72, 0.022, 0.6, 0.022, T.stal)
  for (let i = 0; i < 4; i++)
    s.add(
      turned(
        new Shape()
          .look({sway: 0.4})
          .cylinder(0, 0, 0, 0.05 - i * 0.007, 0.08, i % 2 ? '#f7f5ee' : '#e8662a', {sides: 7, r2: 0.043 - i * 0.007}),
        0,
        0,
        -PI / 2 - 0.12
      ),
      -0.85 + i * 0.078,
      0.56 - i * 0.01,
      0.72
    )
  s.as({season: 'odsniezany'}, q => {
    for (let i = 0; i < 6; i++) q.box(-0.55 + i * 0.24, 0.014, 0.88, 0.13, 0.004, 0.03, '#f7f5ee')
  })
  tree(s, -0.8, -0.84, 0.8, v + 3)
  tree(s, 0.84, -0.86, 0.65, v + 5)
  hedge(s, -0.4, -0.94, 0.5, -0.94, 0.14)
  shine(s, 0.2, 0.3, 1.4, '#ffd8a0', 0.9)
})

/** Willa sopocka: weranda z drewnianą koronką i wieżyczka z widokiem na inne wieżyczki */
export const willasopocka = odmiany(2, (s, v, random) => {
  const [mur, bel, dach] = v ? ['#dfe6da', '#4f7a6a', '#7a4a3f'] : ['#f3e6c8', '#8a4a34', '#5a6272']
  lawn(s, 0, 0, 1.99, 1.99, '#8ab04a')
  patch(s, -0.1, 0.74, 0.3, 0.5, T.sciezka, 1)
  const [x, z, w, d, h] = [-0.08, -0.32, 1.2, 0.9, 1.0]
  s.box(x, 0, z, w + 0.05, 0.12, d + 0.05, '#a8927a')
  shell(s, x, 0.1, z, w, h, d, mur)
  const f = wallOf(x, z, w, d, 0, 0.1)
  const okno = {frame: '#fbf8ee', bars: [1, 2], brow: bel, lit: 0.85} as const
  panes(s, f, [-0.44], [0.12, 0.6], 0.18, 0.27, random, okno)
  panes(s, f, [-0.02], [0.6], 0.18, 0.27, random, okno)
  for (const k of [1, 2, 3] as const)
    panes(s, wallOf(x, z, w, d, k, 0.1), k === 2 ? [-0.36, 0, 0.36] : [-0.22, 0.22], [0.12, 0.6], 0.16, 0.26, random, okno)
  // Szkieletowe belki na piętrze
  for (const px of [-0.58, -0.25, 0.14]) slab(s, f, px, 0.5, 0.03, 0.5, 0.014, bel, {bottom: false})
  slab(s, f, 0, 0.5, w, 0.035, 0.02, bel)
  // Weranda ze szprosami w dwóch kolorach
  const [vx, vw, vd] = [0.02, 0.62, 0.3]
  s.box(vx, 0, z + d / 2 + vd / 2, vw + 0.04, 0.12, vd + 0.02, '#a8927a')
  s.as({season: 'czysty', gloss: 0.6}, q => shell(q, vx, 0.12, z + d / 2 + vd / 2, vw - 0.02, 0.4, vd - 0.02, '#cfe4e0'))
  const g = wallOf(vx, z + d / 2 + vd / 2, vw, vd, 0, 0.12)
  for (let i = 0; i <= 6; i++) if (i !== 3) slab(s, g, -vw / 2 + (i * vw) / 6, 0, 0.022, 0.42, 0.014, '#fbf8ee', {bottom: false})
  for (const y of [0, 0.14, 0.32]) slab(s, g, 0, y, vw, y ? 0.014 : 0.03, 0.012, '#fbf8ee')
  for (let i = 0; i < 6; i++)
    s.as({season: 'czysty', gloss: 0.7}, q =>
      plate(q, g, -vw / 2 + ((i + 0.5) * vw) / 6, 0.335, 0.07, 0.07, nth(['#d8543a', '#f0bf2a', '#3f8aa8'], i + v), 0.006, 1)
    )
  for (const k of [1, 3] as const) {
    const q = wallOf(vx, z + d / 2 + vd / 2, vw, vd, k, 0.12)
    for (const a of [-0.13, 0, 0.13]) slab(s, q, a, 0, 0.02, 0.42, 0.012, '#fbf8ee', {bottom: false})
  }
  door(s, g, 0, bel, {wide: 0.17, h: 0.36, step: false})
  schodki(s, wall(vx, z + d / 2 + vd, 0), 0, 0.26, 0.12, 3, '#cfc4b0', 0.06)
  s.box(vx, 0.52, z + d / 2 + vd / 2, vw + 0.08, 0.04, vd + 0.06, '#fbf8ee', {bottom: true})
  tralki(s, vx - vw / 2, vx + vw / 2, z + d / 2 + vd - 0.01, 0.56, '#fbf8ee', 0.1, 0.055)
  figure(s, vx - 0.14, z + d / 2 + 0.17, 0.3, '#ef9fb4', {y: 0.56, hair: '#cfd0cc'})
  parasol(s, vx + 0.12, z + d / 2 + 0.16, 0.13, '#3f8aa8', '#f7f3ea', 0.34, 0.56)
  // Główny dach i szczyt z koronką
  gableRoof(s, x, 0.1 + h, z, w, 0.5, d, dach, {wall: mur, eave: 0.09, verge: 0.08})
  const px = x - 0.36
  shell(s, px, 1.0, z + d / 2 - 0.1, 0.44, 0.16, 0.24, mur)
  gableRoof(s, px, 1.12, z + d / 2 - 0.16, 0.44, 0.34, 0.42, dach, {along: 'z', wall: mur, eave: 0.06, verge: 0.07})
  const sz = wall(px, z + d / 2 + 0.056, 0, 1.12)
  pane(s, sz, 0, 0.03, 0.13, 0.13, random, {frame: '#fbf8ee', lit: 1})
  for (const m of [-1, 1]) for (let i = 0; i < 4; i++) krag(s, sz, m * (0.05 + i * 0.055), 0.255 - i * 0.075, 0.022, '#fbf8ee', 0.02, 0, 6)
  // Wieżyczka na rogu
  const [tx, tz] = [x + w / 2 - 0.02, z + d / 2 - 0.08]
  s.cylinder(tx, 0, tz, 0.22, 1.5, shade(mur, 1.03), {sides: 8, turn: PI / 8})
  for (const y of [0.1, 0.58, 1.08, 1.48]) s.cylinder(tx, y, tz, 0.235, 0.04, y > 1 ? bel : '#fbf8ee', {sides: 8, turn: PI / 8})
  for (const t of [0, PI / 4, PI / 2])
    for (const y of [0.2, 0.68, 1.16])
      pane(s, okragla(tx, tz, 0.204, t), 0, y, 0.1, 0.25, random, {frame: '#fbf8ee', bars: [1, 1], lit: 0.9})
  s.lathe(
    tx,
    1.52,
    tz,
    [
      [0.29, 0],
      [0.2, 0.18],
      [0.06, 0.5],
      [0, 0.6]
    ],
    [dach, shade(dach, 1.12), dach],
    8,
    PI / 8
  )
  s.cylinder(tx, 2.1, tz, 0.009, 0.2, '#d9a93c', {sides: 4}).box(tx + 0.04, 2.22, tz, 0.09, 0.05, 0.008, '#d8443a')
  chimney(s, x - 0.1, 1.42, z - 0.12, 0.3, '#a5563f', 0.12)
  // Ogród: parawan, mewa, hortensje
  for (let i = 0; i < 5; i++) s.box(0.5 + i * 0.09, 0, 0.72, 0.088, 0.17, 0.008, i % 2 ? '#f7f3ea' : '#3f8aa8')
  for (let i = 0; i < 6; i++) s.box(0.455 + i * 0.09, 0, 0.72, 0.012, 0.21, 0.012, T.drewnoJ)
  s.box(0.66, 0, 0.84, 0.24, 0.012, 0.14, '#e8c15a')
  figure(s, 0.6, 0.85, 0.26, '#d8453a', {y: -0.06, hair: '#c98a3f'})
  figure(s, -0.12, 0.74, 0.33, '#5f8fae', {hair: '#5a3f2c'})
  for (const [bx, bz] of [
    [-0.5, 0.3],
    [-0.74, 0.3],
    [0.5, 0.3]
  ] as const)
    s.as({season: 'kwiat'}, q => q.ico(bx, 0.09, bz, 0.11, ['#8fa8e0', '#9c9adc', '#a88fd8'], {jag: 0.12, seed: v + 3}))
  tree(s, -0.8, 0.72, 0.85, v + 2)
  tree(s, 0.82, -0.8, 0.75, v + 4, 'owoc')
  fenced(s, 0, 0, 1.94, 1.94, 'sztachety', '#fbf8ee', [-0.26, 0.06], 0.13)
  shine(s, 0, 0.4, 1.3, '#ffd090', 1)
})

/** Willa przy garażu: sześć bram, sześć aut i jedna szczoteczka do zębów */
export const willagarazowa = odmiany(2, (s, v, random) => {
  const [mur, a] = v ? ['#3a3d45', '#c98a4b'] : ['#f2f0ea', '#33343c']
  paving(s, 0, 0, 1.99, 1.99, 0.4, '#b9b5ac')
  // Garaż na całą szerokość
  const [z, w, d, h] = [-0.42, 1.86, 0.92, 0.5]
  shell(s, 0, 0, z, w, h, d, mur)
  const f = wallOf(0, z, w, d, 0)
  const AUTA = ['#d8342a', '#f0b41c', '#2f6fb0', '#f7f5ee', '#3f9a5a', '#e8762a']
  for (let i = 0; i < 6; i++) {
    const x = -0.76 + i * 0.304
    plate(s, f, x, 0, 0.26, 0.38, '#23242b', 0.004)
    if (i === 1 || i === 4) {
      // Otwarta brama i nos auta
      s.as({season: 'czysty'}, q => plate(q, f, x, 0.0, 0.25, 0.37, '#8a8578', 0.006, 0.6))
      s.bevel(x, 0.03, z + d / 2 - 0.04, 0.19, 0.08, 0.26, nth(AUTA, i + v), {r: 0.025, bottom: true}).box(
        x,
        0.11,
        z + d / 2 - 0.08,
        0.15,
        0.06,
        0.12,
        '#33506a',
        {taper: 0.8}
      )
      neon(s, q =>
        q
          .box(x - 0.065, 0.06, z + d / 2 + 0.09, 0.03, 0.02, 0.01, '#fff3c8')
          .box(x + 0.065, 0.06, z + d / 2 + 0.09, 0.03, 0.02, 0.01, '#fff3c8')
      )
    } else {
      slab(s, f, x, 0, 0.25, 0.37, 0.012, a, {bottom: false})
      for (let r = 1; r < 5; r++) plate(s, f, x, r * 0.074, 0.25, 0.006, shade(a, 1.4), 0.014)
    }
    neon(s, q => plate(q, f, x, 0.42, 0.05, 0.02, '#ffe2a8', 0.008))
  }
  s.box(0, h, z, w + 0.1, 0.05, d + 0.12, '#dedad0', {bottom: true})
  // Mieszkalna reszta: jeden wysunięty sześcian na dachu
  const y = h + 0.05
  const [x2, z2, w2, d2, h2] = [0.34, z + 0.02, 0.9, 0.62, 0.42]
  shell(s, x2, y, z2, w2, h2, d2, mur)
  s.as({season: 'czysty', gloss: 0.8}, q => {
    plate(q, wallOf(x2, z2, w2, d2, 0), 0, y + 0.04, w2 - 0.08, h2 - 0.1, '#ffd8a0', 0.008, 1)
    plate(q, wallOf(x2, z2, w2, d2, 1), 0, y + 0.04, d2 - 0.1, h2 - 0.1, '#8fc0d0', 0.008, 1)
  })
  for (let i = 0; i <= 4; i++)
    plate(s, wallOf(x2, z2, w2, d2, 0), -w2 / 2 + 0.05 + (i * (w2 - 0.1)) / 4, y + 0.03, 0.018, h2 - 0.08, a, 0.012)
  s.box(x2, y + h2, z2, w2 + 0.16, 0.045, d2 + 0.2, a, {bottom: true, top: '#c9c5bb'})
  ac(s, x2 + 0.2, y + h2 + 0.045, z2 - 0.1, 0.2)
  slab(s, wallOf(x2, z2, w2, d2, 3), 0, y, d2, h2, 0.004, a, {bottom: false})
  // Basen na dachu garażu, leżaki, wieżyczka z oponami w hołdzie
  const p = new Shape()
  pool(p, 0, 0, 0.6, 0.36)
  s.add(p, -0.5, y, z + 0.08)
  figure(s, -0.4, z + 0.08, 0.26, '#e8b48a', {y: y - 0.05, hair: '#33343c'})
  s.box(-0.66, y, z + 0.36, 0.13, 0.05, 0.2, '#f7f5ee').box(-0.46, y, z + 0.36, 0.13, 0.05, 0.2, '#f7f5ee')
  glass(s, q => q.box(-0.535, y, z + d / 2 + 0.02, 0.79, 0.12, 0.012, '#a8d0dc'))
  // Podjazd z limuzyną, myjką i kierowcą, który tu naprawdę mieszka
  parked(s, -0.52, 0.52, 0.12, v ? 2 : 1, 1.05)
  parked(s, 0.36, 0.5, -0.1, v ? 0 : 3, 1.05)
  figure(s, -0.08, 0.5, 0.33, '#23242b', {hair: '#23242b'})
  figure(s, 0.74, 0.42, 0.33, '#6fa53c', {hair: '#c98a3f'})
  s.tube(
    [
      [0.8, 0.18, 0.42],
      [0.9, 0.04, 0.5],
      [0.86, 0.02, 0.7],
      [0.7, 0.02, 0.66]
    ],
    0.012,
    '#f0b41c',
    {sides: 4}
  )
  // Rzeźba z kół przy wjeździe
  s.box(0.8, 0, 0.84, 0.24, 0.05, 0.2, '#8f8d8a')
  for (const [i, [px, py]] of (
    [
      [0.74, 0.13],
      [0.88, 0.13],
      [0.81, 0.25]
    ] as const
  ).entries())
    s.barrel(px, py, 0.84, 0.08, 0.055, '#23242b', {along: 'z', sides: 10, cap: nth(['#c3ccd8', '#d9a93c', '#c3ccd8'], i)})
  for (const x of [-0.88, -0.7]) {
    s.box(x, 0, 0.84, 0.13, 0.1, 0.13, a, {top: '#6b4a33'})
    thuja(s, x, 0.84, 0.4, v)
  }
  hedge(s, -0.95, -0.94, 0.95, -0.94, 0.16)
  for (const x of [-0.3, 0.16]) globe(s, x, 0.88, 0.4)
  shine(s, 0, 0.35, 1.5, '#ffe2b0', 1)
  shine(s, -0.5, -0.3, 0.9, '#8ae0ff', 0.7)
})

/** Pałacyk: podjazd z rondem, balustrada i kamerdyner, który wie */
export const palacyk = odmiany(2, (s, v, random) => {
  const [mur, dach] = v ? ['#f0d9a8', '#5f7a6a'] : ['#e8ddc8', '#5a6478']
  const biel = '#fbf7ec'
  lawn(s, 0, 0, 1.99, 1.99, '#86ad4a')
  s.as({season: 'odsniezany'}, q =>
    q.cylinder(0, 0, 0.66, 0.31, 0.014, '#d8cba8', {sides: 20}).box(0, 0, 0.82, 0.3, 0.013, 0.34, '#d8cba8')
  )
  const [z, d, h] = [-0.36, 0.78, 0.92]
  s.box(0, 0, z, 1.74, 0.1, d + 0.06, '#bfb6a2')
  shell(s, 0, 0.1, z, 1.7, h, d, mur)
  const f = wallOf(0, z, 1.7, d, 0, 0.1)
  const okno: Pane = {frame: biel, bars: [1, 2], brow: biel, lit: 0.85}
  for (const x of [-0.7, -0.5, -0.3, 0.3, 0.5, 0.7]) {
    panes(s, f, [x], [0.1], 0.1, 0.28, random, okno)
    panes(s, f, [x], [0.56], 0.1, 0.24, random, {frame: biel, bars: [1, 1], lit: 0.8})
  }
  for (const x of [-0.84, -0.6, -0.4, 0.4, 0.6, 0.84]) slab(s, f, x, 0, 0.03, h - 0.03, 0.016, biel, {bottom: false})
  for (const k of [1, 3] as const)
    panes(s, wallOf(0, z, 1.7, d, k, 0.1), [-0.22, 0, 0.22], [0.1, 0.56], 0.11, 0.25, random, {frame: biel, bars: [1, 1]})
  panes(s, wallOf(0, z, 1.7, d, 2, 0.1), spread(7, 1.6), [0.1, 0.56], 0.11, 0.25, random, {frame: biel})
  slab(s, f, 0, 0.48, 1.7, 0.025, 0.02, biel)
  slab(s, f, 0, h - 0.04, 1.76, 0.05, 0.05, biel)
  // Mansardowe skrzydła i ryzalit z tympanonem
  hipRoof(s, 0, 0.1 + h, z, 1.7, 0.36, d, dach, 1.1, 0.05)
  for (const x of [-0.6, -0.36, 0.36, 0.6]) dormer(s, x, h + 0.13, z + d / 2 - 0.05, 0.15, 0.17, 0.22, biel, dach, random)
  const rz = z + d / 2 + 0.09
  shell(s, 0, 0.1, rz - 0.05, 0.5, h + 0.06, 0.28, shade(mur, 1.05))
  const g = wall(0, rz + 0.09, 0, 0.1)
  for (const x of [-0.22, -0.08, 0.08, 0.22])
    s.cylinder(x, 0.12, rz + 0.17, 0.027, 0.78, biel, {sides: 9}).box(x, 0.88, rz + 0.17, 0.07, 0.03, 0.07, biel, {bottom: true})
  s.box(0, 0.91, rz + 0.12, 0.58, 0.09, 0.2, biel, {bottom: true})
  door(s, g, 0, '#6b4526', {wide: 0.18, h: 0.4, frame: biel, step: false, lamp: true})
  panes(s, g, [-0.15, 0, 0.15], [0.56], 0.09, 0.25, random, {frame: biel, lit: 1})
  gableRoof(s, 0, 1.0, rz + 0.03, 0.56, 0.22, 0.38, dach, {along: 'z', wall: mur, eave: 0.03, verge: 0.03})
  const t = wall(0, rz + 0.222, 0, 1.0)
  krag(s, t, 0, 0.08, 0.05, '#f3bb34', 0.006, 0, 10)
  for (const m of [-1, 1]) s.add(lew(new Shape(), 0, 0, m * 0.4, biel), m * 0.34, 0, 0.42)
  schodki(s, wall(0, rz + 0.21, 0), 0, 0.5, 0.1, 3, '#dcd4c0', 0.055)
  // Hełm z chorągiewką pośrodku
  s.cylinder(0, 1.22, z - 0.02, 0.17, 0.28, biel, {sides: 8, turn: PI / 8})
  for (let i = 0; i < 8; i++) pane(s, okragla(0, z - 0.02, 0.158, (i / 8) * TAU), 0, 1.3, 0.06, 0.15, random, {glass: '#ffcf8a', lit: 1})
  s.lathe(
    0,
    1.5,
    z - 0.02,
    [
      [0.2, 0],
      [0.17, 0.09],
      [0.08, 0.18],
      [0.05, 0.24],
      [0.06, 0.28],
      [0, 0.42]
    ],
    [dach, shade(dach, 1.12), dach, '#f3bb34', '#f3bb34'],
    8,
    PI / 8
  )
  flagpole(s, 0, z - 0.02, 0.4, 1.86)
  // Rondo z fontanną, kareta i kamerdyner
  s.cylinder(0, 0, 0.66, 0.14, 0.05, biel, {sides: 14, top: '#5fc0d8'})
    .cylinder(0, 0.05, 0.66, 0.02, 0.1, biel, {sides: 6})
    .cylinder(0, 0.15, 0.66, 0.03, 0.025, biel, {sides: 8, r2: 0.065, top: '#5fc0d8'})
  figure(s, 0.27, 0.46, 0.35, '#23242b', {hair: '#cfd0cc'})
  s.box(0.27, 0.17, 0.525, 0.09, 0.01, 0.06, '#c3ccd8', {bottom: true}).cylinder(0.27, 0.18, 0.525, 0.014, 0.03, '#f7f5ee', {sides: 5})
  // Bukszpany w kratę
  for (const m of [-1, 1]) {
    for (const [x, k] of [
      [0.5, 0.42],
      [0.84, 0.42],
      [0.5, 0.86],
      [0.84, 0.86]
    ] as const) {
      s.as({season: 'igly'}, q => q.cylinder(m * x, 0, k, 0.055, 0.28, '#3f7a42', {sides: 6, r2: 0}))
    }
    hedge(s, m * 0.67 - 0.17, 0.34, m * 0.67 + 0.17, 0.34, 0.08, 0.06)
    hedge(s, m * 0.67 - 0.17, 0.94, m * 0.67 + 0.17, 0.94, 0.08, 0.06)
    hedge(s, m * 0.93, 0.36, m * 0.93, 0.92, 0.08, 0.06)
    flowers(s, m * 0.67, 0.64, 0.24, 0.3, v + (m > 0 ? 3 : 0))
  }
  figure(s, -0.36, 0.72, 0.33, '#ef9fb4', {hair: '#f7f5ee'})
  s.lathe(
    -0.36,
    0,
    0.72,
    [
      [0.1, 0],
      [0.07, 0.1],
      [0.045, 0.16]
    ],
    ['#ef9fb4', '#f4b8c8'],
    9
  )
  shine(s, 0, 0.45, 1.5, '#ffe0a8', 1)
})

/** Jamnik: blok z łapami, uszami i ogonem, w którym mieści się klatka schodowa */
export const jamnik = odmiany(2, (s, v, random) => {
  const [c, c2] = v ? ['#3a3334', '#c98a4b'] : ['#b5652f', '#8a4a22']
  lawn(s, 0, 0, 2.99, 2.99, '#8ab04a')
  patch(s, 0, 0.95, 2.7, 0.5, '#cfc6b4', 1)
  // Długi tułów z rzędami okien
  const [y, h, w, d, z] = [0.36, 0.92, 2.16, 0.62, -0.1]
  s.as({season: 'odsniezany'}, q => q.bevel(-0.18, y, z, w, h, d, c, {r: 0.13, bottom: true, top: shade(c, 1.1)}))
  const f = wall(-0.18, z + d / 2, 0, y)
  const b = wall(-0.18, z - d / 2, PI, y)
  for (const q of [f, b])
    for (let i = 0; i < 9; i++)
      for (const r of [0, 1]) pane(s, q, -0.84 + i * 0.21, 0.17 + r * 0.33, 0.12, 0.19, random, {frame: '#f4ead4', bars: [1, 0], lit: 0.75})
  for (let i = 0; i < 9; i += 2) balcony(s, f, -0.84 + i * 0.21, 0.47, 0.17, '#f4ead4', {deep: 0.08, h: 0.09, stuff: (i / 2) % 4})
  // Obroża z numerem bloku
  s.as({season: 'odsniezany'}, q => q.box(0.72, y - 0.012, z, 0.1, h + 0.03, d + 0.03, '#d8342a', {bottom: true}))
  s.add(moneta(0.12, '12'), 0.72, y + 0.12, z + d / 2 + 0.05)
  // Cztery łapy, w dwóch są wejścia
  for (const x of [-1.05, 0.62])
    for (const k of [-1, 1]) {
      s.bevel(x, 0, z + k * 0.2, 0.3, 0.5, 0.24, c, {r: 0.05}).bevel(x + 0.07, 0, z + k * 0.2, 0.4, 0.13, 0.25, c2, {r: 0.04})
      if (k > 0) door(s, wall(x, z + 0.33, 0), 0, '#f4ead4', {wide: 0.16, h: 0.36, step: false, lamp: true})
    }
  // Łeb: pysk, nos i uszy
  s.as({season: 'odsniezany'}, q => {
    q.tube(
      [
        [0.8, y + 0.62, z],
        [0.98, y + 1.02, z]
      ],
      0.27,
      c,
      {sides: 10, r2: 0.22}
    )
    q.ico(1.04, y + 1.18, z, 0.32, c, {detail: 1, squash: 0.92})
    q.bevel(1.24, y + 0.96, z, 0.44, 0.22, 0.26, c2, {r: 0.07, bottom: true}).ico(1.46, y + 1.17, z, 0.065, '#23242b', {detail: 1})
    for (const m of [-1, 1]) {
      q.add(
        turned(new Shape().look({season: 'odsniezany'}).ico(0, -0.2, 0, 0.17, shade(c, 0.8), {detail: 1, squash: 1.7}), m * 0.14),
        0.93,
        y + 1.26,
        z + m * 0.28
      )
      q.ico(1.21, y + 1.31, z + m * 0.17, 0.065, '#ffffff', {detail: 1}).ico(1.255, y + 1.315, z + m * 0.19, 0.035, '#23242b')
    }
    q.box(1.31, y + 0.9, z + 0.02, 0.17, 0.07, 0.13, '#ef8fa0', {bottom: true})
    // Ogon w górę z chorągiewką
    q.tube(
      [
        [-1.2, y + 0.72, z],
        [-1.33, y + 0.98, z],
        [-1.36, y + 1.36, z]
      ],
      0.085,
      c,
      {sides: 7, r2: 0.03}
    )
  })
  // Dach grzbietu: anteny, kominy i pranie
  for (const x of [-0.8, -0.2, 0.3])
    s.box(x, y + h, z - 0.05, 0.12, 0.17, 0.12, '#a5563f').box(x, y + h + 0.17, z - 0.05, 0.15, 0.02, 0.15, '#84402f')
  for (const x of [-0.6, 0.0])
    s.box(x, y + h, z + 0.1, 0.012, 0.26, 0.012, T.stal)
      .box(x, y + h + 0.24, z + 0.1, 0.14, 0.01, 0.01, T.stal)
      .box(x, y + h + 0.18, z + 0.1, 0.1, 0.01, 0.01, T.stal)
  // Miska z imieniem, kość, hydrant i pan z krótką smyczą
  s.cylinder(1.05, 0, 0.62, 0.2, 0.12, '#2f6fa8', {sides: 14, r2: 0.16, top: '#8a5a33'})
  for (let i = 0; i < 6; i++) s.ico(1.05 + cos(i * 1.2) * 0.08, 0.13, 0.62 + sin(i * 1.2) * 0.08, 0.035, '#a8703a')
  s.add(
    new Shape()
      .barrel(0, 0.06, 0, 0.045, 0.3, '#f4ecd8', {sides: 7})
      .ico(-0.16, 0.08, 0.04, 0.06, '#f4ecd8')
      .ico(-0.16, 0.06, -0.04, 0.06, '#f4ecd8')
      .ico(0.16, 0.08, 0.04, 0.06, '#f4ecd8')
      .ico(0.16, 0.06, -0.04, 0.06, '#f4ecd8'),
    -0.4,
    0,
    0.62,
    0.4
  )
  s.cylinder(-1.26, 0, 0.82, 0.055, 0.22, '#d8342a', {sides: 8})
    .ico(-1.26, 0.24, 0.82, 0.055, '#d8342a', {detail: 1})
    .box(-1.26, 0.13, 0.82, 0.17, 0.05, 0.05, '#d8342a', {bottom: true})
  figure(s, 0.36, 0.92, 0.35, '#5f8fae', {hair: '#5a3f2c'})
  s.tube(
    [
      [0.41, 0.2, 0.93],
      [0.6, 0.3, 0.6],
      [0.72, 0.5, z + d / 2 + 0.03]
    ],
    0.01,
    '#33343c',
    {sides: 3}
  )
  for (const [i, [x, k]] of (
    [
      [-0.78, 0.96],
      [-0.1, 1.05],
      [0.78, 1.08]
    ] as const
  ).entries())
    figure(s, x, k, i ? 0.33 : 0.27, nth(['#f0bf2a', '#8c6bb8', '#6fa53c'], i + v), {hair: nth(['#c98a3f', '#33343c', '#cfd0cc'], i)})
  parked(s, -0.98, 1.3, 0, v)
  parked(s, -0.24, 1.3, 0, 2 + v)
  bench(s, 0.6, 1.3, 0)
  for (const [x, k, hh] of [
    [-1.3, -1.2, 0.95],
    [-0.6, -1.26, 0.8],
    [0.4, -1.22, 1.0],
    [1.28, -1.1, 0.85],
    [1.3, 1.28, 0.7]
  ] as const)
    tree(s, x, k, hh, v + Math.round(x * 5))
  flowers(s, 0.05, 0.6, 0.5, 0.16, v + 2)
  shine(s, -0.9, 0.5, 1.2, '#ffd8a0', 0.9)
  shine(s, 0.6, 0.5, 1.2, '#ffd8a0', 0.9)
})

/** Okrągła wieża z hełmem: cegiełka zamków z bajki */
function baszta(
  s: Shape,
  x: number,
  z: number,
  r: number,
  h: number,
  mur: string,
  dach: string,
  wys: number,
  random: Random,
  o: {krenel?: boolean; y?: number; okna?: readonly number[]; choragiew?: string} = {}
): void {
  const y = o.y ?? 0
  s.cylinder(x, y, z, r, h, mur, {sides: 12, r2: r * 0.94})
  s.lathe(
    x,
    y + h - 0.02,
    z,
    [
      [r * 0.94, 0],
      [r * 1.16, 0.1],
      [r * 1.16, 0.2]
    ],
    [shade(mur, 0.9), shade(mur, 1.05)],
    12
  )
  if (o.krenel)
    for (let i = 0; i < 8; i++)
      s.box(x + cos((i / 8) * TAU) * r * 1.08, y + h + 0.18, z + sin((i / 8) * TAU) * r * 1.08, 0.06, 0.07, 0.06, shade(mur, 1.05))
  s.lathe(
    x,
    y + h + 0.18,
    z,
    [
      [r * 1.3, 0],
      [r * 0.95, wys * 0.24],
      [r * 0.4, wys * 0.7],
      [0, wys]
    ],
    [dach, shade(dach, 1.1), shade(dach, 1.2)],
    12
  )
  s.cylinder(x, y + h + 0.14 + wys, z, 0.01, 0.2, '#d9a93c', {sides: 4})
  if (o.choragiew)
    s.tri([x, y + h + wys + 0.33, z], [x + 0.17, y + h + wys + 0.27, z], [x, y + h + wys + 0.21, z], o.choragiew).tri(
      [x + 0.17, y + h + wys + 0.27, z],
      [x, y + h + wys + 0.33, z],
      [x, y + h + wys + 0.21, z],
      o.choragiew
    )
  for (const k of o.okna ?? [0.6])
    for (const t of [-0.6, 0.35, 1.3, 2.7]) lukowe(s, okragla(x, z, r * 0.985, t), 0, y + h * k, r * 0.42, r * 0.5, '#fbf6ea', random, 0.8)
}

/** Zamek z bajki: błękitne hełmy, różowe wieże i dynia na podjeździe */
export const zamekbajkowy = odmiany(2, (s, v, random) => {
  const [mur, dach, akc] = v ? ['#f7e0e4', '#8a5ac0', '#ffd24a'] : ['#f4f0e6', '#3f78c0', '#f08fb0']
  lawn(s, 0, 0, 2.99, 2.99, '#86b04a')
  // Fosa w podkowę
  s.as({gloss: 1, season: 'czysty'}, q => q.cylinder(0, 0.0, -0.1, 1.38, 0.02, '#4fabd0', {sides: 24, top: '#5ab6d8'}))
  s.as({season: 'trawa'}, q => q.cylinder(0, 0.0, -0.1, 1.16, 0.06, '#8fb04c', {sides: 24, top: '#8ab04a'}))
  s.as({season: 'odsniezany'}, q => q.box(0, 0.02, 1.0, 0.44, 0.07, 0.96, '#c9b48c', {top: '#d8c49c'}))
  for (const m of [-1, 1]) for (let i = 0; i < 4; i++) s.box(m * 0.21, 0.09, 0.86 + i * 0.17, 0.05, 0.09, 0.05, '#e8dcc0')
  const y = 0.06
  // Mury dziedzińca z krenelażem
  for (const [x, z, w, d] of [
    [0, 0.62, 1.5, 0.1],
    [-0.8, -0.1, 0.1, 1.44],
    [0.8, -0.1, 0.1, 1.44],
    [0, -0.86, 1.5, 0.1]
  ] as const) {
    s.box(x, y, z, w, 0.52, d, mur, {top: shade(mur, 0.95)})
    const n = Math.round(Math.max(w, d) / 0.13)
    for (let i = 0; i < n; i++)
      s.box(x + (w > d ? -w / 2 + ((i + 0.5) * w) / n : 0), y + 0.52, z + (d > w ? -d / 2 + ((i + 0.5) * d) / n : 0), 0.07, 0.08, 0.07, mur)
  }
  for (const [x, z, h] of [
    [-0.8, 0.62, 0.86],
    [0.8, 0.62, 0.86],
    [-0.8, -0.86, 1.1],
    [0.8, -0.86, 1.1]
  ] as const)
    baszta(s, x, z, 0.21, h, mur, dach, 0.62, random, {y, choragiew: akc})
  // Brama z dwiema basztami i zwodzonym mostem
  for (const m of [-0.27, 0.27]) baszta(s, m, 0.68, 0.14, 0.78, shade(mur, 1.03), dach, 0.46, random, {y, okna: [0.62]})
  s.box(0, y, 0.68, 0.42, 0.66, 0.2, mur)
  const f = wall(0, 0.78, 0, y)
  lukowe(s, f, 0, 0, 0.26, 0.28, '#e8dcc0', random, 0)
  krag(s, f, 0, 0.28, 0.125, '#5a3a24', 0.014, 0, 12)
  plate(s, f, 0, 0, 0.25, 0.28, '#5a3a24', 0.014)
  for (const m of [-0.08, 0, 0.08]) plate(s, f, m, 0, 0.012, 0.38, '#3a2618', 0.018)
  s.add(wycinanka(serce(0.075), 0.03, akc), 0, y + 0.55, 0.79)
  // Pałac w środku: stopniowane bryły i las wież
  shell(s, 0, y, -0.32, 1.1, 1.0, 0.72, shade(mur, 0.98))
  const g = wallOf(0, -0.32, 1.1, 0.72, 0, y)
  for (const x of [-0.4, -0.2, 0.2, 0.4]) lukowe(s, g, x, 0.58, 0.1, 0.18, '#fbf6ea', random, 0.9)
  lukowe(s, g, 0, 0.5, 0.2, 0.26, akc, random, 1)
  slab(s, g, 0, 0.96, 1.14, 0.05, 0.04, '#fbf6ea')
  hipRoof(s, 0, y + 1.0, -0.32, 1.1, 0.5, 0.72, dach, 0.5, 0.05)
  for (const x of [-0.3, 0.3]) dormer(s, x, y + 1.06, 0.0, 0.16, 0.18, 0.24, mur, dach, random)
  baszta(s, -0.5, -0.1, 0.17, 1.4, mur, dach, 0.7, random, {y, okna: [0.55, 0.82], choragiew: akc})
  baszta(s, 0.5, -0.1, 0.15, 1.24, mur, dach, 0.62, random, {y, okna: [0.55, 0.82], choragiew: akc})
  baszta(s, 0, -0.44, 0.27, 2.3, shade(mur, 1.03), dach, 1.0, random, {y, okna: [0.62, 0.86], choragiew: akc, krenel: true})
  baszta(s, 0.3, -0.56, 0.11, 0.7, mur, dach, 0.5, random, {y: y + 1.24, okna: [0.6]})
  baszta(s, -0.31, -0.52, 0.1, 0.9, mur, dach, 0.5, random, {y: y + 1.14, okna: [0.7]})
  // Zegar pokazuje dwunastą, dynia czeka na podjeździe
  krag(s, okragla(0, -0.44, 0.266), 0, y + 1.72, 0.1, '#fbf6ea', 0.012, 0, 14)
  plate(s, okragla(0, -0.44, 0.266), 0, y + 1.72, 0.012, 0.075, '#23242b', 0.018)
  const k = czesc({gloss: 0.4})
  for (let i = 0; i < 8; i++)
    k.add(
      new Shape().look({season: 'odsniezany', gloss: 0.4}).ico(0.075, 0.2, 0, 0.12, i % 2 ? '#e8762a' : '#f08a3a', {squash: 1.15}),
      0,
      0,
      0,
      (i / 8) * TAU
    )
  k.tube(
    [
      [0, 0.32, 0],
      [0.01, 0.38, 0],
      [0.05, 0.41, 0]
    ],
    0.02,
    '#5f8a3a',
    {sides: 5}
  ).box(0, 0.13, 0.185, 0.09, 0.13, 0.02, '#ffcf8a', {bottom: true})
  for (const x of [-0.14, 0.14]) for (const m of [-0.13, 0.13]) k.barrel(x, 0.07, m, 0.07, 0.02, '#f3bb34', {along: 'z', sides: 9})
  s.add(k, 0.02, 0.09, 1.16, PI / 2 + 0.1)
  const kon = new Shape()
    .box(0, 0.12, 0, 0.2, 0.09, 0.075, '#f7f5ee', {bottom: true})
    .tube(
      [
        [0.08, 0.18, 0],
        [0.13, 0.29, 0]
      ],
      0.032,
      '#f7f5ee',
      {sides: 6}
    )
    .box(0.16, 0.27, 0, 0.09, 0.045, 0.045, '#f7f5ee', {bottom: true})
    .box(0.11, 0.33, 0, 0.012, 0.05, 0.012, akc)
  for (const x of [-0.075, 0.075]) for (const m of [-0.022, 0.022]) kon.box(x, 0, m, 0.02, 0.13, 0.02, '#e4e0d6')
  s.add(kon, -0.08, 0.09, 1.38, -PI / 2 + 0.1)
  figure(s, 0.34, 1.2, 0.34, akc, {hair: '#e8c15a'})
  s.lathe(
    0.34,
    0,
    1.2,
    [
      [0.12, 0],
      [0.08, 0.1],
      [0.045, 0.17]
    ],
    [akc, shade(akc, 1.1)],
    9
  )
  figure(s, -0.4, 1.24, 0.35, '#33508a', {hair: '#5a3f2c'})
  // Smok śpi przy fosie, bo ma wolne
  const sm = czesc()
  sm.ico(0, 0.08, 0, 0.14, '#6fae5a', {squash: 0.7, detail: 1})
    .tube(
      [
        [-0.1, 0.05, 0],
        [-0.24, 0.04, 0.06],
        [-0.3, 0.05, 0.16]
      ],
      0.05,
      '#6fae5a',
      {sides: 6, r2: 0.01}
    )
    .tube(
      [
        [0.1, 0.09, 0],
        [0.2, 0.07, 0.05]
      ],
      0.05,
      '#6fae5a',
      {sides: 6}
    )
    .box(0.27, 0.02, 0.08, 0.13, 0.07, 0.09, '#6fae5a')
  for (let i = 0; i < 4; i++) sm.box(-0.1 + i * 0.06, 0.15 - Math.abs(i - 1.5) * 0.015, 0, 0.035, 0.05, 0.012, '#e8a02a', {taper: 0.2})
  s.add(sm, 1.02, 0.02, 1.2, 0.5, 1.2)
  for (const [x, z, h] of [
    [-1.3, 1.3, 0.8],
    [-1.34, 0.9, 0.6],
    [1.34, 0.8, 0.7],
    [-1.36, -1.36, 0.9],
    [1.36, -1.36, 0.85]
  ] as const)
    tree(s, x, z, h, v + Math.round(x * 5 + z * 3))
  flowers(s, -0.8, 1.36, 0.6, 0.12, v + 1)
  shine(s, 0, 0.95, 1.3, '#ffe0b0', 1)
  shine(s, 0, 0.1, 1.8, v ? '#d8b0ff' : '#ffc0dc', 0.7)
})

/** Pałacowe skrzydło: rząd wysokich okien, gzyms i attyka */
function skrzydlo(
  s: Shape,
  random: Random,
  x: number,
  z: number,
  w: number,
  d: number,
  h: number,
  mur: string,
  o: {detal: string; front?: 0 | 1 | 2 | 3; os?: number; dach?: string; y?: number}
): void {
  const y = o.y ?? 0
  shell(s, x, y, z, w, h, d, mur, shade(mur, 0.95))
  for (const k of [0, 1, 2, 3] as const) {
    const len = k % 2 ? d : w
    const n = Math.max(1, Math.round(len / (o.os ?? 0.2)))
    const q = wallOf(x, z, w, d, k, y)
    for (const a of spread(n, len - 0.05)) {
      pane(s, q, a, 0.1, 0.09, h * 0.36, random, {frame: o.detal, lit: 0.85, ...(k === (o.front ?? 0) && {bars: [1, 2]})})
      pane(s, q, a, h * 0.62, 0.09, h * 0.2, random, {frame: o.detal, lit: 0.7})
    }
    slab(s, q, 0, h * 0.53, len, 0.025, 0.018, o.detal)
    slab(s, q, 0, h - 0.04, len + 0.05, 0.045, 0.045, o.detal)
  }
  if (o.dach) hipRoof(s, x, y + h, z, w, 0.3, d, o.dach, Math.max(0, w - d), 0.03)
  else {
    flatRoof(s, x, y + h, z, w, d, o.detal, {h: 0.09, floor: '#a8a294'})
    for (let i = 0; i < Math.round(w / 0.36); i++)
      s.cylinder(x - w / 2 + 0.18 + i * 0.36, y + h + 0.08, z + d / 2 - 0.01, 0.026, 0.07, o.detal, {sides: 6, r2: 0.014})
  }
}

/** Kopuła na bębnie z okrągłymi oknami */
function kopulka(s: Shape, x: number, y: number, z: number, r: number, mur: string, kolor: string, random: Random): number {
  s.cylinder(x, y, z, r, r * 0.8, mur, {sides: 16})
  for (let i = 0; i < 8; i++)
    lukowe(s, okragla(x, z, r * 0.985, (i / 8) * TAU + 0.2), 0, y + r * 0.16, r * 0.24, r * 0.34, '#fbf6ea', random, 1)
  s.cylinder(x, y + r * 0.78, z, r * 1.08, 0.05, '#fbf6ea', {sides: 16})
  s.as({season: 'odsniezany', gloss: 0.5}, q =>
    q.lathe(
      x,
      y + r * 0.8 + 0.03,
      z,
      [
        [r * 1.02, 0],
        [r * 0.96, r * 0.34],
        [r * 0.76, r * 0.68],
        [r * 0.44, r * 0.92],
        [r * 0.16, r]
      ],
      [kolor, shade(kolor, 1.07), shade(kolor, 1.13), shade(kolor, 1.18)],
      16
    )
  )
  for (let i = 0; i < 8; i++) {
    const t = (i / 8) * TAU
    const p = (k: number, h: number): Vec => [x + cos(t) * r * k, y + r * 0.8 + 0.035 + r * h, z + sin(t) * r * k]
    s.tube([p(1.02, 0), p(0.96, 0.34), p(0.76, 0.68), p(0.44, 0.92), p(0.16, 1)], 0.013, '#f3bb34', {sides: 3, caps: false})
  }
  const t = y + r * 1.8 + 0.02
  s.cylinder(x, t, z, r * 0.17, r * 0.36, '#fbf6ea', {sides: 8}).lathe(
    x,
    t + r * 0.36,
    z,
    [
      [r * 0.22, 0],
      [r * 0.12, r * 0.16],
      [0, r * 0.36]
    ],
    ['#f3bb34', '#ffd05a'],
    8
  )
  s.as({season: 'odsniezany', gloss: 0.7}, q => q.ico(x, t + r * 0.8, z, r * 0.09, '#f3bb34', {detail: 1}))
  return t + r * 0.9
}

/** Pałac z kopułą: kolumnada, dziedziniec i warta, która nie mruga */
export const palac = odmiany(2, (s, v, random) => {
  const [mur, zi] = v ? ['#f0d49a', '#4f8a78'] : ['#f0e6d2', '#5f8fa8']
  const detal = '#fbf6ea'
  paving(s, 0, 0, 2.99, 2.99, 0.6, '#d3c9b4')
  // Korpus i skrzydła otwierają się na dziedziniec
  skrzydlo(s, random, 0, -0.85, 2.7, 0.8, 1.2, mur, {detal, os: 0.27})
  skrzydlo(s, random, -1.08, 0.05, 0.56, 1.1, 1.0, mur, {detal, front: 0, os: 0.27})
  skrzydlo(s, random, 1.08, 0.05, 0.56, 1.1, 1.0, mur, {detal, front: 0, os: 0.27})
  // Portyk z tympanonem
  const z = -0.45
  for (const x of [-0.42, -0.25, -0.085, 0.085, 0.25, 0.42])
    s.cylinder(x, 0.12, z + 0.2, 0.042, 0.94, detal, {sides: 10, r2: 0.035}).box(x, 1.05, z + 0.2, 0.11, 0.04, 0.11, detal, {bottom: true})
  s.box(0, 0, z + 0.14, 1.04, 0.12, 0.34, '#dcd4c0')
  schodki(s, wall(0, z + 0.31, 0), 0, 0.9, 0.12, 3, '#dcd4c0', 0.06)
  s.box(0, 1.09, z + 0.12, 1.02, 0.13, 0.3, detal, {bottom: true})
  gableRoof(s, 0, 1.22, z + 0.12, 1.02, 0.28, 0.32, zi, {along: 'z', wall: detal, eave: 0.03, verge: 0.03})
  const t = wall(0, z + 0.282, 0, 1.22)
  krag(s, t, 0, 0.1, 0.07, '#f3bb34', 0.006, 0, 12)
  for (const m of [-1, 1]) for (const i of [1, 2]) krag(s, t, m * i * 0.13, 0.06, 0.035, '#d8c9a0', 0.006, 0, 8)
  door(s, wall(0, z + 0.005, 0, 0.12), 0, '#6b4526', {wide: 0.26, h: 0.5, frame: '#f3bb34', step: false, lamp: true})
  // Kopuła środkowa i dwie małe
  s.box(0, 1.2, -0.85, 1.0, 0.24, 0.76, mur, {top: '#a8a294'})
  attyka(s, prostokat(1.0, 0.76, 0, -0.85), 1.44, detal, {h: 0.06})
  const top = kopulka(s, 0, 1.44, -0.85, 0.4, mur, zi, random)
  flagpole(s, 0, -0.85, 0.42, top - 0.02)
  for (const x of [-1.08, 1.08]) kopulka(s, x, 1.05, 0.3, 0.2, mur, zi, random)
  for (const x of [-1.05, 1.05]) hipRoof(s, x, 1.24, -0.85, 0.5, 0.26, 0.76, zi, 0, 0.02)
  // Dziedziniec: fontanna, trawniki, warta w budkach
  for (const x of [-0.46, 0.46]) {
    s.as({season: 'trawa'}, q => q.box(x, 0, 0.42, 0.44, 0.03, 0.6, '#7fae45'))
    hedge(s, x - 0.22, 0.12, x + 0.22, 0.12, 0.07, 0.06)
    hedge(s, x - 0.22, 0.72, x + 0.22, 0.72, 0.07, 0.06)
    flowers(s, x, 0.42, 0.26, 0.36, v + (x > 0 ? 2 : 0))
  }
  s.cylinder(0, 0, 0.98, 0.3, 0.08, detal, {sides: 18, top: '#5fc0d8'})
    .cylinder(0, 0.08, 0.98, 0.04, 0.16, detal, {sides: 8})
    .cylinder(0, 0.23, 0.98, 0.06, 0.04, detal, {sides: 10, r2: 0.14, top: '#5fc0d8'})
    .cylinder(0, 0.27, 0.98, 0.02, 0.1, detal, {sides: 6})
  s.as({gloss: 1, season: 'czysty', neon: 0.25}, q => {
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * TAU
      q.tube(
        [
          [0, 0.38, 0.98],
          [cos(a) * 0.09, 0.47, 0.98 + sin(a) * 0.09],
          [cos(a) * 0.17, 0.34, 0.98 + sin(a) * 0.17],
          [cos(a) * 0.21, 0.08, 0.98 + sin(a) * 0.21]
        ],
        0.01,
        '#d4f2fa',
        {sides: 3}
      )
    }
  })
  for (const m of [-1, 1]) {
    s.box(m * 0.66, 0, 1.3, 0.2, 0.44, 0.18, '#c9342e')
    s.box(m * 0.66, 0, 1.392, 0.13, 0.36, 0.004, '#23242b')
    s.tri([m * 0.66 - 0.12, 0.44, 1.4], [m * 0.66 + 0.12, 0.44, 1.4], [m * 0.66, 0.55, 1.3], '#8a241f')
      .tri([m * 0.66 + 0.12, 0.44, 1.2], [m * 0.66 - 0.12, 0.44, 1.2], [m * 0.66, 0.55, 1.3], '#8a241f')
      .tri([m * 0.66 + 0.12, 0.44, 1.4], [m * 0.66 + 0.12, 0.44, 1.2], [m * 0.66, 0.55, 1.3], '#8a241f')
      .tri([m * 0.66 - 0.12, 0.44, 1.2], [m * 0.66 - 0.12, 0.44, 1.4], [m * 0.66, 0.55, 1.3], '#8a241f')
    figure(s, m * 0.48, 1.36, 0.35, '#c9342e', {hair: '#23242b'})
    s.box(m * 0.48, 0.35, 1.36, 0.075, 0.12, 0.075, '#23242b', {taper: 0.9})
    lew(s, m * 0.62, 0.86, 0, detal, 0, 1.1)
  }
  fence(s, -1.46, 1.46, -0.3, 1.46, 'prety', '#33343c', 0.26)
  fence(s, 0.3, 1.46, 1.46, 1.46, 'prety', '#33343c', 0.26)
  for (const x of [-0.3, 0.3]) s.box(x, 0, 1.46, 0.09, 0.36, 0.09, detal).ico(x, 0.42, 1.46, 0.055, '#f3bb34', {detail: 1})
  parked(s, 0.94, 1.02, PI / 2, 1)
  figure(s, -0.2, 0.5, 0.34, '#8a5ac0', {hair: '#f7f5ee'})
  figure(s, -0.96, 1.1, 0.33, '#23242b', {hair: '#cfd0cc'})
  shine(s, 0, 0.1, 1.9, '#ffe0a8', 1)
  shine(s, 0, 0.98, 1, '#a8f0ff', 0.7)
})

/** Wersal po godzinach: złoto na dachu, lustro wody i ogrody od linijki */
export const wersal = odmiany(2, (s, v, random) => {
  const [mur, dach] = v ? ['#e8cfa0', '#4a5468'] : ['#f0dcb4', '#5a6480']
  const zl = '#f3bb34'
  const detal = '#fbf4e2'
  s.as({season: 'odsniezany'}, q => q.box(0, 0, 0, 2.99, 0.02, 2.99, '#dccda8'))
  // Korpus w podkowę
  skrzydlo(s, random, 0, -1.0, 2.86, 0.66, 1.16, mur, {detal, os: 0.24, dach})
  skrzydlo(s, random, -1.17, -0.26, 0.52, 0.82, 1.0, mur, {detal, os: 0.27, dach})
  skrzydlo(s, random, 1.17, -0.26, 0.52, 0.82, 1.0, mur, {detal, os: 0.27, dach})
  // Ryzalit z lustrzaną salą i mansardą
  shell(s, 0, 0, -0.84, 1.1, 1.36, 0.62, shade(mur, 1.05))
  const f = wallOf(0, -0.84, 1.1, 0.62, 0)
  for (const x of [-0.42, -0.14, 0.14, 0.42]) {
    lukowe(s, f, x, 0.62, 0.17, 0.36, zl, random, 1)
    if (Math.abs(x) > 0.2) lukowe(s, f, x, 0.1, 0.14, 0.24, detal, random, 1)
  }
  for (const x of [-0.54, -0.28, 0, 0.28, 0.54]) slab(s, f, x, 0.54, 0.045, 0.76, 0.03, detal, {bottom: false})
  door(s, f, 0, '#6b4526', {wide: 0.24, h: 0.44, frame: zl, step: false})
  slab(s, f, 0, 0.5, 1.16, 0.045, 0.1, detal)
  tralki(s, -0.52, 0.52, -0.84 + 0.31 + 0.09, 0.545, zl, 0.08, 0.09)
  slab(s, f, 0, 1.31, 1.16, 0.06, 0.06, detal)
  // Dach ze złotą kalenicą
  const [W, D] = [0.58, 0.34]
  const r = (kx: number, kz: number, y: number): [Vec, Vec, Vec, Vec] => [
    [-W * kx, 1.36 + y, -0.84 + D * kz],
    [W * kx, 1.36 + y, -0.84 + D * kz],
    [W * kx, 1.36 + y, -0.84 - D * kz],
    [-W * kx, 1.36 + y, -0.84 - D * kz]
  ]
  const [a, b] = [r(1, 1, 0), r(0.8, 0.55, 0.5)]
  for (let i = 0; i < 4; i++) s.quad(a[i]!, a[(i + 1) % 4]!, b[(i + 1) % 4]!, b[i]!, dach)
  s.quad(...b, shade(dach, 1.15))
  s.as({season: 'odsniezany', gloss: 0.8}, q => {
    for (const k of [-1, 1])
      for (let i = 0; i < 9; i++)
        q.add(
          wycinanka(
            [
              [-0.035, 0],
              [0.035, 0],
              [0.045, 0.05],
              [0, 0.11],
              [-0.045, 0.05]
            ],
            0.025,
            zl
          ),
          -0.46 + i * 0.115,
          1.85,
          -0.84 + k * 0.18
        )
    for (const x of [-1.3, -0.9, 0.9, 1.3]) q.cylinder(x, 1.42, -1.0, 0.014, 0.12, zl, {sides: 5, r2: 0}).ico(x, 1.45, -1.0, 0.03, zl)
  })
  for (const x of [-0.28, 0, 0.28]) {
    s.add(
      wycinanka(
        [
          [-0.07, 0],
          [0.07, 0],
          [0.07, 0.13],
          [0, 0.2],
          [-0.07, 0.13]
        ],
        0.08,
        zl
      ),
      x,
      1.44,
      -0.84 + D * 0.88
    )
    krag(s, wall(x, -0.84 + D * 0.88 + 0.04, 0), 0, 1.53, 0.045, '#ffcf8a', 0.004, 1, 10)
  }
  // Słońce nad zegarem
  const sl = czesc({gloss: 0.8, neon: 0.25})
  sl.add(wycinanka(gwiazda(0.17, 12, 0.62), 0.04, zl)).add(
    new Shape().look({gloss: 0.8, season: 'odsniezany'}).barrel(0, 0, 0.02, 0.095, 0.05, '#ffd86a', {along: 'z', sides: 14})
  )
  s.add(sl, 0, 2.06, -0.72)
  // Lustro wody i osie ogrodów
  s.box(0, 0.02, 0.35, 0.6, 0.05, 0.96, detal)
  s.as({gloss: 1, season: 'czysty', neon: 0.15}, q => q.box(0, 0.05, 0.35, 0.52, 0.03, 0.88, '#4fb0d0', {top: '#5fc0dc'}))
  s.as({gloss: 1, season: 'czysty', neon: 0.35}, q => {
    for (const z of [0.05, 0.35, 0.65])
      for (const m of [-1, 1])
        q.tube(
          [
            [m * 0.24, 0.08, z],
            [m * 0.14, 0.32, z],
            [m * 0.02, 0.1, z]
          ],
          0.012,
          '#d4f2fa',
          {sides: 4}
        )
    q.tube(
      [
        [0, 0.08, 0.35],
        [0, 0.6, 0.35]
      ],
      0.018,
      '#d4f2fa',
      {sides: 5, r2: 0.008}
    ).ico(0, 0.6, 0.35, 0.05, '#e8f8fc')
  })
  // Haftowane kwatery: bukszpan w kręgach i kwiaty
  for (const m of [-1, 1]) {
    for (const z of [0.42, 1.06]) {
      const x = m * 0.86
      s.as({season: 'trawa'}, q => q.box(x, 0.02, z, 0.74, 0.02, 0.54, '#7fae45'))
      for (const k of [-1, 1]) {
        hedge(s, x - 0.35, z + k * 0.25, x + 0.35, z + k * 0.25, 0.09, 0.06)
        hedge(s, x + k * 0.35, z - 0.25, x + k * 0.35, z + 0.25, 0.09, 0.06)
      }
      s.as({season: 'igly'}, q => {
        for (let i = 0; i < 12; i++)
          q.box(x + cos((i / 12) * TAU) * 0.15, 0.04, z + sin((i / 12) * TAU) * 0.15, 0.06, 0.05, 0.06, '#4f8a45')
        q.cylinder(x, 0.04, z, 0.05, 0.3, '#3f7a42', {sides: 7, r2: 0})
        for (const i of [-1, 1]) for (const k of [-1, 1]) q.ico(x + i * 0.27, 0.1, z + k * 0.17, 0.06, '#4f8a45', {detail: 0})
      })
      s.as({season: 'kwiat'}, q => {
        for (let i = 0; i < 6; i++)
          q.ico(x + cos((i / 6) * TAU) * 0.09, 0.06, z + sin((i / 6) * TAU) * 0.09, 0.026, nth(['#d8453a', '#ef8fa6', '#f0bf2a'], i + v))
      })
    }
    // Posągi, z których jeden się rusza
    s.box(m * 0.4, 0.02, 0.98, 0.1, 0.13, 0.1, detal)
    figure(s, m * 0.4, 0.98, 0.3, '#e4dcc8', {y: 0.15, head: '#e4dcc8', hair: '#d4ccb8'})
  }
  // Goście w perukach i ogrodnik z linijką
  for (const [i, [x, z]] of (
    [
      [-0.12, 1.12],
      [0.12, 1.2],
      [0.36, -0.28],
      [-0.3, -0.3]
    ] as const
  ).entries()) {
    const c = nth(['#ef9fb4', '#5f8fd0', '#8a5ac0', '#e8b04a'], i + v)
    figure(s, x, z, 0.35, c, {hair: '#f7f5ee'})
    if (i % 2 === 0)
      s.lathe(
        x,
        0.02,
        z,
        [
          [0.13, 0],
          [0.09, 0.09],
          [0.045, 0.16]
        ],
        [c, shade(c, 1.12)],
        9
      )
    s.ico(x, 0.36, z, 0.05, '#f7f5ee', {squash: 1.1})
  }
  figure(s, -0.46, 0.72, 0.33, '#4f7a45', {hair: '#c9b04a'})
  s.box(-0.5, 0.12, 0.78, 0.22, 0.02, 0.012, '#f0bf2a', {bottom: true})
  // Złota brama
  s.as({season: 'odsniezany', gloss: 0.7}, q => {
    for (const m of [-1, 1]) {
      for (let i = 0; i < 12; i++)
        q.box(m * (0.28 + i * 0.1), 0.02, 1.45, 0.014, 0.24, 0.014, zl).box(m * (0.28 + i * 0.1), 0.26, 1.45, 0.03, 0.03, 0.014, zl, {
          taper: 0.1
        })
      q.box(m * 0.83, 0.2, 1.45, 1.12, 0.014, 0.014, zl, {bottom: true})
      q.box(m * 0.24, 0, 1.45, 0.08, 0.4, 0.08, detal).ico(m * 0.24, 0.45, 1.45, 0.05, zl, {detail: 1})
    }
  })
  shine(s, 0, -0.3, 1.9, '#ffe0a0', 1)
  shine(s, 0, 0.4, 1.1, '#a8f0ff', 0.9)
})

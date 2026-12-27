import {Shape, shade} from '../../kit.ts'
import {variants} from '../tools.ts'
import {
  ac,
  awning,
  balcony,
  bays,
  bench,
  bin,
  bush,
  clutter,
  door,
  dumpsters,
  figure,
  flatRoof,
  flowers,
  gableRoof,
  glass,
  globe,
  hedge,
  lawn,
  neon,
  nth,
  on,
  pane,
  panes,
  parasol,
  parked,
  patch,
  paving,
  plate,
  roofSign,
  shell,
  shine,
  shopfront,
  sign,
  skylight,
  slab,
  solar,
  spin,
  T,
  table,
  thuja,
  tree,
  wall,
  wallOf
} from './klocki.ts'

// Sklepy, jedzenie i wszystko, na czym da się postawić szyld. Front na +Z.

/** Ogródek z parasolami i kimś, kto czeka na zamówienie */
function terrace(s: Shape, z: number, a: string, b: string, xs: readonly number[] = [-0.27, 0.27]): void {
  for (const [i, x] of xs.entries()) {
    table(s, x, z, b, 0.012)
    parasol(s, x, z, 0.14, a, b, 0.36, 0.012)
    if (i % 2 === 0) figure(s, x - 0.13, z, 0.2, '#6f93b8', {y: 0.05})
  }
}

/** Girlanda żarówek od słupka do słupka */
function bulbs(s: Shape, x0: number, z0: number, x1: number, z1: number, y: number, n = 7): void {
  neon(s, q => {
    for (let i = 0; i <= n; i++) {
      const t = i / n
      q.box(
        x0 + (x1 - x0) * t,
        y - Math.sin(t * Math.PI) * 0.07,
        z0 + (z1 - z0) * t,
        0.022,
        0.026,
        0.022,
        nth(['#ffd27a', '#ff8a6a', '#8ad0ff', '#b8f08a'], i)
      )
    }
  })
}

export const burgerownia = variants(3, (v, random) => {
  const s = new Shape()
  const [a, b] = nth(
    [
      ['#cf3a2e', '#ffd24a'],
      ['#2f6f5a', '#f6e3b8'],
      ['#33363f', '#ff8a3a']
    ] as const,
    v
  )
  paving(s, 0, 0, 0.99, 0.99, 0.2, '#bdb7ab')
  const [z, w, d, h] = [-0.17, 0.88, 0.56, 0.56]
  shell(s, 0, 0, z, w, h, d, '#efe6d6', a)
  const f = wallOf(0, z, w, d, 0)
  shopfront(s, f, 0, 0, 0.78, 0.38, a, {door: 0.2, goods: [b, '#7fb347', '#c9574b', b]})
  awning(s, f, 0, 0.43, 0.84, a, b, 0.13, 9)
  sign(s, f, 'BURGERY', 0, 0.51, 0.075, a, b, {wide: w, deep: 0.035, pad: 0.02, neon: 1})
  flatRoof(s, 0, h, z, w, d, a, {h: 0.06})
  for (const k of [1, 3] as const) pane(s, wallOf(0, z, w, d, k), 0, 0.14, 0.26, 0.2, random, {frame: T.biel})
  // Burger większy od lokalu; w środku podają połowę tego
  const y = h + 0.02
  s.cylinder(0, y, z, 0.05, 0.05, T.stal, {sides: 6})
  s.as({season: 'odsniezany'}, q => {
    q.lathe(
      0,
      y + 0.05,
      z,
      [
        [0.24, 0],
        [0.29, 0.03],
        [0.29, 0.09],
        [0, 0.09]
      ],
      ['#c98a45', '#d89a52', '#e6b673'],
      12
    )
    q.lathe(
      0,
      y + 0.13,
      z,
      [
        [0.27, 0],
        [0.32, 0.03],
        [0.27, 0.05],
        [0, 0.05]
      ],
      '#7fb347',
      11,
      0.3
    )
    q.cylinder(0, y + 0.165, z, 0.285, 0.07, '#6b3f2a', {sides: 11})
    q.box(0, y + 0.235, z, 0.44, 0.018, 0.44, '#f2b52c')
    for (const [px, pz] of [
      [0.22, 0.22],
      [-0.22, 0.22]
    ] as const)
      q.tri([px * 1.02, y + 0.24, z + pz * 0.4], [px * 0.4, y + 0.24, z + pz * 1.02], [px * 1.02, y + 0.16, z + pz * 1.02], '#e5a521').tri(
        [px * 0.4, y + 0.24, z + pz * 1.02],
        [px * 1.02, y + 0.24, z + pz * 0.4],
        [px * 1.02, y + 0.16, z + pz * 1.02],
        '#e5a521'
      )
    q.cylinder(0, y + 0.253, z, 0.27, 0.035, '#d8453a', {sides: 11})
    q.lathe(
      0,
      y + 0.29,
      z,
      [
        [0.29, 0],
        [0.31, 0.05],
        [0.25, 0.15],
        [0.12, 0.21],
        [0, 0.22]
      ],
      ['#c98a45', '#d89a52', '#dfa55c', '#e6b673'],
      12
    )
    for (let i = 0; i < 11; i++) {
      const [t, r] = [i * 2.4, 0.06 + (i % 4) * 0.045]
      q.box(Math.cos(t) * r, y + 0.49 - r * 0.42, z + Math.sin(t) * r, 0.026, 0.022, 0.016, '#f7ecd0')
    }
  })
  terrace(s, 0.35, a, b)
  bin(s, 0.45, 0.24, a)
  dumpsters(s, -0.3, -0.465 + 0.01, 1)
  return shine(s, 0, 0.35, 1.4, '#ffc27a', 1.1)
})

export const lodziarnia = variants(3, (v, random) => {
  const s = new Shape()
  const [a, b, c] = nth(
    [
      ['#f2a7b8', '#8fd0c4', '#fff1c9'],
      ['#8fd0e0', '#f2a7b8', '#c9a27a'],
      ['#c9b0e0', '#ffd98a', '#a4d8a0']
    ] as const,
    v
  )
  paving(s, 0, 0, 0.99, 0.99, 0.165, '#e6d9c4')
  const [z, r] = [-0.12, 0.34]
  s.cylinder(0, 0, z, r, 0.16, a, {sides: 8, turn: Math.PI / 8})
  glass(s, q => q.cylinder(0, 0.16, z, r - 0.015, 0.26, '#a9d0da', {sides: 8, turn: Math.PI / 8, glow: 1}))
  for (let i = 0; i < 8; i++) {
    const t = Math.PI / 8 + (i * Math.PI) / 4
    s.box(Math.cos(t) * (r - 0.01), 0.14, z - Math.sin(t) * (r - 0.01), 0.035, 0.3, 0.035, T.biel)
  }
  // Pasiasty daszek
  const at = (i: number, k: number, y: number): readonly [number, number, number] => [
    Math.cos((i / 16) * Math.PI * 2) * k,
    y,
    z - Math.sin((i / 16) * Math.PI * 2) * k
  ]
  for (let i = 0; i < 16; i++) {
    const p = i % 2 ? T.biel : a
    s.quad(at(i, 0.42, 0.42), at(i + 1, 0.42, 0.42), at(i + 1, 0.16, 0.6), at(i, 0.16, 0.6), p)
    s.quad(at(i, 0.42, 0.36), at(i + 1, 0.42, 0.36), at(i + 1, 0.42, 0.42), at(i, 0.42, 0.42), shade(p, 0.92))
    s.tri(at(i + 1, 0.42, 0.42), at(i, 0.42, 0.42), [0, 0.42, z], shade(a, 0.65))
  }
  // Rożek na dachu: trzy gałki, choć w cenniku napisali „dwie w cenie jednej”
  s.as({season: 'odsniezany'}, q => {
    q.lathe(
      0,
      0.56,
      z,
      [
        [0.045, 0],
        [0.19, 0.44],
        [0, 0.44]
      ],
      ['#d8a25a', '#c48c46'],
      9
    )
    for (const k of [0.13, 0.27])
      q.lathe(
        0,
        0.56 + k,
        z,
        [
          [0.05 + k * 0.33, 0],
          [0.066 + k * 0.33, 0.016],
          [0.055 + k * 0.33, 0.03]
        ],
        '#b57c3a',
        9
      )
    q.cylinder(0, 0.97, z, 0.205, 0.045, '#c48c46', {sides: 9, r2: 0.215})
    q.ico(-0.08, 1.1, z + 0.02, 0.135, [a, shade(a, 1.08)], {detail: 1, jag: 0.06, seed: 1})
    q.ico(0.09, 1.1, z + 0.01, 0.135, [c, shade(c, 1.05)], {detail: 1, jag: 0.06, seed: 2})
    q.ico(0, 1.27, z, 0.135, [b, shade(b, 1.08)], {detail: 1, jag: 0.06, seed: 3})
    q.ico(0.02, 1.42, z, 0.042, '#cf3a2e', {seed: 4})
    q.box(0.13, 1.18, z - 0.03, 0.05, 0.28, 0.05, '#b57c3a')
  })
  sign(s, wall(0, z + 0.44, 0), 'LODY', 0, 0.39, 0.055, T.biel, '#cf3a5a', {deep: 0.02, neon: 0.9})
  neon(s, q => {
    for (let i = 0; i < 12; i++)
      q.box(Math.cos((i / 12) * Math.PI * 2) * 0.425, 0.36, z - Math.sin((i / 12) * Math.PI * 2) * 0.425, 0.022, 0.022, 0.022, '#ffe6a8')
  })
  // Kolejka z niedzieli po kościele
  for (let i = 0; i < 4; i++)
    figure(s, 0.02 + i * 0.12, 0.36 + (i % 2) * 0.03, i === 1 ? 0.2 : 0.28, nth(['#c9574b', '#f0bf2a', '#2f78b0', '#6fa53c'], i + v), {
      hair: nth(['#5a3f2c', '#c98a3f', '#33343c'], i)
    })
  bench(s, -0.33, 0.38, 0)
  bush(s, -0.42, -0.42, 0.07, 1)
  bush(s, 0.42, -0.42, 0.07, 2)
  if (random() < 0.5) flowers(s, 0.42, 0.1, 0.09, 0.28, v)
  return shine(s, 0, 0.3, 1.3, '#ffd0c0', 1)
})

export const barmleczny = variants(2, (v, random) => {
  const s = new Shape()
  const a = v ? '#3f7fa8' : '#5f9a7a'
  paving(s, 0, 0, 0.99, 0.99, 0.25, '#b9b4aa')
  const [z, w, d, h] = [-0.13, 0.92, 0.64, 0.56]
  shell(s, 0, 0, z, w, h, d, '#ece4d2')
  const f = wallOf(0, z, w, d, 0)
  // Mozaika z potłuczonych talerzy
  for (let i = 0; i < 10; i++)
    for (let j = 0; j < 2; j++)
      plate(
        s,
        f,
        -w / 2 + 0.046 + i * 0.092,
        0.01 + j * 0.05,
        0.088,
        0.046,
        nth([a, '#f2eee4', '#e0b04a', shade(a, 0.8), '#c67c5b'], i * 3 + j * 7),
        0.005
      )
  glass(s, q => plate(q, f, 0, 0.12, w - 0.08, 0.28, '#8fb6c4', 0.012, 1))
  for (let i = 0; i < 7; i++) plate(s, f, -0.36 + i * 0.12, 0.3, 0.09, 0.1, '#f7f3ea', 0.014, 0.5)
  for (const x of [-0.42, -0.14, 0.14, 0.42]) slab(s, f, x, 0.1, 0.02, 0.32, 0.02, T.biel, {bottom: false})
  door(s, f, 0.28, a, {wide: 0.17, h: 0.4, step: false})
  slab(s, f, 0, 0.42, w, 0.12, 0.05, '#f2eee4')
  sign(s, wall(0, z + d / 2 + 0.05, 0), 'BAR MLECZNY', 0, 0.48, 0.07, null, a, {neon: 0.9})
  flatRoof(s, 0, h, z, w, d, '#f2eee4', {h: 0.05, over: 0.03})
  for (const k of [1, 3] as const) panes(s, wallOf(0, z, w, d, k), [-0.13, 0.13], [0.16], 0.17, 0.2, random, {frame: T.biel})
  // Butelka mleka z czasów, gdy kapsel oddawało się na skupie
  s.as({season: 'odsniezany', gloss: 0.5}, q => {
    q.lathe(
      -0.2,
      h + 0.01,
      z,
      [
        [0.14, 0],
        [0.15, 0.04],
        [0.15, 0.34],
        [0.075, 0.48],
        [0.075, 0.6],
        [0.09, 0.62],
        [0.09, 0.65],
        [0, 0.66]
      ],
      ['#f7f5ee', '#fbfaf5', '#f1efe6', '#f7f5ee', '#f7f5ee', '#c9ced2', '#c9ced2'],
      9
    )
  })
  plate(s, wall(-0.2, z + 0.143, 0), 0, h + 0.12, 0.14, 0.15, a, 0.004)
  // Krowa kontroluje, czy mleko prawdziwe
  s.as({season: 'odsniezany'}, q => {
    const [x, y] = [0.2, h + 0.01]
    for (const [i, k] of [
      [-0.09, -0.05],
      [-0.09, 0.05],
      [0.09, -0.05],
      [0.09, 0.05]
    ] as const)
      q.box(x + i, y, z + k, 0.035, 0.12, 0.035, T.biel)
    q.box(x, y + 0.11, z, 0.28, 0.16, 0.15, T.biel, {taper: 0.95})
      .box(x - 0.05, y + 0.15, z + 0.004, 0.09, 0.09, 0.152, T.czern)
      .box(x + 0.09, y + 0.2, z + 0.004, 0.07, 0.075, 0.15, T.czern)
    q.box(x + 0.18, y + 0.2, z, 0.12, 0.11, 0.1, T.biel).box(x + 0.245, y + 0.2, z, 0.03, 0.06, 0.09, '#e8a99a')
    for (const m of [-1, 1])
      q.box(x + 0.16, y + 0.31, z + m * 0.045, 0.02, 0.045, 0.02, '#c9b79a').box(
        x + 0.16,
        y + 0.27,
        z + m * 0.07,
        0.03,
        0.02,
        0.05,
        T.czern
      )
    q.box(x + 0.02, y + 0.09, z, 0.07, 0.03, 0.07, '#e8a99a')
  })
  terrace(s, 0.37, a, T.biel, [-0.3])
  s.box(0.14, 0, 0.38, 0.13, 0.2, 0.012, '#33363f', {taperZ: 0.4})
  figure(s, 0.36, 0.38, 0.28, '#c9574b', {hair: '#cfd0cc'})
  return shine(s, 0, 0.35, 1.3, '#ffe0b0', 0.9)
})

export const pizzeria = variants(2, v => {
  const s = new Shape()
  paving(s, 0, 0, 0.99, 0.99, 0.2, '#c9b79a')
  const paint = v ? '#e6b98a' : '#e9d29a'
  const roof = '#b5553a'
  shell(s, 0.1, 0, -0.17, 0.7, 0.58, 0.54, paint)
  gableRoof(s, 0.1, 0.58, -0.17, 0.7, 0.24, 0.54, roof, {wall: paint, eave: 0.06, verge: 0.05})
  const f = wallOf(0.1, -0.17, 0.7, 0.54, 0)
  shopfront(s, f, 0, 0, 0.6, 0.38, '#2f6f4a', {door: 0.16, goods: ['#cf3a2e', '#f2eee4', '#7fb347']})
  for (const [i, c] of ['#2f8a5c', '#f2eee4', '#cf3a2e'].entries()) awning(s, f, -0.2 + i * 0.2, 0.44, 0.2, c, c, 0.14, 1)
  sign(s, f, 'PIZZA', 0, 0.51, 0.075, null, '#cf3a2e', {neon: 1})
  // Krzywa wieża wyszła krzywa przypadkiem, ale już zostaje
  const lean = new Shape()
  for (let i = 0; i < 5; i++) {
    const y = i * 0.27
    lean.cylinder(0, y, 0, 0.125, 0.24, '#d8c9a8', {sides: 9})
    lean.cylinder(0, y + 0.24, 0, 0.158, 0.03, '#f2e6cf', {sides: 9})
    for (let k = 0; k < 9; k++)
      lean.box(Math.cos((k / 9) * Math.PI * 2) * 0.145, y, -Math.sin((k / 9) * Math.PI * 2) * 0.145, 0.018, 0.24, 0.018, '#f7efdc')
  }
  lean.cylinder(0, 1.35, 0, 0.09, 0.13, '#f2e6cf', {sides: 8})
  // Przechył w dwóch krokach: kit nie obraca brył, więc każde piętro przesuwam o kawałek
  const tower = new Shape()
  for (let i = 0; i < lean.position.length; i += 3) {
    tower.position.push(lean.position[i]! + lean.position[i + 1]! * 0.09, lean.position[i + 1]!, lean.position[i + 2]!)
    tower.normal.push(lean.normal[i]!, lean.normal[i + 1]!, lean.normal[i + 2]!)
  }
  for (const c of lean.color) tower.color.push(c)
  for (const c of lean.fx) tower.fx.push(c)
  s.add(tower, -0.345, 0, -0.26)
  // Kawałek pizzy na dachu, ser ciągnie się od otwarcia
  s.as({season: 'odsniezany'}, q => {
    const [y, z] = [0.68, 0.0]
    const p = (px: number, py: number, k: number): readonly [number, number, number] => [0.24 + px, y + py, z + k]
    q.tri(p(-0.17, 0.4, 0.03), p(0, 0, 0.03), p(0.17, 0.4, 0.03), '#f2c552').tri(
      p(0.17, 0.4, -0.03),
      p(0, 0, -0.03),
      p(-0.17, 0.4, -0.03),
      '#c98a45'
    )
    q.quad(p(-0.17, 0.4, -0.03), p(0, 0, -0.03), p(0, 0, 0.03), p(-0.17, 0.4, 0.03), '#d89a52').quad(
      p(0, 0, -0.03),
      p(0.17, 0.4, -0.03),
      p(0.17, 0.4, 0.03),
      p(0, 0, 0.03),
      '#d89a52'
    )
    q.box(0.24, y + 0.39, z, 0.38, 0.06, 0.1, '#c98a45', {bottom: true})
    for (const [px, py] of [
      [-0.06, 0.29],
      [0.07, 0.25],
      [0, 0.14]
    ] as const)
      q.box(0.24 + px, y + py, z + 0.03, 0.07, 0.07, 0.02, '#cf3a2e')
    q.box(0.24, y + 0.3, z + 0.03, 0.03, 0.02, 0.018, '#2f6f4a').box(0.27, y + 0.18, z + 0.03, 0.03, 0.02, 0.018, '#2f6f4a')
  })
  terrace(s, 0.31, '#cf3a2e', T.biel, [-0.3, 0.12])
  hedge(s, -0.44, 0.45, -0.06, 0.45, 0.1, 0.06)
  s.add(
    new Shape()
      .box(0, 0.03, 0, 0.2, 0.05, 0.06, '#2f8a5c')
      .box(-0.05, 0.08, 0, 0.09, 0.09, 0.09, '#cf3a2e')
      .box(0.08, 0.06, 0, 0.02, 0.09, 0.02, T.czern)
      .cylinder(-0.08, 0, 0, 0.03, 0.02, T.czern, {sides: 6})
      .cylinder(0.08, 0, 0, 0.03, 0.02, T.czern, {sides: 6}),
    0.36,
    0,
    0.39,
    0.6
  )
  thuja(s, 0.44, 0.06, 0.3, v)
  bulbs(s, -0.44, 0.18, 0.44, 0.18, 0.5)
  for (const x of [-0.44, 0.44]) s.box(x, 0, 0.18, 0.014, 0.5, 0.014, T.drewnoC)
  return shine(s, 0, 0.32, 1.4, '#ffbe80', 1.1)
})

/** Przyczepa z zapiekankami; zapiekanka na dachu ma tyle keczupu, ile wszystkie w środku razem */
export const zapiekanki = variants(3, (v, random) => {
  const s = new Shape()
  const a = nth(['#e0b32c', '#cf5a4a', '#5a9ac0'], v)
  paving(s, 0, 0, 0.99, 0.99, 0.2, '#b3ada2')
  const [z, w, d] = [-0.14, 0.72, 0.4]
  for (const x of [-0.18, 0.02])
    s.barrel(x, 0.075, z + 0.17, 0.075, 0.05, T.czern, {along: 'z'}).barrel(x, 0.075, z - 0.17, 0.075, 0.05, T.czern, {along: 'z'})
  s.bevel(-0.05, 0.09, z, w, 0.47, d, a, {r: 0.05, bottom: true, top: T.biel, edge: T.biel})
  s.box(0.38, 0.1, z, 0.16, 0.03, 0.03, T.stal, {bottom: true}).box(0.44, 0, z, 0.025, 0.12, 0.025, T.stal)
  const f = wall(-0.05, z + d / 2 + 0.002, 0)
  plate(s, f, 0, 0.11, w - 0.12, 0.1, T.biel)
  s.as({season: 'czysty'}, q => plate(q, f, -0.02, 0.26, 0.5, 0.21, '#5a3a26', 0.008, 0.9))
  slab(s, f, -0.02, 0.235, 0.54, 0.02, 0.1, T.drewnoJ)
  awning(s, f, -0.02, 0.53, 0.56, a, T.biel, 0.17, 7)
  figure(s, 0.02, z + d / 2 - 0.02, 0.24, T.biel, {y: 0.24, hair: T.czerwien})
  sign(s, f, 'ZAPIEKANKI', -0.02, 0.16, 0.05, null, '#cf3a2e', {neon: 0.7})
  pane(s, wall(-0.05 - w / 2 - 0.001, z, -Math.PI / 2), 0, 0.28, 0.18, 0.17, random, {frame: T.biel})
  s.as({season: 'odsniezany'}, q => {
    const y = 0.62
    for (const x of [-0.25, 0.15]) q.box(x, 0.55, z, 0.03, 0.1, 0.03, T.stal)
    q.bevel(-0.05, y, z, 0.86, 0.1, 0.22, '#d89a52', {r: 0.045, bottom: true, top: '#f2d79a', edge: '#e6b673'})
    for (let i = 0; i < 7; i++)
      q.box(-0.38 + i * 0.11, y + 0.095, z + (i % 2 ? 0.03 : -0.03), 0.085, 0.022, 0.09, i % 2 ? '#8a6a4a' : '#f2b52c', {taper: 0.8})
    for (let i = 0; i < 9; i++) {
      const [p, k] = [-0.42 + i * 0.09, i % 2 ? 0.07 : -0.07]
      q.quad(
        [p, y + 0.126, z + k + 0.014],
        [p + 0.02, y + 0.126, z + k + 0.014],
        [p + 0.105, y + 0.126, z - k],
        [p + 0.085, y + 0.126, z - k],
        '#cf2a20'
      )
    }
  })
  for (const x of [-0.34, 0.06]) {
    s.box(x, 0.012, 0.33, 0.022, 0.2, 0.022, T.stal).cylinder(x, 0.21, 0.33, 0.085, 0.014, T.drewnoJ, {sides: 8})
    figure(s, x + 0.12, 0.34, 0.27, nth(['#2f78b0', '#6fa53c', '#c9574b'], v + (x > 0 ? 1 : 0)))
  }
  s.box(0.36, 0, 0.28, 0.13, 0.2, 0.012, '#33363f', {taperZ: 0.4})
  bin(s, 0.44, 0.1, a)
  for (const x of [-0.45, 0.45]) s.box(x, 0, 0.45, 0.014, 0.62, 0.014, T.stal)
  bulbs(s, -0.45, 0.45, 0.45, 0.45, 0.62, 9)
  return shine(s, 0, 0.3, 1.4, '#ffd08a', 1.1)
})

/** Fryzjer „u Pani Halinki”: słupek się kręci, trwała trzyma do Zielonych Świątek */
export const fryzjer = variants(2, (v, random) => {
  const s = new Shape()
  const a = v ? '#4f8f9a' : '#c97a9a'
  paving(s, 0, 0, 0.99, 0.99, 0.2, '#c2bdb1')
  const [z, w, d] = [-0.12, 0.86, 0.62]
  shell(s, 0, 0, z, w, 1, d, '#efe6d8')
  const f = wallOf(0, z, w, d, 0)
  shopfront(s, f, -0.02, 0, 0.7, 0.4, a, {door: 0.2, goods: ['#e8bd94', a, '#5a3f2c', '#c98a3f']})
  sign(s, f, 'FRYZJER', 0, 0.5, 0.075, a, T.biel, {wide: w, deep: 0.035, pad: 0.025, neon: 0.8})
  panes(s, f, [-0.25, 0, 0.25], [0.66], 0.14, 0.2, random, {frame: T.biel, sill: T.biel, flowers: true})
  for (const k of [1, 3] as const) panes(s, wallOf(0, z, w, d, k), [-0.14, 0.14], [0.66], 0.13, 0.2, random, {frame: T.biel, sill: T.biel})
  flatRoof(s, 0, 1, z, w, d, a, {h: 0.06})
  // Nożyczki i grzebień na dachu
  s.as({season: 'odsniezany'}, q => {
    const y = 1.04
    for (const m of [-1, 1]) {
      q.tube(
        [
          [-0.15 - m * 0.13, y + 0.02, z],
          [-0.15 + m * 0.03, y + 0.26, z],
          [-0.15 + m * 0.1, y + 0.56, z]
        ],
        0.026,
        '#c9d0d6',
        {sides: 4}
      )
      const ring = Array.from(
        {length: 8},
        (_, i) =>
          [-0.15 - m * 0.15 + Math.cos((i / 7) * Math.PI * 2) * 0.062, y + 0.06 + Math.sin((i / 7) * Math.PI * 2) * 0.062, z] as const
      )
      q.tube(ring, 0.022, '#cf3a2e', {sides: 4, caps: false})
    }
    q.box(0.2, y + 0.24, z, 0.36, 0.07, 0.04, '#33363f', {bottom: true})
    for (let i = 0; i < 9; i++) q.box(0.04 + i * 0.04, y + 0.08, z, 0.018, 0.17, 0.03, '#33363f', {bottom: true})
    q.box(0.2, y - 0.03, z, 0.03, 0.12, 0.03, T.stal)
  })
  // Słupek fryzjerski kręci się naprawdę
  const pole = new Shape()
  const n = 12
  pole.as({glow: 0.7, season: 'czysty'}, q => {
    for (let i = 0; i < n; i++) {
      const t = (k: number): number => (k / n) * Math.PI * 2
      for (let j = 0; j < 4; j++) {
        const [r, y0, y1] = [0.04, j * 0.07, (j + 1) * 0.07]
        const c = nth(['#cf3a2e', '#f2eee4', '#2f78b0', '#f2eee4'], Math.floor((i + j * 3) / 3))
        q.quad(
          [Math.cos(t(i)) * r, y0, -Math.sin(t(i)) * r],
          [Math.cos(t(i + 1)) * r, y0, -Math.sin(t(i + 1)) * r],
          [Math.cos(t(i + 1)) * r, y1, -Math.sin(t(i + 1)) * r],
          [Math.cos(t(i)) * r, y1, -Math.sin(t(i)) * r],
          c,
          0.7
        )
      }
    }
  })
  spin(s, {shape: pole, x: 0.46, y: 0.22, z: 0.24, axis: 'y', spins: 220})
  s.box(0.46, 0, 0.24, 0.016, 0.22, 0.016, T.stal)
    .box(0.46, 0.2, 0.24, 0.1, 0.02, 0.1, '#c9d0d6')
    .box(0.46, 0.5, 0.24, 0.1, 0.03, 0.1, '#c9d0d6', {taper: 0.6, bottom: true})
  // Pani w suszarce wyszła na chwilę na słońce
  s.box(-0.3, 0, 0.36, 0.12, 0.08, 0.12, a).box(-0.3, 0.08, 0.31, 0.12, 0.13, 0.025, a)
  figure(s, -0.3, 0.37, 0.24, '#e6c0d0', {y: 0.05})
  s.ico(-0.3, 0.29, 0.36, 0.062, '#dfe3e6', {squash: 0.9})
  flowers(s, 0.22, 0.4, 0.26, 0.09, v)
  return shine(s, 0, 0.4, 1.2, '#ffd9d0', 0.9)
})

/** Supermarket: hala, wielki parking i wózek, który sam odjechał */
export const supermarket = variants(2, (v, random) => {
  const s = new Shape()
  const [a, b, name] = nth(
    [
      ['#2f8a5c', '#f0bf2a', 'MEGASAM'],
      ['#2f5f9a', '#ff8a3a', 'HURRA']
    ] as const,
    v
  )
  patch(s, 0, 0, 1.99, 1.99, '#6f717a', 0)
  const [z, w, d, h] = [-0.52, 1.86, 0.88, 0.84]
  shell(s, 0, 0, z, w, h, d, '#e6e1d6')
  for (const k of [0, 1, 2, 3] as const) {
    const q = wallOf(0, z, w, d, k)
    plate(s, q, 0, h - 0.26, k % 2 ? d : w, 0.2, a, 0.005)
    plate(s, q, 0, h - 0.3, k % 2 ? d : w, 0.04, b, 0.006)
  }
  const f = wallOf(0, z, w, d, 0)
  shopfront(s, f, -0.46, 0, 0.74, 0.42, a, {goods: ['#cf3a2e', b, '#7fb347', '#f2eee4', '#c98a45', '#2f78b0']})
  shopfront(s, f, 0.56, 0, 0.52, 0.42, a, {goods: [b, '#cf3a2e', '#f2eee4']})
  // Wejście w wysokim portalu z szyldem
  shell(s, 0.1, 0, z + d / 2 + 0.05, 0.42, 1.12, 0.14, a)
  flatRoof(s, 0.1, 1.12, z + d / 2 + 0.05, 0.42, 0.14, b, {h: 0.03, over: 0.02})
  const p = wall(0.1, z + d / 2 + 0.121, 0)
  glass(s, q => plate(q, p, 0, 0.02, 0.3, 0.42, '#a9d0da', 0.006, 1))
  plate(s, p, 0, 0.02, 0.012, 0.42, T.biel, 0.01)
  sign(s, p, name, 0, 0.82, name.length > 5 ? 0.062 : 0.08, null, '#fff3d0', {neon: 1})
  s.as({neon: 1, season: 'czysty'}, q =>
    q.box(0.1, 0.55, z + d / 2 + 0.13, 0.14, 0.12, 0.02, b).box(0.1, 0.67, z + d / 2 + 0.13, 0.09, 0.05, 0.02, b)
  )
  flatRoof(s, 0, h, z, w, d, '#cfd3d2', {h: 0.09, floor: '#8a8b90'})
  for (const x of [-0.68, -0.36]) for (const k of [-0.2, 0.1]) skylight(s, x, h + 0.012, z + k, 0.2, 0.16)
  solar(s, 0.42, h + 0.012, z - 0.05, 0.7, 3)
  ac(s, 0.02, h + 0.012, z - 0.2, 0.26)
  ac(s, 0.02, h + 0.012, z + 0.1, 0.26)
  // Parking
  bays(s, -0.42, 0.42, 5, 0.22, 0.42, random, 0.8)
  bays(s, -0.42, 0.82, 5, 0.22, 0.32, random, 0.5)
  patch(s, 0.1, 0.12, 0.3, 0.26, T.biel, 1)
  for (let i = 0; i < 3; i++) patch(s, 0.02 + i * 0.09, 0.12, 0.045, 0.26, '#6f717a', 2)
  // Wiata z wózkami
  const cart = new Shape()
  cart.box(0, 0.05, 0, 0.1, 0.055, 0.07, '#c9d0d6', {bottom: true, taper: 1.15}).box(-0.06, 0.1, 0, 0.012, 0.02, 0.07, a)
  for (const [x, k] of [
    [-0.035, -0.025],
    [0.035, -0.025],
    [-0.035, 0.025],
    [0.035, 0.025]
  ] as const)
    cart.box(x, 0, k, 0.01, 0.05, 0.01, T.czern)
  for (let i = 0; i < 5; i++) s.add(cart, 0.42 + i * 0.07, 0.012, 0.18)
  s.add(cart, 0.3, 0.012, 0.62, 0.8)
  for (const [x, k] of [
    [0.36, 0.1],
    [0.76, 0.1],
    [0.36, 0.26],
    [0.76, 0.26]
  ] as const)
    s.box(x, 0, k, 0.016, 0.24, 0.016, T.stal)
  glass(s, q => q.box(0.56, 0.24, 0.18, 0.46, 0.016, 0.22, '#a9d0da', {bottom: true}))
  // Totem
  s.box(0.86, 0, 0.84, 0.16, 1.05, 0.06, a, {top: b})
  sign(s, wall(0.86, 0.871, 0), 'S', 0, 0.9, 0.12, null, '#fff3d0', {neon: 1})
  sign(s, wall(0.86, 0.809, Math.PI), 'S', 0, 0.9, 0.12, null, '#fff3d0', {neon: 1})
  figure(s, 0.52, 0.5, 0.28, '#c9574b')
  figure(s, 0.22, 0.3, 0.29, '#6f93b8')
  for (const x of [0.36, 0.62]) {
    s.box(x, 0, 0.86, 0.17, 0.05, 0.17, T.beton, {top: T.trawa})
    tree(s, x, 0.86, 0.5, Math.round(x * 9), 'kula', 0.03)
  }
  globe(s, 0.2, 0.86, 0.5)
  shine(shine(s, 0.1, 0.25, 2.2, '#ffe6b8', 1.2), 0.2, 0.86, 1.3)
  return s
})

/** Dyskont: dwuspadowy dach, sześć kas, czynna jedna */
export const dyskont = variants(2, (v, random) => {
  const s = new Shape()
  const [a, b, name] = nth(
    [
      ['#d8a02a', '#c9352a', 'BĄCZEK'],
      ['#2f78b0', '#f0bf2a', 'TANIEJ']
    ] as const,
    v
  )
  patch(s, 0, 0, 1.99, 1.99, '#74767f', 0)
  const [x, z, w, d, h] = [-0.12, -0.42, 1.6, 1, 0.6]
  shell(s, x, 0, z, w, h, d, '#efe9dc')
  gableRoof(s, x, h, z, w, 0.42, d, '#8f3f33', {along: 'x', wall: '#efe9dc', eave: 0.09, verge: 0.06})
  slopePanelsRow(s, x, h, z, d)
  const f = wallOf(x, z, w, d, 0)
  plate(s, f, 0, 0, w, 0.09, '#a5563f', 0.004)
  shopfront(s, f, 0.24, 0, 0.9, 0.42, a, {door: 0.3, goods: [b, a, '#7fb347', '#f2eee4', b, '#2f78b0']})
  slab(s, f, -0.48, 0.12, 0.44, 0.36, 0.02, T.biel)
  sign(s, wall(x - 0.48, z + d / 2 + 0.02, 0), 'KASA NR 2', 0, 0.38, 0.05, null, b, {neon: 0.4})
  sign(s, wall(x - 0.48, z + d / 2 + 0.02, 0), 'ZARAZ', 0, 0.24, 0.07, null, b, {neon: 0.4})
  // Szczyt z szyldem nad wejściem
  shell(s, x + 0.3, h - 0.02, z + d / 2, 0.62, 0.3, 0.3, a)
  gableRoof(s, x + 0.3, h + 0.28, z + d / 2, 0.62, 0.18, 0.3, '#8f3f33', {along: 'z', wall: a, eave: 0.04, verge: 0.04})
  sign(s, wall(x + 0.3, z + d / 2 + 0.15, 0), name, 0, h + 0.13, 0.11, null, name === 'TANIEJ' ? '#ffe27a' : b, {neon: 1})
  for (const k of [-0.27, 0.27]) s.box(x + 0.3 + k, 0, z + d / 2 + 0.13, 0.04, h, 0.04, a)
  // Kolejka do jedynej czynnej kasy wyszła na zewnątrz
  for (let i = 0; i < 6; i++)
    figure(
      s,
      x + 0.16 - i * 0.12,
      z + d / 2 + 0.12 + (i % 2) * 0.03,
      0.27 + (i % 3) * 0.02,
      nth(['#c9574b', '#2f78b0', '#6fa53c', '#e0b04a', '#8a4a7a'], i),
      {hair: nth(['#5a3f2c', '#cfd0cc', '#33343c', '#c98a3f'], i)}
    )
  bays(s, -0.22, 0.72, 6, 0.24, 0.46, random, 0.75)
  patch(s, 0.8, 0.1, 0.36, 1.78, '#5f616b', 1)
  // Rampa i dostawa
  s.box(0.8, 0, -0.62, 0.3, 0.12, 0.3, T.beton)
  parked(s, 0.8, -0.2, -Math.PI / 2, 12, 1)
  dumpsters(s, 0.8, -0.9, 2)
  s.box(0.82, 0, 0.84, 0.05, 1.1, 0.05, T.stal)
  s.box(0.82, 0.86, 0.84, 0.3, 0.26, 0.07, a, {bottom: true})
  sign(s, wall(0.82, 0.876, 0), name.slice(0, 1), 0, 0.99, 0.15, null, b, {neon: 1})
  sign(s, wall(0.82, 0.804, Math.PI), name.slice(0, 1), 0, 0.99, 0.15, null, b, {neon: 1})
  hedge(s, -0.94, 0.95, 0.5, 0.95, 0.1, 0.07)
  return shine(s, x + 0.3, 0.3, 2, '#ffe0a8', 1.2)
})

function slopePanelsRow(s: Shape, x: number, h: number, z: number, d: number): void {
  // Panele tylko na tej połowie dachu, na którą starczyło dotacji
  const at = (px: number, k: number): readonly [number, number, number] => [px, h + 0.42 * k + 0.056, z + (d / 2) * (1 - k) + 0.006]
  s.as({gloss: 0.9, season: 'odsniezany'}, q => {
    for (let i = 0; i < 5; i++)
      for (const [a, b] of [
        [0.3, 0.55],
        [0.58, 0.83]
      ] as const) {
        const l = x - 0.72 + i * 0.13
        q.quad(at(l, a), at(l + 0.12, a), at(l + 0.12, b), at(l, b), i % 2 ? '#1f3f78' : '#2a5194')
      }
  })
}

/** Stacja benzynowa: hot dog na dachu i toaleta na klucz */
export const stacjapaliw = variants(2, (v, random) => {
  const s = new Shape()
  const [a, b, name] = nth(
    [
      ['#cf3a2e', '#f2eee4', 'BENZYNA'],
      ['#2f8a5c', '#f0bf2a', 'PALIWO']
    ] as const,
    v
  )
  patch(s, 0, 0, 1.99, 1.99, '#666972', 0)
  paving(s, 0, 0.22, 1.5, 0.8, 0.25, '#a8a59d', 1)
  // Sklep
  const [z, w, d, h] = [-0.72, 1.4, 0.48, 0.56]
  shell(s, -0.2, 0, z, w, h, d, '#ece7da')
  const f = wallOf(-0.2, z, w, d, 0)
  shopfront(s, f, 0.1, 0, 1, 0.38, a, {door: 0.2, goods: ['#cf3a2e', '#2f78b0', '#f0bf2a', '#7fb347', '#f2eee4', '#c98a45']})
  slab(s, f, 0, 0.42, w + 0.02, 0.13, 0.05, a)
  sign(s, wall(-0.2, z + d / 2 + 0.05, 0), 'SKLEP - HOT DOGI', 0, 0.485, 0.06, null, b, {neon: 0.9})
  door(s, f, -0.56, T.stal, {wide: 0.13, h: 0.34, step: false})
  flatRoof(s, -0.2, h, z, w, d, '#dcd8cc', {h: 0.05})
  ac(s, -0.7, h + 0.012, z, 0.2)
  s.as({season: 'odsniezany'}, q => {
    const [x, y] = [0.02, h + 0.05]
    for (const k of [-0.2, 0.2]) q.box(x + k, y - 0.03, z, 0.03, 0.09, 0.03, T.stal)
    q.bevel(x, y + 0.05, z, 0.66, 0.13, 0.2, '#d89a52', {r: 0.055, bottom: true, top: '#e6b673'})
    q.bevel(x, y + 0.14, z, 0.78, 0.1, 0.1, '#b5452f', {r: 0.045, bottom: true, top: '#c95a40'})
    for (let i = 0; i < 9; i++) q.box(x - 0.3 + i * 0.075, y + 0.235, z + (i % 2 ? 0.02 : -0.02), 0.07, 0.016, 0.024, '#f2c12c')
  })
  // Wiata nad dystrybutorami
  const [cy, cz] = [0.86, 0.22]
  for (const x of [-0.42, 0.42]) {
    s.box(x, 0, cz, 0.08, cy, 0.08, '#d5d8d8')
    s.box(x, 0, cz, 0.28, 0.05, 0.56, T.beton)
    for (const k of [-0.18, 0.18]) {
      s.box(x, 0.05, cz + k, 0.11, 0.27, 0.13, a, {top: b})
      for (const m of [-1, 1])
        glass(s, q => plate(q, wall(x + m * 0.055, cz + k, (m * Math.PI) / 2), 0, 0.2, 0.08, 0.07, '#a9d0da', 0.004, 1))
      s.tube(
        [
          [x + 0.06, 0.24, cz + k + 0.05],
          [x + 0.11, 0.1, cz + k + 0.06],
          [x + 0.065, 0.16, cz + k - 0.05]
        ],
        0.008,
        T.czern,
        {sides: 3, caps: false}
      )
    }
  }
  s.box(0, cy, cz, 1.5, 0.14, 0.78, a, {top: '#d9d6cc', bottom: true})
  for (const k of [0, 1, 2, 3] as const) plate(s, wallOf(0, cz, 1.5, 0.78, k, cy), 0, 0.1, k % 2 ? 0.78 : 1.5, 0.025, b, 0.004)
  neon(s, q => {
    for (const x of [-0.42, 0.42])
      for (const k of [-0.2, 0.2]) q.box(x + (k > 0 ? 0.14 : -0.14), cy - 0.012, cz + k, 0.16, 0.012, 0.08, '#fff6dc', {bottom: true})
  })
  sign(s, wall(0, cz + 0.39, 0), name, 0, cy + 0.055, 0.075, null, b, {neon: 1})
  sign(s, wall(0, cz - 0.39, Math.PI), name, 0, cy + 0.055, 0.075, null, b, {neon: 1})
  parked(s, -0.17, cz + 0.02, Math.PI / 2, 1, 0.92)
  parked(s, 0.68, cz + 0.04, -Math.PI / 2, 10, 0.92)
  figure(s, -0.62, cz + 0.12, 0.29, '#2f78b0')
  // Totem z ceną, na którą lepiej nie patrzeć
  s.box(0.8, 0, 0.82, 0.3, 1.2, 0.08, '#ece7da', {top: a})
  for (const turn of [0, Math.PI]) {
    const q = wall(0.8, 0.82 + (turn ? -0.04 : 0.04), turn)
    plate(s, q, 0, 0.94, 0.3, 0.26, a, 0.004)
    sign(s, q, 'PB', 0, 1.07, 0.12, null, b, {neon: 1})
    for (const [i, t] of ['7.99', '9.15', '3.70'].entries())
      sign(s, q, t, 0, 0.8 - i * 0.17, 0.1, '#33363f', '#ffb84a', {wide: 0.26, deep: 0.006, pad: 0.02, neon: 1})
  }
  s.box(0.78, 0, -0.72, 0.18, 0.24, 0.12, '#f0bf2a').cylinder(0.62, 0, -0.72, 0.05, 0.28, '#cf3a2e', {sides: 6})
  lawn(s, -0.6, 0.86, 0.7, 0.2)
  bush(s, -0.8, 0.86, 0.07, 1)
  bush(s, -0.5, 0.86, 0.06, 2)
  if (random() < 0.6) figure(s, 0.2, -0.36, 0.28, '#6fa53c')
  shine(shine(s, 0, cz, 2.1, '#fff0cc', 1.4), 0.8, 0.8, 1.1, '#ffc27a', 0.6)
  return s
})

/** Myjnia: szczotki się kręcą, auto w pianie, a zaraz i tak zacznie padać */
export const myjnia = variants(2, v => {
  const s = new Shape()
  const a = v ? '#e0b32c' : '#2f78b0'
  patch(s, 0, 0, 0.99, 0.99, '#6f727b', 0)
  for (const x of [-0.42, 0.42]) s.box(x, 0, -0.06, 0.1, 0.6, 0.7, '#e3e6e4', {top: '#cfd3d2'})
  for (const x of [-0.42, 0.42])
    for (const [turn, m] of [
      [Math.PI / 2, 1],
      [-Math.PI / 2, -1]
    ] as const)
      plate(s, wall(x + m * 0.05, -0.06, turn), 0, 0.42, 0.7, 0.1, a, 0.004)
  s.box(0, 0.6, -0.06, 0.96, 0.1, 0.76, a, {bottom: true, top: '#dfe3e2'})
  sign(s, wall(0, 0.32, 0), 'MYJNIA', 0, 0.65, 0.07, null, T.biel, {neon: 1})
  glass(s, q => q.box(0, 0.7, -0.06, 0.5, 0.03, 0.4, '#a9d0da'))
  patch(s, 0, 0, 0.7, 0.98, '#8fb6c4', 1)
  parked(s, 0, 0.02, Math.PI / 2, v ? 0 : 2, 0.86)
  // Piana
  s.as({season: 'czysty', gloss: 0.3}, q => {
    for (const [i, [x, y, z]] of (
      [
        [0.02, 0.27, 0.1],
        [-0.08, 0.24, -0.06],
        [0.09, 0.24, -0.14],
        [0, 0.2, 0.26],
        [-0.13, 0.14, 0.16],
        [0.13, 0.13, 0.02],
        [0.05, 0.03, 0.4],
        [-0.2, 0.02, 0.34]
      ] as const
    ).entries())
      q.ico(x, y, z, 0.05 + (i % 3) * 0.012, '#fbfdfd', {seed: i})
  })
  const brush = new Shape()
  for (let i = 0; i < 10; i++) {
    const t = (i / 10) * Math.PI * 2
    const [c, n] = [Math.cos(t), Math.sin(t)]
    const k = i % 2 ? a : '#cf3a2e'
    brush
      .quad([0, 0, 0], [c * 0.1, 0, n * 0.1], [c * 0.1, 0.44, n * 0.1], [0, 0.44, 0], k)
      .quad([c * 0.1, 0, n * 0.1], [0, 0, 0], [0, 0.44, 0], [c * 0.1, 0.44, n * 0.1], shade(k, 0.8))
  }
  spin(s, {shape: brush, x: -0.25, y: 0.05, z: 0.12, axis: 'y', spins: 420})
  spin(s, {shape: brush, x: 0.25, y: 0.05, z: 0.12, axis: 'y', spins: -420})
  s.box(0.44, 0, 0.4, 0.07, 0.24, 0.07, a, {top: T.biel})
  for (const x of [-0.44]) figure(s, x, 0.42, 0.26, T.pomarancz)
  return shine(shine(s, 0, 0.42, 1.3, '#cfeaff', 1), 0, -0.45, 0.8, '#cfeaff', 0.6)
})

/** Parking piętrowy: na dachu zawsze są miejsca, ale nikt nie wierzy */
export const parking = variants(2, (v, random) => {
  const s = new Shape()
  const a = v ? '#cf5a3a' : '#2f78b0'
  paving(s, 0, 0, 1.99, 1.99, 0.33, '#a8a59d', 0)
  const [w, d, z, n, step] = [1.8, 1.5, -0.14, 4, 0.52]
  for (let i = 0; i <= n; i++) {
    const y = i * step
    s.box(0, y - (i ? 0.07 : 0), z, w, 0.07 + (i ? 0 : 0.02), d, '#b9b6ad', {bottom: i > 0, top: '#6a6d76'})
    for (const k of [0, 1, 2, 3] as const) {
      if (!i && k === 0) continue
      const q = wallOf(0, z, w, d, k, y)
      const long = k % 2 ? d : w
      slab(s, q, 0, -0.04, long, 0.2, 0.03, '#d8d5cc')
      slab(s, q, 0, 0.13, long, 0.03, 0.035, i % 2 ? a : T.biel)
    }
    if (i < n) {
      for (const x of [-0.86, -0.3, 0.3, 0.86]) for (const k of [-0.86, -0.14, 0.58]) s.box(x, y, k, 0.07, step - 0.07, 0.07, '#a8a59d')
      // Świetlówki i nosy aut widać przez szczeliny
      neon(s, q => q.box(0, y + step - 0.09, z, 1.5, 0.014, 0.05, '#fff2d0', {bottom: true}), 0.5)
      for (let k = 0; k < 6; k++)
        if (random() < 0.75) parked(s, -0.7 + k * 0.28, z + d / 2 - 0.36, Math.PI / 2, Math.floor(random() * 14), 0.86, y + 0.02)
    }
  }
  const top = n * step
  for (let k = 0; k < 6; k++) {
    patch2(s, -0.7 + k * 0.28 - 0.14, top + 0.004, z + 0.42, 0.016, 0.5)
    if (random() < 0.4) parked(s, -0.7 + k * 0.28, z + 0.44, -Math.PI / 2, nth([0, 3, 8, 11, 13], k), 0.86, top + 0.004)
  }
  // Klatka schodowa
  shell(s, 0.74, 0, z - 0.5, 0.36, top + 0.55, 0.36, a)
  flatRoof(s, 0.74, top + 0.55, z - 0.5, 0.36, 0.36, T.biel, {h: 0.04})
  glass(s, q => plate(q, wall(0.74, z - 0.319, 0), 0, top + 0.03, 0.16, 0.36, T.szyba, 0.006, 1))
  // Wielkie P świeci na trzy powiaty
  for (const [x, k, turn] of [
    [-0.55, z + d / 2 + 0.04, 0],
    [w / 2 + 0.04, z + 0.3, Math.PI / 2]
  ] as const) {
    const q = wall(x, k, turn)
    slab(s, q, 0, 1.28, 0.44, 0.58, 0.05, '#2458a0')
    neon(s, g => {
      slab(g, q, -0.09, 1.36, 0.08, 0.42, 0.012, T.biel, {from: 0.05})
      slab(g, q, 0.035, 1.7, 0.18, 0.08, 0.012, T.biel, {from: 0.05})
      slab(g, q, 0.035, 1.52, 0.18, 0.08, 0.012, T.biel, {from: 0.05})
      slab(g, q, 0.1, 1.52, 0.07, 0.26, 0.012, T.biel, {from: 0.05})
    })
  }
  // Szlaban i budka
  s.box(0.5, 0, 0.78, 0.18, 0.28, 0.18, '#ece7da', {top: a})
  glass(s, q => plate(q, wall(0.5, 0.871, 0), 0, 0.12, 0.12, 0.1, T.szyba, 0.004, 1))
  s.box(0.32, 0, 0.8, 0.04, 0.16, 0.04, T.zolty).box(0.12, 0.13, 0.8, 0.4, 0.025, 0.025, T.biel, {bottom: true})
  for (const x of [0, 0.16]) s.box(x, 0.129, 0.8, 0.07, 0.028, 0.028, T.czerwien, {bottom: true})
  sign(s, wall(0, z + d / 2 + 0.031, 0), 'WOLNE 0', 0.45, 0.62, 0.06, '#33363f', '#ff6a4a', {deep: 0.01, neon: 1})
  tree(s, -0.72, 0.82, 0.6, 4)
  tree(s, -0.36, 0.82, 0.5, 7)
  return shine(shine(s, 0, 0.75, 1.8, '#ffe9c0', 1), -0.55, 0.8, 1.3, '#9fc4ff', 0.7)
})

const patch2 = (s: Shape, x: number, y: number, z: number, w: number, d: number): Shape =>
  s.as({season: 'odsniezany'}, q =>
    q.quad([x - w / 2, y, z + d / 2], [x + w / 2, y, z + d / 2], [x + w / 2, y, z - d / 2], [x - w / 2, y, z - d / 2], T.biel)
  )

/** Galeria handlowa: szklany dach, fontanna i cztery takie same sklepy z butami */
export const galeria = variants(2, (v, random) => {
  const s = new Shape()
  const [a, name] = nth(
    [
      ['#8a4a7a', 'ZACISZE'],
      ['#c9782a', 'STARY PEKAES']
    ] as const,
    v
  )
  paving(s, 0, 0, 2.99, 2.99, 0.33, '#c4beb2', 0)
  const h = 1.5
  // Dwa skrzydła i szklany pasaż między nimi
  for (const m of [-1, 1]) {
    const [x, z, w, d] = [m * 0.94, -0.3, 1, 2.3]
    shell(s, x, 0, z, w, h, d, m < 0 ? '#d9cdb8' : '#c98f72')
    flatRoof(s, x, h, z, w, d, '#e6e1d6', {h: 0.1, floor: m < 0 ? '#7f9f55' : '#85868c'})
    for (const k of [0, 1, 2, 3] as const) {
      if ((m < 0 && k === 1) || (m > 0 && k === 3)) continue
      const q = wallOf(x, z, w, d, k)
      const long = k % 2 ? d : w
      const n = Math.round(long / 0.46)
      for (let i = 0; i < n; i++) {
        const at = ((i + 0.5) / n - 0.5) * long
        const c = nth(['#cf3a2e', '#2f78b0', '#f0bf2a', '#2f8a5c', '#33363f', '#c9629a'], i * 2 + k + (m > 0 ? 3 : 0))
        shopfront(s, q, at, 0, 0.34, 0.42, c, {goods: [c, '#f2eee4', '#c98a45']})
        slab(s, q, at, 0.48, 0.38, 0.05, 0.1, c)
        glass(s, g => plate(g, q, at, 0.72, 0.34, 0.5, T.szyba, 0.01, 1))
        plate(s, q, at, 0.72, 0.014, 0.5, T.biel, 0.014)
      }
      slab(s, q, 0, 0.6, long, 0.05, 0.03, '#f2eee4')
    }
  }
  const arc = (i: number): readonly [number, number] => [Math.cos((i / 8) * Math.PI) * 0.46, h + 0.02 + Math.sin((i / 8) * Math.PI) * 0.52]
  glass(s, q => {
    for (let i = 0; i < 8; i++) {
      const [[x0, y0], [x1, y1]] = [arc(i), arc(i + 1)]
      for (let k = 0; k < 7; k++) {
        const [z0, z1] = [0.93 - k * 0.34, 0.93 - (k + 1) * 0.34 + 0.02]
        q.quad([x0, y0, z0], [x0, y0, z1], [x1, y1, z1], [x1, y1, z0], (i + k) % 2 ? '#8fc4d4' : '#7ab4c8', 0.8)
      }
      q.tri([0, h, 0.94], [x0, y0, 0.94], [x1, y1, 0.94], '#a4d0dc', 1).tri([0, h, -1.44], [x1, y1, -1.44], [x0, y0, -1.44], '#7ab4c8', 0.6)
    }
    q.box(0, 0, -0.26, 0.9, h, 2.38, '#8fc4d4', {glow: 1})
  })
  for (let k = 0; k <= 7; k++)
    s.tube(
      Array.from({length: 9}, (_, i) => [arc(i)[0] * 1.02, arc(i)[1] * 1.005, 0.94 - k * 0.34] as const),
      0.016,
      T.biel,
      {sides: 4, caps: false}
    )
  // Portal
  for (const x of [-0.42, 0.42]) s.box(x, 0, 1, 0.1, 1.55, 0.14, a)
  s.box(0, 1.12, 1, 0.94, 0.3, 0.16, a, {bottom: true, top: shade(a, 1.2)})
  sign(s, wall(0, 1.081, 0), name, 0, 1.27, name.length > 8 ? 0.085 : 0.12, null, '#fff0d0', {neon: 1})
  slab(s, wall(0, 0.93, 0), 0, 0, 0.3, 0.44, 0.02, T.stal, {bottom: false})
  glass(s, q => plate(q, wall(0, 0.95, 0), 0, 0.02, 0.27, 0.4, '#a9d0da', 0.004, 1))
  // Dachy: ogród z leżakami i parking, na który nikt nie trafia
  for (const [i, z] of [-1.1, -0.6, -0.1, 0.4].entries()) tree(s, -0.94 + (i % 2 ? 0.2 : -0.2), z, 0.42, i + 3, 'kula', h + 0.01)
  parasol(s, -0.8, 0.62, 0.16, T.czerwien, T.biel, 0.34, h + 0.012)
  parasol(s, -1.12, 0.1, 0.16, T.zolty, T.biel, 0.34, h + 0.012)
  clutter(s, 0.94, h + 0.012, -0.7, 0.8, 1.2, random, 0.8)
  for (let i = 0; i < 3; i++) parked(s, 0.7 + i * 0.25, 0.4, Math.PI / 2, nth([1, 9, 3], i), 0.82, h + 0.014)
  // Plac z fontanną
  s.cylinder(0, 0, 1.26, 0.2, 0.06, T.beton, {sides: 10})
  s.as({gloss: 0.9, season: 'czysty'}, q =>
    q.cylinder(0, 0.055, 1.26, 0.17, 0.012, T.woda, {sides: 10}).lathe(
      0,
      0.06,
      1.26,
      [
        [0.014, 0],
        [0.04, 0.16],
        [0, 0.22]
      ],
      '#d9eef4',
      6
    )
  )
  for (const x of [-1.25, -0.8, 0.8, 1.25]) {
    s.box(x, 0, 1.2, 0.24, 0.09, 0.24, T.grafit, {top: T.ziemia})
    tree(s, x, 1.2, 0.62, Math.round(x * 6) + 14, 'topola', 0.06)
  }
  bench(s, -0.5, 1.28, 0)
  bench(s, 0.5, 1.28, 0)
  for (let i = 0; i < 4; i++) figure(s, -0.36 + i * 0.26, 1.06 + (i % 2) * 0.08, 0.29, nth(['#c9574b', '#6f93b8', '#e0b04a', '#8a4a7a'], i))
  globe(s, -0.32, 1.38, 0.44)
  globe(s, 0.32, 1.38, 0.44)
  shine(shine(shine(s, 0, 1.2, 2.4, '#ffe0c0', 1.4), -1.2, 1, 1.4, '#ffd0a0', 0.8), 1.2, 1, 1.4, '#ffd0a0', 0.8)
  return s
})

/** Biurowiec: kawa z automatu, na dachu piłkarzyki i nikt na nich nie gra */
export const biurowiec = variants(3, (v, random) => {
  const s = new Shape()
  const [skin, tint, name] = nth(
    [
      ['#e3e0d8', '#6f9fb8', 'ASAP SP Z O.O.'],
      ['#8f4f3a', '#7a9a9a', 'KREATYWNI'],
      ['#4b505b', '#86aebd', 'DEADLINE']
    ] as const,
    v
  )
  paving(s, 0, 0, 1.99, 1.99, 0.33, '#bdb9ae', 0)
  const blocks = [
    {x: -0.36, z: -0.36, w: 1.1, d: 1.1, h: 3.3 + v * 0.35},
    {x: 0.52, z: -0.18, w: 0.68, d: 1.24, h: 2}
  ]
  for (const [k, b] of blocks.entries()) {
    shell(s, b.x, 0, b.z, b.w, b.h, b.d, skin)
    const rows = Math.round((b.h - 0.55) / 0.42)
    const step = (b.h - 0.55) / rows
    for (const side of [0, 1, 2, 3] as const) {
      const q = wallOf(b.x, b.z, b.w, b.d, side)
      const long = side % 2 ? b.d : b.w
      const n = Math.round(long / 0.18)
      glass(s, g => plate(g, q, 0, 0.06, long - 0.1, 0.4, '#86aebd', 0.01, 1))
      for (let i = 1; i < n / 2; i++) plate(s, q, (i / (n / 2) - 0.5) * long, 0.06, 0.016, 0.4, skin, 0.014)
      for (let r = 0; r < rows; r++) {
        const y = 0.55 + r * step
        glass(s, g => {
          for (let i = 0; i < n; i++)
            plate(
              g,
              q,
              ((i + 0.5) / n - 0.5) * (long - 0.08),
              y + 0.07,
              (long - 0.08) / n - 0.018,
              step * 0.66,
              shade(tint, 0.94 + ((i + r) % 3) * 0.05),
              0.01,
              random() < 0.6 ? 1 : 0
            )
        })
        if (v === 1)
          for (let i = 0; i <= n; i += 2) slab(s, q, (i / n - 0.5) * (long - 0.06), y, 0.04, step, 0.03, shade(skin, 1.12), {bottom: false})
        else slab(s, q, 0, y + 0.01, long + 0.01, 0.03, v === 2 ? 0.02 : 0.045, v === 2 ? '#c9d0d6' : shade(skin, 1.05))
      }
    }
    flatRoof(s, b.x, b.h, b.z, b.w, b.d, shade(skin, 1.08), {h: 0.08, floor: k ? '#b98a55' : T.papa})
  }
  clutter(s, -0.36, blocks[0]!.h + 0.012, -0.3, 0.95, 0.7, random, 0.75)
  roofSign(s, -0.36, blocks[0]!.h + 0.012, 0.08, name, name.length > 10 ? 0.085 : 0.12, nth(['#5ac8ff', '#ffb74a', '#ff5a6a'], v))
  // Taras integracyjny
  parasol(s, 0.42, 0.18, 0.15, T.zolty, T.biel, 0.34, 2.012)
  table(s, 0.42, 0.18, T.biel, 2.012)
  s.box(0.62, 2.012, -0.3, 0.13, 0.09, 0.22, '#2f8a5c').box(0.62, 2.1, -0.3, 0.15, 0.02, 0.24, T.drewnoC)
  for (const k of [-0.07, 0.0, 0.07]) s.box(0.62, 2.105, -0.3 + k, 0.24, 0.01, 0.01, T.stal)
  figure(s, 0.47, -0.55, 0.28, '#e9ecee', {y: 2.012})
  // Wejście
  const f = wallOf(-0.36, -0.36, 1.1, 1.1, 0)
  slab(s, f, 0, 0.47, 0.5, 0.045, 0.3, nth(['#2f78b0', '#e0b04a', '#cf3a2e'], v))
  for (const a of [-0.2, 0.2]) {
    const [x, , z] = on(f, a, 0, 0.26)
    s.box(x, 0, z, 0.025, 0.47, 0.025, T.stal)
  }
  door(s, f, 0, '#33363f', {wide: 0.24, h: 0.4, step: false})
  if (v === 1) balcony(s, wallOf(0.52, -0.18, 0.68, 1.24, 0), 0, 0.97, 0.5, '#33363f', {deep: 0.13, stuff: 1})
  for (const [x, z] of [
    [-0.8, 0.72],
    [-0.36, 0.8],
    [0.8, 0.78]
  ] as const) {
    s.box(x, 0, z, 0.24, 0.08, 0.24, T.grafit, {top: T.ziemia})
    tree(s, x, z, 0.65, Math.round(x * 9 + 20), 'kula', 0.05)
  }
  // Hulajnogi porzucone w poprzek chodnika
  for (const [x, z, t] of [
    [0.18, 0.72, 0.4],
    [0.32, 0.86, 1.3],
    [0.42, 0.66, -0.5]
  ] as const) {
    s.add(
      new Shape()
        .box(0, 0.02, 0, 0.17, 0.014, 0.035, '#3fc07a', {bottom: true})
        .box(0.08, 0.02, 0, 0.012, 0.18, 0.012, T.czern)
        .box(0.08, 0.19, 0, 0.012, 0.012, 0.08, T.czern, {bottom: true})
        .box(-0.07, 0, 0, 0.035, 0.035, 0.012, T.czern)
        .box(0.09, 0, 0, 0.035, 0.035, 0.012, T.czern),
      x,
      0.01,
      z,
      t
    )
  }
  bench(s, -0.58, 0.9, 0)
  shine(shine(s, -0.36, 0.45, 1.7, '#dff0ff', 1), 0.55, 0.7, 1.3, '#dff0ff', 0.7)
  return s
})

/** Targowisko: skarpetki trzy pary za dychę, a truskawki „nasze, nie z importu” */
export const targ = variants(3, (v, random) => {
  const s = new Shape()
  patch(s, 0, 0, 1.99, 1.99, '#a8a196', 0)
  paving(s, 0, 0, 1.9, 0.44, 0.22, '#c2bdb1', 1)
  const colors = ['#cf3a2e', '#2f8a5c', '#e5822c', '#2f78b0', '#8a4a9a', '#e0b32c', '#c9577a']
  const goods = [
    ['#d8453a', '#7fb347', '#f0bf2a'],
    ['#8a5a34', '#d8a25a', '#f2eee4'],
    ['#6f93b8', '#c9574b', '#33363f'],
    ['#e98fa8', '#f2eee4', '#f0bf2a']
  ]
  let k = v
  for (const z of [-0.72, 0.5]) {
    for (const x of [-0.72, -0.24, 0.24, 0.72]) {
      const c = nth(colors, k * 3)
      const [w, d] = [0.42, 0.34]
      const g = nth(goods, k++)
      for (const [px, pz] of [
        [-1, -1],
        [1, -1],
        [-1, 1],
        [1, 1]
      ] as const)
        s.box(x + (px * w) / 2, 0, z + (pz * d) / 2, 0.016, pz > 0 ? 0.36 : 0.44, 0.016, T.stal)
      // Lada z towarem w skrzynkach
      s.box(x, 0, z + 0.03, w * 0.94, 0.13, 0.2, '#d9cdb8', {top: T.drewnoJ})
      for (let i = 0; i < 4; i++) {
        const px = x - w * 0.35 + i * w * 0.235
        s.box(px, 0.13, z + 0.06, 0.085, 0.03, 0.12, T.drewno)
        s.box(px, 0.155, z + 0.06, 0.075, 0.025, 0.1, nth(g, i), {taper: 0.75})
      }
      const n = 6
      for (let i = 0; i < n; i++) {
        const [l, r] = [x - w / 2 - 0.02 + ((w + 0.04) * i) / n, x - w / 2 - 0.02 + ((w + 0.04) * (i + 1)) / n]
        const p = i % 2 ? T.biel : c
        const [f, b, m] = [z + d / 2 + 0.05, z - d / 2 - 0.03, z - 0.02]
        s.quad([l, 0.35, f], [r, 0.35, f], [r, 0.49, m], [l, 0.49, m], p).quad(
          [r, 0.41, b],
          [l, 0.41, b],
          [l, 0.49, m],
          [r, 0.49, m],
          shade(p, 0.93)
        )
        s.quad([l, 0.31, f], [r, 0.31, f], [r, 0.35, f], [l, 0.35, f], shade(p, 0.88)).quad(
          [r, 0.35, f],
          [l, 0.35, f],
          [l, 0.49, m],
          [r, 0.49, m],
          shade(p, 0.6)
        )
      }
      figure(s, x + (k % 2 ? 0.07 : -0.08), z - 0.1, 0.29, nth(colors, k * 2 + 1), {hair: nth(['#5a3f2c', '#cfd0cc', '#c9574b'], k)})
    }
  }
  // Wieszak ze skarpetkami
  for (const x of [-0.5, 0.1]) s.box(x, 0, -0.18, 0.016, 0.3, 0.016, T.stal)
  s.box(-0.2, 0.29, -0.18, 0.62, 0.012, 0.012, T.stal, {bottom: true})
  s.as({sway: 0.2, season: 'czysty'}, q => {
    for (let i = 0; i < 11; i++)
      q.box(-0.47 + i * 0.054, 0.17, -0.18, 0.026, 0.12, 0.012, nth(colors, i + v), {bottom: true}).box(
        -0.46 + i * 0.054,
        0.165,
        -0.172,
        0.036,
        0.025,
        0.026,
        nth(colors, i + v),
        {bottom: true}
      )
  })
  for (let i = 0; i < 7; i++)
    figure(
      s,
      -0.75 + i * 0.25,
      0.02 + ((i * 7) % 3) * 0.08,
      0.27 + (i % 3) * 0.02,
      nth(['#6f93b8', '#c9574b', '#e0b04a', '#6fa53c', '#efe6d2'], i + v)
    )
  // Żuk z ziemniakami
  parked(s, 0.62, -0.18, 0.1, 12, 0.95)
  for (let i = 0; i < 4; i++) s.ico(0.42 + (i % 2) * 0.09, 0.045 + (i > 1 ? 0.06 : 0), -0.4, 0.055, '#c9a46a', {squash: 1.1, seed: i})
  for (const x of [-0.95, 0.95]) s.box(x, 0, 0.92, 0.05, 0.72, 0.05, T.stal)
  s.box(0, 0.62, 0.92, 1.95, 0.15, 0.03, '#2f8a5c', {bottom: true})
  sign(s, wall(0, 0.936, 0), 'TARGOWISKO', 0, 0.695, 0.09, null, '#fff0c0', {neon: 0.9})
  sign(s, wall(0, 0.904, Math.PI), 'TARGOWISKO', 0, 0.695, 0.09, null, '#fff0c0', {neon: 0.9})
  dumpsters(s, -0.82, -0.16, 1)
  if (random() < 0.5) bench(s, 0.8, 0.12, 0)
  return shine(shine(s, -0.5, 0.1, 1.5, '#ffd9a0', 0.9), 0.5, 0.1, 1.5, '#ffd9a0', 0.9)
})

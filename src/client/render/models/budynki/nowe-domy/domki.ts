import {Shape, shade, type Vec} from '../../../kit.ts'
import {
  balcony,
  bench,
  bush,
  chimney,
  door,
  figure,
  flowers,
  gableRoof,
  hedge,
  lawn,
  neon,
  nth,
  on,
  pane,
  panes,
  parasol,
  paving,
  plate,
  shell,
  shine,
  slab,
  T,
  table,
  tree,
  wall,
  wallOf
} from '../../miasto/klocki.ts'
import {beam, stick, turned} from '../../tools.ts'
import {boki, bryla, koza, krag, kura, lukowe, odmiany, placek, schodki, szczapy} from '../czesci.ts'
import {czesc, okragla, smuzka} from '../uslugi/klocki.ts'

// Domki z charakterem: jeden pomysł na dom i ani jednego takiego samego. Front na +Z.

const {PI, cos, sin} = Math
const TAU = PI * 2
const LAKA = ['#8fb04c', '#98b355', '#86a848'] as const
const dzialka = (s: Shape, v: number): Shape => lawn(s, 0, 0, 0.99, 0.99, nth(LAKA, v))

/** Muchomor z drzwiami: grzybiarze pukają, zanim utną */
export const grzybdom = odmiany(3, (s, v, random) => {
  const c = nth(['#d8342a', '#d8742a', '#a8344a'], v)
  dzialka(s, v)
  placek(s, 0, 0.3, 0.2, '#cdb684', v + 1)
  const [x, z] = [-0.03, -0.1]
  s.lathe(
    x,
    0,
    z,
    [
      [0.31, 0],
      [0.27, 0.12],
      [0.235, 0.34],
      [0.22, 0.56],
      [0.25, 0.64]
    ],
    ['#e4dcc4', '#efe8d2', '#f4eedc', '#e4dcc4'],
    13
  )
  // Kapelusz z blaszkami od spodu
  s.as({season: 'odsniezany', gloss: 0.35}, q => {
    q.lathe(
      x,
      0.6,
      z,
      [
        [0.24, 0.03],
        [0.47, 0]
      ],
      ['#efe0c0'],
      16
    )
    q.lathe(
      x,
      0.6,
      z,
      [
        [0.47, 0],
        [0.475, 0.05],
        [0.42, 0.2],
        [0.3, 0.34],
        [0.15, 0.42],
        [0, 0.44]
      ],
      [shade(c, 0.85), c, shade(c, 1.04), shade(c, 1.1), shade(c, 1.15)],
      16
    )
    for (let i = 0; i < 16; i += 1) {
      const t = (i / 16) * TAU + 0.1
      if (i % 2) stick(q, [x + cos(t) * 0.24, 0.625, z + sin(t) * 0.24], [x + cos(t) * 0.46, 0.597, z + sin(t) * 0.46], 0.009, '#d8c49c')
    }
    for (const [t, k, r] of [
      [0.5, 0.42, 0.075],
      [1.7, 0.4, 0.065],
      [2.8, 0.42, 0.08],
      [4, 0.41, 0.07],
      [5.2, 0.42, 0.065],
      [1.1, 0.25, 0.06],
      [3.2, 0.24, 0.07],
      [5.6, 0.2, 0.05],
      [2.2, 0.08, 0.05]
    ] as const)
      q.ico(x + cos(t) * k, 0.6 + 0.44 * Math.sqrt(1 - (k / 0.5) ** 2) - 0.012, z + sin(t) * k, r, '#fbf6e8', {squash: 0.45, detail: 1})
  })
  const f = okragla(x, z, 0.262)
  krag(s, f, 0, 0.27, 0.12, T.drewnoC, 0.012, 0, 10)
  plate(s, f, 0, 0, 0.24, 0.27, T.drewnoC, 0.012)
  krag(s, f, 0, 0.26, 0.095, '#4f8a4a', 0.02, 0, 10)
  plate(s, f, 0, 0, 0.19, 0.26, '#4f8a4a', 0.02)
  s.as({season: 'czysty'}, q => krag(q, f, 0, 0.27, 0.04, '#ffcf8a', 0.026, 1, 8))
  plate(s, f, 0.06, 0.15, 0.02, 0.03, T.zolty, 0.026)
  for (const t of [0.95, -0.95]) {
    const w = okragla(x, z, 0.245, t)
    krag(s, w, 0, 0.38, 0.072, T.drewnoC, 0.004, 0, 9)
    s.as({season: 'czysty'}, q => krag(q, w, 0, 0.38, 0.052, '#8fc0d0', 0.009, 1, 9))
  }
  // Lukarna w kapeluszu i komin z małym grzybkiem
  pane(s, wall(x, z + 0.43, 0), 0, 0.68, 0.1, 0.1, random, {frame: '#fbf6e8', lit: 1})
  s.box(x, 0.66, z + 0.37, 0.15, 0.15, 0.12, shade(c, 0.9)).box(x, 0.81, z + 0.38, 0.19, 0.025, 0.15, '#fbf6e8')
  s.cylinder(x + 0.2, 0.86, z - 0.12, 0.034, 0.2, '#efe8d2', {sides: 7})
  s.as({season: 'odsniezany'}, q =>
    q.lathe(
      x + 0.2,
      1.05,
      z - 0.12,
      [
        [0.08, 0],
        [0.06, 0.04],
        [0, 0.065]
      ],
      [c, shade(c, 1.1)],
      8
    )
  )
  smuzka(s, x + 0.2, 1.13, z - 0.12, 0.18, '#f2efe8', 0.018)
  // Grzybki w ogródku, ślimak na drodze do pracy
  for (const [px, pz, k] of [
    [0.36, 0.3, 1],
    [0.43, 0.18, 0.7],
    [-0.38, 0.34, 0.85]
  ] as const) {
    s.cylinder(px, 0, pz, 0.022 * k, 0.1 * k, '#f4eedc', {sides: 6})
    s.as({season: 'odsniezany'}, q =>
      q.lathe(
        px,
        0.08 * k,
        pz,
        [
          [0.07 * k, 0],
          [0.055 * k, 0.045 * k],
          [0, 0.065 * k]
        ],
        [c, shade(c, 1.12)],
        8
      )
    )
  }
  s.box(-0.2, 0, 0.4, 0.13, 0.025, 0.035, '#d8b070')
    .ico(-0.21, 0.05, 0.4, 0.042, '#a8653f', {detail: 1})
    .tube(
      [
        [-0.14, 0.02, 0.4],
        [-0.125, 0.07, 0.41]
      ],
      0.006,
      '#d8b070',
      {sides: 3}
    )
  figure(s, 0.18, 0.36, 0.3, '#3f6fa8', {hair: '#d8342a'})
  s.as({season: 'trawa'}, q => q.ico(0.4, 0.02, -0.36, 0.1, '#8fb04c', {squash: 0.6}))
  tree(s, -0.42, -0.42, 0.5, v)
  return void shine(s, 0, 0.3, 0.8, '#ffd090', 0.7)
})

/** Barka: doniczki na dachu, rower na dziobie i kaczka na etacie */
export const barka = odmiany(3, (s, v, random) => {
  const [a, b] = nth(
    [
      ['#2f5a4a', '#d8453a'],
      ['#24406e', '#f0b41c'],
      ['#7a2f3a', '#e8dcc0']
    ] as const,
    v
  )
  // Kawałek przystani: woda i pomost
  s.as({gloss: 1, season: 'czysty'}, q => q.box(0, 0, 0, 0.99, 0.02, 0.99, '#46a0c4', {top: '#4fabce'}))
  for (const [x, z] of [
    [-0.3, 0.36],
    [0.32, -0.4],
    [0.1, 0.42]
  ] as const)
    s.as({gloss: 1, season: 'czysty'}, q => q.box(x, 0.02, z, 0.16, 0.002, 0.014, '#a8dcec'))
  for (let i = 0; i < 8; i++) s.box(-0.42 + i * 0.12, 0.05, 0.42, 0.11, 0.02, 0.15, i % 2 ? '#b08a5a' : '#a07c4e', {bottom: true})
  for (const x of [-0.44, 0, 0.44]) s.cylinder(x, 0, 0.36, 0.022, 0.15, T.drewnoC, {sides: 6})
  // Kadłub z podniesionym dziobem
  const z = -0.04
  const plan = (k: number, w: number): [number, number][] => [
    [-0.44 * k, z + w],
    [0.3 * k, z + w],
    [0.47 * k, z + w * 0.4],
    [0.47 * k, z - w * 0.4],
    [0.3 * k, z - w],
    [-0.44 * k, z - w]
  ]
  bryla(
    s,
    [
      {y: 0.01, plan: plan(0.92, 0.17)},
      {y: 0.14, plan: plan(1, 0.24)},
      {y: 0.19, plan: plan(1.01, 0.25)}
    ],
    level => (level ? b : a)
  )
  // Nadbudówka z firankami
  shell(s, -0.08, 0.19, z, 0.6, 0.3, 0.38, '#f2eee4')
  const [f, r, bk, l] = boki(-0.08, z, 0.6, 0.38, 0.19)
  plate(s, f, 0, 0, 0.6, 0.06, a, 0.004)
  for (const x of [-0.2, 0]) pane(s, f, x, 0.11, 0.13, 0.12, random, {frame: a, lit: 1, flowers: true})
  door(s, f, 0.2, b, {wide: 0.13, h: 0.27, step: false})
  for (const x of [-0.18, 0.08]) {
    krag(s, bk, x, 0.17, 0.055, '#d9a93c', 0.004, 0, 9)
    s.as({season: 'czysty'}, q => krag(q, bk, x, 0.17, 0.04, '#8fc0d0', 0.009, 1, 9))
  }
  pane(s, r, 0, 0.11, 0.2, 0.12, random, {frame: a, lit: 1})
  pane(s, l, 0, 0.11, 0.2, 0.12, random, {frame: a, lit: 1})
  s.box(-0.08, 0.49, z, 0.68, 0.03, 0.46, b, {bottom: true, top: '#b9b4aa'})
  // Ogród na dachu i komin
  for (const [i, x] of [-0.32, -0.16, 0.0].entries()) {
    s.box(x, 0.52, z + 0.13, 0.13, 0.05, 0.08, '#b5593a')
    s.as({season: 'kwiat'}, q =>
      q.ico(x - 0.03, 0.6, z + 0.13, 0.036, nth(['#d8453a', '#f0bf2a', '#ef8fa6'], i + v)).ico(x + 0.035, 0.59, z + 0.13, 0.036, '#6fa53c')
    )
  }
  s.cylinder(0.12, 0.52, z - 0.1, 0.034, 0.15, '#23242b', {sides: 7}).cylinder(0.12, 0.67, z - 0.1, 0.05, 0.02, '#23242b', {
    sides: 7,
    r2: 0.016
  })
  smuzka(s, 0.12, 0.7, z - 0.1, 0.22, '#f2efe8', 0.018)
  figure(s, -0.3, z - 0.08, 0.27, '#8c6bb8', {y: 0.5, hair: '#c98a3f'})
  // Rower i koło ratunkowe
  const kolko = (x: number, y: number, r2: number, c: string): void => {
    s.as({season: 'czysty'}, q =>
      q.tube(
        Array.from({length: 10}, (_, i): Vec => [x + cos((i / 9) * TAU) * r2, y + sin((i / 9) * TAU) * r2, z + 0.02]),
        0.007,
        c,
        {sides: 3, caps: false}
      )
    )
  }
  kolko(0.31, 0.26, 0.065, '#23242b')
  kolko(0.43, 0.26, 0.065, '#23242b')
  stick(s, [0.31, 0.26, z + 0.02], [0.36, 0.35, z + 0.02], 0.007, b)
  stick(s, [0.36, 0.35, z + 0.02], [0.43, 0.26, z + 0.02], 0.007, b)
  s.box(0.335, 0.35, z + 0.02, 0.04, 0.012, 0.02, '#23242b')
  // Kaczki
  for (const [x, k, t] of [
    [0.12, 0.29, 0.4],
    [-0.02, 0.31, 0.6]
  ] as const) {
    const q = new Shape()
      .look({season: 'czysty'})
      .ico(0, 0.03, 0, 0.036, '#f2eee4', {squash: 0.8})
      .ico(0.03, 0.07, 0, 0.021, '#3f7a4a')
      .box(0.055, 0.062, 0, 0.02, 0.008, 0.014, '#e5a02c')
    s.add(q, x, 0.015, k, t)
  }
  figure(s, 0.3, 0.42, 0.33, '#e8b02a', {y: 0.06, hair: '#33343c'})
  s.box(-0.36, 0.07, 0.42, 0.1, 0.07, 0.08, '#b98a50')
  stick(s, [0.36, 0.28, 0.44], [0.47, 0.42, 0.24], 0.006, T.drewnoC)
  return void shine(s, 0, 0.26, 0.8, '#ffd090', 0.7)
})

/** Trulli: trzy białe stożki z kamienia */
export const trulli = odmiany(3, (s, v, random) => {
  dzialka(s, v)
  paving(s, 0, 0.32, 0.98, 0.33, 0.165, '#d8c9a8', 1)
  const kamien = ['#8a8580', '#9c968f', '#a8a29a', '#928c86'] as const
  const stozek = (x: number, z: number, r: number, h: number, wys: number, znak: number): void => {
    s.cylinder(x, 0, z, r, h, '#f4f1e8', {sides: 12, r2: r * 0.96})
    const n = 5
    for (let i = 0; i < n; i++) {
      const [k0, k1] = [1 - i / n, 1 - (i + 1) / n]
      const R = r * 1.08
      s.lathe(
        x,
        h + (wys * i) / n,
        z,
        [
          [R * k0 + 0.012, -0.01],
          [R * k0 + 0.012, 0.02],
          [R * k1 + 0.02, wys / n]
        ],
        [shade(nth(kamien, i), 0.8), nth(kamien, i + v)],
        12,
        i * 0.2
      )
    }
    s.cylinder(x, h + wys - 0.03, z, 0.035, 0.06, '#f4f1e8', {sides: 7}).ico(x, h + wys + 0.06, z, 0.038, '#f4f1e8', {detail: 1})
    // Biały znak na połaci
    s.as({season: 'odsniezany'}, q => {
      const p = (a: number, y: number): Vec => [x + a, h + y, z + r * 1.1 * (1 - y / wys) + 0.022]
      if (znak === 0)
        q.quad(p(-0.05, 0.17), p(-0.03, 0.17), p(-0.03, 0.28), p(-0.05, 0.28), '#fbf8f0').quad(
          p(-0.095, 0.215),
          p(0.015, 0.215),
          p(0.015, 0.24),
          p(-0.095, 0.24),
          '#fbf8f0'
        )
      else if (znak === 1) for (const a of [-0.05, 0.05]) q.tri(p(a - 0.04, 0.14), p(a + 0.04, 0.14), p(a, 0.24), '#fbf8f0')
    })
  }
  stozek(-0.2, -0.08, 0.26, 0.42, 0.46, 0)
  stozek(0.24, -0.16, 0.21, 0.38, 0.4, 1)
  stozek(0.0, -0.34, 0.16, 0.36, 0.34, 2)
  s.box(0.05, 0, -0.12, 0.22, 0.38, 0.2, '#f4f1e8', {top: '#9c968f'})
  const f = okragla(-0.2, -0.08, 0.262)
  lukowe(s, f, 0, 0.0, 0.17, 0.28, '#d8d2c4', random, 1)
  door(s, okragla(-0.2, -0.08, 0.27), 0, nth(['#2f6fa8', '#4f8a4a', '#a8452f'], v), {wide: 0.15, h: 0.35, step: false})
  pane(s, okragla(0.24, -0.16, 0.21, 0.1), 0, 0.17, 0.1, 0.11, random, {
    frame: nth(['#2f6fa8', '#4f8a4a', '#a8452f'], v),
    lit: 1,
    flowers: true
  })
  pane(s, okragla(-0.2, -0.08, 0.262, -1.3), 0, 0.17, 0.09, 0.1, random, {frame: '#d8d2c4'})
  // Drzewko oliwne, stolik i kot na murku
  s.tube(
    [
      [0.4, 0, 0.18],
      [0.37, 0.14, 0.17],
      [0.41, 0.26, 0.19]
    ],
    0.024,
    '#8a7560',
    {sides: 5}
  )
  s.as({season: 'igly'}, q => q.ico(0.4, 0.34, 0.19, 0.12, ['#8fa06a', '#9caa78', '#7f925c'], {jag: 0.15, squash: 0.8, seed: v}))
  table(s, 0.12, 0.32, '#f4f1e8', 0.012)
  figure(s, 0.0, 0.33, 0.27, '#f0bf2a', {y: 0.05, hair: '#33343c'})
  figure(s, -0.32, 0.36, 0.33, '#2a2b33', {hair: '#cfd0cc'})
  for (let i = 0; i < 6; i++) s.ico(0.2 + i * 0.055, 0.035, 0.44, 0.04, nth(kamien, i), {squash: 0.8, seed: i})
  s.box(0.33, 0.07, 0.44, 0.07, 0.04, 0.03, '#e89a4a').ico(0.37, 0.12, 0.44, 0.024, '#e89a4a')
  for (const x of [-0.46, -0.02]) s.cylinder(x, 0, 0.22, 0.03, 0.05, '#b5593a', {sides: 6, r2: 0.038}).ico(x, 0.08, 0.22, 0.036, '#d8453a')
  return void shine(s, -0.1, 0.28, 0.8, '#ffd090', 0.7)
})

/** Domek mikro na kółkach: wszystko ma, tylko pojedynczo */
export const tinyhouse = odmiany(3, (s, v, random) => {
  const [a, b] = nth(
    [
      ['#a86a3f', '#33343c'],
      ['#4f6a5a', '#d8a45a'],
      ['#e8dfce', '#3f6f8a']
    ] as const,
    v
  )
  dzialka(s, v + 1)
  const [x, z, w, d] = [-0.04, -0.12, 0.66, 0.36]
  s.box(x, 0.09, z, w + 0.08, 0.04, d + 0.02, '#33343c', {bottom: true}).box(x - 0.44, 0.09, z, 0.16, 0.025, 0.03, '#33343c', {
    bottom: true
  })
  for (const k of [-0.09, 0.09])
    for (const m of [-1, 1]) s.barrel(x + k, 0.07, z + m * 0.17, 0.07, 0.05, '#26272e', {along: 'z', sides: 9, cap: '#c3c9d2'})
  const y = 0.13
  shell(s, x, y, z, w, 0.5, d, a)
  const [f, r, bk, l] = boki(x, z, w, d, y)
  for (const [q, wide] of [
    [f, w],
    [r, d],
    [bk, w],
    [l, d]
  ] as const)
    for (let i = 1; i < 7; i++) plate(s, q, 0, i * 0.072, wide, 0.006, shade(a, 0.8), 0.003)
  // Jednospadowy dach z lukarną antresoli
  s.quad(
    [x - w / 2 - 0.04, y + 0.62, z + d / 2 + 0.06],
    [x + w / 2 + 0.04, y + 0.62, z + d / 2 + 0.06],
    [x + w / 2 + 0.04, y + 0.46, z - d / 2 - 0.05],
    [x - w / 2 - 0.04, y + 0.46, z - d / 2 - 0.05],
    b
  )
  s.box(x, y + 0.585, z + d / 2 + 0.05, w + 0.08, 0.035, 0.02, shade(b, 1.2), {bottom: true})
  s.quad(on(f, -w / 2, 0.5, 0), on(f, w / 2, 0.5, 0), on(f, w / 2, 0.61, 0), on(f, -w / 2, 0.61, 0), a)
  for (const [q, m] of [
    [r, 1],
    [l, -1]
  ] as const)
    s.tri(on(q, (m * -d) / 2, 0.5, 0), on(q, (m * d) / 2, m > 0 ? 0.49 : 0.49, 0), on(q, (m * -d) / 2, 0.6, 0), a).tri(
      on(q, (m * d) / 2, 0.49, 0),
      on(q, (m * -d) / 2, 0.5, 0),
      on(q, (m * -d) / 2, 0.6, 0),
      a
    )
  s.as({season: 'czysty', gloss: 0.7}, q => plate(q, f, -0.16, 0.04, 0.24, 0.42, '#8fc0d0', 0.008, 1))
  for (const px of [-0.28, -0.16, -0.04]) plate(s, f, px, 0.03, 0.016, 0.44, b, 0.012)
  door(s, f, 0.17, b, {wide: 0.16, h: 0.38, step: false})
  panes(s, r, [0], [0.18], 0.16, 0.15, random, {frame: b, lit: 1})
  panes(s, bk, [-0.18, 0.12], [0.24], 0.14, 0.1, random, {frame: b, lit: 1})
  // Taras z palet i girlanda
  for (let i = 0; i < 6; i++)
    s.box(x - 0.27 + i * 0.11, 0.07, z + d / 2 + 0.13, 0.1, 0.02, 0.22, i % 2 ? T.drewnoJ : '#c29a62', {bottom: true})
  s.box(x, 0, z + d / 2 + 0.13, 0.62, 0.07, 0.18, T.drewnoC)
  figure(s, x - 0.22, z + d / 2 + 0.14, 0.27, '#f0bf2a', {y: 0.1, hair: '#c98a3f'})
  s.box(x - 0.22, 0.09, z + d / 2 + 0.13, 0.09, 0.05, 0.09, '#3f8a8a')
  neon(s, q => {
    for (let i = 0; i < 6; i++)
      q.box(x - 0.3 + i * 0.12, y + 0.44 - (i % 2) * 0.02, z + d / 2 + 0.07, 0.02, 0.025, 0.02, '#ffd27a', {bottom: true})
  })
  // Wszystko, co się nie zmieściło, stoi na trawniku
  s.box(0.38, 0, 0.12, 0.16, 0.24, 0.12, '#f2eee4').box(0.38, 0.12, 0.182, 0.15, 0.006, 0.004, '#8f9aa5')
  s.bevel(0.32, 0, 0.36, 0.26, 0.08, 0.12, '#a8455a', {r: 0.02}).box(0.32, 0.08, 0.31, 0.26, 0.09, 0.03, '#a8455a')
  s.barrel(-0.44, 0.07, 0.34, 0.06, 0.014, '#23242b', {along: 'z', sides: 9}).barrel(-0.3, 0.07, 0.34, 0.06, 0.014, '#23242b', {
    along: 'z',
    sides: 9
  })
  stick(s, [-0.44, 0.07, 0.34], [-0.36, 0.17, 0.34], 0.007, b)
  stick(s, [-0.36, 0.17, 0.34], [-0.3, 0.07, 0.34], 0.007, b)
  tree(s, 0.4, -0.38, 0.72, v + 2)
  hedge(s, -0.47, -0.46, 0.2, -0.46, 0.13)
  return void shine(s, -0.1, 0.2, 0.9, '#ffd8a0', 0.8)
})

/** Czerwony dom z trawą na dachu i kozą, która pilnuje, żeby nie urosła */
export const rorbu = odmiany(3, (s, v, random) => {
  const a = nth(['#a8352a', '#3f5a6a', '#d8a83f'], v)
  dzialka(s, v)
  const [x, z, w, d, h] = [0, -0.12, 0.74, 0.5, 0.46]
  for (const px of [-0.3, 0, 0.3])
    for (const k of [-0.18, 0.18]) s.ico(px, 0.03, z + k, 0.06, '#8f8d8a', {squash: 0.8, seed: Math.round(px * 9)})
  shell(s, x, 0.06, z, w, h, d, a)
  const [f, r, bk, l] = boki(x, z, w, d, 0.06)
  for (const [q, wide] of [
    [f, w],
    [r, d],
    [bk, w],
    [l, d]
  ] as const) {
    const n = Math.round(wide / 0.074)
    for (let i = 1; i < n; i++) plate(s, q, -wide / 2 + (i * wide) / n, 0, 0.008, h, shade(a, 0.82), 0.003)
    for (const m of [-1, 1]) plate(s, q, m * (wide / 2 - 0.014), 0, 0.028, h, '#f7f3ea', 0.006)
  }
  const okno = {frame: '#f7f3ea', bars: [1, 1], lit: 0.9} as const
  door(s, f, 0.02, '#f7f3ea', {wide: 0.17, h: 0.36, frame: '#f7f3ea', step: false})
  panes(s, f, [-0.24, 0.25], [0.14], 0.13, 0.16, random, okno)
  for (const q of [r, l]) panes(s, q, [0], [0.14], 0.14, 0.16, random, okno)
  panes(s, bk, [-0.2, 0.2], [0.14], 0.13, 0.16, random, okno)
  // Dach z grubej darni
  s.as({season: 'trawa'}, q => gableRoof(q, x, 0.06 + h, z, w, 0.36, d, '#7fa844', {eave: 0.08, verge: 0.06, thick: 0.07}))
  for (const m of [-1, 1]) {
    s.tri([x + (m * w) / 2, 0.06 + h, z + (m * d) / 2], [x + (m * w) / 2, 0.06 + h, z - (m * d) / 2], [x + (m * w) / 2, h + 0.42, z], a)
    beam(
      s,
      [x - w / 2 - 0.07, 0.06 + h - 0.09, z + m * (d / 2 + 0.085)],
      [x + w / 2 + 0.07, 0.06 + h - 0.09, z + m * (d / 2 + 0.085)],
      0.03,
      0.03,
      '#f7f3ea',
      {caps: true}
    )
  }
  pane(s, wall(x + w / 2, z, PI / 2), 0, h + 0.12, 0.1, 0.1, random, okno)
  s.as({season: 'trawa', sway: 0.4}, q => {
    for (let i = 0; i < 16; i++) {
      const [px, k] = [-0.36 + ((i * 7) % 16) * 0.048, ((i * 5) % 9) / 9 - 0.5]
      const py = 0.06 + h + 0.36 * (1 - Math.abs(k) * 1.75) + 0.09
      q.cylinder(px, py, z + k * 0.5, 0.02, 0.06, nth(['#9abb58', '#8fb04c', '#a8c25f'], i), {sides: 4, r2: 0})
    }
  })
  s.as({season: 'kwiat'}, q => {
    for (const [px, k] of [
      [-0.22, 0.2],
      [0.12, 0.13],
      [0.3, 0.24],
      [-0.05, 0.27]
    ] as const)
      q.ico(px, 0.06 + h + 0.36 * (1 - k * 3.4) + 0.12, z + k, 0.022, nth(['#f2eee4', '#f0bf2a', '#e98fa8'], Math.round(px * 20) + 9))
  })
  koza(s, 0.16, 0.06 + h + 0.41, z, 0.5)
  chimney(s, -0.2, 0.06 + h + 0.28, z - 0.05, 0.22, '#8f8d8a', 0.1)
  smuzka(s, -0.2, h + 0.62, z - 0.05, 0.22, '#f2efe8', 0.02)
  // Suszące się dorsze i łódka
  for (const px of [-0.44, -0.12]) for (const m of [-0.05, 0.05]) stick(s, [px, 0, 0.36 + m * 1.6], [px, 0.3, 0.36], 0.01, T.drewnoC)
  stick(s, [-0.47, 0.29, 0.36], [-0.09, 0.29, 0.36], 0.01, T.drewno)
  for (let i = 0; i < 5; i++)
    s.as({season: 'czysty'}, q =>
      q.lathe(
        -0.4 + i * 0.06,
        0.12,
        0.36,
        [
          [0.004, 0],
          [0.018, 0.02],
          [0.02, 0.1],
          [0, 0.16]
        ],
        ['#c9c4b0', '#d8d2be', '#bdb7a2'],
        5
      )
    )
  figure(s, 0.08, 0.36, 0.33, '#f0b41c', {hair: '#e8c98a'})
  const lodz = new Shape()
  bryla(
    lodz,
    [
      {
        y: 0,
        plan: [
          [-0.14, 0.03],
          [0.1, 0.03],
          [0.16, 0],
          [0.1, -0.03],
          [-0.14, -0.03]
        ]
      },
      {
        y: 0.075,
        plan: [
          [-0.17, 0.06],
          [0.12, 0.06],
          [0.22, 0],
          [0.12, -0.06],
          [-0.17, -0.06]
        ]
      }
    ],
    () => '#f7f3ea',
    true
  )
  lodz
    .box(-0.03, 0.07, 0, 0.2, 0.012, 0.07, T.drewnoC)
    .box(-0.08, 0.075, 0, 0.03, 0.012, 0.11, T.drewnoJ)
    .box(0.04, 0.075, 0, 0.03, 0.012, 0.11, T.drewnoJ)
  s.add(lodz, 0.3, 0, 0.38, 0.25)
  tree(s, 0.44, -0.4, 0.56, v, 'swierk')
  return void shine(s, 0, 0.24, 0.8, '#ffd090', 0.7)
})

/** Leśniczówka: poroże nad drzwiami i jeleń, który przyszedł je odebrać */
export const lesniczowka = odmiany(3, (s, v, random) => {
  dzialka(s, v)
  placek(s, 0.05, 0.32, 0.26, '#b89a68', v + 3)
  const bal = nth(
    [
      ['#8a5a33', '#9c6a3e'],
      ['#7a5a40', '#8c6a4c'],
      ['#a0703f', '#b27e4a']
    ] as const,
    v
  )
  const dach = nth(['#3f6f4a', '#6a4a3a', '#4f5f6a'], v)
  const [x, z, w, d, h] = [-0.05, -0.14, 0.68, 0.48, 0.46]
  shell(s, x, 0.05, z, w - 0.03, h, d - 0.03, bal[0])
  s.box(x, 0, z, w + 0.02, 0.05, d + 0.02, '#8f8d8a')
  for (let i = 0; i < 5; i++)
    for (const m of [-1, 1]) {
      s.barrel(x, 0.1 + i * 0.09, z + (m * d) / 2 - m * 0.02, 0.046, w + 0.08, nth(bal, i), {along: 'x', sides: 5})
      s.barrel(x + (m * w) / 2 - m * 0.02, 0.14 + i * 0.09, z, 0.046, d + 0.08, nth(bal, i + 1), {along: 'z', sides: 5})
    }
  const f = wall(x, z + d / 2 + 0.028, 0, 0.05)
  door(s, f, 0.12, dach, {wide: 0.18, h: 0.38, frame: '#d8c090', step: false, lamp: true})
  panes(s, f, [-0.18], [0.14], 0.2, 0.17, random, {frame: '#d8c090', bars: [1, 1], shutters: dach, flowers: true, lit: 1})
  for (const k of [1, 3] as const)
    pane(s, wallOf(x, z, w + 0.055, d, k, 0.05), 0, 0.14, 0.15, 0.17, random, {frame: '#d8c090', bars: [1, 1], lit: 1})
  gableRoof(s, x, 0.05 + h, z, w + 0.02, 0.42, d + 0.02, dach, {wall: bal[0], eave: 0.12, verge: 0.09, thick: 0.045})
  s.box(x - 0.18, h + 0.2, z - 0.08, 0.13, 0.42, 0.12, '#8f8d8a').box(x - 0.18, h + 0.62, z - 0.08, 0.16, 0.03, 0.15, '#6f6d6a')
  smuzka(s, x - 0.18, h + 0.66, z - 0.08, 0.24, '#f2efe8', 0.022)
  // Poroże nad drzwiami
  const rogi = (q: Shape, px: number, y: number, pz: number, k: number, c: string): void => {
    for (const m of [-1, 1]) {
      q.tube(
        [
          [px, y, pz],
          [px + m * 0.05 * k, y + 0.06 * k, pz],
          [px + m * 0.06 * k, y + 0.15 * k, pz]
        ],
        0.009 * k,
        c,
        {sides: 4, r2: 0.004}
      )
      q.tube(
        [
          [px + m * 0.05 * k, y + 0.06 * k, pz],
          [px + m * 0.11 * k, y + 0.1 * k, pz]
        ],
        0.007 * k,
        c,
        {sides: 3}
      )
      q.tube(
        [
          [px + m * 0.056 * k, y + 0.1 * k, pz],
          [px + m * 0.02 * k, y + 0.14 * k, pz]
        ],
        0.006 * k,
        c,
        {sides: 3}
      )
    }
  }
  rogi(s, x + 0.12, 0.5, z + d / 2 + 0.05, 0.8, '#e8dcc0')
  // Jeleń zagląda do okna
  const j = new Shape()
  j.box(0, 0.17, 0, 0.26, 0.12, 0.1, '#a8683a', {bottom: true})
  for (const px of [-0.1, 0.1]) for (const m of [-0.03, 0.03]) j.box(px, 0, m, 0.022, 0.18, 0.022, '#8a5230')
  j.tube(
    [
      [0.11, 0.26, 0],
      [0.17, 0.38, 0]
    ],
    0.04,
    '#a8683a',
    {sides: 6, r2: 0.032}
  )
    .box(0.2, 0.37, 0, 0.11, 0.055, 0.055, '#a8683a', {bottom: true})
    .box(0.262, 0.375, 0, 0.018, 0.03, 0.035, '#33262a', {bottom: true})
    .box(-0.135, 0.24, 0, 0.02, 0.05, 0.04, '#f2eee4')
  const r2 = new Shape()
  rogi(r2, 0, 0.42, 0, 1.1, '#d8c090')
  j.add(r2, 0.17, 0, 0, PI / 2)
  s.add(j, -0.3, 0.005, 0.32, 0.9, 1.05)
  figure(s, 0.24, 0.32, 0.33, '#4f6f45', {hair: '#4f6f45'})
  s.box(0.24, 0.34, 0.32, 0.13, 0.012, 0.13, '#4f6f45')
  szczapy(s, 0.38, 0.06, 0.18, PI / 2)
  tree(s, 0.4, -0.36, 1.0, v, 'swierk')
  tree(s, -0.44, -0.42, 0.75, v + 1, 'swierk')
  s.cylinder(0.4, 0, 0.38, 0.05, 0.07, '#8a6a4a', {sides: 7, top: '#d8b880'})
  return void shine(s, 0.05, 0.28, 0.8, '#ffc27a', 0.7)
})

/** Wagon na kawałku toru: odjazd od lat zapowiadany, od lat odwoływany */
export const wagondom = odmiany(3, (s, v, random) => {
  const [a, b] = nth(
    [
      ['#3f6f4a', '#e8dcb8'],
      ['#7a2f34', '#e8d2a0'],
      ['#2f4f7a', '#dfe4e6']
    ] as const,
    v
  )
  dzialka(s, v + 1)
  const z = -0.14
  s.as({season: 'odsniezany'}, q => q.box(0, 0, z, 0.99, 0.03, 0.42, '#a89f94'))
  for (let i = 0; i < 9; i++) s.box(-0.44 + i * 0.11, 0.03, z, 0.05, 0.02, 0.4, '#6f5a48')
  for (const m of [-0.13, 0.13]) s.box(0, 0.05, z + m, 0.99, 0.024, 0.024, '#b9c0c8')
  for (const x of [-0.36, -0.22, 0.22, 0.36])
    for (const m of [-0.14, 0.14]) s.barrel(x, 0.13, z + m, 0.058, 0.03, '#33343c', {along: 'z', sides: 9, cap: '#8f9aa5'})
  for (const x of [-0.29, 0.29]) s.box(x, 0.13, z, 0.28, 0.04, 0.26, '#3f434d', {bottom: true})
  // Pudło z zaokrąglonym dachem
  const [w, d, y, h] = [0.9, 0.38, 0.19, 0.36]
  s.box(0, y - 0.03, z, w + 0.04, 0.03, d + 0.02, '#33343c', {bottom: true})
  shell(s, 0, y, z, w, h, d, a)
  const [f, r, bk, l] = boki(0, z, w, d, y)
  for (const q of [f, bk]) plate(s, q, 0, 0.15, w, 0.17, b, 0.003)
  for (const q of [r, l]) plate(s, q, 0, 0.15, d, 0.17, b, 0.003)
  const dach = Array.from({length: 7}, (_, i): [number, number] => {
    const t = (i / 6) * PI
    return [cos(t) * (d / 2 + 0.03), sin(t) * 0.11]
  })
  for (let i = 0; i < 6; i++) {
    const [p, q] = [dach[i]!, dach[i + 1]!]
    s.quad(
      [-w / 2 - 0.03, y + h + p[1], z + p[0]],
      [w / 2 + 0.03, y + h + p[1], z + p[0]],
      [w / 2 + 0.03, y + h + q[1], z + q[0]],
      [-w / 2 - 0.03, y + h + q[1], z + q[0]],
      i % 2 ? '#5a5f68' : '#666b75'
    )
    for (const m of [-1, 1]) {
      const [u, k] = m > 0 ? [p, q] : [q, p]
      s.tri(
        [m * (w / 2 + 0.028), y + h + u[1], z + u[0]],
        [m * (w / 2 + 0.028), y + h + k[1], z + k[0]],
        [m * (w / 2 + 0.028), y + h, z],
        b
      )
    }
  }
  for (const x of [-0.37, -0.22, -0.07, 0.3]) pane(s, f, x, 0.17, 0.1, 0.13, random, {frame: '#d9a93c', lit: 0.95})
  for (const x of [-0.33, -0.16, 0, 0.16, 0.33]) pane(s, bk, x, 0.17, 0.1, 0.13, random, {frame: '#d9a93c', lit: 0.8})
  door(s, f, 0.12, shade(a, 0.75), {wide: 0.14, h: 0.33, frame: '#d9a93c', step: false})
  pane(s, r, 0, 0.17, 0.14, 0.13, random, {frame: '#d9a93c', lit: 1})
  s.cylinder(-0.26, y + h + 0.08, z, 0.03, 0.17, '#33343c', {sides: 7}).cylinder(-0.26, y + h + 0.25, z, 0.046, 0.02, '#33343c', {
    sides: 7,
    r2: 0.014
  })
  smuzka(s, -0.26, y + h + 0.28, z, 0.22, '#f2efe8', 0.018)
  // Peron z walizką, zegar i podróżny, który już tu mieszka
  s.box(0.06, 0, 0.26, 0.72, 0.1, 0.22, '#c2bbad', {top: '#d5cfc2'})
  s.box(0.06, 0.1, 0.17, 0.72, 0.003, 0.025, '#f0bf2a')
  figure(s, -0.12, 0.27, 0.33, '#7a5a8a', {y: 0.1, hair: '#cfd0cc'})
  s.box(-0.22, 0.1, 0.29, 0.07, 0.09, 0.05, '#8a5a33')
  s.box(0.34, 0.1, 0.27, 0.02, 0.42, 0.02, '#33343c')
  krag(s, wall(0.34, 0.285, 0), 0, 0.54, 0.055, '#f7f5ee', 0.004, 0, 10)
  plate(s, wall(0.34, 0.285, 0), 0, 0.54, 0.008, 0.042, '#23242b', 0.008)
  plate(s, wall(0.34, 0.285, 0), 0.012, 0.535, 0.028, 0.008, '#23242b', 0.008)
  s.barrel(0.34, 0.54, 0.272, 0.066, 0.02, '#33343c', {along: 'z', sides: 10})
  for (const x of [0.12, 0.2])
    s.cylinder(x, 0.1, 0.3, 0.03, 0.045, '#b5593a', {sides: 6, r2: 0.038}).ico(x, 0.18, 0.3, 0.038, x > 0.15 ? '#d8453a' : '#f0bf2a')
  // Kozioł oporowy na końcu toru
  s.box(0.47, 0.05, z, 0.04, 0.18, 0.34, '#d8342a')
  for (const m of [-0.1, 0.1]) s.box(0.448, 0.12, z + m, 0.006, 0.05, 0.09, '#f7f5ee')
  bush(s, -0.44, 0.34, 0.07, v)
  flowers(s, -0.06, 0.44, 0.5, 0.07, v + 1)
  return void shine(s, 0, 0.2, 0.9, '#ffd090', 0.8)
})

/** Dom z klocków: wypustki na dachu, czerwony na niebieskim */
export const klockowy = odmiany(3, (s, v, random) => {
  const k = nth(
    [
      ['#d8342a', '#f0bf2a', '#2f6fb0', '#3f9a5a'],
      ['#2f6fb0', '#f7f5ee', '#d8342a', '#f0bf2a'],
      ['#f0bf2a', '#3f9a5a', '#e8762a', '#2f6fb0']
    ] as const,
    v
  )
  s.as({season: 'odsniezany', gloss: 0.3}, q => {
    q.box(0, 0, 0, 0.98, 0.03, 0.98, '#5fae4a')
    for (let i = 0; i < 6; i++)
      for (let m = 0; m < 6; m++) if (m > 3) q.cylinder(-0.41 + i * 0.164, 0.03, -0.41 + m * 0.164, 0.045, 0.024, '#66b651', {sides: 6})
  })
  const klocek = (x: number, y: number, z: number, nx: number, nz: number, h: number, c: string, wyp = 0): void => {
    // `wyp` to ile rzędów wypustek od brzegu: te pod wyższym klockiem i tak nikną
    s.as({gloss: 0.4, season: 'odsniezany'}, q => {
      const u = 0.123
      q.box(x, y, z, nx * u - 0.004, h - 0.004, nz * u - 0.004, c, {bottom: true})
      for (let i = 0; i < nx; i++)
        for (let m = 0; m < nz; m++)
          if (Math.min(i, m, nx - 1 - i, nz - 1 - m) < wyp)
            q.cylinder(x + (i - (nx - 1) / 2) * u, y + h - 0.004, z + (m - (nz - 1) / 2) * u, 0.036, 0.026, shade(c, 1.05), {sides: 6})
    })
  }
  // Ściany: na przemian ułożone cegły, od frontu dziura na drzwi
  const [z, y0, h] = [-0.13, 0.03, 0.125]
  for (let r = 0; r < 4; r++) {
    const y = y0 + r * h
    klocek(0, y, z - 0.2, 6, 1, h, nth(k, r))
    klocek(-0.308, y, z + 0.06, 1, 3, h, nth(k, r + 1))
    klocek(0.308, y, z + 0.06, 1, 3, h, nth(k, r + 1))
    klocek(0, y, z, 4, 2, h, shade(nth(k, r), 0.7))
    if (r === 3) klocek(0, y, z + 0.185, 6, 1, h, nth(k, r))
    else {
      klocek(-0.246, y, z + 0.185, 2, 1, h, nth(k, r))
      klocek(0.246, y, z + 0.185, 2, 1, h, nth(k, r))
    }
  }
  const f = wall(0, z + 0.248, 0, y0)
  door(s, wall(0, z + 0.19, 0, y0), 0, k[2], {wide: 0.2, h: 0.36, frame: '#f7f5ee', step: false})
  for (const x of [-0.26, 0.26]) pane(s, f, x, 0.13, 0.13, 0.13, random, {frame: '#f7f5ee', bars: [1, 1], lit: 1})
  for (const m of [-1, 1])
    pane(s, wall(m * 0.371, z + 0.04, (m * PI) / 2, y0), 0, 0.16, 0.14, 0.13, random, {frame: '#f7f5ee', bars: [1, 1], lit: 1})
  // Schodkowy dach z wypustkami
  klocek(0, y0 + 0.5, z, 7, 5, 0.08, k[1], 1)
  klocek(0, y0 + 0.58, z, 5, 3, 0.1, k[0])
  klocek(0, y0 + 0.68, z, 5, 3, 0.02, k[0], 2)
  klocek(-0.123, y0 + 0.7, z, 1, 1, 0.22, '#f7f5ee', 1)
  // Ludzik z klocków, kwiatek i klocek, na który ktoś nadepnie
  const p = czesc({gloss: 0.4})
  p.box(-0.032, 0, 0, 0.056, 0.13, 0.07, '#2f6fb0')
    .box(0.032, 0, 0, 0.056, 0.13, 0.07, '#2f6fb0')
    .box(0, 0.13, 0, 0.13, 0.12, 0.075, '#d8342a', {taper: 0.8})
  p.cylinder(0, 0.25, 0, 0.044, 0.075, '#f6cf33', {sides: 10}).cylinder(0, 0.325, 0, 0.022, 0.016, '#f6cf33', {sides: 8})
  for (const m of [-1, 1])
    p.tube(
      [
        [m * 0.06, 0.23, 0],
        [m * 0.095, 0.17, 0.03],
        [m * 0.09, 0.14, 0.06]
      ],
      0.018,
      '#d8342a',
      {sides: 5}
    )
      .ico(m * 0.09, 0.135, 0.068, 0.02, '#f6cf33')
      .box(m * 0.016, 0.292, 0.043, 0.009, 0.012, 0.006, '#23242b')
  p.box(0, 0.27, 0.044, 0.034, 0.006, 0.005, '#23242b')
  s.add(p, -0.18, 0.03, 0.32, 0.15, 1.05)
  figure(s, 0.14, 0.4, 0.33, '#8c6bb8', {y: 0.03})
  klocek(0.33, 0.03, 0.34, 2, 1, 0.09, k[3], 1)
  s.cylinder(-0.38, 0.03, 0.36, 0.012, 0.16, '#3f9a5a', {sides: 5})
  s.as({gloss: 0.4, season: 'odsniezany'}, q => {
    for (let i = 0; i < 5; i++)
      q.cylinder(-0.38 + cos((i / 5) * TAU) * 0.034, 0.18, 0.36 + sin((i / 5) * TAU) * 0.034, 0.024, 0.02, '#ef8fa6', {sides: 6})
    q.cylinder(-0.38, 0.19, 0.36, 0.018, 0.02, '#f0bf2a', {sides: 6})
    // Drzewko z klocków
    q.cylinder(0.42, 0.03, 0.04, 0.03, 0.12, '#8a5a33', {sides: 6})
    for (const [i, r] of [0.075, 0.06, 0.04].entries())
      q.cylinder(0.42, 0.13 + i * 0.09, 0.04, r, 0.1, shade('#3f9a5a', 1 + i * 0.06), {sides: 8, r2: r * 0.55})
  })
  return void shine(s, 0, 0.28, 0.9, '#ffd8a0', 0.7)
})

/** Silos z drzwiami: mieszkanie okrągłe, więc sprzątać można bez końca */
export const silosdom = odmiany(3, (s, v, random) => {
  const c = nth(['#c3c9ce', '#c98a5a', '#8fa8a0'], v)
  dzialka(s, v + 1)
  placek(s, 0.02, 0.32, 0.24, '#cdb684', v)
  const walec = (x: number, z: number, r: number, h: number): void => {
    for (let i = 0; i < Math.round(h / 0.1); i++)
      s.cylinder(x, i * 0.1, z, r, 0.1, i % 2 ? c : shade(c, 0.9), {sides: 14, r2: r * (i % 2 ? 0.985 : 1.012)})
    s.lathe(
      x,
      h,
      z,
      [
        [r + 0.035, -0.02],
        [r + 0.035, 0.0],
        [r * 0.45, r * 0.42],
        [0.05, r * 0.6],
        [0, r * 0.6]
      ],
      [shade(c, 0.6), shade(c, 0.8), shade(c, 0.88), T.stal],
      14
    )
  }
  walec(-0.16, -0.12, 0.28, 1.2)
  walec(0.29, -0.2, 0.18, 0.7)
  for (const [x, z, r, t, y] of [
    [-0.16, -0.12, 0.285, 0.45, 0.5],
    [-0.16, -0.12, 0.285, -0.35, 0.84],
    [-0.16, -0.12, 0.285, 0.35, 0.86],
    [-0.16, -0.12, 0.285, -1.2, 0.4],
    [-0.16, -0.12, 0.285, 2.6, 0.6],
    [0.29, -0.2, 0.185, 0.15, 0.3],
    [0.29, -0.2, 0.185, 1.3, 0.3]
  ] as const)
    pane(s, okragla(x, z, r, t), 0, y, 0.12, 0.16, random, {frame: '#33343c', lit: 0.85})
  door(s, okragla(-0.16, -0.12, 0.288), 0, nth(['#d8842a', '#3f6f8a', '#a83f34'], v), {
    wide: 0.18,
    h: 0.4,
    frame: '#33343c',
    step: false,
    lamp: true
  })
  // Balkon na samej górze, drabina w koszu
  const b = okragla(-0.16, -0.12, 0.28, -0.15)
  balcony(s, b, 0, 0.8, 0.3, '#33343c', {deep: 0.12, h: 0.11})
  const g = on(b, 0, 0.8, 0.08)
  figure(s, g[0], g[2], 0.28, '#f0bf2a', {y: 0.8, hair: '#c98a3f'})
  for (const m of [-0.03, 0.03]) stick(s, [-0.445, 0, -0.12 + m], [-0.445, 1.22, -0.12 + m], 0.007, T.stal)
  for (let i = 0; i < 10; i++) s.box(-0.445, 0.08 + i * 0.12, -0.12, 0.008, 0.008, 0.06, T.stal)
  s.box(0.07, 0.42, -0.16, 0.16, 0.14, 0.12, '#33343c', {bottom: true})
  kura(s, 0.3, 0.32, 1.4)
  kura(s, 0.4, 0.24, 3.8, '#ece6da')
  // Traktorek pamięta, czym to miejsce było
  for (const m of [-0.06, 0.06])
    s.barrel(0.12, 0.06, 0.36 + m, 0.06, 0.03, '#23242b', {along: 'z', sides: 8, cap: '#f0bf2a'}).barrel(
      0.27,
      0.036,
      0.36 + m,
      0.036,
      0.024,
      '#23242b',
      {along: 'z', sides: 7, cap: '#f0bf2a'}
    )
  s.box(0.2, 0.06, 0.36, 0.2, 0.06, 0.07, '#d8342a', {bottom: true})
    .box(0.12, 0.12, 0.36, 0.05, 0.05, 0.06, '#33343c')
    .cylinder(0.25, 0.12, 0.36, 0.008, 0.07, '#33343c', {sides: 4})
  figure(s, -0.3, 0.34, 0.33, '#3f6fa8', {hair: '#c9b04a'})
  s.as({season: 'zboze'}, q => {
    for (const [x, z] of [
      [0.4, -0.42],
      [0.24, -0.44]
    ] as const)
      q.barrel(x, 0.07, z, 0.07, 0.12, '#d9b04a', {along: 'z', sides: 9, cap: '#c99c38'})
  })
  return void shine(s, -0.1, 0.3, 0.8, '#ffd090', 0.7)
})

/** Krzywy domek: ani jednej pionowej ściany, a stoi */
export const krzywy = odmiany(3, (s, v, random) => {
  const [a, b, c] = nth(
    [
      ['#f0d9a0', '#c9563a', '#3f7a8a'],
      ['#b8d4c4', '#7a4a7a', '#d8842a'],
      ['#f0b8a8', '#3f6a5a', '#c9a02c']
    ] as const,
    v
  )
  paving(s, 0, 0, 0.99, 0.99, 0.2, '#c9bda6')
  const q = new Shape()
  const [w, d, h] = [0.82, 0.56, 0.98]
  // Najpierw prosty dom, potem fala
  const n = 8
  for (const k of [0, 2] as const)
    for (let i = 0; i < n; i++)
      for (let r = 0; r < 4; r++) {
        const f = wallOf(0, 0, w, d, k)
        const [x0, x1] = [-w / 2 + (i * w) / n, -w / 2 + ((i + 1) * w) / n]
        q.quad(on(f, x0, (r * h) / 4, 0), on(f, x1, (r * h) / 4, 0), on(f, x1, ((r + 1) * h) / 4, 0), on(f, x0, ((r + 1) * h) / 4, 0), a)
      }
  for (const k of [1, 3] as const) for (let r = 0; r < 4; r++) plate(q, wallOf(0, 0, w, d, k), 0, (r * h) / 4, d, h / 4, shade(a, 0.94), 0)
  const f = wallOf(0, 0, w, d, 0)
  door(q, f, -0.02, b, {wide: 0.2, h: 0.4, frame: '#fbf6e8', step: false})
  slab(q, f, 0, 0.44, w + 0.03, 0.035, 0.05, '#fbf6e8')
  for (const x of [-0.27, 0.25]) pane(q, f, x, 0.15, 0.17, 0.19, random, {frame: c, bars: [1, 1], lit: 1})
  for (const x of [-0.26, 0, 0.26]) pane(q, f, x, 0.57, 0.15, 0.22, random, {frame: c, bars: [1, 1], lit: 0.9, flowers: true})
  for (const k of [1, 3] as const)
    for (const y of [0.17, 0.58]) pane(q, wallOf(0, 0, w, d, k), 0, y, 0.16, 0.2, random, {frame: c, bars: [1, 1]})
  // Dach falą, dachówki jak łuska
  const dach = (x: number): number => h + 0.05 + sin(x * 7 + v) * 0.07 + (x < 0 ? 0.1 : 0)
  for (let i = 0; i < n; i++) {
    const [x0, x1] = [-w / 2 - 0.05 + (i * (w + 0.1)) / n, -w / 2 - 0.05 + ((i + 1) * (w + 0.1)) / n]
    for (const [k0, k1, y0, y1] of [
      [d / 2 + 0.09, d / 4, 0, 0.2],
      [d / 4, 0, 0.2, 0.32]
    ] as const)
      for (const m of [1, -1]) {
        const [u, t] = m > 0 ? [x0, x1] : [x1, x0]
        q.quad(
          [u, dach(u) + y0 - 0.06, m * k0],
          [t, dach(t) + y0 - 0.06, m * k0],
          [t, dach(t) + y1 - 0.06, m * k1],
          [u, dach(u) + y1 - 0.06, m * k1],
          shade(b, 0.94 + ((i + (y0 ? 1 : 0)) % 2) * 0.1)
        )
      }
    for (const m of [1, -1]) {
      const [u, t] = m > 0 ? [x0, x1] : [x1, x0]
      q.quad([u, h - 0.02, m * d * 0.5], [t, h - 0.02, m * d * 0.5], [t, dach(t) - 0.0, m * d * 0.5], [u, dach(u) - 0.0, m * d * 0.5], a)
      q.quad(
        [t, dach(t) - 0.1, m * (d / 2 + 0.09)],
        [u, dach(u) - 0.1, m * (d / 2 + 0.09)],
        [u, dach(u) - 0.06, m * (d / 2 + 0.09)],
        [t, dach(t) - 0.06, m * (d / 2 + 0.09)],
        '#fbf6e8'
      ).quad(
        [u, dach(u) - 0.1, m * (d / 2 + 0.09)],
        [t, dach(t) - 0.1, m * (d / 2 + 0.09)],
        [t, dach(t) - 0.06, m * (d / 2 + 0.09)],
        [u, dach(u) - 0.06, m * (d / 2 + 0.09)],
        '#fbf6e8'
      )
    }
  }
  for (const m of [1, -1]) {
    const x = (m * w) / 2
    q.tri([x, h - 0.03, (m * d) / 2], [x, h - 0.03, (-m * d) / 2], [x, dach(x) + 0.24, 0], shade(a, 0.94))
    q.tri([x, h - 0.03, (m * d) / 2], [x, dach(x) + 0.24, 0], [x, dach(x) - 0.03, (m * d) / 2], shade(a, 0.94)).tri(
      [x, h - 0.03, (-m * d) / 2],
      [x, dach(x) - 0.03, (-m * d) / 2],
      [x, dach(x) + 0.24, 0],
      shade(a, 0.94)
    )
  }
  // Wszystko płynie w bok z wysokością
  const p = q.position
  for (let i = 0; i < p.length; i += 3) {
    const [x, y, z] = [p[i]!, p[i + 1]!, p[i + 2]!]
    p[i] = x * (1 + sin(y * 4 + v) * 0.07) + sin(y * 5.2 + v * 0.9) * 0.05
    p[i + 1] = y + (y > 0.02 ? sin(x * 6 + v * 1.4) * 0.035 * Math.min(1, y * 3) : 0)
    p[i + 2] = z + sin(y * 4.4 + x * 3) * 0.018 * Math.min(1, y * 3)
  }
  s.add(q, 0, 0, -0.14)
  s.add(
    turned(new Shape().box(0, 0, 0, 0.1, 0.4, 0.1, '#a5563f').box(0.03, 0.38, 0, 0.13, 0.03, 0.13, '#84402f'), 0, 0, -0.22),
    0.2,
    1.08,
    -0.2
  )
  smuzka(s, 0.31, 1.5, -0.2, 0.22, '#f2efe8', 0.02)
  // Krzywa latarnia, krzywa ławka i ktoś z poziomicą
  s.tube(
    [
      [0.4, 0, 0.34],
      [0.37, 0.2, 0.34],
      [0.43, 0.38, 0.34],
      [0.37, 0.5, 0.34]
    ],
    0.014,
    '#33343c',
    {sides: 5}
  )
  neon(s, g => g.ico(0.36, 0.55, 0.34, 0.05, '#fff0c0', {detail: 1}))
  figure(s, -0.12, 0.34, 0.33, '#e07a2a', {hair: '#f0bf2a'})
  s.add(
    turned(
      new Shape().box(0, 0, 0, 0.18, 0.03, 0.02, '#f0bf2a', {bottom: true}).box(0, 0.006, 0.011, 0.03, 0.018, 0.004, '#8aff9a'),
      0,
      0,
      0.18
    ),
    -0.12,
    0.2,
    0.42
  )
  s.add(turned(bench(new Shape(), 0, 0, 0, T.drewno), 0, 0, 0.06), 0.18, 0.005, 0.38)
  for (const x of [-0.4, -0.3])
    s.cylinder(x, 0, 0.3, 0.034, 0.055, '#b5593a', {sides: 6, r2: 0.042}).ico(x, 0.1, 0.3, 0.045, '#6fa53c', {jag: 0.2})
  return void shine(s, 0, 0.3, 0.9, '#ffd8a0', 0.8)
})

/** Kopuła geodezyjna: trójkąty z drewna i szkła */
export const kopula = odmiany(3, (s, v, random) => {
  const c = nth(['#c98a4b', '#e8e4da', '#5f7f8a'], v)
  dzialka(s, v)
  placek(s, 0, 0.34, 0.2, '#cdbb92', v + 1)
  s.as({season: 'odsniezany'}, q => q.cylinder(0, 0, -0.08, 0.44, 0.04, T.drewnoJ, {sides: 16, top: '#d5ab6e'}))
  // Półkula z dwudziestościanu: co trzeci trójkąt jest oknem
  const kula = new Shape().ico(0, 0, 0, 0.38, c, {detail: 1})
  const p = kula.position
  const q = new Shape().look({season: 'odsniezany', gloss: 0.3})
  let nr = 0
  for (let i = 0; i < p.length; i += 9) {
    const pt = (k: number): Vec => [p[i + k]!, Math.max(0, p[i + k + 1]! + 0.09), p[i + k + 2]!]
    const [a, b, d] = [pt(0), pt(3), pt(6)]
    if (a[1] + b[1] + d[1] < 0.02) continue
    nr++
    const okno = (nr * 7 + v) % 5 < 2 && a[1] + b[1] + d[1] > 0.2
    if (okno) q.as({season: 'czysty', gloss: 1}, g => g.tri(a, b, d, '#7fb4cc', random() < 0.7 ? 1 : 0))
    else q.tri(a, b, d, shade(c, 0.92 + (nr % 4) * 0.05))
    // Listwy na krawędziach
    for (const [u, w] of [
      [a, b],
      [b, d]
    ] as const)
      if (u[1] + w[1] > 0.05) stick(q, u, w, 0.007, nth(['#7a5030', '#4b4f58', '#2f434c'], v))
  }
  s.add(q, 0, 0.04, -0.08, 0.3)
  // Wejście w drewnianym tunelu
  s.box(0, 0.04, 0.27, 0.28, 0.4, 0.16, T.drewno).box(0, 0.44, 0.28, 0.34, 0.03, 0.22, '#4b4f58', {bottom: true})
  door(s, wall(0, 0.35, 0, 0.04), 0, nth(['#3f7a6a', '#d8842a', '#c9483a'], v), {
    wide: 0.18,
    h: 0.36,
    frame: '#f2eee4',
    step: false,
    lamp: true
  })
  parasol(s, 0.36, 0.34, 0.13, '#f0bf2a', '#f7f3ea', 0.36)
  figure(s, 0.34, 0.4, 0.27, '#8c6bb8', {y: 0.03})
  figure(s, -0.24, 0.4, 0.33, '#6fa53c', {hair: '#c98a3f'})
  s.box(-0.38, 0, 0.32, 0.18, 0.06, 0.14, T.drewnoC, {top: '#6b4a33'})
  s.as({season: 'kwiat'}, g => {
    for (let i = 0; i < 6; i++)
      g.ico(-0.44 + (i % 3) * 0.06, 0.085, 0.29 + Math.floor(i / 3) * 0.06, 0.026, nth(['#6fa53c', '#d8453a', '#8cba5a'], i))
  })
  // Teleskop na tarasie
  for (const t of [0.4, 2.5, 4.6]) stick(s, [-0.38, 0.2, 0.08], [-0.38 + cos(t) * 0.05, 0.03, 0.08 + sin(t) * 0.05], 0.006, T.stal)
  s.add(turned(new Shape().barrel(0, 0, 0, 0.026, 0.16, '#f2eee4', {along: 'z', sides: 7, cap: '#23242b'}), -0.7), -0.38, 0.23, 0.08, -0.5)
  tree(s, 0.4, -0.4, 0.62, v + 2)
  bush(s, -0.42, -0.4, 0.08, v)
  return void shine(s, 0, 0.3, 1, '#ffe0b0', 0.8)
})

/** Malowana Dama: wykusz, wieżyczka i siedem odcieni */
export const malowana = odmiany(3, (s, v, random) => {
  const [a, b, c, dachC] = nth(
    [
      ['#e8a0b4', '#fbf0e6', '#7a4a8a', '#5a5f72'],
      ['#8fc0c4', '#fbf3e0', '#c9563a', '#6a4a44'],
      ['#f0cf7a', '#fbf6ec', '#3f6f8a', '#4f5a62']
    ] as const,
    v
  )
  lawn(s, 0, 0, 0.99, 0.99, '#8ab04a')
  paving(s, 0, 0.42, 0.98, 0.15, 0.16, '#c9c2b4', 1)
  const [x, z, w, d, y0, h] = [0, -0.12, 0.84, 0.62, 0.16, 1.32]
  s.box(x, 0, z, w + 0.02, y0, d + 0.02, '#a8a094')
  shell(s, x, y0, z, w, h, d, a)
  const f = wallOf(x, z, w, d, 0, y0)
  for (const y of [0.44, 0.9, 1.29]) slab(s, f, 0, y, w + 0.04, 0.035, 0.04, b)
  // Wykusz przez dwa piętra
  const wx = 0.2
  const wyk: [number, number][] = [
    [wx - 0.19, z + d / 2],
    [wx - 0.12, z + d / 2 + 0.12],
    [wx + 0.12, z + d / 2 + 0.12],
    [wx + 0.19, z + d / 2],
    [wx + 0.19, z + d / 2 - 0.02],
    [wx - 0.19, z + d / 2 - 0.02]
  ]
  s.prism(wyk, 0.0, y0 + 0.92, shade(a, 1.06), {top: b})
  const g = wall(wx, z + d / 2 + 0.12, 0, y0)
  const bok = [wall(wx - 0.155, z + d / 2 + 0.06, -1.043, y0), wall(wx + 0.155, z + d / 2 + 0.06, 1.043, y0)]
  for (const y of [0.09, 0.54]) {
    pane(s, g, 0, y, 0.15, 0.27, random, {frame: b, lit: 1})
    for (const q of bok) pane(s, q, 0, y, 0.07, 0.27, random, {frame: b, lit: 1})
    slab(s, g, 0, y + 0.3, 0.27, 0.045, 0.02, c)
    for (const q of bok) slab(s, q, 0, y + 0.3, 0.13, 0.045, 0.014, c)
  }
  // Ganek ze schodami i koronką
  door(s, f, -0.22, c, {wide: 0.17, h: 0.37, frame: b, step: false})
  schodki(s, wall(-0.22, z + d / 2 + 0.05, 0), 0, 0.24, y0, 4, '#d8d0c0', 0.055)
  for (const m of [-0.12, 0.12]) s.box(-0.22 + m, y0, z + d / 2 + 0.1, 0.022, 0.4, 0.022, b)
  gableRoof(s, -0.22, y0 + 0.4, z + d / 2 + 0.05, 0.26, 0.11, 0.12, dachC, {along: 'z', eave: 0.03, verge: 0.03, wall: c, thick: 0.018})
  panes(s, f, [-0.3, -0.14], [0.54], 0.1, 0.27, random, {frame: b, brow: c, lit: 0.9})
  panes(s, f, [-0.24, 0.0, 0.24], [1.0], 0.12, 0.2, random, {frame: b, lit: 0.8, sill: c})
  for (const k of [1, 3] as const) panes(s, wallOf(x, z, w, d, k, y0), [-0.15, 0.13], [0.1, 0.56, 1.0], 0.12, 0.22, random, {frame: b})
  panes(s, wallOf(x, z, w, d, 2, y0), [-0.22, 0.22], [0.1, 0.56, 1.0], 0.12, 0.22, random, {frame: b})
  // Dach ze szczytem i okrągłą wieżyczką
  const y1 = y0 + h
  gableRoof(s, x, y1, z, w, 0.42, d, dachC, {along: 'z', wall: shade(a, 1.05), eave: 0.05, verge: 0.06, ridge: c})
  const sz = wall(-0.04, z + d / 2 + 0.004, 0, y1)
  pane(s, sz, 0, 0.08, 0.13, 0.14, random, {frame: b, lit: 1})
  for (const m of [-1, 1]) for (let i = 0; i < 5; i++) krag(s, sz, 0.04 + m * (0.07 + i * 0.075), 0.31 - i * 0.063, 0.026, c, 0.006, 0, 6)
  s.cylinder(0.33, y0 + 0.94, z + d / 2 - 0.02, 0.13, 0.62, shade(a, 1.06), {sides: 10})
  for (const y of [y0 + 0.94, y0 + 1.5]) s.cylinder(0.33, y, z + d / 2 - 0.02, 0.145, 0.04, b, {sides: 10})
  for (const t of [-0.5, 0.45, 1.4])
    pane(s, okragla(0.33, z + d / 2 - 0.02, 0.127, t), 0, y0 + 1.12, 0.07, 0.24, random, {frame: b, lit: 1})
  s.lathe(
    0.33,
    y0 + 1.54,
    z + d / 2 - 0.02,
    [
      [0.165, 0],
      [0.11, 0.16],
      [0.03, 0.42],
      [0, 0.45]
    ],
    [dachC, shade(dachC, 1.12), c],
    10
  )
  s.cylinder(0.33, y0 + 1.97, z + d / 2 - 0.02, 0.008, 0.13, '#d9a93c', {sides: 4})
  chimney(s, -0.26, y1 + 0.1, z - 0.18, 0.36)
  hedge(s, -0.47, 0.32, -0.38, 0.32, 0.1)
  figure(s, -0.04, 0.42, 0.33, '#f7f3ea', {hair: c})
  parasol(s, -0.02, 0.44, 0.07, c, b, 0.38)
  flowers(s, 0.4, 0.27, 0.12, 0.1, v)
  return void shine(s, -0.1, 0.35, 0.9, '#ffd8a0', 0.8)
})

/** Dom minimalisty: biały sześcian, jedno okno, jedno krzesło */
export const minimal = odmiany(3, (s, v) => {
  const [a, c] = nth(
    [
      ['#f7f6f2', '#d8342a'],
      ['#d8d6d0', '#f0b41c'],
      ['#3a3d45', '#e8762a']
    ] as const,
    v
  )
  s.as({season: 'odsniezany'}, q => q.box(0, 0, 0, 0.99, 0.02, 0.99, '#d9d5cb', {top: '#e2ded4'}))
  // Grabione linie na żwirze
  for (let i = 0; i < 7; i++) s.box(0.0, 0.02, 0.3 + i * 0.028, 0.9 - i * 0.03, 0.002, 0.007, '#c4bfb3')
  const [x, z] = [-0.08, -0.12]
  s.bevel(x, 0.02, z, 0.62, 0.34, 0.5, shade(a, 0.9), {r: 0.004})
  s.bevel(x + 0.1, 0.38, z + 0.05, 0.74, 0.44, 0.54, a, {r: 0.004, bottom: true})
  s.box(x + 0.02, 0.36, z, 0.56, 0.02, 0.44, '#23242b', {bottom: true})
  const f = wall(x + 0.1, z + 0.05 + 0.27, 0, 0.38)
  // Okno na całą ścianę, w nim krzesło i lampa
  plate(s, f, 0.05, 0.04, 0.58, 0.36, '#23242b', 0.004)
  s.as({season: 'czysty', gloss: 0.5}, q => plate(q, f, 0.05, 0.05, 0.56, 0.34, '#e8d8b8', 0.008, 1))
  const w = (px: number, y: number, wide: number, h: number, k: string): Shape =>
    s.as({season: 'czysty'}, q => plate(q, f, px, y, wide, h, k, 0.012, 0.3))
  w(0.12, 0.06, 0.012, 0.09, c)
  w(0.21, 0.06, 0.012, 0.09, c)
  w(0.165, 0.14, 0.11, 0.016, c)
  w(0.115, 0.15, 0.014, 0.11, c)
  w(-0.12, 0.3, 0.006, 0.09, '#23242b')
  w(-0.12, 0.26, 0.07, 0.045, '#23242b')
  // Schody z samych stopni, drzwi bez klamki, bo klamka to też rzecz
  const g = wall(x, z + 0.25, 0, 0.02)
  plate(s, g, -0.17, 0, 0.17, 0.33, '#23242b', 0.004)
  s.as({season: 'czysty'}, q => plate(q, g, -0.255, 0, 0.008, 0.33, '#ffe6b0', 0.008, 1))
  for (let i = 0; i < 6; i++) s.box(x - 0.36, 0.05 + i * 0.06, z + 0.2 - i * 0.07, 0.12, 0.014, 0.06, a, {bottom: true})
  s.box(x + 0.1, 0.82, z + 0.05, 0.66, 0.003, 0.46, '#c3c0b8')
  s.box(x + 0.3, 0.82, z - 0.08, 0.07, 0.1, 0.07, '#23242b')
  // Basen szeroki na jedną osobę, kula i jedno drzewko
  s.as({gloss: 1, season: 'czysty'}, q => q.box(0.38, 0.0, 0.02, 0.12, 0.026, 0.62, '#46abd0', {top: '#5fc4e0'}))
  s.as({season: 'odsniezany'}, q => q.ico(-0.38, 0.09, 0.32, 0.085, a, {detail: 1}))
  s.cylinder(0.34, 0.02, 0.42, 0.06, 0.05, '#23242b', {sides: 10, top: '#6b4a33'})
  s.tube(
    [
      [0.34, 0.06, 0.42],
      [0.32, 0.2, 0.42],
      [0.36, 0.3, 0.42]
    ],
    0.012,
    T.drewnoC,
    {sides: 4}
  )
  s.as({season: 'igly'}, q =>
    q.ico(0.37, 0.34, 0.42, 0.065, '#4f8a45', {squash: 0.5}).ico(0.3, 0.26, 0.42, 0.045, '#5f9a4f', {squash: 0.5})
  )
  figure(s, 0.08, 0.38, 0.35, '#23242b', {y: 0.02, hair: '#23242b'})
  return void shine(s, 0, 0.3, 1, '#fff0d0', 0.9)
})

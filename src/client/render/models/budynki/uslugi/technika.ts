import {Shape, shade, type Vec} from '../../../kit.ts'
import {
  ac,
  bush,
  clutter,
  dish,
  door,
  fence,
  fenced,
  figure,
  flatRoof,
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
  sign,
  slab,
  spin,
  spread,
  T,
  tree,
  type Wall,
  wall,
  wallOf
} from '../../miasto/klocki.ts'
import {beam, stick, turned} from '../../tools.ts'
import {beczka, krag, odmiany, opona} from '../czesci.ts'
import {czesc, nutka, obwarzanek, okragla, plomien, wycinanka} from './klocki.ts'

// Technika: prąd, woda, śmieci i internet. Front na +Z.

const {PI, cos, sin} = Math
const TAU = PI * 2

/** Gęsta para albo dym: parę białych kłębów jeden nad drugim */
function kleby(
  s: Shape,
  x: number,
  y: number,
  z: number,
  r: number,
  n: number,
  color: readonly string[] = ['#f7f5ee', '#ffffff', '#e8e6e0'],
  seed = 1
): Shape {
  return s.as({season: 'czysty'}, q => {
    for (let i = 0; i < n; i++)
      q.ico(
        x + Math.sin(i * 2 + seed) * r * 0.5 + i * r * 0.22,
        y + i * r * 0.85,
        z + Math.cos(i * 1.7 + seed) * r * 0.35,
        r * (0.75 + 0.45 * Math.sin(((i + 0.6) / n) * PI)),
        color,
        {detail: r > 0.1 ? 1 : 0, jag: 0.09, seed: i + seed}
      )
  })
}

/** Krata z rur: noga słupa albo wieży między dwoma poziomami */
function krata(
  s: Shape,
  x: number,
  z: number,
  y0: number,
  y1: number,
  r0: number,
  r1: number,
  n: number,
  colors: readonly string[],
  t = 0.022
): Shape {
  const at = (k: number, i: number): Vec => {
    const f = k / n
    const r = r0 + (r1 - r0) * f
    return [x + [-1, 1, 1, -1][i % 4]! * r, y0 + (y1 - y0) * f, z + [1, 1, -1, -1][i % 4]! * r]
  }
  for (let k = 0; k < n; k++) {
    const c = nth(colors, k)
    for (let i = 0; i < 4; i++) {
      stick(s, at(k, i), at(k + 1, i), t, c)
      stick(s, at(k, i), at(k + 1, i + 1), t * 0.55, c)
      stick(s, at(k + 1, i), at(k + 1, i + 1), t * 0.55, c)
    }
  }
  return s
}

/** Herbaciarnia: cały lokal jest czajnikiem, a obok stoi filiżanka na sześć osób */
export const czajnik = odmiany(3, (s, v, random) => {
  const c = nth(['#c9342e', '#2f7a9a', '#e0a22c'], v)
  paving(s, 0, 0, 0.99, 0.99, 0.2, '#cfc3a8')
  const [x, z] = [-0.04, -0.14]
  s.as({season: 'odsniezany', gloss: 0.7}, q => {
    q.lathe(
      x,
      0.01,
      z,
      [
        [0.27, 0],
        [0.34, 0.08],
        [0.35, 0.26],
        [0.31, 0.45],
        [0.2, 0.58],
        [0.185, 0.58],
        [0.175, 0.61],
        [0.08, 0.68],
        [0, 0.69]
      ],
      [shade(c, 0.75), c, c, shade(c, 1.06), '#23242b', c, shade(c, 1.1), c],
      16
    )
    q.ico(x, 0.74, z, 0.055, '#23242b', {detail: 1})
    // Dziobek i pałąk
    q.tube(
      [
        [x + 0.28, 0.2, z],
        [x + 0.4, 0.32, z],
        [x + 0.42, 0.48, z],
        [x + 0.47, 0.57, z]
      ],
      0.07,
      c,
      {sides: 8, r2: 0.04}
    )
    obwarzanek(q, x, 0.5, z, 0.31, 0.03, () => '#23242b', 10, 6, PI)
    // Białe kropki jak na babcinej emalii
    for (let i = 0; i < 16; i++) {
      const t = i * 2.4
      const [r, y] = i % 2 ? [0.352, 0.24] : [0.33, 0.4]
      const front = Math.sin(t) > 0.55
      if ((Math.abs(sin(t)) < 0.24 && cos(t) > 0) || front) continue
      krag(q, wall(x + cos(t) * r, z + sin(t) * r, PI / 2 - t, y), 0, 0, 0.03, '#f7f5ee', 0.004, 0, 7)
    }
  })
  kleby(s, x + 0.5, 0.68, z, 0.065, 4, undefined, v)
  // Wejście i dwa okrągłe okna
  s.box(x, 0, z + 0.32, 0.26, 0.38, 0.1, T.biel, {top: shade(c, 0.7)})
  const f = wall(x, z + 0.37, 0)
  door(s, f, 0, shade(c, 0.8), {wide: 0.16, h: 0.31, step: false})
  sign(s, f, 'HERBATA', 0, 0.42, 0.06, shade(c, 0.6), '#fff1c9', {deep: 0.03, neon: 0.9})
  for (const t of [-0.75, 0.75]) {
    const w = okragla(x, z, 0.35, t)
    krag(s, w, 0, 0.25, 0.08, T.biel, 0.006, 0, 10)
    glass(s, q => krag(q, w, 0, 0.25, 0.06, T.szyba, 0.012, 1, 10))
  }
  // Sznurek od torebki przerzucony przez brzeg
  s.tube(
    [
      [x - 0.12, 0.62, z + 0.06],
      [x - 0.26, 0.5, z + 0.16],
      [x - 0.33, 0.3, z + 0.2]
    ],
    0.006,
    '#f7f5ee',
    {sides: 3}
  )
  s.add(
    turned(new Shape().look({season: 'czysty'}).box(0, 0, 0, 0.11, 0.13, 0.014, '#f3e3c0', {bottom: true}), 0, -0.9),
    x - 0.35,
    0.18,
    z + 0.21
  )
  // Filiżanka, w której ktoś jednak siedzi
  const [fx, fz] = [0.3, 0.3]
  s.as({season: 'odsniezany', gloss: 0.6}, q => {
    q.lathe(
      fx,
      0.012,
      fz,
      [
        [0.09, 0],
        [0.17, 0.025],
        [0.16, 0.03],
        [0.06, 0.02]
      ],
      [T.biel, '#ffffff', T.biel],
      12
    )
    q.lathe(
      fx,
      0.03,
      fz,
      [
        [0.06, 0],
        [0.1, 0.06],
        [0.115, 0.14],
        [0.1, 0.14],
        [0.095, 0.11],
        [0, 0.11]
      ],
      [T.biel, c, T.biel, T.biel, '#a4622c'],
      12
    )
  })
  figure(s, fx, fz, 0.24, '#6fa53c', {y: 0.08, hair: '#cfd0cc'})
  figure(s, -0.36, 0.34, 0.33, '#f2eee4', {hair: '#5a3f2c'})
  bush(s, -0.42, -0.42, 0.08, v)
  bush(s, 0.42, -0.42, 0.07, v + 1)
  s.box(-0.38, 0, 0.08, 0.02, 0.2, 0.16, T.drewnoC)
  if (random() < 0.5) s.box(-0.36, 0.05, 0.08, 0.004, 0.1, 0.11, '#f3e3c0')
  return void shine(s, 0, 0.3, 1.1, '#ffd8a0', 0.9)
})

/** Mewa w locie albo na śmieciach */
function mewa(lot: boolean): Shape {
  const q = czesc()
  q.add(
    turned(
      new Shape().look({season: 'odsniezany'}).lathe(
        0,
        -0.12,
        0,
        [
          [0, 0],
          [0.035, 0.05],
          [0.045, 0.12],
          [0.03, 0.19],
          [0, 0.23]
        ],
        ['#8f9aa5', '#f7f5ee', '#ffffff', '#ffffff'],
        6
      ),
      0,
      0,
      -PI / 2
    )
  )
  q.ico(0.12, 0.03, 0, 0.034, '#ffffff').box(0.16, 0.018, 0, 0.04, 0.014, 0.014, '#f0a01c', {bottom: true})
  for (const m of [-1, 1]) {
    if (lot)
      q.tri([0.04, 0.02, m * 0.02], [-0.05, 0.02, m * 0.02], [0, 0.08, m * 0.15], '#dfe5ea')
        .tri([-0.05, 0.02, m * 0.02], [0.04, 0.02, m * 0.02], [0, 0.08, m * 0.15], '#dfe5ea')
        .tri([0.02, 0.075, m * 0.14], [-0.03, 0.075, m * 0.14], [-0.05, 0.03, m * 0.28], '#5a626f')
        .tri([-0.03, 0.075, m * 0.14], [0.02, 0.075, m * 0.14], [-0.05, 0.03, m * 0.28], '#5a626f')
    else
      q.box(-0.02, -0.015, m * 0.036, 0.15, 0.045, 0.014, '#b9c4cc', {bottom: true}).box(0, -0.09, m * 0.016, 0.008, 0.06, 0.008, '#f0a01c')
  }
  return q
}

/** Wysypisko: góra skarbów pod nadzorem mew */
export const wysypisko = odmiany(2, (s, v) => {
  s.as({season: 'zwykly'}, q => patch(q, 0, 0, 1.99, 1.99, '#8f8060', 0))
  for (const [x, z, r] of [
    [-0.5, 0.6, 0.3],
    [0.6, 0.65, 0.26],
    [0.1, 0.2, 0.32]
  ] as const)
    s.cylinder(x, 0, z, r, 0.014, '#7d6f52', {sides: 9, turn: v + x})
  const SMIECI = ['#c9574b', '#5f9ac0', '#e0b83a', '#6a7078', '#e9e4d6', '#6fa53c', '#8a6a4a', '#b9b4aa']
  // Hałda
  s.as({season: 'zwykly'}, q => {
    q.ico(-0.2, 0.18, -0.42, 0.62, ['#7a6c58', '#6a5e50', '#8a7a62', '#93836a'], {squash: 0.85, jag: 0.16, seed: 4 + v, detail: 1})
    q.ico(0.42, 0.08, -0.5, 0.4, ['#7a6c58', '#6a5e50', '#8a7a62'], {squash: 0.8, jag: 0.18, seed: 9 + v, detail: 1})
  })
  for (let i = 0; i < 46; i++) {
    const t = i * 2.4
    const r = 0.6 * Math.sqrt((((i * 13) % 46) + 1) / 46)
    const x = -0.2 + cos(t) * r
    const z = -0.42 + sin(t) * r * 0.8
    // Śmieci leżą na hałdzie, a nie w niej
    const y = r < 0.6 ? 0.17 + 0.52 * Math.sqrt(1 - (r / 0.62) ** 2) : 0.02
    if (Math.abs(z) > 0.94) continue
    const k = 0.05 + ((i * 7) % 5) * 0.014
    const q = new Shape()
    if (i % 5 === 0) q.cylinder(0, 0, 0, k * 0.6, k * 1.3, nth(SMIECI, i), {sides: 6})
    else if (i % 5 === 1) q.ico(0, k * 0.5, 0, k * 0.95, i % 2 ? '#23242b' : '#3f6f9a', {jag: 0.15, seed: i})
    else q.box(0, 0, 0, k * 1.5, k * 1.1, k, nth(SMIECI, i * 3))
    s.add(turned(q, sin(i) * 0.5, 0, cos(i * 3) * 0.5), x, y, z, t)
  }
  // Grubsze okazy: lodówka, wanna, muszla, telewizor, fotel
  s.add(
    turned(
      new Shape()
        .box(0, 0, 0, 0.2, 0.42, 0.18, '#f2f2ec')
        .box(0, 0.27, 0.093, 0.19, 0.008, 0.006, '#8f9aa5')
        .box(0.07, 0.3, 0.098, 0.012, 0.08, 0.012, '#8f9aa5')
        .box(0.07, 0.14, 0.098, 0.012, 0.1, 0.012, '#8f9aa5'),
      0.25,
      0,
      -0.5
    ),
    -0.5,
    0.36,
    -0.12,
    0.3
  )
  s.add(turned(new Shape().bevel(0, 0, 0, 0.36, 0.14, 0.18, '#f7f5ee', {r: 0.05, top: '#d3dade'}), 0.2, 0, 0.3), 0.14, 0.46, -0.16, -0.4)
  s.add(
    new Shape()
      .cylinder(0, 0, 0, 0.05, 0.09, '#f7f5ee', {sides: 8, r2: 0.075, top: '#8fb6c4'})
      .box(0, 0.05, -0.09, 0.13, 0.13, 0.05, '#f7f5ee'),
    -0.2,
    0.67,
    -0.4,
    0.4
  )
  figure(s, -0.18, -0.38, 0.3, '#e07a2a', {y: 0.72, hair: '#f0bf2a'})
  for (const [x, z] of [
    [0.7, -0.05],
    [0.7, -0.05],
    [0.82, 0.06],
    [0.6, 0.04]
  ] as const)
    opona(s, x, x === 0.7 ? 0.05 : 0.005, z, 0.1)
  beczka(s, 0.86, -0.3, '#c9a43f')
  s.as({neon: 0.4, season: 'czysty'}, q => q.cylinder(0.84, 0.002, -0.14, 0.09, 0.008, '#8aff5a', {sides: 8, top: '#8aff5a'}))
  // Spychacz pcha swój los
  const b = new Shape()
  for (const m of [-0.12, 0.12]) b.bevel(0, 0, m, 0.34, 0.1, 0.07, '#23242b', {r: 0.03})
  b.box(-0.02, 0.08, 0, 0.3, 0.1, 0.17, '#f0b41c', {bottom: true})
    .box(-0.09, 0.18, 0, 0.14, 0.15, 0.16, '#f0b41c')
    .box(-0.09, 0.33, 0, 0.17, 0.02, 0.19, '#d89a14')
    .box(0.08, 0.17, 0.04, 0.018, 0.12, 0.018, '#3a3b42')
  glass(b, q => q.box(-0.09, 0.21, 0, 0.144, 0.08, 0.164, '#6f9fb8'))
  b.box(0.22, 0.02, 0, 0.03, 0.17, 0.34, '#e0a016', {bottom: true})
    .box(0.15, 0.06, 0.12, 0.12, 0.025, 0.02, '#8a8f98')
    .box(0.15, 0.06, -0.12, 0.12, 0.025, 0.02, '#8a8f98')
  s.add(b, 0.5, 0.01, 0.42, 2.5)
  // Mewy: trzy krążą, cztery pilnują obiadu
  const klucz = czesc()
  for (const [i, [r, y, t]] of (
    [
      [0.5, 0, 0],
      [0.38, 0.16, 2.2],
      [0.56, 0.1, 4.1]
    ] as const
  ).entries())
    klucz.add(mewa(true), cos(t) * r, y, -sin(t) * r, t + PI / 2, i ? 0.95 : 1.15)
  spin(s, {shape: klucz, x: -0.05, y: 1.15, z: -0.25, axis: 'y', spins: 26})
  for (const [x, y, z, t] of [
    [-0.45, 0.88, -0.12, -0.8],
    [0.1, 0.73, -0.16, -1.8],
    [0.42, 0.45, -0.5, -0.5],
    [-0.62, 0.12, 0.3, -2],
    [-0.36, 0.11, 0.62, 0.4]
  ] as const)
    s.add(mewa(false), x, y, z, t)
  // Brama, budka z wagą i szyld
  s.box(-0.74, 0, 0.74, 0.28, 0.32, 0.24, '#8fa8a0', {top: '#5a626f'})
  s.as({season: 'czysty'}, q => plate(q, wall(-0.74, 0.86, 0), 0, 0.14, 0.18, 0.11, '#ffcf8a', 0.005, 1))
  sign(s, wall(0.36, 0.95, 0), 'WYSYPISKO', 0, 0.4, 0.085, '#3f6f4a', '#fff6da', {neon: 0.5, deep: 0.03})
  for (const m of [-0.32, 0.32]) s.box(0.36 + m, 0, 0.94, 0.03, 0.34, 0.03, T.stal)
  for (const [x0, z0, x1, z1] of [
    [-0.97, -0.97, 0.97, -0.97],
    [-0.97, -0.97, -0.97, 0.97],
    [0.97, -0.97, 0.97, 0.97],
    [-0.97, 0.97, -0.5, 0.97],
    [0.0, 0.97, 0.97, 0.97]
  ] as const)
    fence(s, x0, z0, x1, z1, 'siatka', '#8a929c', 0.24)
  figure(s, -0.5, 0.82, 0.33, '#e07a2a', {hair: '#33343c'})
  shine(s, -0.6, 0.85, 0.8, '#ffcf8a', 0.7)
})

/** Drukarnia: wstęga papieru jeździ po dachu, a na dole wypada gazeta */
export const drukarnia = odmiany(2, (s, v, random) => {
  const [mur, a] = v ? ['#6a7a86', '#d8a02c'] : ['#a5563f', '#2f3a4a']
  paving(s, 0, 0, 1.99, 1.99, 0.33, '#b0aa9c')
  const [z, w, d, h] = [-0.4, 1.8, 1.05, 0.86]
  shell(s, 0, 0, z, w, h, d, mur)
  const f = wallOf(0, z, w, d, 0)
  for (const x of [-0.89, -0.3, 0.3, 0.89]) slab(s, f, x, 0, 0.07, h, 0.03, shade(mur, 0.85), {bottom: false})
  panes(s, f, [-0.6], [0.16], 0.42, 0.4, random, {frame: a, bars: [3, 2], lit: 1})
  panes(s, f, [0.6], [0.16], 0.42, 0.4, random, {frame: a, bars: [3, 2], lit: 1})
  door(s, f, 0, a, {wide: 0.3, h: 0.46, frame: '#e9e4d6', step: false})
  for (const k of [1, 2, 3] as const)
    panes(s, wallOf(0, z, w, d, k), k === 2 ? spread(4, w) : spread(2, d), [0.2], 0.26, 0.36, random, {frame: a, bars: [2, 1]})
  sign(s, f, 'DRUKARNIA', 0, 0.71, 0.12, a, '#fff6da', {neon: 0.9, wide: w + 0.02, deep: 0.04, pad: 0.025})
  flatRoof(s, 0, h, z, w, d, a, {h: 0.07})
  // Maszyna: rola, walce i wstęga między nimi
  const y = h + 0.01
  const wal = (r: number, c: string, l = 0.62): Shape => {
    const q = czesc({gloss: 0.4})
    q.barrel(0, 0, 0, r, l, c, {along: 'z', sides: 12, cap: shade(c, 0.85)}).barrel(0, 0, 0, r * 0.25, l + 0.14, '#5a626f', {
      along: 'z',
      sides: 6
    })
    return q.box(r * 0.55, -r * 0.1, l / 2 + 0.004, r * 0.3, r * 0.2, 0.01, shade(c, 0.6), {bottom: true})
  }
  const [zz, l] = [z + 0.02, 0.66]
  spin(s, {shape: wal(0.27, '#f4efe0'), x: -0.6, y: y + 0.32, z: zz, axis: 'z', spins: -60})
  spin(s, {shape: wal(0.13, '#d8342a'), x: -0.12, y: y + 0.42, z: zz, axis: 'z', spins: 120})
  spin(s, {shape: wal(0.13, '#23242b'), x: 0.22, y: y + 0.24, z: zz, axis: 'z', spins: -120})
  spin(s, {shape: wal(0.13, '#2f6fa8'), x: 0.56, y: y + 0.42, z: zz, axis: 'z', spins: 120})
  for (const x of [-0.6, -0.12, 0.22, 0.56])
    for (const m of [-0.38, 0.38]) s.box(x, y, zz + m, 0.09, x === -0.6 ? 0.36 : x === 0.22 ? 0.28 : 0.46, 0.05, '#5a626f')
  const tasma: [number, number][] = [
    [-0.62, 0.59],
    [-0.4, 0.62],
    [-0.14, 0.56],
    [0.0, 0.46],
    [0.12, 0.2],
    [0.22, 0.1],
    [0.33, 0.2],
    [0.44, 0.47],
    [0.56, 0.56],
    [0.7, 0.48],
    [0.76, 0.3],
    [0.86, 0.06]
  ]
  for (let i = 0; i < tasma.length - 1; i++) {
    const [p, q] = [tasma[i]!, tasma[i + 1]!]
    const at = (t: readonly [number, number], k: number, dy = 0): Vec => [t[0], y + t[1] + dy, zz + k]
    s.as({season: 'czysty'}, g => {
      g.quad(at(p, l / 2 - 0.05), at(q, l / 2 - 0.05), at(q, -l / 2 + 0.05), at(p, -l / 2 + 0.05), '#fbf8ee')
      g.quad(
        at(q, l / 2 - 0.05, -0.006),
        at(p, l / 2 - 0.05, -0.006),
        at(p, -l / 2 + 0.05, -0.006),
        at(q, -l / 2 + 0.05, -0.006),
        '#e4dfd0'
      )
      if (i > 1)
        for (const k of [-0.2, -0.06, 0.08, 0.2])
          g.quad(
            at(p, k + 0.05, 0.005),
            at(q, k + 0.05, 0.005),
            at(q, k - 0.02, 0.005),
            at(p, k - 0.02, 0.005),
            k < -0.1 ? '#23242b' : '#9a968c'
          )
    })
  }
  // Gazeta w kształcie gazety stoi przed wejściem
  const g = czesc()
  for (const m of [-1, 1])
    g.add(turned(new Shape().look({season: 'odsniezany'}).box(m * 0.17, 0, 0, 0.34, 0.5, 0.016, '#fbf8ee'), 0, m * 0.35), 0, 0, 0)
  const pr = wall(0.16, 0.0, 0.35)
  const le = wall(-0.16, 0.0, -0.35)
  letters(g, le, 'KURIER', -0.0, 0.435, 0.05, '#23242b', {out: 0.02, bold: 1.5})
  plate(g, le, 0, 0.23, 0.24, 0.15, '#8fa8b0', 0.02)
  for (let i = 0; i < 4; i++) plate(g, le, 0, 0.06 + i * 0.035, 0.24, 0.012, '#9a968c', 0.02)
  for (let i = 0; i < 10; i++) plate(g, pr, (i % 2) * 0.14 - 0.07, 0.06 + Math.floor(i / 2) * 0.05, 0.11, 0.014, '#9a968c', 0.02)
  plate(g, pr, 0, 0.36, 0.25, 0.08, '#d8342a', 0.02)
  s.add(g, -0.5, 0.0, 0.62, 0.15, 1.1)
  // Paczki gazet, dostawczak i gazeciarz
  for (let i = 0; i < 7; i++)
    s.box(0.02 + (i % 3) * 0.15, Math.floor(i / 3) * 0.08, 0.36, 0.13, 0.075, 0.1, '#f4efe0').box(
      0.02 + (i % 3) * 0.15,
      Math.floor(i / 3) * 0.08,
      0.36,
      0.022,
      0.077,
      0.102,
      a
    )
  parked(s, 0.6, 0.66, PI / 2, 9)
  figure(s, 0.1, 0.68, 0.33, '#8a5a33', {hair: '#5a4a3a'})
  s.box(0.16, 0.22, 0.72, 0.1, 0.13, 0.014, '#fbf8ee', {bottom: true})
  figure(s, -0.12, 0.8, 0.33, '#5f9ac0')
  shine(s, 0, 0.35, 1.5, '#ffe0b0', 0.9)
})

/** Radio: siedziba w kształcie odbiornika, pokrętło ustawione na korki */
export const radio = odmiany(2, (s, v, random) => {
  const [c, a] = v ? ['#2f7a7a', '#f0b41c'] : ['#a8623a', '#d8342a']
  lawn(s, 0, 0, 1.99, 1.99, '#8ab04a')
  paving(s, 0, 0.62, 1.7, 0.7, 0.28, '#c2bbad', 1)
  const [w, d, h, z] = [1.62, 0.72, 1.05, -0.2]
  s.as({season: 'odsniezany', gloss: 0.4}, q =>
    q.bevel(0, 0.06, z, w, h, d, c, {r: 0.1, top: shade(c, 1.12), bottom: true, edge: shade(c, 1.15)})
  )
  for (const x of [-0.65, 0.65]) for (const k of [-0.22, 0.22]) s.box(x, 0, z + k, 0.14, 0.06, 0.12, '#23242b')
  const f = wall(0, z + d / 2, 0)
  // Głośnik po lewej, skala i pokrętła po prawej
  krag(s, f, -0.42, 0.56, 0.34, '#e8dcc0', 0.008, 0, 20)
  krag(s, f, -0.42, 0.56, 0.3, '#3a332e', 0.014, 0, 20)
  for (let i = -4; i <= 4; i++) {
    const k = Math.sqrt(0.29 ** 2 - (i * 0.063) ** 2)
    plate(s, f, -0.42, 0.56 + i * 0.063 - 0.012, k * 2, 0.024, '#c9b48c', 0.02)
  }
  krag(s, f, -0.42, 0.56, 0.08, a, 0.026, 0, 12)
  slab(s, f, 0.36, 0.62, 0.72, 0.26, 0.02, '#e8dcc0')
  s.as({season: 'czysty', neon: 0.4}, q => plate(q, f, 0.36, 0.65, 0.66, 0.2, '#ffe6a8', 0.024, 1))
  for (let i = 0; i < 14; i++) plate(s, f, 0.07 + i * 0.045, 0.73, 0.006, i % 3 ? 0.035 : 0.07, '#5a3a22', 0.028)
  plate(s, f, 0.44, 0.66, 0.016, 0.18, '#d8242a', 0.032)
  letters(s, f, 'FM', 0.13, 0.692, 0.05, '#5a3a22', {out: 0.028, bold: 1.5})
  for (const [x, r] of [
    [0.12, 0.085],
    [0.36, 0.05],
    [0.6, 0.085]
  ] as const) {
    const [px, py, pz] = on(f, x, 0.42, 0.03)
    s.as({gloss: 0.6}, q => q.barrel(px, py, pz, r, 0.07, '#e8dcc0', {along: 'z', sides: 12, cap: '#f7f0dc'})).box(
      px + r * 0.4,
      py + r * 0.3,
      pz + 0.037,
      r * 0.25,
      r * 0.45,
      0.006,
      a
    )
  }
  door(s, f, 0.36, '#23242b', {wide: 0.22, h: 0.33, frame: '#e8dcc0', step: false})
  for (const k of [2] as const) panes(s, wallOf(0, z, w, d, k), spread(4, 1.4), [0.3, 0.7], 0.22, 0.2, random, {frame: '#e8dcc0'})
  sign(s, f, 'SZLABAN', -0.42, 0.16, 0.085, a, '#ffffff', {neon: 0.9, deep: 0.04})
  // Rączka i antena, a na maszcie nadajnik z kręgami fal
  s.as({season: 'odsniezany'}, q =>
    q.tube(
      [
        [-0.62, h + 0.03, z],
        [-0.62, h + 0.22, z],
        [-0.5, h + 0.28, z],
        [0.2, h + 0.28, z],
        [0.32, h + 0.22, z],
        [0.32, h + 0.03, z]
      ],
      0.04,
      '#e8dcc0',
      {sides: 7}
    )
  )
  const [mx, mz] = [0.66, -0.72]
  krata(s, mx, mz, 0, 2.7, 0.15, 0.035, 9, ['#d8342a', '#f2eee4'], 0.018)
  s.box(mx, 2.7, mz, 0.03, 0.3, 0.03, '#d8342a')
  neon(
    s,
    q => {
      q.ico(mx, 3.03, mz, 0.05, '#ff4a3a', {detail: 1})
      for (const [r, k] of [
        [0.2, 0.024],
        [0.33, 0.022],
        [0.46, 0.02]
      ] as const)
        for (const m of [-1, 1]) {
          const luk = Array.from({length: 5}, (_, i): Vec => {
            const t = ((i - 2) / 2) * 0.7
            return [mx + m * cos(t) * r, 2.82 + sin(t) * r, mz]
          })
          q.tube(luk, k, a, {sides: 4})
        }
    },
    0.7
  )
  dish(s, 0.5, h + 0.24, z - 0.05, 0.16)
  s.add(nutka(0.3, a), -0.72, h + 0.36, z + 0.1, 0.2).add(nutka(0.22, '#ffd24a'), -0.38, h + 0.42, z + 0.12, -0.15)
  parked(s, -0.62, 0.72, PI / 2, 10)
  figure(s, 0.12, 0.62, 0.33, '#f0bf2a', {hair: '#33343c'})
  figure(s, 0.6, 0.7, 0.33, '#8c6bb8', {hair: '#c98a3f'})
  tree(s, -0.84, -0.78, 0.8, v + 3)
  bush(s, 0.9, 0.2, 0.08, v)
  shine(s, 0.1, 0.45, 1.4, '#ffe0a0', 0.9)
})

/** Biogazownia: dwie kopuły, krowa na etacie i płomień, którego lepiej nie wąchać */
export const biogazownia = odmiany(2, (s, v, random) => {
  lawn(s, 0, 0, 1.99, 1.99, '#86a84a')
  patch(s, 0.05, 0.35, 1.8, 0.8, '#b3aea3', 1)
  const c = v ? '#3f7f8a' : '#4f8f4a'
  const kopula = (x: number, z: number, r: number): void => {
    s.cylinder(x, 0, z, r, 0.36, '#c9c4b8', {sides: 18})
    for (const y of [0.08, 0.2, 0.32]) s.cylinder(x, y, z, r + 0.01, 0.025, '#8f9aa5', {sides: 18})
    s.lathe(
      x,
      0.36,
      z,
      [
        [r + 0.02, 0],
        [r * 0.92, r * 0.26],
        [r * 0.68, r * 0.5],
        [r * 0.36, r * 0.64],
        [0, r * 0.68]
      ],
      [c, shade(c, 1.07), shade(c, 1.14), shade(c, 1.2)],
      18
    )
    for (let i = 0; i < 6; i++) {
      const t = (i / 6) * TAU
      const p = (k: number, h: number): Vec => [x + cos(t) * k, 0.375 + h, z + sin(t) * k]
      s.tube([p(r, 0), p(r * 0.92, r * 0.26), p(r * 0.68, r * 0.5), p(r * 0.36, r * 0.64), p(0, r * 0.68)], 0.012, '#e4eee0', {
        sides: 3,
        caps: false
      })
    }
    s.cylinder(x, 0.36 + r * 0.66, z, 0.05, 0.05, '#8f9aa5', {sides: 7})
  }
  kopula(-0.46, -0.42, 0.44)
  kopula(0.48, -0.46, 0.38)
  // Wielki garnek bigosu na wejściu do instalacji
  s.as({season: 'odsniezany', gloss: 0.5}, q => {
    q.lathe(
      0.66,
      0.0,
      0.34,
      [
        [0.2, 0],
        [0.22, 0.04],
        [0.22, 0.27],
        [0.24, 0.28],
        [0.2, 0.28],
        [0.19, 0.23]
      ],
      ['#c9342e', '#d8443a', '#23242b', '#23242b', '#a82a24'],
      14
    )
    q.cylinder(0.66, 0.2, 0.34, 0.2, 0.04, '#b98a3a', {sides: 12, top: '#c0923f'})
    for (const m of [-1, 1])
      q.tube(
        [
          [0.66 + m * 0.21, 0.23, 0.29],
          [0.66 + m * 0.28, 0.23, 0.34],
          [0.66 + m * 0.21, 0.23, 0.39]
        ],
        0.018,
        '#23242b',
        {sides: 5}
      )
    for (let i = 0; i < 7; i++)
      q.ico(0.66 + cos(i * 2.4) * 0.12, 0.25, 0.34 + sin(i * 2.4) * 0.12, 0.034, nth(['#d8c07a', '#a8502c', '#6fa53c'], i), {
        jag: 0.2,
        seed: i
      })
  })
  beam(s, [0.62, 0.24, 0.36], [0.44, 0.56, 0.48], 0.03, 0.02, T.drewnoJ, {caps: true})
  // Rury i pochodnia
  s.as({season: 'odsniezany'}, q => {
    q.tube(
      [
        [-0.46, 0.68, -0.42],
        [-0.46, 0.86, -0.42],
        [0.02, 0.86, -0.42],
        [0.02, 0.6, -0.42],
        [0.02, 0.6, 0.1]
      ],
      0.035,
      '#f0bf2a',
      {sides: 6}
    )
    q.tube(
      [
        [0.48, 0.65, -0.46],
        [0.48, 0.86, -0.42],
        [0.02, 0.86, -0.42]
      ],
      0.035,
      '#f0bf2a',
      {sides: 6}
    )
    q.tube(
      [
        [0.66, 0.1, 0.12],
        [0.62, 0.1, -0.1]
      ],
      0.04,
      '#8f9aa5',
      {sides: 6}
    )
  })
  s.box(0, 0, 0.14, 0.5, 0.42, 0.32, '#e9e4d6', {top: '#5a626f'})
  door(s, wall(0, 0.3, 0), 0.13, c, {wide: 0.16, h: 0.34, step: false})
  pane(s, wall(0, 0.3, 0), -0.1, 0.12, 0.16, 0.16, random, {frame: c, lit: 1})
  sign(s, wall(0, 0.3, 0), 'BIOGAZ', 0, 0.37, 0.065, c, '#fff6da', {neon: 0.8, wide: 0.5, deep: 0.02})
  krata(s, -0.86, 0.16, 0, 0.9, 0.05, 0.035, 4, ['#8f9aa5'], 0.01)
  s.cylinder(-0.86, 0, 0.16, 0.026, 0.95, '#5a626f', {sides: 6}).cylinder(-0.86, 0.94, 0.16, 0.045, 0.05, '#23242b', {sides: 7})
  plomien(s, -0.86, 1.0, 0.16, 0.1, ['#4f9dff', '#ffd24a'])
  // Krowa, dostawca surowca
  const k = new Shape()
  k.box(0, 0.11, 0, 0.3, 0.15, 0.14, '#f7f5ee', {bottom: true})
    .box(0.05, 0.115, 0, 0.09, 0.15, 0.146, '#33343c', {bottom: true})
    .box(-0.12, 0.16, 0, 0.065, 0.11, 0.146, '#33343c', {bottom: true})
  for (const x of [-0.12, 0.12]) for (const m of [-0.045, 0.045]) k.box(x, 0, m, 0.035, 0.12, 0.035, '#f7f5ee')
  k.box(0.2, 0.2, 0, 0.12, 0.11, 0.1, '#f7f5ee', {bottom: true})
    .box(0.27, 0.19, 0, 0.05, 0.065, 0.09, '#e8a0b0', {bottom: true})
    .box(0.19, 0.31, 0.05, 0.02, 0.04, 0.02, '#d8c9a0')
    .box(0.19, 0.31, -0.05, 0.02, 0.04, 0.02, '#d8c9a0')
    .box(0, 0.075, 0, 0.08, 0.04, 0.08, '#e8a0b0', {bottom: true})
    .box(-0.16, 0.08, 0, 0.014, 0.16, 0.014, '#33343c')
  s.add(k, -0.5, 0.01, 0.42, 0.4, 1.15).add(k, -0.18, 0.01, 0.72, 2.6, 1.1)
  s.ico(-0.74, 0.03, 0.55, 0.06, '#6b4a2a', {squash: 0.5}).ico(-0.74, 0.06, 0.55, 0.036, '#7a5632', {squash: 0.6})
  // Kiszonka pod plandeką i traktor
  s.ico(0.2, 0.0, 0.78, 0.26, ['#2f3036', '#3a3b42'], {squash: 0.55, detail: 1})
  for (const [x, z] of [
    [0.12, 0.84],
    [0.28, 0.76]
  ] as const)
    opona(s, x, 0.11, z, 0.06)
  figure(s, 0.44, 0.66, 0.33, '#3f7f5a', {hair: '#c9b04a'})
  figure(s, -0.36, 0.66, 0.33, '#e0b83a', {hair: '#5a3f2c'})
  for (const [x, z] of [
    [0.92, 0.82],
    [-0.9, 0.86]
  ] as const)
    bush(s, x, z, 0.08, v)
  fenced(s, 0, 0, 1.94, 1.94, 'siatka', '#8a929c', [-0.2, 0.2], 0.18)
  shine(s, 0, 0.45, 1.2, '#ffe0b0', 0.7)
  shine(s, -0.86, 0.2, 0.8, '#7ab8ff', 0.6)
})

/** Wiatrak prądotwórczy z obracanym śmigłem */
function smiglo(s: Shape, x: number, z: number, h: number, r: number, spins: number, pas: string): void {
  s.as({season: 'odsniezany'}, q => q.cylinder(x, 0, z, 0.2, 0.05, T.beton, {sides: 10}))
  s.cylinder(x, 0.05, z, 0.085, h, '#eef0f0', {sides: 9, r2: 0.042})
  s.cylinder(x, 0.06, z, 0.09, 0.2, pas, {sides: 9, r2: 0.088})
  s.bevel(x, h - 0.02, z - 0.05, 0.13, 0.13, 0.36, '#eef0f0', {r: 0.035, bottom: true})
  neon(s, q => q.box(x, h + 0.12, z - 0.16, 0.045, 0.045, 0.045, '#ff4a35'))
  const wirnik = new Shape()
  wirnik.barrel(0, 0, 0, 0.062, 0.1, '#e2e6e8', {along: 'z', sides: 8})
  for (let i = 0; i < 3; i++) {
    const t = (i / 3) * TAU + PI / 2
    const p = (k: number, m: number, zz: number): Vec => [cos(t) * k - sin(t) * m, sin(t) * k + cos(t) * m, zz]
    const [a, b, d, e] = [p(0.04, -0.03, 0.02), p(0.04, 0.04, -0.01), p(r * 0.28, 0.07, -0.005), p(r * 0.28, -0.025, 0.025)]
    const [f, g] = [p(r, 0.013, 0.02), p(r, -0.013, 0.025)]
    wirnik.quad(a, e, d, b, '#f4f6f6').quad(e, g, f, d, '#f4f6f6').quad(b, d, e, a, '#cfd6d9').quad(d, f, g, e, '#cfd6d9')
    wirnik.quad(p(r * 0.84, -0.017, 0.027), p(r * 0.92, -0.016, 0.027), p(r * 0.92, 0.028, 0.017), p(r * 0.84, 0.034, 0.016), pas)
  }
  spin(s, {shape: wirnik, x, y: h + 0.045, z: z + 0.17, axis: 'z', spins})
}

/** Elektrownia wiatrowa: trzy śmigła i owce, które udają, że nie słyszą */
export const farmawiatrowa = odmiany(2, (s, v, random) => {
  lawn(s, 0, 0, 2.99, 2.99, '#93b552')
  s.as({season: 'trawa'}, q => {
    q.ico(-0.7, -0.24, -0.8, 0.8, ['#8fb04c', '#9abb58', '#86a848'], {squash: 0.5, detail: 1})
    q.ico(0.9, -0.2, -0.3, 0.6, ['#8fb04c', '#9abb58', '#86a848'], {squash: 0.5, detail: 1})
  })
  const pas = v ? '#4f9a5a' : '#cf3a2e'
  smiglo(s, -0.78, -0.86, 4.1, 1.05, -70, pas)
  smiglo(s, 0.92, -0.42, 3.6, 1.0, -85, pas)
  smiglo(s, -0.5, 0.62, 3.0, 0.92, -96, pas)
  // Dróżka do stacji transformatorowej
  patch(s, 0.62, 0.95, 1.3, 0.8, '#c9bda6', 1)
  const [x, z] = [0.86, 0.9]
  s.box(x, 0, z, 0.56, 0.42, 0.4, '#e4dfd2', {top: '#5a626f'}).box(x, 0.42, z, 0.62, 0.04, 0.46, pas)
  door(s, wall(x, z + 0.2, 0), 0.14, pas, {wide: 0.17, h: 0.34, step: false, pane: false})
  pane(s, wall(x, z + 0.2, 0), -0.12, 0.12, 0.18, 0.16, random, {frame: '#5a626f', lit: 1})
  sign(s, wall(x, z + 0.24, 0), 'PRĄD', 0, 0.52, 0.09, null, pas, {neon: 0.8})
  for (let i = 0; i < 3; i++) {
    const px = 0.2 + i * 0.15
    s.box(px, 0, 0.82, 0.11, 0.2, 0.16, '#8f9aa5')
    for (const m of [-0.03, 0.03])
      s.cylinder(px + m, 0.2, 0.82, 0.014, 0.09, '#a8553f', {sides: 5}).ico(px + m, 0.3, 0.82, 0.016, '#c3ccd8')
  }
  krata(s, 0.3, 1.24, 0, 0.95, 0.09, 0.03, 4, ['#8f9aa5'], 0.012)
  s.box(0.3, 0.8, 1.24, 0.5, 0.02, 0.02, '#8f9aa5', {bottom: true})
  for (const m of [-0.22, 0, 0.22])
    s.tube(
      [
        [0.3 + m, 0.78, 1.24],
        [0.34 + m * 0.4, 0.4, 1.04],
        [0.35 + m * 0.5, 0.31, 0.84]
      ],
      0.006,
      '#23242b',
      {sides: 3, caps: false}
    )
  // Owce ustawione tyłem do wiatru
  const owca = new Shape().look({season: 'czysty'})
  owca
    .ico(0, 0.12, 0, 0.082, ['#f2eee4', '#e6e0d2'], {jag: 0.18, seed: 3, squash: 0.9})
    .box(0.095, 0.11, 0, 0.055, 0.06, 0.05, '#3a3530', {bottom: true})
  for (const a of [-0.04, 0.04]) for (const b of [-0.03, 0.03]) owca.box(a, 0, b, 0.016, 0.07, 0.016, '#3a3530')
  for (const [i, [px, pz, t]] of (
    [
      [-1.1, 0.2, 0.4],
      [-0.95, 0.42, 0.9],
      [-1.2, 0.98, 0.2],
      [0.1, 0.1, 0.6],
      [0.28, -0.1, 0.1],
      [-0.05, 1.2, 1.2]
    ] as const
  ).entries())
    s.add(owca, px, 0.01, pz, t, 1 + (i % 3) * 0.1)
  figure(s, -0.82, 0.6, 0.33, '#8a6a4a', {hair: '#c9b04a'})
  stick(s, [-0.74, 0, 0.62], [-0.74, 0.36, 0.62], 0.009, T.drewnoC)
  figure(s, 0.58, 1.26, 0.33, '#f0a02a', {hair: '#f0bf2a'})
  // Rękaw wiatrowy, który wie najlepiej
  s.box(1.3, 0, 0.42, 0.024, 0.8, 0.024, T.stal)
  for (let i = 0; i < 4; i++)
    s.add(
      turned(
        new Shape()
          .look({sway: 0.5})
          .cylinder(0, 0, 0, 0.055 - i * 0.008, 0.09, i % 2 ? '#f7f5ee' : '#e8662a', {sides: 7, r2: 0.047 - i * 0.008}),
        0,
        0,
        -PI / 2 - 0.15
      ),
      1.31 - 0.36 + i * 0.09,
      0.72 + i * 0.013,
      0.42
    )
  for (const [px, pz, h] of [
    [-1.32, -0.1, 0.6],
    [1.32, -1.2, 0.75],
    [0.1, -1.3, 0.7],
    [-1.3, 1.34, 0.55]
  ] as const)
    tree(s, px, pz, h, v + Math.round(px * 7))
  shine(s, 0.85, 1.25, 0.9, '#ffe0b0', 0.8)
})

/** Serwerownia: chmura mieszka na dachu i jest podłączona kablem */
export const serwerownia = odmiany(2, (s, v, random) => {
  const [mur, c] = v ? ['#3a4658', '#5fe0ff'] : ['#2f323c', '#6dff9a']
  paving(s, 0, 0, 1.99, 1.99, 0.4, '#a9a7a4')
  const [z, w, d, h] = [-0.34, 1.76, 1.14, 1.3]
  shell(s, 0, 0, z, w, h, d, mur)
  // Szafy serwerowe na całej elewacji, diody mrugają
  for (const k of [0, 1, 3] as const) {
    const f = wallOf(0, z, w, d, k)
    const n = k ? 5 : 7
    const wide = (k ? d : w) - 0.14
    for (let i = 0; i < n; i++) {
      const x = -wide / 2 + ((i + 0.5) * wide) / n
      if (!k && i === 3) continue
      slab(s, f, x, 0.08, wide / n - 0.03, h - 0.2, 0.025, '#1f2129', {bottom: false})
      for (let r = 0; r < 9; r++) {
        plate(s, f, x, 0.13 + r * 0.115, wide / n - 0.07, 0.08, r % 2 ? '#3a3e4a' : '#343844', 0.03)
        neon(s, q => {
          for (let m = 0; m < 3; m++)
            if ((i * 5 + r * 3 + m * 7 + v) % 4)
              plate(
                q,
                f,
                x - wide / n / 2 + 0.07 + m * 0.035,
                0.155 + r * 0.115,
                0.02,
                0.026,
                (i + r * 2 + m) % 7 === 0 ? '#ff6a4a' : (i + r + m) % 3 ? c : '#ffd24a',
                0.034
              )
        })
      }
    }
  }
  const f = wallOf(0, z, w, d, 0)
  door(s, f, 0, '#c3ccd8', {wide: 0.2, h: 0.44, frame: c, step: false})
  sign(s, f, '404', 0, 0.62, 0.09, '#1f2129', c, {neon: 1, wide: 0.24, deep: 0.02, pad: 0.025})
  for (const x of spread(4, 1.5)) pane(s, wallOf(0, z, w, d, 2), x, 0.4, 0.2, 0.3, random, {frame: '#5a626f', lit: 0.4})
  flatRoof(s, 0, h, z, w, d, '#5a6270', {h: 0.09, floor: '#7f8590'})
  // Cztery wentylatory
  const y = h + 0.02
  for (const [i, x] of [-0.66, 0.66].entries())
    for (const [k, m] of [-0.3, 0.3].entries()) {
      s.cylinder(x, y, z + m, 0.2, 0.16, '#c3c9ce', {sides: 14, r2: 0.18, top: '#23242b'})
      const wir = czesc()
      for (let b = 0; b < 4; b++)
        wir.add(
          turned(new Shape().look({season: 'odsniezany'}).box(0.085, 0, 0, 0.13, 0.012, 0.075, '#8f9aa5', {bottom: true}), 0.4),
          0,
          0,
          0,
          (b * PI) / 2
        )
      wir.cylinder(0, -0.01, 0, 0.03, 0.04, '#5a626f', {sides: 6})
      spin(s, {shape: wir, x, y: y + 0.17, z: z + m, axis: 'y', spins: (i + k) % 2 ? 260 : -230})
    }
  // Chmura
  const ch = v ? ['#eaf6fb', '#ffffff', '#dcecf4'] : ['#f7f5f2', '#ffffff', '#e6eaee']
  s.as({season: 'czysty', neon: 0.12}, q => {
    for (const [i, [x, cy, k, r]] of (
      [
        [-0.32, 0.36, 0, 0.2],
        [-0.12, 0.5, -0.03, 0.27],
        [0.14, 0.46, 0.02, 0.25],
        [0.35, 0.36, 0, 0.18],
        [0.0, 0.34, 0.12, 0.2],
        [0.02, 0.34, -0.14, 0.2]
      ] as const
    ).entries())
      q.ico(x, y + cy, z + k, r, ch, {detail: 1, seed: i, squash: 0.9})
  })
  s.as({season: 'czysty', neon: 0.7}, q =>
    q.add(
      wycinanka(
        [
          [0.02, 0.2],
          [-0.1, -0.02],
          [-0.015, -0.02],
          [-0.06, -0.2],
          [0.1, 0.05],
          [0.015, 0.05],
          [0.07, 0.2]
        ],
        0.04,
        '#ffd24a',
        '#e0a016',
        {neon: 0.7}
      ),
      0.0,
      y + 0.44,
      z + 0.32
    )
  )
  for (const [x, t] of [
    [-0.24, c],
    [0.0, '#ffd24a'],
    [0.24, '#ff8a5a']
  ] as const)
    s.tube(
      [
        [x, y + 0.24, z + 0.04],
        [x * 1.1, y + 0.1, z + 0.12],
        [x * 1.4, y + 0.02, z + 0.3],
        [x * 1.4, y + 0.03, z + 0.46],
        [x * 1.4, h + 0.11, z + d / 2 + 0.03],
        [x * 1.4, h - 0.05, z + d / 2 + 0.05]
      ],
      0.018,
      t,
      {sides: 4}
    )
  // Wtyczka, której ktoś właśnie się przygląda
  s.tube(
    [
      [-0.9, 0.03, 0.2],
      [-0.72, 0.03, 0.42],
      [-0.5, 0.03, 0.5]
    ],
    0.03,
    '#23242b',
    {sides: 5}
  )
  s.box(-0.42, 0, 0.51, 0.16, 0.09, 0.12, '#33343e')
    .box(-0.32, 0.03, 0.48, 0.06, 0.02, 0.02, '#c3ccd8')
    .box(-0.32, 0.03, 0.54, 0.06, 0.02, 0.02, '#c3ccd8')
  s.box(-0.1, 0, 0.51, 0.1, 0.13, 0.16, '#e9e4d6')
    .box(-0.151, 0.03, 0.48, 0.004, 0.024, 0.024, '#23242b')
    .box(-0.151, 0.03, 0.54, 0.004, 0.024, 0.024, '#23242b')
  figure(s, -0.4, 0.74, 0.33, '#5f9ac0', {hair: '#5a3f2c'})
  figure(s, 0.24, 0.5, 0.33, '#23242b', {hair: '#c98a3f'})
  s.box(0.24, 0.17, 0.58, 0.1, 0.014, 0.07, '#8f9aa5', {bottom: true})
  s.as({season: 'czysty', neon: 0.6}, q => plate(q, wall(0.24, 0.625, PI, 0), 0, 0.184, 0.1, 0.07, c, 0))
  parked(s, 0.66, 0.68, PI / 2, 11)
  for (const k of [0.36, 0.52]) s.box(-0.84, 0, k + 0.2, 0.2, 0.26, 0.12, '#8fa0a8', {top: '#5a626f'})
  fenced(s, 0, 0, 1.94, 1.94, 'prety', '#4a4f58', [-0.2, 0.26], 0.2)
  for (const x of [-0.9, 0.9]) globe(s, x, 0.9, 0.5)
  shine(s, 0, 0.35, 1.5, c, 0.9)
})

/** Telewizja: na dachu odbiornik z planszą, bo program znowu się opóźnia */
export const telewizja = odmiany(2, (s, v, random) => {
  const [mur, a, c] = v ? ['#dcd6c8', '#b8452f', '#ffb04a'] : ['#cfd6da', '#24508a', '#5fc8ff']
  paving(s, 0, 0, 2.99, 2.99, 0.5, '#b8b3a8')
  // Niskie studio z boku, wysoki korpus po prawej
  const [w1, d1, h1] = [2.7, 1.5, 0.8]
  shell(s, 0, 0, -0.55, w1, h1, d1, mur)
  const f = wallOf(0, -0.55, w1, d1, 0)
  s.as({season: 'czysty', gloss: 0.7}, q => plate(q, f, 0.66, 0.06, 1.2, 0.5, '#8fc0d0', 0.012, 1))
  for (let i = 0; i <= 6; i++) slab(s, f, 0.06 + i * 0.2, 0, 0.026, 0.62, 0.03, '#f2eee4', {bottom: false})
  door(s, f, 0.66, a, {wide: 0.3, h: 0.46, frame: '#f2eee4', step: false})
  // Wielkie drzwi studia numer jeden
  slab(s, f, -0.72, 0, 0.72, 0.62, 0.02, '#5a626f', {bottom: false})
  for (let i = 0; i < 6; i++) plate(s, f, -0.72, 0.06 + i * 0.095, 0.7, 0.012, '#454b56', 0.023)
  letters(s, f, '1', -0.72, 0.32, 0.36, '#f0bf2a', {out: 0.026, bold: 1.6})
  neon(s, q => slab(q, f, -0.72, 0.66, 0.4, 0.09, 0.04, '#ff3a2e'))
  letters(s, f, 'CISZA', -0.72, 0.705, 0.055, '#ffffff', {out: 0.046})
  for (const k of [1, 2, 3] as const)
    panes(s, wallOf(0, -0.55, w1, d1, k), spread(k === 2 ? 7 : 4, (k === 2 ? w1 : d1) - 0.2), [0.24], 0.2, 0.3, random, {frame: '#f2eee4'})
  flatRoof(s, 0, h1, -0.55, w1, d1, a, {h: 0.09})
  const y = h1 + 0.012
  // Telewizor z lampą, sześć osób wysokości
  const [tx, tz, tw, th, td] = [0.42, -0.6, 1.62, 1.26, 0.72]
  for (const m of [-0.55, 0.55])
    for (const k of [-0.2, 0.2]) stick(s, [tx + m * 1.1, y, tz + k * 1.3], [tx + m, y + 0.24, tz + k], 0.035, '#5a3a22')
  s.as({season: 'odsniezany', gloss: 0.4}, q =>
    q.bevel(tx, y + 0.22, tz, tw, th, td, v ? '#c98a4b' : '#a8683a', {r: 0.08, bottom: true, edge: '#d9a068'})
  )
  const g = wall(tx, tz + td / 2, 0, y + 0.22)
  plate(s, g, -0.2, 0.12, 1.12, 1.02, '#23242b', 0.006)
  // Plansza kontrolna
  s.as({season: 'czysty', neon: 0.85}, q => {
    const [L, W, B, H] = [-0.72, 1.04, 0.16, 0.94]
    plate(q, g, L + W / 2, B, W, H, '#8a8f98', 0.01)
    for (const [i, k] of ['#f7f5ee', '#f0e03a', '#3fd8d8', '#3fc84a', '#d83ac8', '#d8342a', '#2f4ad8'].entries())
      plate(q, g, L + 0.02 + ((i + 0.5) * (W - 0.04)) / 7, B + 0.36, (W - 0.04) / 7, H - 0.38, k, 0.014)
    for (let i = 0; i < 6; i++)
      plate(
        q,
        g,
        L + 0.02 + ((i + 0.5) * (W - 0.04)) / 6,
        B + 0.02,
        (W - 0.04) / 6,
        0.32,
        nth(['#23242b', '#f7f5ee', '#5a5f68', '#f7f5ee', '#23242b', '#b9bec4'], i),
        0.014
      )
    obwarzanek(q, tx + L + W / 2, y + 0.22 + B + H / 2, tz + td / 2 + 0.018, 0.4, 0.014, () => '#ffffff', 22, 4)
    slab(q, g, L + W / 2, B + 0.27, 0.62, 0.16, 0.012, '#23242b', {from: 0.014})
    letters(q, g, 'PRZERWA', L + W / 2, B + 0.35, 0.085, '#ffffff', {out: 0.032, bold: 1.5})
  })
  for (const [i, py] of [0.98, 0.76].entries()) {
    const [px, qy, pz] = on(g, 0.6, py, 0.03)
    s.as({gloss: 0.6}, q => q.barrel(px, qy, pz, 0.085, 0.07, '#e8dcc0', {along: 'z', sides: 12, cap: '#f7f0dc'})).box(
      px,
      qy + 0.01,
      pz + 0.038,
      0.016,
      0.07,
      0.006,
      i ? '#d8342a' : '#33343c',
      {bottom: true}
    )
  }
  for (let i = 0; i < 7; i++) plate(s, g, 0.6, 0.16 + i * 0.06, 0.24, 0.024, '#5a3a22', 0.008)
  // Królicze uszy
  s.ico(tx, y + th + 0.24, tz, 0.09, '#23242b', {detail: 1})
  for (const m of [-1, 1])
    s.tube(
      [
        [tx, y + th + 0.27, tz],
        [tx + m * 0.5, y + th + 1.0, tz]
      ],
      0.018,
      '#c3ccd8',
      {sides: 5}
    ).ico(tx + m * 0.51, y + th + 1.02, tz, 0.045, '#d8342a')
  // Talerze na niskiej części dachu
  for (const [px, pz, r] of [
    [-0.95, -0.3, 0.3],
    [-0.75, -0.95, 0.24],
    [-1.12, -0.86, 0.19]
  ] as const) {
    s.box(px, y, pz, 0.08, r * 0.9, 0.08, '#8f9aa5').box(px, y, pz, 0.2, 0.04, 0.2, '#8f9aa5')
    dish(s, px, y + r * 1.25, pz, r, '#f2f4f4')
  }
  sign(s, wall(-0.2, 0.62, 0), 'TELEWIZJA', 0, 0.93, 0.15, a, '#ffffff', {neon: 1, deep: 0.04})
  for (const x of [-0.75, 0.35]) s.box(x, 0, 0.6, 0.05, 0.84, 0.05, '#f2eee4')
  // Wóz transmisyjny z masztem, reporter i ekipa
  const woz = new Shape()
  for (const x of [-0.25, 0.28])
    for (const m of [-0.15, 0.15]) woz.barrel(x, 0.07, m, 0.07, 0.05, '#23242b', {along: 'z', sides: 8, cap: '#c3ccd8'})
  woz
    .bevel(-0.08, 0.07, 0, 0.66, 0.36, 0.32, '#f7f5ee', {r: 0.03, bottom: true})
    .bevel(0.34, 0.07, 0, 0.2, 0.25, 0.3, a, {r: 0.04, bottom: true})
    .box(-0.08, 0.18, 0, 0.665, 0.07, 0.325, a)
  glass(woz, q => q.box(0.4, 0.2, 0, 0.09, 0.1, 0.27, '#6f9fb8'))
  letters(woz, wall(-0.08, 0.164, 0), 'NA ŻYWO', 0, 0.215, 0.06, '#ffffff', {out: 0.004})
  woz.box(-0.2, 0.43, 0, 0.04, 0.3, 0.04, '#8f9aa5')
  dish(woz, -0.2, 0.82, 0, 0.16)
  s.add(woz, -0.85, 0.01, 1.02, 0.1)
  figure(s, 0.02, 1.02, 0.35, a, {hair: '#e8c15a'})
  stick(s, [0.07, 0.2, 1.08], [0.08, 0.27, 1.1], 0.012, '#23242b')
  s.ico(0.08, 0.285, 1.1, 0.024, '#d8342a')
  figure(s, 0.14, 1.36, 0.33, '#5a6070', {hair: '#33343c'})
  s.box(0.2, 0.24, 1.32, 0.07, 0.07, 0.14, '#23242b', {bottom: true}).barrel(0.2, 0.275, 1.23, 0.024, 0.05, '#5a6070', {
    along: 'z',
    sides: 7
  })
  for (const t of [0.4, 2.5, 4.6]) stick(s, [0.2, 0.24, 1.32], [0.2 + cos(t) * 0.1, 0, 1.32 + sin(t) * 0.1], 0.008, '#23242b')
  figure(s, 0.34, 1.26, 0.33, '#6fa53c')
  stick(s, [0.36, 0.26, 1.24], [0.1, 0.46, 1.08], 0.008, '#23242b')
  s.ico(0.09, 0.45, 1.07, 0.04, '#5a5f68', {jag: 0.2})
  parked(s, 0.86, 1.1, PI / 2, 1)
  parked(s, 1.2, 1.1, PI / 2, 2)
  for (const x of [-1.35, 1.38]) tree(s, x, 0.55, 0.85, v + Math.round(x * 3))
  clutter(s, -0.95, y, -0.6, 0.3, 0.3, random, 0.3)
  shine(s, 0.5, 0.5, 1.8, c, 1)
  shine(s, -0.8, 0.6, 1.1, '#ff8a6a', 0.7)
})

/** Słoneczna wieża: pierścienie luster patrzą w jeden punkt, i ten punkt to czuje */
export const wiezasloneczna = odmiany(2, (s, v, random) => {
  s.as({season: 'zwykly'}, q => patch(q, 0, 0, 2.99, 2.99, v ? '#cdb684' : '#b9b87a', 0))
  s.as({season: 'odsniezany'}, q => q.cylinder(0, 0, 0, 0.42, 0.05, '#d8d2c4', {sides: 18}))
  const H = 3.7
  // Smukły trzon i żarząca się głowica
  s.lathe(
    0,
    0.05,
    0,
    [
      [0.24, 0],
      [0.17, 0.8],
      [0.125, 2.2],
      [0.12, H - 0.8],
      [0.22, H - 0.62]
    ],
    ['#eee9dc', '#f4f0e6', '#eee9dc', '#dcd6c8'],
    12
  )
  s.cylinder(0, H - 0.57, 0, 0.24, 0.06, '#5a626f', {sides: 12})
  s.as({neon: 1, season: 'czysty'}, q => {
    q.cylinder(0, H - 0.51, 0, 0.19, 0.42, '#fff0b8', {sides: 14})
    for (let i = 0; i < 14; i += 2) {
      const t = ((i + 0.5) / 14) * TAU
      q.box(cos(t) * 0.19, H - 0.51, sin(t) * 0.19, 0.018, 0.42, 0.018, '#ffb83a')
    }
  })
  s.cylinder(0, H - 0.09, 0, 0.25, 0.07, '#5a626f', {sides: 12})
    .cylinder(0, H - 0.02, 0, 0.1, 0.12, '#c3ccd8', {sides: 8})
    .box(0, H + 0.1, 0, 0.02, 0.3, 0.02, '#d8342a')
  // Promienie: cztery cienkie smugi, żeby od razu było wiadomo, po co te lustra
  door(s, okragla(0, 0, 0.235), 0, '#d8842a', {wide: 0.16, h: 0.36, step: false})
  panes(s, okragla(0, 0, 0.18), [0], [0.8, 1.3], 0.07, 0.13, random, {lit: 1})
  // Lustra w pierścieniach, każde pochylone do wieży
  for (const [ring, r] of [0.66, 0.92, 1.18, 1.42].entries()) {
    const n = 11 + ring * 5
    for (let i = 0; i < n; i++) {
      const t = ((i + (ring % 2) * 0.5) / n) * TAU
      const [x, z] = [cos(t) * r, sin(t) * r]
      if (Math.abs(x) > 1.37 || Math.abs(z) > 1.37 || (z > 0.5 && Math.abs(x) < 0.24)) continue
      const m = new Shape()
      const wys = 0.15
      m.box(0, 0, 0, 0.02, wys, 0.02, '#8f9aa5')
      const lustro = new Shape().look({gloss: 1, season: 'odsniezany'})
      lustro.box(0, -0.008, 0, 0.2, 0.012, 0.15, '#8f9aa5', {bottom: true, top: nth(['#bfe4f4', '#d8f0fa', '#a8d4ea'], i + ring)})
      lustro.quad([-0.094, 0.006, 0.069], [0.0, 0.006, 0.069], [-0.03, 0.006, -0.069], [-0.094, 0.006, -0.069], '#eefaff')
      m.add(turned(lustro, -0.62 - ring * 0.06), 0, wys + 0.02, 0)
      s.add(m, x, 0.01, z, PI / 2 - t + PI)
    }
  }
  // Droga, budka i dozorca z leżakiem
  s.as({season: 'odsniezany'}, q => patch(q, 0, 1.0, 0.3, 0.98, '#8f8a80', 1))
  s.box(1.24, 0, 1.24, 0.36, 0.34, 0.28, '#f2eee4', {top: '#d8842a'})
  s.as({season: 'czysty'}, q => plate(q, wall(1.24, 1.38, 0), 0, 0.12, 0.22, 0.14, '#ffcf8a', 0.005, 1))
  sign(s, wall(-1.12, 1.4, 0), 'SŁOŃCE', 0, 0.32, 0.1, '#d8842a', '#fff6da', {neon: 0.8, deep: 0.03})
  for (const m of [-0.22, 0.22]) s.box(-1.12 + m, 0, 1.39, 0.03, 0.24, 0.03, T.stal)
  s.box(0.2, 0.05, 0.46, 0.3, 0.02, 0.12, '#f0bf2a', {bottom: true})
  s.add(turned(new Shape().box(0, 0, 0, 0.14, 0.02, 0.12, '#f0bf2a', {bottom: true}), 0, 0, -0.9), 0.38, 0.1, 0.46)
  s.box(0.18, 0.07, 0.46, 0.22, 0.045, 0.07, '#a8603a')
    .ico(0.34, 0.14, 0.46, 0.045, '#a8603a', {detail: 1})
    .box(0.355, 0.145, 0.46, 0.02, 0.02, 0.07, '#23242b')
  figure(s, -0.14, 0.62, 0.33, '#e8e4d8', {hair: '#f0bf2a'})
  shine(s, 0, 0, 2.6, '#ffe6a0', 1)
})

/** Znak promieniowania */
function promien(s: Shape, w: Wall, a: number, y: number, r: number): void {
  krag(s, w, a, y, r, '#f0bf2a', 0.008, 0, 14)
  for (let i = 0; i < 3; i++) {
    const t = (i / 3) * TAU + PI / 2
    const p = (k: number, d: number): Vec => on(w, a + cos(t + d) * r * k, y + sin(t + d) * r * k, 0.014)
    s.quad(p(0.26, -0.5), p(0.84, -0.5), p(0.88, 0), p(0.26, 0), '#23242b').quad(
      p(0.26, 0),
      p(0.88, 0),
      p(0.84, 0.5),
      p(0.26, 0.5),
      '#23242b'
    )
  }
  krag(s, w, a, y, r * 0.15, '#23242b', 0.014, 0, 8)
}

/** Atomówka: dwa kominy z parą, reaktor pod kopułą i ryba, która widzi więcej */
export const atomowka = odmiany(2, (s, v, random) => {
  paving(s, 0, 0, 2.99, 2.99, 0.5, '#b3b0a8')
  const c = v ? '#4f8f5a' : '#2f6fa8'
  const chlodnia = (x: number, z: number, k: number): void => {
    const p: [number, number][] = [
      [0.62, 0.12],
      [0.52, 0.6],
      [0.42, 1.2],
      [0.385, 1.6],
      [0.4, 2.0],
      [0.44, 2.25],
      [0.4, 2.25],
      [0.36, 1.9]
    ]
    s.lathe(
      x,
      0,
      z,
      p.map(([r, y]) => [r * k, y * k] as const),
      ['#d8d4ca', '#dedad0', '#e4e0d6', '#e4e0d6', '#d83a2e', '#c9c4b8', '#5a5a5e'],
      20
    )
    for (const y of [1.74, 1.98]) s.cylinder(x, y * k, z, (0.4 + (y - 1.7) * 0.05) * k, 0.09, '#f2eee4', {sides: 20, r2: 0.41 * k})
    for (let i = 0; i < 16; i++) {
      const [t, u] = [(i / 16) * TAU, ((i + 0.5) / 16) * TAU]
      stick(
        s,
        [x + cos(t) * 0.66 * k, 0, z + sin(t) * 0.66 * k],
        [x + cos(u) * 0.62 * k, 0.14 * k, z + sin(u) * 0.62 * k],
        0.018,
        '#c9c4b8'
      )
    }
    s.cylinder(x, 1.95 * k, z, 0.37 * k, 0.02, '#f7f5ee', {sides: 14})
    kleby(s, x, 2.22 * k, z, 0.3 * k, 4, undefined, v + Math.round(x * 3))
  }
  chlodnia(-0.78, -0.76, 0.98)
  chlodnia(0.72, -0.82, 0.86)
  // Reaktor pod kopułą
  const [rx, rz] = [-0.1, 0.22]
  s.cylinder(rx, 0, rz, 0.4, 0.62, '#efebe0', {sides: 18})
  for (const y of [0.18, 0.56]) s.cylinder(rx, y, rz, 0.412, 0.04, c, {sides: 18})
  s.lathe(
    rx,
    0.62,
    rz,
    [
      [0.4, 0],
      [0.36, 0.17],
      [0.24, 0.32],
      [0.1, 0.4],
      [0, 0.41]
    ],
    ['#e4e0d6', '#efebe0', '#f4f1e8', '#f7f5ee'],
    18
  )
  s.cylinder(rx, 1.02, rz, 0.05, 0.05, '#8f9aa5', {sides: 8})
  promien(s, okragla(rx, rz, 0.402), 0, 0.38, 0.13)
  // Hala turbin z rurami
  const [hx, hz, hw, hd, hh] = [0.86, 0.2, 0.96, 0.62, 0.56]
  shell(s, hx, 0, hz, hw, hh, hd, '#dcd8cc')
  const f = wallOf(hx, hz, hw, hd, 0)
  panes(s, f, spread(4, hw - 0.1), [0.2], 0.15, 0.24, random, {frame: c, lit: 0.9})
  s.box(hx, hh - 0.09, hz, hw + 0.02, 0.06, hd + 0.02, c, {bottom: true})
  flatRoof(s, hx, hh, hz, hw, hd, '#8f9aa5', {h: 0.05})
  for (const m of [-0.28, 0, 0.28]) s.barrel(hx + m, hh + 0.09, hz, 0.075, 0.42, '#c3ccd8', {along: 'z', sides: 9, cap: c})
  s.as({season: 'odsniezany'}, q => {
    for (const y of [0.24, 0.4])
      q.tube(
        [
          [rx + 0.36, y, rz],
          [hx - hw / 2, y, rz]
        ],
        0.045,
        y > 0.3 ? '#d8342a' : '#2f6fb0',
        {sides: 7}
      )
    q.tube(
      [
        [-0.78, 0.3, -0.2],
        [-0.78, 0.3, 0.2],
        [-0.48, 0.3, 0.22]
      ],
      0.05,
      '#2f6fb0',
      {sides: 7}
    )
  })
  // Staw chłodzący z trójoką rybą
  s.as({season: 'odsniezany'}, q => q.cylinder(-0.92, 0.0, 0.82, 0.44, 0.05, '#cfcabd', {sides: 16}))
  s.as({gloss: 1, season: 'czysty', neon: 0.25}, q => q.cylinder(-0.92, 0.03, 0.82, 0.38, 0.025, '#5fd8a8', {sides: 16, top: '#6fe0b4'}))
  const ryba = czesc()
  ryba
    .ico(0, 0, 0, 0.12, '#f08a3a', {detail: 1, squash: 0.95})
    .tri([-0.09, 0, 0], [-0.24, 0.1, 0], [-0.24, -0.08, 0], '#e0702a')
    .tri([-0.24, 0.1, 0], [-0.09, 0, 0], [-0.24, -0.08, 0], '#e0702a')
    .tri([0.03, 0.1, 0], [-0.06, 0.1, 0], [-0.05, 0.19, 0], '#e0702a')
    .tri([-0.06, 0.1, 0], [0.03, 0.1, 0], [-0.05, 0.19, 0], '#e0702a')
  for (const [x, y, z] of [
    [0.07, 0.05, 0.075],
    [0.07, 0.05, -0.075],
    [0.1, 0.1, 0]
  ] as const)
    ryba.ico(x, y, z, 0.036, '#ffffff', {detail: 1}).ico(x + 0.022, y + 0.006, z * 1.25, 0.018, '#23242b')
  s.add(turned(ryba, 0, 0, 0.5), -0.88, 0.17, 0.84, -0.5)
  figure(s, -0.4, 1.0, 0.33, '#8a6a4a', {hair: '#c9b04a'})
  s.tube(
    [
      [-0.44, 0.22, 0.98],
      [-0.62, 0.42, 0.92],
      [-0.76, 0.34, 0.88]
    ],
    0.006,
    T.drewnoC,
    {sides: 3}
  ).tube(
    [
      [-0.76, 0.34, 0.88],
      [-0.78, 0.06, 0.86]
    ],
    0.002,
    '#f7f5ee',
    {sides: 3}
  )
  // Dozorca, który świeci od wtorku, i brama
  s.as({neon: 0.55, season: 'czysty'}, q => figure(q, 0.5, 1.12, 0.34, '#a8ff6a', {head: '#d4ff9a', hair: '#8aff5a'}))
  s.box(0.2, 0, 1.22, 0.26, 0.36, 0.24, '#f2eee4', {top: c})
  s.as({season: 'czysty'}, q => plate(q, wall(0.2, 1.34, 0), 0, 0.16, 0.18, 0.13, '#ffcf8a', 0.005, 1))
  sign(s, wall(1.0, 1.38, 0), 'ATOM', 0, 0.42, 0.14, c, '#ffffff', {neon: 0.9, deep: 0.04})
  for (const m of [-0.24, 0.24]) s.box(1.0 + m, 0, 1.37, 0.035, 0.32, 0.035, T.stal)
  for (const [i, [x, z]] of (
    [
      [0.62, 0.78],
      [0.76, 0.78],
      [0.69, 0.88]
    ] as const
  ).entries()) {
    beczka(s, x, z, '#f0bf2a', 0.17)
    promien(s, okragla(x, z, 0.066), 0, 0.09, 0.034)
    if (!i) s.as({neon: 0.7, season: 'czysty'}, q => q.cylinder(x, 0.17, z, 0.05, 0.012, '#8aff5a', {sides: 8}))
  }
  parked(s, 1.2, 0.86, PI / 2, 1)
  fenced(s, 0, 0, 2.92, 2.92, 'prety', '#6a727c', [0.36, 0.7], 0.2)
  for (const [x, z] of [
    [-1.3, 0.2],
    [1.34, 1.2],
    [-0.1, 1.34]
  ] as const)
    globe(s, x, z, 0.62)
  shine(s, 0.5, 1.1, 0.9, '#a8ff6a', 1)
  shine(s, -0.92, 0.82, 1, '#6fffc0', 0.8)
  shine(s, 0.8, 0.7, 1.4, '#ffe0b0', 0.7)
})

/** Kosmodrom: rakieta z biletem w jedną stronę i zegar, który znów się zatrzymał */
export const kosmodrom = odmiany(2, (s, v, random) => {
  paving(s, 0, 0, 2.99, 2.99, 0.6, '#a8a6a2')
  const a = v ? '#e8842a' : '#d8342a'
  const [x, z] = [0.3, -0.42]
  // Płyta startowa i rowy odprowadzające ogień
  s.as({season: 'odsniezany'}, q => {
    q.cylinder(x, 0, z, 0.86, 0.1, '#8f8d8a', {sides: 8, turn: PI / 8, r2: 0.8, top: '#7d7b79'})
    for (let i = 0; i < 8; i++) q.box(x - 0.42 + i * 0.12, 0.1, z + 0.56, 0.06, 0.004, 0.1, i % 2 ? '#23242b' : '#f0bf2a')
  })
  s.cylinder(x, 0.1, z, 0.36, 0.14, '#5a5c62', {sides: 12, r2: 0.3, top: '#23242b'})
  // Rakieta
  s.as({season: 'odsniezany', gloss: 0.4}, q => {
    const y0 = 0.42
    q.lathe(
      x,
      y0,
      z,
      [
        [0.2, 0],
        [0.24, 0.05],
        [0.24, 1.5],
        [0.21, 1.6],
        [0.21, 2.5],
        [0.18, 2.6],
        [0.17, 2.95],
        [0.13, 3.2],
        [0.06, 3.42],
        [0, 3.55]
      ],
      ['#5a626f', '#f4f2ec', '#23242b', '#f4f2ec', a, '#f4f2ec', a, a, shade(a, 1.15)],
      16
    )
    for (const y of [0.35, 1.2]) q.cylinder(x, y0 + y, z, 0.243, 0.08, a, {sides: 16})
    for (let i = 0; i < 8; i += 2)
      for (let k = 0; k < 3; k++) {
        const t = ((i + (k % 2)) / 8) * TAU + 0.2
        q.add(
          new Shape().look({season: 'odsniezany'}).box(0, 0, 0, 0.012, 0.09, 0.15, '#23242b'),
          x + cos(t) * 0.205,
          y0 + 1.75 + k * 0.09,
          z - sin(t) * 0.205,
          t
        )
      }
    // Boczne dopalacze ze stożkami
    for (const m of [-1, 1]) {
      q.lathe(
        x + m * 0.34,
        y0 - 0.06,
        z,
        [
          [0.1, 0],
          [0.115, 0.04],
          [0.115, 1.25],
          [0.06, 1.46],
          [0, 1.56]
        ],
        ['#5a626f', '#e9e6de', a, shade(a, 1.1)],
        11
      )
      q.cylinder(x + m * 0.34, y0 + 0.5, z, 0.118, 0.06, '#23242b', {sides: 11})
      q.cylinder(x + m * 0.34, y0 - 0.16, z, 0.1, 0.11, '#3f434d', {sides: 9, r2: 0.06})
    }
    for (const t of [PI / 2, -PI / 2])
      q.add(
        wycinanka(
          [
            [0, 0],
            [0.2, -0.12],
            [0.2, 0.08],
            [0, 0.42]
          ],
          0.03,
          a
        ),
        x,
        y0 + 0.02,
        z - sin(t) * 0.22,
        t
      )
    q.cylinder(x, y0 - 0.14, z, 0.17, 0.15, '#3f434d', {sides: 11, r2: 0.1})
    for (const [k, y] of [
      [0.055, 2.72],
      [0.05, 2.98]
    ] as const)
      krag(q, wall(x, z + (y > 2.8 ? 0.165 : 0.178), 0), 0, y0 + y - 0.03, k + 0.016, '#8f9aa5', 0.002, 0, 10)
  })
  s.as({season: 'czysty', gloss: 0.9}, q => {
    krag(q, wall(x, z + 0.178, 0), 0, 3.11, 0.052, '#ffcf8a', 0.006, 1, 10)
    krag(q, wall(x, z + 0.165, 0), 0, 3.37, 0.046, '#ffcf8a', 0.006, 1, 10)
  })
  // Napis z góry na dół
  for (const [i, l] of [...'MARS'].entries())
    letters(s, wall(x, z + 0.242, 0), l, 0, 1.76 - i * 0.2, 0.15, i ? '#23242b' : a, {out: 0.004, bold: 1.5})
  // Wieża obsługowa z ramionami
  const tx = x + 0.78
  krata(s, tx, z, 0.06, 3.7, 0.16, 0.16, 9, [a, shade(a, 0.85)], 0.022)
  s.box(tx, 0.06, z, 0.12, 3.6, 0.12, '#c3c0b8')
  for (const y of [1.3, 2.2, 3.05]) {
    s.box((x + tx) / 2 - 0.0, y, z, tx - x - 0.34, 0.07, 0.1, '#e9e6de', {bottom: true}).box(tx, y - 0.02, z, 0.42, 0.03, 0.42, '#8f9aa5', {
      bottom: true
    })
    neon(
      s,
      q => q.box(tx - 0.2, y + 0.02, z + 0.2, 0.04, 0.04, 0.04, '#ffe6a8').box(tx + 0.2, y + 0.02, z + 0.2, 0.04, 0.04, 0.04, '#ffe6a8'),
      0.8
    )
  }
  beam(s, [tx, 3.76, z], [x + 0.1, 4.16, z], 0.05, 0.05, a, {caps: true})
  neon(s, q => q.box(tx, 3.78, z, 0.06, 0.08, 0.06, '#ff4a3a'))
  figure(s, x + 0.42, z + 0.0, 0.3, '#f4f2ec', {y: 3.12, head: '#f4f2ec', hair: '#f4f2ec'})
  // Para z odpowietrzników
  kleby(s, x - 0.46, 0.18, z + 0.24, 0.15, 3, undefined, v)
  kleby(s, x + 0.4, 0.14, z + 0.4, 0.12, 3, undefined, v + 3)
  kleby(s, x - 0.2, 0.12, z + 0.46, 0.12, 2, undefined, v + 5)
  // Kule z paliwem
  for (const [px, pz, c] of [
    [-1.12, -1.1, '#f4f2ec'],
    [-0.62, -1.18, '#e4e8ec']
  ] as const) {
    for (const t of [0.6, 2.2, 3.8, 5.4])
      stick(s, [px + cos(t) * 0.17, 0, pz + sin(t) * 0.17], [px + cos(t) * 0.15, 0.26, pz + sin(t) * 0.15], 0.018, '#8f9aa5')
    s.as({season: 'odsniezany', gloss: 0.6}, q =>
      q.ico(px, 0.4, pz, 0.23, c, {detail: 1}).cylinder(px, 0.385, pz, 0.232, 0.03, a, {sides: 14})
    )
  }
  s.as({season: 'odsniezany'}, q =>
    q.tube(
      [
        [-0.62, 0.2, -1.1],
        [-0.4, 0.06, -0.9],
        [-0.1, 0.06, -0.7],
        [x - 0.3, 0.12, z - 0.1]
      ],
      0.03,
      '#c3ccd8',
      {sides: 5}
    )
  )
  // Centrum lotów: taras, talerz i okna od ściany do ściany
  const [cx, cz, cw, cd, ch] = [-0.92, 0.62, 0.92, 0.62, 0.62]
  shell(s, cx, 0, cz, cw, ch, cd, '#efebe0')
  const f = wallOf(cx, cz, cw, cd, 0)
  s.as({season: 'czysty', gloss: 0.8}, q => {
    plate(q, f, 0, 0.36, cw - 0.06, 0.18, '#7fb8d0', 0.012, 1)
    plate(q, wallOf(cx, cz, cw, cd, 1), 0, 0.36, cd - 0.06, 0.18, '#7fb8d0', 0.012, 1)
  })
  door(s, f, -0.26, a, {wide: 0.2, h: 0.3, step: false})
  sign(s, f, 'KOSMODROM', 0.12, 0.27, 0.06, a, '#ffffff', {neon: 0.9, deep: 0.02})
  panes(s, wallOf(cx, cz, cw, cd, 2), [-0.24, 0.24], [0.3], 0.2, 0.2, random, {frame: a})
  flatRoof(s, cx, ch, cz, cw, cd, a, {h: 0.06})
  s.box(cx - 0.2, ch, cz, 0.12, 0.2, 0.12, '#8f9aa5')
  dish(s, cx - 0.2, ch + 0.42, cz, 0.3, '#f4f2ec')
  ac(s, cx + 0.26, ch + 0.02, cz - 0.08, 0.2)
  // Zegar odliczania: stanął na dziesiątce
  s.box(-0.1, 0, 1.18, 0.98, 0.42, 0.08, '#23242b')
  neon(s, q => letters(q, wall(-0.1, 1.22, 0), 'T-00:10', 0, 0.25, 0.13, '#ff6a3a', {out: 0.005, bold: 1.5}))
  for (const [i, px] of [-0.68, -0.8, 0.48].entries())
    figure(s, px, 1.26 - i * 0.05, 0.33, nth(['#5f9ac0', '#f0bf2a', '#6fa53c'], i + v), {hair: nth(['#33343c', '#c98a3f'], i)})
  // Załoga idzie do windy z walizkami
  for (const [i, px] of [0.5, 0.68].entries()) {
    s.as({season: 'odsniezany'}, q => {
      figure(q, px, 0.64, 0.33, '#f4f2ec', {head: '#f4f2ec', hair: '#f4f2ec'})
      q.ico(px, 0.29, 0.645, 0.068, '#f4f2ec', {detail: 1})
        .box(px, 0.27, 0.7, 0.07, 0.045, 0.02, '#e8a83a', {bottom: true})
        .box(px, 0.12, 0.58, 0.1, 0.14, 0.05, '#d8d4ca', {bottom: true})
    })
    s.box(px + 0.1, 0.02, 0.66, 0.05, 0.09, 0.08, nth([a, '#2f6fa8'], i), {bottom: true})
  }
  const bus = new Shape()
  for (const m of [-0.2, 0.2])
    for (const k of [-0.12, 0.12]) bus.barrel(m, 0.06, k, 0.06, 0.04, '#23242b', {along: 'z', sides: 8, cap: '#c3ccd8'})
  bus.bevel(0, 0.06, 0, 0.62, 0.3, 0.27, '#f4f2ec', {r: 0.04, bottom: true}).box(0, 0.12, 0, 0.625, 0.05, 0.275, a, {bottom: true})
  glass(bus, q => q.box(0, 0.21, 0, 0.6, 0.09, 0.274, '#6f9fb8', {bottom: true}))
  s.add(bus, 1.0, 0.01, 0.98, 0.25)
  for (const [px, pz] of [
    [-1.36, 0.1],
    [1.38, 0.5],
    [1.36, -1.36],
    [-0.3, 0.3]
  ] as const) {
    s.box(px, 0, pz, 0.045, 1.0, 0.045, T.stal).box(px, 1.0, pz, 0.2, 0.12, 0.05, '#5a626f', {bottom: true})
    neon(s, q =>
      q
        .box(px - 0.05, 1.03, pz + 0.03, 0.07, 0.06, 0.01, '#fff6d8', {bottom: true})
        .box(px + 0.05, 1.03, pz + 0.03, 0.07, 0.06, 0.01, '#fff6d8', {bottom: true})
    )
  }
  shine(s, x, z + 0.3, 2, '#fff0d0', 1)
  shine(s, -0.6, 1.1, 1.3, '#ffb08a', 0.8)
})

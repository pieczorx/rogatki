import {Shape, shade, type Vec} from '../../../kit.ts'
import {
  bench,
  bin,
  bush,
  door,
  figure,
  flatRoof,
  flowers,
  gableRoof,
  glass,
  hedge,
  lawn,
  letters,
  neon,
  nth,
  on,
  pane,
  panes,
  patch,
  paving,
  plate,
  shell,
  shine,
  sign,
  slab,
  spin,
  T,
  table,
  thuja,
  tree,
  wall,
  wallOf
} from '../../miasto/klocki.ts'
import {beam, stick, turned} from '../../tools.ts'
import {attyka, krag, odmiany, palma, placek, prostokat} from '../czesci.ts'
import {czesc, elipsy, gwiazda, kolejka, lokal, moneta, obwarzanek, pasiak, serce, wycinanka} from './klocki.ts'

// Punkty usługowe: na dachu stoi to, po co się przychodzi. Front na +Z.

const {PI, cos, sin} = Math
const TAU = PI * 2

/** Paczkomat: ściana skrytek, a na niej paczka, która do żadnej się nie zmieściła */
export const paczkomat = odmiany(3, (s, v) => {
  const a = nth(['#2f8f8a', '#d9743a', '#5a63b0'], v)
  lawn(s, 0, 0, 0.99, 0.99, nth(['#8fb04c', '#98b355', '#86a848'], v))
  paving(s, 0, 0.12, 0.96, 0.7, 0.24, '#c6c0b3', 1)
  const z = -0.16
  s.box(0, 0, z, 0.86, 0.5, 0.17, '#3f434d')
  const f = wallOf(0, z, 0.86, 0.17, 0)
  for (let i = 0; i < 7; i++) {
    if (i === 3) continue
    const x = -0.363 + i * 0.121
    const rows = i % 2 ? [0.03, 0.11, 0.19, 0.27, 0.35, 0.43] : [0.03, 0.17, 0.25, 0.39, 0.45]
    for (const [k, y] of rows.entries()) {
      const h = (rows[k + 1] ?? 0.5) - y - 0.01
      slab(s, f, x, y, 0.11, h, 0.012, (i + k) % 3 ? a : shade(a, 1.12), {bottom: false})
      plate(s, f, x + 0.036, y + h * 0.4, 0.016, 0.02, '#2a2b33', 0.0135)
    }
  }
  slab(s, f, 0, 0, 0.12, 0.48, 0.02, '#e9e6dc', {bottom: false})
  s.as({season: 'czysty'}, q => plate(q, f, 0, 0.26, 0.09, 0.09, '#9fe0ff', 0.024, 1))
  plate(s, f, 0, 0.17, 0.07, 0.05, '#2a2b33', 0.024)
  // Otwarta skrytka na samej górze i ktoś, komu brakuje dwudziestu centymetrów
  const drzwiczki = new Shape().box(0.05, 0, 0, 0.1, 0.06, 0.01, shade(a, 1.1), {bottom: true})
  s.add(drzwiczki, 0.187, 0.43, z + 0.1, -1.9)
  plate(s, f, 0.242, 0.43, 0.105, 0.06, '#1f2026', 0.014)
  s.box(0.26, 0, 0.07, 0.17, 0.1, 0.13, '#b98a50', {top: '#a87b48'})
  figure(s, 0.26, 0.07, 0.27, '#c9574b', {y: 0.1, hair: '#c98a3f'})
  beam(s, [0.3, 0.27, 0.06], [0.27, 0.4, 0.0], 0.026, 0.026, '#c9574b', {caps: true})
  slab(s, f, 0, 0.5, 0.98, 0.03, 0.34, shade(a, 0.85), {from: -0.2, top: a})
  sign(s, wall(0, z + 0.225, 0), 'INKĄT', 0, 0.57, 0.085, shade(a, 0.7), '#fff6da', {neon: 1, wide: 0.56, deep: 0.03, pad: 0.02})
  // Paczka gigant z taśmą i kokardą
  const box = czesc()
  box.box(0, 0, 0, 0.42, 0.34, 0.34, '#c9985c', {top: '#d5a76b'})
  box.box(0, -0.001, 0, 0.055, 0.345, 0.345, '#efe2c0').box(0, -0.001, 0, 0.425, 0.343, 0.05, '#efe2c0')
  plate(box, wall(0.13, 0.171, 0), 0, 0.05, 0.11, 0.09, '#fbf8f0', 0.004)
  for (const y of [0.07, 0.09, 0.11]) plate(box, wall(0.13, 0.171, 0), 0, y, 0.08, 0.008, '#3a3b42', 0.007)
  for (const m of [-1, 1]) box.ico(m * 0.075, 0.375, 0, 0.065, a, {squash: 0.6, seed: 3})
  box.ico(0, 0.37, 0, 0.035, shade(a, 0.8))
  s.add(turned(box, 0, 0, 0.05), -0.1, 0.53, z - 0.06, 0.35)
  s.box(-0.34, 0, 0.3, 0.13, 0.1, 0.11, '#c9985c').box(-0.34, 0.1, 0.3, 0.02, 0.003, 0.112, '#efe2c0')
  figure(s, -0.18, 0.28, 0.33, '#5f9ac0', {hair: '#33343c'})
  s.box(-0.18, 0.17, 0.37, 0.12, 0.08, 0.08, '#c9985c', {bottom: true})
  s.box(0.44, 0, 0.34, 0.016, 0.62, 0.016, T.stal)
  neon(s, q => q.box(0.44, 0.6, 0.32, 0.05, 0.03, 0.07, '#fff3c8', {bottom: true}))
  bush(s, -0.44, -0.36, 0.07, v)
  bush(s, 0.42, -0.38, 0.08, v + 3)
  return void shine(s, 0, 0.16, 0.9, '#cfeaff', 0.7)
})

/** Kwiaciarnia: bukiet na dachu dla kogoś, kto naprawdę zawinił */
export const kwiaciarnia = odmiany(3, (s, v, random) => {
  const a = nth(['#3f7a4f', '#b8527a', '#5a6fa8'], v)
  const y = lokal(s, random, {
    napis: 'KWIATY',
    mur: nth(['#f0e6d2', '#f6e6ea', '#eceade'], v),
    rama: a,
    litery: '#fff6da',
    litera: 0.085,
    towar: ['#e0453a', '#f0bf2a', '#ef8fa6', '#8c6bb8', '#f7f3ea'],
    markiza: [a, '#f7f3ea'],
    bruk: '#c9c0ae'
  })
  const z = -0.15
  const b = czesc()
  // Papier, wstążka i trzy kwiaty na grubych łodygach
  b.lathe(
    0,
    0,
    0,
    [
      [0.07, 0],
      [0.1, 0.12],
      [0.24, 0.36],
      [0.2, 0.34],
      [0, 0.3]
    ],
    ['#f4e6c4', '#f9efd4', '#e4d3a8', '#5f9636'],
    9
  )
  b.lathe(
    0,
    0.09,
    0,
    [
      [0.103, 0],
      [0.12, 0.05],
      [0, 0.05]
    ],
    [a, a],
    9
  )
  const kwiat = (x: number, h: number, pz: number, rx: number, rz: number, platek: string, oko: string, n: number, k: number): void => {
    const c = czesc()
    for (let i = 0; i < n; i++) {
      const t = (i / n) * TAU
      c.add(
        turned(
          new Shape().look({season: 'odsniezany'}).ico(0, 0, 0, k * 0.62, nth([platek, shade(platek, 1.08)], i), {squash: 0.34}),
          0.12
        ),
        cos(t) * k * 0.8,
        0,
        -sin(t) * k * 0.8,
        t + PI / 2
      )
    }
    c.ico(0, k * 0.12, 0, k * 0.5, oko, {squash: 0.6, detail: 1})
    b.tube(
      [
        [x * 0.3, 0.2, pz * 0.3],
        [x, h, pz]
      ],
      0.018,
      '#5f9636',
      {sides: 4}
    )
    b.add(turned(c, rx, 0, rz), x, h, pz)
  }
  kwiat(-0.17, 0.5, 0.06, 0.55, 0.3, '#fffaf0', '#f0bf2a', 9, 0.15)
  kwiat(0.17, 0.54, 0.04, 0.5, -0.32, nth(['#f2c21a', '#f7a03a', '#f2c21a'], v), '#6b3f2a', 10, 0.15)
  // Tulipan pośrodku
  b.tube(
    [
      [0, 0.2, -0.02],
      [0, 0.6, -0.04]
    ],
    0.02,
    '#5f9636',
    {sides: 4}
  )
  b.lathe(
    0,
    0.58,
    -0.04,
    [
      [0, 0],
      [0.1, 0.03],
      [0.125, 0.12],
      [0.09, 0.2],
      [0.07, 0.17],
      [0, 0.12]
    ],
    ['#d8342f', '#e8483f', '#f05a4a', '#c92c2a', '#a82422'],
    6
  )
  for (let i = 0; i < 3; i++) {
    const t = (i / 3) * TAU
    b.tri(
      [cos(t) * 0.1, 0.75, sin(t) * 0.1 - 0.04],
      [cos(t + 1) * 0.1, 0.75, sin(t + 1) * 0.1 - 0.04],
      [cos(t + 0.5) * 0.1, 0.85, sin(t + 0.5) * 0.1 - 0.04],
      '#f05a4a'
    )
    b.tri(
      [cos(t + 1) * 0.1, 0.75, sin(t + 1) * 0.1 - 0.04],
      [cos(t) * 0.1, 0.75, sin(t) * 0.1 - 0.04],
      [cos(t + 0.5) * 0.1, 0.85, sin(t + 0.5) * 0.1 - 0.04],
      '#c92c2a'
    )
  }
  for (const [x, pz, t] of [
    [-0.2, -0.1, 2.4],
    [0.2, -0.12, 0.7],
    [0, 0.2, -PI / 2]
  ] as const)
    b.add(turned(new Shape().look({season: 'odsniezany'}).ico(0, 0, 0, 0.12, '#6fa53c', {squash: 0.25}), 0, 0, 0.5), x, 0.4, pz, t)
  s.add(turned(b, 0.12, 0, 0.06), 0, y, z)
  // Wiadra z towarem na chodniku
  for (const [i, x] of [-0.4, -0.27, 0.36].entries())
    for (const k of [0.27, 0.41]) {
      s.cylinder(x, 0, k, 0.045, 0.08, '#8f9aa5', {sides: 7, r2: 0.055, top: '#4f7a34'})
      s.as({season: 'kwiat'}, q => {
        for (let m = 0; m < 4; m++)
          q.ico(
            x + cos(m * 1.6) * 0.03,
            0.12 + (m % 2) * 0.03,
            k + sin(m * 1.6) * 0.03,
            0.026,
            nth(['#e0453a', '#f0bf2a', '#ef8fa6', '#8c6bb8', '#f7f3ea'], i * 2 + m + (k > 0.3 ? 2 : 0))
          )
      })
    }
  figure(s, -0.06, 0.34, 0.33, '#5a6070', {hair: '#33343c'})
  s.as({season: 'kwiat'}, q => q.ico(-0.02, 0.24, 0.41, 0.045, '#e0453a').ico(0.02, 0.26, 0.4, 0.03, '#f7f3ea'))
  return void s.box(-0.02, 0.14, 0.41, 0.03, 0.08, 0.03, '#f4e6c4', {taper: 1.6})
})

/** Pasieka: ul ze słomy, a dookoła pracownica miesiąca. Każdego. */
export const pasieka = odmiany(2, (s, v) => {
  lawn(s, 0, 0, 0.99, 0.99, '#93b04e')
  for (const [x, z, w, d] of [
    [0.02, 0.4, 0.5, 0.14],
    [-0.4, 0.12, 0.14, 0.5]
  ] as const)
    flowers(s, x, z, w, d, v + 4, ['#a77fd0', '#f0bf2a', '#f2eee4', '#c9629c'])
  // Ul olbrzym
  const [x, z] = [0.1, -0.14]
  s.cylinder(x, 0, z, 0.34, 0.05, T.drewno, {sides: 10, top: T.drewnoJ})
  const boki: [number, number][] = [
    [0.29, 0.05],
    [0.325, 0.12],
    [0.29, 0.16],
    [0.33, 0.22],
    [0.295, 0.27],
    [0.31, 0.33],
    [0.265, 0.38],
    [0.27, 0.44],
    [0.21, 0.49],
    [0.2, 0.55],
    [0.12, 0.6],
    [0.09, 0.66],
    [0, 0.69]
  ]
  s.lathe(
    x,
    0,
    z,
    boki,
    boki.map((_, i) => (i % 2 ? '#c99332' : '#e8b84a')),
    12
  )
  const f = wall(x, z + 0.3, 0)
  krag(s, f, 0, 0.17, 0.075, '#4a2f1a', 0.035)
  slab(s, f, 0, 0.055, 0.2, 0.02, 0.13, T.drewno)
  // Miód leje się po ulu
  s.as({gloss: 0.9, season: 'odsniezany'}, q => {
    q.lathe(
      x,
      0.6,
      z,
      [
        [0.15, -0.03],
        [0.14, 0.03],
        [0.09, 0.09],
        [0, 0.11]
      ],
      ['#f0a010', '#f7b52a', '#ffc848'],
      10
    )
    for (const [t, h] of [
      [0.3, 0.2],
      [1.1, 0.12],
      [2, 0.24],
      [3.6, 0.16],
      [5, 0.22]
    ] as const) {
      const p: Vec = [x + sin(t) * 0.15, 0.6, z + cos(t) * 0.15]
      q.tube([p, [x + sin(t) * 0.23, 0.6 - h * 0.45, z + cos(t) * 0.23], [x + sin(t) * 0.3, 0.6 - h, z + cos(t) * 0.3]], 0.024, '#f7b52a', {
        sides: 5,
        r2: 0.034
      })
    }
  })
  sign(s, wall(-0.29, 0.29, 0.2), 'MIÓD', 0, 0.2, 0.06, T.drewno, '#fff1c9', {deep: 0.02})
  for (const m of [-0.1, 0.1]) s.box(-0.29 + m, 0, 0.28, 0.02, 0.17, 0.02, T.drewnoC)
  // Małe ule w kolorach, żeby pszczoły trafiały do siebie
  for (const [i, [px, pz]] of (
    [
      [-0.36, -0.36],
      [-0.17, -0.4],
      [-0.36, -0.15]
    ] as const
  ).entries()) {
    const c = nth(['#5f9ac0', '#e8875a', '#f0d24a', '#8cba5a'], i + v)
    for (const m of [-0.045, 0.045]) s.box(px + m, 0, pz, 0.016, 0.05, 0.1, T.drewnoC)
    s.box(px, 0.05, pz, 0.13, 0.1, 0.12, c, {bottom: true})
      .box(px, 0.155, pz, 0.12, 0.05, 0.11, shade(c, 1.12))
      .box(px, 0.205, pz, 0.15, 0.018, 0.14, '#8f9aa5')
    plate(s, wall(px, pz + 0.06, 0), 0, 0.065, 0.07, 0.014, '#33262a', 0.004)
  }
  // Pszczoła krąży wokół ula
  const b = czesc()
  const q = new Shape().look({season: 'odsniezany'})
  for (const [i, r] of [0.05, 0.085, 0.1, 0.085, 0.045].entries())
    q.barrel(-0.1 + i * 0.05, 0, 0, r, 0.052, i % 2 ? '#2f2822' : '#f7bf2a', {sides: 8})
  q.ico(0.16, 0.01, 0, 0.062, '#2f2822', {detail: 1})
  for (const m of [-1, 1]) {
    q.ico(0.2, 0.03, m * 0.035, 0.022, '#ffffff')
    q.tube(
      [
        [0.18, 0.06, m * 0.02],
        [0.23, 0.12, m * 0.05]
      ],
      0.006,
      '#2f2822',
      {sides: 3}
    )
    q.look({season: 'odsniezany', gloss: 0.8})
    q.add(
      turned(new Shape().look({season: 'odsniezany', gloss: 0.8}).ico(0, 0, 0, 0.11, '#e4f2f6', {squash: 0.14}), m * 0.5),
      0,
      0.11,
      m * 0.09,
      m * 0.5,
      1
    )
    q.look({season: 'odsniezany'})
  }
  q.add(turned(new Shape().cylinder(0, 0, 0, 0.018, 0.06, '#2f2822', {sides: 4, r2: 0}), 0, 0, PI / 2), -0.12, 0, 0)
  b.add(q, 0, 0, 0.33, 0)
  spin(s, {shape: b, x, y: 0.72, z, axis: 'y', spins: 60})
  figure(s, -0.13, 0.12, 0.33, '#f4f1e6', {hair: '#f4f1e6'})
  s.cylinder(-0.13, 0.36, 0.12, 0.085, 0.014, '#e8dcb4', {sides: 9})
  for (const [px, pz] of [
    [0.36, 0.3],
    [0.43, 0.24],
    [0.4, 0.36]
  ] as const)
    s.as({gloss: 0.8, season: 'czysty'}, g => g.cylinder(px, 0, pz, 0.034, 0.07, '#f0a010', {sides: 7})).cylinder(
      px,
      0.07,
      pz,
      0.036,
      0.016,
      '#c9574b',
      {sides: 7}
    )
  tree(s, 0.42, -0.4, 0.55, v + 5, 'owoc')
  return void shine(s, 0, 0.2, 0.7, '#ffcf7a', 0.4)
})

/** Wróżka: namiot w gwiazdy i kula, w której widać rachunek */
export const wrozka = odmiany(3, (s, v) => {
  const [a, b] = nth(
    [
      ['#5b3a86', '#d9a93c'],
      ['#2f3f86', '#c9b8e8'],
      ['#86305a', '#f0c86a']
    ] as const,
    v
  )
  lawn(s, 0, 0, 0.99, 0.99, '#7f9f4c')
  placek(s, 0, 0.3, 0.3, '#b9a27a', v + 2)
  const z = -0.1
  const y = pasiak(s, 0, z, 0.35, 0.36, 0.26, a, shade(a, 1.25), 12)
  const f = wall(0, z + 0.35, 0)
  // Wejście z odsuniętą zasłoną
  s.as({season: 'czysty'}, q =>
    q.quad(on(f, -0.1, 0, 0.012), on(f, 0.1, 0, 0.012), on(f, 0.02, 0.32, 0), on(f, -0.02, 0.32, 0), '#ffb06a', 0.9)
  )
  for (const m of [-1, 1]) {
    s.quad(on(f, m * 0.13, 0, 0.02), on(f, m * 0.02, 0.33, 0.006), on(f, m * 0.025, 0.33, 0.04), on(f, m * 0.17, 0, 0.06), b)
    s.quad(on(f, m * 0.17, 0, 0.06), on(f, m * 0.025, 0.33, 0.04), on(f, m * 0.02, 0.33, 0.006), on(f, m * 0.13, 0, 0.02), b)
  }
  // Złote gwiazdy na dachu
  for (let i = 0; i < 8; i++) {
    const t = (i / 8) * TAU + 0.2
    const st = turned(wycinanka(gwiazda(0.05), 0.012, b, shade(b, 0.8)), -0.95)
    s.add(st, sin(t) * 0.265, 0.45, z + cos(t) * 0.265, t)
  }
  // Kula w złotych szponach
  s.lathe(
    0,
    y - 0.09,
    z,
    [
      [0.08, 0],
      [0.13, 0.05],
      [0.09, 0.09],
      [0.15, 0.14]
    ],
    [b, shade(b, 1.1), b],
    8
  )
  for (let i = 0; i < 4; i++) {
    const t = (i / 4) * TAU + PI / 4
    s.tube(
      [
        [sin(t) * 0.12, y + 0.03, z + cos(t) * 0.12],
        [sin(t) * 0.215, y + 0.14, z + cos(t) * 0.215],
        [sin(t) * 0.17, y + 0.26, z + cos(t) * 0.17]
      ],
      0.02,
      b,
      {sides: 4, r2: 0.008}
    )
  }
  s.as({neon: 0.75, gloss: 0.9, season: 'czysty'}, q => {
    q.ico(0, y + 0.21, z, 0.19, nth(['#c9a8ff', '#9fd0ff', '#ffb0dc'], v), {detail: 1})
  })
  sign(s, wall(-0.31, 0.32, 0.25), 'WRÓŻKA', 0, 0.24, 0.05, a, '#ffe9a8', {neon: 0.9, deep: 0.02})
  for (const m of [-0.11, 0.11]) s.box(-0.31 + m, 0, 0.31, 0.016, 0.21, 0.016, T.drewnoC)
  // Karty na stoliku i czarny kot, który wiedział wcześniej
  table(s, 0.27, 0.33, a)
  for (const [i, m] of [-0.04, 0, 0.04].entries())
    s.as({season: 'czysty'}, q => q.box(0.27 + m, 0.115 + i * 0.002, 0.33, 0.032, 0.004, 0.05, nth(['#f7f3ea', b, '#f7f3ea'], i)))
  figure(s, 0.3, 0.2, 0.3, '#86305a', {hair: '#d9a93c'})
  figure(s, 0.1, 0.4, 0.33, '#6f93b8')
  s.box(-0.12, 0, 0.36, 0.05, 0.06, 0.09, '#23222a')
    .ico(-0.12, 0.09, 0.4, 0.032, '#23222a')
    .tube(
      [
        [-0.12, 0.05, 0.32],
        [-0.12, 0.13, 0.28],
        [-0.1, 0.15, 0.27]
      ],
      0.008,
      '#23222a',
      {sides: 3}
    )
  neon(s, q => {
    for (const m of [-1, 1]) q.box(-0.12 + m * 0.012, 0.095, 0.429, 0.009, 0.009, 0.006, '#e8ff6a')
    q.box(-0.42, 0.2, 0.05, 0.03, 0.05, 0.03, '#ffb04a').box(0.42, 0.2, 0.05, 0.03, 0.05, 0.03, '#ffb04a')
  })
  for (const m of [-0.42, 0.42]) s.box(m, 0, 0.05, 0.02, 0.2, 0.02, T.drewnoC).box(m, 0.25, 0.05, 0.05, 0.02, 0.05, T.czern)
  bush(s, -0.4, -0.38, 0.09, v)
  bush(s, 0.4, -0.38, 0.07, v + 2)
  return void shine(s, 0, 0.1, 1.2, nth(['#c9a8ff', '#9fd0ff', '#ffb0dc'], v), 1)
})

/** Kantor: moneta kręci się nad dachem, kurs razem z nią */
export const kantor = odmiany(3, (s, v, random) => {
  const a = nth(['#1f6a4a', '#23406e', '#7a2f36'], v)
  paving(s, 0, 0, 0.99, 0.99, 0.25, '#c2bcae')
  const [w, d, h, z] = [0.7, 0.54, 0.6, -0.12]
  shell(s, 0, 0, z, w, h, d, '#ece4d0')
  const f = wallOf(0, z, w, d, 0)
  slab(s, f, 0, 0, w, 0.09, 0.02, shade(a, 0.8), {bottom: false})
  door(s, f, 0.2, a, {wide: 0.18, h: 0.4, frame: '#d9a93c', step: false})
  // Tablica z kursami, które zmieniają się w drodze do kasy
  slab(s, f, -0.13, 0.11, 0.36, 0.33, 0.03, '#1b1d24')
  const g = wall(-0.13, z + d / 2 + 0.03, 0)
  for (const [i, [flaga, kurs]] of (
    [
      ['#2f5fb0', '4.31'],
      ['#c9343a', '3.97'],
      ['#f0bf2a', '0.17']
    ] as const
  ).entries()) {
    const y = 0.35 - i * 0.095
    s.as({season: 'czysty'}, q => plate(q, g, -0.115, y - 0.022, 0.07, 0.045, flaga, 0.004))
    neon(s, q => letters(q, g, kurs, 0.055, y, 0.05, nth(['#7dff8a', '#ff7a5a', '#ffd24a'], i), {out: 0.004}))
  }
  sign(s, f, 'KANTOR', 0, 0.52, 0.085, a, '#ffe6a0', {neon: 1, wide: w + 0.02, deep: 0.04, pad: 0.02})
  flatRoof(s, 0, h, z, w, d, a, {h: 0.06})
  for (const k of [1, 3] as const) {
    const q = wallOf(0, z, w, d, k)
    pane(s, q, 0, 0.17, 0.2, 0.2, random, {frame: a, bars: [3, 1]})
  }
  door(s, wallOf(0, z, w, d, 2), 0, a, {pane: false})
  // Dwa stosy bilonu i wielka moneta na osi
  s.as({gloss: 0.7, season: 'odsniezany'}, q => {
    for (const [x, n] of [
      [-0.24, 4],
      [0.24, 6]
    ] as const)
      for (let i = 0; i < n; i++)
        q.cylinder(x + ((i * 7) % 3) * 0.008, h + 0.012 + i * 0.035, z - 0.08, 0.085, 0.032, i % 2 ? '#e0a22c' : '#f3bb34', {sides: 10})
    q.cylinder(0, h + 0.012, z, 0.1, 0.07, '#c98a1a', {sides: 8, r2: 0.05})
  })
  spin(s, {shape: moneta(0.26, 'ZŁ'), x: 0, y: h + 0.34, z, axis: 'y', spins: 40})
  kolejka(s, -0.28, 0.33, 3, v + 1)
  bin(s, 0.42, 0.24, a)
  for (const x of [-0.42, 0.42]) thuja(s, x, -0.05, 0.3, v)
  return void shine(s, 0, 0.24, 1.1, '#ffe0a0', 0.9)
})

/** Lombard: trzy złote kule i wszystko, co przestało być potrzebne przed pierwszym */
export const lombard = odmiany(3, (s, v, random) => {
  const a = nth(['#5a2430', '#2f4a3a', '#3a3550'], v)
  const y = lokal(s, random, {
    napis: 'LOMBARD',
    mur: '#c9b48c',
    rama: a,
    litery: '#ffd27a',
    litera: 0.08,
    h: 0.6,
    towar: ['#d9a93c', '#3f434d', '#c9574b', '#e9e4d6', '#d9a93c'],
    bruk: '#b0a898'
  })
  const z = -0.12
  // Krata w witrynie
  const f = wall(0, 0.17, 0)
  for (let i = 0; i < 9; i++) if (i !== 6) plate(s, f, -0.36 + i * 0.075, 0.07, 0.01, 0.32, '#2a2b33', 0.022)
  // Klasyczne trzy kule na wsporniku
  s.box(0, y, z, 0.07, 0.62, 0.07, '#33343c').box(0, y, z, 0.2, 0.04, 0.2, '#33343c')
  s.tube(
    [
      [-0.24, y + 0.42, z],
      [-0.22, y + 0.55, z],
      [0, y + 0.6, z],
      [0.22, y + 0.55, z],
      [0.24, y + 0.42, z]
    ],
    0.022,
    '#33343c',
    {sides: 5}
  )
  s.as({gloss: 0.95, season: 'odsniezany'}, q => {
    for (const [x, h] of [
      [-0.24, 0.3],
      [0.24, 0.3],
      [0, 0.2]
    ] as const)
      q.ico(x, y + h, z + (x ? 0 : 0.14), 0.145, '#f3bb34', {detail: 1})
  })
  beam(s, [0, y + 0.42, z], [0, y + 0.33, z + 0.14], 0.03, 0.03, '#33343c')
  // Zastawy pod ścianą: gitara, telewizor, rower i kask rycerza
  const git = czesc({gloss: 0.4})
  git.add(
    turned(
      new Shape()
        .look({gloss: 0.4, season: 'odsniezany'})
        .cylinder(0, 0, 0, 0.065, 0.035, '#b5652f', {sides: 9, top: '#d08040'})
        .cylinder(0, 0, -0.085, 0.05, 0.035, '#b5652f', {sides: 9, top: '#d08040'})
        .cylinder(0, 0.035, -0.03, 0.02, 0.004, '#2a2320', {sides: 7})
        .box(0, 0.02, -0.21, 0.022, 0.022, 0.22, '#5a3a26')
        .box(0, 0.018, -0.33, 0.04, 0.02, 0.05, '#33262a'),
      PI / 2 - 0.25
    ),
    0,
    0,
    0
  )
  s.add(git, -0.42, 0.065, 0.24, 0.35)
  s.box(-0.27, 0, 0.27, 0.17, 0.13, 0.1, '#6b5a48').box(-0.29, 0.13, 0.27, 0.13, 0.12, 0.09, '#4a4038')
  s.as({season: 'czysty', gloss: 0.7}, q => plate(q, wall(-0.29, 0.315, 0), 0, 0.145, 0.09, 0.08, '#7fa8b8', 0.004, 0.4))
  s.tube(
    [
      [-0.31, 0.25, 0.27],
      [-0.35, 0.34, 0.27]
    ],
    0.005,
    T.stal,
    {sides: 3}
  ).tube(
    [
      [-0.27, 0.25, 0.27],
      [-0.23, 0.34, 0.27]
    ],
    0.005,
    T.stal,
    {sides: 3}
  )
  for (const x of [0.1, 0.32]) {
    obwarzanek(s, x, 0.085, 0.39, 0.075, 0.009, () => '#2a2b33', 11, 4)
    for (let i = 0; i < 3; i++)
      stick(s, [x + cos(i) * 0.075, 0.085 + sin(i) * 0.075, 0.39], [x - cos(i) * 0.075, 0.085 - sin(i) * 0.075, 0.39], 0.003, '#b9c0c8')
  }
  for (const [p, q] of [
    [
      [0.1, 0.085],
      [0.17, 0.19]
    ],
    [
      [0.17, 0.19],
      [0.28, 0.2]
    ],
    [
      [0.17, 0.09],
      [0.28, 0.2]
    ],
    [
      [0.32, 0.085],
      [0.28, 0.24]
    ],
    [
      [0.17, 0.09],
      [0.16, 0.21]
    ]
  ] as const)
    stick(s, [p[0], p[1], 0.39], [q[0], q[1], 0.39], 0.009, nth(['#d8453a', '#3f9fc7', '#6fa53c'], v))
  s.box(0.16, 0.2, 0.39, 0.06, 0.016, 0.03, '#2a2b33').box(0.28, 0.23, 0.39, 0.014, 0.014, 0.1, '#2a2b33')
  figure(s, 0.02, 0.28, 0.33, '#6f7f5a', {hair: '#cfd0cc'})
  return void bin(s, 0.45, 0.22, a)
})

/** Pralnia: cały budynek jest pralką, a bęben kręci się bez przerwy */
export const pralnia = odmiany(3, (s, v) => {
  const a = nth(['#3f8fc7', '#e0708a', '#4fa88a'], v)
  paving(s, 0, 0, 0.99, 0.99, 0.2, '#c9d0d2')
  const [w, d, h, z] = [0.78, 0.6, 0.92, -0.14]
  s.as({gloss: 0.35}, q => q.bevel(0, 0, z, w, h, d, '#f4f5f2', {r: 0.05, top: '#ffffff', edge: '#e2e6e6'}))
  const f = wallOf(0, z, w, d, 0)
  // Panel: szuflada na proszek, pokrętło i lampki
  slab(s, f, 0, 0.76, w - 0.1, 0.11, 0.018, '#dfe4e6')
  slab(s, f, -0.22, 0.775, 0.18, 0.08, 0.03, '#ffffff')
  krag(s, f, 0.02, 0.815, 0.042, a, 0.03, 0, 10)
  plate(s, f, 0.02, 0.815, 0.01, 0.04, '#ffffff', 0.034)
  neon(s, q => {
    for (const [i, x] of [0.12, 0.16, 0.2].entries()) plate(q, f, x, 0.8, 0.024, 0.024, nth(['#6dff8a', '#ffd24a', '#ff6a5a'], i), 0.022)
    letters(q, f, '0:59', 0.29, 0.815, 0.045, a, {out: 0.022})
  })
  // Drzwi do bębna i pranie w środku
  const y = 0.47
  s.as({season: 'czysty', gloss: 0.8}, q => {
    obwarzanek(q, 0, y, z + d / 2 + 0.02, 0.235, 0.036, i => (i % 2 ? '#c3ccd2' : '#d3dade'), 18, 6)
    krag(q, f, 0, y, 0.215, '#4f93b8', 0.006, 0.7, 16)
  })
  const pranie = czesc()
  for (const [i, [r, t]] of (
    [
      [0.12, 0],
      [0.13, 1.3],
      [0.11, 2.5],
      [0.13, 3.7],
      [0.12, 4.9],
      [0.03, 1]
    ] as const
  ).entries())
    pranie.ico(cos(t) * r, sin(t) * r, 0, 0.066, nth(['#d8453a', '#f0bf2a', '#ffffff', '#8c6bb8', '#6fa53c', '#e8875a'], i + v), {
      squash: 0.8,
      jag: 0.2,
      seed: i
    })
  spin(s, {shape: pranie, x: 0, y, z: z + d / 2 + 0.004, axis: 'z', spins: 160})
  door(s, wallOf(0, z, w, d, 1), 0.06, a, {frame: '#dfe4e6'})
  sign(s, wallOf(0, z, w, d, 1), 'PRALNIA', 0, 0.62, 0.075, a, '#ffffff', {neon: 0.9})
  sign(s, wallOf(0, z, w, d, 3), 'PRALNIA', 0, 0.62, 0.075, a, '#ffffff', {neon: 0.9})
  sign(s, f, 'PRALNIA', 0, 0.105, 0.075, a, '#ffffff', {neon: 0.9, wide: 0.6, deep: 0.02})
  // Proszek większy od rachunku i bańki, które uciekły
  const proszek = czesc()
  proszek.box(0, 0, 0, 0.24, 0.32, 0.15, '#f0a02a', {top: '#f7f3ea'}).box(0, 0.11, 0, 0.245, 0.12, 0.155, '#f7f3ea')
  letters(proszek, wall(0, 0.078, 0), 'BIEL', 0, 0.17, 0.07, a, {out: 0.004})
  s.add(turned(proszek, 0, 0, -0.08), 0.19, h + 0.01, z - 0.08, -0.25)
  s.as({gloss: 1, season: 'czysty'}, q => {
    for (const [x, py, pz, r] of [
      [-0.2, 0.06, 0.02, 0.1],
      [-0.06, 0.05, 0.1, 0.075],
      [-0.27, 0.05, 0.14, 0.065],
      [-0.13, 0.17, 0.06, 0.055],
      [-0.31, 0.03, -0.08, 0.07],
      [0.02, 0.04, 0.17, 0.045],
      [-0.12, 0.04, -0.08, 0.07]
    ] as const)
      q.ico(x, h + py, z + pz, r, nth(['#e4f4fa', '#ffffff', '#d3ecf6'], Math.round(r * 200)), {detail: 1})
  })
  bench(s, -0.3, 0.33, 0, '#8f9aa5')
  figure(s, -0.33, 0.33, 0.26, '#8c6bb8', {y: 0.05})
  figure(s, 0.24, 0.32, 0.33, '#f0bf2a', {hair: '#5a3f2c'})
  s.box(0.38, 0, 0.36, 0.13, 0.08, 0.1, a, {taper: 1.15, top: '#3a5a6a'})
    .ico(0.38, 0.09, 0.36, 0.05, '#f7f3ea', {squash: 0.6, jag: 0.2})
    .ico(0.41, 0.1, 0.34, 0.035, '#d8453a', {jag: 0.2})
  return void shine(s, 0, 0.26, 1, '#bfe6ff', 0.9)
})

/** Barber: słup kręci się na dachu, wąsy wiszą nad drzwiami */
export const barber = odmiany(3, (s, v, random) => {
  const a = nth(['#26272e', '#3a2a22', '#22343a'], v)
  const y = lokal(s, random, {
    napis: 'BARBER',
    mur: nth(['#8f4f3a', '#d8cdb8', '#a5563f'], v),
    rama: a,
    litery: '#ffd27a',
    litera: 0.09,
    h: 0.62,
    towar: ['#d9a93c', '#a5563f', '#d9a93c'],
    bruk: '#b5afa3'
  })
  const z = -0.14
  // Słup w skośne pasy
  s.cylinder(-0.2, y, z, 0.13, 0.05, '#c3ccd8', {sides: 12}).cylinder(-0.2, y + 0.05, z, 0.105, 0.03, '#d9a93c', {sides: 12})
  const slup = czesc({gloss: 0.6})
  const n = 12
  for (let i = 0; i < n; i++)
    for (let k = 0; k < 6; k++) {
      const p = (m: number, h: number): Vec => [cos((m / n) * TAU) * 0.092, h * 0.085, -sin((m / n) * TAU) * 0.092]
      slup.quad(
        p(i, k),
        p(i + 1, k),
        p(i + 1, k + 1),
        p(i, k + 1),
        nth(['#f7f5ee', '#f7f5ee', '#d8342f', '#f7f5ee', '#f7f5ee', '#2f5fa8'], i + k)
      )
    }
  spin(s, {shape: slup, x: -0.2, y: y + 0.08, z, axis: 'y', spins: 50})
  s.cylinder(-0.2, y + 0.59, z, 0.105, 0.03, '#d9a93c', {sides: 12}).ico(-0.2, y + 0.68, z, 0.085, '#c3ccd8', {detail: 1})
  // Brzytwa rozłożona obok
  const br = czesc({gloss: 0.8})
  br.add(
    wycinanka(
      [
        [0, 0],
        [0.36, 0],
        [0.4, 0.05],
        [0.36, 0.11],
        [0, 0.09]
      ],
      0.02,
      '#dfe5ea'
    ),
    0,
    0,
    0
  )
  br.add(
    turned(
      wycinanka(
        [
          [0, -0.01],
          [0.34, -0.03],
          [0.36, 0.03],
          [0, 0.05]
        ],
        0.045,
        '#8a2f2a'
      ),
      0,
      0,
      2.3
    ),
    0.02,
    0.02,
    0
  )
  s.add(turned(br, -0.35), 0.13, y + 0.03, z + 0.02, 0.15)
  // Wąsy
  const w = czesc()
  for (const m of [-1, 1])
    w.tube(
      [
        [0, 0, 0],
        [m * 0.07, -0.022, 0.01],
        [m * 0.14, -0.008, 0.005],
        [m * 0.19, 0.045, 0]
      ],
      0.036,
      '#2a1f1a',
      {sides: 6, r2: 0.008}
    )
  s.add(w, 0.0, 0.41, 0.225)
  // Fotel na chodniku i klient z gorącym ręcznikiem
  s.cylinder(-0.3, 0, 0.32, 0.055, 0.02, '#c3ccd8', {sides: 8})
    .box(-0.3, 0.02, 0.32, 0.03, 0.06, 0.03, '#c3ccd8')
    .box(-0.3, 0.08, 0.32, 0.12, 0.035, 0.12, '#8a2f2a')
    .box(-0.3, 0.11, 0.27, 0.12, 0.15, 0.03, '#8a2f2a')
  figure(s, -0.3, 0.33, 0.27, '#f7f3ea', {y: 0.08, hair: '#c98a3f'})
  figure(s, -0.15, 0.35, 0.33, a, {hair: '#33343c'})
  figure(s, 0.36, 0.34, 0.33, '#c9574b')
  return void shine(s, 0, 0.3, 1.1, '#ffcf8a', 0.9)
})

/** Studio tatuażu: serce ze strzałą i imieniem, którego nikt nie żałuje */
export const tatuaz = odmiany(3, (s, v, random) => {
  const c = nth(['#ff3f6a', '#ff8a2a', '#3fd8c8'], v)
  const y = lokal(s, random, {
    napis: 'TATUAŻ',
    mur: '#33343e',
    rama: '#1f2027',
    litery: c,
    litera: 0.085,
    h: 0.6,
    towar: [c, '#f7f3ea', '#5a63b0', c],
    bruk: '#8f8c94',
    dach: '#4a4a55'
  })
  const z = -0.14
  const h = y + 0.4
  s.box(-0.16, y, z - 0.05, 0.03, 0.3, 0.03, T.stal).box(0.16, y, z - 0.05, 0.03, 0.3, 0.03, T.stal)
  // Strzała z tyłu, serce z przodu, wstęga przez środek
  beam(s, [-0.42, h - 0.2, z - 0.02], [0.4, h + 0.2, z - 0.02], 0.03, 0.03, '#d9c38a', {caps: true})
  s.add(
    turned(
      wycinanka(
        [
          [0, -0.07],
          [0.13, 0],
          [0, 0.07],
          [0.03, 0]
        ],
        0.03,
        '#dfe5ea'
      ),
      0,
      0,
      0.455
    ),
    0.38,
    h + 0.19,
    z - 0.02
  )
  for (const k of [0, 0.05, 0.1])
    s.add(
      turned(
        wycinanka(
          [
            [-0.06, 0.06],
            [0, 0],
            [-0.06, -0.06],
            [-0.02, 0]
          ],
          0.02,
          '#f7f3ea'
        ),
        0,
        0,
        0.455
      ),
      -0.4 + k * 0.9,
      h - 0.19 + k * 0.44,
      z - 0.02
    )
  s.as({neon: 0.5, season: 'czysty'}, q => q.add(wycinanka(serce(0.31), 0.09, '#e0283f', '#a81c30', {neon: 0.45}), 0, h, z))
  const f = wall(0, z + 0.05, 0)
  slab(s, f, 0, h - 0.075, 0.62, 0.13, 0.03, '#f4e6c4')
  for (const m of [-1, 1])
    s.tri(on(f, m * 0.31, h - 0.075, 0.01), on(f, m * 0.39, h - 0.11, -0.01), on(f, m * 0.31, h + 0.02, 0.01), '#d8c498').tri(
      on(f, m * 0.31, h + 0.02, 0.01),
      on(f, m * 0.39, h - 0.11, -0.01),
      on(f, m * 0.31, h - 0.075, 0.01),
      '#d8c498'
    )
  letters(s, f, 'MAMA', 0, h - 0.01, 0.085, '#33262a', {out: 0.034, bold: 1.5})
  // Motocykl przed wejściem
  for (const x of [-0.38, -0.12]) s.barrel(x, 0.07, 0.36, 0.07, 0.04, '#23242b', {along: 'z', sides: 9, cap: '#b9c0c8'})
  beam(s, [-0.36, 0.1, 0.36], [-0.16, 0.12, 0.36], 0.05, 0.06, c, {caps: true})
  s.box(-0.21, 0.13, 0.36, 0.13, 0.03, 0.055, '#23242b', {bottom: true}).ico(-0.29, 0.155, 0.36, 0.045, c, {squash: 0.8})
  s.tube(
    [
      [-0.38, 0.07, 0.36],
      [-0.33, 0.2, 0.36],
      [-0.3, 0.22, 0.32]
    ],
    0.009,
    '#c3ccd8',
    {sides: 4}
  ).tube(
    [
      [-0.33, 0.2, 0.36],
      [-0.3, 0.22, 0.4]
    ],
    0.009,
    '#c3ccd8',
    {sides: 4}
  )
  s.barrel(-0.13, 0.06, 0.4, 0.014, 0.16, '#c3ccd8', {sides: 5})
  figure(s, 0.1, 0.33, 0.35, '#26272e', {hair: c})
  figure(s, 0.34, 0.36, 0.33, '#8fb6c4', {hair: '#c98a3f'})
  return void shine(s, 0, 0.3, 1.3, c, 0.9)
})

/** Serwis telefonów: pacjent leży na dachu i świeci */
export const serwistel = odmiany(3, (s, v, random) => {
  const [a, ekran] = nth(
    [
      ['#2f6fb0', '#6fd0ff'],
      ['#3a3f55', '#b98aff'],
      ['#d8662a', '#8affc0']
    ] as const,
    v
  )
  const y = lokal(s, random, {
    napis: 'SERWIS',
    mur: '#eceae2',
    rama: a,
    litery: '#ffffff',
    litera: 0.09,
    towar: ['#33343e', '#f0bf2a', '#33343e', '#d8453a', '#33343e'],
    bruk: '#bfbcb4'
  })
  const z = -0.17
  const t = czesc({gloss: 0.5})
  t.bevel(0, 0, 0, 0.42, 0.78, 0.07, '#23242b', {r: 0.03, bottom: true, edge: '#4a4c58'})
  const f = wall(0, 0.036, 0)
  t.as({season: 'czysty', neon: 0.7}, q => {
    plate(q, f, 0, 0.07, 0.36, 0.63, ekran, 0.002)
    // Ikony i bateria na jednym procencie
    for (let i = 0; i < 9; i++)
      plate(
        q,
        f,
        -0.11 + (i % 3) * 0.11,
        0.42 - Math.floor(i / 3) * 0.11,
        0.07,
        0.07,
        nth(['#ff6a5a', '#ffd24a', '#6fdc7a', '#ffffff', '#5a63d0', '#ff9ad0'], i * 2 + v),
        0.005
      )
    letters(q, f, '1%', 0.1, 0.65, 0.05, '#d8242a', {out: 0.005, bold: 1.6})
    letters(q, f, '9:41', -0.09, 0.65, 0.045, '#1b2a3a', {out: 0.005})
  })
  // Pajęczyna pęknięć od rogu
  const p0: Vec = [0.1, 0.53, 0.046]
  for (const [x, py] of [
    [0.18, 0.7],
    [0.17, 0.4],
    [0.02, 0.27],
    [-0.12, 0.4],
    [-0.16, 0.62],
    [0.02, 0.69]
  ] as const) {
    const m: Vec = [(p0[0] + x) / 2 + 0.02, (p0[1] + py) / 2 - 0.02, 0.046]
    t.tube([p0, m, [x, py, 0.046]], 0.006, '#ffffff', {sides: 3})
  }
  t.tube(
    [
      [0.16, 0.6, 0.046],
      [0.14, 0.46, 0.046],
      [0.05, 0.42, 0.046],
      [0.0, 0.52, 0.046],
      [0.04, 0.62, 0.046],
      [0.16, 0.6, 0.046]
    ],
    0.005,
    '#ffffff',
    {sides: 3}
  )
  t.box(0.215, 0.5, 0, 0.012, 0.1, 0.03, '#4a4c58')
  krag(t, wall(0, -0.036, PI), 0.12, 0.66, 0.045, '#4a4c58', 0.004).box(0, 0, 0, 0.1, 0.01, 0.02, '#4a4c58')
  s.add(turned(t, -0.16, 0, 0.07), 0.02, y + 0.02, z)
  // Plaster na obudowie
  s.add(
    turned(
      new Shape().look({season: 'odsniezany'}).box(0, 0, 0, 0.2, 0.012, 0.06, '#e8b48a').box(0, 0.002, 0, 0.06, 0.014, 0.062, '#f4d8bc'),
      PI / 2 - 0.16,
      0,
      0.75
    ),
    -0.13,
    y + 0.17,
    z + 0.085
  )
  kolejka(s, -0.3, 0.34, 2, v + 4, 0.2)
  bench(s, 0.34, 0.38, 0, '#8f9aa5')
  figure(s, 0.36, 0.38, 0.26, '#e8875a', {y: 0.05, hair: '#5a3f2c'})
  s.as({season: 'czysty', neon: 0.8}, q =>
    q.box(-0.3, 0.2, 0.42, 0.024, 0.035, 0.008, ekran, {bottom: true}).box(-0.1, 0.2, 0.44, 0.024, 0.035, 0.008, ekran, {bottom: true})
  )
  return void shine(s, 0, 0.3, 1.2, ekran, 0.9)
})

/** Biuro podróży: walizka z nalepkami, palma i samolot, który nigdy nie ląduje */
export const biuropodrozy = odmiany(3, (s, v, random) => {
  const [a, w] = nth(
    [
      ['#2f86b8', '#b5653a'],
      ['#e07a3a', '#3f7a8a'],
      ['#2f9a7a', '#a8455a']
    ] as const,
    v
  )
  const y = lokal(s, random, {
    napis: 'WAKACJE',
    mur: '#f2ead6',
    rama: a,
    litery: '#fff6da',
    litera: 0.08,
    towar: ['#46abd0', '#f0bf2a', '#46abd0', '#e8875a', '#6fa53c'],
    markiza: [a, '#fff6da'],
    bruk: '#cfc3aa'
  })
  const z = -0.15
  const k = czesc({gloss: 0.3})
  k.bevel(0, 0, 0, 0.56, 0.38, 0.2, w, {r: 0.035, bottom: true, edge: shade(w, 1.15)})
  for (const x of [-0.17, 0.17])
    k.box(x, -0.002, 0, 0.045, 0.388, 0.212, shade(w, 0.6)).box(x, 0.24, 0.105, 0.055, 0.05, 0.014, '#d9a93c', {bottom: true})
  k.tube(
    [
      [-0.08, 0.37, 0],
      [-0.07, 0.44, 0],
      [0.07, 0.44, 0],
      [0.08, 0.37, 0]
    ],
    0.016,
    shade(w, 0.5),
    {sides: 5}
  )
  const f = wall(0, 0.101, 0)
  krag(k, f, 0, 0.12, 0.07, '#f0bf2a', 0.006).tri([-0.05, 0.1, 0.112], [0.05, 0.1, 0.112], [0, 0.17, 0.112], '#c98a3a')
  plate(k, f, 0.24, 0.05, 0.07, 0.09, '#46abd0', 0.006)
  plate(k, f, -0.24, 0.2, 0.06, 0.08, '#fff6da', 0.006)
  letters(k, f, 'PA!', 0, 0.28, 0.07, '#fff6da', {out: 0.008, bold: 1.5})
  s.add(turned(k, 0, 0, 0.04), -0.06, y, z)
  palma(s, 0.33, z - 0.12, 0.62, v + 1, y)
  s.cylinder(0.33, y, z - 0.12, 0.07, 0.06, '#e8d29a', {sides: 8})
  // Samolot krąży nad walizką
  const sam = czesc({gloss: 0.5})
  const p = new Shape().look({season: 'odsniezany', gloss: 0.5})
  p.barrel(0, 0, 0, 0.036, 0.22, '#f7f5ee', {along: 'x', sides: 7})
    .ico(0.11, 0, 0, 0.036, a, {detail: 1})
    .add(turned(new Shape().cylinder(0, 0, 0, 0.036, 0.08, '#f7f5ee', {sides: 7, r2: 0.006}), 0, 0, PI / 2), -0.1, 0, 0)
  p.box(0, -0.008, 0, 0.07, 0.012, 0.32, a, {bottom: true, taper: 0.8})
    .box(-0.15, 0, 0, 0.04, 0.01, 0.13, a, {bottom: true})
    .box(-0.155, 0, 0, 0.05, 0.075, 0.01, a, {taper: 0.6})
  sam.add(turned(p, -0.3), 0, 0, 0.34)
  spin(s, {shape: sam, x: -0.04, y: y + 0.62, z, axis: 'y', spins: 45})
  // Leżak wystawiony, żeby było wiadomo, o co chodzi
  s.add(
    new Shape()
      .box(0, 0.04, 0.02, 0.1, 0.014, 0.15, a, {bottom: true})
      .add(turned(new Shape().box(0, 0, 0, 0.1, 0.014, 0.13, '#fff6da', {bottom: true}), 0.9), 0, 0.09, -0.09)
      .box(0, 0, 0.06, 0.1, 0.04, 0.012, T.drewno)
      .box(0, 0, -0.05, 0.1, 0.04, 0.012, T.drewno),
    -0.36,
    0,
    0.36,
    0.5
  )
  figure(s, 0.04, 0.33, 0.33, '#f0bf2a', {hair: '#c98a3f'})
  figure(s, 0.2, 0.36, 0.33, '#ef8fa6', {hair: '#5a3f2c'})
  return void s.box(0.32, 0, 0.36, 0.09, 0.12, 0.05, w).box(0.32, 0.12, 0.36, 0.04, 0.03, 0.012, '#33343c')
})

/** Sklep ogrodniczy: szklarnia, sadzonki i krasnal, który widział więcej, niż mówi */
export const ogrodniczy = odmiany(2, (s, v, random) => {
  lawn(s, 0, 0, 1.99, 1.99, '#8fb04c')
  paving(s, 0.1, 0.5, 1.7, 0.86, 0.29, '#c9bda6', 1)
  // Szklarnia w osi
  const [x, z, w, d, h] = [-0.3, -0.45, 1.2, 0.9, 0.55]
  shell(s, x, 0, z, w, 0.12, d, '#a5563f')
  glass(s, q => shell(q, x, 0.12, z, w, h - 0.12, d, '#a8d0c8'))
  const g = wallOf(x, z, w, d, 0)
  for (const [k, wide] of [
    [0, w],
    [1, d],
    [2, w],
    [3, d]
  ] as const) {
    const q = wallOf(x, z, w, d, k)
    const n = Math.round(wide / 0.2)
    for (let i = 0; i <= n; i++) plate(s, q, -wide / 2 + 0.01 + (i * (wide - 0.02)) / n, 0.12, 0.022, h - 0.12, '#f2f4ee', 0.006)
    plate(s, q, 0, h - 0.03, wide, 0.03, '#f2f4ee', 0.007)
  }
  const top = h + 0.36
  glass(s, q => {
    for (const m of [1, -1]) {
      const a: Vec = [x - (m * w) / 2, h, z + (m * d) / 2]
      const b: Vec = [x + (m * w) / 2, h, z + (m * d) / 2]
      q.quad(a, b, [b[0], top, z], [a[0], top, z], m > 0 ? '#bfe0d8' : '#9cc8c0')
    }
    for (const m of [-1, 1]) {
      const p: [Vec, Vec, Vec] = [
        [x + (m * w) / 2, h, z + (m * d) / 2],
        [x + (m * w) / 2, h, z - (m * d) / 2],
        [x + (m * w) / 2, top, z]
      ]
      q.tri(...p, '#a8d0c8')
    }
  })
  for (let i = 0; i <= 6; i++)
    for (const m of [-1, 1])
      beam(s, [x - w / 2 + (i * w) / 6, h, z + (m * d) / 2], [x - w / 2 + (i * w) / 6, top, z], 0.022, 0.022, '#f2f4ee')
  s.box(x, top - 0.01, z, w + 0.03, 0.03, 0.04, '#f2f4ee')
  door(s, g, 0.1, '#3f7a4f', {wide: 0.24, h: 0.43, frame: '#f2f4ee', step: false})
  sign(s, g, 'OGRÓD', -0.32, 0.42, 0.11, '#3f7a4f', '#fff6da', {neon: 0.9})
  s.as({season: 'czysty'}, q => {
    for (let i = 0; i < 5; i++) q.ico(x - 0.45 + i * 0.22, 0.24, z + 0.3 - (i % 2) * 0.1, 0.1, ['#5f9636', '#6fa53c'], {jag: 0.2, seed: i})
  })
  // Krasnal
  const k = czesc()
  k.box(-0.09, 0, 0.03, 0.12, 0.08, 0.19, '#4a3322').box(0.09, 0, 0.03, 0.12, 0.08, 0.19, '#4a3322')
  k.lathe(
    0,
    0.07,
    0,
    [
      [0.16, 0],
      [0.22, 0.1],
      [0.19, 0.3],
      [0.12, 0.38]
    ],
    ['#2f5a9c', '#3f72b8', '#3f72b8'],
    10
  )
  k.lathe(
    0,
    0.17,
    0,
    [
      [0.222, 0],
      [0.222, 0.045]
    ],
    ['#33262a'],
    10
  ).box(0, 0.165, 0.215, 0.06, 0.055, 0.02, '#f0bf2a')
  for (const m of [-1, 1])
    k.tube(
      [
        [m * 0.17, 0.4, 0],
        [m * 0.25, 0.28, 0.08],
        [m * 0.13, 0.25, 0.2]
      ],
      0.05,
      '#3f72b8',
      {sides: 6}
    ).ico(m * 0.12, 0.25, 0.21, 0.045, '#e8b48a')
  k.ico(0, 0.53, 0, 0.15, '#e8b48a', {detail: 1})
  k.add(
    turned(new Shape().look({season: 'odsniezany'}).ico(0, 0, 0, 0.17, '#f7f5ee', {jag: 0.1, squash: 1.25, seed: 3}), 0.1),
    0,
    0.42,
    0.07
  )
  k.ico(0, 0.53, 0.155, 0.045, '#d88a6a', {detail: 1})
  for (const m of [-1, 1])
    k.box(m * 0.055, 0.565, 0.13, 0.026, 0.035, 0.02, '#23242b').ico(m * 0.06, 0.61, 0.115, 0.032, '#f7f5ee', {squash: 0.4})
  k.lathe(
    0,
    0.6,
    -0.01,
    [
      [0.185, 0],
      [0.18, 0.05],
      [0.1, 0.28],
      [0.03, 0.46],
      [0, 0.5]
    ],
    ['#b82a22', '#d8342a', '#e0443a', '#d8342a'],
    10
  )
  // Łopata w garści
  stick(k, [0.19, 0, 0.27], [0.11, 0.62, 0.21], 0.016, T.drewno)
  k.box(0.195, -0.0, 0.275, 0.13, 0.16, 0.02, '#8f9aa5', {taper: 1.1})
  s.add(k, 0.62, 0.012, -0.3, -0.12, v ? 1.25 : 1.15)
  // Stoły z sadzonkami
  for (const [i, px] of [-0.68, -0.32, 0.4].entries()) {
    s.box(px, 0.11, 0.38, 0.28, 0.02, 0.2, T.drewnoJ, {bottom: true})
    for (const m of [-0.12, 0.12]) s.box(px + m, 0, 0.38, 0.018, 0.11, 0.17, T.drewnoC)
    for (let n = 0; n < 6; n++) {
      const [ax, az] = [px - 0.09 + (n % 3) * 0.09, 0.335 + Math.floor(n / 3) * 0.09]
      s.cylinder(ax, 0.13, az, 0.022, 0.035, '#b5593a', {sides: 5, r2: 0.028})
      s.as({season: 'kwiat'}, q =>
        q.ico(ax, 0.185, az, 0.034, nth(['#d8453a', '#f0bf2a', '#ef8fa6', '#8c6bb8', '#f7f3ea', '#6fa53c'], n + i * 2 + v), {
          jag: 0.15,
          seed: n
        })
      )
    }
  }
  for (let i = 0; i < 4; i++) {
    const px = -0.84 + i * 0.2
    s.cylinder(px, 0, 0.8, 0.055, 0.08, '#b5593a', {sides: 7, r2: 0.07})
    if (i % 2) thuja(s, px, 0.8, 0.42, i)
    else tree(s, px, 0.8, 0.48, i + v, 'owoc')
  }
  // Worki z ziemią i taczka
  for (const [i, [px, py, pz]] of (
    [
      [0.2, 0, 0.78],
      [0.42, 0, 0.78],
      [0.31, 0.09, 0.78]
    ] as const
  ).entries())
    s.bevel(px, py, pz, 0.2, 0.09, 0.14, nth(['#6fa53c', '#c98a4b', '#6fa53c'], i), {r: 0.03})
  s.add(
    new Shape()
      .box(0, 0.09, 0, 0.2, 0.09, 0.14, '#3f8f5a', {taper: 1.3, top: '#6b4a33', bottom: true})
      .barrel(0.16, 0.05, 0, 0.05, 0.03, '#23242b', {along: 'z', sides: 8})
      .box(-0.18, 0.12, 0.06, 0.18, 0.016, 0.016, T.drewno)
      .box(-0.18, 0.12, -0.06, 0.18, 0.016, 0.016, T.drewno)
      .box(-0.08, 0, 0.05, 0.016, 0.09, 0.016, T.stal)
      .box(-0.08, 0, -0.05, 0.016, 0.09, 0.016, T.stal),
    0.75,
    0.012,
    0.62,
    0.5
  )
  figure(s, 0.02, 0.55, 0.33, '#6fa53c', {hair: '#c98a3f'})
  figure(s, 0.16, 0.3, 0.33, '#c9574b')
  hedge(s, -0.94, -0.95, 0.94, -0.95, 0.2)
  shine(s, -0.3, 0.2, 1.4, '#d8ffc0', 0.8)
})

/** Chwilówka: rekin w cylindrze uśmiecha się wszystkimi zębami */
export const lichwiarz = odmiany(3, (s, v, random) => {
  const a = nth(['#f0b41c', '#e05a2a', '#3f9a5a'], v)
  const y = lokal(s, random, {
    napis: 'CHWILÓWKA',
    mur: '#efe6cf',
    rama: a,
    litery: '#23242b',
    litera: 0.066,
    h: 0.56,
    towar: ['#6fa53c', '#6fa53c', '#6fa53c'],
    bruk: '#bcb5a6'
  })
  const z = -0.14
  const c = '#7f93a8'
  const r = czesc({gloss: 0.35})
  // Tułów w garniturze, na nim łeb
  elipsy(
    r,
    [
      [0, 0, 0, 0.25, 0.17],
      [0.12, 0, 0, 0.27, 0.19],
      [0.24, 0, 0, 0.23, 0.17]
    ],
    ['#2f3a52', '#36425c', '#2f3a52'],
    12
  )
  r.tri([-0.09, 0.27, 0.165], [0, 0.04, 0.2], [0.09, 0.27, 0.165], '#f7f5ee')
  r.add(
    wycinanka(
      [
        [-0.026, 0.12],
        [-0.03, 0.03],
        [0, -0.03],
        [0.03, 0.03],
        [0.026, 0.12],
        [0.03, 0.15],
        [-0.03, 0.15]
      ],
      0.016,
      '#d8342a'
    ),
    0,
    0.09,
    0.205
  )
  elipsy(
    r,
    [
      [0.22, 0, 0, 0.21, 0.17],
      [0.34, 0, 0.02, 0.26, 0.22],
      [0.48, 0, 0.03, 0.25, 0.23],
      [0.6, 0, 0.05, 0.18, 0.19],
      [0.68, 0, 0.08, 0.08, 0.1]
    ],
    [c, c, shade(c, 1.06), shade(c, 1.1)],
    14
  )
  // Jasny pysk i uśmiech na pełną ratę
  elipsy(
    r,
    [
      [0.23, 0, 0.05, 0.17, 0.15],
      [0.33, 0, 0.08, 0.215, 0.18],
      [0.45, 0, 0.09, 0.19, 0.165]
    ],
    ['#e8edf0', '#f2f5f6'],
    12
  )
  const usmiech = (t: number, dy: number): Vec => {
    const k = (t - 0.5) * 2.1
    return [sin(k) * 0.205, 0.31 + dy + k * k * 0.075, 0.085 + cos(k) * 0.185]
  }
  for (let i = 0; i < 9; i++) {
    const [p, q] = [i / 9, (i + 1) / 9]
    r.quad(usmiech(p, 0), usmiech(q, 0), usmiech(q, 0.095), usmiech(p, 0.095), '#6a1f2a')
    const [m, zab]: [number, string] = [(p + q) / 2, i === 6 ? '#f3bb34' : '#ffffff']
    const out = (w: Vec): Vec => [w[0] * 1.03, w[1], w[2] + 0.008]
    r.tri(out(usmiech(q, 0.095)), out(usmiech(p, 0.095)), out(usmiech(m, 0.035)), zab)
    if (i < 8) r.tri(out(usmiech(m, 0)), out(usmiech(m + 1 / 9, 0)), out(usmiech(q, 0.05)), '#ffffff')
  }
  for (const m of [-1, 1]) {
    r.ico(m * 0.15, 0.535, 0.18, 0.046, '#ffffff', {detail: 1}).ico(m * 0.147, 0.535, 0.213, 0.024, '#1d2026')
    beam(r, [m * 0.08, 0.56, 0.24], [m * 0.21, 0.6, 0.17], 0.03, 0.022, shade(c, 0.6), {caps: true})
    r.add(
      turned(
        wycinanka(
          [
            [0, 0],
            [0.2, -0.06],
            [0.05, 0.13]
          ],
          0.035,
          c
        ),
        0,
        0,
        m > 0 ? -0.35 : 0
      ),
      m * 0.22,
      0.2,
      0,
      m > 0 ? 0 : PI
    )
  }
  r.add(
    turned(
      wycinanka(
        [
          [-0.12, 0],
          [0.1, 0],
          [0.16, 0.2]
        ],
        0.035,
        shade(c, 0.9)
      ),
      0,
      PI / 2
    ),
    0,
    0.46,
    -0.24
  )
  // Cylinder
  r.cylinder(0, 0.655, 0.06, 0.2, 0.022, '#23242b', {sides: 14})
    .cylinder(0, 0.67, 0.06, 0.125, 0.19, '#2a2b33', {sides: 14, r2: 0.135})
    .cylinder(0, 0.68, 0.06, 0.13, 0.04, a, {sides: 14})
  s.add(r, 0, y, z)
  // Baner z oprocentowaniem i kolejka po raty
  slab(s, wall(0, 0.17, 0), 0.2, 0.1, 0.3, 0.24, 0.02, '#fff6da')
  letters(s, wall(0, 0.17, 0), '0%', 0.2, 0.25, 0.12, '#d8342a', {out: 0.024, bold: 1.5})
  for (const m of [0.14, 0.12]) plate(s, wall(0, 0.17, 0), 0.2, m, 0.2, 0.007, '#8a8478', 0.024)
  kolejka(s, -0.36, 0.33, 4, v)
  s.as({season: 'czysty'}, q => {
    for (const [i, x] of [0.28, 0.4].entries())
      for (let k = 0; k < 3 - i; k++)
        q.box(x, k * 0.034, 0.36, 0.1, 0.03, 0.06, k % 2 ? '#7fb86a' : '#8fc87a').box(x, k * 0.034, 0.36, 0.02, 0.032, 0.062, '#f7f3ea')
  })
  return void shine(s, 0, 0.3, 1.1, '#ffe08a', 0.9)
})

/** Bank: kolumny, skarbiec i świnka, która trzyma to wszystko w kupie */
export const bank = odmiany(2, (s, v, random) => {
  const [mur, a] = v ? ['#d9cdb4', '#7a2f36'] : ['#e4dfd2', '#1f5a4a']
  paving(s, 0, 0, 1.99, 1.99, 0.33, '#c9c4b8')
  const [w, d, h, z] = [1.6, 1.1, 1.15, -0.32]
  for (let i = 0; i < 3; i++) s.box(0, 0, z + 0.12 + (2 - i) * 0.05, w + 0.1, 0.05 * (i + 1), d + 0.3, shade('#cfcabd', 0.94 + i * 0.05))
  const b = 0.15
  shell(s, 0, b, z, w, h, d, mur)
  const f = wallOf(0, z, w, d, 0, b)
  // Portyk
  const front = z + d / 2 + 0.2
  for (const x of [-0.66, -0.4, -0.14, 0.14, 0.4, 0.66]) {
    s.cylinder(x, b, front, 0.062, 0.84, '#f2eee4', {sides: 10, r2: 0.052})
    s.box(x, b, front, 0.15, 0.04, 0.15, '#dcd6c8').box(x, b + 0.84, front, 0.15, 0.04, 0.15, '#dcd6c8', {bottom: true})
  }
  s.box(0, b + 0.88, z + d / 2 + 0.12, w + 0.06, 0.16, 0.34, '#e9e4d8', {bottom: true})
  sign(s, wall(0, z + d / 2 + 0.29, 0), 'BANK', 0, b + 0.96, 0.11, null, a, {neon: 0.5})
  gableRoof(s, 0, b + 1.04, z + d / 2 + 0.12, w + 0.06, 0.26, 0.34, a, {along: 'z', wall: '#f2eee4', eave: 0.03, verge: 0.03})
  krag(s, wall(0, z + d / 2 + 0.29, 0), 0, b + 1.14, 0.075, '#f3bb34', 0.01, 0, 12)
  // Drzwi skarbca zamiast zwykłych
  krag(s, f, 0, 0.32, 0.27, '#6a727c', 0.012, 0, 16)
  s.as({gloss: 0.7, season: 'czysty'}, q => {
    q.barrel(0, b + 0.32, z + d / 2 + 0.05, 0.23, 0.07, '#aab3bd', {along: 'z', sides: 16, cap: '#c3ccd4'})
    for (let i = 0; i < 8; i++)
      q.barrel(cos((i / 8) * TAU) * 0.18, b + 0.32 + sin((i / 8) * TAU) * 0.18, z + d / 2 + 0.09, 0.018, 0.02, '#6a727c', {
        along: 'z',
        sides: 6
      })
    for (let i = 0; i < 3; i++)
      beam(
        q,
        [cos((i * PI) / 3) * 0.12, b + 0.32 + sin((i * PI) / 3) * 0.12, z + d / 2 + 0.11],
        [-cos((i * PI) / 3) * 0.12, b + 0.32 - sin((i * PI) / 3) * 0.12, z + d / 2 + 0.11],
        0.02,
        0.02,
        '#d9a93c',
        {caps: true}
      )
  })
  for (const x of [-0.53, 0.53]) pane(s, f, x, 0.2, 0.24, 0.5, random, {frame: '#f2eee4', bars: [2, 2], lit: 1})
  for (const k of [1, 3] as const)
    panes(s, wallOf(0, z, w, d, k, b), [-0.32, 0, 0.32], [0.18, 0.7], 0.18, 0.3, random, {frame: '#f2eee4', bars: [1, 1], sill: '#cfcabd'})
  panes(s, wallOf(0, z, w, d, 2, b), [-0.55, -0.18, 0.18, 0.55], [0.2, 0.7], 0.18, 0.28, random, {frame: '#f2eee4'})
  attyka(s, prostokat(w, d, 0, z), b + h, '#e9e4d8', {h: 0.09})
  // Świnka skarbonka na dachu
  const roz = v ? '#f0a0b0' : '#ef8fa6'
  const q = czesc({gloss: 0.6})
  q.ico(0, 0.36, 0, 0.32, roz, {detail: 1, squash: 0.88})
  for (const x of [-0.17, 0.17]) for (const k of [-0.13, 0.13]) q.cylinder(x, 0, k, 0.06, 0.16, shade(roz, 0.9), {sides: 7})
  q.barrel(0.33, 0.36, 0, 0.09, 0.09, shade(roz, 1.08), {sides: 9, cap: shade(roz, 1.12)})
  for (const m of [-0.03, 0.03]) q.box(0.378, 0.34, m, 0.01, 0.04, 0.022, '#a8455a')
  for (const m of [-1, 1]) {
    q.ico(0.235, 0.47, m * 0.13, 0.032, '#23242b')
    q.add(
      turned(
        wycinanka(
          [
            [-0.07, 0],
            [0.07, 0],
            [0.02, 0.14]
          ],
          0.03,
          shade(roz, 0.92)
        ),
        m * 0.4
      ),
      0.14,
      0.56,
      m * 0.15
    )
  }
  q.box(0, 0.627, 0, 0.17, 0.012, 0.035, '#8a3a4a')
  q.tube(
    [
      [-0.31, 0.4, 0],
      [-0.38, 0.45, 0.03],
      [-0.38, 0.38, 0.05],
      [-0.43, 0.42, 0.02]
    ],
    0.016,
    shade(roz, 0.9),
    {sides: 4}
  )
  s.add(q, -0.05, b + h + 0.01, z - 0.06, -0.45, 1.15)
  s.add(turned(moneta(0.15, 'ZŁ'), 0, 0.5, 0), -0.03, b + h + 0.86, z - 0.06)
  // Bankomat, latarnie i zieleń w donicach
  s.box(-0.8, 0, 0.42, 0.17, 0.4, 0.14, a, {top: shade(a, 1.2)})
  s.as({season: 'czysty'}, g => plate(g, wall(-0.8, 0.49, 0), 0, 0.22, 0.11, 0.09, '#9fe0ff', 0.005, 1))
  plate(s, wall(-0.8, 0.49, 0), 0, 0.13, 0.09, 0.04, '#23242b', 0.005)
  for (const x of [-0.5, 0.5]) {
    s.box(x, 0, 0.8, 0.2, 0.12, 0.2, '#cfcabd', {top: '#6b4a33'})
    thuja(s, x, 0.8, 0.5, v, 0.1)
  }
  kolejka(s, -0.74, 0.62, 2, v)
  figure(s, 0.1, 0.7, 0.33, '#33415c', {hair: '#33343c'})
  s.box(0.17, 0.09, 0.7, 0.08, 0.06, 0.02, '#6b3f22', {bottom: true})
  figure(s, 0.72, 0.56, 0.33, '#5a6070', {hair: '#cfd0cc'})
  patch(s, 0, 0.84, 0.28, 0.24, a, 3)
  shine(s, 0, 0.5, 1.6, '#ffe6b0', 1)
})

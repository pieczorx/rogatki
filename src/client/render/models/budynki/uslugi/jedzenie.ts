import {Shape, shade, type Vec} from '../../../kit.ts'
import {
  awning,
  bench,
  bin,
  bush,
  chimney,
  door,
  figure,
  flatRoof,
  gableRoof,
  glass,
  lawn,
  letters,
  neon,
  nth,
  pane,
  panes,
  parasol,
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
import {krag, lukowe, odmiany, placek} from '../czesci.ts'
import {antalek, beka, czesc, elipsy, kolejka, lokal, obwarzanek, okragla, smuzka, zarowki} from './klocki.ts'

// Jedzenie i picie. Każdy lokal poznaje się z góry po tym, co podaje, tylko sto razy większym. Front na +Z.

const {PI, cos, sin} = Math
const TAU = PI * 2

/** Stoisko z lemoniadą: pierwszy biznes w życiu, marża dla mamy */
export const lemoniada = odmiany(3, (s, v) => {
  const a = nth(['#f2c62e', '#ef8fa6', '#a4cf55'], v)
  lawn(s, 0, 0, 0.99, 0.99, nth(['#8fb04c', '#98b355', '#86a848'], v))
  placek(s, 0, 0.16, 0.36, '#cdb684', v + 2)
  for (const x of [-0.21, 0.21]) {
    s.box(x, 0, 0.08, 0.2, 0.2, 0.2, '#b98a50', {top: '#7a5638'})
    for (const y of [0.03, 0.1]) plate(s, wall(x, 0.18, 0), 0, y, 0.19, 0.045, '#d5a765', 0.006)
  }
  for (const [i, c] of [T.drewno, T.drewnoJ, '#9c6c3a'].entries())
    s.box((i - 1) * 0.012, 0.2, 0.012 + i * 0.07, 0.7, 0.024, 0.064, c, {bottom: true})
  sign(s, wall(0, 0.19, 0), 'LEMONIADA', 0, 0.115, 0.05, '#f7f3ea', '#c9574b', {neon: 0.3, deep: 0.014, wide: 0.52})
  // Dzban, z którego ubyło więcej niż sprzedano
  s.as({gloss: 0.9, season: 'czysty'}, q => {
    q.lathe(
      -0.19,
      0.224,
      0.07,
      [
        [0.055, 0],
        [0.066, 0.06],
        [0.045, 0.13],
        [0.052, 0.16]
      ],
      [a, a, '#d8eef2'],
      9
    )
    q.tube(
      [
        [-0.255, 0.25, 0.07],
        [-0.29, 0.3, 0.07],
        [-0.24, 0.36, 0.07]
      ],
      0.01,
      '#d8eef2',
      {sides: 4}
    )
    for (const x of [-0.05, 0.03, 0.11]) q.cylinder(x, 0.224, 0.1, 0.02, 0.055, a, {sides: 6, r2: 0.026, top: shade(a, 1.15)})
  })
  // Parasol, a na nim połówka cytryny większa od sprzedawcy
  s.box(0, 0, -0.16, 0.022, 0.78, 0.022, T.biel)
  parasol(s, 0, -0.16, 0.46, a, T.biel, 0.84)
  const plaster = czesc()
  plaster.barrel(0, 0, 0, 0.19, 0.12, a, {along: 'z', sides: 14, cap: '#fffaf0'})
  for (let i = 0; i < 8; i++) {
    const p = (t: number, r: number): Vec => [cos(((i + t) / 8) * TAU) * r, sin(((i + t) / 8) * TAU) * r, 0.066]
    plaster.tri(p(0.5, 0.025), p(0.1, 0.155), p(0.9, 0.155), shade(a, i % 2 ? 1.08 : 1.18))
  }
  s.add(turned(plaster, -0.35, 0.1, 0.2), 0, 0.98, -0.14)
  figure(s, 0.05, -0.09, 0.27, nth(['#5f9ac0', '#6fa53c', '#8c6bb8'], v), {hair: '#c98a3f'})
  figure(s, -0.12, 0.37, 0.33, '#c9574b')
  s.box(0.34, 0, 0.34, 0.16, 0.2, 0.014, '#33363f', {taperZ: 0.4})
  letters(s, wall(0.34, 0.349, 0), '2 ZŁ', 0, 0.12, 0.05, T.biel, {out: 0.002})
  for (const [x, z] of [
    [0.3, -0.2],
    [0.38, -0.12]
  ] as const)
    s.box(x, 0, z, 0.13, 0.09, 0.11, '#a87b48', {top: '#7a5638'})
      .ico(x, 0.1, z, 0.05, a, {seed: 1})
      .ico(x + 0.03, 0.1, z + 0.03, 0.036, a, {seed: 2})
  bush(s, -0.4, -0.38, 0.08, v)
  return void shine(s, 0, 0.2, 0.8, '#ffd9a0', 0.5)
})

/** Food truck: na dachu to, co w środku, tylko że da się tym najeść */
export const foodtruck = odmiany(3, (s, v) => {
  const [a, b, napis] = nth(
    [
      ['#d8453a', '#ffd24a', 'HOT DOG'],
      ['#2f8a86', '#ffe2a0', 'FRYTKI'],
      ['#e58a2c', '#fff1c9', 'TACO']
    ] as const,
    v
  )
  paving(s, 0, 0, 0.99, 0.99, 0.25, '#b3ada2')
  const z = -0.16
  for (const x of [-0.27, 0.25])
    for (const m of [-1, 1]) s.barrel(x, 0.075, z + m * 0.19, 0.075, 0.05, '#26272e', {along: 'z', sides: 9, cap: '#c3c9d2'})
  s.bevel(-0.08, 0.08, z, 0.72, 0.48, 0.42, a, {r: 0.05, bottom: true, top: T.biel, edge: shade(a, 1.1)})
  s.bevel(0.36, 0.08, z, 0.22, 0.29, 0.4, a, {r: 0.05, bottom: true})
  glass(s, q => {
    q.quad([0.475, 0.22, z + 0.15], [0.475, 0.22, z - 0.15], [0.44, 0.35, z - 0.14], [0.44, 0.35, z + 0.14], '#6f9fb8')
    plate(q, wall(0.37, z + 0.2, 0), 0, 0.22, 0.13, 0.11, '#6f9fb8', 0.004)
  })
  neon(s, q => q.box(0.475, 0.13, z + 0.13, 0.014, 0.045, 0.06, '#fff3c0').box(0.475, 0.13, z - 0.13, 0.014, 0.045, 0.06, '#fff3c0'), 0.6)
  const f = wall(-0.08, z + 0.21, 0)
  s.as({season: 'czysty'}, q => plate(q, f, -0.02, 0.25, 0.48, 0.21, '#5a3a26', 0.006, 0.9))
  slab(s, f, -0.02, 0.225, 0.54, 0.022, 0.1, T.drewnoJ)
  awning(s, f, -0.02, 0.54, 0.56, b, a, 0.18, 7)
  sign(s, f, napis, -0.02, 0.155, 0.06, null, b, {neon: 0.9})
  figure(s, 0.02, z + 0.17, 0.25, T.biel, {y: 0.22, hair: a})
  // Danie na dachu
  const dach = czesc()
  if (v === 0) {
    elipsy(
      dach,
      [
        [0, 0, 0, 0.27, 0.08],
        [0.05, 0, 0, 0.32, 0.13],
        [0.12, 0, 0, 0.31, 0.13],
        [0.14, 0, 0, 0.27, 0.1]
      ],
      ['#c98a45', '#d89a52', '#e6b673'],
      12
    )
    dach.barrel(0, 0.17, 0, 0.065, 0.66, '#b5452f', {sides: 8}).ico(-0.33, 0.17, 0, 0.066, '#b5452f').ico(0.33, 0.17, 0, 0.066, '#b5452f')
    dach.tube(
      Array.from({length: 10}, (_, i): Vec => [-0.27 + i * 0.06, 0.24, i % 2 ? 0.035 : -0.035]),
      0.016,
      '#ffd02a',
      {sides: 4}
    )
  } else if (v === 1) {
    dach
      .box(0, 0, 0, 0.26, 0.24, 0.18, '#cf3a2e', {taper: 1.25, top: '#8a2a20'})
      .box(0, 0.08, 0.092, 0.14, 0.1, 0.03, '#ffd24a', {taperZ: 1.3})
    for (let i = 0; i < 13; i++) {
      const [px, pz] = [-0.12 + (i % 5) * 0.06, -0.06 + Math.floor(i / 5) * 0.06]
      beam(
        dach,
        [px * 0.8, 0.18, pz * 0.8],
        [px * 1.5, 0.38 + ((i * 7) % 4) * 0.035, pz * 1.5],
        0.036,
        0.036,
        i % 2 ? '#ffd24a' : '#f2bc34',
        {caps: true}
      )
    }
  } else {
    const luk = (k: number, r: number): Vec => [cos((k / 8) * PI) * r, sin((k / 8) * PI) * r * 0.9, 0]
    for (const [m, c] of [
      [0.085, '#f0b545'],
      [-0.085, '#e0a238']
    ] as const)
      for (let k = 0; k < 8; k++) {
        const [p, q] = [luk(k, 0.3), luk(k + 1, 0.3)]
        const [d, e]: [Vec, Vec] = [
          [p[0], p[1], m],
          [q[0], q[1], m]
        ]
        dach.tri([0, 0, m * 0.2], d, e, c).tri([0, 0, m * 0.2], e, d, shade(c, 0.85))
      }
    for (let k = 0; k < 9; k++) {
      const p = luk(k * 0.89 + 0.4, 0.29)
      dach.ico(p[0], p[1], 0, 0.055, nth(['#7fb347', '#d8453a', '#6b3f2a', '#7fb347', '#ffd24a'], k), {jag: 0.15, seed: k})
    }
  }
  s.add(turned(dach, 0.1, 0.12), -0.08, 0.565, z)
  table(s, -0.28, 0.33, T.biel, 0.012)
  parasol(s, -0.28, 0.33, 0.15, a, b, 0.38, 0.012)
  kolejka(s, 0.06, 0.28, 3, v)
  bin(s, 0.44, 0.14, a)
  return void shine(s, -0.05, 0.25, 1.2, '#ffc27a', 1)
})

/** Budka w rożku: cały lokal jest wafelkiem, a dach śmietankowy */
export const rozek = odmiany(3, (s, v) => {
  const [a, b] = nth(
    [
      ['#fff1d6', '#f7e2bd'],
      ['#f6b3c4', '#f9c9d5'],
      ['#7d4b33', '#8f5a3f']
    ] as const,
    v
  )
  paving(s, 0, 0, 0.99, 0.99, 0.165, '#e6d9c4')
  const z = -0.08
  const n = 12
  const wafel = (i: number, k: number): Vec => {
    const r = [0.25, 0.29, 0.33, 0.37][k]!
    const t = (i / n) * TAU - PI / 2 - PI / n
    return [cos(t) * r, 0.02 + k * 0.2, z - sin(t) * r]
  }
  s.as({season: 'odsniezany'}, q => {
    for (let i = 0; i < n; i++)
      for (let k = 0; k < 3; k++)
        q.quad(wafel(i, k), wafel(i + 1, k), wafel(i + 1, k + 1), wafel(i, k + 1), (i + k) % 2 ? '#d8a25a' : '#c98f49')
    // Listwy wafla po skosie, żeby z bliska nie był szachownicą
    for (let i = 0; i < n; i += 1)
      q.tube([wafel(i, 0), wafel(i + 1, 1), wafel(i + 2, 2), wafel(i + 3, 3)], 0.009, '#a8713a', {sides: 3, caps: false})
    q.lathe(
      0,
      0.6,
      z,
      [
        [0.37, 0],
        [0.42, 0.02],
        [0.42, 0.09],
        [0.3, 0.09]
      ],
      ['#a8713a', '#d8a25a', '#c98f49'],
      n,
      PI / n
    )
    // Śmietankowy zawijas
    const rolka: [number, number][] = [
      [0.28, 0.66],
      [0.38, 0.72],
      [0.34, 0.8],
      [0.22, 0.84],
      [0.31, 0.9],
      [0.27, 0.98],
      [0.16, 1.02],
      [0.22, 1.07],
      [0.17, 1.15],
      [0.08, 1.2],
      [0.11, 1.24],
      [0, 1.4]
    ]
    q.lathe(
      0,
      0,
      z,
      rolka.map(([r, y]) => [r, y] as const),
      rolka.map((_, i) => (i % 3 === 1 ? shade(a, 0.95) : i % 3 ? a : b)),
      11
    )
    q.add(
      turned(
        new Shape()
          .box(0, 0, 0, 0.06, 0.42, 0.06, '#b57c3a')
          .box(0, 0.1, 0, 0.066, 0.02, 0.066, '#8f5a28')
          .box(0, 0.24, 0, 0.066, 0.02, 0.066, '#8f5a28'),
        -0.2,
        0,
        -0.45
      ),
      0.13,
      0.98,
      z
    )
    q.ico(-0.02, 1.4, z, 0.055, '#cf2f3a', {detail: 1})
    for (let i = 0; i < 12; i++) {
      const [t, k] = [i * 2.4, i % 3]
      const [r, y] = [
        [0.36, 0.76],
        [0.29, 0.94],
        [0.2, 1.11]
      ][k] as [number, number]
      q.add(
        new Shape().box(0, 0, 0, 0.05, 0.016, 0.016, nth(['#e0452f', '#3f9fc7', '#ffd02a', '#6fb045'], i)),
        cos(t) * r,
        y,
        z + sin(t) * r,
        t
      )
    }
  })
  const f = okragla(0, z, 0.3)
  s.box(0, 0, z + 0.27, 0.36, 0.25, 0.12, T.biel, {top: '#cf5a7a'})
  s.as({season: 'czysty'}, q => plate(q, f, 0, 0.27, 0.32, 0.2, '#5a3a46', 0.06, 0.9))
  for (const x of [-0.17, 0.17]) slab(s, f, x, 0.25, 0.022, 0.25, 0.08, T.biel, {bottom: false})
  awning(s, f, 0, 0.55, 0.42, '#cf5a7a', T.biel, 0.17, 7)
  figure(s, 0, z + 0.25, 0.24, T.biel, {y: 0.2, hair: '#cf5a7a'})
  sign(s, wall(0, z + 0.33, 0), 'LODY', 0, 0.13, 0.085, null, '#cf3a5a', {neon: 0.8})
  kolejka(s, -0.34, 0.36, 3, v)
  bench(s, 0.32, 0.36, 0)
  s.box(0.4, 0, -0.32, 0.12, 0.17, 0.12, T.biel).cylinder(0.4, 0.17, -0.32, 0.055, 0.02, '#cf5a7a', {sides: 8})
  return void shine(s, 0, 0.28, 1.2, '#ffd0c0', 1)
})

/** Kebab: rożen na dachu kręci się dzień i noc, tak jak żołądek po nim */
export const kebab = odmiany(3, (s, v, random) => {
  const [a, b] = nth(
    [
      ['#b8322a', '#ffd24a'],
      ['#24704a', '#fff1c9'],
      ['#33363f', '#ff8a3a']
    ] as const,
    v
  )
  const y = lokal(s, random, {
    napis: 'KEBAB',
    mur: '#e8d8bc',
    rama: a,
    litery: b,
    litera: 0.1,
    h: 0.6,
    towar: ['#7fb347', '#c9574b', '#f2eee4', '#8a5a33'],
    markiza: [a, b],
    bruk: '#bfb8aa'
  })
  const z = -0.16
  // Piec za rożnem: trzy żarzące się palniki
  s.box(0, y, z - 0.23, 0.34, 0.66, 0.05, '#3a3b42')
  neon(s, q => {
    for (const k of [0.08, 0.27, 0.46]) q.box(0, y + k, z - 0.2, 0.28, 0.12, 0.012, '#ff6a2a')
  })
  s.cylinder(0, y, z, 0.2, 0.04, '#b9c0c8', {sides: 12, top: '#8f979f'})
  const mieso = czesc({gloss: 0.35})
  const warstwy: [number, number][] = [
    [0.07, 0],
    [0.13, 0.05],
    [0.12, 0.1],
    [0.165, 0.15],
    [0.155, 0.2],
    [0.195, 0.26],
    [0.18, 0.32],
    [0.215, 0.39],
    [0.195, 0.46],
    [0.2, 0.52],
    [0.12, 0.57],
    [0, 0.58]
  ]
  mieso.lathe(
    0,
    0,
    0,
    warstwy,
    warstwy.map((_, i) => nth(['#a8623a', '#7a4024', '#c07a48', '#8c4c2c'], i)),
    11
  )
  for (let i = 0; i < 7; i++) {
    const [t, k] = [i * 2.4, 0.1 + (i % 4) * 0.12]
    mieso.add(
      new Shape().box(0, 0, 0, 0.09, 0.07, 0.02, nth(['#d99a62', '#5f3018'], i)),
      cos(t) * (0.12 + k * 0.17),
      k,
      -sin(t) * (0.12 + k * 0.17),
      t + PI / 2
    )
  }
  mieso
    .box(0, 0.57, 0, 0.02, 0.14, 0.02, '#c3ccd8')
    .ico(0, 0.63, 0, 0.075, '#d8453a', {detail: 1})
    .box(0, 0.69, 0, 0.05, 0.03, 0.05, '#5f9636')
  spin(s, {shape: mieso, x: 0, y: y + 0.04, z, axis: 'y', spins: 120})
  // Nóż dłuższy od przerwy obiadowej
  s.as({gloss: 0.8, season: 'odsniezany'}, q =>
    beam(q, [0.3, y + 0.05, z + 0.12], [0.36, y + 0.46, z + 0.02], 0.012, 0.07, '#dfe5ea', {tip: 0.4, caps: true})
  )
  beam(s, [0.275, y, z + 0.15], [0.3, y + 0.08, z + 0.115], 0.04, 0.05, '#33262a', {caps: true})
  kolejka(s, -0.32, 0.33, 3, v + 2)
  table(s, 0.3, 0.38, a, 0.012)
  s.box(-0.42, 0, 0.24, 0.05, 0.13, 0.05, '#d8453a', {taper: 0.7}).box(-0.42, 0, 0.42, 0.05, 0.13, 0.05, '#f7f3ea', {taper: 0.7})
  return void shine(s, 0, 0.1, 1.1, '#ff8a4a', 0.7)
})

/** Kawiarnia: filiżanka na dachu ma więcej metrów niż kawalerka obok */
export const kawiarnia = odmiany(3, (s, v, random) => {
  const [a, b, mur] = nth(
    [
      ['#5f4330', '#ffe2a0', '#e8d9b8'],
      ['#2f5a52', '#f4d9a0', '#e6e0cf'],
      ['#8a4a55', '#ffe9d0', '#efe2da']
    ] as const,
    v
  )
  const y = lokal(s, random, {
    napis: 'KAWA',
    mur,
    rama: a,
    litery: b,
    litera: 0.09,
    d: 0.56,
    z: -0.18,
    towar: ['#e0c08a', '#8a5a33', '#c9574b', '#e0c08a'],
    markiza: [a, mur],
    bruk: '#cdbfa6'
  })
  const z = -0.18
  s.as({season: 'odsniezany', gloss: 0.5}, q => {
    q.lathe(
      0,
      y,
      z,
      [
        [0.16, 0],
        [0.36, 0.05],
        [0.37, 0.065],
        [0.16, 0.05]
      ],
      [T.biel, a, '#fbf8f0'],
      14
    )
    q.lathe(
      0,
      y + 0.05,
      z,
      [
        [0.12, 0],
        [0.2, 0.06],
        [0.255, 0.2],
        [0.265, 0.3],
        [0.235, 0.3],
        [0.22, 0.25]
      ],
      [T.biel, '#fbf8f0', T.biel, '#ffffff', '#d9d2c4'],
      14
    )
    q.cylinder(0, y + 0.05, z, 0.262, 0.02, T.biel, {sides: 14})
    // Kawa z mlecznym serduszkiem
    q.cylinder(0, y + 0.28, z, 0.225, 0.02, '#8a5a36', {sides: 14, top: '#8a5a36'})
    const t = y + 0.303
    q.tri([-0.1, t, z - 0.02], [0, t, z + 0.13], [0.1, t, z - 0.02], '#f4e3c4')
    for (const m of [-0.05, 0.05]) q.tri([m - 0.05, t, z - 0.02], [m + 0.05, t, z - 0.02], [m, t, z - 0.08], '#f4e3c4')
    obwarzanek(q, 0.29, y + 0.22, z, 0.075, 0.022, () => T.biel, 9, 5)
    q.add(
      new Shape().box(0, 0, 0, 0.2, 0.014, 0.03, '#c3ccd8').cylinder(0.12, 0, 0, 0.035, 0.016, '#c3ccd8', {sides: 7}),
      -0.18,
      y + 0.07,
      z + 0.24,
      0.5
    )
  })
  for (const [x, h] of [
    [-0.07, 0.3],
    [0.06, 0.38]
  ] as const)
    smuzka(s, x, y + 0.36, z, h)
  for (const [i, x] of [-0.3, 0.04].entries()) {
    table(s, x, 0.3, T.biel, 0.012)
    s.as({season: 'czysty'}, q => q.cylinder(x, 0.124, 0.3, 0.018, 0.025, i ? a : T.biel, {sides: 6, top: '#6b3f2a'}))
    parasol(s, x, 0.3, 0.16, b, a, 0.42, 0.012)
  }
  figure(s, -0.42, 0.3, 0.24, '#6f93b8', {y: 0.05})
  figure(s, 0.36, 0.28, 0.33, '#c9574b', {hair: '#33343c'})
  s.box(0.33, 0, 0.43, 0.13, 0.2, 0.012, '#33363f', {taperZ: 0.4})
  for (const m of [0.07, 0.11, 0.15]) plate(s, wall(0.33, 0.437, 0), 0, m, 0.08, 0.012, '#e8e0cc', 0.002)
  for (const x of [-0.45, 0.45]) thuja(s, x, 0.12, 0.26, v)
})

/** Piekarnia: rogal na dachu, a kolejka od czwartej rano */
export const piekarnia = odmiany(3, (s, v, random) => {
  const [a, mur] = nth(
    [
      ['#8a5a33', '#ecd9ae'],
      ['#b5653a', '#f1e4c8'],
      ['#4f6f5a', '#efe0bd']
    ] as const,
    v
  )
  const y = lokal(s, random, {
    napis: 'PIEKARNIA',
    mur,
    rama: a,
    litery: '#ffe2a0',
    litera: 0.07,
    h: 0.58,
    towar: ['#d89a52', '#c98a45', '#e6b673', '#b5703a', '#d89a52'],
    markiza: ['#d9a93c', T.biel],
    bruk: '#c9bda6'
  })
  const z = -0.1
  // Rogal z siedmiu zwojów
  s.as({season: 'odsniezany', gloss: 0.4}, q => {
    for (let i = 0; i < 9; i++) {
      const t = (i / 8) * PI
      const r = 0.075 + sin(t) * 0.085
      const [px, pz] = [-cos(t) * 0.27, z - sin(t) * 0.17 + 0.1]
      q.ico(px, y + r * 0.72, pz, r, i % 2 ? ['#d58f3f', '#c98238', '#dd9a48'] : ['#e2a552', '#d89746', '#eab263'], {
        squash: 0.86,
        seed: i,
        jag: 0.05,
        detail: i > 1 && i < 7 ? 1 : 0
      })
    }
  })
  const c = chimneyBrick(s, 0.3, z - 0.24, y)
  smuzka(s, 0.3, c, z - 0.24, 0.24, '#f2efe8', 0.022)
  // Obwarzanek na szyldzie i kosz bagietek
  const precel = czesc()
  obwarzanek(precel, 0, 0, 0, 0.075, 0.024, i => (i % 2 ? '#c07a35' : '#d08c43'), 11, 5)
  s.add(precel, 0.45, 0.72, 0.21, PI / 2)
  slab(s, wall(0.435, 0.17, 0, 0), 0, 0.8, 0.014, 0.014, 0.1, T.czern)
  s.box(-0.36, 0, 0.27, 0.16, 0.15, 0.14, '#b98a50', {taper: 1.12, top: '#7a5638'})
  for (const [i, t] of [-0.3, -0.1, 0.12, 0.3].entries())
    beam(
      s,
      [-0.36 + t * 0.2, 0.08, 0.27],
      [-0.36 + t * 0.5, 0.31 + (i % 2) * 0.03, 0.25 + (i % 2) * 0.04],
      0.04,
      0.04,
      i % 2 ? '#d89a52' : '#c98238',
      {caps: true, tip: 0.7}
    )
  kolejka(s, -0.14, 0.32, 4, v + 1)
  s.add(new Shape().box(0, 0, 0, 0.1, 0.07, 0.07, '#f4ead2', {taper: 0.9}).box(0, 0.07, 0, 0.05, 0.03, 0.03, '#e0d3b4'), 0.4, 0.0, 0.4, 0.4)
  s.add(new Shape().box(0, 0, 0, 0.12, 0.09, 0.08, '#f4ead2', {taper: 0.85}), 0.42, 0, 0.3, -0.2)
})
function chimneyBrick(s: Shape, x: number, z: number, y: number): number {
  chimney(s, x, y - 0.02, z, 0.46, '#a5563f', 0.13)
  for (const k of [0.12, 0.26]) s.box(x, y + k, z, 0.136, 0.012, 0.11, '#c98a6a')
  return y + 0.5
}

/** Pączkarnia: tłusty czwartek ustanowiono tu na cały rok */
export const paczkarnia = odmiany(3, (s, v, random) => {
  const [lukier, a, mur] = nth(
    [
      ['#f27fa5', '#c23f6a', '#fbe6ea'],
      ['#6b3f2a', '#8a5236', '#f3e3cc'],
      ['#8fd0e0', '#3f8aa8', '#eaf4f4']
    ] as const,
    v
  )
  const y = lokal(s, random, {
    napis: 'PĄCZKI',
    mur,
    rama: a,
    litery: '#fff1c9',
    litera: 0.085,
    towar: ['#f27fa5', '#6b3f2a', '#fff1c9', '#8fd0e0', '#f0bf2a'],
    markiza: [lukier, T.biel],
    bruk: '#d6cbb8'
  })
  const paczek = czesc({gloss: 0.35})
  // Przód i wierzch ma lukier z nierówną krawędzią, tył to ciasto
  obwarzanek(
    paczek,
    0,
    0,
    0,
    0.235,
    0.125,
    (i, j) =>
      j === 1 || j === 2 || (j === 0 && i % 3) || (j === 3 && i % 2)
        ? shade(lukier, 0.96 + ((i + j) % 3) * 0.04)
        : (i + j) % 2
          ? '#d5924a'
          : '#dd9f58',
    18,
    9
  )
  for (let i = 0; i < 20; i++) {
    const [t, r] = [i * 2.4, 0.18 + (i % 4) * 0.036]
    const wys = Math.sqrt(Math.max(0, 0.125 ** 2 - (r - 0.235) ** 2))
    paczek.add(
      turned(
        new Shape().box(0, -0.008, 0, 0.055, 0.017, 0.017, nth(['#ffd02a', '#ffffff', '#6fb045', '#3f9fc7', '#e0452f'], i), {bottom: true}),
        0,
        0,
        i * 1.7
      ),
      cos(t) * r,
      sin(t) * r,
      wys + 0.004
    )
  }
  for (const m of [-0.2, 0.2]) s.box(m, y, -0.14, 0.05, 0.12, 0.05, T.stal)
  s.add(turned(paczek, -0.2), 0, y + 0.36, -0.14)
  neon(s, q => {
    for (let i = 0; i < 9; i++) q.box(-0.4 + i * 0.1, y + 0.045, 0.18, 0.026, 0.026, 0.026, i % 2 ? '#fff1c9' : lukier)
  })
  table(s, -0.3, 0.33, lukier, 0.012)
  kolejka(s, 0.02, 0.32, 3, v + 3)
  figure(s, -0.42, 0.32, 0.26, '#6f93b8', {y: 0.05})
  s.box(0.4, 0, 0.4, 0.13, 0.05, 0.1, mur).box(0.4, 0.05, 0.4, 0.13, 0.045, 0.1, lukier)
  bush(s, 0.44, 0.24, 0.05, 2)
})

/** Sushi: na dachu porcja dla czterech osób albo jednego wujka */
export const sushi = odmiany(3, (s, v, random) => {
  const [ryba, a] = nth(
    [
      ['#f08a5c', '#a82c2c'],
      ['#d8453a', '#33363f'],
      ['#f2c14e', '#2f5a52']
    ] as const,
    v
  )
  const y = lokal(s, random, {
    napis: 'SUSHI',
    mur: '#e9e0cd',
    rama: a === '#a82c2c' ? '#33262a' : a,
    litery: '#fff1d6',
    litera: 0.09,
    d: 0.58,
    z: -0.16,
    towar: ['#f08a5c', '#2f3a36', '#f2eee4', '#7fb347'],
    bruk: '#bdb6a8',
    dach: '#6b4a33'
  })
  const z = -0.16
  // Drewniana deska, a na niej nigiri w pasie z alg
  s.box(0, y, z, 0.76, 0.045, 0.46, '#c98f55', {top: '#d9a56a', bottom: true})
  for (const m of [-0.27, 0.27]) s.box(m, y - 0.01, z, 0.05, 0.03, 0.44, '#8a5a33')
  s.as({season: 'odsniezany'}, q => {
    q.bevel(-0.08, y + 0.045, z, 0.46, 0.17, 0.25, '#f7f3ea', {r: 0.06, top: '#fffdf6'})
    const luska = new Shape().look({season: 'odsniezany', gloss: 0.55})
    luska.bevel(0, 0, 0, 0.54, 0.075, 0.29, ryba, {r: 0.035, bottom: true, top: shade(ryba, 1.06)})
    for (let i = 0; i < 5; i++) luska.add(new Shape().box(0, 0.06, 0, 0.018, 0.017, 0.27, '#ffe3cf'), -0.2 + i * 0.1, 0, 0, 0.35)
    q.add(turned(luska, 0, 0, 0.04), -0.08, y + 0.21, z)
    q.box(-0.08, y + 0.044, z, 0.09, 0.25, 0.305, '#26332c')
    // Rolka obok i kleks wasabi
    q.cylinder(0.28, y + 0.045, z + 0.08, 0.095, 0.13, '#26332c', {sides: 12, top: '#f7f3ea'}).cylinder(
      0.28,
      y + 0.17,
      z + 0.08,
      0.04,
      0.012,
      ryba,
      {sides: 7}
    )
    q.ico(0.28, y + 0.075, z - 0.13, 0.055, '#9ac24a', {jag: 0.2, squash: 0.8, seed: 3})
  })
  beam(s, [-0.44, y + 0.07, z + 0.3], [0.44, y + 0.09, z + 0.2], 0.022, 0.022, '#7a3a2a', {caps: true, tip: 0.7})
  beam(s, [-0.44, y + 0.07, z + 0.35], [0.44, y + 0.09, z + 0.27], 0.022, 0.022, '#7a3a2a', {caps: true, tip: 0.7})
  // Czerwona brama i lampiony
  for (const x of [-0.24, 0.24]) s.box(x, 0, 0.4, 0.036, 0.52, 0.036, '#c23a2c', {taper: 0.9})
  s.box(0, 0.5, 0.4, 0.66, 0.035, 0.05, '#33262a', {bottom: true}).box(0, 0.44, 0.4, 0.56, 0.025, 0.03, '#c23a2c', {bottom: true})
  neon(
    s,
    q => {
      for (const x of [-0.12, 0.12]) q.ico(x, 0.375, 0.4, 0.05, '#ff6a4a', {squash: 1.2, detail: 1})
    },
    0.6
  )
  for (const x of [-0.12, 0.12]) s.box(x, 0.43, 0.4, 0.03, 0.014, 0.03, T.czern).box(x, 0.305, 0.4, 0.03, 0.014, 0.03, T.czern)
  figure(s, 0.02, 0.27, 0.33, '#3f5a7a', {hair: '#33343c'})
  for (let i = 0; i < 4; i++)
    s.as({season: 'lisc', sway: 0.3}, q =>
      stick(q, [-0.43, 0, 0.26 + i * 0.05], [-0.43 + (i % 2) * 0.03, 0.42 + (i % 3) * 0.06, 0.27 + i * 0.045], 0.012, '#7fa84a')
    )
  s.ico(0.41, 0.03, 0.3, 0.06, '#9a948c', {squash: 0.6, seed: 2}).ico(0.42, 0.02, 0.4, 0.04, '#b0a99f', {squash: 0.6, seed: 5})
  return void shine(s, 0, 0.36, 0.9, '#ff8a6a', 0.7)
})

/** Kufel z pianą; oddaje osobną część, bo bywa pochylony */
function kufel(r: number, h: number): Shape {
  const q = czesc({gloss: 0.7})
  q.cylinder(0, 0, 0, r * 1.06, h * 0.06, '#e9f0f0', {sides: 12}).cylinder(0, h * 0.06, 0, r, h * 0.78, '#e8a52a', {sides: 12})
  for (let i = 0; i < 12; i += 2) {
    const t = ((i + 0.5) / 12) * TAU
    q.add(
      new Shape().look({gloss: 0.8, season: 'odsniezany'}).box(0, h * 0.1, 0, r * 0.22, h * 0.62, 0.012, '#f8cf6a'),
      cos(t) * r * 0.98,
      0,
      -sin(t) * r * 0.98,
      t + PI / 2
    )
  }
  q.look({season: 'odsniezany', gloss: 0})
  for (let i = 0; i < 7; i++) {
    const t = (i / 7) * TAU
    q.ico(cos(t) * r * 0.62, h * 0.9, sin(t) * r * 0.62, r * 0.46, '#fffaf0', {seed: i, jag: 0.08})
  }
  q.ico(0, h * 1.0, 0, r * 0.62, '#ffffff', {detail: 1, jag: 0.06, squash: 0.8})
  q.ico(r * 0.8, h * 0.72, r * 0.5, r * 0.2, '#fffaf0', {squash: 1.7, seed: 8})
  return obwarzanek(q.look({gloss: 0.7}), -r * 1.35, h * 0.45, 0, h * 0.23, r * 0.13, () => '#e9f0f0', 10, 5)
}

/** Pub: ciemne drewno, ciemne piwo i jasne poglądy */
export const pub = odmiany(3, (s, v, random) => {
  const a = nth(['#1f4a38', '#5a2430', '#22324f'], v)
  paving(s, 0, 0, 0.99, 0.99, 0.2, '#a59d90')
  const [z, w, d, h] = [-0.15, 0.88, 0.6, 0.98]
  shell(s, 0, 0, z, w, h, d, nth(['#a5563f', '#b06a4a', '#8f5a48'], v))
  const f = wallOf(0, z, w, d, 0)
  // Drewniany front ze złotymi listwami
  slab(s, f, 0, 0, w, 0.5, 0.03, a, {bottom: false})
  const g = wall(0, z + d / 2 + 0.03, 0)
  for (const x of [-0.27, 0.02]) {
    pane(s, g, x, 0.14, 0.22, 0.24, random, {frame: '#d9a93c', bars: [2, 1], lit: 1, glass: '#c98a3a'})
  }
  door(s, g, 0.28, shade(a, 0.7), {wide: 0.18, h: 0.41, frame: '#d9a93c', lamp: true, step: false})
  for (const x of [-0.42, -0.125, 0.16, 0.41]) slab(s, g, x, 0, 0.03, 0.46, 0.018, shade(a, 1.25), {bottom: false})
  sign(s, g, 'PUB', 0, 0.515, 0.1, a, '#ffd27a', {wide: w, deep: 0.03, pad: 0.016, neon: 1})
  panes(s, f, [-0.27, 0, 0.27], [0.68], 0.15, 0.2, random, {frame: T.biel, bars: [1, 1], flowers: true})
  for (const k of [1, 3] as const) panes(s, wallOf(0, z, w, d, k), [0], [0.15, 0.66], 0.18, 0.22, random, {frame: T.biel})
  flatRoof(s, 0, h, z, w, d, a, {h: 0.07})
  s.add(turned(kufel(0.19, 0.52), 0, 0, -0.1), 0.03, h + 0.02, z)
  // Beczki zamiast stolików
  for (const [x, k] of [
    [-0.34, 0.33],
    [0.02, 0.38]
  ] as const) {
    beka(s, x, k, 0.075, 0.19, '#a8753f')
    s.as({gloss: 0.6, season: 'czysty'}, q => q.cylinder(x + 0.02, 0.19, k, 0.02, 0.05, '#e8a52a', {sides: 6, top: '#fffaf0'}))
  }
  figure(s, -0.22, 0.34, 0.33, '#6f7f5a', {hair: '#c98a3f'})
  figure(s, 0.15, 0.4, 0.33, '#c9574b')
  slab(s, wall(0.42, z + d / 2, 0), 0, 0.72, 0.014, 0.014, 0.2, T.czern)
  s.box(0.42, 0.52, 0.29, 0.02, 0.18, 0.15, a, {bottom: true})
  for (const side of [1, 3] as const) krag(s, wallOf(0.42, 0.29, 0.02, 0.15, side), 0, 0.61, 0.05, '#ffd27a', 0.004)
  return void shine(s, 0, 0.34, 1.1, '#ffc070', 0.9)
})

/** Browar: miedź, komin i ogródek, w którym zebranie wspólnoty zawsze ma kworum */
export const browar = odmiany(2, (s, v, random) => {
  const cegla = v ? '#b5694a' : '#a5563f'
  paving(s, 0, 0, 1.99, 1.99, 0.33, '#b0a898')
  const [x, z, w, d, h] = [-0.2, -0.42, 1.5, 0.95, 1.0]
  shell(s, x, 0, z, w, h, d, cegla)
  const f = wallOf(x, z, w, d, 0)
  // Zęby z cegły pod gzymsem i pilastry
  for (let i = 0; i < 14; i++) slab(s, f, -w / 2 + 0.06 + i * 0.107, h - 0.09, 0.05, 0.05, 0.03, shade(cegla, 1.2))
  slab(s, f, 0, h - 0.04, w + 0.06, 0.05, 0.05, '#d8c9a8')
  for (const a of [-0.72, -0.22, 0.28, 0.72]) slab(s, f, a, 0, 0.07, h - 0.04, 0.025, shade(cegla, 0.9), {bottom: false})
  for (const a of [-0.47, 0.03, 0.51]) {
    lukowe(s, f, a, 0.1, 0.32, 0.42, '#d8c9a8', random, 1)
    // Kadzie widać przez okno
    s.as({season: 'czysty', gloss: 0.8}, q => krag(q, f, a, 0.24, 0.1, '#d07a3a', 0.016, 0.5))
  }
  for (const k of [1, 3] as const) for (const a of [-0.24, 0.24]) lukowe(s, wallOf(x, z, w, d, k), a, 0.2, 0.22, 0.36, '#d8c9a8', random)
  gableRoof(s, x, h, z, w, 0.36, d, '#7a4438', {wall: cegla, eave: 0.06, verge: 0.05})
  // Dwie miedziane kadzie z długimi szyjami wystają przez dach
  s.as({gloss: 0.75, season: 'odsniezany'}, q => {
    for (const [px, k] of [
      [-0.55, 1],
      [0.0, 0.86]
    ] as const) {
      q.lathe(
        px,
        h + 0.02,
        z + 0.2,
        [
          [0.27 * k, 0],
          [0.28 * k, 0.16 * k],
          [0.24 * k, 0.29 * k],
          [0.12 * k, 0.4 * k],
          [0.05 * k, 0.5 * k],
          [0.05 * k, 0.72 * k],
          [0, 0.74 * k]
        ],
        ['#c06a32', '#d4803f', '#e09450', '#d4803f', '#c06a32', '#e09450'],
        12
      )
      q.cylinder(px, h + 0.17 * k, z + 0.2, 0.287 * k, 0.03, '#a85a2a', {sides: 12})
    }
  })
  const komin = chimneyTall(s, 0.72, -0.78, 1.9, cegla)
  smuzka(s, 0.72, komin, -0.78, 0.3, '#f2efe8', 0.03)
  // Butelka większa od piwowara
  s.as({gloss: 0.7, season: 'odsniezany'}, q => {
    q.lathe(
      0.78,
      0,
      -0.12,
      [
        [0.15, 0],
        [0.16, 0.04],
        [0.16, 0.5],
        [0.06, 0.72],
        [0.055, 0.92],
        [0.07, 0.93],
        [0.07, 0.98],
        [0, 0.99]
      ],
      ['#5a3a1c', '#6f4a22', '#6f4a22', '#7d5528', '#7d5528', '#d9a93c', '#e6bb52'],
      11
    )
  })
  const etykieta = wall(0.78, 0.036, 0)
  plate(s, etykieta, 0, 0.16, 0.2, 0.24, '#f2e6c8', 0.012)
  letters(s, etykieta, 'PIWO', 0, 0.28, 0.06, '#a82c2c', {out: 0.016})
  sign(s, f, 'BROWAR', 0.03, 0.78, 0.13, '#33262a', '#ffd27a', {neon: 1, deep: 0.03})
  // Ogródek pod kasztanem
  tree(s, -0.68, 0.62, 0.95, v + 3)
  for (const [px, k] of [
    [-0.42, 0.5],
    [0.12, 0.5],
    [-0.1, 0.8]
  ] as const) {
    s.box(px, 0.1, k, 0.42, 0.02, 0.1, '#c98a4b', {bottom: true})
    for (const m of [-0.17, 0.17]) s.box(px + m, 0, k, 0.02, 0.1, 0.08, T.drewnoC)
    for (const m of [-0.1, 0.1]) s.box(px, 0.05, k + m, 0.42, 0.016, 0.05, '#a8753f', {bottom: true})
    s.as({gloss: 0.6, season: 'czysty'}, q => {
      for (const m of [-0.12, 0.03, 0.14])
        q.cylinder(px + m, 0.12, k + (m > 0 ? 0.02 : -0.02), 0.018, 0.045, '#e8a52a', {sides: 6, top: '#fffaf0'})
    })
  }
  for (const [px, k, c] of [
    [-0.5, 0.41, '#6f93b8'],
    [-0.3, 0.6, '#c9574b'],
    [0.2, 0.41, '#6fa53c'],
    [-0.16, 0.9, '#f0bf2a'],
    [0.02, 0.71, '#8c6bb8']
  ] as const)
    figure(s, px, k, 0.27, c, {y: 0.04})
  zarowki(s, [-0.68, 0.72, 0.4], [0.6, 0.78, 0.1], 9, ['#ffd27a'])
  for (let i = 0; i < 5; i++) beka(s, 0.52 + (i % 3) * 0.17, 0.62 + Math.floor(i / 3) * 0.18, 0.075, 0.18, i % 2 ? '#8a5a33' : '#a8753f')
  beka(s, 0.6, 0.62, 0.075, 0.18, '#a8753f', 0.18)
  shine(s, 0, 0.55, 1.5, '#ffc070', 0.9)
})
function chimneyTall(s: Shape, x: number, z: number, h: number, color: string): number {
  s.cylinder(x, 0, z, 0.13, h, color, {sides: 9, r2: 0.09})
  for (const k of [0.3, 0.55, 0.8]) s.cylinder(x, h * k, z, 0.133 - k * 0.04, 0.03, shade(color, 1.25), {sides: 9})
  s.cylinder(x, h, z, 0.115, 0.06, shade(color, 0.8), {sides: 9, top: T.czern})
  return h + 0.08
}

/** Winiarnia: brama w beczce, winnica w rzędach, sommelier w kieliszku */
export const winiarnia = odmiany(2, (s, v, random) => {
  const mur = v ? '#dcc7a0' : '#d9bfa0'
  lawn(s, 0, 0, 1.99, 1.99, '#93b04e')
  patch(s, 0.25, 0.42, 1.4, 1.1, '#cdbb92', 1)
  const [x, z, w, d, h] = [0.28, -0.42, 1.2, 0.8, 0.72]
  shell(s, x, 0, z, w, h, d, mur)
  const f = wallOf(x, z, w, d, 0)
  for (let i = 0; i < 16; i++)
    plate(s, f, -0.54 + ((i * 7) % 12) * 0.1, 0.04 + ((i * 5) % 9) * 0.07, 0.09, 0.05, shade(mur, i % 2 ? 0.92 : 1.05), 0.004)
  gableRoof(s, x, h, z, w, 0.38, d, '#b5593a', {wall: mur, eave: 0.08, verge: 0.06})
  // Czoło wielkiej beczki jako brama
  antalek(s, x - 0.22, 0.37, z + d / 2 + 0.06, 0.37, 0.22, 'z', '#9c6636')
  const g = wall(x - 0.22, z + d / 2 + 0.17, 0)
  for (let i = -3; i <= 3; i++)
    plate(
      s,
      g,
      i * 0.095,
      0.37 - Math.sqrt(Math.max(0, 0.34 ** 2 - (i * 0.095) ** 2)),
      0.012,
      2 * Math.sqrt(Math.max(0, 0.34 ** 2 - (i * 0.095) ** 2)),
      '#7a4c26',
      0.004
    )
  door(s, g, 0, '#6b3f22', {wide: 0.22, h: 0.42, step: false, frame: '#4b4f58', lamp: true})
  sign(s, f, 'WINO', 0.36, 0.52, 0.1, '#5a2430', '#ffd9a0', {neon: 0.9})
  pane(s, f, 0.36, 0.14, 0.24, 0.24, random, {frame: '#6b3f22', bars: [1, 1], flowers: true, shutters: '#6f7f45'})
  for (const k of [1, 3] as const) pane(s, wallOf(x, z, w, d, k), 0, 0.2, 0.2, 0.24, random, {frame: '#6b3f22', shutters: '#6f7f45'})
  // Kiść winogron na kalenicy
  s.as({season: 'odsniezany', gloss: 0.6}, q => {
    const kisc = [4, 4, 3, 2, 1]
    for (const [r, n] of kisc.entries())
      for (let i = 0; i < n; i++)
        q.ico(
          x + 0.32 + (i - (n - 1) / 2) * 0.13,
          h + 0.92 - r * 0.115,
          z + (i % 2 ? 0.06 : -0.02) + 0.12,
          0.085,
          nth(v ? ['#a9b84a', '#bcc85c', '#96a63c'] : ['#6b3a78', '#7d4a8c', '#5a2e66'], r + i),
          {detail: 1}
        )
    q.box(x + 0.32, h + 0.98, z + 0.1, 0.035, 0.14, 0.035, '#6f4a2c')
    q.add(
      turned(new Shape().look({season: 'odsniezany'}).ico(0, 0, 0, 0.15, '#6fa53c', {squash: 0.25, jag: 0.25, seed: 2}), 0.5, 0, 0.4),
      x + 0.46,
      h + 1.05,
      z + 0.12
    )
  })
  // Rzędy winorośli
  for (let r = 0; r < 4; r++) {
    const px = -0.9 + r * 0.17
    for (let i = 0; i < 6; i++) {
      const pz = -0.8 + i * 0.32
      s.box(px, 0, pz, 0.018, 0.26, 0.018, T.drewnoC)
      s.as({season: 'lisc', hue: 12 + r, sway: 0.15}, q =>
        q.ico(px, 0.2, pz + 0.08, 0.085, ['#6fa53c', '#5f9636', '#7fb347'], {jag: 0.2, squash: 0.85, seed: r * 7 + i})
      )
      if ((i + r) % 2) s.ico(px + 0.06, 0.13, pz + 0.1, 0.028, v ? '#a9b84a' : '#6b3a78', {squash: 1.3})
    }
  }
  antalek(s, 0.62, 0.11, 0.3, 0.11, 0.24, 'x')
  antalek(s, 0.62, 0.11, 0.53, 0.11, 0.24, 'x', '#8a5a33')
  antalek(s, 0.62, 0.3, 0.415, 0.11, 0.24, 'x', '#b98a50')
  table(s, 0.05, 0.55, '#c98a4b', 0.012)
  s.as({gloss: 0.8, season: 'czysty'}, q =>
    q.lathe(
      0.02,
      0.124,
      0.55,
      [
        [0.02, 0],
        [0.004, 0.012],
        [0.004, 0.04],
        [0.022, 0.06],
        [0.018, 0.085]
      ],
      ['#dfeaea', '#dfeaea', '#8a2438', '#8a2438'],
      6
    )
  )
  parasol(s, 0.05, 0.55, 0.26, '#8a2438', '#efe2c8', 0.56, 0.012)
  figure(s, -0.09, 0.56, 0.28, '#8a2438', {y: 0.05})
  figure(s, 0.24, 0.56, 0.28, '#6f7f45', {y: 0.05, hair: '#cfd0cc'})
  figure(s, -0.4, 0.62, 0.33, '#c98a4b', {hair: '#33343c'})
  for (const [px, pz] of [
    [0.88, -0.05],
    [0.88, 0.85],
    [-0.12, 0.88]
  ] as const)
    thuja(s, px, pz, 0.62, v)
  shine(s, 0.1, 0.35, 1.4, '#ffc070', 0.8)
})

/** Ropucha 24: otwarta w nocy, w niedzielę i w trakcie remontu */
export const ropucha = odmiany(3, (s, v, random) => {
  const a = nth(['#2f8a4a', '#3f9a3f', '#24784f'], v)
  const y = lokal(s, random, {
    napis: 'ROPUCHA 24',
    mur: '#eef2e4',
    rama: a,
    litery: '#eaffd0',
    litera: 0.068,
    h: 0.56,
    towar: ['#f0bf2a', '#c9574b', '#5f9ac0', '#e8875a', '#7fb347'],
    bruk: '#bcb8ae'
  })
  const z = -0.12
  // Ropucha z miną kasjerki o 22.58
  const skora = nth(['#6fb548', '#7fbf4f', '#5fa85a'], v)
  s.as({season: 'odsniezany', gloss: 0.25}, q => {
    elipsy(
      q,
      [
        [y, 0, z - 0.02, 0.3, 0.2],
        [y + 0.08, 0, z, 0.36, 0.25],
        [y + 0.2, 0, z, 0.34, 0.24],
        [y + 0.3, 0, z - 0.02, 0.22, 0.17],
        [y + 0.33, 0, z - 0.02, 0.1, 0.08]
      ],
      [shade(skora, 0.85), skora, shade(skora, 1.05), shade(skora, 1.08)],
      14
    )
    elipsy(
      q,
      [
        [y, 0, z + 0.08, 0.2, 0.17],
        [y + 0.07, 0, z + 0.09, 0.24, 0.18],
        [y + 0.12, 0, z + 0.08, 0.2, 0.15]
      ],
      ['#dcebb0', '#e6f2c0'],
      12
    )
    for (const m of [-1, 1]) {
      q.ico(m * 0.16, y + 0.34, z + 0.08, 0.105, skora, {detail: 1})
      q.ico(m * 0.17, y + 0.35, z + 0.125, 0.078, '#ffffff', {detail: 1})
      q.box(m * 0.17, y + 0.315, z + 0.185, 0.04, 0.075, 0.03, '#1d2420')
      // Powieki opadają, bo druga zmiana
      q.box(m * 0.17, y + 0.375, z + 0.13, 0.17, 0.05, 0.16, shade(skora, 0.9), {taper: 0.7})
      q.ico(m * 0.31, y + 0.05, z + 0.17, 0.085, shade(skora, 0.92), {squash: 0.6, seed: 3})
      q.ico(m * 0.24, y + 0.23, z + 0.1, 0.02, shade(skora, 0.8)).ico(m * 0.09, y + 0.3, z + 0.12, 0.016, shade(skora, 0.8))
    }
    q.tube(
      Array.from({length: 7}, (_, i): Vec => [
        -0.18 + i * 0.06,
        y + 0.155 - sin((i / 6) * PI) * 0.025,
        z + 0.235 + sin((i / 6) * PI) * 0.03
      ]),
      0.012,
      '#2f5a30',
      {sides: 4}
    )
  })
  neon(s, q => {
    q.box(0, y + 0.03, 0.18, 0.86, 0.02, 0.02, '#b8ff8a')
  })
  // Hot dog w ręku i ktoś, kto zapomniał, po co przyszedł
  figure(s, -0.18, 0.34, 0.33, '#5a6070', {hair: '#33343c'})
  figure(s, 0.08, 0.4, 0.33, '#e8c15a')
  s.box(-0.36, 0, 0.28, 0.16, 0.24, 0.1, '#d8453a', {top: T.biel})
  glass(s, q => plate(q, wall(-0.36, 0.33, 0), 0, 0.04, 0.12, 0.17, '#a9d0da', 0.004, 1))
  bin(s, 0.42, 0.26, a)
  s.box(0.36, 0, 0.42, 0.12, 0.19, 0.012, a, {taperZ: 0.4})
  letters(s, wall(0.36, 0.428, 0), '-30%', 0, 0.12, 0.036, '#ffffff', {out: 0.002})
  return void shine(s, 0, 0.34, 1.3, '#b8ff9a', 0.9)
})

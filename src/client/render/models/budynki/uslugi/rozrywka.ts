import {Shape, shade, type Vec} from '../../../kit.ts'
import {
  ac,
  bench,
  bush,
  canopy,
  door,
  fenced,
  figure,
  flatRoof,
  gableRoof,
  globe,
  hedge,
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
  pool,
  shell,
  shine,
  sign,
  slab,
  spin,
  spread,
  T,
  thuja,
  wall,
  wallOf
} from '../../miasto/klocki.ts'
import {beam, stick, turned} from '../../tools.ts'
import {kepa, krag, odmiany, opona, palma, placek, szczapy} from '../czesci.ts'
import {czesc, elipsy, gwiazda, kolejka, lokal, moneta, nutka, obwarzanek, smuzka, wycinanka} from './klocki.ts'

// Rozrywka: im głośniej, tym większa rzecz na dachu. Front na +Z.

const {PI, cos, sin} = Math
const TAU = PI * 2

/** Karaoke: mikrofon na dachu ma lepszy słuch niż śpiewający */
export const karaoke = odmiany(3, (s, v, random) => {
  const [a, c] = nth(
    [
      ['#4a2f78', '#ff6ad0'],
      ['#1f3f6a', '#5fd8ff'],
      ['#6a1f3a', '#ffb04a']
    ] as const,
    v
  )
  const y = lokal(s, random, {
    napis: 'KARAOKE',
    mur: shade(a, 1.25),
    rama: a,
    litery: c,
    litera: 0.085,
    h: 0.58,
    d: 0.52,
    z: -0.19,
    towar: [c, '#f0bf2a', c, '#8affc0'],
    bruk: '#8f8a98',
    dach: '#5a5468'
  })
  const z = -0.2
  const m = czesc({gloss: 0.7})
  m.cylinder(0, 0, 0, 0.055, 0.5, '#2a2b33', {sides: 10, r2: 0.1})
    .cylinder(0, 0.5, 0, 0.125, 0.06, '#d9a93c', {sides: 10})
    .ico(0, 0.67, 0, 0.17, '#c3ccd8', {detail: 1})
  m.cylinder(0, 0.655, 0, 0.176, 0.035, '#8f9aa5', {sides: 12}).box(0, 0.3, 0.085, 0.03, 0.07, 0.03, c)
  s.add(turned(m, 0.25, 0, -0.5), -0.16, y, z)
  s.add(nutka(0.34, c), 0.22, y + 0.12, z, 0.1).add(nutka(0.26, '#ffd24a'), 0.34, y + 0.36, z + 0.05, -0.2)
  // Scena z reflektorem i publicznością, która już płaciła
  s.box(0.2, 0, 0.27, 0.46, 0.06, 0.28, '#6b4a33', {top: '#a8753f'})
  neon(s, q => {
    for (let i = 0; i < 6; i++) q.box(0 + i * 0.08, 0.02, 0.415, 0.03, 0.03, 0.012, i % 2 ? '#ffd24a' : c)
  })
  figure(s, 0.2, 0.26, 0.33, '#f0bf2a', {y: 0.06, hair: '#33343c'})
  stick(s, [0.26, 0.06, 0.31], [0.24, 0.27, 0.31], 0.008, '#2a2b33')
  s.ico(0.24, 0.285, 0.31, 0.02, '#c3ccd8')
  s.box(0.41, 0.06, 0.2, 0.07, 0.16, 0.08, '#23242b')
  krag(s, wall(0.41, 0.241, 0), 0, 0.11, 0.026, '#5a6070', 0.004)
  kolejka(s, -0.38, 0.34, 3, v, 0.13)
  figure(s, -0.22, 0.45, 0.28, '#6fa53c')
  shine(s, 0.2, 0.3, 0.9, c, 1)
  return void shine(s, -0.2, 0.35, 0.8, '#ffd24a', 0.5)
})

/** Escape room: cały budynek jest kłódką, a klucz leży na widoku */
export const escape = odmiany(3, (s, v, random) => {
  const c = nth(['#d9a02c', '#b8653a', '#8a94a0'], v)
  paving(s, 0, 0, 0.99, 0.99, 0.25, '#a8a196')
  const [w, d, h, z] = [0.78, 0.5, 0.78, -0.16]
  s.as({gloss: 0.6}, q => {
    q.bevel(0, 0, z, w, h, d, c, {r: 0.09, top: shade(c, 1.12), edge: shade(c, 1.18)})
    for (const y of [0.08, 0.64]) q.bevel(0, y, z, w + 0.03, 0.05, d + 0.03, shade(c, 0.8), {r: 0.09, bottom: true})
    // Pałąk
    obwarzanek(q, 0, h + 0.2, z, 0.25, 0.066, () => '#b9c2cc', 9, 8, PI)
    for (const x of [-0.25, 0.25]) q.cylinder(x, h - 0.02, z, 0.066, 0.22, '#b9c2cc', {sides: 8})
    for (const x of [-0.25, 0.25]) q.cylinder(x, h - 0.01, z, 0.095, 0.035, shade(c, 0.7), {sides: 10})
  })
  // Dziurka od klucza to drzwi
  const f = wall(0, z + d / 2, 0)
  krag(s, f, 0, 0.43, 0.13, '#23242b', 0.004, 0, 14)
  s.quad(on(f, -0.15, 0, 0.004), on(f, 0.15, 0, 0.004), on(f, 0.075, 0.4, 0.004), on(f, -0.075, 0.4, 0.004), '#23242b')
  s.as({season: 'czysty', neon: 0.4}, q => {
    krag(q, f, 0, 0.43, 0.095, '#ffcf6a', 0.008, 1, 14)
    q.quad(on(f, -0.105, 0, 0.008), on(f, 0.105, 0, 0.008), on(f, 0.05, 0.4, 0.008), on(f, -0.05, 0.4, 0.008), '#ffcf6a', 1)
    letters(q, f, '?', 0, 0.44, 0.12, '#8a3a1f', {out: 0.012, bold: 1.6})
  })
  // Kraty, a za nimi ktoś z kartką
  for (const k of [1, 3] as const) {
    const q = wallOf(0, z, w, d, k)
    pane(s, q, 0, 0.3, 0.2, 0.18, random, {frame: '#4a4f58', lit: 1})
    for (const a of [-0.06, 0, 0.06]) slab(s, q, a, 0.29, 0.014, 0.2, 0.012, '#33343c', {from: 0.02})
  }
  sign(s, f, 'ESCAPE', 0, 0.72, 0.075, '#33343c', '#ffd27a', {neon: 1, deep: 0.03, wide: 0.52})
  // Klucz przed wejściem, zegar odlicza
  const k = czesc({gloss: 0.7})
  obwarzanek(k, 0, 0, 0, 0.075, 0.024, () => '#f3bb34', 10, 5)
  k.box(0.2, -0.02, 0, 0.26, 0.04, 0.04, '#f3bb34', {bottom: true})
    .box(0.28, -0.09, 0, 0.03, 0.08, 0.035, '#f3bb34', {bottom: true})
    .box(0.33, -0.075, 0, 0.026, 0.06, 0.035, '#f3bb34', {bottom: true})
  s.add(turned(k, -PI / 2 + 0.12), 0.18, 0.05, 0.36, 0.35)
  figure(s, -0.24, 0.3, 0.33, '#c9574b', {hair: '#c98a3f'})
  figure(s, -0.38, 0.36, 0.33, '#5f9ac0')
  for (const x of [-0.44, 0.44]) bush(s, x, 0.08, 0.055, v)
  neon(s, q => {
    q.box(0.43, 0.34, 0.2, 0.15, 0.08, 0.03, '#23242b', {bottom: true})
    letters(q, wall(0.43, 0.216, 0), '00:07', 0, 0.38, 0.045, '#ff5a4a', {out: 0.002})
  })
  s.box(0.43, 0, 0.2, 0.02, 0.34, 0.02, T.stal)
  return void shine(s, 0, 0.25, 1, '#ffcf6a', 0.9)
})

/** Salon gier: automat wielkości kamienicy, wrzuca się całą wypłatę */
export const salongier = odmiany(3, (s, v) => {
  const [a, b] = nth(
    [
      ['#3a3fa0', '#ff4fa0'],
      ['#1f7a6a', '#ffd24a'],
      ['#8a2f6a', '#5fd8ff']
    ] as const,
    v
  )
  paving(s, 0, 0, 0.99, 0.99, 0.2, '#8a8694')
  // Profil automatu w płaszczyźnie boku, wyciągnięty na szerokość
  const profil: [number, number][] = [
    [0.24, 0],
    [0.24, 0.4],
    [0.36, 0.47],
    [0.34, 0.53],
    [0.12, 0.6],
    [0.02, 1.02],
    [0.16, 1.06],
    [0.16, 1.24],
    [-0.38, 1.24],
    [-0.42, 0]
  ]
  const [w, z0] = [0.72, 0]
  for (const m of [-1, 1]) {
    const bok = wycinanka(
      profil.map(([z, y]) => [z, y] as [number, number]),
      0.05,
      a,
      b,
      {gloss: 0.3}
    )
    s.add(turned(bok, 0, -PI / 2), m * (w / 2 + 0.02), 0, z0)
  }
  const pas = (i: number, color: string, glow = 0): void => {
    const [p, q] = [profil[i]!, profil[i + 1]!]
    s.quad([-w / 2, p[1], p[0]], [w / 2, p[1], p[0]], [w / 2, q[1], q[0]], [-w / 2, q[1], q[0]], color, glow)
  }
  pas(0, '#2a2b38')
  pas(1, '#33343f')
  pas(2, '#33343f')
  pas(3, '#3f4150')
  pas(4, '#1b1c26')
  pas(5, '#2a2b38')
  pas(6, a)
  s.quad([-w / 2, 1.24, 0.16], [w / 2, 1.24, 0.16], [w / 2, 1.24, -0.38], [-w / 2, 1.24, -0.38], shade(a, 1.15))
  s.quad([w / 2, 0, -0.42], [-w / 2, 0, -0.42], [-w / 2, 1.24, -0.38], [w / 2, 1.24, -0.38], shade(a, 0.8))
  // Ekran z kosmitami
  const ekran = (x: number, k: number, r: number, h: number, c: string, out = 0.012): void => {
    const p = (t: number, dx: number): Vec => [x + dx, 0.6 + t * 0.42, 0.12 - t * 0.1 + out]
    s.quad(p(k, -r), p(k, r), p(k + h, r), p(k + h, -r), c, 1)
  }
  s.as({season: 'czysty', neon: 0.8}, () => {
    ekran(0, 0.06, 0.31, 0.88, '#141a3a')
    const wzor = ['0110', '1111', '1011', '0101']
    for (const [i, [x, k]] of (
      [
        [-0.2, 0.66],
        [0, 0.66],
        [0.2, 0.66],
        [-0.1, 0.42]
      ] as const
    ).entries())
      for (const [r, line] of wzor.entries())
        for (let c = 0; c < 4; c++)
          if (line[c] === '1')
            ekran(x - 0.045 + c * 0.03, k + 0.2 - r * 0.062, 0.0145, 0.058, nth([b, '#8affa0', '#ffd24a', '#ff7a5a'], i), 0.016)
    ekran(0.02, 0.12, 0.06, 0.05, '#ffffff', 0.016)
    ekran(0.02, 0.17, 0.02, 0.05, '#ffffff', 0.016)
    ekran(0.02, 0.27, 0.006, 0.09, '#ff5a5a', 0.016)
  })
  // Pulpit: drążek i guziki
  s.cylinder(-0.2, 0.56, 0.22, 0.05, 0.03, '#1b1c26', {sides: 8})
  stick(s, [-0.2, 0.58, 0.22], [-0.23, 0.72, 0.21], 0.018, '#c3ccd8')
  s.as({gloss: 0.7}, q => q.ico(-0.23, 0.74, 0.21, 0.055, '#e0352a', {detail: 1}))
  neon(
    s,
    q => {
      for (const [i, x] of [0.02, 0.13, 0.24].entries())
        q.cylinder(x, 0.555 + (i % 2) * 0.012, 0.24 - (i % 2) * 0.05, 0.036, 0.03, nth(['#ffd24a', '#5fe08a', '#ff6a5a'], i), {sides: 8})
    },
    0.5
  )
  sign(s, wall(0, 0.16, 0), 'GRY', 0, 1.15, 0.13, null, '#fff3c8', {neon: 1})
  neon(s, q => {
    for (let i = 0; i < 9; i++)
      for (const y of [1.055, 1.225]) q.box(-0.32 + i * 0.08, y, 0.17, 0.024, 0.02, 0.02, i % 2 ? b : '#ffd24a', {bottom: true})
  })
  // Wrzutnik na żetony to drzwi
  const f = wall(0, 0.24, 0)
  door(s, f, 0.14, '#4a4c5c', {wide: 0.17, h: 0.35, frame: b, step: false})
  slab(s, f, -0.15, 0.05, 0.2, 0.26, 0.015, '#4a4c5c')
  neon(s, q => {
    for (const x of [-0.2, -0.1]) plate(q, f, x, 0.2, 0.055, 0.07, b, 0.019)
    for (const x of [-0.2, -0.1]) plate(q, f, x, 0.215, 0.008, 0.04, '#23242b', 0.021)
  })
  kolejka(s, -0.32, 0.4, 2, v + 2, 0.17)
  figure(s, 0.36, 0.42, 0.27, '#f0bf2a')
  s.add(turned(moneta(0.07, 'ZŁ'), 0, 0.4), 0.06, 0.07, 0.42)
  shine(s, 0, 0.3, 1.2, b, 1)
})

/** Bania: beczka z piecem, balia z parą i brzozowe witki */
export const bania = odmiany(3, (s, v) => {
  const c = nth(['#b9834a', '#a06a3c', '#c99a62'], v)
  lawn(s, 0, 0, 0.99, 0.99, '#83a74a')
  placek(s, 0.05, 0.28, 0.32, '#cdb98f', v + 3)
  // Beczka na kozłach, front do +Z
  const [x, y, z, r, l] = [-0.13, 0.33, -0.14, 0.31, 0.6]
  const n = 14
  const at = (i: number, k: number): Vec => [x + cos((i / n) * TAU) * r, y + sin((i / n) * TAU) * r, z + k]
  for (let i = 0; i < n; i++) s.quad(at(i, l / 2), at(i, -l / 2), at(i + 1, -l / 2), at(i + 1, l / 2), shade(c, i % 2 ? 0.94 : 1.06))
  for (const k of [-0.2, 0.2]) s.barrel(x, y, z + k, r + 0.012, 0.035, '#4b4f58', {along: 'z', sides: n})
  for (const k of [-0.2, 0.2]) s.box(x, 0, z + k, 0.44, 0.1, 0.05, T.drewnoC)
  const f = wall(x, z + l / 2 - 0.03, 0)
  krag(s, f, 0, y, r - 0.012, shade(c, 1.15), 0, 0, n)
  krag(s, wall(x, z - l / 2 + 0.03, PI), 0, y, r - 0.012, shade(c, 0.9), 0, 0, n)
  // Szklane drzwi i ławka w progu
  s.as({season: 'czysty', gloss: 0.8}, q => plate(q, f, 0, 0.13, 0.19, 0.38, '#ffb870', 0.012, 1))
  for (const a of [-0.1, 0.1]) plate(s, f, a, 0.12, 0.02, 0.4, T.drewnoC, 0.016)
  plate(s, f, 0, 0.5, 0.22, 0.02, T.drewnoC, 0.016)
  s.box(x, 0, z + l / 2 + 0.07, 0.24, 0.06, 0.12, T.drewno).box(x, 0.06, z + l / 2 + 0.03, 0.24, 0.05, 0.05, T.drewno)
  s.cylinder(x + 0.02, y + r - 0.03, z - 0.17, 0.038, 0.24, '#33343c', {sides: 7}).cylinder(
    x + 0.02,
    y + r + 0.21,
    z - 0.17,
    0.06,
    0.03,
    '#33343c',
    {sides: 7, r2: 0.02}
  )
  smuzka(s, x + 0.02, y + r + 0.26, z - 0.17, 0.32, '#ffffff', 0.03)
  // Balia z gorącą wodą i dwiema głowami
  const [bx, bz] = [0.29, 0.2]
  s.lathe(
    bx,
    0,
    bz,
    [
      [0.17, 0],
      [0.185, 0.17],
      [0.16, 0.17],
      [0.155, 0.13]
    ],
    [T.drewno, T.drewnoJ, T.drewno],
    12
  )
  for (const k of [0.04, 0.12]) s.cylinder(bx, k, bz, 0.187, 0.014, '#4b4f58', {sides: 12})
  s.as({gloss: 1, season: 'czysty'}, q => q.cylinder(bx, 0.12, bz, 0.158, 0.02, '#5fc0d8', {sides: 12, top: '#7fd4e4'}))
  for (const [px, pz, h] of [
    [bx - 0.07, bz - 0.04, '#c98a3f'],
    [bx + 0.07, bz + 0.03, '#33343c']
  ] as const)
    figure(s, px, pz, 0.26, '#e8b48a', {y: 0.03, hair: h})
  smuzka(s, bx, 0.24, bz - 0.09, 0.24, '#ffffff', 0.024)
  smuzka(s, bx + 0.1, 0.2, bz - 0.02, 0.18, '#ffffff', 0.02)
  // Przerębel: ktoś tam musi wejść pierwszy
  s.as({season: 'czysty', gloss: 0.8}, q => {
    q.cylinder(0.31, 0.005, -0.27, 0.15, 0.03, '#e6f3f8', {sides: 9})
    q.cylinder(0.31, 0.03, -0.27, 0.085, 0.008, '#2f6f96', {sides: 8, top: '#2f6f96'})
  })
  s.box(0.31, 0.03, -0.16, 0.05, 0.13, 0.014, T.drewnoJ)
  figure(s, 0.14, -0.2, 0.33, '#e8b48a', {hair: '#f7f5ee'})
  szczapy(s, -0.4, 0.33, 0.2, 0.1)
  sign(s, wall(-0.16, 0.42, 0), 'BANIA', 0, 0.2, 0.06, T.drewno, '#fff1c9', {deep: 0.02})
  for (const m of [-0.12, 0.12]) s.box(-0.16 + m, 0, 0.41, 0.018, 0.17, 0.018, T.drewnoC)
  for (const [px, pz, h] of [
    [-0.42, -0.4, 0.62],
    [0.05, -0.43, 0.7]
  ] as const) {
    s.cylinder(px, 0, pz, 0.022, h * 0.6, '#ece8de', {sides: 5})
    kepa(s, px, h * 0.72, pz, h * 0.22, v)
  }
  return void shine(s, -0.1, 0.22, 0.9, '#ffb060', 0.9)
})

/** Studio nagrań: dom w słuchawkach, żeby nie słyszał sąsiadów */
export const nagrania = odmiany(3, (s, v, random) => {
  const [mur, a] = nth(
    [
      ['#33343e', '#e0352a'],
      ['#e8dcc4', '#2f6fa8'],
      ['#a5563f', '#f0b41c']
    ] as const,
    v
  )
  paving(s, 0, 0, 0.99, 0.99, 0.25, '#b0aba0')
  const [w, d, h, z] = [0.6, 0.6, 1.1, -0.12]
  shell(s, 0, 0, z, w, h, d, mur)
  const f = wallOf(0, z, w, d, 0)
  door(s, f, 0.15, a, {wide: 0.19, h: 0.41, frame: '#23242b', step: false})
  neon(s, q => slab(q, f, 0.15, 0.45, 0.17, 0.05, 0.03, '#ff4a3a'))
  letters(s, f, 'REC', 0.15, 0.475, 0.035, '#ffffff', {out: 0.034})
  // Reżyserka na parterze: suwaki świecą przez szybę
  s.as({season: 'czysty', gloss: 0.7}, q => plate(q, f, -0.12, 0.13, 0.26, 0.25, '#3a4a6a', 0.012, 0.6))
  neon(s, q => {
    for (let i = 0; i < 8; i++)
      plate(q, f, -0.225 + i * 0.03, 0.15, 0.018, 0.04 + ((i * 5 + v) % 6) * 0.026, i % 3 ? '#6dff8a' : '#ffd24a', 0.016)
  })
  panes(s, f, [0], [0.64], 0.42, 0.24, random, {frame: a, bars: [3, 0], lit: 1})
  for (const k of [2] as const) panes(s, wallOf(0, z, w, d, k), [-0.14, 0.14], [0.2, 0.68], 0.15, 0.2, random, {frame: '#23242b'})
  flatRoof(s, 0, h, z, w, d, '#23242b', {h: 0.05})
  // Słuchawki
  s.as({season: 'odsniezany', gloss: 0.5}, q => {
    for (const m of [-1, 1]) {
      q.barrel(m * (w / 2 + 0.05), 0.74, z, 0.215, 0.1, '#23242b', {along: 'x', sides: 14, cap: '#2f303a'})
      q.barrel(m * (w / 2 + 0.115), 0.74, z, 0.15, 0.045, a, {along: 'x', sides: 14, cap: shade(a, 1.15)})
    }
    obwarzanek(q, 0, 0.9, z, 0.39, 0.05, (_, j) => (j > 1 && j < 5 ? a : '#23242b'), 12, 7, PI)
    q.tube(
      [
        [-0.36, 0.55, z],
        [-0.41, 0.2, 0.06],
        [-0.4, 0.015, 0.2],
        [-0.2, 0.015, 0.32],
        [-0.02, 0.015, 0.36]
      ],
      0.014,
      '#23242b',
      {sides: 4}
    )
  })
  // Winyl na dachu kręci się w kółko, jak radio latem
  const winyl = czesc({gloss: 0.7})
  winyl
    .cylinder(0, 0, 0, 0.22, 0.02, '#1b1c22', {sides: 18})
    .cylinder(0, 0.02, 0, 0.08, 0.006, a, {sides: 12})
    .box(0.05, 0.026, 0, 0.03, 0.003, 0.02, '#ffffff')
    .box(0, 0.026, 0, 0.014, 0.02, 0.014, '#c3ccd8')
  for (const r of [0.12, 0.17]) winyl.cylinder(0, 0.0205, 0, r, 0.0005, '#1b1c22', {sides: 16, top: r > 0.15 ? '#33343e' : '#26272f'})
  spin(s, {shape: winyl, x: 0, y: h + 0.06, z, axis: 'y', spins: 33})
  sign(s, wall(-0.02, 0.36, 0.12), 'CISZA', 0, 0.07, 0.05, a, '#ffffff', {neon: 0.6, deep: 0.02})
  figure(s, 0.27, 0.32, 0.33, '#8c6bb8', {hair: '#33343c'})
  s.box(0.38, 0, 0.32, 0.075, 0.27, 0.045, '#23242b', {taper: 0.45})
  figure(s, -0.36, 0.38, 0.33, '#f0bf2a')
  thuja(s, 0.43, -0.38, 0.35, v)
  thuja(s, -0.43, -0.38, 0.35, v)
  return void shine(s, 0, 0.3, 1, '#ffb0a0', 0.8)
})

/** Hala z witryną: siłownia, kręgle i dyskoteka różnią się tym, co na dachu i przed wejściem */
function hala(
  s: Shape,
  random: () => number,
  mur: string,
  a: string,
  h: number,
  o: {z?: number; d?: number; w?: number; dach?: string} = {}
): {z: number; w: number; d: number} {
  const {z = -0.4, d = 1.1, w = 1.8, dach} = o
  shell(s, 0, 0, z, w, h, d, mur, shade(mur, 0.93))
  for (const k of [1, 3] as const) panes(s, wallOf(0, z, w, d, k), spread(3, d - 0.1), [0.22], 0.22, 0.34, random, {frame: a})
  door(s, wallOf(0, z, w, d, 2), 0.4, a, {pane: false})
  flatRoof(s, 0, h, z, w, d, a, {h: 0.09, ...(dach && {floor: dach})})
  return {z, w, d}
}

/** Siłownia: sztanga na dachu i ławka dla tych, co przyszli tylko popatrzeć */
export const silownia = odmiany(2, (s, v, random) => {
  const a = v ? '#2f6fa8' : '#e0522a'
  paving(s, 0, 0, 1.99, 1.99, 0.33, '#b3aea3')
  const {z, w, d} = hala(s, random, v ? '#d9dcdc' : '#e4dccb', a, 0.85)
  const f = wallOf(0, z, w, d, 0)
  // Szyba przez całą ścianę, za nią bieżnie
  s.as({season: 'czysty', gloss: 0.6}, q => plate(q, f, -0.2, 0.08, 1.24, 0.46, '#8fb8c4', 0.012, 1))
  for (let i = 0; i <= 5; i++) plate(s, f, -0.82 + i * 0.248, 0.06, 0.022, 0.5, a, 0.018)
  s.as({season: 'czysty'}, q => {
    for (let i = 0; i < 5; i++) {
      const x = -0.695 + i * 0.248
      plate(q, f, x, 0.1, 0.05, 0.13, '#33343c', 0.0145)
      plate(q, f, x, 0.22, 0.075, 0.12, nth(['#d8453a', '#f0bf2a', '#6fa53c', '#8c6bb8', '#3f9fc7'], i + v), 0.0145)
      plate(q, f, x, 0.34, 0.05, 0.06, '#e8b48a', 0.0145)
    }
  })
  door(s, f, 0.64, a, {wide: 0.26, h: 0.46, frame: '#23242b', step: false})
  sign(s, f, 'SIŁOWNIA', 0, 0.71, 0.15, '#23242b', '#ffffff', {neon: 1, wide: w - 0.06, deep: 0.04, pad: 0.03})
  // Sztanga: trzyma ją ręka, która nie opuszcza dnia nóg
  const y = 0.95
  s.as({season: 'odsniezany', gloss: 0.45}, q => {
    const [by, bz] = [y + 0.36, z - 0.04]
    q.tube(
      [
        [-0.78, by - 0.05, bz],
        [-0.4, by, bz],
        [0, by + 0.02, bz],
        [0.4, by, bz],
        [0.78, by - 0.05, bz]
      ],
      0.032,
      '#c3ccd8',
      {sides: 6}
    )
    for (const m of [-1, 1])
      for (const [k, r, t, c] of [
        [0.48, 0.34, 0.09, '#23242b'],
        [0.58, 0.29, 0.07, a],
        [0.655, 0.21, 0.06, '#f0bf2a']
      ] as const) {
        q.barrel(m * k, by - 0.01 - k * 0.03, bz, r, t, c, {along: 'x', sides: 14, cap: shade(c, 1.1)})
      }
    // Dłonie i przedramiona z dachu
    for (const x of [-0.17, 0.17]) {
      q.tube(
        [
          [x * 1.5, y - 0.08, bz + 0.05],
          [x * 1.3, y + 0.12, bz + 0.04],
          [x, by - 0.05, bz + 0.01]
        ],
        0.1,
        '#e8b48a',
        {sides: 8, r2: 0.06}
      )
      q.bevel(x, by - 0.08, bz, 0.15, 0.15, 0.15, '#e8b48a', {r: 0.04, bottom: true})
      for (let i = 0; i < 4; i++) q.box(x - 0.052 + i * 0.035, by - 0.055, bz + 0.078, 0.029, 0.1, 0.02, '#dda578', {bottom: true})
      q.cylinder(x * 1.4, y + 0.02, bz + 0.05, 0.106, 0.06, a, {sides: 8})
    }
  })
  // Podwórko dla drążków
  patch(s, -0.5, 0.6, 0.86, 0.6, '#c9784a', 2)
  for (const x of [-0.8, -0.5, -0.2]) s.box(x, 0, 0.62, 0.024, 0.62, 0.024, '#3f434d')
  for (const x of [-0.65, -0.35]) s.box(x, x < -0.5 ? 0.6 : 0.5, 0.62, 0.3, 0.018, 0.018, '#c3ccd8', {bottom: true})
  figure(s, -0.65, 0.62, 0.33, '#d8453a', {y: 0.2, hair: '#33343c'})
  for (const m of [-0.05, 0.05]) stick(s, [-0.65 + m, 0.42, 0.62], [-0.65 + m * 1.3, 0.61, 0.62], 0.012, '#e8b48a')
  // Ktoś podnosi, ktoś liczy, ktoś robi zdjęcie
  figure(s, 0.2, 0.52, 0.35, a, {hair: '#c98a3f'})
  s.barrel(0.2, 0.41, 0.52, 0.012, 0.5, '#c3ccd8', {sides: 5})
  for (const m of [-1, 1])
    s.barrel(0.2 + m * 0.22, 0.41, 0.52, 0.085, 0.04, '#23242b', {sides: 10}).barrel(0.2 + m * 0.18, 0.41, 0.52, 0.06, 0.03, '#f0bf2a', {
      sides: 10
    })
  for (const m of [-0.07, 0.07]) stick(s, [0.2 + m, 0.24, 0.52], [0.2 + m * 1.4, 0.41, 0.52], 0.014, '#e8b48a')
  figure(s, 0.56, 0.62, 0.33, '#8c6bb8')
  bench(s, 0.62, 0.82, 0, a)
  figure(s, 0.68, 0.83, 0.26, '#6fa53c', {y: 0.05, hair: '#cfd0cc'})
  for (const [x, k] of [
    [-0.1, 0.84],
    [0.02, 0.84]
  ] as const)
    s.ico(x, 0.05, k, 0.055, '#23242b', {detail: 1}).box(x, 0.09, k, 0.05, 0.035, 0.018, '#c3ccd8')
  for (const x of [-0.93, 0.93]) thuja(s, x, 0.3, 0.45, v)
  shine(s, 0, 0.4, 1.6, '#dff2ff', 1)
})

/** Kręgielnia: trzy kręgle na dachu i kula, która za chwilę wszystko zmieni */
export const kregielnia = odmiany(2, (s, v, random) => {
  const [a, c] = v ? ['#5a2f7a', '#8affc0'] : ['#1f3f7a', '#ff8a4a']
  paving(s, 0, 0, 1.99, 1.99, 0.33, '#aaa59c')
  const {z, w, d} = hala(s, random, v ? '#e4dce8' : '#e8e0d0', a, 0.75)
  const f = wallOf(0, z, w, d, 0)
  s.as({season: 'czysty', gloss: 0.6}, q => plate(q, f, -0.36, 0.1, 0.84, 0.36, '#ffcf8a', 0.012, 1))
  for (const x of [-0.78, -0.57, -0.36, -0.15, 0.06]) plate(s, f, x, 0.08, 0.022, 0.4, a, 0.018)
  s.as({season: 'czysty'}, q => {
    for (let i = 0; i < 4; i++) plate(q, f, -0.675 + i * 0.21, 0.11, 0.05, 0.13, '#f7f5ee', 0.0145, 0.5)
  })
  door(s, f, 0.3, a, {wide: 0.28, h: 0.45, frame: c, step: false})
  canopy(s, f, 0.3, 0.5, 0.5, 0.2, a)
  pane(s, f, 0.68, 0.14, 0.24, 0.3, random, {frame: a, lit: 1})
  sign(s, f, 'KRĘGLE', 0, 0.635, 0.12, a, '#fff6da', {neon: 1, wide: w - 0.1, deep: 0.03, pad: 0.02})
  const y = 0.78
  // Tor na dachu
  s.box(0, y, z + 0.02, 1.6, 0.02, 0.72, '#d9a564')
  for (let i = 0; i < 5; i++) s.box(0, y + 0.02, z - 0.27 + i * 0.145, 1.6, 0.003, 0.012, '#b98040')
  const kregiel = czesc({gloss: 0.6})
  kregiel.lathe(
    0,
    0,
    0,
    [
      [0.07, 0],
      [0.13, 0.12],
      [0.15, 0.24],
      [0.12, 0.37],
      [0.065, 0.48],
      [0.06, 0.55],
      [0.085, 0.62],
      [0.08, 0.69],
      [0.04, 0.74],
      [0, 0.75]
    ],
    ['#f7f5ee', '#ffffff', '#ffffff', '#f7f5ee', '#d8342a', '#f7f5ee', '#ffffff', '#ffffff', '#f7f5ee'],
    12
  )
  kregiel.cylinder(0, 0.42, 0, 0.1, 0.03, '#d8342a', {sides: 12, r2: 0.085})
  s.add(kregiel, 0.3, y + 0.02, z - 0.16)
    .add(kregiel, 0.55, y + 0.02, z + 0.02)
    .add(turned(kregiel, 0, 0, -0.42), 0.36, y + 0.04, z + 0.18, 0, 0.98)
  s.as({gloss: 0.9, season: 'odsniezany'}, q => {
    q.ico(-0.34, y + 0.27, z + 0.04, 0.25, v ? '#d83a6a' : '#23242b', {detail: 1})
    for (const [x, py] of [
      [-0.27, 0.43],
      [-0.18, 0.4],
      [-0.23, 0.33]
    ] as const)
      q.ico(x, y + py, z + 0.04 + 0.19, 0.03, '#8fb6c4')
  })
  for (const k of [-0.1, 0.02, 0.14]) s.box(-0.72, y + 0.18 + k * 0.6, z + k, 0.2, 0.012, 0.012, '#ffffff', {bottom: true})
  for (const [i, x] of [-0.55, 0.05].entries()) parked(s, x, 0.72, PI / 2, i * 2 + v)
  kolejka(s, 0.38, 0.38, 3, v + 1, 0.16)
  // Buty ustawione parami, numer 44 dla wszystkich
  s.box(0.72, 0, 0.72, 0.3, 0.16, 0.12, T.drewno)
  for (let i = 0; i < 3; i++)
    for (const m of [-0.02, 0.02]) s.box(0.63 + i * 0.09 + m, 0.16, 0.72, 0.03, 0.03, 0.08, m > 0 ? '#d8342a' : '#2f6fa8')
  for (const x of [-0.92, 0.92]) globe(s, x, 0.25, 0.5)
  shine(s, 0.1, 0.4, 1.6, '#ffd8a0', 1)
})

/** Dyskoteka: kula z lusterek większa od parkietu */
export const dyskoteka = odmiany(2, (s, v, random) => {
  const [a, c, e] = v ? ['#1f2f5a', '#5fe8ff', '#ff5ac8'] : ['#3a1f4a', '#ff5ac8', '#ffd24a']
  paving(s, 0, 0, 1.99, 1.99, 0.33, '#7f7a8a')
  const {z, w, d} = hala(s, random, shade(a, 1.3), a, 0.95, {dach: '#4a4458'})
  const f = wallOf(0, z, w, d, 0)
  neon(s, q => {
    // Ukośne neony na fasadzie
    for (let i = 0; i < 6; i++)
      for (const m of [-1, 1]) {
        const x = m * (0.38 + i * 0.085)
        q.quad(
          on(f, x - 0.012, 0.08, 0.01),
          on(f, x + 0.012, 0.08, 0.01),
          on(f, x + 0.012 - m * 0.1, 0.62, 0.01),
          on(f, x - 0.012 - m * 0.1, 0.62, 0.01),
          nth([c, e, '#8a7aff'], i)
        )
      }
    for (let i = 0; i < 19; i++) q.box(-0.86 + i * 0.0956, 1.0, z + d / 2 + 0.02, 0.03, 0.03, 0.02, i % 2 ? c : e)
  })
  door(s, f, 0, '#1b1c26', {wide: 0.34, h: 0.5, frame: '#d9a93c', step: false})
  sign(s, f, 'DISCO', 0, 0.76, 0.19, '#1b1c26', c, {neon: 1, deep: 0.05, wide: 1.1})
  // Kula na maszcie
  const y = 1.0
  s.cylinder(0, y, z, 0.2, 0.08, '#2a2b38', {sides: 10}).cylinder(0, y + 0.08, z, 0.05, 0.2, '#8f9aa5', {sides: 8})
  const kula = czesc({gloss: 1})
  const [n, m, r] = [14, 8, 0.42]
  const p = (i: number, k: number): Vec => {
    const [t, u] = [(i / n) * TAU, -PI / 2 + (k / m) * PI]
    return [cos(t) * cos(u) * r, sin(u) * r, -sin(t) * cos(u) * r]
  }
  for (let k = 0; k < m; k++)
    for (let i = 0; i < n; i++) {
      const q = (i * 7 + k * 11) % 9
      kula.look({season: 'odsniezany', gloss: 1, neon: q === 0 || q === 4 ? 0.9 : 0.12})
      kula.quad(
        p(i, k),
        p(i + 1, k),
        p(i + 1, k + 1),
        p(i, k + 1),
        q === 0 ? c : q === 4 ? e : nth(['#dfe8f0', '#b9c8d8', '#f4f8fc', '#a3b4c8'], q)
      )
    }
  spin(s, {shape: kula, x: 0, y: y + 0.62, z, axis: 'y', spins: 25})
  // Reflektory
  for (const [x, t] of [
    [-0.7, 0.5],
    [0.7, -0.5]
  ] as const) {
    s.box(x, y, z + 0.3, 0.1, 0.1, 0.1, '#23242b')
    neon(s, q => beam(q, [x, y + 0.1, z + 0.3], [x + t * 0.4, y + 0.6, z + 0.2], 0.03, 0.03, x < 0 ? c : e, {tip: 3}), 0.5)
  }
  ac(s, -0.5, y, z - 0.35, 0.22)
  ac(s, 0.5, y, z - 0.35, 0.22)
  // Parkiet pod gołym niebem
  neon(
    s,
    q => {
      for (let i = 0; i < 5; i++)
        for (let k = 0; k < 3; k++)
          q.box(
            -0.72 + i * 0.16,
            0.005,
            0.44 + k * 0.16,
            0.148,
            0.03,
            0.148,
            nth([c, '#8a7aff', e, '#5fe08a', '#ff8a4a'], i * 2 + k * 3 + v)
          )
    },
    0.45
  )
  for (const [i, [x, k]] of (
    [
      [-0.62, 0.5],
      [-0.4, 0.62],
      [-0.22, 0.46],
      [-0.56, 0.78],
      [-0.16, 0.74]
    ] as const
  ).entries()) {
    const kolor = nth(['#f0bf2a', '#ef8fa6', '#f7f3ea', '#6fa53c', '#e8875a'], i + v)
    figure(s, x, k, 0.33, kolor, {y: 0.035, hair: nth(['#33343c', '#c98a3f'], i)})
    stick(s, [x + 0.05, 0.27, k], [x + 0.09, 0.42, k + 0.02], 0.014, kolor)
  }
  // Selekcja: bramkarz, sznur i dres
  figure(s, 0.24, 0.24, 0.4, '#23242b', {hair: '#23242b'})
  for (const x of [0.36, 0.6, 0.84]) s.cylinder(x, 0, 0.42, 0.016, 0.15, '#d9a93c', {sides: 6}).ico(x, 0.16, 0.42, 0.024, '#d9a93c')
  for (const x of [0.36, 0.6])
    s.tube(
      [
        [x, 0.14, 0.42],
        [x + 0.12, 0.09, 0.42],
        [x + 0.24, 0.14, 0.42]
      ],
      0.012,
      '#c0283a',
      {sides: 4}
    )
  kolejka(s, 0.42, 0.54, 4, v + 2)
  parked(s, 0.62, 0.8, PI / 2, 8)
  shine(s, 0, 0.3, 1.4, c, 1)
  shine(s, -0.5, 0.65, 1.2, e, 0.9)
})

/** Minigolf: wiatrak zasłania dołek dokładnie wtedy, kiedy trzeba */
export const minigolf = odmiany(2, (s, v) => {
  lawn(s, 0, 0, 1.99, 1.99, '#7fa844')
  const filc = '#3f9a5a'
  const tor = (x: number, z: number, w: number, d: number): void => {
    s.box(x, 0, z, w + 0.06, 0.05, d + 0.06, '#e9e2d0').box(x, 0.0, z, w, 0.053, d, filc)
  }
  const dolek = (x: number, z: number, n: string, c: string): void => {
    s.as({season: 'czysty'}, q => q.cylinder(x, 0.053, z, 0.034, 0.003, '#1b2a1f', {sides: 8, top: '#1b2a1f'}))
    s.box(x, 0.053, z, 0.012, 0.42, 0.012, '#f7f5ee')
    s.tri([x, 0.46, z], [x + 0.17, 0.4, z], [x, 0.34, z], c).tri([x, 0.34, z], [x + 0.17, 0.4, z], [x, 0.46, z], c)
    letters(s, wall(x + 0.055, z, 0), n, 0, 0.4, 0.05, '#ffffff', {out: 0.004})
  }
  // Tor pierwszy z wiatrakiem
  tor(-0.55, 0.05, 0.4, 1.5)
  dolek(-0.55, -0.58, '1', '#d8342a')
  s.box(-0.65, 0.05, 0.05, 0.1, 0.16, 0.3, '#f2eee4').box(-0.45, 0.05, 0.05, 0.1, 0.16, 0.3, '#f2eee4')
  s.cylinder(-0.55, 0.2, 0.05, 0.2, 0.5, v ? '#e8c15a' : '#f2eee4', {sides: 8, r2: 0.13, turn: PI / 8})
  s.cylinder(-0.55, 0.18, 0.05, 0.215, 0.04, '#d8342a', {sides: 8, turn: PI / 8}).cylinder(-0.55, 0.7, 0.05, 0.17, 0.2, '#c0392c', {
    sides: 8,
    r2: 0,
    turn: PI / 8
  })
  plate(s, wall(-0.55, 0.05 + 0.165, 0), 0, 0.34, 0.08, 0.12, '#5a7f98', 0.008)
  const skrzydla = czesc()
  for (let i = 0; i < 4; i++) {
    const t = (i / 4) * TAU + 0.4
    skrzydla.add(
      turned(
        new Shape()
          .look({season: 'odsniezany'})
          .box(0, 0.03, 0, 0.022, 0.4, 0.022, '#6b4a33')
          .box(0.05, 0.12, 0, 0.09, 0.3, 0.01, i % 2 ? '#d8342a' : '#f7f5ee', {bottom: true}),
        0,
        0,
        t
      )
    )
  }
  skrzydla.barrel(0, 0, 0, 0.035, 0.05, '#6b4a33', {along: 'z', sides: 7})
  spin(s, {shape: skrzydla, x: -0.55, y: 0.62, z: 0.23, axis: 'z', spins: -50})
  // Tor drugi: pętla i zakręt
  tor(0.12, -0.5, 0.36, 0.9)
  tor(0.42, -0.79, 0.9, 0.32)
  dolek(0.74, -0.79, '2', '#2f6fa8')
  const petla = Array.from({length: 15}, (_, i): Vec => {
    const t = (i / 14) * TAU - PI / 2
    return [0.12 + (i / 14 - 0.5) * 0.16, 0.24 + sin(t) * 0.19, -0.32 - cos(t) * 0.19]
  })
  for (let i = 0; i < 14; i++) beam(s, petla[i]!, petla[i + 1]!, 0.13, 0.02, i % 2 ? '#f0bf2a' : '#e8875a')
  // Tor trzeci: dołek na wulkanie
  tor(0.5, 0.42, 0.8, 0.5)
  s.cylinder(0.62, 0.05, 0.4, 0.22, 0.28, '#6b5a52', {sides: 9, r2: 0.09, top: '#e0522a'})
  s.as({neon: 0.8, season: 'czysty'}, q => {
    q.cylinder(0.62, 0.32, 0.4, 0.07, 0.014, '#ff7a2a', {sides: 8})
    for (const t of [0.4, 2.2, 4])
      q.tube(
        [
          [0.62 + sin(t) * 0.09, 0.32, 0.4 + cos(t) * 0.09],
          [0.62 + sin(t) * 0.17, 0.18, 0.4 + cos(t) * 0.17],
          [0.62 + sin(t) * 0.21, 0.07, 0.4 + cos(t) * 0.21]
        ],
        0.02,
        '#ff7a2a',
        {sides: 4}
      )
  })
  smuzka(s, 0.62, 0.36, 0.4, 0.26, '#d8d2ca', 0.03)
  dolek(0.3, 0.3, '3', '#8c3a9a')
  // Wielka piłka na kołku, przy niej kasa
  s.cylinder(0.12, 0, 0.14, 0.05, 0.2, '#d8342a', {sides: 8, r2: 0.12})
  s.as({season: 'odsniezany'}, q => {
    const pilka = new Shape().ico(0, 0, 0, 0.25, '#f7f5ee', {detail: 1})
    q.add(pilka, 0.12, 0.42, 0.14)
    for (let i = 0; i < 22; i++) {
      const u = 1 - (i / 21) * 1.5
      const k = Math.sqrt(1 - u * u)
      const t = i * 2.4
      q.ico(0.12 + cos(t) * k * 0.232, 0.42 + u * 0.232, 0.14 + sin(t) * k * 0.232, 0.02, '#cfd2d4')
    }
  })
  s.box(-0.02, 0, 0.8, 0.3, 0.32, 0.2, '#f2eee4')
  plate(s, wall(-0.02, 0.9, 0), 0, 0.16, 0.2, 0.12, '#ffcf8a', 0.006, 1)
  gableRoof(s, -0.02, 0.32, 0.8, 0.3, 0.12, 0.2, '#3f7a4f', {wall: '#f2eee4', eave: 0.05, verge: 0.04, thick: 0.02})
  sign(s, wall(-0.02, 0.96, 0), 'GOLF', 0, 0.35, 0.07, '#3f7a4f', '#fff6da', {neon: 0.8, deep: 0.02})
  // Ludzie z kijkami
  for (const [i, [x, z, h]] of (
    [
      [-0.55, 0.62, 0.33],
      [0.28, 0.52, 0.33],
      [0.12, -0.02, 0.28],
      [-0.24, 0.4, 0.33]
    ] as const
  ).entries()) {
    figure(s, x, z, h, nth(['#d8453a', '#5f9ac0', '#f0bf2a', '#8c6bb8'], i + v), {
      y: i < 2 ? 0.05 : 0,
      hair: nth(['#33343c', '#c98a3f'], i)
    })
    stick(s, [x + 0.05, 0.22, z + 0.04], [x + 0.13, 0.06, z + 0.09], 0.008, '#8f9aa5')
    s.ico(x + 0.17, 0.07, z + 0.08, 0.016, '#ffffff')
  }
  s.as({gloss: 1, season: 'czysty'}, q => q.cylinder(-0.13, 0.01, -0.42, 0.13, 0.006, '#46abd0', {sides: 9, top: '#46abd0'}))
  for (const [x, z] of [
    [-0.9, -0.88],
    [0.92, 0.88],
    [-0.88, 0.9],
    [0.9, -0.3]
  ] as const)
    bush(s, x, z, 0.08, v + Math.round(x * 5))
  for (const [x, z] of [
    [-0.22, -0.86],
    [0.9, 0.02]
  ] as const)
    globe(s, x, z, 0.45)
  fenced(s, 0, 0, 1.94, 1.94, 'sztachety', '#f2eee4', [0.2, 0.5], 0.1)
  shine(s, 0, 0.4, 1.3, '#ffe0a8', 0.6)
})

/** Spa: na dachu ktoś w maseczce, komu jest już wszystko jedno */
export const spa = odmiany(2, (s, v, random) => {
  const [mur, a] = v ? ['#dcd3c2', '#6f5a8a'] : ['#e8e2d2', '#4f7a6a']
  lawn(s, 0, 0, 1.99, 1.99, '#86ab4a')
  patch(s, 0, 0.45, 1.86, 0.95, '#cfb98f', 1)
  const [x, z, w, d, h] = [-0.3, -0.42, 1.26, 0.96, 0.62]
  shell(s, x, 0, z, w, h, d, mur)
  const f = wallOf(x, z, w, d, 0)
  // Drewniane lamele i szkło
  s.as({season: 'czysty', gloss: 0.8}, q => plate(q, f, -0.26, 0.06, 0.6, 0.44, '#a8d0c8', 0.012, 1))
  for (let i = 0; i < 9; i++) slab(s, f, 0.12 + i * 0.05, 0, 0.022, h, 0.024, T.drewno, {bottom: false})
  door(s, f, -0.26, T.drewnoC, {wide: 0.24, h: 0.44, frame: '#f2eee4', step: false})
  for (const m of [-0.52, 0.0]) plate(s, f, m, 0.04, 0.02, 0.48, T.drewnoC, 0.016)
  sign(s, f, 'SPA', 0.33, 0.4, 0.17, a, '#fff6da', {neon: 0.8, deep: 0.05})
  for (const k of [1, 2, 3] as const)
    panes(s, wallOf(x, z, w, d, k), k === 2 ? [-0.36, 0, 0.36] : [-0.22, 0.22], [0.16], 0.2, 0.3, random, {frame: T.drewnoC})
  flatRoof(s, x, h, z, w, d, T.drewno, {h: 0.05, over: 0.07, floor: '#a8a294'})
  // Głowa w turbanie z ogórkami na oczach
  const cera = v ? '#d4bfe2' : '#b8dca8'
  const g = czesc({gloss: 0.2})
  elipsy(
    g,
    [
      [0, 0, 0, 0.1, 0.1],
      [0.1, 0, 0.0, 0.11, 0.11],
      [0.13, 0, 0.03, 0.17, 0.17],
      [0.25, 0, 0.04, 0.24, 0.23],
      [0.42, 0, 0.03, 0.26, 0.25],
      [0.56, 0, 0, 0.24, 0.24]
    ],
    ['#e8b48a', '#e8b48a', cera, shade(cera, 1.04), cera],
    14
  )
  // Ręcznik zawinięty w turban
  elipsy(
    g,
    [
      [0.5, 0, -0.02, 0.27, 0.27],
      [0.56, 0, -0.03, 0.31, 0.31],
      [0.66, 0.02, -0.06, 0.27, 0.27],
      [0.74, 0.05, -0.1, 0.17, 0.17],
      [0.78, 0.08, -0.13, 0.06, 0.06]
    ],
    ['#ef9fb4', '#f4b0c2', '#ef9fb4', '#f4b0c2'],
    13
  )
  for (const m of [-1, 1]) {
    const o = new Shape().look({season: 'odsniezany'})
    o.barrel(0, 0, 0, 0.085, 0.03, '#3f7a34', {along: 'z', sides: 12, cap: '#dcefb8'})
    for (let i = 0; i < 5; i++) o.ico(cos((i / 5) * TAU) * 0.038, sin((i / 5) * TAU) * 0.038, 0.018, 0.01, '#8fb86a')
    g.add(turned(o, -0.02, m * 0.38), m * 0.105, 0.4, 0.262)
    g.ico(m * 0.265, 0.36, 0.02, 0.05, '#e8b48a', {squash: 1.3})
  }
  g.ico(0, 0.31, 0.285, 0.045, shade(cera, 0.92), {squash: 1.2, detail: 1})
  g.tube(
    [
      [-0.085, 0.225, 0.232],
      [-0.04, 0.195, 0.255],
      [0.04, 0.195, 0.255],
      [0.085, 0.225, 0.232]
    ],
    0.018,
    '#d8586a',
    {sides: 5}
  )
  // Szlafrok zostaje na dachu, twarz patrzy w niebo
  s.as({season: 'odsniezany'}, q =>
    elipsy(
      q,
      [
        [h, x, z, 0.4, 0.28],
        [h + 0.09, x, z, 0.4, 0.27],
        [h + 0.18, x, z - 0.02, 0.26, 0.19]
      ],
      ['#f7f5ee', '#ffffff', '#e8b48a'],
      14
    )
  )
  s.add(turned(g, -0.42), x, h + 0.14, z + 0.02, 0.12, 1.15)
  // Basen z parą, leżaki i kamienie, które leżą tu zawodowo
  pool(s, 0.42, 0.5, 0.86, 0.5)
  for (const [px, pz] of [
    [0.25, 0.42],
    [0.5, 0.56],
    [0.68, 0.4]
  ] as const)
    smuzka(s, px, 0.06, pz, 0.26, '#ffffff', 0.026)
  figure(s, 0.62, 0.56, 0.26, '#e8b48a', {y: -0.04, hair: '#ef9fb4'})
  figure(s, 0.3, 0.52, 0.26, '#e8b48a', {y: -0.04, hair: '#33343c'})
  for (const px of [-0.72, -0.44]) {
    s.box(px, 0.05, 0.62, 0.15, 0.02, 0.4, T.drewnoJ, {bottom: true}).box(px, 0.07, 0.62, 0.13, 0.025, 0.38, '#f7f5ee')
    for (const m of [-0.15, 0.15]) s.box(px, 0, 0.62 + m, 0.13, 0.05, 0.02, T.drewnoC)
  }
  s.box(-0.72, 0.095, 0.62, 0.09, 0.05, 0.22, '#e8b48a')
    .box(-0.72, 0.095, 0.7, 0.12, 0.055, 0.16, '#ef9fb4')
    .ico(-0.72, 0.13, 0.46, 0.05, '#e8b48a', {detail: 1})
  for (const [px, pz, k] of [
    [0.62, -0.2, 1],
    [-0.08, 0.72, 0.7]
  ] as const) {
    let y = 0
    for (const [i, r] of [0.17, 0.13, 0.09, 0.055].entries()) {
      s.as({season: 'zwykly'}, q =>
        q.ico(px + (i % 2) * 0.012, y + r * k * 0.42, pz, r * k, nth(['#8f8d92', '#a9a6a8', '#7d7b82', '#c0bcb8'], i), {
          squash: 0.45,
          detail: 1
        })
      )
      y += r * k * 0.8
    }
  }
  for (let i = 0; i < 9; i++) {
    const px = 0.48 + (i % 5) * 0.1
    s.as({season: 'lisc', sway: 0.3}, q =>
      stick(
        q,
        [px, 0, -0.62 - (i % 3) * 0.12],
        [px + 0.02, 0.6 + ((i * 5) % 4) * 0.08, -0.62 - (i % 3) * 0.12],
        0.016,
        i % 2 ? '#7fa84a' : '#8fb85a'
      ).ico(px + 0.02, 0.62 + ((i * 5) % 4) * 0.08, -0.62 - (i % 3) * 0.12, 0.07, '#8cba5a', {squash: 0.6, jag: 0.25, seed: i})
    )
  }
  hedge(s, -0.95, 0.95, 0.95, 0.95, 0.12)
  hedge(s, 0.95, -0.9, 0.95, 0.9, 0.16)
  shine(s, 0.42, 0.5, 1.1, '#a8f0ff', 0.8)
  shine(s, -0.5, 0.25, 1.1, '#ffd8a0', 0.8)
})

/** Tor gokartowy: kółko, opony i kask wielkości boksu */
export const gokarty = odmiany(2, (s, v, random) => {
  const a = v ? '#2f6fb0' : '#d8342a'
  lawn(s, 0, 0, 2.99, 2.99, '#86ab4a')
  const [cx, cz, R, W] = [0, 0.1, 1.02, 0.36]
  const n = 36
  const at = (i: number, r: number, y: number): Vec => [cx + cos((i / n) * TAU) * r, y, cz - sin((i / n) * TAU) * r]
  s.as({season: 'odsniezany'}, q => {
    for (let i = 0; i < n; i++) {
      q.quad(
        at(i, R + W / 2, 0.02),
        at(i + 1, R + W / 2, 0.02),
        at(i + 1, R - W / 2, 0.02),
        at(i, R - W / 2, 0.02),
        i % 2 ? '#585c68' : '#5f636f'
      )
      // Tarki
      for (const [r0, r1] of [
        [R - W / 2, R - W / 2 - 0.05],
        [R + W / 2 + 0.05, R + W / 2]
      ] as const)
        q.quad(at(i, r0, 0.03), at(i + 1, r0, 0.03), at(i + 1, r1, 0.03), at(i, r1, 0.03), i % 2 ? '#f7f5ee' : a)
    }
    for (let i = 0; i < 6; i++)
      for (let k = 0; k < 2; k++)
        q.box(-0.03 + k * 0.06, 0.018, cz + R - W / 2 + 0.03 + i * 0.06, 0.058, 0.006, 0.058, (i + k) % 2 ? '#23242b' : '#f7f5ee')
  })
  // Barierki z opon na zewnątrz toru
  for (let i = 0; i < 26; i++) {
    const t = (i / 26) * TAU + 0.05
    if (sin(t) < -0.86 || (Math.abs(cos(t)) > 0.97 && i % 2)) continue
    const p = 1.31
    s.cylinder(cx + cos(t) * p, 0, cz - sin(t) * p, 0.062, 0.1, i % 3 ? '#26272e' : i % 2 ? a : '#f7f5ee', {sides: 7, top: '#3a3b44'})
  }
  // Gokarty na jednym wirującym kształcie: ścigają się bez końca
  const gokart = (c: string, h: string): Shape => {
    const g = new Shape().look({season: 'czysty', gloss: 0.4})
    g.box(0, 0.035, 0, 0.28, 0.025, 0.13, '#33343c', {bottom: true})
      .box(0.11, 0.05, 0, 0.09, 0.05, 0.12, c, {taper: 0.7})
      .box(-0.1, 0.055, 0.0, 0.07, 0.07, 0.11, '#23242b')
    g.box(0, 0.05, 0.085, 0.16, 0.035, 0.035, c).box(0, 0.05, -0.085, 0.16, 0.035, 0.035, c)
    for (const x of [-0.1, 0.1]) for (const m of [-0.09, 0.09]) g.barrel(x, 0.04, m, 0.04, 0.04, '#1b1c22', {along: 'z', sides: 7})
    figure(g, -0.03, 0, 0.24, c, {y: 0.02})
    return g.ico(-0.03, 0.235, 0, 0.056, h, {detail: 1})
  }
  for (const [i, [t0, r, tempo]] of (
    [
      [0.2, R - 0.07, 34],
      [2.1, R + 0.08, 31],
      [3.4, R - 0.02, 32.5]
    ] as const
  ).entries()) {
    const kolo = czesc()
    kolo.add(
      gokart(nth(['#f0bf2a', '#d8453a', '#3f9fc7'], i), nth(['#d8453a', '#f7f5ee', '#6fa53c'], i)),
      cos(t0) * r,
      0.02,
      -sin(t0) * r,
      t0 + PI / 2
    )
    spin(s, {shape: kolo, x: cx, y: 0, z: cz, axis: 'y', spins: tempo})
  }
  // Kask na wyspie, a pod nim boksy
  const [w, d, h] = [0.9, 0.5, 0.42]
  s.as({season: 'odsniezany'}, q => q.cylinder(cx, 0, cz, 0.76, 0.02, '#b3aea3', {sides: 20}))
  shell(s, cx, 0, cz, w, h, d, '#e9e4d8')
  const f = wallOf(cx, cz, w, d, 0)
  for (const [i, x] of [-0.29, 0, 0.29].entries()) {
    plate(s, f, x, 0, 0.24, 0.32, '#23242b', 0.006)
    plate(s, f, x, 0.27, 0.24, 0.05, nth([a, '#f0bf2a', '#3f9a5a'], i), 0.012)
  }
  panes(s, wallOf(cx, cz, w, d, 2), [-0.25, 0.25], [0.14], 0.18, 0.16, random, {frame: a})
  flatRoof(s, cx, h, cz, w, d, a, {h: 0.05})
  const kask = czesc({gloss: 0.8})
  kask.lathe(
    0,
    0,
    0,
    [
      [0.24, 0],
      [0.31, 0.06],
      [0.33, 0.2],
      [0.3, 0.38],
      [0.2, 0.51],
      [0.08, 0.57],
      [0, 0.58]
    ],
    [shade(a, 0.7), a, a, shade(a, 1.08), a, shade(a, 1.1)],
    16
  )
  kask.box(0, 0.015, 0.19, 0.34, 0.13, 0.22, a, {taper: 0.92}).box(0, 0.05, 0.302, 0.16, 0.05, 0.01, '#23242b')
  kask.look({season: 'czysty', gloss: 1})
  for (let i = -3; i < 3; i++) {
    const p = (k: number, y: number): Vec => [sin((k / 3) * 1.05) * 0.338, y, cos((k / 3) * 1.05) * 0.338]
    kask.quad(p(i, 0.17), p(i + 1, 0.17), p(i + 1, 0.35), p(i, 0.35), '#26364a')
  }
  kask.look({season: 'odsniezany'})
  kask.box(0, 0.34, -0.02, 0.09, 0.245, 0.62, '#f7f5ee', {taperZ: 0.45})
  s.add(kask, cx, h + 0.02, cz, 0.25)
  // Brama startowa w szachownicę
  const bz = cz + R
  for (const m of [-1, 1]) s.box(0, 0, bz + m * 0.26, 0.05, 0.72, 0.05, '#3f434d')
  s.box(0, 0.6, bz, 0.06, 0.2, 0.58, '#23242b', {bottom: true})
  for (const t of [1, -1]) {
    const g = wall(t * 0.03, bz, (t * PI) / 2)
    for (let i = 0; i < 9; i++)
      for (let k = 0; k < 3; k++) if ((i + k) % 2) plate(s, g, -0.256 + i * 0.064, 0.61 + k * 0.06, 0.06, 0.056, '#f7f5ee', 0.004)
  }
  neon(s, q => {
    for (const [i, m] of [-0.12, 0, 0.12].entries())
      q.box(0, 0.54, bz + m, 0.05, 0.05, 0.05, nth(['#ff4a3a', '#ffb02a', '#4aff7a'], i), {bottom: true})
  })
  // Trybunka z kibicami i tablica
  for (let r = 0; r < 3; r++) {
    s.box(-0.72, r * 0.1, -1.3 - r * 0.07 + 0.07, 1.1, 0.1, 0.09, r % 2 ? '#c9c4b8' : '#b3aea3')
    if (r < 2)
      for (let i = 0; i < 6; i++)
        if ((i + r + v) % 3)
          figure(s, -1.16 + i * 0.17, -1.24 - r * 0.07, 0.25, nth(['#d8453a', '#f0bf2a', '#5f9ac0', '#6fa53c', '#8c6bb8'], i * 2 + r), {
            y: 0.08 + r * 0.1,
            hair: nth(['#33343c', '#c98a3f', '#5a3f2c'], i)
          })
  }
  sign(s, wall(0.95, -1.32, 0), 'GOKARTY', 0, 0.42, 0.13, '#23242b', '#ffd24a', {neon: 1, deep: 0.04})
  for (const m of [-0.38, 0.38]) s.box(0.95 + m, 0, -1.33, 0.03, 0.32, 0.03, T.stal)
  for (const [x, z] of [
    [-1.32, 1.36],
    [1.34, 1.34],
    [1.38, -1.0]
  ] as const)
    kepa(s, x, 0.12, z, 0.14, v)
  opona(s, 0.5, 0.02, cz + 0.36)
  opona(s, 0.5, 0.065, cz + 0.36)
  figure(s, -0.24, cz + 0.4, 0.33, '#f0bf2a', {hair: '#33343c'})
  figure(s, 0.24, cz + 0.42, 0.33, '#33415c')
  for (const [x, z] of [
    [-1.36, -0.9],
    [1.36, 0.75],
    [-1.36, 0.95]
  ] as const)
    globe(s, x, z, 0.7)
  shine(s, 0, 1.1, 1.6, '#fff0d0', 0.9)
  shine(s, 0, -0.6, 1.4, '#fff0d0', 0.6)
})

/** Kasyno: ruletka na dachu kręci się, a ty wygrywasz, bo stoisz po dobrej stronie stołu */
export const kasyno = odmiany(2, (s, v, random) => {
  const [a, c] = v ? ['#1f3f6a', '#5fd8ff'] : ['#8a1f34', '#ffd24a']
  paving(s, 0, 0, 2.99, 2.99, 0.5, '#b8b0a2')
  // Wieża hotelowa z tyłu i niska sala gier z przodu
  const [z, w, d, h] = [-0.35, 2.7, 1.5, 0.8]
  shell(s, 0, 0, z, w, h, d, '#efe4cc')
  const f = wallOf(0, z, w, d, 0)
  for (const k of [1, 3] as const) panes(s, wallOf(0, z, w, d, k), spread(5, d - 0.1), [0.2], 0.18, 0.4, random, {frame: '#d9a93c', lit: 1})
  panes(s, wallOf(0, z, w, d, 2), spread(8, w - 0.2), [0.2], 0.2, 0.4, random, {frame: '#d9a93c', lit: 0.8})
  for (const m of [-1, 1]) {
    s.as({season: 'czysty', gloss: 0.7}, q => plate(q, f, m * 0.92, 0.08, 0.72, 0.5, '#ffcf8a', 0.012, 1))
    for (let i = 0; i <= 4; i++) slab(s, f, m * 0.92 - 0.36 + i * 0.18, 0.04, 0.026, 0.58, 0.03, '#d9a93c', {bottom: false})
  }
  flatRoof(s, 0, h, z, w, d, a, {h: 0.1, floor: '#8f8790'})
  const y = h + 0.012
  const [tw, td, th] = [1.5, 0.52, 1.75]
  const tz = z - d / 2 + td / 2 + 0.05
  shell(s, 0, y, tz, tw, th, td, shade(a, 1.2))
  const g = wallOf(0, tz, tw, td, 0, y)
  for (const k of [0, 2] as const) {
    const q = wallOf(0, tz, tw, td, k, y)
    for (let i = 0; i < 6; i++)
      for (const x of [-0.6, -0.36, 0.36, 0.6]) pane(s, q, x, 0.12 + i * 0.27, 0.16, 0.17, random, {glass: '#ffd9a0', lit: 0.75})
    for (const x of [-0.72, -0.48, -0.24, 0.24, 0.48, 0.72]) slab(s, q, x, 0, 0.035, th, 0.03, '#d9a93c', {bottom: false})
  }
  for (const k of [1, 3] as const)
    panes(
      s,
      wallOf(0, tz, tw, td, k, y),
      [0],
      Array.from({length: 6}, (_, i) => 0.12 + i * 0.27),
      0.2,
      0.17,
      random,
      {glass: '#ffd9a0'}
    )
  flatRoof(s, 0, y + th, tz, tw, td, '#d9a93c', {h: 0.12})
  // Pionowy pas z kartami w środku wieży
  for (const [i, [znak, kolor]] of (
    [
      ['A', '#23242b'],
      ['K', '#d8242a'],
      ['Q', '#23242b']
    ] as const
  ).entries()) {
    slab(s, g, 0, 1.2 - i * 0.44, 0.3, 0.4, 0.04, '#fffaf0')
    letters(s, g, znak, -0.07, 1.5 - i * 0.44, 0.09, kolor, {out: 0.046, bold: 1.5})
    const znaczek =
      i === 1
        ? new Shape()
            .look({season: 'czysty'})
            .add(turned(new Shape().box(0, -0.055, 0, 0.11, 0.11, 0.02, kolor, {bottom: true}), 0, 0, PI / 4))
        : wycinanka(gwiazda(0.09, 4, 0.55), 0.02, kolor)
    s.add(znaczek, 0.03, y + 1.34 - i * 0.44, tz + td / 2 + 0.045)
  }
  // Napis na dachu wieży, z żarówkami
  s.box(0, y + th + 0.02, tz + 0.1, 1.5, 0.06, 0.06, T.stal)
  for (const x of [-0.6, 0, 0.6]) s.box(x, y + th, tz + 0.06, 0.03, 0.5, 0.03, T.stal)
  slab(s, wall(0, tz + 0.1, 0), 0, y + th + 0.12, 1.62, 0.4, 0.06, a)
  neon(s, q => {
    letters(q, wall(0, tz + 0.16, 0), 'KASYNO', 0, y + th + 0.32, 0.24, c, {out: 0.01, bold: 1.5})
    for (let i = 0; i < 17; i++)
      for (const k of [0.13, 0.49])
        q.box(-0.77 + i * 0.096, y + th + k, tz + 0.17, 0.03, 0.03, 0.02, i % 2 ? '#fff3c8' : '#ff7a5a', {bottom: true})
  })
  // Ruletka przechylona do widza
  const [rx, rz] = [0, z + 0.36]
  s.cylinder(rx, y, rz, 0.3, 0.12, '#6b3f22', {sides: 14, r2: 0.22})
  const kolo = czesc({gloss: 0.6})
  const n = 24
  const p = (i: number, r: number, k: number): Vec => [cos((i / n) * TAU) * r, k, -sin((i / n) * TAU) * r]
  for (let i = 0; i < n; i++) {
    kolo.quad(p(i, 0.52, 0), p(i + 1, 0.52, 0), p(i + 1, 0.55, 0.12), p(i, 0.55, 0.12), '#7a4a28')
    kolo.quad(p(i, 0.55, 0.12), p(i + 1, 0.55, 0.12), p(i + 1, 0.46, 0.12), p(i, 0.46, 0.12), '#a8683a')
    kolo.quad(
      p(i, 0.46, 0.12),
      p(i + 1, 0.46, 0.12),
      p(i + 1, 0.27, 0.07),
      p(i, 0.27, 0.07),
      i === 0 ? '#2f9a4a' : i % 2 ? '#c8242e' : '#23242b'
    )
    kolo.quad(p(i, 0.27, 0.07), p(i + 1, 0.27, 0.07), p(i + 1, 0.08, 0.13), p(i, 0.08, 0.13), i % 2 ? '#a8683a' : '#96592f')
    kolo.quad(p(i, 0.3, 0.08), p(i + 0.12, 0.3, 0.08), p(i + 0.12, 0.45, 0.125), p(i, 0.45, 0.125), '#f3bb34')
  }
  kolo.cylinder(0, 0.1, 0, 0.09, 0.1, '#f3bb34', {sides: 10, r2: 0.04}).ico(0, 0.23, 0, 0.05, '#ffd86a', {detail: 1})
  for (const t of [0, PI / 2])
    kolo.add(
      new Shape().look({gloss: 0.6, season: 'odsniezany'}).box(0, 0.16, 0, 0.34, 0.025, 0.025, '#f3bb34', {bottom: true}),
      0,
      0,
      0,
      t
    )
  kolo.ico(0.36, 0.13, 0.05, 0.035, '#ffffff', {detail: 1})
  spin(s, {shape: kolo, x: rx, y: y + 0.12, z: rz, axis: 'y', spins: 30})
  // Kostki do gry i żetony po bokach
  const kostka = (k: number, t: number): Shape => {
    const q = czesc({gloss: 0.5})
    q.bevel(0, 0, 0, k, k, k, '#fffaf0', {r: k * 0.1})
    const oczko = (w2: ReturnType<typeof wall>, x: number, py: number): Shape => krag(q, w2, x, py, k * 0.1, '#c8242e', 0.004, 0, 8)
    for (const [x, py] of [
      [-0.25, 0.25],
      [0.25, 0.25],
      [0, 0.5],
      [-0.25, 0.75],
      [0.25, 0.75]
    ] as const)
      oczko(wall(0, k / 2, 0), x * k, py * k)
    for (const [x, py] of [
      [-0.2, 0.3],
      [0.2, 0.7]
    ] as const) {
      oczko(wall(k / 2, 0, PI / 2), x * k, py * k)
      oczko(wall(-k / 2, 0, -PI / 2), x * k, py * k)
    }
    q.box(0, k + 0.001, 0, k * 0.2, 0.004, k * 0.2, '#c8242e')
    return new Shape().add(q, 0, 0, 0, t)
  }
  s.add(kostka(0.36, 0.4), -0.95, y, z + 0.32).add(kostka(0.3, -0.3), -0.72, y, z + 0.02)
  s.as({season: 'odsniezany'}, q => {
    for (const [x, k, m, kolor] of [
      [0.82, 0.4, 7, '#c8242e'],
      [1.08, 0.24, 5, '#2f6fa8'],
      [0.98, 0.52, 3, '#2f9a4a']
    ] as const)
      for (let i = 0; i < m; i++)
        q.cylinder(x + ((i * 5) % 3) * 0.008, y + i * 0.05, z + k, 0.13, 0.046, i % 2 ? kolor : '#fffaf0', {sides: 12, top: kolor})
  })
  // Wejście pod złotym baldachimem i czerwony dywan
  for (const x of [-0.36, 0.36]) for (const k of [0.62, 0.95]) s.cylinder(x, 0, k, 0.045, 0.56, '#f3bb34', {sides: 8})
  s.box(0, 0.56, 0.72, 0.94, 0.14, 0.64, a, {top: shade(a, 1.2), bottom: true})
  neon(s, q => {
    for (let i = 0; i < 12; i++) q.box(-0.43 + i * 0.078, 0.61, 1.045, 0.035, 0.035, 0.015, i % 2 ? '#fff3c8' : c, {bottom: true})
  })
  door(s, f, 0, '#23242b', {wide: 0.4, h: 0.5, frame: '#f3bb34', step: false})
  s.box(0, 0, 0.95, 0.4, 0.02, 1.0, '#b0202e')
  figure(s, 0.12, 0.98, 0.35, '#23242b', {hair: '#33343c'})
  figure(s, -0.1, 1.12, 0.35, '#c8242e', {hair: '#e8c15a'})
  figure(s, 0.46, 0.7, 0.37, a, {hair: '#23242b'})
  // Fontanna, limuzyna i palmy
  s.cylinder(-0.95, 0, 0.98, 0.3, 0.09, '#dcd6c8', {sides: 14, top: '#5fc0d8'})
    .cylinder(-0.95, 0.09, 0.98, 0.05, 0.2, '#dcd6c8', {sides: 8})
    .cylinder(-0.95, 0.27, 0.98, 0.09, 0.05, '#dcd6c8', {sides: 10, r2: 0.14, top: '#5fc0d8'})
  s.as({gloss: 1, season: 'czysty', neon: 0.3}, q => {
    for (let i = 0; i < 6; i++) {
      const t = (i / 6) * TAU
      q.tube(
        [
          [-0.95, 0.33, 0.98],
          [-0.95 + cos(t) * 0.09, 0.45, 0.98 + sin(t) * 0.09],
          [-0.95 + cos(t) * 0.18, 0.34, 0.98 + sin(t) * 0.18],
          [-0.95 + cos(t) * 0.22, 0.1, 0.98 + sin(t) * 0.22]
        ],
        0.012,
        '#d4f2fa',
        {sides: 4}
      )
    }
  })
  parked(s, 0.72, 1.32, PI / 2, 1, 1.05)
  parked(s, 1.28, 1.28, PI / 2, 8, 0.95)
  for (const [x, k] of [
    [-1.32, 0.62],
    [1.32, 0.62],
    [-0.5, 1.3],
    [1.1, 0.72]
  ] as const)
    palma(s, x, k, 0.85, v + Math.round(x * 3))
  shine(s, 0, 0.85, 1.9, c, 1)
  shine(s, -0.95, 0.98, 1.1, '#a8f0ff', 0.7)
  shine(s, 1.0, 0.7, 1.2, '#ffcf8a', 0.9)
})

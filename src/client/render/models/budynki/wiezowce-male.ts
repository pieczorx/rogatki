import {FLOOR} from '../../../../shared/skala.ts'
import {Shape, shade, type Vec} from '../../kit.ts'
import {
  awning,
  dish,
  figure,
  flagpole,
  glass,
  letters,
  neon,
  nth,
  on,
  plate,
  shine,
  shopfront,
  slab,
  T,
  tank,
  wall,
  wallOf
} from '../miasto/klocki.ts'
import {beam, stick} from '../tools.ts'
import {
  attyka,
  bryla,
  kepa,
  kolo,
  krag,
  maszt,
  obroc,
  odmiany,
  pietra,
  pionowy,
  type Plan,
  plyta,
  prostokat,
  scianyPlanu,
  sciety,
  skorupa,
  wejscie,
  wieko
} from './czesci.ts'
import {SZKLO, HOL, plac, przechodzien, pietrami, technika} from './plac.ts'

const {cos, PI, sin} = Math
const TAU = PI * 2

// Wieżowce bez pierwowzoru: każdy ma jeden pomysł na sylwetkę. Kondygnacja 0.42, więc dwadzieścia pięter to ponad 8 pól.
// Tu te na jednym polu.

/** Punktowiec: kawalerka z widokiem na dwanaście innych punktowców */
export const punktowiec = odmiany(4, (s, v, random) => {
  plac(s, 1, '#c4bfb4', [[-0.38, 0.4]], v)
  const [mur, akcent] = nth(
    [
      ['#dcd6c8', '#c67c5b'],
      ['#cfd6d4', '#5f8f9a'],
      ['#e6d5b0', '#8a9a6a'],
      ['#d9cfd4', '#8f6f8f']
    ] as const,
    v
  )
  const n = 11
  const plan = prostokat(0.82, 0.76, 0, -0.08)
  let y = pietra(s, plan, 0, 1, {...HOL, mur: shade(mur, 0.8)}, random, 0.54)
  y = pietra(s, plan, y, n, {mur, szklo: T.szyba, co: 0.205, okno: 0.6, wys: 0.52, lit: 0.62, pas: shade(mur, 0.88)}, random)
  // Balkony na narożnikach zmieniają stronę co piętro
  for (let r = 0; r < n; r++) {
    const m = r % 2 ? 1 : -1
    const py = 0.54 + r * FLOOR
    const c = (r + v) % 3 ? akcent : '#efe9dc'
    s.box(m * 0.3, py - 0.02, 0.33, 0.32, 0.035, 0.13, '#bdb8ad', {bottom: true})
    s.box(m * 0.3, py + 0.015, 0.385, 0.32, 0.12, 0.018, c)
    s.box(m * 0.45, py + 0.015, 0.33, 0.018, 0.12, 0.12, c)
    if (r % 3 === 1) kepa(s, m * 0.38, py + 0.1, 0.35, 0.04, r)
  }
  for (const k of [1, 3] as const) plate(s, wallOf(0, -0.08, 0.82, 0.76, k, 0.54), 0, 0, 0.12, n * FLOOR, akcent, 0.006)
  technika(s, plan, y, 0.34, 0.3, 0.1, -0.14, mur)
  maszt(s, -0.2, y + 0.01, -0.2, 0.7)
  wejscie(s, wall(0.05, 0.3, 0), akcent, {wide: 0.3, h: 0.46, deep: 0.14, hol: false})
  przechodzien(s, -0.16, 0.43, v)
})

/** Szklane pudełko: idealnie gładkie, dopóki nie przyjdzie pan od okien */
export const szklanka = odmiany(3, (s, v, random) => {
  plac(s, 1, '#b3b0aa', [[0.39, 0.4]], v)
  const szklo = nth(
    [
      ['#4f7f9a', '#5a8aa5', '#46748e'],
      ['#5f7f72', '#6a8c7e', '#557468'],
      ['#8a6f52', '#977b5c', '#7d6449']
    ],
    v
  )
  const plan = sciety(0.8, 0.76, 0.05, 0, -0.08)
  const n = 15
  pietra(s, prostokat(0.72, 0.68, 0, -0.08), 0, 1, {...HOL, mur: '#33363f'}, random, 0.56)
  plyta(s, plan, 0.56, 0.05, '#d5dade')
  skorupa(
    s,
    pietrami(0.61, n, () => plan),
    {szklo, pas: shade(szklo[2]!, 0.62), wys: 0.88, co: 0.16, lit: 0.5},
    random
  )
  const y = 0.61 + n * FLOOR
  attyka(s, plan, y, '#d5dade', {h: 0.12, t: 0.03})
  s.box(-0.1, y, -0.12, 0.3, 0.26, 0.3, '#8d97a5')
  // Kosz na linach: praca z widokiem do środka cudzego zebrania
  const cy = 2.4 + v * 1.1
  for (const x of [0.06, 0.3]) stick(s, [x, y + 0.1, 0.38], [x, cy + 0.16, 0.38], 0.004, '#26262e')
  s.box(0.18, cy, 0.375, 0.32, 0.09, 0.1, '#e0b32c', {bottom: true})
  figure(s, 0.12, 0.375, 0.3, '#e5822c', {y: cy + 0.02, hair: '#c98a3f'})
  beam(s, [0.06, y + 0.12, 0.2], [0.06, y + 0.12, 0.4], 0.02, 0.02, T.stal)
  beam(s, [0.3, y + 0.12, 0.2], [0.3, y + 0.12, 0.4], 0.02, 0.02, T.stal)
  wejscie(s, wall(-0.05, 0.262, 0), '#33363f', {wide: 0.4, h: 0.48, deep: 0.17, hol: false})
  przechodzien(s, -0.3, 0.42, v + 1)
})

/** Stos talerzy: architekt zobaczył zlew i doznał olśnienia */
export const talerzowiec = odmiany(3, (s, v, random) => {
  plac(s, 1, '#d5cfc2', [[-0.4, 0.4]], v)
  const rim = nth(['#2f6fa0', '#c9574b', '#5a8f5f'], v)
  const z = -0.04
  pietra(s, kolo(10, 0.3, 0, z), 0, 1, {...HOL, mur: '#5a5f68', co: 0.18}, random, 0.52)
  const n = 11
  let [ox, oz] = [0, 0]
  for (let i = 0; i < n; i++) {
    const y = 0.52 + i * 0.46
    // Każdy talerz stoi trochę krzywo, jak to po obiedzie
    const [x, pz] = [ox, z + oz]
    s.lathe(
      x,
      y - 0.05,
      pz,
      [
        [0.28, 0],
        [0.43, 0.055],
        [0.44, 0.075],
        [0.36, 0.062]
      ],
      ['#d9d4c8', rim, '#f7f3ea'],
      14
    )
    wieko(s, kolo(14, 0.365, x, pz), y + 0.012, '#efe9dc')
    if (i < n - 1)
      skorupa(
        s,
        [
          {plan: kolo(10, 0.31, x, pz), y: y + 0.01},
          {plan: kolo(10, 0.31, x, pz), y: y + 0.42}
        ],
        {szklo: SZKLO, wys: 1, co: 0.21, lit: 0.6},
        random
      )
    ;[ox, oz] = [(random() - 0.5) * 0.11, (random() - 0.5) * 0.08]
  }
  // Na wierzchu filiżanka z kawiarnią w środku
  const y = 0.52 + (n - 1) * 0.46
  s.lathe(
    0,
    y,
    z,
    [
      [0.11, 0],
      [0.13, 0.03],
      [0.2, 0.16],
      [0.225, 0.32],
      [0.2, 0.32],
      [0.18, 0.27]
    ],
    ['#efe9dc', '#fbf7ee', '#fbf7ee', '#fbf7ee', '#e5dfd2'],
    12
  )
  wieko(s, kolo(12, 0.19, 0, z), y + 0.28, '#6a4028')
  s.tube(
    [
      [0.2, y + 0.27, z],
      [0.31, y + 0.25, z],
      [0.31, y + 0.12, z],
      [0.17, y + 0.09, z]
    ],
    0.02,
    '#fbf7ee',
    {sides: 5}
  )
  for (const a of [0.4, 2.6, 4.6])
    krag(s, wall(Math.sin(a) * 0.207, z + Math.cos(a) * 0.207, a), 0, y + 0.19, 0.035, '#ffd79a', 0.012, 1, 7)
  wejscie(s, wall(0, z + 0.285, 0), rim, {wide: 0.3, h: 0.44, deep: 0.13, hol: false})
  przechodzien(s, 0.28, 0.43, v)
})

/** Neonowiec: w środku nikt nie śpi, bo nie da się zgasić ściany */
export const neonowiec = odmiany(3, (s, v, random) => {
  plac(s, 1, '#8f8c94', [], v)
  const mur = nth(['#3a3450', '#2f3f4f', '#4a2f42'], v)
  const [a, b] = nth(
    [
      ['#ff5ab8', '#5ae0ff'],
      ['#ffb02a', '#6affc0'],
      ['#ff5a4a', '#b58aff']
    ] as const,
    v
  )
  const [w, d, z, n] = [0.8, 0.7, -0.1, 14]
  const plan = prostokat(w, d, 0, z)
  let y = pietra(s, plan, 0, 1, {mur: shade(mur, 1.2), szklo: '#ffcf9a', co: 0.3, okno: 0.7, wys: 0.7, lit: 1}, random, 0.54)
  y = pietra(
    s,
    plan,
    y,
    n,
    {mur, szklo: ['#5a7fa8', '#6f6fa8', '#4f8a9a'], co: 0.17, okno: 0.66, wys: 0.5, lit: 0.8, pas: shade(mur, 1.35)},
    random
  )
  const f = wallOf(0, z, w, d, 0)
  const r = wallOf(0, z, w, d, 1)
  const l = wallOf(0, z, w, d, 3)
  neon(
    s,
    q => {
      for (const m of [-1, 1])
        for (const p of [1, -1]) q.box(m * (w / 2 + 0.008), 0.6, z + p * (d / 2 + 0.008), 0.022, y - 0.6, 0.022, p > 0 ? a : b)
      for (let i = 0; i < 4; i++) for (const m of [r, l]) plate(q, m, 0, 1.1 + i * 1.35, d, 0.028, i % 2 ? a : b, 0.02)
    },
    0.9
  )
  pionowy(s, f, nth(['RAMEN', 'KEBAB', 'SAUNA'], v), -0.27, 2.2, 0.21, '#1d1a28', a)
  pionowy(s, r, nth(['HOTEL', 'KASYNO', 'KLUB'], v), -0.12, 3.1, 0.18, '#1d1a28', b)
  pionowy(s, l, 'NOC', 0.12, 1.5, 0.2, '#1d1a28', b)
  // Telebim z oczami, które na ciebie patrzą
  slab(s, f, 0.13, 4.3, 0.46, 0.8, 0.05, '#1d1a28')
  neon(
    s,
    q => {
      const e = {...f, z: f.z + 0.05}
      plate(q, e, 0.13, 4.34, 0.42, 0.72, shade(b, 0.55), 0.006)
      for (const m of [-0.09, 0.09]) {
        krag(q, e, 0.13 + m, 4.78, 0.07, '#ffffff', 0.01, 0, 9)
        krag(q, e, 0.145 + m, 4.77, 0.035, '#26262e', 0.014, 0, 7)
      }
      krag(q, e, 0.13, 4.54, 0.08, a, 0.01, 0, 9)
      plate(q, e, 0.13, 4.54, 0.18, 0.09, shade(b, 0.55), 0.013)
    },
    0.7
  )
  // Budka z zupą na parterze
  awning(s, f, 0.2, 0.46, 0.36, a, '#2a2636', 0.13, 5)
  shopfront(s, f, 0.2, 0, 0.32, 0.38, '#2a2636', {goods: [a, b, '#ffd27a']})
  for (const x of [0.06, 0.2, 0.34])
    neon(
      s,
      q =>
        q.lathe(
          x,
          0.3,
          z + d / 2 + 0.12,
          [
            [0.02, 0],
            [0.034, 0.03],
            [0.02, 0.07]
          ],
          '#ff6a3a',
          6
        ),
      0.8
    )
  wejscie(s, f, '#1d1a28', {a: -0.17, wide: 0.24, h: 0.44, deep: 0.12, hol: false})
  attyka(s, plan, y, shade(mur, 1.4), {h: 0.1})
  tank(s, -0.18, y + 0.01, -0.2, 0.12, 0.4, '#5a5a6a')
  dish(s, 0.2, y + 0.25, -0.05, 0.13)
  s.box(0.2, y, -0.05, 0.02, 0.24, 0.02, T.stal)
  maszt(s, 0.28, y, -0.3, 0.9)
  przechodzien(s, 0.38, 0.42, v)
  shine(shine(s, 0, 0.45, 1.6, a, 0.9), 0.45, -0.2, 1.1, b, 0.7)
})

/** Wieża kapsuł: pralka z widokiem, do wynajęcia od zaraz */
export const kapsulowiec = odmiany(3, (s, v, random) => {
  plac(s, 1, '#bdb8ad', [[-0.4, 0.38]], v)
  const paint = nth(
    [
      ['#efe9dc', '#e2dbcb', '#f7f2e6'],
      ['#e8b45a', '#d9a04a', '#f0c46f'],
      ['#a9c4bd', '#97b4ac', '#bcd3cd']
    ],
    v
  )
  const n = 10
  for (const [x, h] of [
    [-0.16, 5.3],
    [0.18, 4.7]
  ] as const) {
    s.box(x, 0, -0.08, 0.26, h, 0.3, '#8d8a86', {top: '#66656c'})
    s.box(x, h, -0.08, 0.32, 0.06, 0.36, '#6f6c69', {bottom: true})
  }
  for (let r = 0; r < n; r++) {
    for (let i = 0; i < 6; i++) {
      const side = nth([0, 0, 1, 3, 2, 2] as const, i)
      const y = 0.56 + r * 0.44 + ((i * 5 + r * 3) % 3) * 0.05
      if ((i * 7 + r * 5 + v) % 8 === 0 || (i % 2 && r === n - 1)) continue
      const [bx, bz, turn] = [
        [-0.18, 0.13, 0],
        [0.2, 0.13, 0],
        [0.3, -0.08, Math.PI / 2],
        [-0.3, -0.08, -Math.PI / 2],
        [-0.18, -0.3, Math.PI],
        [0.2, -0.3, Math.PI]
      ][i] as [number, number, number]
      const c = nth(paint, r * 2 + i)
      s.add(new Shape().box(0, 0, 0, 0.33, 0.36, 0.32, c, {top: shade(c, 1.05), bottom: true}), bx, y, bz, turn)
      const q = wall(bx + Math.sin(turn) * 0.16, bz + Math.cos(turn) * 0.16, turn, y)
      krag(s, q, 0, 0.18, 0.115, shade(c, 0.72), 0.004, 0, 7)
      const lit = random() < 0.6 ? 1 : 0
      glass(s, g => krag(g, q, 0, 0.18, 0.09, T.szyba, 0.01, lit, 7))
      if (side === 0 && (r + i) % 4 === 1) s.as({season: 'czysty'}, g => plate(g, q, -0.03, 0.1, 0.05, 0.13, '#c9574b', 0.013, lit * 0.6))
    }
  }
  pietra(s, prostokat(0.72, 0.5, 0, -0.08), 0, 1, {...HOL, mur: '#4b505b'}, random, 0.52)
  plyta(s, prostokat(0.84, 0.62, 0, -0.08), 0.52, 0.04, '#6f6c69')
  wejscie(s, wall(0, 0.17, 0), '#c9574b', {wide: 0.4, h: 0.44, deep: 0.16, hol: false, napis: 'KAPSUŁA'})
  tank(s, -0.16, 5.36, -0.08, 0.1, 0.34, '#8d97a5')
  maszt(s, 0.18, 4.76, -0.08, 1.1)
  przechodzien(s, 0.3, 0.42, v)
})

/** Igła: ma ucho i nitkę, a nawleczenie zajęło dwa lata i trzy dźwigi */
export const igla = odmiany(3, (s, v, random) => {
  plac(s, 1, '#c4c0b8', [[-0.39, 0.4]], v)
  const nitka = nth(['#d8342a', '#2f78c4', '#e8a01c'], v)
  const z = -0.06
  const n = 27
  const r = (t: number): number => 0.33 - 0.15 * t
  pietra(s, kolo(8, 0.34, 0, z), 0, 1, {...HOL, mur: '#5a5f68', co: 0.28}, random, 0.56)
  plyta(s, kolo(8, 0.42, 0, z), 0.52, 0.05, '#e4e7e8')
  skorupa(
    s,
    pietrami(0.56, n, t => kolo(8, r(t), 0, z)),
    {szklo: ['#aebcc6', '#bccad3', '#a2b1bc'], pas: '#e6edf1', wys: 0.7, co: 0.2, lit: 0.55},
    random
  )
  const y = 0.56 + n * FLOOR
  plyta(s, kolo(8, 0.21, 0, z), y, 0.06, '#eef1f2')
  // Ucho: dwie szyny spięte łukiem
  const [ucho, stal] = [1.7, '#dfe6ea']
  s.as({gloss: 0.8, season: 'odsniezany'}, q =>
    q.tube(
      [
        [-0.08, y, z],
        [-0.2, y + 0.35, z],
        [-0.22, y + ucho * 0.6, z],
        [-0.16, y + ucho - 0.18, z],
        [0, y + ucho, z],
        [0.16, y + ucho - 0.18, z],
        [0.22, y + ucho * 0.6, z],
        [0.2, y + 0.35, z],
        [0.08, y, z]
      ],
      0.07,
      stal,
      {sides: 6}
    )
  )
  neon(s, q => q.box(0, y + ucho + 0.05, z, 0.05, 0.05, 0.05, '#ff4a35'))
  // Nitka przechodzi przez ucho, okręca wieżę i kończy na szpulce przy wejściu
  const zwoje = 3.5
  const nic: Vec[] = [
    [-0.02, y + 0.55, z - 0.3],
    [0, y + 0.72, z],
    [0.04, y + 0.6, z + 0.24]
  ]
  for (let i = 0; i <= 34; i++) {
    const t = 1 - i / 34
    const a = PI / 2 - (1 - t) * zwoje * TAU
    const k = r(t) + 0.06
    nic.push([cos(a) * k, 0.72 + t * (y - 0.9), z + sin(a) * k])
  }
  nic.push([0.32, 0.3, 0.3])
  s.as({season: 'odsniezany'}, q => q.tube(nic, 0.045, nitka, {sides: 4}))
  for (const h of [0.012, 0.2]) s.cylinder(0.32, h, 0.36, 0.115, 0.035, T.drewnoJ, {sides: 10})
  s.cylinder(0.32, 0.045, 0.36, 0.085, 0.16, nitka, {sides: 10})
  for (const h of [0.08, 0.13, 0.18]) s.cylinder(0.32, h, 0.36, 0.09, 0.012, shade(nitka, 0.8), {sides: 10})
  wejscie(s, wall(0, z + 0.32, 0), '#33363f', {wide: 0.28, h: 0.46, deep: 0.14, hol: false})
  przechodzien(s, -0.18, 0.44, v)
})

/** Ceglany wieżowiec z epoki, gdy windziarz miał czapkę i zdanie */
export const loftowiec = odmiany(3, (s, v, random) => {
  plac(s, 1, '#b5aea2', [[0.4, 0.41]], v)
  const brick = nth(['#9c4f3a', '#b0764a', '#7f4a42'], v)
  const trim = nth(['#e6d3b0', '#efe2c4', '#d9c3a5'], v)
  const plan = prostokat(0.88, 0.78, 0, -0.08)
  let y = pietra(s, plan, 0, 1, {mur: trim, szklo: '#8fb6c4', co: 0.29, okno: 0.72, wys: 0.76, lit: 1}, random, 0.56)
  plyta(s, prostokat(0.94, 0.84, 0, -0.08), y - 0.02, 0.05, trim)
  y = pietra(
    s,
    plan,
    y,
    10,
    {mur: brick, szklo: T.szyba, co: 0.148, okno: 0.6, wys: 0.56, lit: 0.6, zebro: shade(brick, 1.14), zebroCo: 2, zebroDeep: 0.03},
    random
  )
  plyta(s, prostokat(0.93, 0.83, 0, -0.08), y - 2 * FLOOR - 0.02, 0.04, trim)
  // Gzyms, z którego spogląda gołąb kierownik
  plyta(s, prostokat(0.94, 0.84, 0, -0.08), y, 0.05, trim)
  for (const {w, wide} of scianyPlanu(prostokat(0.94, 0.84, 0, -0.08), y + 0.05))
    for (let i = 0; i < 6; i++) slab(s, w, ((i + 0.5) / 6 - 0.5) * wide, -0.02, 0.06, 0.07, 0.03, shade(trim, 0.9))
  plyta(s, prostokat(1, 0.9, 0, -0.08), y + 0.1, 0.05, trim, '#8f8e95')
  tank(s, 0.2, y + 0.15, -0.2, 0.16, 0.62, '#7a5a3c')
  s.box(-0.2, y + 0.15, -0.16, 0.3, 0.26, 0.3, brick, {top: '#66656c'})
  const l = wallOf(0, -0.08, 0.88, 0.78, 3)
  plate(s, l, 0, 2.5, 0.68, 1.5, '#efe2c4', 0.035)
  letters(s, l, 'NAPÓJ', 0, 3.6, 0.17, '#a8332a', {out: 0.04, bold: 1.6})
  letters(s, l, 'O SMAKU', 0, 3.28, 0.12, '#33506b', {out: 0.04, bold: 1.4})
  letters(s, l, 'NAPOJU', 0, 3.02, 0.13, '#a8332a', {out: 0.04, bold: 1.5})
  wejscie(s, wall(0, 0.31, 0), '#5a3a26', {wide: 0.32, h: 0.48, deep: 0.15, hol: false})
  flagpole(s, -0.42, 0.42, 0.7)
  przechodzien(s, -0.2, 0.44, v)
})

/** Drapacz chmur: drapie. Chmury przychodzą z całego powiatu. */
export const drapacz = odmiany(3, (s, v, random) => {
  plac(s, 1, '#c4bfb4', [[0.39, 0.4]], v)
  const mur = nth(['#e4dccb', '#c9d3d6', '#d9b9a4'], v)
  const z = -0.06
  let y = pietra(s, prostokat(0.84, 0.78, 0, z), 0, 1, {...HOL, mur: shade(mur, 0.8)}, random, 0.56)
  for (const [k, n] of [7, 5, 4].entries()) {
    const w = 0.84 - k * 0.16
    y = pietra(
      s,
      sciety(w, w - 0.06, 0.08, 0, z),
      y,
      n,
      {mur, szklo: SZKLO, co: 0.18, okno: 0.56, wys: 0.66, lit: 0.6, zebro: shade(mur, 1.08), zebroDeep: 0.022},
      random
    )
    plyta(s, sciety(w + 0.06, w, 0.09, 0, z), y - 0.02, 0.05, shade(mur, 1.1), '#9c9aa0')
  }
  // Drewniana łapka do drapania pleców, model przemysłowy
  const wood = '#c79556'
  beam(s, [0, y, z], [0.02, y + 1.1, z], 0.1, 0.08, wood, {tip: 0.8})
  for (let i = 0; i < 4; i++) {
    const x = -0.12 + i * 0.09
    beam(s, [0.02, y + 1.02, z], [x, y + 1.32, z + 0.02], 0.075, 0.06, wood)
    beam(s, [x, y + 1.3, z + 0.02], [x * 1.1, y + 1.4, z + 0.16], 0.065, 0.05, shade(wood, 0.92), {caps: true})
  }
  // Zadowolona chmura
  s.as({season: 'czysty'}, q => {
    const [cx, cy, cz] = [0.04, y + 1.62, z + 0.12]
    for (const [dx, dy, dz, r] of [
      [0, 0, 0, 0.26],
      [-0.26, -0.04, 0.02, 0.18],
      [0.27, -0.03, 0, 0.19],
      [0.1, 0.13, -0.05, 0.2]
    ] as const)
      q.ico(cx + dx, cy + dy, cz + dz, r, ['#ffffff', '#f2f6fa', '#e6eef5'], {jag: 0.07, squash: 0.78, seed: v + Math.round(dx * 9)})
    const face = wall(cx, cz + 0.235, 0, cy)
    for (const m of [-0.07, 0.07]) plate(q, face, m, 0.02, 0.045, 0.012, '#4b5563', 0.02)
    plate(q, face, 0, -0.05, 0.06, 0.014, '#e08a96', 0.02)
  })
  wejscie(s, wall(0, z + 0.39, 0), '#8a5a38', {wide: 0.32, h: 0.46, deep: 0.13, hol: false})
  przechodzien(s, -0.32, 0.43, v)
})

/** Książkowiec: kto mieszka na okładce, ten nie ma okien od grzbietu */
export const ksiazkowiec = odmiany(3, (s, v, random) => {
  plac(s, 1, '#cfc6b2', [[-0.4, 0.4]], v)
  const covers = ['#a8433a', '#2f5a7a', '#c9972e', '#4f7a52', '#6a4a7a', '#c9683a', '#2f6f6a', '#8a3f5a']
  const n = 10
  let y = 0
  for (let i = 0; i < n; i++) {
    const h = i ? 0.44 + ((i * 5 + v) % 3) * 0.1 : 0.56
    const [w, d] = [0.84 - ((i * 3 + v) % 4) * 0.045, 0.64 - ((i * 7) % 3) * 0.04]
    const turn = i ? (((i * 13 + v * 5) % 7) - 3) * 0.045 : 0
    const c = nth(covers, i * 3 + v * 2)
    const z = -0.06
    const book = (rw: number, rd: number): Plan => obroc(prostokat(rw, rd), turn, 1, 0, z)
    plyta(s, book(w, d), y, 0.045, c)
    plyta(s, book(w, d), y + h - 0.045, 0.045, c)
    // Kartki to okna, a grzbiet jest z tyłu albo z przodu, zależnie od wydania
    const front = i > 0 && (i + v) % 3 === 0
    const pages = book(w - 0.07, d - 0.06)
    pietra(
      s,
      pages,
      y + 0.045,
      1,
      {mur: '#f2ead6', szklo: SZKLO, co: 0.13, okno: 0.55, wys: 0.62, lit: i ? 0.62 : 1, bez: [front ? 0 : 2]},
      random,
      h - 0.09
    )
    const spine = scianyPlanu(book(w, d), y)[front ? 0 : 2]!
    slab(s, spine.w, 0, 0, spine.wide, h, 0.02, c, {from: -0.03})
    for (const t of [0.12, h - 0.15]) plate(s, spine.w, 0, t, spine.wide, 0.022, '#e6c96a', -0.006)
    if (front) letters(s, spine.w, nth(['TOM I', 'POTOP', 'ATLAS'], i + v), 0, h / 2, 0.13, '#f2e2b0', {out: -0.004, bold: 1.4})
    y += h
  }
  // Okulary na wierzchu i zakładka do samej ziemi
  for (const m of [-0.13, 0.13])
    s.cylinder(m, y, 0, 0.1, 0.03, '#33343c', {sides: 9}).cylinder(m, y + 0.012, 0, 0.078, 0.022, '#9cc4d0', {sides: 9})
  s.box(0, y + 0.01, 0, 0.08, 0.02, 0.02, '#33343c')
  for (const m of [-0.22, 0.22]) beam(s, [m, y + 0.02, 0], [m * 0.95, y + 0.02, -0.28], 0.018, 0.018, '#33343c')
  s.as({sway: 0.1}, q => q.quad([0.27, 0.9, 0.31], [0.35, 0.9, 0.31], [0.35, y * 0.62, 0.315], [0.27, y * 0.62, 0.315], '#c9372c'))
  wejscie(s, wall(0, 0.225, 0), '#5a3a26', {wide: 0.3, h: 0.46, deep: 0.15, hol: false})
  przechodzien(s, 0.3, 0.42, v)
})

/** Ołówek: spisywany z natury, temperowany co dekadę */
export const olowek = odmiany(3, (s, v, random) => {
  plac(
    s,
    1,
    '#c9c4b8',
    [
      [0.4, 0.4],
      [-0.4, 0.4]
    ],
    v
  )
  const c = nth(['#e8b52a', '#c9483a', '#3f7fa8'], v)
  const z = -0.05
  const plan = kolo(6, 0.4, 0, z)
  // Gumka na parterze, metalowa skuwka i dwanaście pięter lakieru
  pietra(s, kolo(6, 0.385, 0, z), 0, 1, {...HOL, mur: '#d98a94', co: 0.4, okno: 0.7}, random, 0.56)
  s.cylinder(0, 0.56, z, 0.41, 0.24, '#b9c0c6', {sides: 6, turn: 0})
  bryla(
    s,
    [0.56, 0.62, 0.68, 0.74, 0.8].map((y, i) => ({y, plan: kolo(6, i % 2 ? 0.43 : 0.405, 0, z)})),
    (i, k) => shade('#b9c0c6', 0.85 + ((i + k) % 3) * 0.1)
  )
  const n = 14
  const y = pietra(s, plan, 0.8, n, {mur: c, szklo: T.szyba, co: 0.2, okno: 0.5, wys: 0.52, lit: 0.62}, random)
  for (const [k, {w, wide}] of scianyPlanu(plan, 0.8).entries()) if (k % 2) plate(s, w, 0, 0, wide, n * FLOOR, shade(c, 0.88), 0.003)
  pionowy(s, wall(0, z + 0.348, 0), nth(['HB', '2B', '3H'], v), 0, 4.6, 0.2, shade(c, 0.7), '#ffe9b0')
  // Zatemperowane drewno faluje na styku z lakierem
  const wood = '#e2bd86'
  bryla(
    s,
    [
      {plan, y},
      {plan: kolo(6, 0.13, 0, z), y: y + 1.15}
    ],
    (_, k) => shade(wood, 0.92 + (k % 2) * 0.1)
  )
  for (const {w, wide} of scianyPlanu(plan, y)) s.tri(on(w, -wide / 2, 0, 0.004), on(w, wide / 2, 0, 0.004), on(w, 0, 0.26, -0.052), c)
  bryla(
    s,
    [
      {plan: kolo(6, 0.135, 0, z), y: y + 1.13},
      {plan: kolo(6, 0.012, 0, z), y: y + 1.62}
    ],
    (_, k) => shade('#3a3b44', 0.9 + (k % 2) * 0.3)
  )
  neon(s, q => q.box(0, y + 1.6, z, 0.04, 0.05, 0.04, '#ff4a35'))
  // Strużyny leżą tam, gdzie spadły
  for (const [x, p, a] of [
    [0.3, 0.42, 0.4],
    [-0.24, 0.44, 2]
  ] as const)
    s.add(
      new Shape()
        .lathe(
          0,
          0,
          0,
          [
            [0.055, 0],
            [0.09, 0.035]
          ],
          ['#e2bd86'],
          7
        )
        .lathe(
          0,
          0.004,
          0,
          [
            [0.09, 0.03],
            [0.055, 0]
          ],
          [c],
          7
        ),
      x,
      0.012,
      p,
      a
    )
  wejscie(s, wall(0, z + 0.333, 0), '#5a5f68', {wide: 0.28, h: 0.46, deep: 0.14, hol: false})
  przechodzien(s, 0.14, 0.45, v)
})

import {Shape, shade, type Vec} from '../../kit.ts'
import {turned} from '../tools.ts'
import {around, both, oval, pipe, slate, TAU, Z} from './czesci.ts'
import type {Model} from './forma.ts'

// Pomniki za rozdziały celów: każdy na cokole z tabliczką, a na górze coś, co widać z drugiego końca rynku

const ZLOTO = '#e0ac34'
const ZLOTO_J = '#f6d264'
const ZLOTO_C = '#a97a20'
const GRANIT = '#9b96a0'
const PIASKOWIEC = '#cdbd9c'

/** Schodek, trzon z fazą, gzyms i tabliczka. Zwraca wysokość, na której stoi pomnik. */
function cokol(s: Shape, w: number, h: number, color: string): number {
  s.box(0, 0, 0, w + 0.1, 0.03, w + 0.1, shade(color, 0.82), {top: shade(color, 0.95)})
  s.bevel(0, 0.03, 0, w + 0.03, 0.035, w + 0.03, shade(color, 0.92), {r: 0.012})
  s.bevel(0, 0.065, 0, w, h - 0.1, w, color, {r: 0.016})
  s.bevel(0, h - 0.04, 0, w + 0.045, 0.04, w + 0.045, shade(color, 1.1), {r: 0.014, bottom: true})
  s.as({gloss: 0.7, season: 'czysty'}, q => {
    q.box(0, 0.065 + (h - 0.1) * 0.34, w / 2, w * 0.56, (h - 0.1) * 0.36, 0.008, ZLOTO_C)
    for (const k of [0.12, 0.22]) q.box(0, 0.065 + (h - 0.1) * (0.34 + k), w / 2 + 0.005, w * 0.4, 0.008, 0.004, ZLOTO_J)
  })
  return h
}

const zloto = (s: Shape, draw: (q: Shape) => void): void => void s.as({gloss: 0.85}, draw)

// --- Złota Łopata ---

const lopata: Model = f => {
  const y = cokol(f.s, 0.36, 0.22, GRANIT)
  // Grudka ziemi, w którą ją wbito
  f.s.ico(0, y + 0.005, 0, 0.12, [Z.ziemia, shade(Z.ziemia, 0.85), shade(Z.ziemia, 1.12)], {squash: 0.5, jag: 0.16, flat: 0.1, seed: 4})
  const s = new Shape()
  s.as({gloss: 0.85}, q => {
    slate(
      q,
      [
        [-0.055, 0.14],
        [-0.055, 0.03],
        [-0.03, -0.03],
        [0, -0.05],
        [0.03, -0.03],
        [0.055, 0.03],
        [0.055, 0.14]
      ],
      0.016,
      ZLOTO_C,
      ZLOTO
    )
    q.box(0, 0.06, 0.009, 0.014, 0.1, 0.008, ZLOTO_J)
    both(m => q.box(m * 0.036, 0.138, 0, 0.042, 0.014, 0.03, ZLOTO_J))
    q.cylinder(0, 0.13, 0, 0.014, 0.44, ZLOTO, {sides: 7})
    q.barrel(0, 0.585, 0, 0.014, 0.13, ZLOTO_J, {sides: 7})
    both(m =>
      pipe(
        q,
        [
          [m * 0.058, 0.585, 0],
          [m * 0.03, 0.54, 0],
          [0, 0.51, 0]
        ],
        0.01,
        ZLOTO,
        5
      )
    )
  })
  f.s.add(turned(s, 0, 0.09), 0.012, y + 0.05, 0, 0.16)
}

// --- Pomnik Kanapki ---

const kromka = (q: Shape, y: number, k: number): void => {
  const plan: [number, number][] = [
    [-0.15, 0.1],
    [-0.15, -0.06],
    [-0.11, -0.115],
    [0, -0.105],
    [0.11, -0.115],
    [0.15, -0.06],
    [0.15, 0.1]
  ]
  q.prism(
    plan.map(([x, z]) => [x * k, z * k]),
    y,
    0.036,
    '#b97a3a',
    {top: '#f0d9a6', bottom: true}
  )
}
const kanapka: Model = f => {
  const y = cokol(f.s, 0.34, 0.3, PIASKOWIEC)
  const s = new Shape()
  s.as({season: 'czysty'}, q => {
    kromka(q, 0, 1)
    // Sałata wystaje falbanką, a ser rogami
    around(13, (c, n, i) => q.ico(c * 0.125, 0.043, n * 0.085, 0.034, [i % 2 ? '#7cbb3c' : '#5fa12f'], {squash: 0.35, jag: 0.25, seed: i}))
    q.bevel(0, 0.05, 0.004, 0.29, 0.014, 0.21, '#ffc93c', {r: 0.005, bottom: true})
    for (const [x, z] of [
      [-0.075, 0.045],
      [0.075, 0.04],
      [0, -0.035]
    ] as const)
      q.cylinder(x, 0.064, z, 0.056, 0.014, '#d8392f', {sides: 11, top: '#ef6a54'})
    q.bevel(0, 0.078, 0, 0.27, 0.02, 0.2, '#ef9aa0', {r: 0.008, bottom: true})
    kromka(q, 0.098, 1)
  })
  s.as({gloss: 0.5, season: 'czysty'}, q => {
    q.cylinder(0, 0.13, 0, 0.004, 0.13, Z.drewnoJ, {sides: 4})
    q.ico(0, 0.268, 0, 0.02, '#4f8a3a', {squash: 0.85})
    q.ico(0, 0.272, 0.016, 0.007, '#d8392f')
  })
  f.s.box(0, y, -0.02, 0.05, 0.12, 0.05, GRANIT, {taper: 0.7})
  f.s.add(turned(s, 0.52), 0, y + 0.1, 0.02)
}

// --- Gołąb na Cokole ---

function ptak(q: Shape, x: number, y: number, z: number, k: number, kolory: readonly [string, string, string, string], obrot = 0): void {
  const s = new Shape()
  const [cialo, skrzydlo, glowa, dziob] = kolory
  s.as({gloss: kolory[0] === ZLOTO ? 0.85 : 0.1}, p => {
    p.ico(0, 0.12, 0, 0.085, [cialo, shade(cialo, 1.08), shade(cialo, 0.93)], {detail: k > 1 ? 1 : 0, squash: 0.9})
    p.ico(0, 0.135, 0.05, 0.062, [cialo, shade(cialo, 1.12)], {detail: k > 1 ? 1 : 0})
    p.cylinder(0, 0.17, 0.062, 0.036, 0.07, glowa, {sides: 8, r2: 0.03})
    p.ico(0, 0.26, 0.068, 0.041, glowa, {detail: k > 1 ? 1 : 0})
    p.box(0, 0.246, 0.118, 0.016, 0.014, 0.034, dziob, {taper: 0.5, bottom: true})
    both(m => {
      p.box(m * 0.032, 0.262, 0.092, 0.012, 0.013, 0.013, '#26262e')
      p.ico(m * 0.054, 0.13, -0.03, 0.055, [skrzydlo, shade(skrzydlo, 0.9)], {squash: 0.95, seed: 3})
      p.cylinder(m * 0.03, 0, 0.012, 0.008, 0.055, dziob, {sides: 4})
      p.box(m * 0.03, 0, 0.026, 0.03, 0.008, 0.044, dziob)
    })
    p.quad([-0.045, 0.12, -0.065], [0.045, 0.12, -0.065], [0.06, 0.085, -0.175], [-0.06, 0.085, -0.175], skrzydlo)
    p.quad([-0.06, 0.077, -0.175], [0.06, 0.077, -0.175], [0.045, 0.105, -0.065], [-0.045, 0.105, -0.065], shade(skrzydlo, 0.75))
  })
  q.add(s, x, y, z, obrot, k)
}
const golab: Model = f => {
  const y = cokol(f.s, 0.34, 0.34, GRANIT)
  ptak(f.s, 0, y, -0.01, 1.45, [ZLOTO, ZLOTO_C, ZLOTO, ZLOTO_J], 0.3)
  const szary = ['#8b93a3', '#6a7180', '#5b6b80', '#e59a5a'] as const
  // Dwa prawdziwe: jeden na głowie, drugi czeka, aż się zwolni
  ptak(f.s, 0.03, y + 0.43, 0.085, 0.4, szary, -0.6)
  ptak(f.s, -0.155, y, 0.13, 0.42, szary, 0.9)
}

// --- Kamienny Bilet ---

const bilet: Model = f => {
  const y = cokol(f.s, 0.34, 0.2, GRANIT)
  // Ząbki na obu bokach, jak po oderwaniu z bloczka
  const bok = (x: number, m: 1 | -1): [number, number][] =>
    Array.from({length: 13}, (_, i): [number, number] => [x + (i % 2 ? m * 0.014 : 0), m > 0 ? i * 0.035 : 0.42 - i * 0.035])
  const obrys: [number, number][] = [...bok(0.15, 1), ...bok(-0.15, -1)]
  const s = new Shape()
  slate(s, obrys, 0.06, shade(PIASKOWIEC, 0.85), PIASKOWIEC)
  s.as({season: 'czysty'}, q => {
    q.box(0, 0.335, 0.03, 0.22, 0.05, 0.006, Z.czerwien)
    for (const [i, w] of [0.2, 0.15, 0.18].entries())
      q.box(-(0.2 - w) / 2, 0.285 - i * 0.032, 0.03, w, 0.012, 0.005, shade(PIASKOWIEC, 0.6))
    // Kod kreskowy, którego nie odczyta żaden kasownik
    for (let i = 0; i < 11; i++) q.box(-0.095 + i * 0.019, 0.06, 0.03, i % 3 ? 0.005 : 0.011, 0.1, 0.005, Z.czern)
  })
  f.s.add(turned(s, 0, -0.06), 0, y - 0.004, 0, 0.1)
}

// --- Pomnik Zawiadowcy ---

const zawiadowca: Model = f => {
  const y = cokol(f.s, 0.3, 0.26, PIASKOWIEC)
  zloto(f.s, q => {
    both(m => {
      q.bevel(m * 0.034, y, 0.006, 0.05, 0.03, 0.08, ZLOTO_C, {r: 0.008})
      q.bevel(m * 0.034, y + 0.028, 0, 0.048, 0.13, 0.05, ZLOTO_C, {r: 0.01})
    })
    q.bevel(0, y + 0.15, 0, 0.14, 0.19, 0.088, ZLOTO, {r: 0.022, bottom: true})
    for (let i = 0; i < 3; i++) q.ico(0, y + 0.19 + i * 0.048, 0.046, 0.009, ZLOTO_J)
    q.ico(0, y + 0.41, 0, 0.074, ZLOTO, {detail: 1})
    q.box(0, y + 0.392, 0.07, 0.07, 0.016, 0.016, ZLOTO_C, {bottom: true})
    both(m => q.box(m * 0.026, y + 0.425, 0.066, 0.013, 0.014, 0.01, '#5d4312'))
    // Czapka: otok, denko i daszek
    q.cylinder(0, y + 0.45, 0, 0.07, 0.03, ZLOTO_C, {sides: 10})
    q.cylinder(0, y + 0.48, 0, 0.074, 0.028, ZLOTO, {sides: 10, r2: 0.084, top: ZLOTO_J})
    q.box(0, y + 0.45, 0.072, 0.09, 0.009, 0.05, ZLOTO_C, {bottom: true})
    pipe(
      q,
      [
        [-0.07, y + 0.32, 0],
        [-0.1, y + 0.24, 0.012],
        [-0.085, y + 0.17, 0.03]
      ],
      0.022,
      ZLOTO,
      6
    )
    pipe(
      q,
      [
        [0.07, y + 0.32, 0],
        [0.125, y + 0.37, 0.02],
        [0.13, y + 0.47, 0.03]
      ],
      0.022,
      ZLOTO,
      6
    )
    q.cylinder(0.13, y + 0.46, 0.03, 0.007, 0.1, ZLOTO_C, {sides: 5})
  })
  // Lizak jest jedyną rzeczą, którą ktoś co roku maluje
  f.s.as({gloss: 0.5, season: 'czysty'}, q => {
    q.barrel(0.13, y + 0.6, 0.03, 0.058, 0.014, '#f3efe6', {along: 'z', sides: 14})
    q.barrel(0.13, y + 0.6, 0.03, 0.042, 0.02, '#2f9a55', {along: 'z', sides: 14})
  })
}

// --- Zegar bez Wskazówek ---

const zegar: Model = f => {
  const y = cokol(f.s, 0.28, 0.16, GRANIT)
  f.s.lathe(
    0,
    y,
    0,
    [
      [0.07, 0],
      [0.05, 0.04],
      [0.026, 0.09],
      [0.022, 0.34],
      [0.04, 0.38],
      [0.03, 0.4]
    ],
    Z.zelazo,
    9
  )
  const cy = y + 0.53
  f.s.as({gloss: 0.5}, q => q.barrel(0, cy, 0, 0.15, 0.1, Z.zelazo, {along: 'z', sides: 18}))
  zloto(f.s, q => {
    both(m => {
      const ring = Array.from({length: 15}, (_, i): Vec => [
        Math.cos((i / 14) * TAU) * 0.145,
        cy + Math.sin((i / 14) * TAU) * 0.145,
        m * 0.05
      ])
      q.tube(ring, 0.011, ZLOTO, {sides: 3, caps: false})
    })
    q.lathe(
      0,
      cy + 0.145,
      0,
      [
        [0.03, 0],
        [0.02, 0.02],
        [0.026, 0.045],
        [0, 0.085]
      ],
      ZLOTO,
      7
    )
  })
  f.s.as({season: 'czysty'}, q => {
    both(m => {
      q.barrel(0, cy, m * 0.046, 0.134, 0.016, '#fbf6e6', {along: 'z', sides: 18})
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * TAU
        const gruba = i % 3 === 0
        q.box(Math.cos(a) * 0.108, cy + Math.sin(a) * 0.108 - 0.008, m * 0.056, gruba ? 0.02 : 0.01, gruba ? 0.02 : 0.01, 0.006, Z.czern)
      }
      // Środek jest, tylko nie ma na czym się kręcić
      q.barrel(0, cy, m * 0.056, 0.012, 0.012, Z.czerwien, {along: 'z', sides: 7})
    })
  })
}

// --- Parowóz na Postumencie ---

const parowoz: Model = f => {
  const c = PIASKOWIEC
  f.s.box(0, 0, 0, 0.66, 0.03, 0.34, shade(c, 0.82), {top: shade(c, 0.95)})
  f.s.bevel(0, 0.03, 0, 0.6, 0.15, 0.27, c, {r: 0.016})
  f.s.bevel(0, 0.18, 0, 0.64, 0.03, 0.31, shade(c, 1.1), {r: 0.012, bottom: true})
  f.s.as({gloss: 0.7, season: 'czysty'}, q =>
    q.box(0, 0.075, 0.135, 0.22, 0.06, 0.008, ZLOTO_C).box(0, 0.1, 0.14, 0.16, 0.01, 0.004, ZLOTO_J)
  )
  const y = 0.21
  both(m => f.s.box(0, y, m * 0.06, 0.6, 0.012, 0.014, Z.stal))
  for (let i = 0; i < 5; i++) f.s.box(-0.24 + i * 0.12, y - 0.002, 0, 0.03, 0.008, 0.2, Z.drewnoC)
  const czarny = '#2b2f38'
  f.s.as({gloss: 0.6}, q => {
    q.box(0, y + 0.06, 0, 0.5, 0.022, 0.13, '#8f2b24', {bottom: true})
    q.barrel(0.07, y + 0.145, 0, 0.066, 0.3, czarny, {sides: 10})
    q.barrel(0.225, y + 0.145, 0, 0.07, 0.016, shade(czarny, 1.5), {sides: 10})
    q.bevel(-0.16, y + 0.08, 0, 0.15, 0.17, 0.15, czarny, {r: 0.01, bottom: true})
    q.bevel(-0.165, y + 0.25, 0, 0.19, 0.022, 0.185, '#8f2b24', {r: 0.01, bottom: true})
    both(m => q.box(-0.16, y + 0.165, m * 0.075, 0.075, 0.055, 0.006, '#f5d98a'))
    q.lathe(
      0.16,
      y + 0.2,
      0,
      [
        [0.024, 0],
        [0.022, 0.05],
        [0.04, 0.085],
        [0.036, 0.092]
      ],
      czarny,
      8
    )
    both(m => {
      for (const x of [-0.13, 0, 0.12]) {
        q.barrel(x, y + 0.058, m * 0.072, 0.046, 0.02, '#8f2b24', {along: 'z', sides: 9})
        q.barrel(x, y + 0.058, m * 0.084, 0.014, 0.006, ZLOTO_J, {along: 'z', sides: 4})
      }
      q.box(-0.005, y + 0.05, m * 0.09, 0.28, 0.012, 0.008, Z.chrom, {bottom: true})
      q.ico(0.262, y + 0.075, m * 0.045, 0.014, Z.grafit)
    })
  })
  zloto(f.s, q => {
    q.ico(0.06, y + 0.215, 0, 0.03, ZLOTO, {squash: 1.1})
    for (const x of [-0.03, 0.13]) q.barrel(x, y + 0.145, 0, 0.0685, 0.01, ZLOTO_J, {sides: 10})
    q.ico(0.236, y + 0.215, 0, 0.018, ZLOTO_J)
  })
  // Dym z waty szklanej, żeby dzieci nie pytały
  f.s.as({season: 'czysty'}, q => {
    for (const [x, dy, r] of [
      [0.155, 0.32, 0.03],
      [0.125, 0.365, 0.042],
      [0.075, 0.415, 0.052]
    ] as const)
      q.ico(x, y + dy, 0, r, ['#f4f4f6', '#dfe2e8'], {jag: 0.14, seed: Math.round(r * 999)})
  })
}

// --- Globus z Torem ---

const globus: Model = f => {
  const y = cokol(f.s, 0.34, 0.24, GRANIT)
  const r = 0.17
  const cy = y + 0.27
  f.s.lathe(
    0,
    y,
    0,
    [
      [0.1, 0],
      [0.06, 0.03],
      [0.03, 0.07],
      [0.05, 0.11]
    ],
    ZLOTO_C,
    10
  )
  f.s.as({gloss: 0.7, season: 'czysty'}, q => q.ico(0, cy, 0, r, ['#2f78b0', '#3a86bf', '#2a6da3'], {detail: 1}))
  // Lądy są trochę z pamięci
  f.s.as({season: 'czysty'}, q => {
    for (const [a, b, k, seed] of [
      [0.3, 0.45, 0.085, 1],
      [0.9, -0.1, 0.07, 2],
      [2.1, 0.35, 0.09, 3],
      [3.2, -0.25, 0.075, 4],
      [4.1, 0.5, 0.07, 5],
      [5.2, -0.05, 0.095, 6]
    ] as const) {
      const ring = Math.cos(b) * (r - 0.035)
      q.ico(Math.cos(a) * ring, cy + Math.sin(b) * (r - 0.035), Math.sin(a) * ring, k * 0.72, ['#5f9f46', '#6fae50', '#8fb04a'], {
        jag: 0.2,
        seed
      })
    }
  })
  // Tor biegnie ukosem dookoła, a po nim jedzie jeden uparty pociąg
  const tor = new Shape()
  const R = r + 0.035
  tor.as({gloss: 0.8}, q => {
    for (const z of [-0.026, 0.026])
      q.tube(
        Array.from({length: 19}, (_, i): Vec => [Math.cos((i / 18) * TAU) * R, z, Math.sin((i / 18) * TAU) * R]),
        0.007,
        ZLOTO_J,
        {sides: 3, caps: false}
      )
  })
  around(12, (c, s, i) => {
    const a = (i / 12) * TAU
    tor.add(new Shape().box(0, -0.036, 0, 0.022, 0.072, 0.012, ZLOTO_C), c * R, 0, s * R, -a)
  })
  for (const [i, kolor] of ['#cf3a2e', '#f0bf2a', '#f0bf2a'].entries()) {
    const a = 1.15 + i * 0.33
    const wagon = new Shape()
    wagon.as({gloss: 0.6, season: 'czysty'}, q => {
      q.bevel(0, -0.026, 0, 0.05, 0.052, 0.072, kolor, {r: 0.01, bottom: true})
      q.box(0.026, -0.01, 0, 0.004, 0.022, 0.048, '#dff0fa', {bottom: true})
    })
    tor.add(wagon, Math.cos(a) * (R + 0.026), 0, Math.sin(a) * (R + 0.026), -a)
  }
  f.s.add(turned(tor, 0.42, 0.2), 0, cy, 0)
  zloto(f.s, q => {
    q.ico(0, cy + r + 0.012, 0, 0.022, ZLOTO_J)
    // Łuk, który trzyma oś
    pipe(
      q,
      oval(r + 0.075, r + 0.075, 18)
        .slice(10, 18)
        .map(([x, h]): Vec => [x, cy + h, 0]),
      0.011,
      ZLOTO,
      4
    )
  })
}

export const MODELE_POMNIKI: Record<string, Model> = {
  'pomnik-lopata': lopata,
  'pomnik-kanapka': kanapka,
  'pomnik-golab': golab,
  'pomnik-bilet': bilet,
  'pomnik-zawiadowca': zawiadowca,
  'pomnik-zegar': zegar,
  'pomnik-parowoz': parowoz,
  'pomnik-globus': globus
}

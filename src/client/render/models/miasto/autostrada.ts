import {Shape, shade, type Vec} from '../../kit.ts'
import {variants} from '../tools.ts'
import {letters, neon, plate, T, wall} from './klocki.ts'

// Wyposażenie szybkiej drogi: tablice, poduszka przed barierą i zakończenie bariery. +Z patrzy na kierowcę.

const TAU = Math.PI * 2
const NIEBIESKI = '#2361ad'
const BIEL = '#f7f5ee'

type Punkt = readonly [number, number]

/** Płaski kształt na tablicy, podany od lewego dołu przeciwnie do zegara */
function ksztalt(s: Shape, z: number, points: readonly Punkt[], color: string): void {
  const v = ([x, y]: Punkt): Vec => [x, y, z]
  for (let i = 2; i < points.length; i++) s.tri(v(points[0]!), v(points[i - 1]!), v(points[i]!), color)
}

export type Tablica = 'autostrada' | 'ekspresowka' | 'koniec-autostrada' | 'koniec-ekspresowka'
const [W, H, Y] = [0.25, 0.27, 0.33]

/** Dwie jezdnie uciekające do horyzontu i wiadukt nad nimi */
function autostrada(s: Shape, z: number): void {
  const y = Y + H / 2
  for (const k of [-1, 1]) {
    const jezdnia: Punkt[] = [
      [k * 0.012, y - 0.1],
      [k * 0.084, y - 0.1],
      [k * 0.03, y + 0.1],
      [k * 0.007, y + 0.1]
    ]
    ksztalt(s, z, k > 0 ? jezdnia : jezdnia.toReversed(), BIEL)
  }
  const wiadukt: Punkt[] = [
    [-0.1, y + 0.012],
    [0.1, y + 0.012],
    [0.1, y + 0.036],
    [-0.1, y + 0.036]
  ]
  ksztalt(
    s,
    z + 0.001,
    wiadukt.map(([a, b], i) => [a, b + (i < 2 ? -0.008 : 0.008)]),
    NIEBIESKI
  )
  ksztalt(s, z + 0.002, wiadukt, BIEL)
}

/** Auto od przodu, trochę zdziwione */
function auto(s: Shape, z: number): void {
  const y = Y + H / 2 - 0.02
  ksztalt(
    s,
    z,
    [
      [-0.085, y - 0.05],
      [0.085, y - 0.05],
      [0.09, y - 0.005],
      [0.075, y + 0.02],
      [-0.075, y + 0.02],
      [-0.09, y - 0.005]
    ],
    BIEL
  )
  ksztalt(
    s,
    z,
    [
      [-0.072, y + 0.02],
      [0.072, y + 0.02],
      [0.045, y + 0.085],
      [-0.045, y + 0.085]
    ],
    BIEL
  )
  ksztalt(
    s,
    z + 0.001,
    [
      [-0.055, y + 0.024],
      [0.055, y + 0.024],
      [0.037, y + 0.071],
      [-0.037, y + 0.071]
    ],
    NIEBIESKI
  )
  for (const k of [-1, 1]) {
    ksztalt(
      s,
      z,
      [
        [k * 0.062 - 0.017, y - 0.08],
        [k * 0.062 + 0.017, y - 0.08],
        [k * 0.062 + 0.017, y - 0.045],
        [k * 0.062 - 0.017, y - 0.045]
      ],
      BIEL
    )
    ksztalt(
      s,
      z + 0.001,
      Array.from({length: 7}, (_, i): Punkt => [k * 0.055 + Math.cos((i / 7) * TAU) * 0.015, y - 0.014 + Math.sin((i / 7) * TAU) * 0.015]),
      NIEBIESKI
    )
  }
}

const tablice = new Map<Tablica, Shape>()
/** Tablica na dwóch słupkach: początek albo koniec autostrady i ekspresówki, a pod nią dopisek kogoś z zarządu dróg */
export function tablica(kind: Tablica): Shape {
  let s = tablice.get(kind)
  if (s) return s
  s = new Shape()
  const koniec = kind.startsWith('koniec')
  for (const x of [-0.085, 0.085])
    s.box(x, -0.05, -0.004, 0.016, Y + H - 0.01, 0.016, T.stal).box(x, 0, -0.004, 0.034, 0.018, 0.034, '#9aa1ab')
  // Z tyłu tablica jest goła blacha
  s.bevel(0, Y, 0.005, W, H, 0.012, '#a3abb4', {r: 0.006, bottom: true})
  s.box(0, Y + 0.002, 0.0095, W - 0.004, H - 0.004, 0.006, BIEL, {bottom: true})
  s.box(0, Y + 0.01, 0.0112, W - 0.02, H - 0.02, 0.006, NIEBIESKI, {bottom: true})
  s.box(0, Y + 0.02, -0.003, W - 0.05, 0.012, 0.01, T.stal).box(0, Y + H - 0.04, -0.003, W - 0.05, 0.012, 0.01, T.stal)
  neon(
    s,
    q => {
      if (kind.endsWith('autostrada')) autostrada(q, 0.0158)
      else auto(q, 0.0158)
      if (koniec)
        ksztalt(
          q,
          0.0195,
          [
            [-0.108, Y + 0.018],
            [-0.088, Y + 0.018],
            [0.108, Y + H - 0.018],
            [0.088, Y + H - 0.018]
          ],
          '#d8342a'
        )
    },
    0.22
  )
  s.box(0, Y - 0.078, 0.004, 0.22, 0.058, 0.012, T.czern, {bottom: true})
  s.box(0, Y - 0.075, 0.005, 0.214, 0.052, 0.012, T.zolty, {bottom: true})
  letters(s, wall(0, 0.011, 0), koniec ? 'BYŁO MIŁO' : 'NO TO JAZDA', 0, Y - 0.049, 0.021, T.czern, {out: 0.002, bold: 1.3})
  tablice.set(kind, s)
  return s
}

/** Poduszka zderzeniowa przed barierą i znak, z której strony ją objechać. Stoi czołem do tych, którzy jadą na nią. */
export const poduszka = variants(1, () => {
  const s = new Shape()
  s.box(0, 0, -0.1, 0.086, 0.014, 0.26, '#6f7681')
  for (let i = 0; i < 3; i++) {
    const z = -0.17 + i * 0.07
    s.bevel(0, 0.012, z, 0.078 - i * 0.006, 0.108 - i * 0.008, 0.058, i % 2 ? '#3a3e49' : '#eab92f', {r: 0.008})
  }
  s.bevel(0, 0.012, 0.032, 0.07, 0.1, 0.03, '#eab92f', {r: 0.01})
  neon(
    s,
    q => {
      // Jodełka rozchodzi się na boki, bo tu rozjeżdżają się dwa kierunki
      for (const y of [0.026, 0.056])
        for (const k of [-1, 1]) {
          const pas: Punkt[] = [
            [0, y + 0.018],
            [k * 0.027, y],
            [k * 0.027, y + 0.016],
            [0, y + 0.034]
          ]
          ksztalt(q, 0.0481, k > 0 ? pas : pas.toReversed(), T.czern)
        }
    },
    0.12
  )
  s.box(0, 0.1, -0.03, 0.014, 0.28, 0.014, T.stal)
  const y = 0.4
  const kolo = (r: number): Punkt[] =>
    Array.from({length: 12}, (_, i): Punkt => [Math.cos((i / 12) * TAU) * r, y + Math.sin((i / 12) * TAU) * r])
  s.barrel(0, y, -0.02, 0.064, 0.008, '#8b94a1', {along: 'z', sides: 12})
  neon(
    s,
    q => {
      ksztalt(q, -0.0145, kolo(0.064), BIEL)
      ksztalt(q, -0.0135, kolo(0.057), NIEBIESKI)
      // Strzałka w prawo na dół
      const c = Math.SQRT1_2
      const at = (a: number, b: number): Punkt => [(a + b) * c, y + (b - a) * c]
      ksztalt(q, -0.0125, [at(-0.035, -0.008), at(0.006, -0.008), at(0.006, 0.008), at(-0.035, 0.008)], BIEL)
      ksztalt(q, -0.0125, [at(0.004, -0.026), at(0.042, 0), at(0.004, 0.026)], BIEL)
    },
    0.2
  )
  return s
})

/** Pasiasta tabliczka na końcu bariery; `v` 1 to jej lewa odmiana, z paskami w drugą stronę */
export const konczyBariere = variants(2, v => {
  const s = new Shape()
  const k = v ? -1 : 1
  s.box(0, -0.03, -0.006, 0.012, 0.2, 0.012, T.stal)
  s.box(0, 0.045, 0.002, 0.052, 0.14, 0.008, BIEL, {bottom: true})
  const w = wall(0, 0.006, 0)
  plate(s, w, 0, 0.049, 0.046, 0.132, T.zolty, 0.001)
  for (let i = 0; i < 3; i++) {
    const y = 0.052 + i * 0.042
    const pas: Punkt[] = [
      [-0.023, y + (k > 0 ? 0 : 0.02)],
      [0.023, y + (k > 0 ? 0.02 : 0)],
      [0.023, y + (k > 0 ? 0.041 : 0.021)],
      [-0.023, y + (k > 0 ? 0.021 : 0.041)]
    ]
    ksztalt(s, 0.0078, pas, shade(T.czern, 1.1))
  }
  return s
})
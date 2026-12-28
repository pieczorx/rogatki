import {FLOOR} from '../../../../../shared/skala.ts'
import {Shape, shade, type Vec} from '../../../kit.ts'
import {
  balcony,
  door,
  figure,
  flatRoof,
  glass,
  lawn,
  letters,
  nth,
  on,
  pane,
  parked,
  paving,
  plate,
  shell,
  shine,
  sign,
  slab,
  T,
  thuja,
  wall,
  wallOf
} from '../../miasto/klocki.ts'
import {beam, stick, turned} from '../../tools.ts'
import {krag, odmiany, placek} from '../czesci.ts'
import {czesc, elipsy, okragla} from '../uslugi/klocki.ts'

// Wieżowce z żartem: z daleka kaktus, butelka i żyrafa, z bliska okna, balkony i kredyty. Front na +Z.

const {PI, cos, sin} = Math
const TAU = PI * 2

/** Rząd okien dookoła okrągłej wieży */
function pas(
  s: Shape,
  x: number,
  z: number,
  y: number,
  r: number,
  h: number,
  n: number,
  random: () => number,
  o: {glass?: string; lit?: number} = {}
): void {
  glass(s, q => {
    for (let i = 0; i < n; i++) {
      const t = ((i + 0.5) / n) * TAU
      const w = okragla(x, z, r * cos(PI / n) + 0.004, t)
      plate(q, w, 0, y, ((TAU * r) / n) * 0.62, h, o.glass ?? T.szyba, 0.002, random() < (o.lit ?? 0.65) ? 1 : 0)
    }
  })
}

/** Kawalerki Premium: pudełka po butach ustawione jedno na drugim */
export const patowiezowiec = odmiany(3, (s, v, random) => {
  paving(s, 0, 0, 0.99, 0.99, 0.25, '#b0aca2')
  const PUDLA = nth(
    [
      ['#e8c15a', '#d8745a', '#6fa8a0', '#e4dccb', '#8c7bb8'],
      ['#5f9ac0', '#e4dccb', '#e8875a', '#7fae6a', '#d8a0b4'],
      ['#c9564a', '#e8b04a', '#4f7f8a', '#efe6d2', '#a8b45a']
    ] as const,
    v
  )
  const [w, d, z] = [0.66, 0.6, -0.1]
  const n = 12
  const P = 0.42
  const h = 0.44 + n * P
  // Trzon z windą, do którego przyczepione są klitki
  shell(s, 0, 0, z, w * 0.62, h + 0.1, d * 0.72, '#8f8d8a')
  s.box(0, 0, z, w, 0.44, d, '#5a5f68')
  const f = wallOf(0, z, w, d, 0)
  s.as({season: 'czysty'}, q => plate(q, f, -0.12, 0.06, 0.34, 0.3, '#ffcf8a', 0.006, 1))
  door(s, f, 0.2, '#e8c15a', {wide: 0.15, h: 0.36, step: false})
  sign(s, f, 'OD 9 M', 0, 0.39, 0.09, '#d8342a', '#ffffff', {neon: 1, wide: w + 0.12, deep: 0.09})
  for (let r = 0; r < n; r++) {
    const y = 0.5 + r * P
    for (const k of [0, 1] as const)
      for (const m of [0, 1]) {
        // Każde pudełko trochę inaczej wysunięte
        const los = ((r * 7 + k * 3 + m * 5 + v) % 5) - 2
        const x = (m ? 0.165 : -0.165) + los * 0.012
        const zz = z + (k ? -0.15 : 0.15) + (k ? -1 : 1) * Math.abs(los) * 0.02
        const c = nth(PUDLA, r * 2 + k + m * 3)
        s.box(x, y, zz, 0.318, 0.395, 0.29, c, {bottom: true, top: shade(c, 0.85)})
        const q = wallOf(x, zz, 0.318, 0.29, k ? 2 : 0, y)
        if ((r + m + k) % 3) {
          pane(s, q, -0.05, 0.1, 0.13, 0.17, random, {frame: '#f7f3ea', lit: 0.75})
          if ((r * 3 + m) % 4 === 0) slab(s, q, 0.1, 0.05, 0.075, 0.06, 0.05, '#dfe2e0')
        } else {
          plate(s, q, 0, 0.03, 0.2, 0.26, '#f7f3ea', 0.004)
          s.as({season: 'czysty', gloss: 0.7}, g => plate(g, q, 0, 0.04, 0.18, 0.24, T.szyba, 0.008, random() < 0.75 ? 1 : 0))
          if (!k && r && r % 4 !== 3) balcony(s, q, 0, 0.03, 0.24, '#33343c', {deep: 0.06, h: 0.09, stuff: r % 4 === 1 ? 2 : 0})
        }
        const bok = wallOf(x, zz, 0.318, 0.29, m ? 1 : 3, y)
        s.as({season: 'czysty', gloss: 0.7}, g => plate(g, bok, 0, 0.12, 0.09, 0.14, T.szyba, 0.004, random() < 0.7 ? 1 : 0))
      }
  }
  // Na dachu ostatnia klitka z ceną i dźwigiem na szafę
  flatRoof(s, 0, 0.5 + n * P, z, w, d, '#5a5f68', {h: 0.05})
  const y = 0.52 + n * P
  s.box(-0.12, y, z, 0.24, 0.26, 0.24, '#e4dccb', {top: '#8f8d8a'})
  pane(s, wall(-0.12, z + 0.12, 0), 0, y + 0.08, 0.1, 0.1, random, {frame: '#33343c', lit: 1})
  s.box(-0.05, y + 0.26, z - 0.05, 0.02, 0.24, 0.02, T.stal)
  beam(s, [0.12, y, z], [0.36, y + 0.4, z + 0.12], 0.03, 0.03, '#f0b41c', {caps: true})
  s.box(0.36, y - 0.5, z + 0.2, 0.004, 0.9, 0.004, '#33343c')
  s.box(0.36, y - 0.62, z + 0.22, 0.09, 0.13, 0.06, '#8a5a33', {bottom: true})
  figure(s, -0.36, 0.34, 0.33, '#2f3a52', {hair: '#33343c'})
  s.box(-0.3, 0.15, 0.39, 0.06, 0.08, 0.01, '#f7f5ee', {bottom: true})
  figure(s, -0.2, 0.38, 0.33, '#f0bf2a')
  figure(s, -0.08, 0.4, 0.33, '#ef8fa6', {hair: '#c98a3f'})
  s.box(0.38, 0, 0.36, 0.16, 0.13, 0.08, '#4a7a8a').box(0.38, 0.13, 0.33, 0.16, 0.1, 0.03, '#4a7a8a')
  thuja(s, 0.44, -0.42, 0.4, v)
  thuja(s, -0.44, -0.42, 0.4, v)
  return void shine(s, 0, 0.3, 1.1, '#ffe0a8', 1)
})

/** Kaktusowiec: żebra, ramiona i kwiat, w którym mieszka zarząd */
export const kaktusowiec = odmiany(3, (s, v, random) => {
  const c = nth(['#4f9a5a', '#3f8a78', '#6fa04a'], v)
  const kwiat = nth(['#ef5f9a', '#f0a02a', '#f7e06a'], v)
  s.as({season: 'zwykly'}, q => q.box(0, 0, 0, 0.99, 0.02, 0.99, '#d8b87a'))
  placek(s, 0.1, 0.3, 0.2, '#c9a868', v)
  // Doniczka to parter
  const z = -0.08
  s.lathe(
    0,
    0.0,
    z,
    [
      [0.33, 0],
      [0.4, 0.44],
      [0.44, 0.45],
      [0.44, 0.58],
      [0.38, 0.58],
      [0.37, 0.54]
    ],
    ['#c9683f', '#b8593a', '#d8784a', '#b8593a', '#8a4a30'],
    12
  )
  s.cylinder(0, 0.5, z, 0.38, 0.045, '#6b4a33', {sides: 10})
  door(s, okragla(0, z, 0.355), 0, '#3f6a4a', {wide: 0.19, h: 0.36, step: false, frame: '#f4e6c4', lamp: true})
  for (const t of [0.75, -0.75, 1.5, -1.5]) pane(s, okragla(0, z, 0.36, t), 0, 0.14, 0.13, 0.18, random, {frame: '#f4e6c4', lit: 1})
  // Żebrowany pień
  const zebra = (x: number, y0: number, h: number, r: number, zz: number, n = 20): void => {
    const pr: [number, number][] = [
      [0.86, 0],
      [1, h * 0.06],
      [1, h * 0.86],
      [0.86, h * 0.94],
      [0.5, h * 0.99],
      [0.02, h]
    ]
    const p = (i: number, k: number): Vec => {
      const R = r * pr[k]![0] * (i % 2 ? 0.86 : 1)
      const t = (i / n) * TAU
      return [x + cos(t) * R, y0 + pr[k]![1], zz - sin(t) * R]
    }
    s.as({season: 'odsniezany'}, q => {
      for (let i = 0; i < n; i++)
        for (let k = 0; k < pr.length - 1; k++)
          q.quad(p(i, k), p(i + 1, k), p(i + 1, k + 1), p(i, k + 1), i % 2 ? shade(c, 0.86) : shade(c, 1.04))
    })
  }
  const H = 5.0
  zebra(0, 0.52, H, 0.27, z)
  // Okna między żebrami, co drugie piętro ktoś się opala na kolcu
  for (let r = 0; r < 10; r++) {
    const y = 0.8 + r * FLOOR
    for (let i = 0; i < 10; i++) {
      const t = ((i + 0.0) / 10) * TAU + PI / 20 + PI / 10
      if ((i + r) % 2) continue
      const w = okragla(0, z, 0.248, t)
      pane(s, w, 0, y, 0.07, 0.17, random, {lit: 0.7})
    }
    for (let i = 0; i < 5; i++) {
      const t = ((i + (r % 2) * 0.5) / 5) * TAU + 0.31
      const [a, b] = [sin(t), cos(t)]
      const [p, q, o]: Vec[] = [
        [a * 0.26, y - 0.1, z + b * 0.26],
        [a * 0.26, y - 0.08, z + b * 0.26],
        [a * 0.35, y - 0.06, z + b * 0.35]
      ]
      s.tri(p!, o!, q!, '#f4ecc8').tri(q!, o!, p!, '#f4ecc8')
    }
  }
  // Ramiona
  const ramie = (m: number, y: number, h: number): void => {
    s.as({season: 'odsniezany'}, q =>
      q.tube(
        [
          [m * 0.22, y, z],
          [m * 0.36, y + 0.02, z],
          [m * 0.385, y + 0.14, z]
        ],
        0.1,
        c,
        {sides: 9}
      )
    )
    zebra(m * 0.385, y + 0.08, h, 0.098, z, 12)
    for (let r = 0; r < Math.floor(h / FLOOR); r++)
      for (const t of [0, m * 1.45, PI]) pane(s, okragla(m * 0.385, z, 0.092, t), 0, y + 0.2 + r * FLOOR, 0.055, 0.15, random, {lit: 0.8})
  }
  ramie(-1, 2.2, 1.5)
  ramie(1, 3.0, 1.15)
  // Kwiat na czubku i ptak, który dostał przydział
  const k = czesc({neon: 0.25})
  for (let i = 0; i < 8; i++)
    k.add(
      turned(
        new Shape().look({season: 'odsniezany', neon: 0.25}).ico(0.12, 0, 0, 0.1, i % 2 ? kwiat : shade(kwiat, 1.12), {squash: 0.35}),
        0,
        0,
        0.6
      ),
      0,
      0,
      0,
      (i / 8) * TAU
    )
  k.ico(0, 0.07, 0, 0.075, '#f7d84a', {detail: 1})
  s.add(k, 0, 0.52 + H - 0.03, z)
  s.box(0.385, 4.27, z, 0.07, 0.05, 0.05, '#8a5a3a').ico(0.42, 4.33, z, 0.03, '#d8543a').box(0.455, 4.325, z, 0.03, 0.01, 0.012, '#33343c')
  // Pustynia w skali jednego pola
  s.ico(-0.4, 0.05, 0.36, 0.08, '#b8966a', {squash: 0.7, seed: 2})
  s.box(0.4, 0.0, 0.4, 0.13, 0.11, 0.05, '#f4ecd8').ico(0.4, 0.14, 0.4, 0.055, '#f4ecd8', {detail: 1})
  for (const m of [-1, 1])
    s.tube(
      [
        [0.4 + m * 0.04, 0.16, 0.4],
        [0.4 + m * 0.1, 0.18, 0.4],
        [0.4 + m * 0.11, 0.24, 0.4]
      ],
      0.012,
      '#e8dcc0',
      {sides: 4}
    )
  figure(s, 0.18, 0.4, 0.33, '#c98a3f', {hair: '#a8683a'})
  s.cylinder(0.18, 0.35, 0.4, 0.1, 0.012, '#a8683a', {sides: 9}).cylinder(0.18, 0.36, 0.4, 0.045, 0.05, '#a8683a', {sides: 8})
  figure(s, -0.22, 0.42, 0.33, '#5f9ac0')
  return void shine(s, 0, 0.32, 1, '#ffd08a', 0.9)
})

/** Szampan: butelka z balkonami, korek wystrzelił i już tak został */
export const szampan = odmiany(3, (s, v, random) => {
  const [c, folia, et] = nth(
    [
      ['#2f5f42', '#f3bb34', '#fbf4dc'],
      ['#8a2f4a', '#f0c8c0', '#f7e6e0'],
      ['#2a3a52', '#c3ccd8', '#e8eef4']
    ] as const,
    v
  )
  paving(s, 0, 0, 0.99, 0.99, 0.25, '#c2bbad')
  const z = -0.06
  const [R, h1] = [0.38, 4.3]
  // Wiaderko z lodem udaje podium
  s.as({season: 'odsniezany', gloss: 0.7}, q => {
    q.lathe(
      0,
      0,
      z,
      [
        [0.4, 0],
        [0.45, 0.5],
        [0.47, 0.52],
        [0.47, 0.57],
        [0.42, 0.57]
      ],
      ['#c3ccd4', '#e4e9ee', '#d3dae0', '#aab3bd'],
      14
    )
  })
  for (let i = 0; i < 9; i++) {
    const t = (i / 9) * TAU + 0.3
    s.as({gloss: 1, season: 'czysty'}, q =>
      q.add(
        turned(new Shape().look({gloss: 1, season: 'czysty'}).box(0, 0, 0, 0.09, 0.09, 0.09, i % 2 ? '#d8f0f8' : '#bfe4f2'), 0.5, i, 0.3),
        cos(t) * 0.41,
        0.54,
        z + sin(t) * 0.41
      )
    )
  }
  const f = okragla(0, z, 0.42)
  door(s, f, 0, c, {wide: 0.22, h: 0.42, frame: folia, step: false})
  s.as({season: 'czysty'}, q => {
    for (const t of [0.7, -0.7, 1.35, -1.35]) plate(q, okragla(0, z, 0.418, t), 0, 0.12, 0.18, 0.24, '#ffcf8a', 0.006, 1)
  })
  // Szkło butelki z rzędami okien
  s.as({season: 'odsniezany', gloss: 0.6}, q => {
    q.lathe(
      0,
      0.55,
      z,
      [
        [R * 0.96, 0],
        [R, 0.06],
        [R, h1 - 0.55],
        [R * 0.86, h1 + 0.05],
        [R * 0.6, h1 + 0.5],
        [R * 0.42, h1 + 0.95],
        [R * 0.38, h1 + 1.6],
        [0, h1 + 1.62]
      ],
      [shade(c, 0.8), c, shade(c, 1.1), shade(c, 1.16), shade(c, 1.1), folia, folia],
      18
    )
  })
  for (let r = 0; r < 9; r++) {
    if (r === 4 || r === 5) continue
    const y = 0.76 + r * FLOOR
    pas(s, 0, z, y, R, 0.2, 18, random, {glass: '#9fc8b8', lit: 0.7})
    s.lathe(
      0,
      y - 0.09,
      z,
      [
        [R + 0.014, 0],
        [R + 0.002, 0.024]
      ],
      shade(c, 1.5),
      16
    )
  }
  for (let r = 0; r < 2; r++) pas(s, 0, z, h1 + 0.72 + r * 0.24, R * (0.8 - r * 0.17), 0.13, 12, random, {glass: '#9fc8b8', lit: 0.9})
  // Etykieta przez dwa piętra
  s.lathe(
    0,
    0.72 + 4 * FLOOR - 0.1,
    z,
    [
      [R + 0.01, 0],
      [R + 0.01, 0.86]
    ],
    et,
    18
  )
  const e = okragla(0, z, R * 0.985)
  letters(s, e, 'BRUT', 0, 0.72 + 4 * FLOOR + 0.42, 0.125, '#33262a', {out: 0.024, bold: 1.5})
  for (const y of [0.16, 0.62]) plate(s, e, 0, 0.72 + 4 * FLOOR + y - 0.05, 0.2, 0.014, folia, 0.02)
  // Folia, drucik i korek w locie, z lądującym zarządem
  const top = 0.55 + h1 + 1.62
  s.cylinder(0, 0.55 + h1 + 0.93, z, R * 0.47, 0.07, shade(folia, 0.85), {sides: 14}).cylinder(
    0,
    top - 0.12,
    z,
    R * 0.46,
    0.09,
    shade(folia, 1.1),
    {sides: 14}
  )
  const korek = czesc()
  korek.cylinder(0, 0, 0, 0.13, 0.2, '#d8b070', {sides: 10, r2: 0.11}).lathe(
    0,
    0.2,
    0,
    [
      [0.11, 0],
      [0.18, 0.05],
      [0.16, 0.13],
      [0.08, 0.18],
      [0, 0.19]
    ],
    ['#c99a58', '#e0bb7c', '#d8b070', '#e0bb7c'],
    11
  )
  s.add(turned(korek, 0.1, 0, -0.4), 0.12, top + 0.34, z)
  s.as({season: 'czysty', gloss: 0.5}, q => {
    for (let i = 0; i < 8; i++) {
      const t = i * 2.4
      const k = 0.05 + (i % 5) * 0.035
      q.ico(cos(t) * k, top + 0.0 + ((i * 7) % 6) * 0.055, z + sin(t) * k, 0.07 - (i % 4) * 0.011, '#fffaf0', {seed: i})
    }
    for (const t of [0.7, 2.4, 4.4])
      q.tube(
        [
          [cos(t) * 0.12, top + 0.02, z + sin(t) * 0.12],
          [cos(t) * 0.21, top - 0.08, z + sin(t) * 0.21],
          [cos(t) * 0.23, top - 0.4 - t * 0.05, z + sin(t) * 0.23]
        ],
        0.035,
        '#fffaf0',
        {sides: 5, r2: 0.02}
      )
  })
  // Kieliszki przed wejściem i goście
  for (const [x, k] of [
    [-0.4, 0.4],
    [0.4, 0.4]
  ] as const)
    s.as({gloss: 0.9, season: 'czysty'}, q =>
      q.lathe(
        x,
        0,
        k,
        [
          [0.055, 0],
          [0.012, 0.02],
          [0.01, 0.12],
          [0.04, 0.16],
          [0.045, 0.3],
          [0.035, 0.3]
        ],
        ['#dfe9ec', '#dfe9ec', '#f0d890', '#f7dc7a', '#fffaf0'],
        6
      )
    )
  figure(s, -0.18, 0.43, 0.34, '#23242b', {hair: '#33343c'})
  figure(s, 0.18, 0.42, 0.34, '#c9342e', {hair: '#e8c15a'})
  return void shine(s, 0, 0.32, 1.2, '#ffe6a8', 1)
})

/** Żyrafowiec: łaty, długa szyja i głowa z widokiem na trzy województwa */
export const zyrafowiec = odmiany(2, (s, v, random) => {
  const [c, lata] = v ? ['#f0c878', '#8a4a2a'] : ['#f2b84a', '#a8582a']
  lawn(s, 0, 0, 1.99, 1.99, '#a3b45a')
  paving(s, 0, 0.62, 1.8, 0.66, 0.33, '#d3c6a8', 1)
  const z = -0.2
  // Nogi z wejściami w kopytach
  for (const [x, k] of [
    [-0.62, 0.22],
    [-0.62, -0.3],
    [0.42, 0.22],
    [0.42, -0.3]
  ] as const) {
    s.bevel(x, 0.24, z + k, 0.27, 1.5, 0.27, c, {r: 0.04}).box(x, 0, z + k, 0.31, 0.26, 0.31, '#5a3a26')
    for (const w of [wall(x, z + k + 0.136, 0), wall(x + 0.136, z + k, PI / 2), wall(x - 0.136, z + k, -PI / 2)])
      for (let r = 0; r < 3; r++) pane(s, w, 0, 0.42 + r * FLOOR, 0.12, 0.2, random, {frame: lata, lit: 0.75})
  }
  for (const x of [-0.62, 0.42]) door(s, wall(x, z + 0.22 + 0.156, 0), 0, '#f4e6c4', {wide: 0.17, h: 0.35, step: false, lamp: true})
  // Tułów: cztery piętra
  const y0 = 1.62
  s.bevel(-0.1, y0, z - 0.04, 1.42, 1.72, 0.86, c, {r: 0.16, bottom: true, top: shade(c, 1.06)})
  const LATY: [number, number, number][] = [
    [-0.5, 0.36, 0.17],
    [-0.18, 0.3, 0.13],
    [0.16, 0.42, 0.16],
    [0.44, 0.28, 0.12],
    [-0.36, 0.86, 0.14],
    [0.0, 0.88, 0.17],
    [0.36, 0.92, 0.15],
    [-0.52, 1.32, 0.13],
    [-0.16, 1.4, 0.15],
    [0.22, 1.42, 0.13],
    [0.5, 1.36, 0.11]
  ]
  const plama = (w: ReturnType<typeof wall>, a: number, y: number, r: number, seed: number): void => {
    const p = (i: number): Vec => {
      const t = (i / 7) * TAU
      const k = r * (0.82 + (((seed * 5 + (i % 7) * 3) % 5) / 5) * 0.36)
      return on(w, a + cos(t) * k, y + sin(t) * k, 0.005)
    }
    for (let i = 0; i < 7; i++) s.tri(on(w, a, y, 0.005), p(i), p(i + 1), lata)
  }
  const f = wall(-0.1, z - 0.04 + 0.43, 0, y0)
  const b = wall(-0.1, z - 0.04 - 0.43, PI, y0)
  for (const w of [f, b]) {
    for (const [i, [a, y, r]] of LATY.entries()) plama(w, a, y, r, i)
    for (let r = 0; r < 4; r++)
      for (let i = 0; i < 6; i++) pane(s, w, -0.5 + i * 0.2, 0.12 + r * 0.39, 0.12, 0.22, random, {frame: '#f7ead0', lit: 0.7})
  }
  for (const m of [-1, 1]) {
    const w = wall(-0.1 + m * 0.71, z - 0.04, (m * PI) / 2, y0)
    for (const [i, [a, y, r]] of LATY.slice(3, 8).entries()) plama(w, a * 0.55, y, r, i + 3)
    for (let r = 0; r < 4; r++)
      for (const a of [-0.2, 0, 0.2]) pane(s, w, a, 0.12 + r * 0.39, 0.12, 0.22, random, {frame: '#f7ead0', lit: 0.7})
  }
  for (let r = 1; r < 4; r++) balcony(s, f, 0, 0.1 + r * 0.39, 0.36, lata, {deep: 0.1, h: 0.1, stuff: r})
  // Szyja pochylona do przodu, z oknami i grzywą
  const szyja = (t: number): Vec => [0.42 + t * 0.26, y0 + 1.3 + t * 3.5, z - 0.02]
  const N = 9
  for (let i = 0; i < N; i++) {
    const [p, q] = [szyja(i / N), szyja((i + 1) / N)]
    const [r0, r1] = [0.26 - (i / N) * 0.07, 0.26 - ((i + 1) / N) * 0.07]
    const ring = (o: Vec, r: number): Vec[] => [
      [o[0] - r, o[1], o[2] + r * 0.55],
      [o[0] - r * 0.55, o[1], o[2] + r],
      [o[0] + r * 0.55, o[1], o[2] + r],
      [o[0] + r, o[1], o[2] + r * 0.55],
      [o[0] + r, o[1], o[2] - r * 0.55],
      [o[0] + r * 0.55, o[1], o[2] - r],
      [o[0] - r * 0.55, o[1], o[2] - r],
      [o[0] - r, o[1], o[2] - r * 0.55]
    ]
    const [A, B] = [ring(p, r0), ring(q, r1)]
    for (let k = 0; k < 8; k++) s.quad(A[k]!, A[(k + 1) % 8]!, B[(k + 1) % 8]!, B[k]!, k % 2 ? c : shade(c, 0.95))
    const [cx, cy] = [(p[0] + q[0]) / 2, p[1]]
    const r = (r0 + r1) / 2
    for (const [w, a] of [
      [wall(cx, z - 0.02 + r + 0.003, 0), 0],
      [wall(cx + r + 0.018, z - 0.02, PI / 2), 0],
      [wall(cx, z - 0.02 - r - 0.003, PI), 0]
    ] as const) {
      plama(w, a + (i % 2 ? 0.06 : -0.05), cy + 0.2, 0.11, i + 2)
      pane(s, w, a, cy + 0.09, 0.13, 0.2, random, {frame: '#f7ead0', lit: 0.75})
    }
    beam(s, [p[0] - r0 + 0.02, p[1], z - 0.02], [q[0] - r1 + 0.02, q[1], z - 0.02], 0.07, 0.12, '#6b3f22', {caps: true})
  }
  // Głowa patrzy przed siebie, na niej różki, uszy i taras
  const [hx, hy] = [0.68, y0 + 4.8]
  s.as({season: 'odsniezany'}, q => {
    q.bevel(hx + 0.02, hy, z - 0.02, 0.5, 0.44, 0.46, c, {r: 0.09, bottom: true})
    q.add(
      elipsy(
        new Shape().look({season: 'odsniezany'}),
        [
          [0, 0, 0, 0.17, 0.16],
          [0.1, 0, 0, 0.2, 0.19],
          [0.22, 0, 0, 0.17, 0.17],
          [0.28, 0, 0, 0.08, 0.08]
        ],
        ['#f7ead0', '#f7ead0', '#f0dcb4'],
        12
      ),
      hx + 0.22,
      hy - 0.02,
      z - 0.02
    )
    for (const m of [-1, 1]) {
      q.box(hx + 0.405, hy + 0.12, z - 0.02 + m * 0.06, 0.012, 0.03, 0.035, '#6b3f22')
      q.cylinder(hx - 0.06, hy + 0.42, z - 0.02 + m * 0.11, 0.028, 0.2, c, {sides: 6}).ico(
        hx - 0.06,
        hy + 0.65,
        z - 0.02 + m * 0.11,
        0.05,
        '#6b3f22',
        {detail: 1}
      )
      q.add(
        turned(new Shape().look({season: 'odsniezany'}).ico(0, 0, 0.12, 0.11, shade(c, 0.9), {squash: 0.5}), -m * 0.2, m > 0 ? 0 : PI),
        hx - 0.13,
        hy + 0.36,
        z - 0.02 + m * 0.2
      )
    }
  })
  // Okrągłe oczy to penthouse'y
  for (const m of [-1, 1]) {
    const w = wall(hx + 0.1, z - 0.02 + m * 0.23, m > 0 ? 0 : PI)
    krag(s, w, 0, hy + 0.27, 0.085, '#ffffff', 0.006, 0, 12)
    s.as({season: 'czysty', gloss: 0.8}, q => krag(q, w, m * 0.02, hy + 0.27, 0.05, '#33262a', 0.012, 0.7, 10))
    for (const a of [-0.05, 0.01, 0.07]) stick(s, on(w, a, hy + 0.35, 0.01), on(w, a + 0.02, hy + 0.4, 0.04), 0.007, '#33262a')
  }
  // Gałąź w pysku
  beam(s, [hx + 0.34, hy + 0.06, z + 0.1], [hx + 0.42, hy + 0.0, z + 0.36], 0.02, 0.02, T.drewnoC)
  s.as({season: 'lisc', hue: 10}, q =>
    q
      .ico(hx + 0.4, hy + 0.04, z + 0.36, 0.09, ['#6fa53c', '#7fb347'], {jag: 0.25, seed: 2})
      .ico(hx + 0.34, hy - 0.03, z + 0.28, 0.06, '#6fa53c', {jag: 0.25})
  )
  // Ogon z pędzlem
  s.tube(
    [
      [-0.8, y0 + 1.4, z - 0.04],
      [-0.92, y0 + 1.1, z - 0.04],
      [-0.94, y0 + 0.5, z - 0.04]
    ],
    0.03,
    c,
    {sides: 5}
  ).ico(-0.94, y0 + 0.42, z - 0.04, 0.07, '#6b3f22', {squash: 1.5, jag: 0.15})
  // Sawanna na osiedlu
  for (const [x, k, h] of [
    [0.84, 0.78, 0.8],
    [-0.86, 0.72, 0.65]
  ] as const) {
    s.cylinder(x, 0, k, 0.03, h * 0.7, '#8a6a4a', {sides: 5})
    s.as({season: 'lisc', hue: 9}, q =>
      q.ico(x, h * 0.8, k, h * 0.26, ['#8fa04a', '#7f9040', '#9cae55'], {squash: 0.4, jag: 0.15, seed: v + 2, detail: 1})
    )
  }
  figure(s, 0.0, 0.66, 0.33, '#c9a86a', {hair: '#c9a86a'})
  s.cylinder(0.0, 0.35, 0.66, 0.09, 0.012, '#c9a86a', {sides: 9})
  s.barrel(0.05, 0.29, 0.73, 0.015, 0.05, '#23242b', {along: 'z', sides: 5})
  figure(s, -0.28, 0.74, 0.33, '#d8453a')
  figure(s, 0.24, 0.84, 0.27, '#6fa53c', {hair: '#c98a3f'})
  parked(s, 0.5, 0.74, PI / 2, 2)
  sign(s, wall(-0.36, 0.93, 0), 'SAWANNA', 0, 0.16, 0.08, lata, '#fff3d8', {neon: 0.8, deep: 0.03})
  shine(s, -0.6, 0.35, 1.0, '#ffd8a0', 0.9)
  shine(s, 0.45, 0.4, 1.0, '#ffd8a0', 0.9)
})

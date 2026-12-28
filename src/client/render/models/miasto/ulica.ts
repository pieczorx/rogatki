import {Shape, shade, type Vec} from '../../kit.ts'
import {variants} from '../tools.ts'
import {bench, bin, bush, figure, flowers, glass, letters, neon, nth, plate, sign, slab, T, textWidth, tree, wall} from './klocki.ts'

// Meble uliczne. Stoją na chodniku w punkcie (0, 0), a +Z patrzy na jezdnię.

const TAU = Math.PI * 2
const GRAFIT = '#3a3f4b'

export const LAMP_HIGH = 0.92
/** O ile klosz wisi nad jezdnią, licząc od słupa */
export const LAMP_REACH = 0.15

/** Latarnia: zwykła z wysięgnikiem albo miejska, żeliwna, z dwoma kloszami */
export const streetLamp = variants(2, v => {
  const s = new Shape()
  if (v) {
    s.lathe(
      0,
      0,
      0,
      [
        [0.045, 0],
        [0.045, 0.03],
        [0.026, 0.07],
        [0.017, 0.14],
        [0.012, 0.8],
        [0.026, 0.82],
        [0.012, 0.85]
      ],
      '#2f4a42',
      6
    )
    for (const m of [-1, 1]) {
      s.tube(
        [
          [0, 0.76, 0],
          [0, 0.84, m * 0.07],
          [0, 0.82, m * 0.13]
        ],
        0.009,
        '#2f4a42',
        {sides: 4, caps: false}
      )
      s.lathe(
        0,
        0.83,
        m * 0.13,
        [
          [0.036, 0],
          [0.012, 0.035],
          [0, 0.05]
        ],
        '#2f4a42',
        6
      )
      neon(s, q => q.ico(0, 0.797, m * 0.13, 0.038, '#ffdf9c'), 0.8)
    }
    s.ico(0, 0.88, 0, 0.022, '#e0b04a')
    return s
  }
  s.box(0, 0, 0, 0.055, 0.045, 0.055, GRAFIT, {taper: 0.8}).box(0, 0.045, 0, 0.026, LAMP_HIGH - 0.05, 0.026, GRAFIT, {taper: 0.7})
  s.tube(
    [
      [0, LAMP_HIGH - 0.04, 0],
      [0, LAMP_HIGH + 0.01, 0.05],
      [0, LAMP_HIGH + 0.015, LAMP_REACH]
    ],
    0.009,
    GRAFIT,
    {sides: 4}
  )
  s.box(0, LAMP_HIGH, LAMP_REACH, 0.055, 0.026, 0.12, GRAFIT, {taper: 0.7, bottom: true})
  return neon(s, q => q.box(0, LAMP_HIGH - 0.012, LAMP_REACH, 0.042, 0.013, 0.1, '#ffdf9c', {bottom: true}), 0.85)
})

const ZARY = ['#ff5a4a', '#ffd24a', '#5ad08a', '#5ab0ff', '#ff8ad8'] as const

/** Świąteczna ozdoba na latarnię: gwiazda, śnieżynka albo choinka z żarówek i łańcuch wokół słupa */
export const lampStar = variants(3, v => {
  const s = new Shape()
  neon(
    s,
    q => {
      for (let i = 0; i < 14; i++) {
        const [t, y] = [i * 0.9, 0.12 + i * 0.045]
        q.box(Math.cos(t) * 0.024, y, Math.sin(t) * 0.024, 0.014, 0.016, 0.014, nth(ZARY, i))
      }
      const at = (x: number, y: number, z: number): Vec => [0, 0.62 + y, 0.12 + x + z]
      const line = (a: readonly [number, number], b: readonly [number, number], c: string): void =>
        void q.tube([at(a[0], a[1], 0), at(b[0], b[1], 0)], 0.0075, c, {sides: 3})
      if (v === 0) {
        const p = (i: number): [number, number] => [
          Math.sin((i / 10) * TAU) * (i % 2 ? 0.04 : 0.095),
          Math.cos((i / 10) * TAU) * (i % 2 ? 0.04 : 0.095)
        ]
        for (let i = 0; i < 10; i++) line(p(i), p(i + 1), '#ffd76a')
      } else if (v === 1) {
        for (let i = 0; i < 6; i++) {
          const [c, n] = [Math.cos((i / 6) * TAU), Math.sin((i / 6) * TAU)]
          line([0, 0], [c * 0.09, n * 0.09], '#a8dcff')
          line([c * 0.055, n * 0.055], [c * 0.07 - n * 0.025, n * 0.07 + c * 0.025], '#a8dcff')
        }
      } else {
        for (let i = 0; i < 3; i++) {
          const [w, y] = [0.085 - i * 0.024, -0.07 + i * 0.055]
          line([-w, y], [w, y], '#5ad08a')
          line([w, y], [w * 0.2, y + 0.06], '#5ad08a')
          line([-w, y], [-w * 0.2, y + 0.06], '#5ad08a')
        }
        q.box(0, 0.72, 0.12, 0.024, 0.024, 0.024, '#ffd76a')
      }
    },
    0.9
  )
  return s
})

/** Brama ze świateł nad główną ulicą; rozpięta wzdłuż X między chodnikami */
export const lightGate = variants(2, v => {
  const s = new Shape()
  const [w, h] = [0.43, 0.92]
  for (const m of [-1, 1]) s.box(m * w, 0, 0, 0.022, h, 0.022, GRAFIT).box(m * w, 0, 0, 0.05, 0.04, 0.05, GRAFIT)
  const arc = (k: number, up: number): Vec => [Math.cos(k * Math.PI) * w, h + Math.sin(k * Math.PI) * up, 0]
  s.tube(
    Array.from({length: 9}, (_, i) => arc(i / 8, 0.22)),
    0.008,
    GRAFIT,
    {sides: 3, caps: false}
  )
  neon(
    s,
    q => {
      for (let i = 0; i <= 18; i++) {
        const p = arc(i / 18, 0.22)
        q.box(p[0], p[1] - 0.03, 0, 0.02, 0.026, 0.02, v ? nth(ZARY, i) : '#ffdc8a')
        if (i % 2) for (let k = 1; k < 2 + (i % 4); k++) q.box(p[0], p[1] - 0.03 - k * 0.045, 0, 0.012, 0.016, 0.012, '#fff3d0')
      }
      for (let i = 0; i < 10; i++) {
        const p = (n: number): Vec => [
          Math.sin((n / 10) * TAU) * (n % 2 ? 0.045 : 0.1),
          h + 0.3 + Math.cos((n / 10) * TAU) * (n % 2 ? 0.045 : 0.1),
          0.004
        ]
        const c: Vec = [0, h + 0.3, 0.012]
        q.tri(c, p(i + 1), p(i), '#ffd24a').tri([0, h + 0.3, -0.012], p(i), p(i + 1), '#ffd24a')
      }
    },
    0.9
  )
  return s
})

const krata = (): Shape =>
  new Shape().as({season: 'odsniezany'}, q => {
    q.box(0, 0, 0, 0.19, 0.008, 0.19, GRAFIT, {top: '#59606e'}).box(0, 0.006, 0, 0.09, 0.006, 0.09, T.ziemia)
  })

/** Świerk w kracie, tam gdzie lipa obraziłaby się na klimat. Młody, bo stary szorowałby gałęziami po autobusach. */
export const grateSpruce = variants(3, v => tree(krata(), 0, 0, 0.56 + v * 0.05, v * 5 + 2, 'swierk', 0.01))

/** Drzewko w kracie z palikiem, który trzyma się drzewka */
export const grateTree = variants(5, v => {
  const s = krata()
  const h = 0.82 + (v % 3) * 0.1
  tree(s, 0, 0, h, v * 7 + 3, v === 3 ? 'topola' : v === 4 ? 'owoc' : 'kula', 0.01)
  s.box(0.05, 0, 0, 0.012, 0.36, 0.012, T.drewno).box(0.025, 0.31, 0, 0.05, 0.014, 0.014, '#cf5a4a', {bottom: true})
  return s
})

export const planter = variants(4, v => {
  const s = new Shape()
  const c = nth(['#a59f94', '#8d5f3f', '#4a5f58', '#b5a68e'], v)
  if (v === 1) {
    s.bevel(0, 0, 0, 0.3, 0.12, 0.13, c, {r: 0.012, top: T.ziemia})
    for (let i = 0; i < 4; i++)
      s.as({season: 'kwiat', sway: 0.1}, q =>
        q.box(-0.105 + i * 0.07, 0.11, 0, 0.055, 0.045, 0.08, '#5f9636', {
          taper: 0.7,
          top: nth(['#d8453a', '#f0bf2a', '#e98fa8', '#f2eee4'], i)
        })
      )
    return s
  }
  s.cylinder(0, 0, 0, 0.075, 0.12, c, {sides: 7, r2: 0.105, top: T.ziemia}).cylinder(0, 0.11, 0, 0.112, 0.02, shade(c, 1.12), {
    sides: 7,
    top: T.ziemia
  })
  if (v === 2) return bush(s, 0, 0, 0.1, 4, undefined, 0.1)
  s.as({season: 'kwiat', sway: 0.12}, q => {
    q.ico(0, 0.16, 0, 0.085, ['#5f9636', '#6fa53c'], {squash: 0.7, seed: v})
    for (let i = 0; i < 6; i++)
      q.box(
        Math.cos(i * 1.05) * 0.055,
        0.17 + (i % 2) * 0.03,
        Math.sin(i * 1.05) * 0.055,
        0.034,
        0.03,
        0.034,
        nth(v ? ['#cf5a9a', '#f2eee4'] : ['#d8453a', '#f0bf2a'], i),
        {taper: 0.6}
      )
  })
  return s
})

export const hydrant = variants(2, v => {
  const s = new Shape()
  const c = v ? '#d8a02a' : '#cf3a2e'
  s.cylinder(0, 0, 0, 0.034, 0.02, shade(c, 0.7), {sides: 6}).cylinder(0, 0.02, 0, 0.024, 0.09, c, {sides: 6})
  s.lathe(
    0,
    0.11,
    0,
    [
      [0.031, 0],
      [0.024, 0.02],
      [0, 0.04]
    ],
    [shade(c, 1.15), c],
    6
  )
  s.barrel(0, 0.075, 0, 0.014, 0.085, '#d9d3c4', {along: 'x', sides: 6}).barrel(0, 0.075, 0.03, 0.013, 0.02, '#d9d3c4', {
    along: 'z',
    sides: 6
  })
  return s
})

export const mailbox = variants(1, () => {
  const s = new Shape()
  s.box(0, 0, 0, 0.024, 0.13, 0.024, GRAFIT).bevel(0, 0.13, 0, 0.1, 0.13, 0.08, '#cf3a2e', {r: 0.016, bottom: true})
  plate(s, wall(0, 0.041, 0), 0, 0.2, 0.06, 0.012, T.czern)
  return plate(s, wall(0, 0.041, 0), 0, 0.15, 0.06, 0.03, '#f2eee4')
})

/** Słup ogłoszeniowy: koncert, zagubiony kot i jeszcze jeden koncert */
export const adPillar = variants(2, v => {
  const s = new Shape()
  const n = 10
  s.cylinder(0, 0, 0, 0.1, 0.05, '#8f8a82', {sides: n}).cylinder(0, 0.05, 0, 0.088, 0.46, '#c9c0a8', {sides: n})
  s.lathe(
    0,
    0.51,
    0,
    [
      [0.115, 0],
      [0.105, 0.03],
      [0.04, 0.1],
      [0, 0.17]
    ],
    ['#2f4a42', '#3a5a50', '#2f4a42'],
    n
  )
  for (let i = 0; i < n; i++) {
    const a = ((i + 0.5) / n) * TAU
    const w = wall(Math.cos(a) * 0.0838, -Math.sin(a) * 0.0838, Math.PI / 2 + a)
    const y = 0.08 + ((i * 3 + v) % 3) * 0.05
    plate(s, w, 0, y, 0.048, 0.13 + ((i + v) % 2) * 0.05, nth(['#e8c14a', '#cf5a4a', '#f2eee4', '#4a8ab0', '#6fae8a'], i * 2 + v), 0.003)
    plate(s, w, 0, y + 0.07, 0.034, 0.03, nth([T.czern, '#f2eee4', '#cf5a4a'], i), 0.005)
    if (i % 3 === 0) plate(s, w, 0.004, 0.37, 0.036, 0.07, '#f2eee4', 0.004)
  }
  return s
})

export const bikeRack = variants(2, v => {
  const s = new Shape()
  for (let i = 0; i < 3; i++) {
    const x = -0.09 + i * 0.09
    s.tube(
      [
        [x, 0, -0.06],
        [x, 0.09, -0.05],
        [x, 0.09, 0.05],
        [x, 0, 0.06]
      ],
      0.007,
      T.stal,
      {sides: 4, caps: false}
    )
  }
  for (const [i, x] of (v ? [-0.05, 0.05] : [0.05]).entries()) {
    const c = nth(['#2f8a9a', '#e0862c'], i + v)
    for (const z of [-0.085, 0.085])
      s.tube(
        Array.from({length: 7}, (_, k) => [x, 0.062 + Math.sin((k / 6) * TAU) * 0.056, z + Math.cos((k / 6) * TAU) * 0.056] as const),
        0.006,
        T.czern,
        {sides: 3, caps: false}
      )
    s.tube(
      [
        [x, 0.062, -0.085],
        [x, 0.14, -0.035],
        [x, 0.135, 0.06],
        [x, 0.062, 0.085]
      ],
      0.007,
      c,
      {sides: 3, caps: false}
    ).tube(
      [
        [x, 0.14, -0.035],
        [x, 0.055, 0],
        [x, 0.135, 0.06]
      ],
      0.007,
      c,
      {sides: 3, caps: false}
    )
    s.box(x, 0.155, -0.045, 0.022, 0.012, 0.05, T.czern, {bottom: true}).box(x, 0.165, 0.062, 0.08, 0.009, 0.012, T.stal, {bottom: true})
  }
  return s
})

export const parkMeter = variants(1, () => {
  const s = new Shape()
  s.box(0, 0, 0, 0.05, 0.24, 0.04, '#2f5f8a').box(0, 0.24, 0, 0.055, 0.02, 0.045, '#e0e4e6')
  glass(s, q => plate(q, wall(0, 0.02, 0), 0, 0.17, 0.034, 0.03, '#a9d0c8', 0.003, 0.8))
  return sign(s, wall(0, 0.02, 0), 'P', 0, 0.12, 0.032, null, '#f2eee4', {neon: 0.1})
})

export const benchAndBin = variants(3, v => {
  const s = new Shape()
  bench(s, 0, -0.02, 0, nth([T.drewno, '#8a5a3a', '#5f7a6a'], v))
  bin(s, 0.19, -0.01, nth([T.zielen, GRAFIT, '#cf5a4a'], v))
  if (v === 1) figure(s, -0.05, 0, 0.27, '#8a6a9a', {y: 0.03, hair: '#dcd8d0'})
  return s
})

/** Wiata przystankowa: rozkład jest, autobus był */
export const busStop = variants(3, v => {
  const s = new Shape()
  const c = nth(['#2f5f8a', '#2f8a5c', '#cf5a3a'], v)
  const [w, d, h] = [0.56, 0.15, 0.46]
  for (const x of [-w / 2 + 0.012, w / 2 - 0.012]) for (const z of [-d / 2, d / 2 - 0.02]) s.box(x, 0, z, 0.016, h, 0.016, GRAFIT)
  s.box(0, h, 0, w + 0.05, 0.028, d + 0.06, c, {bottom: true, top: shade(c, 1.15)})
  glass(s, q => {
    for (const k of [-0.14, 0.14]) q.box(k, 0.07, -d / 2, 0.26, 0.34, 0.006, '#a9cdd6', {bottom: true})
    q.box(-w / 2 + 0.012, 0.07, 0, 0.006, 0.34, 0.11, '#a9cdd6', {bottom: true})
  })
  for (const y of [0.09, 0.115]) s.box(-0.06, y, -d / 2 + 0.05, 0.34, 0.012, y > 0.1 ? 0.02 : 0.05, T.drewno, {bottom: true})
  // Świecąca reklama: jedyna rzecz, która działa punktualnie
  s.box(w / 2 - 0.012, 0.04, 0, 0.03, 0.38, 0.13, GRAFIT)
  neon(
    s,
    q => {
      for (const [x, t] of [
        [w / 2 + 0.003, Math.PI / 2],
        [w / 2 - 0.027, -Math.PI / 2]
      ] as const)
        plate(
          plate(q, wall(x, 0, t), 0, 0.06, 0.11, 0.34, nth(['#ffd9a0', '#c8f0e0', '#ffc8d8'], v), 0.002),
          wall(x, 0, t),
          0,
          0.12,
          0.06,
          0.13,
          nth(['#cf5a3a', '#2f8a5c', '#8a4a9a'], v),
          0.004
        )
    },
    0.55
  )
  neon(s, q => q.box(0, h - 0.006, 0, 0.4, 0.007, 0.03, '#fff0c8', {bottom: true}), 0.7)
  sign(s, wall(-0.04, d / 2 + 0.03, 0), 'LINIA 0', 0, h + 0.014, 0.034, null, '#f7f5ee', {neon: 0.3})
  // Słupek z rozkładem, którego nikt nie wierzy
  s.box(-w / 2 - 0.07, 0, 0.05, 0.014, 0.44, 0.014, T.stal)
    .box(-w / 2 - 0.07, 0.44, 0.05, 0.075, 0.075, 0.012, '#f0bf2a', {bottom: true})
    .box(-w / 2 - 0.07, 0.24, 0.055, 0.05, 0.08, 0.01, '#f2eee4', {bottom: true})
  figure(s, -0.12, -0.01, 0.27, '#6f93b8', {y: 0.05})
  if (v) figure(s, 0.08, 0.03, 0.29, '#a85a4a', {hair: '#dcd8d0'})
  return s
})

export const newsstand = variants(2, v => {
  const s = new Shape()
  const c = v ? '#2f6f5a' : '#2f5f8a'
  s.bevel(0, 0, 0, 0.3, 0.34, 0.16, c, {r: 0.014})
  s.box(0, 0.34, 0, 0.36, 0.03, 0.22, shade(c, 0.8), {bottom: true}).box(0, 0.37, 0, 0.24, 0.03, 0.14, shade(c, 1.1), {taper: 0.8})
  const f = wall(0, 0.08, 0)
  s.as({season: 'czysty'}, q => plate(q, f, 0, 0.14, 0.24, 0.16, '#ffe2a8', 0.004, 1))
  for (let i = 0; i < 6; i++)
    plate(s, f, -0.1 + i * 0.04, 0.15 + (i % 2) * 0.06, 0.03, 0.05, nth(['#cf3a2e', '#f2eee4', '#f0bf2a', '#4a8ab0'], i), 0.007)
  slab(s, f, 0, 0.12, 0.27, 0.014, 0.05, '#d9d3c4')
  return sign(s, wall(0, 0.111, 0), 'KIOSK', 0, 0.355, 0.034, null, '#fff3d0', {neon: 0.8})
})

export type SignKind = 'stop' | 'ustap' | 'postoj' | 'trzydziesci' | 'pasy' | 'slepa'
const plates = new Map<SignKind, Shape>()

const disc = (s: Shape, y: number, r: number, z: number, color: string, n = 10): void => {
  const at = (i: number): Vec => [Math.cos((i / n) * TAU) * r, y + Math.sin((i / n) * TAU) * r, z]
  for (let i = 0; i < n; i++) s.tri([0, y, z], at(i), at(i + 1), color)
}

/** Znak drogowy; +Z patrzy na kierowcę */
export function roadSign(kind: SignKind): Shape {
  let s = plates.get(kind)
  if (s) return s
  s = new Shape()
  s.box(0, 0, 0, 0.014, 0.52, 0.014, T.stal)
  const y = 0.5
  const w = wall(0, 0, 0)
  if (kind === 'stop' || kind === 'postoj' || kind === 'trzydziesci') {
    const n = kind === 'stop' ? 8 : 10
    s.barrel(0, y, 0.004, 0.066, 0.008, '#8b94a1', {along: 'z', sides: n})
    disc(s, y, 0.066, 0.01, '#f2eee4', n)
    disc(s, y, 0.06, 0.012, kind === 'trzydziesci' ? '#cf3a2e' : kind === 'stop' ? '#cf3a2e' : '#cf3a2e', n)
    if (kind === 'stop') letters(s, w, 'STOP', 0, y, 0.026, '#f7f5ee', {out: 0.015})
    if (kind === 'postoj') {
      disc(s, y, 0.044, 0.014, '#2f5f9a', n)
      s.quad([-0.036, y + 0.026, 0.017], [-0.026, y + 0.036, 0.017], [0.036, y - 0.026, 0.017], [0.026, y - 0.036, 0.017], '#cf3a2e')
    }
    if (kind === 'trzydziesci') {
      disc(s, y, 0.045, 0.014, '#f7f5ee', n)
      letters(s, w, '30', 0, y, 0.036, T.czern, {out: 0.017, bold: 1.4})
    }
  } else if (kind === 'ustap') {
    for (const [r, z, c] of [
      [0.082, 0.008, '#cf3a2e'],
      [0.05, 0.012, '#f7f5ee']
    ] as const)
      s.tri([0, y - r, z], [r * 0.87, y + r / 2, z], [-r * 0.87, y + r / 2, z], c)
    s.tri([0.071, y + 0.041, 0.002], [0, y - 0.082, 0.002], [-0.071, y + 0.041, 0.002], '#8b94a1')
  } else {
    s.box(0, y - 0.06, 0.004, 0.12, 0.12, 0.01, '#2f5f9a', {bottom: true})
    if (kind === 'pasy') {
      s.tri([-0.045, y - 0.045, 0.012], [0.045, y - 0.045, 0.012], [0, y + 0.045, 0.012], '#f7f5ee')
      for (let i = 0; i < 3; i++)
        s.quad(
          [-0.024 + i * 0.018, y - 0.038, 0.014],
          [-0.014 + i * 0.018, y - 0.038, 0.014],
          [-0.014 + i * 0.018, y - 0.02, 0.014],
          [-0.024 + i * 0.018, y - 0.02, 0.014],
          T.czern
        )
      s.box(0, y - 0.018, 0.012, 0.012, 0.03, 0.004, T.czern, {bottom: true})
    } else {
      s.box(0, y - 0.045, 0.01, 0.022, 0.07, 0.004, '#f7f5ee', {bottom: true}).box(0, y + 0.022, 0.01, 0.08, 0.02, 0.004, '#cf3a2e', {
        bottom: true
      })
    }
  }
  plates.set(kind, s)
  return s
}

/** Wysokości soczewek od góry: czerwona, żółta, zielona */
export const LENSES = [0.655, 0.6, 0.545] as const
export const LENS_OUT = 0.034

/** Sygnalizator bez zapalonej lampy: tę rysuje ruch uliczny, bo on zna fazę */
export const trafficLight = variants(1, () => {
  const s = new Shape()
  s.box(0, 0, 0, 0.05, 0.05, 0.05, GRAFIT).box(0, 0.05, 0, 0.022, 0.47, 0.022, GRAFIT)
  s.bevel(0, 0.51, 0, 0.075, 0.185, 0.055, '#23252d', {r: 0.012, bottom: true})
  for (const [i, y] of LENSES.entries()) {
    const at = (k: number): Vec => [Math.cos((k / 6) * TAU) * 0.02, y + Math.sin((k / 6) * TAU) * 0.02, 0.03]
    for (let k = 0; k < 6; k++) s.tri([0, y, 0.03], at(k), at(k + 1), nth(['#4a1f1c', '#4a3a18', '#1c3f2a'], i))
    s.box(0, y + 0.018, 0.043, 0.046, 0.007, 0.03, '#23252d', {bottom: true})
  }
  // Przycisk dla pieszych, podłączony do niczego
  s.box(0.016, 0.24, 0.008, 0.022, 0.04, 0.02, '#f0bf2a', {bottom: true})
  return s
})

export const cone = variants(1, () => {
  const s = new Shape()
  s.box(0, 0, 0, 0.075, 0.01, 0.075, '#33363f').cylinder(0, 0.01, 0, 0.028, 0.045, '#e5622c', {sides: 6, r2: 0.02})
  return s
    .cylinder(0, 0.055, 0, 0.02, 0.022, '#f2eee4', {sides: 6, r2: 0.014})
    .cylinder(0, 0.077, 0, 0.014, 0.03, '#e5622c', {sides: 6, r2: 0.005})
})

/** Dziura w jezdni, w której ktoś zdążył zamieszkać */
export const pothole = variants(2, v => {
  const s = new Shape()
  const n = 9
  const at = (i: number, k: number, y: number): Vec => {
    const r = (0.115 + (((i % n) * 7) % 4) * 0.012) * k
    return [Math.cos((i / n) * TAU) * r, y, -Math.sin((i / n) * TAU) * r * 0.8]
  }
  for (let i = 0; i < n; i++) s.tri([0, 0.003, 0], at(i, 1, 0.003), at(i + 1, 1, 0.003), '#3b3c45')
  s.as({gloss: 1, season: 'czysty'}, q => {
    for (let i = 0; i < n; i++) q.tri([0, 0.005, 0], at(i, 0.8, 0.005), at(i + 1, 0.8, 0.005), i % 2 ? '#5f8296' : '#668a9e')
  })
  if (v === 0)
    s.as({season: 'czysty'}, q =>
      q
        .ico(0.01, 0.025, 0, 0.036, '#f6c93a', {squash: 0.75, seed: 1})
        .box(0.03, 0.04, 0, 0.032, 0.034, 0.032, '#f6c93a')
        .box(0.052, 0.05, 0, 0.016, 0.01, 0.02, '#e5822c')
    )
  else s.box(0.02, 0.002, 0, 0.01, 0.16, 0.01, T.drewno).box(0.02, 0.12, 0.004, 0.11, 0.05, 0.008, '#f0bf2a', {bottom: true})
  return s
})

/** Pachołek przy szosie: biały, z czarnym paskiem i odblaskiem */
export const roadPost = variants(1, () => {
  const s = new Shape()
  s.box(0, -0.05, 0, 0.034, 0.27, 0.024, '#f2eee4', {taper: 0.92}).box(0, 0.145, 0, 0.0355, 0.045, 0.0255, '#33363f', {bottom: true})
  return neon(s, q => q.box(0, 0.155, 0, 0.018, 0.025, 0.03, '#ff5a3a', {bottom: true}), 0.25)
})

/** Tablica prowadząca na zakręcie; strzałka pokazuje +X */
export const chevron = variants(1, () => {
  const s = new Shape()
  for (const x of [-0.12, 0.12]) s.box(x, -0.05, -0.008, 0.014, 0.3, 0.014, T.stal)
  s.box(0, 0.14, 0, 0.36, 0.11, 0.014, '#f2eee4', {bottom: true})
  for (let i = 0; i < 3; i++) {
    const x = -0.13 + i * 0.105
    const z = 0.0085
    s.quad([x, 0.145, z], [x + 0.045, 0.145, z], [x + 0.085, 0.195, z], [x + 0.04, 0.195, z], '#cf3a2e').quad(
      [x + 0.04, 0.195, z],
      [x + 0.085, 0.195, z],
      [x + 0.045, 0.245, z],
      [x, 0.245, z],
      '#cf3a2e'
    )
  }
  return s
})

/** Znak zapytania dopisała rzeka */
export const fordSign = variants(1, () => {
  const s = new Shape()
  s.box(0, 0, 0, 0.035, 0.46, 0.035, T.drewnoC, {taper: 0.8})
  s.box(0, 0.27, 0.02, 0.4, 0.15, 0.02, T.drewnoJ, {bottom: true})
  letters(s, wall(0, 0.03, 0), 'BRÓD', -0.045, 0.345, 0.075, T.drewnoC, {out: 0.004})
  // Pytajnik jest dopiskiem, więc nie trzyma się linii
  const z = 0.036
  for (const [a, b] of [
    [
      [0.125, 0.375],
      [0.14, 0.395]
    ],
    [
      [0.14, 0.395],
      [0.165, 0.392]
    ],
    [
      [0.165, 0.392],
      [0.17, 0.365]
    ],
    [
      [0.17, 0.365],
      [0.148, 0.335]
    ],
    [
      [0.148, 0.318],
      [0.148, 0.304]
    ]
  ] as const)
    s.quad(
      [a[0] - 0.007, a[1] - 0.007, z],
      [b[0] + 0.007, b[1] - 0.007, z],
      [b[0] + 0.007, b[1] + 0.007, z],
      [a[0] - 0.007, a[1] + 0.007, z],
      '#cf3a2e'
    ).quad(
      [b[0] + 0.007, b[1] - 0.007, z],
      [a[0] - 0.007, a[1] - 0.007, z],
      [a[0] - 0.007, a[1] + 0.007, z],
      [b[0] + 0.007, b[1] + 0.007, z],
      '#cf3a2e'
    )
  return s
})

/** Asfalt się skończył, budżet też */
export const roadEnd = variants(1, () => {
  const s = new Shape()
  for (const x of [-0.22, 0.22]) {
    s.box(x, 0, 0, 0.03, 0.34, 0.03, '#d8d3c6').box(x, 0, 0, 0.06, 0.03, 0.2, '#8d97a5')
    neon(s, q => q.box(x, 0.34, 0, 0.045, 0.05, 0.045, '#ffb23a', {taper: 0.7}), 0.9)
  }
  for (const y of [0.1, 0.23]) {
    s.box(0, y, 0.02, 0.58, 0.085, 0.018, '#f2eee4', {bottom: true})
    for (let i = 0; i < 5; i++) {
      const x = -0.25 + i * 0.115
      s.quad(
        [x, y + 0.002, 0.0305],
        [x + 0.055, y + 0.002, 0.0305],
        [x + 0.085, y + 0.083, 0.0305],
        [x + 0.03, y + 0.083, 0.0305],
        '#cf3a2e'
      )
      s.quad(
        [x + 0.055, y + 0.002, 0.0095],
        [x, y + 0.002, 0.0095],
        [x + 0.03, y + 0.083, 0.0095],
        [x + 0.085, y + 0.083, 0.0095],
        '#cf3a2e'
      )
    }
  }
  s.box(0, 0.34, 0.01, 0.34, 0.11, 0.016, '#f0bf2a', {bottom: true})
  letters(s, wall(0, 0.018, 0), 'KONIEC', 0, 0.395, 0.055, T.czern, {out: 0.002})
  return s
})

const boards = new Map<string, Shape>()
/** Tablica z nazwą miejscowości, zielona jak przy każdej polskiej drodze: z jednej strony wita, z drugiej już przekreślona */
export function townSign(name: string): Shape {
  let s = boards.get(name)
  if (s) return s
  if (boards.size > 200) boards.clear()
  s = new Shape()
  const text = name.toUpperCase()
  const w = 0.5
  const h = Math.min(0.062, (w * 0.88) / textWidth(text))
  for (const x of [-0.17, 0.17]) s.box(x, -0.05, 0, 0.016, 0.45, 0.016, T.stal)
  s.box(0, 0.36, 0.004, w, 0.15, 0.014, '#f7f5ee', {bottom: true}).box(0, 0.368, 0.004, w - 0.016, 0.134, 0.018, '#1c7f55', {bottom: true})
  const [front, back] = [wall(0, 0.013, 0), wall(0, -0.005, Math.PI)]
  s.as({neon: 0.25}, q => {
    letters(q, front, text, 0, 0.435, h, '#f7f5ee', {out: 0.003, bold: 1.35})
    letters(q, back, text, 0, 0.435, h, '#f7f5ee', {out: 0.003, bold: 1.35})
  })
  s.quad([0.225, 0.375, -0.0095], [0.185, 0.375, -0.0095], [-0.225, 0.495, -0.0095], [-0.185, 0.495, -0.0095], '#e2392b')
  flowers(s, 0, 0.05, 0.36, 0.09, 3)
  boards.set(name, s)
  return s
}

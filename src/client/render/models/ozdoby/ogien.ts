import {shade} from '../../kit.ts'
import {around, both, flame, pipe, post, Z} from './czesci.ts'
import type {Forma, Model} from './forma.ts'

/** Świeca z woskiem w kolorze gracza i płomykiem */
function candle(f: Forma, x: number, y: number, z: number, h: number, r: number, wax: string, halo = 0.45): void {
  f.s.cylinder(x, y, z, r, h, wax, {sides: 7, r2: r * 0.94, top: shade(wax, 1.15)})
  // Wosk spływa bokiem, bo świeca bez zacieku wygląda jak rura
  f.s.box(x + r * 0.7, y + h * 0.45, z + r * 0.6, r * 0.42, h * 0.56, r * 0.42, shade(wax, 1.08))
  flame(f, x, y + h + 0.004, z, Math.max(0.045, r * 1.9))
  f.bulb(x, y + h + 0.03, z, halo)
}

const swieczka: Model = f => {
  f.s.cylinder(0, 0, 0, 0.05, 0.008, Z.mosiadz, {sides: 9, r2: 0.056})
  candle(f, 0, 0.008, 0, 0.1, 0.022, f.c, 0.55)
}

const swieceTrzy: Model = f => {
  f.s.box(0, 0, 0, 0.2, 0.014, 0.085, Z.drewnoC)
  candle(f, -0.06, 0.014, 0, 0.07, 0.022, f.c, 0.4)
  candle(f, 0, 0.014, 0.008, 0.13, 0.022, f.c, 0.4)
  candle(f, 0.06, 0.014, -0.005, 0.1, 0.022, f.c, 0.4)
}

const kandelabr: Model = f => {
  const c = Z.mosiadz
  post(f.s, 0.42, {r: 0.011, foot: 0.06, color: c, sides: 8})
  both(m => {
    pipe(
      f.s,
      [
        [0, 0.24, 0],
        [m * 0.08, 0.22, 0],
        [m * 0.13, 0.27, 0],
        [m * 0.13, 0.33, 0]
      ],
      0.007,
      c
    )
    pipe(
      f.s,
      [
        [0, 0.32, 0],
        [m * 0.05, 0.31, 0],
        [m * 0.07, 0.35, 0],
        [m * 0.07, 0.38, 0]
      ],
      0.006,
      c
    )
    candle(f, m * 0.13, 0.33, 0, 0.06, 0.012, Z.krem, 0.34)
    candle(f, m * 0.07, 0.38, 0, 0.06, 0.012, Z.krem, 0.34)
  })
  candle(f, 0, 0.42, 0, 0.075, 0.013, Z.krem, 0.4)
}

const znicz: Model = f => {
  f.neon(
    s =>
      s.lathe(
        0,
        0.012,
        0,
        [
          [0.036, 0],
          [0.044, 0.03],
          [0.034, 0.09],
          [0.038, 0.1]
        ],
        f.c,
        8
      ),
    0.7
  )
  f.s.cylinder(0, 0, 0, 0.042, 0.014, Z.mosiadz, {sides: 8})
  f.s.lathe(
    0,
    0.11,
    0,
    [
      [0.044, 0],
      [0.04, 0.02],
      [0.016, 0.034],
      [0.018, 0.045],
      [0, 0.055]
    ],
    Z.mosiadz,
    8
  )
  f.bulb(0, 0.07, 0, 0.5)
}

const kaganek: Model = f => {
  const c = '#a8643e'
  f.s.lathe(
    0,
    0,
    0,
    [
      [0.036, 0],
      [0.058, 0.026],
      [0.038, 0.044],
      [0, 0.046]
    ],
    c,
    9
  )
  f.s.box(0, 0.022, 0.062, 0.028, 0.018, 0.045, c, {bottom: true, taper: 0.7})
  pipe(
    f.s,
    [
      [0, 0.035, -0.045],
      [0, 0.056, -0.082],
      [0, 0.024, -0.078],
      [0, 0.016, -0.05]
    ],
    0.006,
    c
  )
  flame(f, 0, 0.038, 0.08, 0.055)
  f.bulb(0, 0.06, 0.08, 0.5)
}

const lampion: Model = f => {
  post(f.s, 0.66, {r: 0.011, foot: 0.045, color: Z.drewnoC, sides: 5})
  pipe(
    f.s,
    [
      [0, 0.65, 0],
      [0, 0.69, 0.05],
      [0, 0.66, 0.12]
    ],
    0.007,
    Z.drewnoC
  )
  f.neon(
    s =>
      s.lathe(
        0,
        0.42,
        0.12,
        [
          [0.03, 0],
          [0.078, 0.045],
          [0.092, 0.1],
          [0.078, 0.155],
          [0.03, 0.2]
        ],
        [shade(f.c, 0.85), f.c, shade(f.c, 1.1), f.c],
        10
      ),
    0.7,
    {sway: 0.06}
  )
  f.s.cylinder(0, 0.41, 0.12, 0.032, 0.012, Z.mosiadz, {sides: 8}).cylinder(0, 0.618, 0.12, 0.032, 0.012, Z.mosiadz, {sides: 8})
  f.s.box(0, 0.33, 0.12, 0.014, 0.08, 0.014, f.c, {taper: 1.6, bottom: true})
  f.bulb(0, 0.52, 0.12, 0.85)
}

/** Polana i kamienie dookoła */
const ognisko: Model = f => {
  around(8, (c, s, i) =>
    f.s.ico(c * 0.13, 0.018, s * 0.13, 0.034, i % 2 ? Z.kamien : shade(Z.kamien, 0.85), {squash: 0.7, seed: i, jag: 0.12})
  )
  around(
    5,
    (c, s) =>
      pipe(
        f.s,
        [
          [c * 0.105, 0.01, s * 0.105],
          [c * 0.012, 0.13, s * 0.012]
        ],
        0.015,
        Z.drewnoC,
        5
      ),
    0.3
  )
  flame(f, 0, 0.03, 0, 0.21)
  flame(f, 0.045, 0.02, 0.03, 0.13)
  flame(f, -0.045, 0.02, 0.025, 0.12)
  f.bulb(0, 0.13, 0, 1.2)
}

const koksownik: Model = f => {
  const c = '#6b4a3a'
  around(3, (x, z) =>
    pipe(
      f.s,
      [
        [x * 0.075, 0, z * 0.075],
        [x * 0.06, 0.09, z * 0.06]
      ],
      0.008,
      Z.czern,
      3
    )
  )
  f.s.cylinder(0, 0.08, 0, 0.088, 0.2, c, {sides: 9, r2: 0.094, top: '#38251c'})
  for (const y of [0.1, 0.27]) f.s.cylinder(0, y, 0, 0.097, 0.012, shade(c, 1.25), {sides: 9})
  f.neon(s => {
    around(9, (x, z, i) => i % 2 || s.box(x * 0.09, 0.15 + (i % 4) * 0.02, z * 0.09, 0.02, 0.05, 0.02, '#ff6a1f'))
    s.cylinder(0, 0.282, 0, 0.078, 0.008, '#ff5a18', {sides: 8})
  }, 0.95)
  flame(f, 0.015, 0.28, 0.01, 0.13)
  flame(f, -0.03, 0.28, -0.01, 0.1)
  f.bulb(0, 0.3, 0, 1.05)
}

const pochodnia: Model = f => {
  f.s.cylinder(0, 0, 0, 0.012, 0.42, Z.drewnoC, {sides: 5, r2: 0.017})
  f.s.cylinder(0, 0.4, 0, 0.022, 0.05, Z.czern, {sides: 6, r2: 0.028})
  flame(f, 0, 0.44, 0, 0.115)
  f.bulb(0, 0.5, 0, 0.85)
}

const tiki: Model = f => {
  const c = '#b98a4a'
  f.s.cylinder(0, 0, 0, 0.012, 0.44, c, {sides: 5})
  for (const y of [0.12, 0.26]) f.s.cylinder(0, y, 0, 0.0155, 0.01, shade(c, 0.75), {sides: 5})
  f.s.lathe(
    0,
    0.4,
    0,
    [
      [0.014, 0],
      [0.042, 0.06],
      [0.03, 0.12]
    ],
    [shade(c, 0.85), c],
    6
  )
  flame(f, 0, 0.515, 0, 0.08)
  f.bulb(0, 0.55, 0, 0.75)
}

/** Gliniany kominek z brzuchem, w którym się pali */
const brzuchacz: Model = f => {
  const c = '#b5613c'
  around(
    3,
    (x, z) =>
      pipe(
        f.s,
        [
          [x * 0.1, 0, z * 0.1],
          [x * 0.075, 0.06, z * 0.075]
        ],
        0.01,
        Z.czern,
        3
      ),
    0.5
  )
  f.s.lathe(
    0,
    0.05,
    0,
    [
      [0.045, 0],
      [0.12, 0.06],
      [0.125, 0.12],
      [0.055, 0.2],
      [0.036, 0.26],
      [0.036, 0.36],
      [0.05, 0.38]
    ],
    [c, c, shade(c, 1.06), c, c, shade(c, 0.9)],
    10
  )
  f.neon(s => s.quad([-0.05, 0.095, 0.128], [0.05, 0.095, 0.128], [0.04, 0.18, 0.116], [-0.04, 0.18, 0.116], '#ff6a1f'), 1)
  flame(f, 0, 0.1, 0.122, 0.062)
  f.s.box(0, 0.075, 0.128, 0.13, 0.016, 0.03, shade(c, 0.85), {bottom: true})
  f.bulb(0, 0.14, 0.15, 0.85)
}

const naftowa: Model = f => {
  const {s} = f
  s.cylinder(0, 0, 0, 0.05, 0.05, f.c, {sides: 9, r2: 0.04, top: shade(f.c, 1.2)})
  s.cylinder(0, 0.05, 0, 0.026, 0.018, Z.stal, {sides: 7})
  flame(f, 0, 0.066, 0.0, 0.07)
  f.neon(
    q =>
      q.lathe(
        0,
        0.068,
        0,
        [
          [0.024, 0],
          [0.036, 0.032],
          [0.02, 0.085]
        ],
        '#ffbe62',
        7
      ),
    0.45
  )
  s.cylinder(0, 0.152, 0, 0.032, 0.02, Z.stal, {sides: 7, r2: 0.018})
  both(m =>
    pipe(
      s,
      [
        [m * 0.045, 0.045, 0],
        [m * 0.052, 0.12, 0],
        [m * 0.026, 0.165, 0]
      ],
      0.004,
      Z.stal,
      3
    )
  )
  pipe(
    s,
    [
      [-0.03, 0.165, 0],
      [-0.03, 0.21, 0],
      [0, 0.228, 0],
      [0.03, 0.21, 0],
      [0.03, 0.165, 0]
    ],
    0.004,
    Z.stal,
    3
  )
  f.bulb(0, 0.105, 0, 0.7)
}

const misa: Model = f => {
  const c = Z.betonC
  f.s.box(0, 0, 0, 0.14, 0.2, 0.14, c, {taper: 0.8, top: shade(c, 1.1)})
  f.s.lathe(
    0,
    0.2,
    0,
    [
      [0.05, 0],
      [0.135, 0.055],
      [0.14, 0.07],
      [0, 0.06]
    ],
    [Z.zelazo, shade(Z.zelazo, 1.3), Z.czern],
    10
  )
  flame(f, 0, 0.26, 0, 0.18)
  flame(f, 0.05, 0.255, 0.02, 0.11)
  flame(f, -0.045, 0.255, -0.02, 0.12)
  f.bulb(0, 0.35, 0, 1.1)
}

/** Tort, przy którym straż pożarna stoi w gotowości */
const tort: Model = f => {
  const {s} = f
  s.cylinder(0, 0, 0, 0.17, 0.012, Z.biel, {sides: 12})
  s.cylinder(0, 0.012, 0, 0.145, 0.085, f.c, {sides: 12, top: '#fff6e6'}).cylinder(0, 0.097, 0, 0.1, 0.07, '#fff6e6', {sides: 11, top: f.c})
  around(12, (x, z) => s.ico(x * 0.135, 0.1, z * 0.135, 0.016, '#fff6e6'))
  around(6, (x, z, i) => candle(f, x * 0.07, 0.167, z * 0.07, 0.05, 0.007, ['#ff7ad1', '#4aa8ff', '#ffd23f'][i % 3]!, 0.26))
}

const kominek: Model = f => {
  const {s} = f
  const c = Z.cegla
  both(m => s.box(m * 0.15, 0, 0, 0.08, 0.3, 0.17, c))
  s.box(0, 0.24, 0, 0.38, 0.09, 0.19, shade(c, 1.1), {bottom: true}).box(0, 0.33, 0, 0.44, 0.022, 0.23, Z.beton, {bottom: true})
  s.box(0, 0, -0.07, 0.22, 0.24, 0.03, '#3a2a26').box(0, 0, 0.01, 0.22, 0.03, 0.16, Z.betonC)
  s.box(0, 0.35, -0.03, 0.17, 0.32, 0.12, c, {taper: 0.85, top: Z.czern})
  both(m => s.barrel(m * 0.03, 0.045, 0.03, 0.016, 0.14, Z.drewnoC, {along: 'x', sides: 5}))
  flame(f, 0, 0.05, 0.02, 0.13)
  flame(f, 0.05, 0.05, 0.02, 0.09)
  flame(f, -0.05, 0.05, 0.02, 0.1)
  f.bulb(0, 0.12, 0.08, 1)
}

export const MODELE_OGIEN: Record<string, Model> = {
  swieczka,
  'swiece-trzy': swieceTrzy,
  kandelabr,
  znicz,
  kaganek,
  lampion,
  ognisko,
  koksownik,
  pochodnia,
  tiki,
  brzuchacz,
  naftowa,
  misa,
  'tort-urodzinowy': tort,
  'kominek-ogrodowy': kominek
}

import {shade, Shape} from '../../kit.ts'
import {turned} from '../tools.ts'
import {around, both, pipe, post, TAU, Z} from './czesci.ts'
import type {Model} from './forma.ts'

/** Worek z piaskiem: leży na boku, trochę spłaszczony, z zawiązanym rogiem */
const worek = (s: Shape, x: number, y: number, z: number, i: number): void => {
  const c = ['#cdb58a', '#d9c49b', '#bda479'][i % 3]!
  s.bevel(x, y, z, 0.135, 0.078, 0.15, c, {r: 0.03, top: shade(c, 1.06), edge: shade(c, 0.94)})
  if (i % 2) s.ico(x, y + 0.045, z + 0.082, 0.02, '#a88f66', {squash: 0.8})
}

/** Trzy rzędy worków na mijankę, jak mur z bardzo miękkich cegieł */
const wal: Model = f => {
  let i = 0
  for (const [rzad, ile] of [7, 6, 5].entries())
    for (let k = 0; k < ile; k++) worek(f.s, (k - (ile - 1) / 2) * 0.13, rzad * 0.068, ((i % 3) - 1) * 0.012, i++)
  // Kaczka pilnuje, żeby woda nie weszła bez kolejki
  f.s.ico(0.14, 0.255, 0, 0.032, '#ffd23f', {squash: 0.8})
  f.s.ico(0.165, 0.292, 0, 0.021, '#ffd23f')
  f.s.box(0.191, 0.286, 0, 0.016, 0.008, 0.014, '#ef7d22', {bottom: true})
}

/** Drewniane kraty w dwóch rzędach, pochylone pod śnieg, z tabliczką dla bałwanów */
const plotki: Model = f => {
  for (const [z, x0] of [
    [-0.06, 0],
    [0.07, 0.03]
  ] as const) {
    both(m =>
      pipe(
        f.s,
        [
          [x0 + m * 0.36, 0, z],
          [x0 + m * 0.36, 0.36, z - 0.05]
        ],
        0.014,
        Z.drewnoC
      )
    )
    for (let k = 0; k < 4; k++) {
      const y = 0.08 + k * 0.078
      f.s.box(x0, y, z - (y / 0.36) * 0.05, 0.86, 0.03, 0.014, k % 2 ? Z.drewno : Z.drewnoJ, {bottom: true})
    }
    both(m =>
      pipe(
        f.s,
        [
          [x0 + m * 0.3, 0, z - 0.12],
          [x0 + m * 0.3, 0.24, z - 0.035]
        ],
        0.011,
        Z.drewnoC
      )
    )
  }
  f.s.box(0.1, 0.2, 0.062, 0.14, 0.14, 0.01, '#fff4dc', {bottom: true})
  f.s.box(0.1, 0.262, 0.069, 0.1, 0.02, 0.006, Z.czerwien, {bottom: true})
}

/** Kratowy maszt z miedzianą igłą i kulą, a po boku lina do ziemi */
const piorunochron: Model = f => {
  const {s} = f
  s.cylinder(0, 0, 0, 0.1, 0.05, Z.betonC, {sides: 8})
  const h = 1.18
  around(3, (c, n) =>
    pipe(
      s,
      [
        [c * 0.062, 0.04, n * 0.062],
        [c * 0.016, h, n * 0.016]
      ],
      0.008,
      Z.stal,
      3
    )
  )
  for (let i = 0; i < 6; i++) {
    const [y, r] = [0.12 + i * 0.17, 0.058 - i * 0.0075]
    around(3, (c, n, k) => {
      const a = ((k + 1) / 3) * TAU
      pipe(
        s,
        [
          [c * r, y, n * r],
          [Math.cos(a) * r, y + 0.085, Math.sin(a) * r]
        ],
        0.0045,
        Z.chrom,
        3
      )
    })
  }
  s.as({gloss: 0.8}, q => {
    q.lathe(
      0,
      h,
      0,
      [
        [0.02, 0],
        [0.012, 0.06],
        [0, 0.34]
      ],
      '#c9752f',
      6
    )
    q.ico(0, h + 0.06, 0, 0.042, '#e59a4a', {detail: 1})
  })
  // Korona z kolców, żeby piorun miał w czym wybierać
  around(5, (c, n) =>
    pipe(
      s,
      [
        [c * 0.02, h + 0.06, n * 0.02],
        [c * 0.11, h + 0.15, n * 0.11]
      ],
      0.005,
      '#c9752f',
      3
    )
  )
  pipe(
    s,
    [
      [0.02, h, 0.02],
      [0.1, 0.5, 0.06],
      [0.13, 0.02, 0.1]
    ],
    0.007,
    '#8a4f22'
  )
  s.box(0, 0.42, 0.058, 0.12, 0.1, 0.008, Z.zolty, {bottom: true})
  f.neon(q => q.tri([-0.018, 0.5, 0.0635], [-0.012, 0.455, 0.0635], [0.016, 0.475, 0.0635], '#2c3440'), 0)
}

/** Wielki lejek na lawecie: strzela w chmury powietrzem i dobrym słowem */
const armatka: Model = f => {
  const {s} = f
  s.cylinder(0, 0, 0, 0.24, 0.05, Z.grafit, {sides: 12})
  s.cylinder(0, 0.05, 0, 0.13, 0.1, '#3f7f4f', {sides: 10, r2: 0.1})
  both(m => s.box(m * 0.115, 0.1, 0, 0.035, 0.26, 0.11, '#2f6a40', {taper: 0.75}))
  const rura = new Shape()
  rura.lathe(
    0,
    -0.13,
    0,
    [
      [0.07, 0],
      [0.09, 0.05],
      [0.066, 0.12],
      [0.07, 0.36],
      [0.15, 0.66],
      [0.235, 0.84]
    ],
    ['#3f8f56', '#57a86c', '#f0bf2a'],
    12
  )
  // Wnętrze lejka: bez niego z góry byłoby widać na wylot
  rura.lathe(
    0,
    -0.13,
    0,
    [
      [0.222, 0.84],
      [0.136, 0.66],
      [0.02, 0.5]
    ],
    '#23303a',
    12
  )
  rura.cylinder(0, 0.18, 0, 0.082, 0.03, Z.mosiadz, {sides: 10})
  s.add(turned(rura, 0.24), 0, 0.32, 0)
  s.cylinder(0.2, 0.05, -0.1, 0.045, 0.2, Z.czerwien, {sides: 8})
  s.ico(0.2, 0.25, -0.1, 0.045, Z.czerwien, {squash: 0.5})
  pipe(
    s,
    [
      [0.2, 0.26, -0.1],
      [0.14, 0.34, -0.12],
      [0.04, 0.24, -0.07]
    ],
    0.012,
    Z.czern
  )
}

/** Środek śmigła nad ziemią i jego promień; z tego korzysta też animacja w cesze */
export const SMIGLO = {y: 0.98, z: 0.1, r: 0.43} as const

/** Cztery łopaty wokół osi Z, tak jak patrzy front */
export function smiglo(): Shape {
  const s = new Shape().look({season: 'czysty', gloss: 0.35})
  const lopata = new Shape().look({season: 'czysty', gloss: 0.35})
  lopata.prism(
    [
      [0.035, 0.02],
      [0.13, 0.105],
      [0.34, 0.12],
      [SMIGLO.r - 0.02, 0.03],
      [SMIGLO.r - 0.03, -0.05],
      [0.14, -0.045],
      [0.035, -0.02]
    ],
    -0.009,
    0.018,
    '#d8dee6',
    {top: '#f4f6f8', bottom: true}
  )
  const stoi = turned(lopata, Math.PI / 2)
  for (let i = 0; i < 4; i++) s.add(turned(stoi, 0, 0, (i * Math.PI) / 2))
  const piasta = new Shape().look({season: 'czysty', gloss: 0.5}).lathe(
    0,
    -0.03,
    0,
    [
      [0.07, 0],
      [0.07, 0.04],
      [0, 0.1]
    ],
    Z.czerwien,
    10
  )
  return s.add(turned(piasta, Math.PI / 2))
}

/** Wentylator jak z biura, tylko że na tornada: obręcz, krata, śmigło i guzik z trzema biegami, z czego dwa na pokaz */
const wentylator: Model = f => {
  const {s} = f
  s.cylinder(0, 0, 0, 0.26, 0.06, Z.grafit, {sides: 14})
  s.cylinder(0, 0.06, 0, 0.19, 0.05, '#e9edf2', {sides: 12, r2: 0.12})
  post(s, 0.66, {y: 0.09, r: 0.045, foot: 0.07, color: '#cfd6de', sides: 8})
  // Silnik z tyłu
  const silnik = new Shape().lathe(
    0,
    0,
    0,
    [
      [0, -0.2],
      [0.1, -0.17],
      [0.12, -0.02],
      [0.05, 0.06]
    ],
    ['#e9edf2', '#cfd6de'],
    10
  )
  s.add(turned(silnik, Math.PI / 2), 0, SMIGLO.y, 0.02)
  for (const z of [0.05, 0.17])
    s.tube(
      Array.from({length: 21}, (_, i) => [Math.cos((i / 20) * TAU) * 0.5, SMIGLO.y + Math.sin((i / 20) * TAU) * 0.5, z] as const),
      0.018,
      '#3f78b5',
      {sides: 4, caps: false}
    )
  around(8, (c, n) => {
    pipe(
      s,
      [
        [c * 0.5, SMIGLO.y + n * 0.5, 0.05],
        [c * 0.5, SMIGLO.y + n * 0.5, 0.17]
      ],
      0.012,
      '#3f78b5',
      3
    )
    pipe(
      s,
      [
        [c * 0.06, SMIGLO.y + n * 0.06, 0.2],
        [c * 0.5, SMIGLO.y + n * 0.5, 0.17]
      ],
      0.006,
      Z.chrom,
      3
    )
  })
  s.add(smiglo(), 0, SMIGLO.y, SMIGLO.z)
  s.box(0, 0.3, 0.05, 0.08, 0.16, 0.03, '#e9edf2', {bottom: true})
  for (const [i, c] of [Z.czerwien, Z.zolty, Z.zielen].entries()) s.box(0, 0.33 + i * 0.045, 0.068, 0.036, 0.026, 0.01, c, {bottom: true})
}

export const MODELE_OCHRONA: Record<string, Model> = {wal, plotki, piorunochron, armatka, wentylator}

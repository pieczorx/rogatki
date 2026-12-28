import {shade, type Vec} from '../../kit.ts'
import {around, both, globe, pipe, post, shadeLamp, slate, Z} from './czesci.ts'
import type {Forma, Model} from './forma.ts'

/** Szklana klatka z daszkiem, jak w gazowniach całej Europy. (y) to spód klatki. */
function cage(f: Forma, x: number, y: number, z: number, k: number, iron: string): void {
  const {s} = f
  s.cylinder(x, y - 0.022 * k, z, 0.026 * k, 0.025 * k, iron, {r2: 0.046 * k, sides: 6})
  f.neon(q => q.cylinder(x, y + 0.003, z, 0.034 * k, 0.105 * k, f.c, {r2: 0.05 * k, sides: 6}), 0.9)
  around(3, (c, n) =>
    s.tube(
      [
        [x + c * 0.037 * k, y, z + n * 0.037 * k],
        [x + c * 0.053 * k, y + 0.11 * k, z + n * 0.053 * k]
      ],
      0.005 * k,
      iron,
      {sides: 3, caps: false}
    )
  )
  s.lathe(
    x,
    y + 0.106 * k,
    z,
    [
      [0.066 * k, 0],
      [0.06 * k, 0.012 * k],
      [0.026 * k, 0.05 * k],
      [0.022 * k, 0.066 * k],
      [0, 0.1 * k]
    ],
    [iron, shade(iron, 1.25), iron, iron],
    6
  )
  f.bulb(x, y + 0.055 * k, z, 0.95 * k)
}

const latarnia: Model = f => {
  const {s} = f
  s.lathe(
    0,
    0,
    0,
    [
      [0.055, 0],
      [0.05, 0.05],
      [0.026, 0.09],
      [0.022, 0.2],
      [0.03, 0.215],
      [0.018, 0.23],
      [0.014, 0.62]
    ],
    Z.zelazo,
    6
  )
  s.box(0, 0.555, 0, 0.17, 0.014, 0.014, Z.zelazo, {bottom: true})
  cage(f, 0, 0.642, 0, 1, Z.zelazo)
}

/** Słup zakręcony jak laska biskupa; światło wisi pod zawijasem */
const pastoral: Model = f => {
  post(f.s, 0.78, {r: 0.013, foot: 0.05, color: '#23493c'})
  pipe(
    f.s,
    [
      [0, 0.74, 0],
      [0, 0.86, 0.01],
      [0, 0.94, 0.06],
      [0, 0.95, 0.13],
      [0, 0.89, 0.18],
      [0, 0.83, 0.17],
      [0, 0.82, 0.13],
      [0, 0.85, 0.115]
    ],
    0.009,
    '#23493c'
  )
  shadeLamp(f, 0, 0.775, 0.175, 0.055, '#23493c')
}

const sodowa: Model = f => {
  const {s} = f
  s.box(0, 0, 0, 0.05, 0.95, 0.05, Z.beton, {taper: 0.55, top: Z.betonC})
  s.box(0, 0, 0, 0.07, 0.03, 0.07, Z.betonC)
  pipe(
    s,
    [
      [0, 0.92, 0],
      [0, 1, 0.05],
      [0, 1.02, 0.2]
    ],
    0.009,
    Z.stal
  )
  s.box(0, 1.005, 0.25, 0.06, 0.035, 0.15, Z.stal, {taper: 0.7, bottom: true})
  f.neon(q => q.box(0, 0.988, 0.255, 0.046, 0.018, 0.11, f.c, {bottom: true}), 1)
  f.bulb(0, 0.99, 0.255, 1.15)
}

/** Drewniany słup z talerzem: stoi przy każdej drodze do pegeeru */
const rteciowka: Model = f => {
  const {s} = f
  s.cylinder(0, 0, 0, 0.028, 0.92, Z.drewnoC, {r2: 0.02, sides: 6})
  pipe(
    s,
    [
      [0, 0.85, 0.01],
      [0, 0.92, 0.08],
      [0, 0.9, 0.13]
    ],
    0.007,
    Z.stal,
    3
  )
  shadeLamp(f, 0, 0.855, 0.13, 0.075, '#dfe2dc', 0.03)
  both(m => s.box(m * 0.05, 0.88, 0, 0.012, 0.03, 0.012, Z.biel))
  s.box(0, 0.87, 0, 0.14, 0.014, 0.018, Z.drewnoC, {bottom: true})
}

const ledUliczna: Model = f => {
  const {s} = f
  s.box(0, 0, 0, 0.045, 0.98, 0.022, '#cfd4d9', {taper: 0.7})
  s.box(0, 0.965, 0.13, 0.06, 0.014, 0.3, '#cfd4d9', {bottom: true, top: '#1c2a4a'})
  f.neon(q => both(m => q.box(m * 0.015, 0.957, 0.18, 0.014, 0.008, 0.17, f.c, {bottom: true})), 1)
  f.bulb(0, 0.955, 0.18, 0.9)
}

const parkowa: Model = f => {
  post(f.s, 0.52, {r: 0.013, foot: 0.045})
  f.s.cylinder(0, 0.52, 0, 0.03, 0.015, Z.zelazo, {sides: 7})
  globe(f, 0, 0.585, 0, 0.058, 0.85)
}

/** Grzybek z osiedla: kapelusz trzyma światło nisko */
const grzybek: Model = f => {
  post(f.s, 0.34, {r: 0.018, foot: 0.04, color: Z.grafit})
  f.neon(q => q.cylinder(0, 0.33, 0, 0.032, 0.06, f.c, {sides: 7}), 0.9)
  f.s.lathe(
    0,
    0.385,
    0,
    [
      [0.03, -0.004],
      [0.115, 0],
      [0.075, 0.035],
      [0, 0.055]
    ],
    [shade(Z.grafit, 0.6), Z.grafit, shade(Z.grafit, 1.2)],
    9
  )
  f.bulb(0, 0.36, 0, 0.65)
}

/** Pięć kul na ramionach, jak na alejach, po których kiedyś jeździły dorożki */
const wielkomiejska: Model = f => {
  const c = '#25332f'
  post(f.s, 0.74, {r: 0.018, foot: 0.07, color: c, sides: 8})
  around(4, (x, z) => {
    pipe(
      f.s,
      [
        [0, 0.6, 0],
        [x * 0.09, 0.6, z * 0.09],
        [x * 0.14, 0.67, z * 0.14]
      ],
      0.008,
      c,
      4
    )
    globe(f, x * 0.14, 0.715, z * 0.14, 0.042, 0.5)
  })
  globe(f, 0, 0.8, 0, 0.055, 0.85)
  f.s.ico(0, 0.868, 0, 0.014, Z.mosiadz)
}

const nadmorska: Model = f => {
  const {s} = f
  for (let i = 0; i < 6; i++) s.cylinder(0, i * 0.12, 0, 0.02, 0.12, i % 2 ? Z.biel : '#2f6f9f', {sides: 6})
  both(m => {
    pipe(
      s,
      [
        [0, 0.7, 0],
        [m * 0.08, 0.78, 0],
        [m * 0.15, 0.75, 0]
      ],
      0.008,
      Z.biel
    )
    shadeLamp(f, m * 0.15, 0.7, 0, 0.05, '#2f6f9f')
  })
  // Mewa pilnuje, żeby nikt nie jadł gofra w spokoju
  s.as({season: 'czysty'}, q => {
    q.ico(0, 0.755, 0, 0.026, '#f5f4ef', {squash: 0.8}).ico(0, 0.79, 0.02, 0.014, '#f5f4ef')
    q.box(0, 0.784, 0.038, 0.008, 0.007, 0.014, Z.pomarancz).box(0, 0.753, -0.022, 0.02, 0.01, 0.03, Z.stal)
  })
}

/** Kamienna latarnia ogrodowa z oknem na świecę */
const toro: Model = f => {
  const {s} = f
  const k = Z.kamien
  s.cylinder(0, 0, 0, 0.09, 0.03, shade(k, 0.9), {sides: 6}).cylinder(0, 0.03, 0, 0.038, 0.16, k, {sides: 6, r2: 0.032})
  s.cylinder(0, 0.19, 0, 0.045, 0.03, k, {sides: 6, r2: 0.085})
  f.neon(q => q.box(0, 0.225, 0, 0.078, 0.075, 0.078, f.c), 0.85)
  for (const [x, z] of [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1]
  ] as const)
    s.box(x * 0.042, 0.22, z * 0.042, 0.022, 0.085, 0.022, k)
  s.lathe(
    0,
    0.3,
    0,
    [
      [0.05, -0.002],
      [0.145, 0.012],
      [0.13, 0.03],
      [0.05, 0.065],
      [0.028, 0.085],
      [0, 0.125]
    ],
    [shade(k, 0.7), k, '#8f9a86', shade(k, 1.1), k],
    6
  )
  f.bulb(0, 0.262, 0, 0.62)
}

const andon: Model = f => {
  const {s} = f
  f.neon(q => q.box(0, 0.06, 0, 0.115, 0.27, 0.115, f.c), 0.62)
  for (const [x, z] of [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1]
  ] as const)
    s.box(x * 0.06, 0, z * 0.06, 0.014, 0.37, 0.014, Z.drewnoC)
  for (const y of [0.055, 0.19, 0.325]) s.box(0, y, 0, 0.13, 0.011, 0.13, Z.drewnoC, {bottom: true})
  f.bulb(0, 0.2, 0, 0.7)
}

/** Stoi w lesie bez powodu i bez kabla */
const zSzafy: Model = f => {
  const c = '#1f3a34'
  post(f.s, 0.7, {r: 0.016, foot: 0.065, color: c, sides: 8})
  f.s.box(0, 0.62, 0, 0.2, 0.013, 0.013, c, {bottom: true})
  both(m => f.s.ico(m * 0.1, 0.627, 0, 0.012, c))
  cage(f, 0, 0.725, 0, 1.25, c)
}

const paryska: Model = f => {
  const c = '#2c4a3e'
  post(f.s, 0.66, {r: 0.017, foot: 0.07, color: c, sides: 8})
  both(m => {
    pipe(
      f.s,
      [
        [0, 0.52, 0],
        [m * 0.07, 0.5, 0],
        [m * 0.14, 0.56, 0],
        [m * 0.14, 0.6, 0]
      ],
      0.008,
      c
    )
    cage(f, m * 0.14, 0.62, 0, 0.8, c)
  })
  cage(f, 0, 0.69, 0, 0.95, c)
}

/** Zawijas znad piątej alei */
const nowojorska: Model = f => {
  const c = '#30343c'
  post(f.s, 0.86, {r: 0.015, foot: 0.055, color: c})
  const hook: Vec[] = [
    [0, 0.84, 0],
    [0, 0.98, 0.02],
    [0, 1.05, 0.09],
    [0, 1.04, 0.17],
    [0, 0.98, 0.2]
  ]
  pipe(f.s, hook, 0.01, c)
  pipe(
    f.s,
    [
      [0, 0.92, 0.015],
      [0, 0.94, 0.07],
      [0, 1, 0.075],
      [0, 1.03, 0.05]
    ],
    0.005,
    c,
    3
  )
  f.s.cylinder(0, 0.95, 0.2, 0.03, 0.03, c, {r2: 0.014, sides: 7})
  f.neon(
    q =>
      q.lathe(
        0,
        0.885,
        0.2,
        [
          [0, 0],
          [0.035, 0.022],
          [0.03, 0.066]
        ],
        f.c,
        7
      ),
    0.95
  )
  f.bulb(0, 0.91, 0.2, 1)
}

const holenderska: Model = f => {
  const {s} = f
  post(s, 0.44, {r: 0.017, foot: 0.05, color: '#1f4f3a'})
  s.cylinder(0, 0.44, 0, 0.022, 0.02, '#1f4f3a', {r2: 0.042, sides: 4, turn: Math.PI / 4})
  f.neon(q => q.cylinder(0, 0.46, 0, 0.042, 0.085, f.c, {r2: 0.07, sides: 4, turn: Math.PI / 4}), 0.85)
  s.cylinder(0, 0.545, 0, 0.085, 0.06, '#1f4f3a', {r2: 0.02, sides: 4, turn: Math.PI / 4}).ico(0, 0.615, 0, 0.014, Z.mosiadz)
  f.bulb(0, 0.505, 0, 0.8)
}

const sloneczna: Model = f => {
  const {s} = f
  post(s, 0.72, {r: 0.013, foot: 0.045, color: Z.stal})
  pipe(
    s,
    [
      [0, 0.62, 0],
      [0, 0.66, 0.12]
    ],
    0.008,
    Z.stal
  )
  s.box(0, 0.65, 0.16, 0.055, 0.018, 0.1, Z.grafit, {bottom: true})
  f.neon(q => q.box(0, 0.643, 0.165, 0.042, 0.009, 0.08, f.c, {bottom: true}), 1)
  // Panel patrzy na południe nawet wtedy, gdy jest styczeń
  s.as({gloss: 0.9, season: 'odsniezany'}, q =>
    q
      .quad([-0.1, 0.7, 0.07], [0.1, 0.7, 0.07], [0.1, 0.79, -0.06], [-0.1, 0.79, -0.06], '#24488a')
      .quad([0.1, 0.69, 0.07], [-0.1, 0.69, 0.07], [-0.1, 0.78, -0.06], [0.1, 0.78, -0.06], Z.stal)
  )
  f.bulb(0, 0.64, 0.165, 0.8)
}

/** Cztery reflektory na kratownicy: orlik, na którym gra się do dwudziestej drugiej */
const boiskowa: Model = f => {
  const {s} = f
  s.box(0, 0, 0, 0.1, 0.035, 0.1, Z.betonC)
  for (const [x, z] of [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1]
  ] as const)
    pipe(
      s,
      [
        [x * 0.036, 0.03, z * 0.036],
        [x * 0.02, 1.2, z * 0.02]
      ],
      0.006,
      Z.stal,
      3
    )
  for (let i = 1; i < 7; i++) s.box(0, i * 0.17, 0, 0.07 - i * 0.004, 0.007, 0.07 - i * 0.004, Z.stal, {bottom: true})
  s.box(0, 1.2, 0, 0.27, 0.014, 0.02, Z.stal, {bottom: true}).box(0, 1.31, 0, 0.27, 0.014, 0.02, Z.stal, {bottom: true})
  for (const x of [-0.075, 0.075])
    for (const y of [1.215, 1.325]) {
      s.box(x, y, 0.02, 0.11, 0.075, 0.045, Z.grafit, {bottom: true})
      f.neon(
        q =>
          q.quad(
            [x - 0.045, y + 0.01, 0.045],
            [x + 0.045, y + 0.01, 0.045],
            [x + 0.045, y + 0.065, 0.045],
            [x - 0.045, y + 0.065, 0.045],
            f.c
          ),
        1
      )
    }
  f.bulb(0, 1.3, 0.06, 1.7)
}

const reflektor: Model = f => {
  const {s} = f
  s.box(0, 0, 0, 0.09, 0.014, 0.07, Z.grafit)
  both(m => s.box(m * 0.05, 0.01, 0, 0.008, 0.075, 0.02, Z.grafit))
  s.barrel(0, 0.075, 0, 0.042, 0.075, Z.czern, {along: 'z', sides: 9, cap: Z.grafit})
  f.neon(q => q.barrel(0, 0.075, 0.034, 0.036, 0.012, f.c, {along: 'z', sides: 9}), 1)
  f.bulb(0, 0.078, 0.05, 0.7)
}

/** Teatralny, na trójnogu i ze skrzydełkami */
const teatralny: Model = f => {
  const {s} = f
  around(
    3,
    (x, z) =>
      pipe(
        s,
        [
          [0, 0.3, 0],
          [x * 0.12, 0, z * 0.12]
        ],
        0.007,
        Z.czern,
        3
      ),
    0.5
  )
  s.box(0, 0.28, 0, 0.012, 0.16, 0.012, Z.czern)
  s.barrel(0, 0.475, -0.01, 0.05, 0.12, Z.czern, {along: 'z', sides: 9, cap: Z.grafit})
  f.neon(q => q.barrel(0, 0.475, 0.05, 0.042, 0.012, f.c, {along: 'z', sides: 9}), 1)
  for (const [x, y, w, h] of [
    [0, 0.53, 0.09, 0.008],
    [0, 0.415, 0.09, 0.008],
    [-0.055, 0.435, 0.008, 0.08],
    [0.055, 0.435, 0.008, 0.08]
  ] as const)
    s.box(x, y, 0.08, w, h, 0.06, Z.czern, {bottom: true})
  f.bulb(0, 0.475, 0.07, 0.85)
}

const slupek: Model = f => {
  const {s} = f
  s.cylinder(0, 0, 0, 0.034, 0.2, Z.grafit, {sides: 8})
  f.neon(q => q.cylinder(0, 0.2, 0, 0.03, 0.045, f.c, {sides: 8}), 0.9)
  s.cylinder(0, 0.245, 0, 0.036, 0.018, Z.grafit, {sides: 8, top: shade(Z.grafit, 1.2)})
  f.bulb(0, 0.222, 0, 0.5)
}

/** Peronowa: emaliowany talerz, pod którym czeka się na pociąg z Radomia */
const peronowa: Model = f => {
  const {s} = f
  post(s, 0.8, {r: 0.016, foot: 0.05, color: '#2b4a7a'})
  pipe(
    s,
    [
      [0, 0.78, 0],
      [0, 0.86, 0.04],
      [0, 0.86, 0.13],
      [0, 0.8, 0.16]
    ],
    0.008,
    '#2b4a7a'
  )
  shadeLamp(f, 0, 0.745, 0.16, 0.085, '#2b4a7a', 0.045)
}

/** Latarnia morska w wersji na skwer: światło obiega okolicę */
const latarenka: Model = f => {
  const {s} = f
  for (let i = 0; i < 4; i++) {
    const [a, b] = [0.12 - i * 0.012, 0.108 - i * 0.012]
    s.cylinder(0, i * 0.13, 0, a, 0.13, i % 2 ? Z.biel : Z.czerwien, {r2: b, sides: 9})
  }
  s.box(0, 0, 0.115, 0.05, 0.09, 0.02, Z.drewnoC)
  s.cylinder(0, 0.52, 0, 0.1, 0.014, Z.czern, {sides: 9})
  around(9, (x, z) => s.box(x * 0.092, 0.53, z * 0.092, 0.006, 0.045, 0.006, Z.czern))
  f.neon(q => q.cylinder(0, 0.534, 0, 0.05, 0.085, f.c, {sides: 8}), 1)
  s.lathe(
    0,
    0.619,
    0,
    [
      [0.068, 0],
      [0.05, 0.035],
      [0, 0.07]
    ],
    Z.czerwien,
    9
  )
  f.bulb(0, 0.58, 0, 1.3)
}

/** Lampa szpiegowska z mostu: wąski stożek i mgła w cenie */
const mostowa: Model = f => {
  const c = '#3a3f4a'
  slate(
    f.s,
    [
      [-0.04, 0],
      [0.04, 0],
      [0.018, 0.62],
      [-0.018, 0.62]
    ],
    0.03,
    c
  )
  both(m => {
    pipe(
      f.s,
      [
        [0, 0.6, 0],
        [m * 0.12, 0.66, 0]
      ],
      0.008,
      c
    )
    f.s.cylinder(m * 0.13, 0.625, 0, 0.034, 0.05, c, {r2: 0.02, sides: 7})
    f.neon(q => q.cylinder(m * 0.13, 0.605, 0, 0.026, 0.022, f.c, {sides: 7}), 1)
    f.bulb(m * 0.13, 0.61, 0, 0.7)
  })
}

export const MODELE_LATARNIE: Record<string, Model> = {
  latarnia,
  pastoral,
  sodowa,
  rteciowka,
  'led-uliczna': ledUliczna,
  parkowa,
  'lampa-grzybek': grzybek,
  wielkomiejska,
  nadmorska,
  toro,
  andon,
  'z-szafy': zSzafy,
  paryska,
  nowojorska,
  holenderska,
  sloneczna,
  boiskowa,
  reflektor,
  teatralny,
  'slupek-swietlny': slupek,
  peronowa,
  latarenka,
  mostowa
}

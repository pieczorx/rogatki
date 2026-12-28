import {type Shape, shade, type Vec} from '../../kit.ts'
import {bench} from '../miasto/klocki.ts'
import * as U from '../miasto/ulica.ts'
import {around, blooms, both, globe, oval, pipe, post, slate, Z} from './czesci.ts'
import type {Forma, Model} from './forma.ts'

const lawkaPark: Model = f => void bench(f.s, 0, 0, 0, f.c)

const lawkaBeton: Model = f => {
  both(m => f.s.box(m * 0.13, 0, 0, 0.05, 0.075, 0.1, Z.beton, {taper: 0.85}))
  for (const z of [-0.03, 0, 0.03]) f.s.box(0, 0.075, z, 0.36, 0.014, 0.026, Z.zielen, {bottom: true})
}

/** Żeliwna, z zawijasami na bokach */
const lawkaZeliwna: Model = f => {
  const c = '#24503f'
  both(m => {
    pipe(
      f.s,
      [
        [m * 0.15, 0, 0.045],
        [m * 0.15, 0.08, 0.03],
        [m * 0.15, 0.085, -0.03],
        [m * 0.15, 0.2, -0.062]
      ],
      0.007,
      c
    )
    pipe(
      f.s,
      [
        [m * 0.15, 0, -0.05],
        [m * 0.15, 0.085, -0.03]
      ],
      0.007,
      c
    )
    pipe(
      f.s,
      [
        [m * 0.15, 0.08, 0.04],
        [m * 0.15, 0.125, 0.045],
        [m * 0.15, 0.13, -0.04]
      ],
      0.006,
      c
    )
  })
  for (const z of [-0.022, 0.006, 0.034]) f.s.box(0, 0.082, z, 0.32, 0.01, 0.022, f.c, {bottom: true})
  for (const y of [0.115, 0.148, 0.18]) f.s.box(0, y, -0.04 - (y - 0.1) * 0.26, 0.32, 0.022, 0.009, f.c, {bottom: true})
}

const kosz: Model = f => {
  f.s
    .cylinder(0, 0.012, 0, 0.036, 0.11, f.c, {sides: 8, r2: 0.046, top: Z.czern})
    .cylinder(0, 0.12, 0, 0.05, 0.014, shade(f.c, 1.25), {sides: 8, r2: 0.044, top: Z.czern})
  // Papierek obok, bo nikt nigdy nie trafia
  f.s.box(0.075, 0, 0.03, 0.022, 0.012, 0.018, Z.biel, {taper: 0.7})
}

const kosze: Model = f => {
  for (const [i, c] of ['#2f78b0', '#e0b32c', '#3f9a58', '#6b4a32'].entries()) {
    const x = (i - 1.5) * 0.105
    f.s.box(x, 0.02, 0, 0.09, 0.14, 0.09, c, {taper: 1.08}).box(x, 0.16, 0, 0.1, 0.022, 0.1, shade(c, 0.8), {taperZ: 0.7})
    f.s.box(x, 0.128, 0.047, 0.05, 0.016, 0.006, Z.czern, {bottom: true})
  }
}

const slupek: Model = f => {
  f.s
    .cylinder(0, 0, 0, 0.02, 0.15, Z.zelazo, {sides: 7})
    .cylinder(0, 0.15, 0, 0.026, 0.01, Z.zelazo, {sides: 7})
    .ico(0, 0.176, 0, 0.021, f.c)
}

const lancuch: Model = f => {
  both(m => {
    f.s.cylinder(m * 0.44, 0, 0, 0.022, 0.17, Z.zelazo, {sides: 7})
    f.s.ico(m * 0.44, 0.19, 0, 0.024, f.c)
  })
  pipe(
    f.s,
    Array.from({length: 9}, (_, i): Vec => {
      const t = i / 8
      return [-0.44 + t * 0.88, 0.155 - 0.09 * 4 * t * (1 - t), 0]
    }),
    0.006,
    Z.stal,
    3
  )
}

/** Barierka z przejścia, o którą opiera się pół miasta */
const barierka: Model = f => {
  const stripe = (i: number): string => (i % 2 ? Z.biel : f.c)
  both(m =>
    pipe(
      f.s,
      [
        [m * 0.42, 0, 0],
        [m * 0.42, 0.17, 0],
        [m * 0.36, 0.2, 0]
      ],
      0.01,
      f.c,
      5
    )
  )
  for (let i = 0; i < 6; i++) f.s.barrel(-0.3 + i * 0.12, 0.2, 0, 0.01, 0.12, stripe(i), {sides: 5})
  f.s.barrel(0, 0.1, 0, 0.007, 0.84, Z.biel, {sides: 4})
}

const plotekMiejski: Model = f => {
  for (const y of [0.045, 0.19]) f.s.box(0, y, 0, 0.92, 0.014, 0.012, f.c, {bottom: true})
  for (let i = 0; i <= 14; i++) f.s.box(-0.45 + i * 0.0643, 0.05, 0, 0.008, 0.145, 0.008, f.c)
  for (const x of [-0.45, 0, 0.45]) f.s.box(x, 0, 0, 0.018, 0.22, 0.018, shade(f.c, 0.8)).ico(x, 0.226, 0, 0.014, Z.mosiadz)
}

const zapora: Model = f => {
  both(m => f.s.box(m * 0.32, 0, 0, 0.028, 0.2, 0.12, Z.betonC, {taperZ: 0.3}))
  for (const y of [0.1, 0.185])
    for (let i = 0; i < 6; i++) f.s.box(-0.333 + i * 0.133, y, 0, 0.133, 0.05, 0.016, i % 2 ? Z.biel : Z.czerwien, {bottom: true})
  f.neon(s => both(m => s.ico(m * 0.32, 0.26, 0, 0.022, '#ff9a2e')), 1)
  both(m => f.bulb(m * 0.32, 0.26, 0, 0.35))
}

/** Słupek pocztowy z Londynu */
const skrzynkaLondyn: Model = f => {
  const c = '#c1272d'
  f.s.cylinder(0, 0, 0, 0.066, 0.03, Z.czern, {sides: 10}).cylinder(0, 0.03, 0, 0.058, 0.24, c, {sides: 10})
  f.s.lathe(
    0,
    0.27,
    0,
    [
      [0.07, 0],
      [0.066, 0.02],
      [0.03, 0.042],
      [0, 0.046]
    ],
    [shade(c, 0.9), c, shade(c, 1.15)],
    10
  )
  f.s.box(0, 0.215, 0.053, 0.062, 0.014, 0.014, Z.czern, {bottom: true}).box(0, 0.12, 0.054, 0.045, 0.055, 0.008, Z.biel, {bottom: true})
}

/** Czerwona budka: w środku żarówka i zapach, którego nikt nie wyjaśnił */
const budkaLondyn: Model = f => {
  const c = '#c1272d'
  const {s} = f
  s.box(0, 0, 0, 0.2, 0.03, 0.2, shade(c, 0.8))
  f.neon(q => q.box(0, 0.05, 0, 0.158, 0.38, 0.158, f.c), 0.32)
  for (const [x, z] of [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1]
  ] as const)
    s.box(x * 0.084, 0.03, z * 0.084, 0.022, 0.44, 0.022, c)
  for (const y of [0.03, 0.12, 0.2, 0.28, 0.36, 0.43]) s.box(0, y, 0, 0.178, 0.012, 0.178, c, {bottom: true})
  for (const x of [-0.028, 0.028]) s.box(x, 0.04, 0, 0.007, 0.4, 0.172, c).box(0, 0.04, x, 0.172, 0.4, 0.007, c)
  s.box(0, 0.47, 0, 0.2, 0.045, 0.2, c, {bottom: true})
  f.neon(q => {
    q.quad([-0.07, 0.48, 0.103], [0.07, 0.48, 0.103], [0.07, 0.505, 0.103], [-0.07, 0.505, 0.103], '#fff4d6')
    q.quad([0.07, 0.48, -0.103], [-0.07, 0.48, -0.103], [-0.07, 0.505, -0.103], [0.07, 0.505, -0.103], '#fff4d6')
  }, 0.5)
  s.lathe(
    0,
    0.515,
    0,
    [
      [0.138, 0],
      [0.11, 0.022],
      [0, 0.045]
    ],
    shade(c, 1.08),
    4,
    Math.PI / 4
  )
  f.bulb(0, 0.3, 0.05, 1)
}

const budkaPolska: Model = f => {
  const {s} = f
  const c = '#2a63b8'
  s.box(0, 0, 0, 0.026, 0.42, 0.026, Z.stal)
  s.box(0, 0.2, 0.01, 0.17, 0.24, 0.022, c, {bottom: true})
  both(m => s.box(m * 0.085, 0.2, 0.05, 0.01, 0.24, 0.09, '#9fc4d8', {bottom: true}))
  s.box(0, 0.44, 0.045, 0.19, 0.03, 0.11, Z.zolty, {bottom: true})
  s.box(-0.02, 0.25, 0.032, 0.075, 0.11, 0.03, Z.stal, {bottom: true}).box(-0.065, 0.26, 0.05, 0.016, 0.09, 0.02, Z.czern, {bottom: true})
  f.neon(q => q.box(0, 0.433, 0.05, 0.13, 0.008, 0.05, f.c, {bottom: true}), 0.8)
  f.bulb(0, 0.42, 0.06, 0.6)
}

const slupOgloszen: Model = f => {
  const {s} = f
  s.cylinder(0, 0, 0, 0.115, 0.045, Z.betonC, {sides: 12}).cylinder(0, 0.045, 0, 0.1, 0.42, '#d9d2c0', {sides: 12})
  s.lathe(
    0,
    0.465,
    0,
    [
      [0.125, 0],
      [0.12, 0.018],
      [0.05, 0.062],
      [0, 0.1]
    ],
    ['#23493c', '#2f5f4e', '#23493c'],
    12
  )
  for (const [i, c] of ['#e9c46a', '#e76f51', '#8ab17d', '#6f93b8', '#ef8fae'].entries()) {
    const a = 0.9 + i * 1.05
    const [x, z] = [Math.sin(a), Math.cos(a)]
    const [w, h, y] = [0.045, 0.11 + (i % 3) * 0.025, 0.1 + ((i * 3) % 4) * 0.05]
    const at = (u: number, v: number): Vec => [x * 0.1015 + z * u, y + v, z * 0.1015 - x * u]
    s.quad(at(-w, 0), at(w, 0), at(w, h), at(-w, h), c)
  }
  f.screen({
    x: 0,
    y: 0.27,
    z: 0.103,
    w: 0.115,
    h: 0.28,
    paper: '#fbf3df',
    ink: '#2a2230',
    empty: 'ZGINĄŁ KOT. ZNALAZŁ SIĘ. NIE CHCE WRÓCIĆ.'
  })
}

const wiata: Model = f => {
  const {s} = f
  const c = f.c
  for (const x of [-0.36, 0.36]) for (const z of [-0.11, 0.1]) s.box(x, 0, z, 0.018, 0.47, 0.018, c)
  s.box(0, 0.47, 0, 0.84, 0.022, 0.3, c, {bottom: true, top: shade(c, 1.2)})
  s.as({gloss: 0.9, season: 'czysty'}, q => {
    q.box(0, 0.06, -0.112, 0.7, 0.38, 0.006, '#a8cbd6')
    both(m => q.box(m * 0.36, 0.06, -0.02, 0.006, 0.38, 0.16, '#a8cbd6'))
  })
  s.box(-0.05, 0.075, -0.06, 0.44, 0.016, 0.07, Z.drewno, {bottom: true})
  for (const x of [-0.22, 0.12]) s.box(x, 0, -0.06, 0.014, 0.075, 0.05, Z.stal)
  f.neon(
    q => q.box(0.27, 0.12, -0.1, 0.14, 0.27, 0.016, '#cfe6ff').box(0, 0.464, 0, 0.5, 0.008, 0.05, f.type.light!.color, {bottom: true}),
    0.7
  )
  f.screen({x: 0, y: 0.505, z: 0.152, w: 0.5, h: 0.06, paper: '#16243f', ink: '#ffffff', empty: 'PRZYSTANEK NA ŻĄDANIE'})
  s.box(0, 0.472, 0.146, 0.52, 0.07, 0.01, '#16243f', {bottom: true})
  f.bulb(0.27, 0.27, -0.06, 0.8).bulb(0, 0.45, 0, 0.7)
}

const stojakRowerowy: Model = f => {
  for (const x of [-0.24, -0.08, 0.08, 0.24])
    pipe(
      f.s,
      [
        [x, 0, -0.07],
        [x, 0.11, -0.055],
        [x, 0.135, 0],
        [x, 0.11, 0.055],
        [x, 0, 0.07]
      ],
      0.008,
      Z.stal,
      5
    )
  // Rower, którego nikt nie odebrał od wakacji
  const [y, r] = [0.058, 0.055]
  for (const z of [-0.08, 0.1]) {
    pipe(
      f.s,
      Array.from({length: 11}, (_, i): Vec => [0.115, y + Math.sin((i / 10) * Math.PI * 2) * r, z + Math.cos((i / 10) * Math.PI * 2) * r]),
      0.006,
      Z.czern,
      3
    )
  }
  for (const line of [
    [
      [0.115, y, -0.08],
      [0.115, y + 0.008, 0.002],
      [0.115, y + 0.078, -0.025],
      [0.115, y, -0.08]
    ],
    [
      [0.115, y + 0.008, 0.002],
      [0.115, y + 0.085, 0.07],
      [0.115, y + 0.078, -0.025],
      [0.115, y + 0.1, -0.03]
    ],
    [
      [0.115, y, 0.1],
      [0.115, y + 0.115, 0.066]
    ]
  ] as Vec[][])
    pipe(f.s, line, 0.006, f.c, 4)
  f.s
    .box(0.115, y + 0.1, -0.034, 0.024, 0.012, 0.045, Z.czern, {bottom: true})
    .box(0.115, y + 0.112, 0.066, 0.085, 0.009, 0.012, Z.czern, {bottom: true})
}

const pacholek: Model = f => {
  const c = '#f0662a'
  f.s.box(0, 0, 0, 0.1, 0.014, 0.1, shade(c, 0.8))
  f.s.lathe(
    0,
    0.014,
    0,
    [
      [0.038, 0],
      [0.028, 0.045],
      [0.02, 0.085],
      [0.01, 0.13],
      [0, 0.132]
    ],
    [c, Z.biel, c, c],
    8
  )
}

const lustro: Model = f => {
  post(f.s, 0.52, {r: 0.012, foot: 0.03, color: Z.stal})
  slate(f.s, oval(0.115, 0.115, 14), 0.022, '#e5532d', '#e5532d', 0.02, 0.56)
  f.s.as({gloss: 1, season: 'czysty'}, s => slate(s, oval(0.095, 0.095, 14), 0.004, '#a9c4d6', '#b8d3e2', 0.034, 0.56))
  f.s.box(0, 0.662, 0.045, 0.16, 0.012, 0.05, '#e5532d', {bottom: true})
}

/** Żółty i nieprzekupny */
const fotoradar: Model = f => {
  const c = '#f0c22e'
  f.s.cylinder(0, 0, 0, 0.034, 0.36, '#7c8490', {sides: 8})
  f.s.bevel(0, 0.36, 0, 0.13, 0.21, 0.11, c, {r: 0.016, bottom: true})
  f.s.box(0, 0.47, 0.054, 0.09, 0.075, 0.008, Z.czern, {bottom: true})
  f.gloss(s => s.barrel(-0.018, 0.508, 0.06, 0.022, 0.01, '#2b3f66', {along: 'z', sides: 9}), 1)
  f.neon(s => s.box(0.026, 0.49, 0.056, 0.026, 0.036, 0.01, f.c, {bottom: true}), 1)
  f.screen({x: 0, y: 0.412, z: 0.0565, w: 0.1, h: 0.05, ink: '#2a2230', empty: 'UŚMIECH!'})
  f.bulb(0.026, 0.508, 0.08, 0.8)
}

const donicaMiejska: Model = f => {
  f.s.box(0, 0, 0, 0.28, 0.1, 0.16, Z.beton, {taper: 1.08, top: Z.ziemia})
  for (const [i, x] of [-0.085, 0, 0.085].entries()) blooms(f.s, x, 0.095, 0, 0.055, [f.c, shade(f.c, 1.2), Z.biel], i + 2)
}

/** Wieża z kwiatów, duma wydziału zieleni */
const kwietnik: Model = f => {
  post(f.s, 0.56, {r: 0.016, foot: 0.05})
  for (const [y, r] of [
    [0.16, 0.11],
    [0.34, 0.085],
    [0.52, 0.06]
  ] as const) {
    f.s.cylinder(0, y, 0, r * 0.62, 0.03, Z.zelazo, {r2: r * 0.86, sides: 9})
    blooms(f.s, 0, y + 0.02, 0, r, [f.c, shade(f.c, 1.18), '#f5e6ff'], Math.round(y * 50))
  }
}

const zegar: Model = f => {
  const c = '#23493c'
  post(f.s, 0.66, {r: 0.015, foot: 0.055, color: c, sides: 8})
  f.s.barrel(0, 0.75, 0, 0.1, 0.055, c, {along: 'z', sides: 14})
  for (const m of [1, -1] as const) {
    f.neon(s => s.barrel(0, 0.75, m * 0.026, 0.084, 0.008, f.c, {along: 'z', sides: 14}), 0.5)
    // Dwie tarcze pokazują różne godziny, więc jedna z nich musi mieć rację
    const [h, k] = m > 0 ? [1.05, 0.6] : [1.35, -0.4]
    for (const [a, l] of [
      [h, 0.05],
      [k, 0.068]
    ] as const)
      pipe(
        f.s,
        [
          [0, 0.75, m * 0.034],
          [Math.cos(a) * l * m, 0.75 + Math.sin(a) * l, m * 0.034]
        ],
        0.004,
        Z.czern,
        3
      )
  }
  f.s.lathe(
    0,
    0.85,
    0,
    [
      [0.03, 0],
      [0.012, 0.03],
      [0, 0.06]
    ],
    Z.mosiadz,
    6
  )
  f.bulb(0, 0.75, 0.05, 0.75)
}

const poidelko: Model = f => {
  const c = '#2f6f5a'
  f.s.cylinder(0, 0, 0, 0.05, 0.02, c, {sides: 8}).cylinder(0, 0.02, 0, 0.03, 0.14, c, {sides: 8, r2: 0.026})
  f.s.lathe(
    0,
    0.16,
    0,
    [
      [0.026, 0],
      [0.075, 0.03],
      [0.07, 0.036],
      [0, 0.026]
    ],
    c,
    10
  )
  pipe(
    f.s,
    [
      [0, 0.18, -0.04],
      [0, 0.235, -0.036],
      [0, 0.235, -0.008]
    ],
    0.006,
    Z.mosiadz
  )
  f.s.as({gloss: 1, season: 'czysty'}, s =>
    pipe(
      s,
      [
        [0, 0.232, -0.006],
        [0, 0.23, 0.012],
        [0, 0.192, 0.02]
      ],
      0.004,
      '#8fd0ea',
      3
    )
  )
}

const automat: Model = f => {
  const {s} = f
  s.bevel(0, 0, 0, 0.23, 0.42, 0.16, f.c, {r: 0.012})
  f.neon(q => q.quad([-0.095, 0.13, 0.0815], [0.045, 0.13, 0.0815], [0.045, 0.39, 0.0815], [-0.095, 0.39, 0.0815], '#f2fbff'), 0.42)
  s.as({season: 'czysty'}, q => {
    for (let r = 0; r < 4; r++) {
      q.box(-0.025, 0.148 + r * 0.062, 0.083, 0.135, 0.005, 0.006, Z.stal, {bottom: true})
      for (let i = 0; i < 4; i++)
        q.box(
          -0.077 + i * 0.035,
          0.153 + r * 0.062,
          0.084,
          0.02,
          0.036,
          0.008,
          ['#e2543c', '#ffc83d', '#45a772', '#4aa8ff', '#ef8f9f'][(r * 3 + i) % 5]!,
          {bottom: true}
        )
    }
  })
  s.box(0.078, 0.27, 0.081, 0.035, 0.05, 0.006, Z.czern, {bottom: true}).box(-0.02, 0.045, 0.081, 0.14, 0.045, 0.006, Z.czern, {
    bottom: true
  })
  f.bulb(-0.025, 0.26, 0.1, 0.95)
}

/** Przenośna, niebieska, zawsze zajęta */
const wychodek: Model = f => {
  const {s} = f
  s.bevel(0, 0, 0, 0.21, 0.42, 0.21, f.c, {r: 0.014})
  s.box(0, 0.42, 0, 0.225, 0.03, 0.225, shade(f.c, 1.35), {bottom: true, taper: 0.86})
  s.box(0, 0.025, 0.105, 0.15, 0.36, 0.008, shade(f.c, 0.82), {bottom: true})
  s.box(0.05, 0.19, 0.11, 0.022, 0.022, 0.008, Z.czerwien, {bottom: true})
  for (const y of [0.32, 0.34, 0.36]) s.box(0, y, 0.11, 0.09, 0.007, 0.004, shade(f.c, 0.5), {bottom: true})
  s.cylinder(0.075, 0.43, -0.07, 0.012, 0.075, Z.czern, {sides: 5})
}

// --- Znaki ---

type Znak = (s: Shape) => void
const signBase = (f: Forma): void => void f.s.cylinder(0, 0, 0, 0.011, 0.56, Z.stal, {sides: 5})

/** Żółty trójkąt z czerwonym brzegiem i czarnym rysunkiem w środku */
const ostrzegawczy =
  (draw: Znak): Model =>
  f => {
    signBase(f)
    const tri = (k: number): [number, number][] => [
      [-0.135 * k, -0.075 * k],
      [0.135 * k, -0.075 * k],
      [0, 0.158 * k]
    ]
    slate(f.s, tri(1), 0.012, Z.stal, Z.czerwien, 0.017, 0.52)
    slate(f.s, tri(0.74), 0.004, Z.zolty, Z.zolty, 0.025, 0.52)
    f.s.as({season: 'czysty'}, draw)
  }
/** Czarna plama na znaku: prostokąt licem do przodu */
const ink = (s: Shape, x: number, y: number, w: number, h: number, c: string = Z.czern): void =>
  void s.quad(
    [x - w / 2, 0.52 + y - h / 2, 0.0285],
    [x + w / 2, 0.52 + y - h / 2, 0.0285],
    [x + w / 2, 0.52 + y + h / 2, 0.0285],
    [x - w / 2, 0.52 + y + h / 2, 0.0285],
    c
  )

const znakKrowa = ostrzegawczy(s => {
  ink(s, -0.004, 0, 0.082, 0.036)
  ink(s, 0.05, 0.022, 0.026, 0.026)
  for (const x of [-0.036, -0.02, 0.012, 0.028]) ink(s, x, -0.032, 0.008, 0.032)
  ink(s, 0.054, 0.04, 0.014, 0.008)
  ink(s, -0.05, -0.002, 0.006, 0.03)
})
const znakUfo = ostrzegawczy(s => {
  ink(s, 0, 0.022, 0.1, 0.014)
  ink(s, 0, 0.038, 0.05, 0.02)
  s.quad([-0.03, 0.478, 0.0285], [0.03, 0.478, 0.0285], [0.012, 0.533, 0.0285], [-0.012, 0.533, 0.0285], '#8a7a2a')
  ink(s, 0, -0.03, 0.03, 0.012)
})
const znakPociag = ostrzegawczy(s => {
  ink(s, -0.006, 0.002, 0.09, 0.03)
  ink(s, -0.032, 0.03, 0.032, 0.03)
  ink(s, 0.026, 0.028, 0.012, 0.024)
  for (const x of [-0.034, 0, 0.032]) ink(s, x, -0.026, 0.02, 0.02)
})
const znakBabcia = ostrzegawczy(s => {
  ink(s, -0.004, 0.044, 0.022, 0.022)
  ink(s, 0, 0.008, 0.034, 0.046)
  ink(s, -0.008, -0.034, 0.012, 0.036)
  ink(s, 0.01, -0.034, 0.012, 0.036)
  ink(s, 0.044, -0.014, 0.007, 0.075)
  ink(s, 0.028, 0.016, 0.03, 0.009)
  ink(s, -0.034, -0.008, 0.026, 0.026)
})

const znakZakaz: Model = f => {
  signBase(f)
  slate(f.s, oval(0.115, 0.115, 16), 0.012, Z.stal, Z.czerwien, 0.017, 0.53)
  slate(f.s, oval(0.087, 0.087, 16), 0.004, Z.biel, Z.biel, 0.025, 0.53)
  f.screen({x: 0, y: 0.53, z: 0.0285, w: 0.14, h: 0.085, ink: '#26262e', empty: 'ZAKAZ MARUDZENIA'})
}
const znakInfo: Model = f => {
  both(m => f.s.cylinder(m * 0.13, 0, 0, 0.011, 0.62, Z.stal, {sides: 5}))
  f.s.box(0, 0.38, 0.016, 0.4, 0.23, 0.014, f.c, {bottom: true})
  f.screen({x: 0, y: 0.495, z: 0.0245, w: 0.37, h: 0.2, ink: '#ffffff', empty: 'DO MORZA 412 KM'})
}

// --- Flagi ---

/** Prostokąt na fladze: x0, y0, x1, y1 w ułamkach płachty od lewego dolnego rogu */
type Pole = readonly [number, number, number, number, string]
const poziome = (...colors: string[]): Pole[] => colors.map((c, i) => [0, 1 - (i + 1) / colors.length, 1, 1 - i / colors.length, c])
const pionowe = (...colors: string[]): Pole[] => colors.map((c, i) => [i / colors.length, 0, (i + 1) / colors.length, 1, c])

/** Płachta na maszcie, z obu stron taka sama, faluje na wietrze */
const flaga =
  (
    fields: readonly Pole[] | ((c: string) => readonly Pole[]),
    more?: (f: Forma, at: (u: number, v: number, lift: number) => Vec) => void
  ): Model =>
  f => {
    const [w, h, low] = [0.4, 0.25, 0.62]
    f.s
      .cylinder(0, 0, 0, 0.034, 0.018, Z.betonC, {sides: 7})
      .cylinder(0, 0.018, 0, 0.0105, 0.88, '#e4e6e8', {sides: 5})
      .ico(0, 0.905, 0, 0.018, Z.mosiadz)
    // Fala zastygła w materiale, a wiatr dokłada resztę
    const at = (u: number, v: number, lift = 0): Vec => [0.012 + u * w, low + v * h - u * 0.012, Math.sin(u * 5) * 0.02 * u + lift]
    const patch = ([x0, y0, x1, y1, c]: Pole, lift: number): void => {
      const n = Math.max(1, Math.ceil((x1 - x0) * 4))
      for (let i = 0; i < n; i++) {
        const [a, b] = [x0 + ((x1 - x0) * i) / n, x0 + ((x1 - x0) * (i + 1)) / n]
        f.s.quad(at(a, y0, lift), at(b, y0, lift), at(b, y1, lift), at(a, y1, lift), c)
        f.s.quad(at(b, y0, -lift), at(a, y0, -lift), at(a, y1, -lift), at(b, y1, -lift), c)
      }
    }
    f.s.as({sway: 0.4, season: 'czysty'}, () => {
      for (const [i, p] of (typeof fields === 'function' ? fields(f.c) : fields).entries()) patch(p, 0.0005 + i * 0.0006)
      more?.(f, at)
    })
  }
const krzyz = (bg: string, c: string, inner?: string): Pole[] => [
  [0, 0, 1, 1, bg],
  [0.28, 0, 0.44, 1, c],
  [0, 0.38, 1, 0.62, c],
  ...(inner
    ? ([
        [0.325, 0, 0.395, 1, inner],
        [0, 0.445, 1, 0.555, inner]
      ] as Pole[])
    : [])
]
/** Koło z obu stron flagi */
const kolo = (f: Forma, at: (u: number, v: number, lift: number) => Vec, u: number, v: number, r: number, c: string, n = 12): void => {
  for (const m of [1, -1]) {
    const p = (i: number): Vec => at(u + Math.cos((i / n) * Math.PI * 2) * r * 0.625, v + Math.sin((i / n) * Math.PI * 2) * r, m * 0.004)
    for (let i = 0; i < n; i++) f.s.tri(at(u, v, m * 0.004), p(m > 0 ? i : i + 1), p(m > 0 ? i + 1 : i), c)
  }
}

const FLAGI: Record<string, Model> = {
  'flaga-wlasna': flaga(c => [
    [0, 0, 1, 1, c],
    [0, 0, 1, 0.16, shade(c, 0.75)]
  ]),
  'flaga-pl': flaga(poziome('#f4f3ee', '#d4213d')),
  'flaga-cz': flaga(poziome('#f4f3ee', '#d7141a'), (f, at) => {
    f.s
      .tri(at(0, 0, 0.004), at(0.5, 0.5, 0.004), at(0, 1, 0.004), '#11457e')
      .tri(at(0, 1, -0.004), at(0.5, 0.5, -0.004), at(0, 0, -0.004), '#11457e')
  }),
  'flaga-sk': flaga(poziome('#f4f3ee', '#0b4ea2', '#ee1c25'), (f, at) => {
    kolo(f, at, 0.3, 0.52, 0.27, '#f4f3ee', 8)
    for (const m of [1, -1]) {
      const q = (x0: number, y0: number, x1: number, y1: number, c: string): void => {
        const p: [Vec, Vec, Vec, Vec] = [at(x0, y0, m * 0.0055), at(x1, y0, m * 0.0055), at(x1, y1, m * 0.0055), at(x0, y1, m * 0.0055)]
        if (m > 0) f.s.quad(...p, c)
        else f.s.quad(p[1], p[0], p[3], p[2], c)
      }
      q(0.17, 0.32, 0.43, 0.72, '#ee1c25')
      q(0.285, 0.4, 0.315, 0.7, '#f4f3ee')
      q(0.23, 0.56, 0.37, 0.61, '#f4f3ee')
    }
  }),
  'flaga-ua': flaga(poziome('#0057b7', '#ffd700')),
  'flaga-de': flaga(poziome('#1c1c1c', '#dd0000', '#ffce00')),
  'flaga-fr': flaga(pionowe('#0b3a8f', '#f4f3ee', '#e1000f')),
  'flaga-it': flaga(pionowe('#008c45', '#f4f3ee', '#cd212a')),
  'flaga-se': flaga(krzyz('#006aa7', '#fecc02')),
  'flaga-no': flaga(krzyz('#ba0c2f', '#f4f3ee', '#00205b')),
  'flaga-jp': flaga([[0, 0, 1, 1, '#f4f3ee']], (f, at) => kolo(f, at, 0.5, 0.5, 0.31, '#bc002d', 14)),
  'flaga-gb': flaga(
    [
      [0, 0, 1, 1, '#1b2f6e'],
      [0.42, 0, 0.58, 1, '#f4f3ee'],
      [0, 0.36, 1, 0.64, '#f4f3ee'],
      [0.455, 0, 0.545, 1, '#c8102e'],
      [0, 0.42, 1, 0.58, '#c8102e']
    ],
    (f, at) => {
      for (const m of [1, -1])
        for (const [a, b, c, d] of [
          [0, 0, 0.4, 0.34],
          [1, 1, 0.6, 0.66],
          [0, 1, 0.4, 0.66],
          [1, 0, 0.6, 0.34]
        ] as const) {
          const [dx, dy] = [0.02, 0.055 * Math.sign((c - a) * (d - b))]
          const p: [Vec, Vec, Vec, Vec] = [
            at(a + dx, b - dy, m * 0.0022),
            at(c + dx, d - dy, m * 0.0022),
            at(c - dx, d + dy, m * 0.0022),
            at(a - dx, b + dy, m * 0.0022)
          ]
          f.s.quad(...p, '#f4f3ee').quad(p[3], p[2], p[1], p[0], '#f4f3ee')
        }
    }
  ),
  'flaga-eu': flaga([[0, 0, 1, 1, '#0b3a9e']], (f, at) =>
    around(12, (c, s) => kolo(f, at, 0.5 + c * 0.2, 0.5 + s * 0.32, 0.045, '#ffd617', 5))
  ),
  'flaga-piracka': flaga([[0, 0, 1, 1, '#1b1b22']], (f, at) => {
    kolo(f, at, 0.5, 0.6, 0.21, '#f2efe6', 9)
    for (const m of [1, -1])
      for (const [x0, y0, x1, y1, c] of [
        [0.42, 0.33, 0.58, 0.46, '#f2efe6'],
        [0.4, 0.56, 0.465, 0.68, '#1b1b22'],
        [0.535, 0.56, 0.6, 0.68, '#1b1b22'],
        [0.485, 0.47, 0.515, 0.53, '#1b1b22'],
        [0.26, 0.17, 0.74, 0.25, '#f2efe6']
      ] as const) {
        const p: [Vec, Vec, Vec, Vec] = [at(x0, y0, m * 0.0055), at(x1, y0, m * 0.0055), at(x1, y1, m * 0.0055), at(x0, y1, m * 0.0055)]
        if (m > 0) f.s.quad(...p, c)
        else f.s.quad(p[1], p[0], p[3], p[2], c)
      }
  })
}

export const MODELE_ULICA: Record<string, Model> = {
  'lawka-park': lawkaPark,
  'lawka-beton': lawkaBeton,
  'lawka-zeliwna': lawkaZeliwna,
  kosz,
  kosze,
  slupek,
  lancuch,
  barierka,
  'plotek-miejski': plotekMiejski,
  zapora,
  hydrant: f => void f.s.add(U.hydrant(0)),
  skrzynka: f => void f.s.add(U.mailbox(0)),
  'skrzynka-londyn': skrzynkaLondyn,
  'budka-londyn': budkaLondyn,
  'budka-polska': budkaPolska,
  'slup-ogloszen': slupOgloszen,
  wiata,
  'stojak-rowerowy': stojakRowerowy,
  parkometr: f => void f.s.add(U.parkMeter(0)),
  pacholek,
  lustro,
  fotoradar,
  'donica-miejska': donicaMiejska,
  kwietnik,
  zegar,
  poidelko,
  automat,
  wychodek,
  'znak-krowa': znakKrowa,
  'znak-ufo': znakUfo,
  'znak-pociag': znakPociag,
  'znak-babcia': znakBabcia,
  'znak-zakaz': znakZakaz,
  'znak-info': znakInfo,
  'kula-kamienna': f => void f.s.cylinder(0, 0, 0, 0.055, 0.02, Z.betonC, {sides: 9}).ico(0, 0.09, 0, 0.08, Z.beton, {detail: 1}),
  'lampa-kula-hotel': f => {
    f.s.box(0, 0, 0, 0.11, 0.2, 0.11, '#e8dcc0', {taper: 0.92}).box(0, 0.2, 0, 0.13, 0.022, 0.13, '#d6c6a0', {bottom: true})
    globe(f, 0, 0.285, 0, 0.066, 0.85)
  },
  ...FLAGI
}

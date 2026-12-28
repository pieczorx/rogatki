import {shade} from '../../kit.ts'
import {bush} from '../miasto/klocki.ts'
import {both, oval, pipe, slate, Z} from './czesci.ts'
import type {Forma, Model} from './forma.ts'

const WOOD = '#a8753f'

const tabliczka: Model = f => {
  f.s.box(0, 0, 0, 0.03, 0.36, 0.022, shade(WOOD, 0.8))
  f.s.box(0, 0.24, 0.018, 0.4, 0.19, 0.018, WOOD, {bottom: true, top: shade(WOOD, 1.15)})
  f.screen({x: 0, y: 0.335, z: 0.0285, w: 0.375, h: 0.165, paper: '#e6c58c', ink: '#43291a', empty: 'UWAGA PIES'})
}

/** Deska ze szpicem, czytelna z obu stron */
const drogowskaz: Model = f => {
  f.s.cylinder(0, 0, 0, 0.018, 0.56, shade(WOOD, 0.75), {sides: 6})
  slate(
    f.s,
    [
      [-0.17, -0.06],
      [0.17, -0.06],
      [0.24, 0],
      [0.17, 0.06],
      [-0.17, 0.06],
      [-0.14, 0]
    ],
    0.02,
    shade(WOOD, 0.85),
    WOOD,
    0.026,
    0.46
  )
  f.screen({x: 0.01, y: 0.46, z: 0.0375, w: 0.29, h: 0.1, ink: '#fff3d8', empty: 'DO DOMU'})
  slate(
    f.s,
    [
      [-0.17, -0.045],
      [0.13, -0.045],
      [0.13, 0.045],
      [-0.17, 0.045],
      [-0.22, 0]
    ],
    0.018,
    shade(WOOD, 0.7),
    shade(WOOD, 0.9),
    0.024,
    0.33
  )
  f.s.ico(0, 0.57, 0, 0.022, Z.czerwien)
}

/** Kredowa tablica w literę A, jak przed każdą kawiarnią z awokado */
const potykacz: Model = f => {
  const lean = 0.24
  for (const m of [1, -1]) {
    const at = (x: number, y: number, out: number): [number, number, number] => [
      x * m,
      Math.cos(lean) * y,
      m * (0.082 - Math.sin(lean) * y + out)
    ]
    const board = (w0: number, y0: number, y1: number, out: number, c: string): void =>
      void f.s
        .quad(at(-w0, y0, out), at(w0, y0, out), at(w0, y1, out), at(-w0, y1, out), c)
        .quad(at(w0, y0, out - 0.008), at(-w0, y0, out - 0.008), at(-w0, y1, out - 0.008), at(w0, y1, out - 0.008), shade(WOOD, 0.6))
    board(0.12, 0, 0.34, 0, WOOD)
    f.s.quad(at(-0.1, 0.05, 0.002), at(0.1, 0.05, 0.002), at(0.1, 0.32, 0.002), at(-0.1, 0.32, 0.002), '#2c3a36')
    f.screen({
      x: 0,
      y: Math.cos(lean) * 0.185,
      z: m * (0.082 - Math.sin(lean) * 0.185 + 0.0045),
      w: 0.19,
      h: 0.25,
      turn: m > 0 ? 0 : Math.PI,
      lean,
      ink: '#f4f1e4',
      font: 'kreda',
      empty: 'DZIŚ: ZUPA. JUTRO TEŻ.'
    })
  }
}
const kamien: Model = f => {
  f.s.ico(0, 0.09, -0.015, 0.17, [Z.kamien, shade(Z.kamien, 1.08), shade(Z.kamien, 0.9)], {squash: 0.85, jag: 0.12, seed: 7, detail: 1})
  slate(f.s, oval(0.125, 0.075, 12), 0.014, shade(Z.kamien, 0.75), '#cfc9c4', 0.158, 0.115)
  f.screen({x: 0, y: 0.115, z: 0.1665, w: 0.2, h: 0.09, ink: '#3a3540', empty: 'KIEDYŚ TU BYŁO POLE'})
  bush(f.s, 0.15, 0.06, 0.05, 4)
  bush(f.s, -0.16, 0.05, 0.04, 9)
}

/** Na kutym ramieniu, prostopadle do ściany */
const szyld: Model = f => {
  f.s.box(0, -0.02, 0.006, 0.03, 0.14, 0.012, Z.zelazo, {bottom: true})
  pipe(
    f.s,
    [
      [0, 0.095, 0.01],
      [0, 0.095, 0.3]
    ],
    0.0075,
    Z.zelazo
  )
  pipe(
    f.s,
    [
      [0, 0, 0.01],
      [0, 0.03, 0.09],
      [0, 0.09, 0.14]
    ],
    0.006,
    Z.zelazo
  )
  for (const z of [0.09, 0.25]) f.s.box(0, 0.05, z, 0.005, 0.045, 0.005, Z.zelazo)
  f.s.as({sway: 0.03}, s =>
    s
      .box(0, -0.1, 0.17, 0.018, 0.155, 0.25, f.c, {bottom: true})
      .box(0, -0.107, 0.17, 0.022, 0.012, 0.26, Z.mosiadz, {bottom: true})
      .box(0, 0.05, 0.17, 0.022, 0.012, 0.26, Z.mosiadz, {bottom: true})
  )
  both(m => f.screen({x: m * 0.0105, y: -0.022, z: 0.17, w: 0.225, h: 0.125, turn: (m * Math.PI) / 2, ink: '#fff0cc', empty: 'POD ŁOSIEM'}))
}
const naSciane: Model = f => {
  f.s
    .box(0, -0.075, 0.007, 0.27, 0.15, 0.014, f.c, {bottom: true})
    .box(0, -0.068, 0.0145, 0.255, 0.004, 0.002, Z.biel, {bottom: true})
    .box(0, 0.064, 0.0145, 0.255, 0.004, 0.002, Z.biel, {bottom: true})
  f.screen({x: 0, y: 0, z: 0.0165, w: 0.24, h: 0.115, ink: '#ffffff', empty: 'ULICA DONIKĄD 7'})
}
const transparent: Model = f => {
  both(m => f.s.cylinder(m * 0.45, 0, 0, 0.012, 0.66, Z.drewnoJ, {sides: 5}).ico(m * 0.45, 0.665, 0, 0.016, Z.drewno))
  f.s.as({sway: 0.05}, s => {
    s.quad([-0.44, 0.38, 0.004], [0.44, 0.38, 0.004], [0.44, 0.63, 0.004], [-0.44, 0.63, 0.004], f.c)
    s.quad([0.44, 0.38, -0.004], [-0.44, 0.38, -0.004], [-0.44, 0.63, -0.004], [0.44, 0.63, -0.004], f.c)
  })
  for (const m of [1, -1])
    f.screen({
      x: 0,
      y: 0.505,
      z: m * 0.007,
      w: 0.84,
      h: 0.22,
      turn: m > 0 ? 0 : Math.PI,
      ink: '#26262e',
      empty: 'ŻĄDAMY DŁUŻSZYCH WEEKENDÓW'
    })
}
const ogloszenia: Model = f => {
  both(m => f.s.box(m * 0.23, 0, 0, 0.026, 0.52, 0.026, shade(WOOD, 0.75)))
  f.s.box(0, 0.17, 0, 0.5, 0.29, 0.022, WOOD, {bottom: true}).box(0, 0.185, 0.0095, 0.46, 0.26, 0.006, '#c9a06a', {bottom: true})
  f.s.gable(0, 0.5, 0, 0.58, 0.05, 0.11, '#7a3b35', {along: 'x', wall: WOOD})
  f.s.as({season: 'czysty'}, s => {
    for (const [x, y, w, h, c] of [
      [-0.19, 0.36, 0.055, 0.07, '#ffe08a'],
      [0.19, 0.2, 0.06, 0.075, '#bfe3f2'],
      [0.185, 0.36, 0.055, 0.055, '#f6c7d4']
    ] as const) {
      s.box(x, y, 0.0135, w, h, 0.002, c, {bottom: true}).box(x, y + h - 0.012, 0.0155, 0.009, 0.009, 0.004, Z.czerwien, {bottom: true})
    }
  })
  f.screen({
    x: -0.02,
    y: 0.315,
    z: 0.0145,
    w: 0.29,
    h: 0.225,
    paper: '#fbf6e6',
    ink: '#2a2230',
    empty: 'ZEBRANIE WE WTOREK. CIASTO PRZYNOSI KTO MOŻE.'
  })
}
const led: Model = f => {
  both(m => f.s.box(m * 0.27, 0, 0, 0.035, 0.36, 0.035, Z.grafit))
  f.s.bevel(0, 0.32, 0, 0.72, 0.26, 0.06, Z.czern, {r: 0.012, bottom: true})
  f.neon(s => s.box(0, 0.575, 0.024, 0.66, 0.006, 0.008, f.c).box(0, 0.33, 0.024, 0.66, 0.006, 0.008, f.c), 0.8)
  for (const m of [1, -1])
    f.screen({
      x: 0,
      y: 0.45,
      z: m * 0.0315,
      w: 0.66,
      h: 0.2,
      turn: m > 0 ? 0 : Math.PI,
      paper: '#0d0e14',
      ink: 'kolor',
      neon: 0.75,
      font: 'led',
      empty: 'WITAMY. TEMPERATURA: ZALEŻY'
    })
  f.bulb(-0.18, 0.45, 0.05, 0.7).bulb(0.18, 0.45, 0.05, 0.7)
}
const dymek: Model = f => {
  const c = '#fffdf4'
  f.s.cylinder(0, 0, 0, 0.05, 0.014, Z.czern, {sides: 9}).cylinder(0, 0, 0, 0.007, 0.3, Z.czern, {sides: 4})
  slate(f.s, [...oval(0.232, 0.142, 18, 0)], 0.018, Z.czern, Z.czern, 0, 0.47)
  slate(
    f.s,
    [
      [-0.13, -0.1],
      [-0.19, -0.21],
      [-0.04, -0.13]
    ],
    0.018,
    Z.czern,
    Z.czern,
    0,
    0.47
  )
  for (const m of [1, -1])
    f.neon(s => {
      slate(s, oval(0.22, 0.13, 18), 0.004, c, c, m * 0.0115, 0.47)
      slate(
        s,
        [
          [-0.125, -0.095],
          [-0.178, -0.188],
          [-0.055, -0.12]
        ],
        0.004,
        c,
        c,
        m * 0.0115,
        0.47
      )
    }, 0.32)
  for (const m of [1, -1])
    f.screen({x: 0, y: 0.475, z: m * 0.0155, w: 0.33, h: 0.17, turn: m > 0 ? 0 : Math.PI, ink: '#26262e', empty: 'TO NIE JA, TO WIATR'})
  f.bulb(0, 0.47, 0.03, 0.8)
}
const pomnik: Model = f => {
  const c = '#c9c2b4'
  f.s
    .box(0, 0, 0, 0.34, 0.035, 0.34, shade(c, 0.8))
    .box(0, 0.035, 0, 0.27, 0.035, 0.27, shade(c, 0.9))
    .box(0, 0.07, 0, 0.2, 0.26, 0.2, c, {taper: 0.94})
    .box(0, 0.33, 0, 0.225, 0.024, 0.225, shade(c, 1.06), {bottom: true})
  f.s.box(0, 0.115, 0.098, 0.165, 0.17, 0.008, '#3a3540', {bottom: true})
  f.screen({x: 0, y: 0.2, z: 0.1035, w: 0.15, h: 0.15, ink: '#e9c873', empty: 'ZA CAŁOKSZTAŁT I CIASTO'})
  const b = Z.miedz
  f.s.as({gloss: 0.35}, s => {
    // Postać wskazuje przyszłość. Przyszłość jest za rogiem, przy kiosku.
    both(m => s.box(m * 0.024, 0.354, 0, 0.034, 0.13, 0.038, b, {taper: 1.1}))
    s.box(0, 0.484, 0, 0.095, 0.12, 0.06, b, {taper: 1.15})
      .cylinder(0, 0.604, 0, 0.016, 0.02, b, {sides: 6})
      .ico(0, 0.65, 0.003, 0.034, b, {detail: 1})
    s.tube(
      [
        [0.05, 0.59, 0],
        [0.12, 0.62, 0.05],
        [0.17, 0.66, 0.1]
      ],
      0.014,
      b,
      {sides: 5}
    ).tube(
      [
        [-0.05, 0.59, 0],
        [-0.085, 0.53, 0.01],
        [-0.055, 0.49, 0.035]
      ],
      0.014,
      b,
      {sides: 5}
    )
    s.box(0, 0.45, -0.034, 0.1, 0.15, 0.012, shade(b, 0.85), {taper: 0.8})
  })
}

/** Rama na grafikę, gdy tablica nie ma własnego modelu: dwa słupy i płyta w proporcjach z katalogu */
export function rama(f: Forma): void {
  const ratio = f.type.image ?? 2
  const w = f.type.wide ? f.type.wide * 2 : Math.min(1.8, 0.62 * Math.sqrt(ratio) * 1.3)
  const h = w / ratio
  const low = h > 0.9 ? 0.12 : 0.3
  for (const m of [-1, 1]) f.s.box(m * w * 0.36, 0, -0.022, 0.035, low + h * 0.9, 0.03, '#5a626f')
  f.s.box(0, low - 0.025, 0.012, w + 0.05, h + 0.05, 0.036, '#38414f', {bottom: true})
  f.screen({x: 0, y: low + h / 2, z: 0.0315, w, h, paper: '#f4f1e8', ink: '#8d8778', empty: 'TU MOŻE BYĆ TWÓJ PIES'})
}

export const MODELE_TABLICE: Record<string, Model> = {
  tabliczka,
  drogowskaz,
  potykacz,
  'kamien-napis': kamien,
  szyld,
  'tablica-sciana': naSciane,
  transparent,
  'tablica-ogloszen': ogloszenia,
  'tablica-led': led,
  dymek,
  'pomnik-napis': pomnik
}

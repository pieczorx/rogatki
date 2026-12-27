import {Shape, shade, type Vec} from '../kit.ts'
import {ball, peg} from './bits.ts'
import {beam, C, decal, stick, wheel} from './tools.ts'

const TYRE = '#2b2b33'
const HUB = '#c9ced6'

/** Oś z dwoma kołami; bieżnik chowa się pod nadwoziem, więc widać same tarcze */
function axle(s: Shape, x: number, half: number, r: number, sides = 6): void {
  for (const k of [-1, 1] as const) wheel(s, x, r, k * half, r, 0.05, k, TYRE, HUB, sides)
}

interface Body {
  length: number
  wide: number
  /** Wysokość progu, maski i dachu */
  low: number
  belt: number
  roof: number
  /** Od-do kabiny wzdłuż X na wysokości szyb i dachu */
  cabin: readonly [number, number]
  top: readonly [number, number]
  color: string
  trim?: string
}

/** Nadwozie: skrzynia, przeszklona kabina o skośnych szybach, dach, zderzaki i światła */
function body(s: Shape, b: Body): void {
  const half = b.length / 2
  const w = b.wide / 2
  const d = b.belt - b.low
  s.box(0, b.low, 0, b.length, d, b.wide, b.color, {taperZ: 0.95, taper: 0.985, bottom: true})
  const [x0, x1] = b.cabin
  const [t0, t1] = b.top
  const y = b.belt
  const r = b.roof
  const g = w * 0.93
  const k = w * 0.8
  const glass = '#5f8faa'
  s.quad([x0, y, g], [x1, y, g], [t1, r, k], [t0, r, k], glass)
  s.quad([x1, y, -g], [x0, y, -g], [t0, r, -k], [t1, r, -k], glass)
  s.quad([x1, y, g], [x1, y, -g], [t1, r, -k], [t1, r, k], '#7fb0c6')
  s.quad([x0, y, -g], [x0, y, g], [t0, r, k], [t0, r, -k], glass)
  s.quad([t0, r + 0.012, k], [t1, r + 0.012, k], [t1, r + 0.012, -k], [t0, r + 0.012, -k], shade(b.color, 1.08))
  // Słupek drzwi: bez niego kabina wygląda jak akwarium
  for (const side of [0, 2] as const)
    decal(s, side, (t0 + t1) / 2, (y + r) / 2, side ? -(g + k) / 2 : (g + k) / 2, 0.025, r - y, b.color, 0, 0.012)
  const trim = b.trim ?? '#c9ced6'
  s.box(half, b.low, 0, 0.03, 0.03, b.wide * 0.98, trim).box(-half, b.low, 0, 0.03, 0.03, b.wide * 0.98, trim)
  for (const m of [-1, 1]) {
    decal(s, 1, half, b.low + d * 0.6, m * w * 0.68, 0.06, 0.045, '#fff3c4', 1, 0.004)
    decal(s, 3, -half, b.low + d * 0.62, m * w * 0.7, 0.05, 0.04, '#e2352b', 1, 0.004)
  }
}

interface Car {
  name: string
  make: (s: Shape) => void
}

const small =
  (color: string): ((s: Shape) => void) =>
  s => {
    body(s, {length: 0.56, wide: 0.3, low: 0.055, belt: 0.165, roof: 0.27, cabin: [-0.25, 0.13], top: [-0.16, 0.06], color})
    axle(s, 0.17, 0.135, 0.055)
    axle(s, -0.17, 0.135, 0.055)
    // Bagażnik na dachu z walizką, bo w środku nie ma miejsca
    s.box(-0.05, 0.285, 0, 0.17, 0.055, 0.15, '#a8753f', {top: '#c08a52'})
  }

const saloon =
  (color: string): ((s: Shape) => void) =>
  s => {
    body(s, {length: 0.76, wide: 0.34, low: 0.065, belt: 0.185, roof: 0.3, cabin: [-0.2, 0.16], top: [-0.14, 0.07], color})
    axle(s, 0.23, 0.155, 0.062)
    axle(s, -0.23, 0.155, 0.062)
    for (const side of [0, 2] as const) decal(s, side, 0, 0.13, side ? -0.165 : 0.165, 0.7, 0.016, '#e8ebef', 0, 0.008)
    // Kapelusz na tylnej półce
    s.cylinder(-0.13, 0.19, 0.07, 0.04, 0.03, '#8a6a3a', {sides: 4, r2: 0.02})
  }

/** Klinowaty tył, od którego wszyscy zaczynają opowieść „mój ojciec miał takiego” */
const wedge =
  (color: string): ((s: Shape) => void) =>
  s => {
    body(s, {length: 0.74, wide: 0.34, low: 0.06, belt: 0.18, roof: 0.29, cabin: [-0.34, 0.17], top: [-0.14, 0.06], color, trim: '#3a3a44'})
    axle(s, 0.23, 0.155, 0.06)
    axle(s, -0.22, 0.155, 0.06)
    for (const side of [0, 2] as const) decal(s, side, 0, 0.1, side ? -0.168 : 0.168, 0.7, 0.04, '#3a3a44', 0, 0.006)
  }

const estate =
  (color: string): ((s: Shape) => void) =>
  s => {
    body(s, {
      length: 0.78,
      wide: 0.35,
      low: 0.065,
      belt: 0.185,
      roof: 0.3,
      cabin: [-0.37, 0.16],
      top: [-0.33, 0.06],
      color,
      trim: '#3a3a44'
    })
    axle(s, 0.24, 0.16, 0.062)
    axle(s, -0.24, 0.16, 0.062)
    s.box(-0.13, 0.325, -0.06, 0.34, 0.075, 0.14, '#3a3f4c', {taper: 0.9})
    // Rower na dachu, tylne koło kręci się samo
    for (const x of [-0.26, -0.02]) {
      const at = (i: number): Vec => [x + Math.cos((i / 6) * Math.PI * 2) * 0.078, 0.39 + Math.sin((i / 6) * Math.PI * 2) * 0.078, 0.09]
      for (let i = 1; i < 5; i++) {
        const c = i % 2 ? '#2b2b33' : '#8fa0b4'
        s.tri(at(0), at(i), at(i + 1), c).tri(at(0), at(i + 1), at(i), c)
      }
    }
    for (const k of [1, -1]) {
      const p = 0.09 + k * 0.004
      const [a, b, c] = [
        [-0.26, 0.39, p],
        [-0.02, 0.39, p],
        [-0.13, 0.48, p]
      ] as const satisfies readonly Vec[]
      if (k > 0) s.tri(a, b, c, C.red)
      else s.tri(b, a, c, C.red)
    }
  }

const van =
  (color: string, accent: string): ((s: Shape) => void) =>
  s => {
    s.box(-0.09, 0.07, 0, 0.56, 0.34, 0.36, color, {taperZ: 0.95, bottom: true})
    s.box(0.27, 0.07, 0, 0.18, 0.15, 0.34, color)
    s.quad([0.36, 0.22, 0.17], [0.36, 0.22, -0.17], [0.19, 0.4, -0.16], [0.19, 0.4, 0.16], '#7fb0c6')
    s.tri([0.19, 0.22, 0.172], [0.36, 0.22, 0.17], [0.19, 0.4, 0.165], '#5f8faa').tri(
      [0.36, 0.22, -0.17],
      [0.19, 0.22, -0.172],
      [0.19, 0.4, -0.165],
      '#5f8faa'
    )
    axle(s, 0.22, 0.165, 0.065)
    axle(s, -0.24, 0.165, 0.065)
    for (const side of [0, 2] as const) {
      decal(s, side, -0.09, 0.2, side ? -0.18 : 0.18, 0.54, 0.09, accent, 0, 0.004)
      // Paczka narysowana na boku, żeby było wiadomo, czego nie dostarczą
      decal(s, side, -0.12, 0.25, side ? -0.178 : 0.178, 0.17, 0.14, '#c99a5c', 0, 0.012)
      decal(s, side, -0.12, 0.25, side ? -0.178 : 0.178, 0.035, 0.14, '#f3e0b8', 0, 0.018)
    }
    for (const m of [-1, 1]) {
      decal(s, 1, 0.36, 0.16, m * 0.12, 0.06, 0.05, '#fff3c4', 1)
      decal(s, 3, -0.37, 0.16, m * 0.14, 0.04, 0.07, '#e2352b', 1)
    }
    s.box(0.36, 0.06, 0, 0.03, 0.04, 0.35, '#3a3a44')
  }

const tractor = (s: Shape): void => {
  // Ciągnik z przyczepą buraków: cała kolejka za nim też jest częścią krajobrazu
  s.box(0.29, 0.1, 0, 0.19, 0.1, 0.1, C.red, {top: '#ea5a44'})
  decal(s, 1, 0.385, 0.15, 0, 0.09, 0.08, '#e9e4d8', 1)
  s.box(0.13, 0.09, 0, 0.15, 0.06, 0.18, '#4d5566')
  s.box(0.12, 0.32, 0, 0.18, 0.02, 0.2, C.red)
  stick(s, [0.08, 0.15, 0], [0.08, 0.32, 0], 0.014, C.black)
  for (const k of [-1, 1] as const) {
    wheel(s, 0.12, 0.1, k * 0.125, 0.1, 0.055, k, TYRE, C.yellow, 6)
    wheel(s, 0.34, 0.05, k * 0.085, 0.05, 0.04, k, TYRE, TYRE, 5)
  }
  s.box(-0.24, 0.1, 0, 0.42, 0.13, 0.3, '#8a5a34', {taperZ: 1.12, taper: 1.04, top: '#9c3f5c'})
  for (const [x, z] of [
    [-0.33, -0.04],
    [-0.15, 0.04]
  ] as const)
    s.cylinder(x, 0.225, z, 0.09, 0.08, x < -0.3 ? '#c25a7c' : '#7f2c46', {sides: 4, r2: 0})
  for (const k of [-1, 1] as const) wheel(s, -0.26, 0.055, k * 0.14, 0.055, 0.04, k, TYRE, HUB, 5)
  beam(s, [0.06, 0.1, 0], [-0.05, 0.1, 0], 0.03, 0.03, '#4d5566')
}

const bus = (s: Shape): void => {
  // Zastępczy: jedzie, bo pociąg nie
  s.box(0, 0.07, 0, 0.94, 0.15, 0.36, '#e9e2d0', {bottom: true})
  s.box(0, 0.22, 0, 0.93, 0.14, 0.345, '#5f8faa')
  s.box(0, 0.36, 0, 0.94, 0.06, 0.36, '#f7f5ee', {taperZ: 0.9, taper: 0.98})
  for (const side of [0, 2] as const) {
    const z = side ? -0.18 : 0.18
    decal(s, side, 0, 0.14, z, 0.94, 0.05, C.red)
    for (const x of [-0.28, -0.05, 0.18]) decal(s, side, x, 0.29, z, 0.03, 0.14, '#f7f5ee')
  }
  for (const x of [0.38, 0.32]) decal(s, 0, x, 0.21, 0.18, 0.05, 0.25, '#3f6f8a', 0, 0.01)
  decal(s, 1, 0.47, 0.385, 0, 0.26, 0.05, '#ffb02e', 1, 0.008)
  for (const m of [-1, 1]) {
    decal(s, 1, 0.47, 0.12, m * 0.12, 0.06, 0.05, '#fff3c4', 1)
    decal(s, 3, -0.47, 0.13, m * 0.13, 0.05, 0.06, '#e2352b', 1)
  }
  axle(s, 0.3, 0.165, 0.07)
  axle(s, -0.27, 0.165, 0.07)
  // Żółta kartka za szybą
  decal(s, 1, 0.465, 0.27, 0.1, 0.09, 0.07, C.yellow, 0, 0.01)
}

const scooter =
  (color: string): ((s: Shape) => void) =>
  s => {
    for (const x of [-0.15, 0.17]) s.barrel(x, 0.055, 0, 0.055, 0.045, TYRE, {along: 'z', sides: 7, cap: HUB})
    s.box(-0.1, 0.08, 0, 0.2, 0.1, 0.1, color, {taperZ: 0.7})
    s.box(-0.09, 0.18, 0, 0.2, 0.03, 0.08, TYRE)
    s.box(0.03, 0.06, 0, 0.12, 0.02, 0.1, color)
    beam(s, [0.09, 0.07, 0], [0.14, 0.27, 0], 0.13, 0.025, color)
    beam(s, [0.13, 0.27, -0.09], [0.13, 0.27, 0.09], 0.02, 0.02, TYRE)
    decal(s, 1, 0.155, 0.22, 0, 0.05, 0.05, '#fff3c4', 1, 0.012)
    peg(s, -0.05, 0.2, 0, 0.3, '#3f6b8a')
    ball(s, -0.05, 0.38, 0, 0.065, C.yellow, 5)
    // Pizza stygnie w kufrze
    s.box(-0.22, 0.2, 0, 0.13, 0.12, 0.14, C.red, {top: '#f7f5ee'})
  }

const CARS: readonly Car[] = [
  {name: 'czerwony maluch z walizką na dachu', make: small('#d8322a')},
  {name: 'duży fiat w kolorze musztardy', make: saloon('#d9a62e')},
  {name: 'polonez, bordowy, jeden właściciel', make: wedge('#9c2f3f')},
  {name: 'kombi z boksem i rowerem', make: estate('#3f5f8f')},
  {name: 'kurier, który już był i nie zastał', make: van('#f7f5ee', C.green)},
  {name: 'traktor z przyczepą buraków', make: tractor},
  {name: 'autobus zastępczy', make: bus},
  {name: 'skuter z pizzą', make: scooter('#3fa58c')},
  {name: 'seledynowy maluch z walizką na dachu', make: small('#7fc4ae')},
  {name: 'biały duży fiat po dziadku', make: saloon('#f3efe2')},
  {name: 'zielony polonez z hakiem', make: wedge('#3f7a4a')},
  {name: 'srebrne kombi sprowadzone z Niemiec', make: estate('#b4bcc8')},
  {name: 'dostawczak z meblościanką w środku', make: van('#f2c12e', C.navy)},
  {name: 'żółty maluch w drodze nad Bałtyk', make: small('#f2c12e')}
]

export const CAR_VARIANTS = CARS.length
const cars: (Shape | undefined)[] = []
const index = (variant: number): number => ((Math.trunc(variant) % CARS.length) + CARS.length) % CARS.length

/** Samochód jadący w stronę +X, koła na y = 0 */
export function carShape(variant: number): Shape {
  const i = index(variant)
  let s = cars[i]
  if (!s) {
    s = new Shape()
    CARS[i]!.make(s)
    cars[i] = s
  }
  return s
}

export const carName = (variant: number): string => CARS[index(variant)]!.name

import {Shape, shade, type Vec} from '../kit.ts'
import {type Part} from './livery.ts'
import {
  axle,
  beam,
  bell,
  bogie,
  buffers,
  circle,
  DARK,
  drum,
  exhaust,
  fan,
  flag,
  frame,
  GLASS,
  GOLD,
  lantern,
  STEEL,
  WHITE
} from './parts.ts'
import {lineNumber} from './trams.ts'

/** Drezyna ręczna: deski, cztery koła i wahacz, przy którym stoi się twarzą w twarz */
export function handcar(p: Part): Shape {
  const s = new Shape()
  const {c} = p
  const l = p.h - (p.v.traction === 'spalinowy' ? 0.02 : 0.002)
  const deck = 0.2
  for (const x of [0.25, -0.25]) axle(s, x, {r: 0.085, sides: 9, face: c.accent, tread: '#8b919b'})
  for (const z of [0.12, -0.12]) s.box(0, 0.12, z, 2 * l - 0.04, 0.05, 0.04, shade(c.accent, 0.8))
  const planks = 7
  const w = (2 * l) / planks
  for (let i = 0; i < planks; i++)
    s.box(-l + w * (i + 0.5), deck - 0.035, 0, w * 0.9, 0.035, 0.46, shade(c.body, 0.75), {top: shade(c.body, i % 3 ? 1 : 1.13)})
  if (p.v.traction === 'spalinowy') return mower(s, p, l, deck)

  // Kozioł w kształcie litery A, na nim wahacz w pół ruchu
  const pivot = 0.5
  for (const z of [0.07, -0.07]) for (const x of [0.13, -0.13]) beam(s, [x, deck, z * 1.3], [0, pivot, z * 0.6], 0.036, c.accent, 4)
  s.box(0, deck, 0, 0.3, 0.03, 0.22, c.accent)
  drum(s, frame([0, pivot, -0.05], [0, 0, 1]), 0.045, 0.1, 7, STEEL, GOLD)
  drum(s, frame([0, pivot, 0.05], [0, 0, -1]), 0.045, 0.1, 7, STEEL, GOLD)
  const tilt = 0.09
  const reach = 0.33
  beam(s, [-reach, pivot + tilt, 0], [reach, pivot - tilt, 0], 0.05, '#c23b2a', 4)
  for (const e of [1, -1]) {
    const y = pivot - e * tilt
    beam(s, [e * reach, y, 0], [e * reach, y + 0.075, 0], 0.03, STEEL, 4)
    beam(s, [e * reach, y + 0.075, -0.17], [e * reach, y + 0.075, 0.17], 0.036, GOLD, 5)
  }
  // Korba do osi
  beam(s, [0.13, pivot - 0.035, 0], [0.2, 0.12, 0], 0.022, STEEL)
  bell(s, l - 0.06, deck, 0.17, 0.95)
  s.box(-l + 0.09, deck, -0.15, 0.13, 0.075, 0.1, '#6d8a4a', {top: '#87a85c'})
  return s
}

/** Silnik od kosiarki, ławka z parku i nóż na przedzie */
function mower(s: Shape, p: Part, l: number, deck: number): Shape {
  const {c} = p
  for (const side of [1, -1]) s.box(0, deck - 0.03, side * 0.232, 2 * l, 0.035, 0.012, c.accent)
  // Silnik
  s.box(-0.33, deck, 0, 0.24, 0.12, 0.24, c.body, {top: shade(c.body, 1.2), taper: 0.9})
  s.cylinder(-0.33, deck + 0.12, 0, 0.075, 0.045, DARK, {sides: 9, top: '#4b4f58'})
  s.box(-0.33, deck + 0.165, 0, 0.1, 0.012, 0.03, c.front)
  exhaust(s, -0.4, deck + 0.1, 0.09, 0.17, 0.022, STEEL)
  // Linka rozrusznika
  beam(s, [-0.33, deck + 0.17, 0], [-0.2, deck + 0.2, -0.13], 0.012, WHITE)
  // Ławki plecami do siebie
  for (const x of [-0.06, 0.2]) {
    s.box(x, deck, 0, 0.12, 0.09, 0.4, '#8a5a30', {top: '#c98a4b'})
    s.box(x - 0.07, deck + 0.05, 0, 0.022, 0.17, 0.4, '#a86c3a', {top: '#d9a066'})
  }
  // Zaczep z tyłu, żeby pojazd kończył się tam, gdzie jego człon
  s.box(-l - 0.005, 0.15, 0, 0.03, 0.035, 0.06, STEEL)
  // Kosz na trawę i nóż
  s.box(l - 0.07, 0.03, 0, 0.12, 0.075, 0.42, c.front, {top: shade(c.front, 1.1)})
  for (const k of [-0.15, -0.05, 0.05, 0.15]) s.tri([l - 0.012, 0.09, k + 0.04], [l - 0.012, 0.09, k - 0.04], [l + 0.012, 0.035, k], STEEL)
  beam(s, [0.33, deck, 0], [0.38, deck + 0.24, 0], 0.024, DARK)
  beam(s, [0.38, deck + 0.24, -0.09], [0.38, deck + 0.24, 0.09], 0.028, DARK)
  lantern(s, [l - 0.1, deck + 0.05, 0.14], 1, 0.036, c.body)
  flag(s, -l + 0.04, deck, -0.18, {h: 0.42, way: 1})
  return s
}

/** Maluch: garbaty tył, okrągłe oczy, a na dachu bagażnik z lodówką turystyczną */
export function tinyCar(p: Part): Shape {
  const s = new Shape()
  const {c} = p
  const l = p.h - 0.075
  const paint = c.body
  const y = 0.12
  for (const x of [0.36, -0.36]) axle(s, x, {r: 0.1, sides: 10, face: '#d9dde2', tread: '#26272c', z: 0.24})
  // Pudło w trzech bryłach: maska, kabina, garb z silnikiem
  const body: readonly (readonly [number, number])[] = [
    [l, 0.2],
    [l - 0.02, 0.29],
    [l - 0.2, 0.335],
    [0.2, 0.355],
    [-0.42, 0.355],
    [-l + 0.05, 0.31],
    [-l, 0.2]
  ]
  slab(s, [[l - 0.03, y], ...body, [-l + 0.03, y]], 0.23, paint, 0.94)
  // Czarny pas progów i zderzaki
  for (const end of [1, -1] as const) {
    s.box(end * (l + 0.012), 0.155, 0, 0.035, 0.045, 0.46, '#33353b', {top: '#5a5e67'})
    buffers(s, end * p.h, end, {y: 0.14, z: 0.15, reach: 0.07})
  }
  // Kabina
  const roof = 0.56
  slab(
    s,
    [
      [0.24, 0.35],
      [0.07, roof],
      [-0.27, roof],
      [-0.46, 0.35]
    ],
    0.215,
    paint,
    0.82
  )
  const pane = (points: readonly Vec[]): void => {
    fan(s, points, GLASS, 1)
    fan(s, points.map((v): Vec => [v[0], v[1], -v[2]]).reverse(), GLASS, 1)
  }
  pane([
    [-0.08, 0.37, 0.218],
    [0.2, 0.37, 0.218],
    [0.06, 0.535, 0.187],
    [-0.08, 0.535, 0.187]
  ])
  pane([
    [-0.4, 0.37, 0.218],
    [-0.11, 0.37, 0.218],
    [-0.11, 0.535, 0.187],
    [-0.26, 0.535, 0.187]
  ])
  s.quad([0.234, 0.37, 0.185], [0.234, 0.37, -0.185], [0.092, 0.545, -0.155], [0.092, 0.545, 0.155], GLASS, 1)
  s.quad([-0.448, 0.37, -0.185], [-0.448, 0.37, 0.185], [-0.286, 0.545, 0.155], [-0.286, 0.545, -0.155], GLASS, 1)
  // Reflektory i światła tylne
  for (const side of [1, -1]) {
    const f = frame([l - 0.02, 0.255, side * 0.155], [1, 0.3, 0])
    drum(s, f, 0.052, 0.035, 9, STEEL)
    const rim = circle(0.043, 8).map(([a, b]): Vec => [
      f.o[0] + f.r[0] * a + f.u[0] * b + f.n[0] * 0.04,
      f.o[1] + f.u[1] * b + f.n[1] * 0.04,
      f.o[2] + f.r[2] * a
    ])
    fan(s, rim, '#fff6d0', 1)
    s.box(-l + 0.004, 0.24, side * 0.17, 0.014, 0.06, 0.06, '#e0701c', {glow: 1})
  }
  for (const k of [-0.05, 0, 0.05])
    s.quad(
      [-l + 0.012, 0.29, k - 0.015],
      [-l + 0.012, 0.29, k + 0.015],
      [-l + 0.05, 0.313, k + 0.015],
      [-l + 0.05, 0.313, k - 0.015],
      '#4a4a4a'
    )
  // Bagażnik dachowy
  for (const x of [-0.02, -0.2]) s.box(x, roof, 0, 0.02, 0.02, 0.36, STEEL)
  s.box(-0.13, roof + 0.02, 0.07, 0.2, 0.11, 0.16, '#3f86c8', {top: '#f7f5ee'})
  s.box(-0.09, roof + 0.02, -0.1, 0.24, 0.075, 0.14, '#8a4a2a', {top: '#b56a3c'})
  s.barrel(0.05, roof + 0.05, 0, 0.032, 0.32, '#e8553a', {along: 'z', sides: 6, cap: '#ffd23a'})
  return s
}

/** Wypukły zarys widziany z boku, wyciągnięty na szerokość; `pinch` zwęża górę */
function slab(s: Shape, outline: readonly (readonly [number, number])[], half: number, color: string, pinch: number): void {
  const low = Math.min(...outline.map(v => v[1]))
  const high = Math.max(...outline.map(v => v[1]))
  const z = (y: number): number => half * (1 - ((y - low) / (high - low)) * (1 - pinch))
  const right = outline.map(([x, y]): Vec => [x, y, z(y)])
  const left = right.map((v): Vec => [v[0], v[1], -v[2]])
  // Zarys biegnie od przodu przez górę do tyłu, czyli przeciwnie do zegara z prawej strony
  fan(s, right, color)
  fan(s, [...left].reverse(), color)
  for (let i = 0; i < outline.length - 1; i++) {
    const slope = Math.abs(outline[i + 1]![0] - outline[i]![0]) > Math.abs(outline[i + 1]![1] - outline[i]![1])
    s.quad(right[i]!, left[i]!, left[i + 1]!, right[i + 1]!, slope ? shade(color, 1.06) : color)
  }
}

/** Tramwaj linowy: zamknięta kabina z tyłu, z przodu ławki bokiem do jazdy i stopnie */
export function cableCar(p: Part): Shape {
  const s = new Shape()
  const {c} = p
  const l = p.h
  const floor = 0.17
  const roof = 0.535
  s.box(0, floor - 0.045, 0, 2 * l - 0.02, 0.045, 0.4, c.body, {top: '#b98a55'})
  // Stopnie na całą długość
  for (const side of [1, -1]) s.box(0, 0.085, side * 0.225, 2 * l - 0.16, 0.022, 0.07, '#8a5a30', {top: '#c08a50'})
  bogie(s, 0.25, {base: 0.15, r: 0.052})
  bogie(s, -0.25, {base: 0.15, r: 0.052})

  // Zamknięta część
  const back = -l + 0.1
  const front = -0.02
  const mid = (back + front) / 2
  const long = front - back
  s.box(mid, floor, 0, long, 0.14, 0.38, c.body)
  s.box(mid, floor + 0.14, 0, long, roof - floor - 0.14, 0.37, c.accent)
  for (const side of [1, -1]) {
    s.box(mid, floor + 0.055, side * 0.191, long - 0.02, 0.03, 0.006, GOLD)
    for (let i = 0; i < 3; i++) {
      const x = back + long * ((i + 0.5) / 3)
      s.box(x, floor + 0.165, side * 0.186, 0.085, 0.15, 0.008, GLASS, {glow: 1})
    }
  }
  for (const [x, end] of [
    [front + 0.003, 1],
    [back - 0.003, -1]
  ] as const)
    s.box(x, floor + 0.165, 0, 0.008, 0.15, 0.26, GLASS, {glow: 1, taper: end})

  // Odkryta część: ławki plecami do środka, pasażerowie patrzą na ulicę
  const seatFrom = 0.02
  const seatTo = l - 0.13
  const seat = (seatFrom + seatTo) / 2
  const seatLong = seatTo - seatFrom
  for (const side of [1, -1]) {
    s.box(seat, floor, side * 0.125, seatLong, 0.085, 0.11, c.front, {top: '#d9a066'})
    s.box(seat, floor + 0.085, side * 0.062, seatLong, 0.11, 0.022, '#a86c3a', {top: '#d9a066'})
    for (const k of [0.33, 0.66]) s.box(seatFrom + seatLong * k, floor + 0.086, side * 0.125, 0.012, 0.004, 0.11, '#8a5a30')
    for (const x of [seatFrom + 0.01, seat, l - 0.03]) beam(s, [x, 0.1, side * 0.21], [x, roof, side * 0.19], 0.02, GOLD, 4)
  }
  // Fartuch z latarnią i dźwignia chwytaka
  s.box(l - 0.03, floor, 0, 0.03, 0.15, 0.36, c.body, {top: GOLD})
  lantern(s, [l - 0.045, floor + 0.075, 0], 1, 0.045, GOLD, 0.2)
  beam(s, [seatTo + 0.04, floor, 0], [seatTo - 0.03, floor + 0.23, 0], 0.024, STEEL)
  s.box(-l + 0.05, floor, 0, 0.1, 0.02, 0.34, '#b98a55')
  for (const side of [1, -1]) beam(s, [-l + 0.015, 0.12, side * 0.17], [-l + 0.015, roof, side * 0.17], 0.02, GOLD, 4)
  s.box(-l + 0.012, floor + 0.08, 0, 0.012, 0.03, 0.34, c.body)

  // Dach z latarnią, czyli świetlikiem na całą długość
  s.box(0, roof, 0, 2 * l, 0.022, 0.46, c.body, {top: c.roof})
  s.box(0, roof + 0.022, 0, 2 * l - 0.08, 0.045, 0.22, c.accent, {top: shade(c.roof, 1.05), taperZ: 0.9})
  for (const side of [1, -1])
    for (const x of [-0.28, -0.14, 0, 0.14, 0.28])
      s.quad(...sideways([x - 0.045, x + 0.045], roof + 0.03, roof + 0.058, side * 0.111, side), GLASS, 1)
  bell(s, l - 0.12, roof + 0.066, 0, 1.15)
  lineNumber(s, p, [l - 0.03, roof + 0.02, 0], 1, 0.08)
  return s
}

const sideways = ([x0, x1]: readonly [number, number], y0: number, y1: number, z: number, side: number): [Vec, Vec, Vec, Vec] =>
  side > 0
    ? [
        [x0, y0, z],
        [x1, y0, z],
        [x1, y1, z],
        [x0, y1, z]
      ]
    : [
        [x1, y0, z],
        [x0, y0, z],
        [x0, y1, z],
        [x1, y1, z]
      ]

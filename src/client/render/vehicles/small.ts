import {shade, type Vec} from '../kit.ts'
import {Bryla} from './bryla.ts'
import {paintLook, type Part} from './livery.ts'
import {
  arch,
  axle,
  beam,
  bell,
  bogie,
  both,
  buffers,
  circle,
  crew,
  DARK,
  drum,
  exhaust,
  fan,
  flag,
  flat,
  frame,
  GLASS,
  GOLD,
  headlight,
  IRON,
  lantern,
  pane,
  RED,
  rim,
  slat,
  STEEL,
  WHITE,
  wire
} from './parts.ts'
import {lineNumber} from './trams.ts'

/** Drezyna ręczna: deski, cztery koła i wahacz, przy którym stoi się twarzą w twarz */
export function handcar(p: Part): Bryla {
  if (p.v.id === 'drezyna-rowerowa') return pedalCar(p)
  const s = new Bryla()
  s.look({gloss: 0.12, season: 'czysty'})
  const {c} = p
  const l = p.h - (p.v.traction === 'spalinowy' ? 0.02 : 0.008)
  const deck = 0.2
  for (const x of [0.25, -0.25]) {
    axle(s, x, {r: 0.085, n: 12, spokes: 6, face: '#c9352a', tread: '#b7bdc6'})
    s.box(x, 0.075, 0, 0.022, 0.022, 0.3, IRON, {bottom: true})
    both(side => s.bevel(x, 0.07, side * 0.12, 0.06, 0.06, 0.03, IRON, {r: 0.008, bottom: true}))
  }
  both(side => s.box(0, 0.12, side * 0.12, 2 * l - 0.04, 0.05, 0.04, shade(c.accent, 0.8), {bottom: true}))
  for (const x of [-0.3, 0, 0.3]) s.box(x, 0.13, 0, 0.04, 0.034, 0.44, shade(c.accent, 0.9), {bottom: true})
  const planks = 9
  const w = (2 * l) / planks
  for (let i = 0; i < planks; i++) {
    const tint = [1, 1.13, 0.92, 1.06][i % 4]!
    s.box(-l + w * (i + 0.5), deck - 0.035, (i % 3) * 0.004 - 0.004, w * 0.92, 0.033 + (i % 2) * 0.003, 0.46, shade(c.body, 0.75), {
      top: shade(c.body, tint),
      bottom: true
    })
    s.drobne(() => {
      for (const z of [0.12, -0.12]) s.box(-l + w * (i + 0.5), deck - 0.003, z, 0.012, 0.005, 0.012, '#5b6069')
    })
  }
  if (p.v.traction === 'spalinowy') return mower(s, p, l, deck)
  // Przy wahaczu stoją ci, co pompują, a reszta siedzi na brzegu desek i macha nogami
  for (const side of [1, -1]) for (const x of [0.15, -0.15]) sit(s, x * side, deck + 0.012, side * 0.19, side > 0 ? 0 : Math.PI, 0.05)

  // Kozioł w kształcie litery A, na nim wahacz, który naprawdę się waha
  const pivot = 0.5
  for (const z of [0.07, -0.07]) for (const x of [0.13, -0.13]) beam(s, [x, deck, z * 1.3], [0, pivot, z * 0.6], 0.034, c.accent, 4)
  s.bevel(0, deck, 0, 0.32, 0.03, 0.22, c.accent, {r: 0.008})
  s.look({gloss: 0.7})
  for (const e of [1, -1]) drum(s, frame([0, pivot, e * 0.03], [0, 0, e]), 0.042, 0.03, 8, STEEL, GOLD)
  s.ruch('wahacz', 0, pivot, 0.26, () => {
    s.look({gloss: 0.4})
    s.box(0, pivot - 0.022, 0, 0.68, 0.044, 0.044, '#c23b2a', {top: '#e0553f', bottom: true})
    s.look({gloss: 0.7})
    for (const e of [1, -1]) {
      beam(s, [e * 0.33, pivot, 0], [e * 0.33, pivot + 0.075, 0], 0.028, STEEL, 4)
      beam(s, [e * 0.33, pivot + 0.075, -0.17], [e * 0.33, pivot + 0.075, 0.17], 0.032, GOLD, 6)
      s.drobne(() => {
        for (const z of [0.12, -0.12])
          beam(s, [e * 0.33, pivot + 0.075, z - 0.045], [e * 0.33, pivot + 0.075, z + 0.045], 0.04, '#7a4a24', 6)
      })
    }
  })
  // Korba do osi i koło zębate
  beam(s, [0.13, pivot - 0.035, 0.02], [0.2, 0.12, 0.02], 0.02, STEEL)
  s.ruch('kolo', 0.25, 0.085, 0, () => drum(s, frame([0.25, 0.085, 0.02], [0, 0, 1]), 0.05, 0.02, 8, '#8b919b', '#b7bdc6'))
  bell(s, l - 0.06, deck, 0.17, 0.95)
  lantern(s, [l - 0.06, deck + 0.062, -0.17], 1, 0.036, '#c9352a')
  lantern(s, [-l + 0.05, deck + 0.05, 0.17], -1, 0.028, '#3a3c42', {red: true})
  // Skrzynka ze śniadaniem: termos, kanapka i koc
  s.look({gloss: 0.1})
  s.bevel(-l + 0.09, deck, -0.14, 0.13, 0.07, 0.12, '#6d8a4a', {r: 0.012, top: '#87a85c'})
  s.drobne(() => {
    s.as({gloss: 0.7}, () => {
      s.cylinder(-l + 0.07, deck + 0.07, -0.13, 0.017, 0.055, '#c9352a', {sides: 7})
      s.cylinder(-l + 0.07, deck + 0.125, -0.13, 0.014, 0.018, STEEL, {sides: 7})
    })
    s.box(-l + 0.115, deck + 0.07, -0.15, 0.045, 0.012, 0.035, '#f0d9a8', {top: '#d9a860'})
    s.box(-l + 0.115, deck + 0.082, -0.15, 0.047, 0.005, 0.037, '#6fae4a')
    s.box(-l + 0.115, deck + 0.087, -0.15, 0.045, 0.012, 0.035, '#d9a860', {top: '#e8c080'})
  })
  return s
}

const AHEAD = Math.PI / 2
/** Ktoś na wierzchu: siedzi w tym miejscu i patrzy w stronę `turn` */
const sit = (s: Bryla, x: number, y: number, z: number, turn: number, r = 0.045): void =>
  void s.open.push({right: {x, y, z, turn, r}, pose: 0})

/** Silnik od kosiarki, ławka z parku i nóż na przedzie */
function mower(s: Bryla, p: Part, l: number, deck: number): Bryla {
  const {c} = p
  s.look({gloss: 0.6})
  both(side => s.box(0, deck - 0.03, side * 0.232, 2 * l, 0.035, 0.012, c.accent, {bottom: true}))
  // Silnik z żebrami, korkiem i rurą
  s.bevel(-0.33, deck, 0, 0.24, 0.11, 0.24, c.body, {r: 0.024, top: shade(c.body, 1.2)})
  s.cylinder(-0.33, deck + 0.105, 0, 0.082, 0.022, '#2c2c2e', {sides: 10})
  s.ruch('wiatrak', -0.33, 0, 0, () => {
    s.cylinder(-0.33, deck + 0.127, 0, 0.07, 0.022, '#4b4f58', {sides: 6, top: '#5d626d', r2: 0.05})
  })
  s.box(-0.33, deck + 0.149, 0, 0.1, 0.012, 0.03, c.front)
  s.drobne(() => {
    both(side => {
      for (let i = 0; i < 4; i++) s.box(-0.33, deck + 0.022 + i * 0.02, side * 0.12, 0.17, 0.008, 0.016, shade(c.body, 0.7))
    })
    s.cylinder(-0.24, deck + 0.1, -0.09, 0.022, 0.03, DARK, {sides: 7, top: '#c9352a'})
  })
  exhaust(s, -0.41, deck + 0.08, 0.09, 0.2, 0.02, STEEL)
  // Linka rozrusznika
  wire(
    s,
    [
      [-0.33, deck + 0.17, 0],
      [-0.26, deck + 0.15, -0.08],
      [-0.2, deck + 0.2, -0.13]
    ],
    0.01,
    WHITE
  )
  s.box(-0.2, deck + 0.2, -0.14, 0.014, 0.014, 0.05, RED)
  // Ławki z parku: listwy na żeliwnych bokach
  s.look({gloss: 0.15})
  for (const x of [-0.06, 0.2]) {
    both(side => {
      beam(s, [x + 0.05, deck, side * 0.18], [x + 0.05, deck + 0.08, side * 0.18], 0.018, DARK, 4)
      beam(s, [x - 0.06, deck, side * 0.18], [x - 0.08, deck + 0.24, side * 0.18], 0.018, DARK, 4)
      beam(s, [x + 0.06, deck + 0.08, side * 0.18], [x - 0.07, deck + 0.08, side * 0.18], 0.018, DARK, 4)
    })
    for (const k of [0.045, 0.005, -0.035]) s.box(x + k, deck + 0.086, 0, 0.034, 0.012, 0.42, '#a86c3a', {top: '#d9a066', bottom: true})
    for (const k of [0.13, 0.175, 0.22])
      s.box(x - 0.062 - k * 0.09, deck + k, 0, 0.012, 0.036, 0.42, '#c98a4b', {top: '#e0ad74', bottom: true})
  }
  // Środek tylnej ławki zostaje dla prowadzącego
  for (const z of [-0.135, 0, 0.135]) sit(s, 0.2, deck + 0.1, z, AHEAD)
  for (const z of [-0.135, 0.135]) sit(s, -0.06, deck + 0.1, z, AHEAD)
  for (const side of [1, -1]) sit(s, 0.4, deck + 0.01, side * 0.19, side > 0 ? 0 : Math.PI)
  // Zaczep z tyłu, żeby pojazd kończył się tam, gdzie jego człon
  s.box(-l - 0.005, 0.15, 0, 0.03, 0.035, 0.06, STEEL, {bottom: true})
  // Kosz na trawę i nóż
  s.look({gloss: 0.5})
  s.bevel(l - 0.07, 0.03, 0, 0.12, 0.085, 0.42, c.front, {r: 0.016, top: shade(c.front, 1.12), bottom: true})
  s.drobne(() => {
    for (let i = 0; i < 9; i++) {
      const z = -0.17 + i * 0.043
      s.tri(
        [l - 0.1 + (i % 3) * 0.03, 0.112, z + 0.014],
        [l - 0.09 + (i % 3) * 0.03, 0.112, z - 0.014],
        [l - 0.08 + (i % 2) * 0.03, 0.165, z],
        i % 2 ? '#7fc04a' : '#5fa83a'
      )
    }
  })
  for (const k of [-0.15, -0.05, 0.05, 0.15]) s.tri([l - 0.012, 0.09, k + 0.04], [l - 0.012, 0.09, k - 0.04], [l + 0.012, 0.035, k], STEEL)
  beam(s, [0.33, deck, 0], [0.38, deck + 0.24, 0], 0.022, DARK, 4)
  beam(s, [0.38, deck + 0.24, -0.09], [0.38, deck + 0.24, 0.09], 0.024, DARK, 5)
  for (const z of [0.075, -0.075]) beam(s, [0.38, deck + 0.24, z - 0.025], [0.38, deck + 0.24, z + 0.025], 0.034, RED, 6)
  lantern(s, [l - 0.1, deck + 0.065, 0.14], 1, 0.036, c.body)
  headlight(s, [-l + 0.004, deck - 0.01, 0.17], [-1, 0, 0], 0.017, -1, {red: true, rim: DARK})
  flag(s, -l + 0.04, deck, -0.18, {h: 0.42, way: 1})
  return s
}

/** Dwa rowery zespawane rurą, każdy na swojej szynie, a między nimi kanapa */
function pedalCar(p: Part): Bryla {
  const s = new Bryla()
  s.look({gloss: 0.7, season: 'czysty'})
  const {c} = p
  for (const x of [0.28, -0.28]) axle(s, x, {r: 0.12, z: 0.165, spokes: 12, n: 14, face: '#d9dde2', tread: '#26272c'})
  both(side => {
    const z = side * 0.165
    const [bb, seat, head]: Vec[] = [
      [-0.03, 0.15, z],
      [-0.1, 0.34, z],
      [0.2, 0.33, z]
    ]
    // Rama: trójkąt, widelec i bagażnik
    for (const [a, b] of [
      [bb!, seat!],
      [bb!, head!],
      [seat!, head!],
      [bb!, [-0.28, 0.12, z] as Vec],
      [seat!, [-0.28, 0.12, z] as Vec],
      [head!, [0.28, 0.12, z] as Vec]
    ] as const)
      beam(s, a, b, 0.024, side > 0 ? c.body : c.accent, 5)
    beam(s, [-0.1, 0.34, z], [-0.115, 0.39, z], 0.016, STEEL, 4)
    s.bevel(-0.115, 0.385, z, 0.11, 0.026, 0.07, '#3a2a20', {r: 0.012, bottom: true})
    beam(s, [0.2, 0.33, z], [0.175, 0.44, z], 0.018, STEEL, 4)
    beam(s, [0.175, 0.44, z - 0.075], [0.175, 0.44, z + 0.075], 0.018, STEEL, 5)
    for (const e of [1, -1]) beam(s, [0.175, 0.44, z + e * 0.075], [0.13, 0.435, z + e * 0.08], 0.024, '#26272c', 5)
    s.ruch('kolo', -0.03, 0.15, 0, () => {
      drum(s, frame([-0.03, 0.15, z + side * 0.012], [0, 0, side]), 0.042, 0.008, 9, GOLD, '#c9a23a')
      beam(s, [-0.03, 0.15, z + side * 0.024], [0.045, 0.15, z + side * 0.024], 0.012, STEEL)
      beam(s, [-0.03, 0.15, z - side * 0.024], [-0.105, 0.15, z - side * 0.024], 0.012, STEEL)
      s.box(0.045, 0.144, z + side * 0.042, 0.045, 0.012, 0.034, '#26272c', {bottom: true})
      s.box(-0.105, 0.144, z - side * 0.042, 0.045, 0.012, 0.034, '#26272c', {bottom: true})
    })
    s.drobne(() => {
      wire(
        s,
        [
          [-0.03, 0.19, z + side * 0.018],
          [-0.28, 0.14, z + side * 0.018]
        ],
        0.007,
        '#3a3d45'
      )
      wire(
        s,
        [
          [-0.03, 0.11, z + side * 0.018],
          [-0.28, 0.1, z + side * 0.018]
        ],
        0.007,
        '#3a3d45'
      )
      drum(s, frame([0.16, 0.455, z + 0.045], [0, 1, 0], [1, 0, 0]), 0.016, 0.014, 7, '#dfe4ea')
    })
    headlight(s, [0.23, 0.36, z], [1, 0, 0], 0.026, 1)
    headlight(s, [-0.36, 0.27, z], [-1, 0, 0], 0.018, -1, {red: true})
    beam(s, [-0.24, 0.27, z], [-0.36, 0.27, z], 0.014, STEEL)
  })
  for (const x of [-0.24, 0.12]) beam(s, [x, 0.2, -0.165], [x, 0.2, 0.165], 0.022, STEEL, 5)
  for (const x of [0.28, -0.28]) beam(s, [x, 0.12, -0.16], [x, 0.12, 0.16], 0.016, STEEL, 4)
  for (const z of [0.165, -0.165]) sit(s, -0.11, 0.412, z, AHEAD, 0.05)
  // Kanapa z działki i parasol
  s.look({gloss: 0.05})
  s.bevel(-0.1, 0.21, 0, 0.18, 0.06, 0.21, '#d98a3a', {r: 0.018, top: '#eaa656', bottom: true})
  s.bevel(-0.19, 0.25, 0, 0.05, 0.14, 0.21, '#d98a3a', {r: 0.018, top: '#eaa656'})
  s.look({gloss: 0.4})
  s.bevel(0.33, 0.27, 0, 0.12, 0.09, 0.16, '#a86c3a', {r: 0.012, top: '#6fae4a', bottom: true})
  beam(s, [-0.24, 0.24, 0], [-0.24, 0.62, 0], 0.016, WHITE, 5)
  const edge = circle(0.2, 8, -0.24).map(([x, z]): Vec => [x, 0.585, -z])
  for (let i = 0; i < 8; i++) {
    const [a, b] = [edge[i]!, edge[(i + 1) % 8]!]
    s.tri(a, b, [-0.24, 0.67, 0], i % 2 ? c.accent : '#fff3cf')
    s.tri(b, a, [-0.24, 0.655, 0], shade(i % 2 ? c.accent : '#fff3cf', 0.7))
  }
  // Zderzaki z dętki, żeby pojazd miał swoją długość
  for (const end of [1, -1]) {
    beam(s, [end * 0.28, 0.12, 0], [end * (p.h - 0.02), 0.13, 0], 0.02, STEEL, 4)
    s.bevel(end * (p.h - 0.015), 0.1, 0, 0.03, 0.06, 0.2, '#26272c', {r: 0.012, bottom: true})
  }
  return s
}

/** Maluch: garbaty tył, okrągłe oczy, a na dachu bagażnik z lodówką turystyczną */
export function tinyCar(p: Part): Bryla {
  const s = new Bryla()
  paintLook(s)
  s.look({gloss: 0.85})
  const {c} = p
  const l = p.h - 0.075
  const paint = c.body
  const y = 0.12
  for (const x of [0.36, -0.36]) axle(s, x, {r: 0.1, n: 12, face: '#d9dde2', tread: '#26272c', z: 0.24})
  // Pudło w trzech bryłach: maska, kabina, garb z silnikiem
  const body: readonly (readonly [number, number])[] = [
    [l, 0.2],
    [l - 0.02, 0.28],
    [l - 0.06, 0.312],
    [l - 0.2, 0.338],
    [0.2, 0.355],
    [-0.42, 0.355],
    [-l + 0.07, 0.325],
    [-l + 0.02, 0.29],
    [-l, 0.2]
  ]
  slab(s, [[l - 0.03, y], ...body, [-l + 0.03, y]], 0.23, paint, 0.92)
  // Listwa, klamki i szpary drzwi
  s.drobne(() =>
    both(side => {
      const f = frame([0, 0.262, side * 0.2205], [0, 0.05, side])
      slat(s, f, 0, 0, 2 * l - 0.08, 0.009, 0.006, '#dfe4ea')
      for (const x of [0.2, -0.1]) slat(s, f, x * side, 0.02, 0.006, 0.15, 0.002, shade(paint, 0.55))
      slat(s, f, -0.05 * side, 0.05, 0.05, 0.012, 0.01, '#dfe4ea')
      // Nadkola
      for (const x of [0.36, -0.36]) flat(s, frame([x, 0.12, side * 0.2305], [0, 0, side]), circle(0.122, 12).slice(0, 7), DARK, 0.0015)
    })
  )
  for (const end of [1, -1] as const) {
    s.as({gloss: 0.95}, () => s.bevel(end * (l + 0.012), 0.155, 0, 0.035, 0.04, 0.46, '#c4c9d1', {r: 0.012, top: '#eef1f4', bottom: true}))
    s.box(end * l, 0.1, 0, 0.04, 0.06, 0.4, DARK, {bottom: true})
    buffers(s, end * p.h, end, {y: 0.135, z: 0.15, reach: 0.07})
  }
  // Kabina
  const roof = 0.56
  slab(
    s,
    [
      [0.24, 0.35],
      [0.075, 0.545],
      [0.05, roof],
      [-0.25, roof],
      [-0.285, 0.545],
      [-0.46, 0.35]
    ],
    0.215,
    paint,
    0.82
  )
  const glass = (points: readonly Vec[]): void => {
    s.as({gloss: 0.95}, () => {
      fan(s, points, GLASS, 1)
      fan(s, points.map((v): Vec => [v[0], v[1], -v[2]]).reverse(), GLASS, 1)
    })
  }
  glass([
    [-0.08, 0.37, 0.218],
    [0.2, 0.37, 0.218],
    [0.06, 0.535, 0.187],
    [-0.08, 0.535, 0.187]
  ])
  glass([
    [-0.4, 0.37, 0.218],
    [-0.11, 0.37, 0.218],
    [-0.11, 0.535, 0.187],
    [-0.26, 0.535, 0.187]
  ])
  s.openings.push(
    {x: 0.03, y: 0.45, z: 0.205, w: 0.18, h: 0.15, door: false, key: 1},
    {x: -0.23, y: 0.45, z: 0.205, w: 0.2, h: 0.15, door: false, key: 2}
  )
  s.as({gloss: 0.95}, () => {
    s.quad([0.234, 0.37, 0.185], [0.234, 0.37, -0.185], [0.092, 0.54, -0.155], [0.092, 0.54, 0.155], GLASS, 1)
    s.quad([-0.448, 0.37, -0.185], [-0.448, 0.37, 0.185], [-0.302, 0.54, 0.155], [-0.302, 0.54, -0.155], GLASS, 1)
  })
  s.drobne(() => {
    for (const z of [0.06, -0.06]) beam(s, [0.236, 0.368, z], [0.17, 0.46, z + 0.05], 0.008, DARK)
    beam(s, [0.17, 0.36, 0.2], [0.13, 0.52, 0.235], 0.006, STEEL)
    both(side => s.box(0.19, 0.375, side * 0.235, 0.012, 0.03, 0.04, DARK, {bottom: true}))
  })
  // Reflektory jak zdziwione oczy i światła tylne
  for (const side of [1, -1]) {
    headlight(s, [l - 0.012, 0.246, side * 0.15], [1, 0.25, side * 0.05], 0.05, 1, {n: 10, depth: 0.03})
    s.box(l - 0.002, 0.175, side * 0.17, 0.012, 0.022, 0.05, '#f08a1c')
    headlight(s, [-l + 0.012, 0.25, side * 0.165], [-1, 0.2, 0], 0.028, -1, {red: true, n: 8})
  }
  const nose = frame([l - 0.012, 0.225, 0], [1, 0.25, 0])
  s.drobne(() => {
    pane(s, nose, 0, 0, 0.15, 0.026, DARK, 0.004)
    rim(s, nose, 0, 0, 0.15, 0.026, 0.006, 0.01, '#dfe4ea')
    const plate = frame([-l + 0.002, 0.215, 0], [-1, 0.1, 0])
    pane(s, plate, 0, 0, 0.13, 0.034, '#f7f5ee', 0.008)
    for (const k of [-0.06, -0.03, 0, 0.03, 0.06])
      slat(s, frame([-l + 0.045, 0.31, k], [-0.6, 1, 0]), 0, 0, 0.014, 0.036, 0.005, shade(paint, 0.4))
  })
  // Bagażnik dachowy: lodówka, walizka, leżak i ponton
  s.look({gloss: 0.4})
  for (const x of [-0.02, -0.2]) s.box(x, roof, 0, 0.02, 0.02, 0.36, STEEL, {bottom: true})
  s.bevel(-0.14, roof + 0.02, 0.075, 0.19, 0.1, 0.15, '#3f86c8', {r: 0.014, top: '#f7f5ee'})
  s.bevel(-0.09, roof + 0.02, -0.1, 0.24, 0.07, 0.13, '#8a4a2a', {r: 0.012, top: '#b56a3c'})
  s.drobne(() => {
    s.box(-0.09, roof + 0.09, -0.1, 0.05, 0.014, 0.012, '#e0b23a')
    for (const x of [-0.16, -0.02]) s.box(x, roof + 0.021, -0.1, 0.014, 0.072, 0.134, '#5e3320')
    wire(
      s,
      [
        [-0.2, roof + 0.01, 0.17],
        [-0.17, roof + 0.125, 0.07],
        [-0.17, roof + 0.1, -0.1],
        [-0.2, roof + 0.01, -0.17]
      ],
      0.008,
      '#f6c915'
    )
  })
  s.barrel(0.05, roof + 0.05, 0, 0.032, 0.32, '#e8553a', {along: 'z', sides: 7, cap: '#ffd23a'})
  return s
}

/** Wypukły zarys widziany z boku, wyciągnięty na szerokość; `pinch` zwęża górę */
function slab(s: Bryla, outline: readonly (readonly [number, number])[], half: number, color: string, pinch: number): void {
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
export function cableCar(p: Part): Bryla {
  const s = new Bryla()
  paintLook(s)
  s.look({gloss: 0.6})
  const {c} = p
  const l = p.h
  const floor = 0.17
  const roof = 0.52
  s.box(0, floor - 0.045, 0, 2 * l - 0.02, 0.045, 0.4, c.body, {top: '#b98a55', bottom: true})
  // Stopnie na całą długość
  both(side => {
    s.box(0, 0.085, side * 0.228, 2 * l - 0.16, 0.016, 0.066, '#8a5a30', {top: '#c08a50', bottom: true})
    s.drobne(() => {
      for (const x of [-0.3, -0.1, 0.1, 0.3]) beam(s, [x, 0.092, side * 0.23], [x, 0.14, side * 0.2], 0.012, IRON)
    })
  })
  bogie(s, 0.25, {base: 0.15, r: 0.052, z: 0.2, color: '#5d5148'})
  bogie(s, -0.25, {base: 0.15, r: 0.052, z: 0.2, color: '#5d5148'})

  // Zamknięta część
  const back = -l + 0.1
  const front = -0.02
  const mid = (back + front) / 2
  const long = front - back
  s.box(mid, floor, 0, long, 0.14, 0.38, c.body)
  s.box(mid, floor + 0.14, 0, long, roof - floor - 0.12, 0.37, c.accent)
  both(side => {
    const f = frame([mid, floor + 0.07, side * 0.19], [0, 0, side])
    s.as({gloss: 0.9}, () => {
      slat(s, f, 0, 0.045, long - 0.02, 0.008, 0.004, GOLD)
      slat(s, f, 0, -0.045, long - 0.02, 0.008, 0.004, GOLD)
    })
    const g = frame([mid, floor + 0.238, side * 0.185], [0, 0, side])
    for (let i = 0; i < 3; i++) {
      const x = long * ((i + 0.5) / 3 - 0.5)
      if (side > 0) s.openings.push({x: mid + x, y: floor + 0.238, z: 0.187, w: 0.09, h: 0.14, door: false, key: i})
      s.as({gloss: 0.92}, () => pane(s, g, x, 0, 0.09, 0.14, GLASS, 0.0015, 1))
      s.drobne(() => rim(s, g, x, 0, 0.09, 0.14, 0.01, 0.01, '#9a6a3c'))
    }
  })
  for (const [x, end] of [
    [front, 1],
    [back, -1]
  ] as const) {
    const f = frame([x, floor + 0.238, 0], [end, 0, 0])
    s.as({gloss: 0.92}, () => pane(s, f, 0, 0, 0.26, 0.14, GLASS, 0.002, 1))
    s.drobne(() => rim(s, f, 0, 0, 0.26, 0.14, 0.01, 0.01, '#9a6a3c'))
  }

  // Odkryta część: ławki plecami do środka, pasażerowie patrzą na ulicę
  const seatFrom = 0.02
  const seatTo = l - 0.13
  const seat = (seatFrom + seatTo) / 2
  const seatLong = seatTo - seatFrom
  both(side => {
    s.box(seat, floor, side * 0.125, seatLong, 0.085, 0.11, c.front, {top: '#d9a066'})
    s.box(seat, floor + 0.085, side * 0.062, seatLong, 0.11, 0.022, '#a86c3a', {top: '#d9a066'})
    s.drobne(() => {
      for (const k of [0.33, 0.66]) s.box(seatFrom + seatLong * k, floor + 0.086, side * 0.125, 0.01, 0.004, 0.11, '#8a5a30')
    })
    s.as({gloss: 0.9}, () => {
      for (const x of [seatFrom + 0.01, seat, l - 0.03]) beam(s, [x, 0.1, side * 0.21], [x, roof, side * 0.19], 0.018, GOLD, 5)
    })
  })
  for (const side of [1, -1])
    for (const k of [0.17, 0.5, 0.83]) sit(s, seatFrom + seatLong * k, floor + 0.09, side * 0.15, side > 0 ? 0 : Math.PI, 0.042)
  // Motorniczy przy dźwigniach, bo ktoś musi złapać linę
  crew(s, seatTo + 0.02, floor + 0.08, 0, 1, {coat: '#1f4a7a', cap: '#14284b', k: 0.92})
  s.box(l - 0.03, floor, 0, 0.03, 0.15, 0.36, c.body, {top: GOLD})
  s.drobne(() => rim(s, frame([l - 0.015, floor + 0.075, 0], [1, 0, 0]), 0, 0, 0.31, 0.1, 0.006, 0.004, GOLD))
  lantern(s, [l - 0.04, floor + 0.085, 0], 1, 0.042, GOLD)
  headlight(s, [-l + 0.02, floor + 0.05, 0.1], [-1, 0, 0], 0.02, -1, {red: true, rim: GOLD})
  for (const z of [0.05, -0.05]) beam(s, [seatTo + 0.075, floor, z], [seatTo + 0.045 + z * 0.4, floor + 0.2, z], 0.018, STEEL, 4)
  s.box(-l + 0.05, floor, 0, 0.1, 0.02, 0.34, '#b98a55', {bottom: true})
  both(side => beam(s, [-l + 0.015, 0.12, side * 0.17], [-l + 0.015, roof, side * 0.17], 0.018, GOLD, 5))
  s.box(-l + 0.012, floor + 0.08, 0, 0.012, 0.03, 0.34, c.body, {bottom: true})

  // Dach z latarnią, czyli świetlikiem na całą długość
  s.as({season: 'odsniezany', gloss: 0.2}, () => {
    arch(s, -l + 0.004, l - 0.004, roof, 0.235, 0.04, c.roof, {n: 4, t: 0.018, edge: c.body})
    s.box(0, roof + 0.022, 0, 2 * l - 0.08, 0.052, 0.22, c.accent, {top: shade(c.roof, 1.05), taperZ: 0.9})
    s.box(0, roof + 0.072, 0, 2 * l - 0.05, 0.01, 0.23, c.body, {top: shade(c.roof, 1.1), bottom: true})
  })
  both(side => {
    for (const x of [-0.28, -0.14, 0, 0.14, 0.28])
      pane(s, frame([x, roof + 0.052, side * 0.1055], [0, 0.2, side]), 0, 0, 0.1, 0.026, '#e8b84a', 0.002, 1)
  })
  bell(s, l - 0.12, roof + 0.08, 0, 1.1)
  s.drobne(() => both(side => beam(s, [l - 0.12, roof + 0.08, side * 0.055], [l - 0.12, roof + 0.155, 0], 0.01, IRON)))
  lineNumber(s, p, [l - 0.03, roof + 0.04, 0], 1, 0.08)
  return s
}

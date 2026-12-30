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
import {wkladana} from './napis.ts'
import {lineNumber} from './trams.ts'
import {ROWER, STER, WAHACZ} from './wahacz.ts'

/** Drezyna ręczna: deski, cztery koła i wahacz, przy którym stoi się twarzą w twarz */
export function handcar(p: Part): Bryla {
  if (p.v.id === 'drezyna-rowerowa') return pedalCar(p)
  const s = new Bryla()
  s.look({gloss: 0.12, season: 'czysty'})
  const {c} = p
  const l = p.h - (p.v.traction === 'spalinowy' ? 0.02 : 0.008)
  const {deck, pivot, arm, swing, wood, half} = WAHACZ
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
  wkladana(s, frame([l + 0.004, deck - 0.03, 0], [1, 0.3, 0]), 0.3, 0.036, true)
  if (p.v.traction === 'spalinowy') return mower(s, p, l, deck)
  // Przy wahaczu stoją ci, co pompują, a reszta siedzi na brzegu desek i macha nogami. Dalej od środka siadają gracze.
  for (const side of [1, -1]) for (const x of [0.075, -0.075]) sit(s, x * side, deck + 0.012, side * 0.19, side > 0 ? 0 : Math.PI, 0.05)

  // Kozioł w kształcie litery A, na nim wahacz, który naprawdę się waha
  s.bevel(0, deck, 0, 0.21, 0.018, 0.2, c.accent, {r: 0.006})
  for (const z of [0.082, -0.082]) {
    for (const x of [0.088, -0.088]) beam(s, [x, deck, z], [0, pivot, z * 0.5], 0.026, c.accent, 4)
    s.box(0, deck + 0.045, z * 0.82, 0.12, 0.016, 0.014, shade(c.accent, 0.85), {bottom: true})
  }
  s.look({gloss: 0.7})
  for (const e of [1, -1]) drum(s, frame([0, pivot, e * 0.018], [0, 0, e]), 0.03, 0.042, 8, STEEL, GOLD)
  s.ruch('wahacz', 0, pivot, swing, () => {
    s.look({gloss: 0.4})
    s.bevel(0, pivot - 0.014, 0, 2 * arm + 0.016, 0.028, 0.03, '#c23b2a', {r: 0.005, top: '#e0553f', bottom: true})
    s.bevel(0, pivot - 0.021, 0, 0.24, 0.042, 0.034, '#c23b2a', {r: 0.006, top: '#e0553f', bottom: true})
    for (const e of [1, -1]) {
      const x = e * arm
      s.look({gloss: 0.7})
      for (const side of [1, -1]) drum(s, frame([x, pivot, side * 0.015], [0, 0, side]), wood * 1.75, 0.007, 8, STEEL, '#dfe4ea')
      s.look({gloss: 0.2})
      // Drążek z toczonego drewna, tam gdzie dłonie, wytarty do ciemnego połysku
      beam(s, [x, pivot, -half], [x, pivot, half], wood * 1.86, GOLD, 8)
      for (const side of [1, -1]) {
        beam(s, [x, pivot, side * 0.034], [x, pivot, side * (half - 0.012)], wood * 2, '#8a5a30', 8)
        drum(s, frame([x, pivot, side * (half - 0.012)], [0, 0, side]), wood * 1.25, 0.013, 8, GOLD, '#f0c987', 0, wood * 0.95)
      }
    }
  })
  gears(s, deck, pivot, swing)
  bell(s, l - 0.06, deck, 0.17, 0.95)
  lantern(s, [l - 0.06, deck + 0.062, -0.17], 1, 0.036, '#c9352a')
  lantern(s, [-l + 0.05, deck + 0.05, 0.17], -1, 0.028, '#3a3c42', {red: true})
  // Skrzynka ze śniadaniem: termos, kanapka i koc
  s.look({gloss: 0.1})
  // Stoi w samym rogu, żeby nie zawadzać łokciom
  const [bx, bz] = [-l + 0.068, -0.172]
  s.bevel(bx, deck, bz, 0.115, 0.05, 0.095, '#6d8a4a', {r: 0.01, top: '#87a85c'})
  s.drobne(() => {
    s.as({gloss: 0.7}, () => {
      s.cylinder(bx - 0.028, deck + 0.05, bz - 0.018, 0.014, 0.045, '#c9352a', {sides: 7})
      s.cylinder(bx - 0.028, deck + 0.095, bz - 0.018, 0.0115, 0.015, STEEL, {sides: 7})
    })
    const slice = (y: number, h: number, color: string, top = color): void =>
      void s.box(bx + 0.02, deck + y, bz, 0.04, h, 0.034, color, {top})
    slice(0.05, 0.01, '#f0d9a8', '#d9a860')
    slice(0.06, 0.004, '#6fae4a')
    slice(0.064, 0.01, '#d9a860', '#e8c080')
  })
  return s
}

/** Napęd: belka ciągnie korbowód, korbowód kręci kołem zębatym w szczelinie między deskami, a łańcuch oddaje to osi */
function gears(s: Bryla, deck: number, pivot: number, swing: number): void {
  const [x, y, z] = [0.17, deck + 0.004, 0.026]
  // Tyle samo chodzi w górę i w dół zaczep na belce
  const crank = x * Math.sin(swing)
  s.look({gloss: 0.1})
  s.box(x, deck - 0.004, 0, 0.13, 0.006, 0.04, '#33241a')
  s.look({gloss: 0.7})
  for (const e of [1, -1]) s.bevel(x, deck, e * 0.045, 0.036, 0.024, 0.02, IRON, {r: 0.004})
  beam(s, [x, y, -0.05], [x, y, 0.05], 0.012, STEEL, 6)
  s.ruch('korba', x, y, 1, () => {
    for (const e of [1, -1]) drum(s, frame([x, y, 0], [0, 0, e]), 0.046, 0.009, 12, '#8b919b', '#aab1bb')
    for (let i = 0; i < 12; i++) {
      const a = ((i + 0.5) / 12) * Math.PI * 2
      const at = (r: number): Vec => [x + Math.cos(a) * r, y + Math.sin(a) * r, 0]
      beam(s, at(0.042), at(0.055), 0.014, '#8b919b', 4)
    }
    drum(s, frame([x, y, 0.009], [0, 0, 1]), 0.016, 0.006, 8, GOLD)
    beam(s, [x + crank, y, 0.005], [x + crank, y, z + 0.012], 0.013, GOLD, 6)
    drum(s, frame([x + crank, y, z + 0.009], [0, 0, 1]), 0.0095, 0.005, 6, GOLD)
  })
  const from: Vec = [x + crank, y, z]
  const to: Vec = [x, pivot, z]
  s.ruch(
    'korbowod',
    x,
    crank,
    (_, h) => (h - y) / (pivot - y),
    () => {
      beam(s, from, to, 0.013, STEEL, 4)
      for (const p of [from, to]) drum(s, frame([p[0], p[1], z - 0.0055], [0, 0, 1]), 0.012, 0.012, 8, STEEL, '#dfe4ea')
    }
  )
  s.ruch('wahacz', 0, pivot, swing, () => {
    beam(s, [x, pivot, 0.014], [x, pivot, z + 0.012], 0.013, GOLD, 6)
    drum(s, frame([x, pivot, z + 0.009], [0, 0, 1]), 0.0095, 0.005, 6, GOLD)
  })
  s.ruch('kolo', 0.25, 0.085, 0, () => drum(s, frame([0.25, 0.085, -0.01], [0, 0, 1]), 0.034, 0.02, 8, '#8b919b', '#b7bdc6'))
  s.drobne(() => {
    for (const k of [1, -1]) beam(s, [x + k * 0.034, y - 0.02, 0], [0.25 + k * 0.026, 0.085 + k * 0.022, 0], 0.007, '#3a3d45')
  })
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
  // Środek przedniej ławki, przy drążku, zostaje dla prowadzącego
  for (const z of [-0.135, 0, 0.135]) sit(s, -0.06, deck + 0.1, z, AHEAD)
  for (const z of [-0.145, 0.145]) sit(s, 0.2, deck + 0.1, z, AHEAD)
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
  // Drążek sięga do ławki, bo prowadzący nie ma metrowych rąk
  const [bx, by] = STER.bar
  beam(s, [0.34, deck, 0], [0.31, by - 0.02, 0], 0.02, DARK, 5)
  beam(s, [0.31, by - 0.02, 0], [bx, by, 0], 0.016, DARK, 5)
  beam(s, [bx, by, -0.112], [bx, by, 0.112], 0.013, DARK, 6)
  for (const e of [1, -1]) drum(s, frame([bx, by, 0], [0, 0, e]), 0.0083, 0.114, 7, RED, shade(RED, 1.2), 0, 0.0083, 0.03)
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
  const {saddle, bar, crank, long, pedal} = ROWER
  both(side => {
    const z = side * ROWER.z
    const color = side > 0 ? c.body : c.accent
    const at = ([x, y]: readonly [number, number], dy = 0): Vec => [x, y + dy, z]
    // Długa rama od osi do osi, a na niej siodełko, korby i kierownica na miarę tych, którzy pojadą
    const spine: Vec[] = [
      [-0.28, 0.12, z],
      [-0.13, 0.205, z],
      [0.13, 0.205, z],
      [0.28, 0.12, z]
    ]
    for (let i = 1; i < spine.length; i++) beam(s, spine[i - 1]!, spine[i]!, 0.026, color, 5)
    beam(s, [-0.09, 0.205, z], at(crank), 0.018, color, 5)
    beam(s, [0.05, 0.205, z], at(crank), 0.018, color, 5)
    beam(s, [-0.1, 0.205, z], at(saddle, -0.02), 0.016, STEEL, 5)
    s.bevel(saddle[0] - 0.008, saddle[1] - 0.022, z, 0.074, 0.022, 0.06, '#3a2a20', {r: 0.01, bottom: true})
    beam(s, [0.04, 0.205, z], at(bar), 0.016, STEEL, 5)
    beam(s, [bar[0], bar[1], z - 0.098], [bar[0], bar[1], z + 0.098], 0.013, STEEL, 6)
    for (const e of [1, -1]) drum(s, frame([bar[0], bar[1], z], [0, 0, e]), 0.0083, 0.1, 7, '#26272c', '#3a3c44', 0, 0.0083, 0.032)
    s.ruch('korba', crank[0], crank[1], -1, () => {
      drum(s, frame([crank[0], crank[1], z + side * 0.012], [0, 0, side]), 0.026, 0.006, 9, GOLD, '#c9a23a')
      for (const e of [1, -1]) {
        const x = crank[0] + e * long
        beam(s, [crank[0], crank[1], z + e * 0.02], [x, crank[1], z + e * 0.02], 0.008, STEEL, 4)
        // Okrągły, bo kręci się razem z korbą, a stopa ma na nim leżeć płasko
        drum(s, frame([x, crank[1], z], [0, 0, e]), 0.0065, pedal + 0.018, 6, '#26272c', '#3a3c44', 0, 0.0065, pedal - 0.018)
      }
    })
    s.drobne(() => {
      // Łańcuch do tylnej osi i dzwonek
      for (const k of [1, -1])
        beam(
          s,
          [crank[0] - 0.012, crank[1] + k * 0.022, z + side * 0.016],
          [-0.28, 0.12 + k * 0.022, z + side * 0.016],
          0.006,
          '#3a3d45',
          4
        )
      drum(s, frame([bar[0], bar[1] + 0.01, z + 0.02], [0, 1, 0], [1, 0, 0]), 0.011, 0.01, 7, '#dfe4ea')
    })
    beam(s, [0.13, 0.205, z], [0.16, 0.262, z], 0.012, STEEL, 4)
    headlight(s, [0.165, 0.27, z], [1, 0, 0], 0.024, 1)
    beam(s, [-0.2, 0.17, z], [-0.33, 0.2, z], 0.012, STEEL, 4)
    headlight(s, [-0.335, 0.2, z], [-1, 0, 0], 0.018, -1, {red: true})
  })
  for (const x of [-0.13, -0.03, 0.13]) beam(s, [x, 0.202, -ROWER.z], [x, 0.202, ROWER.z], 0.02, STEEL, 5)
  for (const x of [0.28, -0.28]) beam(s, [x, 0.12, -0.16], [x, 0.12, 0.16], 0.016, STEEL, 4)
  // Na siodełkach pedałują gracze, a pasażerowie jadą na kanapie
  for (const z of [0.052, -0.052]) sit(s, -0.09, 0.278, z, AHEAD, 0.042)
  // Kanapa z działki i parasol
  s.look({gloss: 0.05})
  s.bevel(-0.1, 0.21, 0, 0.18, 0.06, 0.21, '#d98a3a', {r: 0.018, top: '#eaa656', bottom: true})
  s.bevel(-0.19, 0.25, 0, 0.05, 0.14, 0.21, '#d98a3a', {r: 0.018, top: '#eaa656'})
  s.look({gloss: 0.4})
  s.bevel(0.17, 0.21, 0, 0.1, 0.085, 0.16, '#a86c3a', {r: 0.012, top: '#6fae4a', bottom: true})
  wkladana(s, frame([0.222, 0.256, 0], [1, 0, 0]), 0.13, 0.03, true)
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
  wkladana(s, frame([0.07, roof + 0.115, 0], [1, 0.75, 0]), 0.24, 0.046)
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
  wkladana(s, frame([l + 0.004, roof - 0.012, 0], [1, 0.2, 0]), 0.28, 0.034, true)
  return s
}

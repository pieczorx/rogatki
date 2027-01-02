import {type Dir, DX, DY} from '../../../shared/geo.ts'
import type {CrossingCategory} from '../../../shared/protocol.ts'
import {hash, sequence} from '../../../shared/random.ts'
import {Shape, shade, type Vec} from '../kit.ts'
import {write} from './napisy.ts'
import {portal} from './portals.ts'
import {beam, C, decal, flat, hip, stick, turned} from './tools.ts'

/** Wjazd do tunelu: tor biegnie wzdłuż X w głąb góry, w stronę +X */
export const portalShape = (): Shape => portal('kamienny', 0)

// --- Przejazd ---

/** Wysokość osi obrotu rogatki nad ziemią */
export const BARRIER_HEIGHT = 0.3
const POST_X = 0.46
const POST_Z = 0.43

/** Rogatka stoi po prawej stronie kierowcy. Połówki zasłaniają tylko jego pas, więc da się między nie wjechać. */
export const BARRIERS: Record<CrossingCategory, {x: number; z: number; turn: number; length: number}[]> = {
  D: [],
  C: [],
  B: [
    {x: POST_X, z: POST_Z, turn: Math.PI, length: 0.46},
    {x: -POST_X, z: -POST_Z, turn: 0, length: 0.46}
  ],
  A: [
    {x: POST_X, z: POST_Z, turn: Math.PI, length: 0.92},
    {x: -POST_X, z: -POST_Z, turn: 0, length: 0.92}
  ],
  W: []
}

const MAST_X = POST_X + 0.05
const MAST_Z = POST_Z + 0.1
const FACE = MAST_Z + 0.05
/** Lampy jednego kompletu od strony +Z; drugi komplet to ten sam, obrócony o pół obrotu */
const LAMPS: readonly Vec[] = [-0.075, 0.075].map(dx => [MAST_X + dx, 0.585, FACE + 0.012] as const)
const BOTH_SIDES: readonly Vec[] = [...LAMPS, ...LAMPS.map(([x, y, z]) => [-x, y, -z] as const)]

/** Środki czerwonych lamp, w tych samych współrzędnych co crossingShape */
export const CROSSING_LIGHTS: Record<CrossingCategory, readonly Vec[]> = {D: [], C: BOTH_SIDES, B: BOTH_SIDES, A: BOTH_SIDES, W: []}
/** Gdzie wisi dzwon, który się kołysze */
export const BELLS: Record<CrossingCategory, readonly Vec[]> = {
  D: [],
  C: [],
  B: [[MAST_X, 1.12, MAST_Z]],
  A: [
    [MAST_X, 1.12, MAST_Z],
    [-MAST_X, 1.12, -MAST_Z]
  ],
  W: []
}

/** Co przy przejeździe stoi na ziemi po stronie +Z: x, z i promień. Po drugiej stronie to samo, obrócone o pół obrotu. */
export const crossingPosts = (category: CrossingCategory): Vec[] => {
  if (category === 'W') return []
  const mast: Vec = [MAST_X, MAST_Z, category === 'D' ? 0.06 : 0.17]
  return BARRIERS[category].length ? [mast, [POST_X, POST_Z, 0.1], [-0.36, POST_Z, 0.03]] : [mast]
}

/** Krzyż św. Andrzeja: białe ramiona z czerwonymi końcami, przodem do +Z */
function cross(s: Shape, x: number, y: number, z: number, r: number): void {
  for (const m of [-1, 1]) {
    const arm = new Shape().look({season: 'odsniezany'}).bevel(0, -0.032, 0, r * 2, 0.064, 0.022, C.white, {r: 0.008, bottom: true})
    for (const k of [-1, 1])
      for (const face of [0, 2] as const) decal(arm, face, k * r * 0.74, 0, face ? -0.011 : 0.011, r * 0.42, 0.05, C.red, 0, 0.002)
    s.add(turned(arm, 0, 0, m * 0.56), x, y, z + m * 0.012)
  }
}

/** Czerwony ośmiokąt */
function stopSign(s: Shape, x: number, y: number, z: number): void {
  for (const [r, lift, c] of [
    [0.105, 0, '#f4f1e8'],
    [0.092, 0.004, C.red]
  ] as const)
    for (let i = 1; i < 7; i++) {
      const at = (n: number): Vec => [
        x + Math.cos((n / 8) * Math.PI * 2 + 0.3927) * r,
        y + Math.sin((n / 8) * Math.PI * 2 + 0.3927) * r,
        z + lift
      ]
      s.tri(at(0), at(i), at(i + 1), c)
      if (!lift) s.tri(at(0), at(i + 1), at(i), '#9aa1ab')
    }
  write(s, 0, x, y, z + 0.004, 'STOP', 0.05, C.white, {lift: 0.003, fit: 0.15, bold: 1.3})
}

/** Skrzynka, z której wystaje rogatka */
function naped(s: Shape): void {
  s.bevel(POST_X, 0, POST_Z, 0.15, BARRIER_HEIGHT + 0.07, 0.13, '#e8e3d7', {r: 0.02, top: C.red})
  s.box(POST_X, 0, POST_Z, 0.19, 0.04, 0.17, C.concreteDark)
  decal(s, 0, POST_X, 0.13, POST_Z + 0.065, 0.09, 0.14, '#cfc9bb', 0, 0.003)
  decal(s, 0, POST_X + 0.025, 0.13, POST_Z + 0.065, 0.014, 0.03, C.black, 0, 0.005)
  decal(s, 1, POST_X + 0.075, 0.24, POST_Z, 0.06, 0.06, C.yellow, 0, 0.003)
}

/** Jeden komplet przy drodze, przodem do kierowcy jadącego od +Z. Na szerokiej drodze podpórkę i linię ma już sama jezdnia. */
function guard(category: CrossingCategory, sign: boolean, szeroka = false, linia = !szeroka): Shape {
  const s = new Shape().look({season: 'odsniezany'})
  const [x, z] = [MAST_X, MAST_Z]
  s.cylinder(x, 0, z, 0.06, 0.05, C.concrete, {sides: 6, r2: 0.05})
  for (let i = 0; i < 5; i++) s.cylinder(x, 0.05 + i * 0.19, z, 0.024, 0.19, i % 2 ? C.white : C.red, {sides: 6})
  cross(s, x, 0.86, z + 0.035, 0.21)
  if (category === 'D') {
    stopSign(s, x, 0.52, z + 0.03)
    // Lustro dla tych, którzy wolą nie wysiadać
    s.lathe(
      x,
      1.02,
      z,
      [
        [0, 0],
        [0.012, 0.01],
        [0, 0.05]
      ],
      C.steelDark,
      5
    )
  } else {
    // Skrzynka z dwiema lampami w daszkach
    s.bevel(x, 0.5, z + 0.03, 0.31, 0.17, 0.045, C.black, {r: 0.02, bottom: true})
    s.box(x, 0.49, z + 0.025, 0.33, 0.19, 0.012, '#f0ede4', {bottom: true})
    for (const [lx, ly, lz] of LAMPS) {
      s.look({season: 'czysty', gloss: 0.6})
      s.barrel(lx, ly, lz - 0.012, 0.052, 0.02, '#4a1719', {along: 'z', sides: 9, cap: '#6b1c1c'})
      s.look({season: 'odsniezany', gloss: 0})
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI
        const b = ((i + 1) / 4) * Math.PI
        const p = (t: number, d: number): Vec => [lx + Math.cos(t) * 0.06, ly + Math.sin(t) * 0.06, lz + d]
        s.quad(p(a, -0.02), p(a, 0.05), p(b, 0.05), p(b, -0.02), '#2f323b').quad(
          p(b, -0.02),
          p(b, 0.05),
          p(a, 0.05),
          p(a, -0.02),
          '#17181d'
        )
      }
    }
  }
  if (BARRIERS[category].length) {
    // Napęd rogatki
    naped(s)
    if (!szeroka) {
      s.box(-0.36, 0, POST_Z, 0.03, 0.27, 0.03, category === 'A' ? C.steelDark : C.white)
      if (category === 'A') s.box(-0.36, 0.27, POST_Z, 0.05, 0.03, 0.07, C.steelDark, {bottom: true})
    }
  }
  if (category === 'A') {
    // Megafon, przez który dróżnik mówi, co myśli o kierowcach
    s.add(
      turned(
        new Shape().look({season: 'odsniezany'}).cylinder(0, 0, 0, 0.018, 0.09, '#8d97a5', {r2: 0.055, sides: 7, top: '#3b404a'}),
        Math.PI / 2.3
      ),
      x + 0.02,
      1.02,
      z
    )
  }
  if (sign) {
    const y = category === 'D' || category === 'C' ? 0.33 : 0.4
    s.box(x + 0.015, y - 0.065, z + 0.04, 0.33, 0.13, 0.016, '#d5b11f', {bottom: true})
    decal(s, 0, x + 0.015, y, z + 0.048, 0.31, 0.112, C.yellow, 0, 0.002)
    write(s, 0, x + 0.015, y + 0.022, z + 0.05, 'WYŁAM', 0.038, C.black, {lift: 0.003, bold: 1.3})
    write(s, 0, x + 0.015, y - 0.028, z + 0.05, 'MNIE!', 0.038, C.red, {lift: 0.003, bold: 1.3})
  }
  // Pas zatrzymania na prawym pasie
  if (linia) flat(s, 0.15, 0.047, POST_Z + 0.12, 0.27, 0.035, '#efebe0')
  return s.look()
}

const brzegi = new Map<string, Shape>()
/** Przejazd przez szeroką drogę ma po komplecie przy każdej krawędzi jezdni; `slupek` w (0, 0), przodem do +Z */
export function przyKrawedzi(category: CrossingCategory, sign: boolean): Shape {
  const key = `${category}${sign ? 1 : 0}`
  let s = brzegi.get(key)
  if (!s) brzegi.set(key, (s = new Shape().add(guard(category, sign, true), -POST_X, 0, -POST_Z)))
  return s
}
/** Druga rogatka przy tej samej krawędzi: zamyka zjazd z torów, więc nie ma przy niej świateł */
export function samNaped(): Shape {
  let s = brzegi.get('naped')
  if (s) return s
  const n = new Shape().look({season: 'odsniezany'})
  naped(n)
  brzegi.set('naped', (s = new Shape().add(n.look(), -POST_X, 0, -POST_Z)))
  return s
}
/** Lampy i dzwon kompletu przy krawędzi, licząc od słupka rogatki */
export const LAMPY_KRAWEDZI: readonly Vec[] = LAMPS.map(([x, y, z]) => [x - POST_X, y, z - POST_Z] as const)
export const DZWON_KRAWEDZI: Vec = [MAST_X - POST_X, 1.12, MAST_Z - POST_Z]

const flower = (s: Shape, x: number, z: number, h: number, color: string): void => {
  s.look({season: 'trawa', sway: 0.25})
  stick(s, [x, 0, z], [x + 0.006, h, z], 0.006, '#5f8a3a')
  s.tri([x - 0.03, h * 0.45, z], [x, h * 0.38, z + 0.012], [x, h * 0.5, z - 0.012], '#6f9a42')
  s.look({season: 'czysty', sway: 0.25}).ico(x + 0.006, h, z, 0.026, [color, shade(color, 1.12)], {squash: 0.7, seed: Math.round(x * 90)})
  s.look({season: 'odsniezany', sway: 0})
}

const huts = new Map<number, Shape>()
/** Budka dróżnika z ogródkiem, na jedno pole. Frontem do toru w stronę -Z. */
export function crossingHut(variant: number): Shape {
  const v = variant % 4
  const known = huts.get(v)
  if (known) return known
  const s = new Shape()
  const random = sequence(hash(v, 8, 15))
  const wall = ['#e9c98a', '#b9674c', '#dfe3d2', '#a9c0b2'][v]!
  const tiles = ['#a34a38', '#5b4a4c', '#8f3f34', '#4e6b62'][v]!
  s.box(0.05, -0.3, 0, 0.62, 0.34, 0.5, '#a39c91', {top: '#b8b1a5'})
  s.bevel(0.05, 0.04, 0, 0.5, 0.5, 0.4, wall, {r: 0.02})
  s.box(0.05, 0.04, 0, 0.53, 0.07, 0.43, shade(wall, 0.72))
  for (const k of [-0.24, 0.24]) s.box(0.05 + k, 0.1, 0.19, 0.05, 0.44, 0.04, '#f6efdf')
  hip(s, 0.05, 0.54, 0, 0.72, 0.24, 0.62, tiles, 0.22, 0.025)
  s.box(0.2, 0.62, 0.05, 0.09, 0.24, 0.09, '#8d3f30', {top: '#2a2628'})
  s.box(0.2, 0.86, 0.05, 0.115, 0.025, 0.115, '#c9bdac', {bottom: true})
  // Okno na tor: firanka, pelargonie i wieczna lampka
  for (const [side, px, pz] of [
    [2, 0.05, -0.2],
    [3, -0.2, 0],
    [1, 0.3, 0]
  ] as const) {
    decal(s, side, px, 0.33, pz, 0.25, 0.21, '#f6efdf', 0, 0.004)
    decal(s, side, px, 0.33, pz, 0.21, 0.17, '#7d5a3c', 1, 0.008)
    const o = side === 2 ? ([0, -1] as const) : side === 1 ? ([1, 0] as const) : ([-1, 0] as const)
    const t = side === 2 ? ([1, 0] as const) : ([0, 1] as const)
    for (const k of [-1, 1]) {
      const p = (a: number, y: number): Vec => [px + t[0] * a + o[0] * 0.011, y, pz + t[1] * a + o[1] * 0.011]
      // Firanka upięta na boki
      const list: Vec[] = [p(k * 0.1, 0.41), p(k * 0.005, 0.41), p(k * 0.075, 0.33), p(k * 0.09, 0.25)]
      const front = side === 2 ? k > 0 : side === 1 ? k > 0 : k < 0
      for (let i = 1; i < 3; i++) {
        if (front) s.tri(list[0]!, list[i]!, list[i + 1]!, '#fbf6ea')
        else s.tri(list[0]!, list[i + 1]!, list[i]!, '#fbf6ea')
      }
    }
    if (side !== 1) {
      s.box(px + o[0] * 0.035, 0.18, pz + o[1] * 0.035, side === 2 ? 0.24 : 0.05, 0.045, side === 2 ? 0.05 : 0.24, C.woodDark, {
        bottom: true
      })
      for (let i = 0; i < 5; i++) {
        const a = -0.09 + i * 0.045
        s.look({season: 'czysty'})
          .ico(px + t[0] * a + o[0] * 0.035, 0.24, pz + t[1] * a + o[1] * 0.035, 0.024, i % 2 ? '#e8508a' : '#d8322a', {seed: i})
          .look()
      }
    }
  }
  decal(s, 0, 0.12, 0.27, 0.2, 0.15, 0.36, '#f6efdf', 0, 0.004)
  decal(s, 0, 0.12, 0.265, 0.2, 0.12, 0.34, '#4e7a5f', 0, 0.008)
  s.ico(0.165, 0.26, 0.215, 0.011, C.gold, {seed: 1})
  s.box(0.12, 0.02, 0.26, 0.2, 0.04, 0.1, '#b8b1a5')
  s.box(-0.09, 0.44, 0.205, 0.17, 0.05, 0.012, C.navy, {bottom: true})
  write(s, 0, -0.09, 0.465, 0.211, 'POST. 7', 0.03, C.white, {lift: 0.002, fit: 0.14})
  // Miotła, wiadro i kot, który tu naprawdę rządzi
  stick(s, [-0.17, 0.04, 0.25], [-0.13, 0.36, 0.215], 0.007, C.wood)
  s.cylinder(-0.175, 0.03, 0.252, 0.035, 0.075, '#d8b45f', {r2: 0.012, sides: 6})
  s.cylinder(-0.24, 0.0, 0.3, 0.035, 0.07, '#8d97a5', {r2: 0.045, sides: 7, top: '#6fb6cc'})
  s.look({season: 'czysty'})
  const fur = ['#3a363d', '#e39a4a', '#f3efe6', '#8d8a90'][v]!
  s.ico(0.02, 0.78, 0, 0.05, [fur, shade(fur, 1.12)], {squash: 0.85, seed: 2})
  s.ico(-0.045, 0.825, 0, 0.032, fur, {seed: 3})
  for (const k of [-0.018, 0.018]) s.cylinder(-0.045, 0.845, k, 0.011, 0.026, fur, {r2: 0, sides: 4})
  stick(s, [0.06, 0.78, 0], [0.12, 0.85, 0.02], 0.01, fur)
  s.look()
  // Ogródek za sztachetami
  for (let i = 0; i < 9; i++)
    flower(
      s,
      -0.4 + random() * 0.14,
      -0.38 + i * 0.095,
      0.16 + random() * 0.2,
      ['#f6c915', '#e8508a', '#f4f1e8', '#8a5fc0', '#e0502c'][i % 5]!
    )
  for (let i = 0; i < 4; i++) {
    const x = -0.12 + i * 0.13
    s.look({season: 'trawa'}).ico(x, 0.02, 0.4, 0.045, ['#7da24a', '#94b95c'], {seed: i, squash: 0.8, jag: 0.2}).look()
  }
  s.look({season: 'odsniezany'})
  for (let i = 0; i < 9; i++) {
    const z = -0.44 + i * 0.11
    s.box(-0.475, 0, z, 0.016, 0.16, 0.045, C.white)
    s.gable(-0.475, 0.16, z, 0.016, 0.025, 0.045, C.white, {along: 'x'})
  }
  for (const y of [0.05, 0.11]) s.box(-0.466, y, 0, 0.012, 0.018, 0.92, C.white, {bottom: true})
  for (let i = 0; i < 6; i++) s.box(-0.42 + i * 0.11, 0, 0.475, 0.045, 0.16, 0.016, C.white)
  for (const y of [0.05, 0.11]) s.box(-0.14, y, 0.466, 0.64, 0.018, 0.012, C.white, {bottom: true})
  // Ławeczka, z której wszystko widać
  s.box(0.41, 0.09, -0.1, 0.09, 0.02, 0.26, C.wood, {bottom: true})
  for (const z of [-0.2, 0]) s.box(0.41, 0, z, 0.06, 0.09, 0.02, C.steelDark)
  huts.set(v, s.look())
  return s
}

let warning: Shape | null = null
/** Znak ostrzegawczy i słupek z ukośnymi paskami, licem do kierowcy jadącego od +Z */
export function approachSign(gates: boolean): Shape {
  if (warning && !gates) return warning
  const s = new Shape().look({season: 'odsniezany'})
  stick(s, [0, 0, 0], [0, 0.68, 0], 0.012, C.steel)
  s.box(0, 0.12, 0.015, 0.075, 0.26, 0.012, C.white, {bottom: true})
  for (let i = 0; i < 3; i++)
    s.quad(
      [-0.034, 0.15 + i * 0.075, 0.023],
      [0.034, 0.175 + i * 0.075, 0.023],
      [0.034, 0.21 + i * 0.075, 0.023],
      [-0.034, 0.185 + i * 0.075, 0.023],
      C.red
    )
  for (const [r, z, c] of [
    [0.15, 0.014, C.red],
    [0.108, 0.018, '#f6d84a']
  ] as const) {
    s.tri([-r * 0.9, 0.7 - r * 0.5, z], [r * 0.9, 0.7 - r * 0.5, z], [0, 0.7 + r, z], c)
    if (c === C.red) s.tri([r * 0.9, 0.7 - r * 0.5, z - 0.006], [-r * 0.9, 0.7 - r * 0.5, z - 0.006], [0, 0.7 + r, z - 0.006], '#8d97a5')
  }
  // Płotek albo parowóz, jak w kodeksie
  if (gates) {
    for (const x of [-0.032, 0, 0.032]) decal(s, 0, x, 0.69, 0.018, 0.013, 0.055, C.black, 0, 0.002)
    for (const y of [0.68, 0.7]) decal(s, 0, 0, y, 0.018, 0.085, 0.009, C.black, 0, 0.003)
  } else {
    decal(s, 0, 0.006, 0.682, 0.018, 0.075, 0.03, C.black, 0, 0.002)
    decal(s, 0, -0.018, 0.706, 0.018, 0.028, 0.03, C.black, 0, 0.002)
    decal(s, 0, 0.03, 0.706, 0.018, 0.011, 0.03, C.black, 0, 0.002)
    for (const x of [-0.02, 0.006, 0.03]) decal(s, 0, x, 0.662, 0.018, 0.015, 0.013, C.black, 0, 0.002)
  }
  s.look()
  if (!gates) warning = s
  return s
}

const RAMP_TOP = 1.27
const RAMP_END = 1.46
const RAMP: readonly (readonly [number, number])[] = [
  [-RAMP_END, 0.045],
  [-1.2, 0.27],
  [-0.96, 0.63],
  [-0.68, 1.02],
  [-0.44, RAMP_TOP],
  [0.44, RAMP_TOP],
  [0.68, 1.02],
  [0.96, 0.63],
  [1.2, 0.27],
  [RAMP_END, 0.045]
]
/** Przy torze na ukos przyczółki muszą stać dalej od osi, żeby ściana nie weszła w skrajnię */
export const SKEW = {gates: 0.6, ramp: 0.48} as const

/**
 * Czy tor o tych kierunkach wchodzi w to, co stoi przy drodze obróconej o `turn`. Szlabany są tylko po prawej stronie
 * kierowcy, więc wadzi im jeden skos, a mury wiaduktu stoją po obu stronach jezdni i trafia w nie każdy.
 */
export const wchodziWPobocze = (tor: readonly Dir[], turn: number, mury: boolean): boolean =>
  tor.some(r => {
    const across = DX[r] * Math.cos(turn) - DY[r] * Math.sin(turn)
    const along = DX[r] * Math.sin(turn) + DY[r] * Math.cos(turn)
    return (mury ? Math.abs(across * along) : across * along) > 0.1
  })
const spread = (z: number, skew: boolean): number => (skew ? z + Math.sign(z) * SKEW.ramp : z)

/** Wysokość jezdni na wiadukcie w odległości `z` od osi toru */
export function rampHeight(z: number, skew = false): number {
  for (let i = 1; i < RAMP.length; i++) {
    const a = spread(RAMP[i - 1]![0], skew)
    const b = spread(RAMP[i]![0], skew)
    const [ya, yb] = [RAMP[i - 1]![1], RAMP[i]![1]]
    if (z >= a && z <= b) return ya + ((yb - ya) * (z - a)) / (b - a)
  }
  return 0
}

/** Wiadukt: jezdnia wspina się nad tor i schodzi w obrębie trzech pól wzdłuż Z */
function overpass(skew: boolean): Shape {
  const s = new Shape()
  const abut = spread(0.44, skew)
  const half = 0.47
  const under = RAMP_TOP - 0.12
  const stone = ['#b9b2a6', '#aea79b', '#c2bbaf']
  for (let i = 1; i < RAMP.length; i++) {
    const [z0, y0] = [spread(RAMP[i - 1]![0], skew), RAMP[i - 1]![1]]
    const [z1, y1] = [spread(RAMP[i]![0], skew), RAMP[i]![1]]
    const middle = i === 5
    s.look({season: 'odsniezany'})
    s.quad([-0.33, y1, z1], [0.33, y1, z1], [0.33, y0, z0], [-0.33, y0, z0], '#5d5f6b')
    // Przerywana linia i chodniki z krawężnikiem
    const at = (x: number, t: number, up: number): Vec => [x, y0 + (y1 - y0) * t + up, z0 + (z1 - z0) * t]
    s.quad(at(-0.013, 0.75, 0.005), at(0.013, 0.75, 0.005), at(0.013, 0.25, 0.005), at(-0.013, 0.25, 0.005), '#f1ede2')
    for (const k of [-1, 1]) {
      const [a, b] = k > 0 ? [0.33, half] : [-half, -0.33]
      s.quad(at(a, 1, 0.03), at(b, 1, 0.03), at(b, 0, 0.03), at(a, 0, 0.03), '#c9c3b8')
      const e = k * 0.33
      if (k > 0) s.quad(at(e, 0, 0), at(e, 1, 0), at(e, 1, 0.03), at(e, 0, 0.03), '#a9a398')
      else s.quad(at(e, 1, 0), at(e, 0, 0), at(e, 0, 0.03), at(e, 1, 0.03), '#a9a398')
      s.look({season: 'zwykly'})
      const x = k * half
      const low = middle ? under : -0.3
      // Mur z kamiennych pasów
      const bands = middle ? 1 : 4
      for (let r = 0; r < bands; r++) {
        const y = (yy: number, t: number): number => low + ((yy - low) * t) / bands
        const a4: Vec = [x, y(y0 + 0.03, r), z0]
        const b4: Vec = [x, y(y1 + 0.03, r), z1]
        const c4: Vec = [x, y(y1 + 0.03, r + 1), z1]
        const d4: Vec = [x, y(y0 + 0.03, r + 1), z0]
        const color = middle ? '#8f8a82' : stone[(r + i) % 3]!
        if (k > 0) s.quad(b4, a4, d4, c4, color)
        else s.quad(a4, b4, c4, d4, color)
      }
      // Barierka: słupki i dwie rury w biało-czerwone odcinki
      s.look({season: 'odsniezany'})
      for (const t of [0.15, 0.65]) {
        const p = at(x - k * 0.015, t, 0.03)
        s.box(p[0], p[1], p[2], 0.018, 0.17, 0.018, C.steelDark)
      }
      for (const [up, r] of [
        [0.105, 0.007],
        [0.2, 0.012]
      ] as const)
        stick(s, at(x - k * 0.015, 0, up), at(x - k * 0.015, 1, up), r, i % 2 ? C.white : C.red)
    }
  }
  s.look({season: 'zwykly'})
  // Dźwigary pod jezdnią
  for (const x of [-0.36, -0.12, 0.12, 0.36]) s.box(x, under, 0, 0.05, 0.1, abut * 2, '#6f7a86', {bottom: true})
  s.quad([-half, under + 0.09, -abut], [half, under + 0.09, -abut], [half, under + 0.09, abut], [-half, under + 0.09, abut], C.concreteDark)
  for (const k of [-1, 1]) {
    const z = k * abut
    // Ściana przyczółka, na której młodzież wyraziła opinię
    if (k > 0) s.quad([-half, -0.3, z], [-half, under + 0.1, z], [half, under + 0.1, z], [half, -0.3, z], '#a8a196')
    else s.quad([half, -0.3, z], [half, under + 0.1, z], [-half, under + 0.1, z], [-half, -0.3, z], '#a8a196')
    s.box(0, under - 0.04, k * (abut + 0.02), half * 2 + 0.06, 0.07, 0.1, '#cfc8bb', {bottom: true})
    write(s, k > 0 ? 2 : 0, 0, 0.55, z - k * 0.001, k > 0 ? 'GÓRĄ NASI' : 'TU BYŁ TOR', 0.15, k > 0 ? '#3f7fb5' : '#c4452f', {
      fit: 0.8,
      bold: 1.4
    })
    for (const x of [-half, half]) {
      // Tablica skrajni i latarnia na krawędzi
      s.box(x, under - 0.02, k * (abut + 0.01), 0.02, 0.14, 0.12, C.yellow, {bottom: true})
      stick(s, [x * 0.97, RAMP_TOP, k * 0.36], [x * 0.97, RAMP_TOP + 0.56, k * 0.36], 0.012, C.steelDark)
      s.as({neon: 0.9}, q => q.box(x * 0.9, RAMP_TOP + 0.54, k * 0.36, 0.09, 0.03, 0.045, '#ffe2a3', {bottom: true}))
      s.box(x * 0.9, RAMP_TOP + 0.57, k * 0.36, 0.11, 0.015, 0.06, C.steelDark, {bottom: true})
    }
  }
  // Bluszcz na murze
  s.look({season: 'lisc', hue: 24})
  const random = sequence(5)
  for (let i = 0; i < 46; i++) {
    const z = spread(0.6 + random() * 0.36, skew)
    const top = rampHeight(z, skew)
    const y = top - random() * random() * top
    const k = random() < 0.5 ? 1 : -1
    const r = 0.028 + random() * 0.022
    const c = ['#4c7a3a', '#5f8f42', '#74a04a'][i % 3]!
    const x = k * (half + 0.008 + random() * 0.012)
    const list: Vec[] = [
      [x, y - r, z],
      [x + k * 0.01, y, z - k * r],
      [x, y + r, z],
      [x + k * 0.01, y, z + k * r]
    ]
    s.quad(list[0]!, list[1]!, list[2]!, list[3]!, c)
  }
  return s.look()
}

const crossings = new Map<string, Shape>()

/** Stałe części przejazdu: tor wzdłuż X, droga wzdłuż Z. Płyty między szynami rysuje tor, a `linia` to pas zatrzymania zwykłej drogi. */
export function crossingShape(
  category: CrossingCategory,
  sign: boolean,
  skew = false,
  linia = true,
  /** Komplet stoi tylko od strony +Z (1) albo -Z (-1), gdy z drugiej jest następny tor tego samego przejazdu */
  strona: 1 | 0 | -1 = 0
): Shape {
  const key = `${category}${sign && category !== 'W' ? 1 : 0}${skew ? 's' : ''}${linia ? '' : 'b'}${strona}`
  let s = crossings.get(key)
  if (s) return s
  s = new Shape()
  if (category === 'W') s = overpass(skew)
  else {
    const one = guard(category, sign, false, linia)
    const away = skew ? SKEW.gates : 0
    if (strona >= 0) s.add(one, 0, 0, away)
    if (strona <= 0) s.add(one, 0, 0, -away, Math.PI)
    // Kałuża, w którą każdy musi wjechać
    s.look({season: 'odsniezany', gloss: 1})
    for (let i = 1; i < 7 && strona >= 0; i++) {
      const at = (n: number): Vec => {
        const a = (n / 8) * Math.PI * 2
        const r = 0.1 + ((hash(n, 3, 7) & 7) / 7) * 0.04
        return [-0.17 + Math.cos(a) * r * 0.8, 0.0465, 0.43 + away - Math.sin(a) * r * 0.75]
      }
      s.tri(at(0), at(i), at(i + 1), '#6d8ea3')
    }
    s.look()
  }
  crossings.set(key, s)
  return s
}

const arms = new Map<string, Shape>()

/** Ramię rogatki od osi obrotu wzdłuż +X. Złamane trzyma się na jednej drzazdze. */
export function barrierArm(length: number, broken = false): Shape {
  const key = `${length.toFixed(3)}${broken ? 'x' : ''}`
  let s = arms.get(key)
  if (s) return s
  s = new Shape().look({season: 'odsniezany'})
  const n = Math.max(3, Math.round(length / 0.115))
  const step = length / n
  const cut = broken ? Math.ceil(n / 2) : n
  // Przeciwwaga z żeliwa
  s.box(-0.1, -0.045, 0, 0.16, 0.05, 0.03, C.steelDark, {bottom: true})
  s.bevel(-0.16, -0.075, 0, 0.09, 0.12, 0.09, '#4a505b', {r: 0.015, bottom: true})
  s.barrel(0, 0, 0, 0.045, 0.1, C.steel, {along: 'z', sides: 8, cap: '#c3c9d2'})
  const bar = (to: Shape, from: number, count: number, first: number): void => {
    for (let i = 0; i < count; i++) {
      const thin = 1 - ((first + i) / n) * 0.35
      to.box(from + step * (i + 0.5), -0.024 * thin, 0, step, 0.048 * thin, 0.026, (first + i) % 2 ? C.white : C.red, {bottom: true})
    }
  }
  bar(s, 0, cut, 0)
  if (!broken) {
    // Wiszące pręty, żeby nikt nie przechodził pod spodem. Przechodzą obok.
    if (length > 0.6) {
      const pretow = Math.floor((length - 0.14) / 0.11)
      for (let i = 0; i < pretow; i++) stick(s, [0.16 + i * 0.11, -0.02, 0], [0.16 + i * 0.11, -0.16, 0], 0.005, i % 2 ? C.red : C.white)
      stick(s, [0.14, -0.16, 0], [0.18 + (pretow - 1) * 0.11, -0.16, 0], 0.005, '#c9c3b8')
    }
    s.look({neon: 0.8})
    s.box(length - 0.03, 0.02, 0, 0.03, 0.028, 0.034, '#ff4a35', {bottom: true})
    s.box(length * 0.5, 0.022, 0, 0.03, 0.028, 0.034, '#ff4a35', {bottom: true})
    decal(s, 1, length, 0, 0, 0.022, 0.03, '#ff5a45')
    s.look()
  } else {
    const rest = new Shape().look({season: 'odsniezany'})
    bar(rest, 0, n - cut, cut)
    for (const [y, z] of [
      [0.03, 0.01],
      [-0.012, -0.01],
      [0.01, 0]
    ] as const)
      s.tri([step * cut - 0.01, y - 0.012, z], [step * cut - 0.01, y + 0.012, z], [step * cut + 0.06, y + 0.012, z * 2], C.woodLight).tri(
        [step * cut - 0.01, y + 0.012, z],
        [step * cut - 0.01, y - 0.012, z],
        [step * cut + 0.06, y + 0.012, z * 2],
        '#e6c48c'
      )
    const hang = Math.asin(Math.min(0.9, (BARRIER_HEIGHT - 0.09) / (step * (n - cut))))
    s.add(turned(rest, 0, 0, -hang), step * cut + 0.01, -0.02, 0)
    s.look()
  }
  arms.set(key, s)
  return s
}

let gong: Shape | null = null
/** Dzwon ostrzegawczy, oś kołysania na y = 0 */
export function bell(): Shape {
  if (gong) return gong
  const s = new Shape().look({season: 'odsniezany', gloss: 0.7})
  s.lathe(
    0,
    -0.075,
    0,
    [
      [0.062, 0],
      [0.05, 0.02],
      [0.036, 0.055],
      [0, 0.075]
    ],
    ['#e0a92e', '#c98f22', '#e0a92e'],
    8
  )
  s.lathe(
    0,
    -0.09,
    0,
    [
      [0, 0],
      [0.016, 0.01],
      [0, 0.026]
    ],
    '#4d5566',
    5
  )
  s.look({season: 'odsniezany', gloss: 0}).box(0, 0, 0, 0.09, 0.02, 0.03, C.steelDark, {bottom: true})
  return (gong = s)
}

// --- Ten, co utknął ---

const drivers = new Map<number, Shape>()
/** Zakłopotany kierowca wystający przez szyberdach: głowa, łapki i czapka. Patrzy w stronę +X. */
export function driver(variant: number): Shape {
  const v = variant % 5
  const known = drivers.get(v)
  if (known) return known
  const s = new Shape().look({season: 'czysty'})
  const fur = ['#d9a066', '#9a8f8a', '#e9d8bd', '#c97b52', '#7d6a5c'][v]!
  const shirt = ['#3f7fb5', '#c4452f', '#5f8f42', '#e0a92e', '#7a4aa0'][v]!
  s.cylinder(0, -0.02, 0, 0.062, 0.075, shirt, {r2: 0.045, sides: 7})
  s.ico(0, 0.115, 0, 0.078, [fur, shade(fur, 1.06), shade(fur, 0.95)], {seed: v, squash: 0.92, detail: 1})
  s.ico(0.062, 0.095, 0, 0.034, shade(fur, 1.25), {seed: 3, squash: 0.75})
  s.ico(0.096, 0.108, 0, 0.012, '#3a2a28', {seed: 1})
  for (const k of [-1, 1]) {
    s.ico(-0.005, 0.185, k * 0.052, 0.024, fur, {seed: 2})
    // Oczy wielkie ze strachu
    s.ico(0.058, 0.138, k * 0.03, 0.023, '#ffffff', {seed: 4})
    s.ico(0.078, 0.138, k * 0.03, 0.01, '#1d1b22', {seed: 5})
    beam(s, [0.05, 0.176, k * 0.012], [0.05, 0.19, k * 0.05], 0.01, 0.01, shade(fur, 0.5))
  }
  decal(s, 1, 0.094, 0.078, 0, 0.02, 0.012, '#7a2c2c', 0, 0.003)
  if (v % 2 === 0) {
    const hat = ['#8a6238', '', '#4d5566', '', '#a33f34'][v]!
    s.cylinder(-0.01, 0.17, 0, 0.074, 0.035, hat, {r2: 0.05, sides: 8})
    s.box(0.065, 0.17, 0, 0.055, 0.012, 0.085, shade(hat, 0.8), {bottom: true})
  }
  drivers.set(v, s.look())
  return s
}

let pawShape: Shape | null = null
/** Machająca łapka; oś w ramieniu, y = 0 */
export function paw(): Shape {
  if (pawShape) return pawShape
  const s = new Shape().look({season: 'czysty'})
  stick(s, [0, 0, 0], [0, 0.1, 0], 0.017, '#d9a066')
  s.ico(0, 0.115, 0, 0.028, '#e9d8bd', {seed: 2})
  return (pawShape = s.look())
}

export type Debris = 'kolo' | 'zderzak' | 'kolpak' | 'lusterko' | 'kapelusz' | 'rogatka' | 'parasol'
const junk = new Map<Debris, Shape>()
/** Części, które lecą każda w swoją stronę */
export function debris(kind: Debris): Shape {
  const known = junk.get(kind)
  if (known) return known
  const s = new Shape().look({season: 'czysty'})
  if (kind === 'kolo') {
    s.barrel(0, 0, 0, 0.055, 0.045, '#2a2b32', {along: 'z', sides: 9})
    s.barrel(0, 0, 0, 0.03, 0.05, '#c3c9d2', {along: 'z', sides: 6})
  } else if (kind === 'zderzak') s.look({gloss: 0.7}).bevel(0, 0, 0, 0.03, 0.045, 0.27, '#c3c9d2', {r: 0.012, bottom: true})
  else if (kind === 'kolpak') s.look({gloss: 0.8}).barrel(0, 0, 0, 0.036, 0.012, '#d9dee5', {along: 'z', sides: 8})
  else if (kind === 'lusterko') {
    s.box(0, 0, 0, 0.02, 0.04, 0.06, '#c4452f', {bottom: true})
    s.look({gloss: 1})
    decal(s, 1, 0.01, 0.02, 0, 0.045, 0.028, '#a9dbe8', 0, 0.002)
  } else if (kind === 'rogatka') {
    for (let i = 0; i < 4; i++) s.box(-0.17 + i * 0.115, -0.02, 0, 0.115, 0.042, 0.026, i % 2 ? C.white : C.red, {bottom: true})
    s.tri([0.23, -0.018, 0], [0.29, 0.012, 0.004], [0.23, 0.02, 0], C.woodLight).tri(
      [0.23, 0.02, 0],
      [0.29, 0.012, 0.004],
      [0.23, -0.018, 0],
      C.woodLight
    )
  } else if (kind === 'parasol') {
    // Kierowca wraca na ziemię powoli i z godnością
    s.add(driver(2))
    stick(s, [0.05, 0.06, 0.09], [0.05, 0.42, 0.06], 0.008, C.woodDark)
    s.add(paw(), 0.04, 0.05, 0.06, 0.3)
    s.lathe(
      0.05,
      0.36,
      0.06,
      [
        [0.27, 0],
        [0.2, 0.075],
        [0.1, 0.12],
        [0, 0.135]
      ],
      ['#d8322a', '#f7f5ee'],
      8
    )
    for (let i = 0; i < 8; i++) {
      const [a, b] = [(i / 8) * Math.PI * 2, ((i + 1) / 8) * Math.PI * 2]
      s.tri(
        [0.05, 0.42, 0.06],
        [0.05 + Math.cos(a) * 0.27, 0.36, 0.06 - Math.sin(a) * 0.27],
        [0.05 + Math.cos(b) * 0.27, 0.36, 0.06 - Math.sin(b) * 0.27],
        i % 2 ? '#a3241f' : '#cfc9bb'
      )
    }
  } else {
    s.cylinder(0, 0, 0, 0.09, 0.012, '#8a6238', {sides: 9})
    s.cylinder(0, 0.01, 0, 0.052, 0.05, '#8a6238', {r2: 0.04, sides: 8})
    s.cylinder(0, 0.014, 0, 0.054, 0.014, '#3a2a28', {sides: 8})
  }
  junk.set(kind, s.look())
  return s
}

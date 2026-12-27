import type {CrossingCategory} from '../../../shared/protocol.ts'
import {Shape, type Vec} from '../kit.ts'
import {beam, C, decal, flat, stick, turned, walls} from './tools.ts'

// --- Most ---

const STEEL = '#3f7f78'

function makeBridge(length: number): Shape {
  const s = new Shape()
  const half = length / 2
  s.box(0, -0.07, 0, length, 0.07, 0.68, C.concreteDark, {top: '#a69a8c'})
  for (const z of [-0.34, 0.34]) {
    // Barierka jest niska, bo na łuku wagon wystaje poza prosty pomost
    s.box(0, 0, z, length, 0.05, 0.05, STEEL)
    beam(s, [-half, -0.33, z], [half, -0.33, z], 0.05, 0.05, STEEL)
    // Krzyżulce kończą się przed krawędzią, żeby nie wystawały na sąsiednie pole
    const reach = length - 0.05
    const n = length > 1.2 ? 3 : 2
    for (let i = 0; i < n; i++) {
      const w = reach / n
      const x = -reach / 2 + w * i
      beam(s, [x, -0.33, z], [x + w / 2, -0.07, z], 0.035, 0.035, STEEL)
      beam(s, [x + w / 2, -0.07, z], [x + w, -0.33, z], 0.035, 0.035, STEEL)
    }
  }
  s.box(0, -0.6, 0, 0.26, 0.3, 0.86, C.stone, {top: '#b5afba', taper: 0.86})
  return s
}
const BRIDGES = [makeBridge(1), makeBridge(1.42)] as const

/** Jedno pole mostu pod torem wzdłuż X, wierzch pomostu na y = 0 */
export const bridgeShape = (diagonal: boolean): Shape => BRIDGES[diagonal ? 1 : 0]

// --- Portal tunelu ---

function makePortal(): Shape {
  const s = new Shape()
  const front = -0.1
  const back = 0.06
  const HALF = 0.31
  const spring = 0.5
  const arch: [number, number][] = [[HALF, 0]]
  for (let i = 0; i <= 6; i++) {
    const a = (i / 6) * Math.PI
    arch.push([Math.cos(a) * HALF, spring + Math.sin(a) * 0.3])
  }
  arch.push([-HALF, 0])
  const wide = 0.52
  const high = 1.06
  // Lico to wstęga między łukiem a prostokątnym obrysem
  const rim = ([z, y]: [number, number]): [number, number] => {
    if (y < spring + 0.01) return [Math.sign(z) * wide, y]
    const k = Math.min(wide / Math.max(0.001, Math.abs(z)), (high - spring) / Math.max(0.001, y - spring))
    return [z * k, spring + (y - spring) * k]
  }
  for (let i = 0; i < arch.length - 1; i++) {
    const a = arch[i]!
    const b = arch[i + 1]!
    const A = rim(a)
    const B = rim(b)
    const at = (p: [number, number], x: number): Vec => [x, p[1], p[0]]
    s.quad(at(B, front), at(b, front), at(a, front), at(A, front), i % 2 ? C.stone : '#a8a1ae')
    s.quad(at(a, front), at(b, front), at(b, back), at(a, back), '#5d5666')
    // Obramowanie łuku z jaśniejszych klińców
    const grow = (p: [number, number]): [number, number] =>
      p[1] > spring - 0.01 ? [p[0] * 1.2, spring + (p[1] - spring) * 1.2] : [p[0] * 1.2, p[1]]
    s.quad(at(grow(b), front - 0.02), at(b, front - 0.02), at(a, front - 0.02), at(grow(a), front - 0.02), i % 2 ? '#d6cfc4' : '#c2b9b0')
    // Przyłbica: narożniki obrysu
    if (A[0] !== B[0] && A[1] !== B[1]) {
      const corner: [number, number] = [Math.sign(A[0] + B[0]) * wide, high]
      s.tri(at(B, front), at(A, front), at(corner, front), C.stone)
    }
  }
  // Ciemność w środku: pociąg w nią wjeżdża i znika
  s.quad([back - 0.02, 0, -HALF], [back - 0.02, 0, HALF], [back - 0.02, 0.8, HALF], [back - 0.02, 0.8, -HALF], '#17151d')
  s.quad([front, 0, wide], [back + 0.12, 0, wide], [back + 0.12, high, wide], [front, high, wide], '#877f90')
  s.quad([back + 0.12, 0, -wide], [front, 0, -wide], [front, high, -wide], [back + 0.12, high, -wide], '#877f90')
  for (const z of [-0.46, 0.46]) s.box(front - 0.02, 0, z, 0.14, 0.92, 0.16, '#a8a1ae', {top: '#c9c2cc'})
  s.box(0.02, high, 0, 0.3, 0.1, 1.12, '#c9c2cc', {top: '#7fb045'})
  s.box(front - 0.03, 0.78, 0, 0.1, 0.18, 0.13, '#e0d9cd', {taperZ: 1.25})
  return s
}
const PORTAL = makePortal()

/** Wjazd do tunelu: tor biegnie wzdłuż X w głąb góry, w stronę +X */
export const portalShape = (): Shape => PORTAL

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
    {x: POST_X, z: POST_Z, turn: Math.PI, length: 0.44},
    {x: -POST_X, z: -POST_Z, turn: 0, length: 0.44}
  ],
  A: [
    {x: POST_X, z: POST_Z, turn: Math.PI, length: 0.92},
    {x: -POST_X, z: -POST_Z, turn: 0, length: 0.92}
  ],
  W: []
}

const MAST_X = POST_X + 0.04
/** Lampy jednego kompletu od strony +Z; drugi komplet to ten sam, obrócony o pół obrotu */
const LAMPS: readonly Vec[] = [-0.065, 0.065].map(dx => [MAST_X + dx, 0.565, POST_Z + 0.11] as const)
const BOTH_SIDES: readonly Vec[] = [...LAMPS, ...LAMPS.map(([x, y, z]) => [-x, y, -z] as const)]

/** Środki czerwonych lamp, w tych samych współrzędnych co crossingShape */
export const CROSSING_LIGHTS: Record<CrossingCategory, readonly Vec[]> = {D: [], C: BOTH_SIDES, B: BOTH_SIDES, A: BOTH_SIDES, W: []}

/** Krzyż św. Andrzeja: białe ramiona z czerwonymi końcami, przodem do +Z */
function cross(s: Shape, x: number, y: number, z: number, r: number): void {
  for (const m of [-1, 1]) {
    const arm = new Shape().box(0, -0.028, 0, r * 2, 0.056, 0.02, C.white, {bottom: true})
    for (const k of [-1, 1])
      for (const face of [0, 2] as const) decal(arm, face, k * r * 0.76, 0, face ? -0.01 : 0.01, r * 0.48, 0.056, C.red, 0, 0.003)
    s.add(turned(arm, 0, 0, m * 0.62), x, y, z + m * 0.006)
  }
}

/** Jeden komplet przy drodze, przodem do kierowcy jadącego od +Z */
function guard(category: CrossingCategory, sign: boolean): Shape {
  const s = new Shape()
  const x = MAST_X
  for (let i = 0; i < 4; i++) walls(s, x, i * 0.2, POST_Z + 0.06, 0.045, 0.2, 0.045, i % 2 ? C.white : C.red)
  cross(s, x, 0.86, POST_Z + 0.09, 0.2)
  if (category !== 'D') {
    s.box(x, 0.5, POST_Z + 0.09, 0.26, 0.13, 0.04, C.steelDark)
    decal(s, 0, x, 0.565, POST_Z + 0.11, 0.25, 0.12, C.black, 0, 0.002)
    for (const lamp of LAMPS) decal(s, 0, ...lamp, 0.085, 0.085, '#ff4a35', 1)
  }
  if (BARRIERS[category].length) s.box(POST_X, 0, POST_Z, 0.12, BARRIER_HEIGHT + 0.06, 0.1, C.yellow, {top: C.black, taper: 0.85})
  if (sign) {
    const y = category === 'D' || category === 'C' ? 0.36 : 0.42
    s.box(x + 0.02, y - 0.09, POST_Z + 0.1, 0.3, 0.17, 0.02, C.steel)
    decal(s, 0, x + 0.02, y - 0.005, POST_Z + 0.11, 0.27, 0.14, C.yellow)
    decal(s, 0, x - 0.02, y + 0.025, POST_Z + 0.112, 0.15, 0.03, C.black)
    decal(s, 0, x + 0.02, y - 0.03, POST_Z + 0.112, 0.21, 0.03, C.red)
  }
  return s
}

/** Budka dróżnika z pelargoniami, pionowym zegarkiem i miotłą */
function hut(): Shape {
  const s = new Shape()
  walls(s, 0, 0, 0, 0.36, 0.42, 0.3, '#f0c878')
  s.box(0, 0, 0, 0.4, 0.05, 0.34, C.concrete)
  s.gable(0, 0.42, 0, 0.46, 0.2, 0.42, C.brick, {wall: '#f0c878'})
  s.box(0.1, 0.5, -0.06, 0.06, 0.18, 0.06, C.brickDark)
  decal(s, 0, -0.07, 0.24, 0.15, 0.14, 0.16, C.white)
  decal(s, 0, -0.07, 0.24, 0.15, 0.11, 0.13, C.glass, 1, 0.012)
  decal(s, 0, 0.1, 0.19, 0.15, 0.1, 0.3, C.green)
  decal(s, 1, 0.18, 0.25, 0, 0.13, 0.14, C.glass, 1)
  decal(s, 3, -0.18, 0.25, 0, 0.13, 0.14, C.glass, 1)
  s.box(-0.07, 0.11, 0.18, 0.18, 0.05, 0.05, C.woodDark, {top: C.leafDark})
  for (let i = 0; i < 4; i++) s.box(-0.13 + i * 0.04, 0.16, 0.18, 0.03, 0.035, 0.035, i % 2 ? '#ff6f8a' : C.red)
  return s
}

const RAMP_TOP = 1.27

/** Wiadukt: jezdnia wspina się nad tor i schodzi w obrębie trzech pól wzdłuż Z */
function overpass(): Shape {
  const s = new Shape()
  const half = 0.42
  const flatEnd = 0.42
  const end = 1.46
  const steps: [number, number][] = [
    [-end, 0.02],
    [-1.18, 0.3],
    [-0.72, 0.98],
    [-flatEnd, RAMP_TOP],
    [flatEnd, RAMP_TOP],
    [0.72, 0.98],
    [1.18, 0.3],
    [end, 0.02]
  ]
  for (let i = 1; i < steps.length; i++) {
    const [z0, y0] = steps[i - 1]!
    const [z1, y1] = steps[i]!
    const middle = i === 4
    s.quad([-half, y1, z1], [half, y1, z1], [half, y0, z0], [-half, y0, z0], C.asphalt)
    s.quad([-0.014, y1 + 0.006, z1], [0.014, y1 + 0.006, z1], [0.014, y0 + 0.006, z0], [-0.014, y0 + 0.006, z0], C.white)
    const low0 = middle ? RAMP_TOP - 0.11 : 0
    for (const k of [-1, 1]) {
      const x = k * half
      const a: Vec = [x, low0, z0]
      const b: Vec = [x, low0, z1]
      const c: Vec = [x, y1, z1]
      const d: Vec = [x, y0, z0]
      if (k > 0) s.quad(b, a, d, c, C.concrete)
      else s.quad(a, b, c, d, C.concrete)
      beam(s, [x + k * 0.02, y0 + 0.05, z0], [x + k * 0.02, y1 + 0.05, z1], 0.05, 0.12, i % 2 ? C.white : C.red)
    }
  }
  const under = RAMP_TOP - 0.11
  s.quad([-half, under, -flatEnd], [half, under, -flatEnd], [half, under, flatEnd], [-half, under, flatEnd], C.concreteDark)
  s.quad([-half, 0, flatEnd], [-half, under, flatEnd], [half, under, flatEnd], [half, 0, flatEnd], C.concreteDark)
  s.quad([half, 0, -flatEnd], [half, under, -flatEnd], [-half, under, -flatEnd], [-half, 0, -flatEnd], C.concreteDark)
  return s
}

const crossings = new Map<string, Shape>()

/** Stałe części przejazdu: tor wzdłuż X, droga wzdłuż Z */
export function crossingShape(category: CrossingCategory, sign: boolean): Shape {
  const key = `${category}${sign && category !== 'W' ? 1 : 0}`
  let s = crossings.get(key)
  if (s) return s
  s = new Shape()
  if (category === 'W') s = overpass()
  else {
    // Płyty między szynami, żeby auto miało po czym przejechać
    for (const x of [-0.24, 0.24]) flat(s, x, 0.062, 0, 0.4, 0.2, x < 0 ? '#8c8791' : '#817c87')
    const one = guard(category, sign)
    s.add(one).add(one, 0, 0, 0, Math.PI)
    if (category === 'A') s.add(hut(), -0.74, 0, 0.6)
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
  s = new Shape()
  const n = Math.max(3, Math.round(length / 0.11))
  const step = length / n
  const cut = broken ? Math.ceil(n / 2) : n
  s.box(-0.09, -0.05, 0, 0.1, 0.1, 0.08, C.steelDark, {bottom: true})
  for (let i = 0; i < cut; i++) s.box(step * (i + 0.5), -0.022, 0, step, 0.044, 0.035, i % 2 ? C.white : C.red, {bottom: true})
  if (broken) {
    const rest = new Shape()
    for (let i = cut; i < n; i++) rest.box(step * (i - cut + 0.5), -0.022, 0, step, 0.044, 0.035, i % 2 ? C.white : C.red, {bottom: true})
    stick(s, [step * cut - 0.01, 0.02, 0], [step * cut + 0.05, 0.06, 0.02], 0.012, C.woodLight)
    stick(s, [step * cut - 0.01, -0.01, 0], [step * cut + 0.05, 0.0, -0.02], 0.01, C.woodLight)
    const hang = Math.asin(Math.min(0.9, (BARRIER_HEIGHT - 0.08) / (step * (n - cut))))
    s.add(turned(rest, 0, 0, -hang), step * cut + 0.01, -0.02, 0)
  } else decal(s, 1, length, 0, 0, 0.035, 0.044, '#ff5a45', 1)
  arms.set(key, s)
  return s
}

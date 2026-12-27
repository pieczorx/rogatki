import {hash, sequence} from '../../../shared/random.ts'
import {Shape, shade, type Vec} from '../kit.ts'
import {write} from './napisy.ts'
import {BED, pebble} from './rails.ts'
import {beam, C, decal, disc, stick} from './tools.ts'

// Mosty w kawałkach po jednym polu. X wzdłuż toru, y = 0 to podtorze, tafla wody jest na WATER.

export type BridgeKind = 'kamienny' | 'kratownica' | 'luki' | 'filary'
const WATER = -0.34
const DEEP = -1.1
/** Szerokość pomostu od osi toru */
const HALF = 0.5
/** Górny pas kratownicy: pod nim musi się zmieścić drut i lina nośna */
const HIGH = 1.42

const STONE = ['#b5aa9b', '#a99e90', '#beb4a5', '#a2978b', '#b0a698'] as const
export const STEELS = ['#4f8076', '#9a5547', '#5d7391'] as const

const pickStone = (random: () => number): string => STONE[Math.floor(random() * STONE.length)]!

/** Ława tłucznia na pomoście */
function deckTop(s: Shape, length: number, half: number, seed: number): void {
  const random = sequence(hash(seed, 4, 4))
  const n = Math.round(length / 0.25)
  s.look({season: 'odsniezany'})
  for (let i = 0; i < n; i++) {
    const a = -length / 2 + (i * length) / n
    const b = a + length / n
    const c = shade('#a49b92', 0.94 + random() * 0.12)
    s.quad([a, BED - 0.004, half], [b, BED - 0.004, half], [b, BED - 0.004, -half], [a, BED - 0.004, -half], c)
  }
}

const lantern = (s: Shape, x: number, y: number, z: number, h: number, color: string): void => {
  s.cylinder(x, y, z, 0.024, 0.05, color, {r2: 0.014, sides: 6})
  stick(s, [x, y, z], [x, y + h, z], 0.01, color)
  s.as({neon: 0.85}, q => q.cylinder(x, y + h, z, 0.026, 0.065, '#ffdf9a', {r2: 0.036, sides: 6}))
  s.cylinder(x, y + h + 0.062, z, 0.046, 0.03, color, {r2: 0.008, sides: 6})
  s.cylinder(x, y + h - 0.012, z, 0.03, 0.014, color, {sides: 6})
}

/** Kamienne przęsło: jeden łuk na pole, balustrada z ciosów i filary z izbicami */
function stone(i: number, n: number, length: number, seed: number): Shape {
  const s = new Shape()
  const random = sequence(hash(seed, i, 31))
  const half = length / 2
  deckTop(s, length, HALF - 0.1, seed + i)
  s.look({season: 'zwykly'})
  const reach = half - 0.13
  const crown = -0.075
  const spring = WATER - 0.05
  const steps = 8
  const arch = Array.from({length: steps + 1}, (_, k): [number, number] => {
    const a = Math.PI * (1 - k / steps)
    return [Math.cos(a) * reach, spring + Math.sin(a) * (crown - spring)]
  })
  const top = 0.03
  for (const z of [HALF, -HALF]) {
    const f = Math.sign(z)
    const quad = (a: [number, number], b: [number, number], c: [number, number], d: [number, number], color: string, lift = 0): void => {
      const at = (p: [number, number]): Vec => [p[0], p[1], z + f * lift]
      if (f > 0) s.quad(at(a), at(b), at(c), at(d), color)
      else s.quad(at(b), at(a), at(d), at(c), color)
    }
    // Ściana nad łukiem w pionowych ciosach
    for (let k = 0; k < steps; k++) quad(arch[k]!, arch[k + 1]!, [arch[k + 1]![0], top], [arch[k]![0], top], pickStone(random))
    for (const e of [-1, 1]) {
      const [a, b] = e < 0 ? [-half, -reach] : [reach, half]
      for (let r = 0; r < 3; r++) {
        const y0 = DEEP + r * 0.37
        const y1 = r === 2 ? top : y0 + 0.37
        quad([a, y0], [b, y0], [b, y1], [a, y1], pickStone(random))
      }
    }
    // Klińce: jaśniejszy wieniec odstający od ściany
    for (let k = 0; k < steps; k++) {
      const grow = ([x, y]: [number, number]): [number, number] => [x * 1.13, spring + (y - spring) * 1.18 + 0.012]
      quad(arch[k]!, arch[k + 1]!, grow(arch[k + 1]!), grow(arch[k]!), k % 2 ? '#d8cebf' : '#cabfaf', 0.012)
    }
    quad([-0.035, crown - 0.012], [0.035, crown - 0.012], [0.05, top + 0.01], [-0.05, top + 0.01], '#e3dacb', 0.024)
    // Balustrada: cokół, ciosy i nakrywa
    s.box(0, top, z - f * 0.045, length, 0.035, 0.12, '#c9bfb0', {bottom: true})
    const blocks = Math.round(length / 0.2)
    for (let k = 0; k < blocks; k++) {
      const w = length / blocks
      s.box(-half + (k + 0.5) * w, top + 0.035, z - f * 0.05, w - 0.012, 0.1 + random() * 0.006, 0.075, pickStone(random))
    }
    s.box(0, top + 0.135, z - f * 0.05, length, 0.03, 0.105, '#d3c9ba', {bottom: true, taperZ: 0.8})
    // Mech przy samej wodzie
    s.look({season: 'trawa'})
    for (const e of [-1, 1]) {
      const x = e * (half - 0.065)
      quad(
        [x - 0.06, WATER - 0.1],
        [x + 0.06, WATER - 0.1],
        [x + 0.045, WATER + 0.05 + random() * 0.05],
        [x - 0.05, WATER + 0.03],
        '#6f8a45',
        0.005
      )
    }
    s.look({season: 'zwykly'})
  }
  for (let k = 0; k < steps; k++) {
    const [ax, ay] = arch[k]!
    const [bx, by] = arch[k + 1]!
    s.quad([ax, ay, HALF], [ax, ay, -HALF], [bx, by, -HALF], [bx, by, HALF], shade('#8d8377', 0.8 + (k % 2) * 0.08))
  }
  // Filar z izbicą na styku z poprzednim polem, a na końcach mostu przyczółek
  const pier = (x: number, end: boolean): void => {
    const w = end ? 0.17 : 0.12
    for (const f of [-1, 1]) {
      const tip = HALF + (end ? 0.1 : 0.2)
      const plan: [number, number][] = end
        ? [
            [x - w, f * HALF],
            [x + w, f * HALF],
            [x + w, f * tip],
            [x - w, f * tip]
          ]
        : [
            [x - w, f * HALF],
            [x + w, f * HALF],
            [x, f * tip]
          ]
      s.prism(f > 0 ? [...plan].reverse() : plan, DEEP, 0.1 - DEEP + (end ? 0.02 : -0.06), '#b0a597', {top: '#cfc4b4'})
      s.box(x, end ? 0.1 : 0.02, f * (HALF - 0.03), 0.17, end ? 0.14 : 0.2, 0.17, '#c4b9a9', {top: '#d8cebf'})
      s.box(x, 0.22, f * (HALF - 0.03), 0.2, 0.035, 0.2, '#ddd3c4', {bottom: true, taper: 0.85})
    }
  }
  pier(-half, i === 0)
  if (i === n - 1) pier(half, true)
  if (i % 2 === 1 || n < 3) for (const f of [-1, 1]) lantern(s, -half, 0.25, f * (HALF - 0.03), 0.3, '#33383f')
  // Wędkarz zostawił wiaderko i krzesełko
  if (i === 1) {
    s.look({season: 'czysty'}).cylinder(0.2, BED, 0.37, 0.03, 0.06, '#3f86c4', {r2: 0.038, sides: 7, top: '#8fd0e8'})
    stick(s, [0.3, BED, 0.36], [0.42, 0.3, 0.72], 0.006, '#8a5a36')
    stick(s, [0.42, 0.3, 0.72], [0.45, WATER, 0.98], 0.002, '#e8e8ee')
    s.ico(0.45, WATER + 0.01, 0.98, 0.016, C.red, {seed: 2})
  }
  return s.look()
}

/** Stalowe przęsło dołem otwarte dla pociągu, górą związane wiatrownicami */
function truss(i: number, n: number, length: number, paint: string, seed: number): Shape {
  const s = new Shape()
  const half = length / 2
  const dark = shade(paint, 0.8)
  const light = shade(paint, 1.16)
  s.look({season: 'odsniezany'})
  // Pomost: mostownice na podłużnicach i kładka z desek
  s.box(0, 0.012, 0, length, 0.03, 0.66, '#7d766f', {bottom: true})
  for (const z of [-0.155, 0.155]) s.box(0, -0.13, z, length, 0.14, 0.05, dark, {bottom: true})
  for (const z of [-0.4, 0.4])
    for (let k = 0; k < Math.round(length / 0.125); k++) {
      const w = length / Math.round(length / 0.125)
      s.box(-half + (k + 0.5) * w, 0.03, z, w - 0.012, 0.018, 0.12, shade('#8b6a4c', 0.88 + (hash(k, i, 5) % 7) * 0.035))
    }
  s.look({season: 'zwykly', gloss: 0.25})
  const Z = 0.485
  const from = i === 0 ? -half + 0.42 : -half
  const to = i === n - 1 ? half - 0.42 : half
  for (const z of [-Z, Z]) {
    const f = Math.sign(z)
    s.box(0, -0.11, z, length, 0.13, 0.05, paint, {bottom: true})
    s.box(0, 0.02, z, length, 0.014, 0.075, light, {bottom: true})
    if (to > from) {
      s.box((from + to) / 2, HIGH - 0.03, z, to - from, 0.075, 0.055, paint, {bottom: true})
      s.box((from + to) / 2, HIGH + 0.045, z, to - from, 0.012, 0.08, light, {bottom: true})
    }
    // Skrajne krzyżulce dźwigają cały most, więc są grubsze
    if (i === 0) beam(s, [-half + 0.02, -0.02, z], [from + 0.02, HIGH + 0.03, z], 0.06, 0.07, paint, {caps: true})
    if (i === n - 1) beam(s, [half - 0.02, -0.02, z], [to - 0.02, HIGH + 0.03, z], 0.06, 0.07, paint, {caps: true})
    // Pola po pół kratki: słupek i krzyżulec na przemian
    const cells = [
      [-half, 0],
      [0, half]
    ] as const
    for (const [c, [a, b]] of cells.entries()) {
      const k = i * 2 + c
      const lean = (i === 0 && c === 0) || (i === n - 1 && c === 1)
      if (lean) continue
      const up = k % 2 === 0
      beam(s, [a, up ? 0.02 : HIGH, z], [b, up ? HIGH : 0.02, z], 0.03, 0.035, dark)
    }
    for (const x of i === 0 ? [0] : [-half, 0]) {
      s.box(x, 0, z, 0.032, HIGH, 0.032, paint)
      // Blachy węzłowe z nitami
      for (const y of [0.05, HIGH - 0.02]) {
        decal(s, f > 0 ? 0 : 2, x, y, z + f * 0.028, 0.17, 0.14, light, 0, 0.002)
        for (const dx of [-0.055, 0, 0.055])
          for (const dy of [-0.04, 0.04]) decal(s, f > 0 ? 0 : 2, x + dx, y + dy, z + f * 0.028, 0.016, 0.016, shade(paint, 1.45), 0, 0.005)
      }
    }
    // Poręcz dla dróżnika
    for (const y of [0.17, 0.29]) stick(s, [-half, y, z - f * 0.03], [half, y, z - f * 0.03], 0.006, light)
  }
  // Wiatrownice: poprzeczki i krzyże nad drutem
  const rungs = [-half, 0].filter(x => x >= from - 0.01)
  if (i === n - 1) rungs.push(to)
  if (i === 0) rungs.unshift(from)
  for (const x of new Set(rungs)) s.box(x, HIGH + 0.005, 0, 0.035, 0.045, Z * 2, dark, {bottom: true})
  for (const [a, b] of [
    [Math.max(from, -half), 0],
    [0, Math.min(to, half)]
  ] as const) {
    if (b - a < 0.2) continue
    beam(s, [a, HIGH + 0.03, -Z], [b, HIGH + 0.03, Z], 0.016, 0.012, dark)
    beam(s, [a, HIGH + 0.03, Z], [b, HIGH + 0.03, -Z], 0.016, 0.012, dark)
  }
  // Portal przęsła z tablicą
  for (const [end, x, side] of [
    [i === 0, from, 3],
    [i === n - 1, to, 1]
  ] as const) {
    if (!end) continue
    const o = side === 3 ? -1 : 1
    s.box(x, HIGH + 0.02, 0, 0.05, 0.16, Z * 2 + 0.06, paint, {bottom: true})
    for (let k = -3; k <= 3; k++) decal(s, side, x + o * 0.025, HIGH + 0.155, k * 0.14, 0.018, 0.018, shade(paint, 1.5), 0, 0.003)
    decal(s, side, x + o * 0.025, HIGH + 0.095, 0, 0.62, 0.085, C.cream, 0, 0.003)
    const text = ['MAX 1 SŁOŃ', 'NIE SKAKAĆ', 'MOST 1926', 'CIĄG DALSZY'][hash(seed, 7, 2) % 4]!
    write(s, side, x + o * 0.025, HIGH + 0.095, 0, text, 0.055, C.black, {lift: 0.006, fit: 0.56})
    for (const z of [-0.3, 0.3]) beam(s, [x, HIGH + 0.02, z * 1.55], [x, HIGH - 0.2, z * 1.6], 0.02, 0.02, dark)
  }
  // Podpory: kamienne przyczółki na końcach, a co cztery pola filar
  s.look({season: 'zwykly'})
  const support = (x: number): void => {
    s.box(x, DEEP, 0, 0.32, 0.86, 1.02, '#a99e90', {taper: 0.94, top: '#c3b8a9'})
    s.box(x, -0.25, 0, 0.36, 0.075, 1.08, '#cdc3b4', {bottom: true})
    for (const z of [-Z, Z]) s.box(x, -0.18, z, 0.1, 0.07, 0.09, '#4a505b')
  }
  if (i === 0) support(-half + 0.14)
  else if (i % 4 === 0 && i < n - 1) support(-half)
  if (i === n - 1) support(half - 0.14)
  if (i % 3 === 1) {
    s.box(-half, 0.7, Z + 0.05, 0.05, 0.05, 0.09, '#33383f', {bottom: true})
    s.as({neon: 0.9}, q => q.box(-half, 0.655, Z + 0.085, 0.055, 0.045, 0.05, '#ffdf9a', {bottom: true}))
  }
  // Koło ratunkowe
  if (i === Math.floor(n / 2)) {
    s.look({season: 'czysty'})
    for (let k = 0; k < 8; k++) {
      const [a, b] = [(k / 8) * Math.PI * 2, ((k + 1) / 8) * Math.PI * 2]
      stick(
        s,
        [0.25 + Math.cos(a) * 0.055, 0.42 + Math.sin(a) * 0.055, Z + 0.04],
        [0.25 + Math.cos(b) * 0.055, 0.42 + Math.sin(b) * 0.055, Z + 0.04],
        0.02,
        k % 2 ? C.white : C.red
      )
    }
  }
  return s.look()
}

const SPAN = 4
const PATTERN = 6

/** Wysokość łuku nad pomostem; `t` biegnie od podpory do podpory */
const archTop = (t: number): number => 0.02 + Math.sin(Math.PI * t) * 1.62

/** Długi most: betonowe filary, a nad wodą co kilka pól biały łuk z wieszakami */
function arches(i: number, n: number, length: number, seed: number): Shape {
  const s = new Shape()
  const half = length / 2
  const cream = '#e4dccb'
  const grey = '#b7afa3'
  deckTop(s, length, 0.38, seed + i)
  s.look({season: 'odsniezany'})
  for (const f of [-1, 1]) {
    // Gzyms i chodnik służbowy
    s.box(0, -0.12, f * 0.46, length, 0.16, 0.12, cream, {bottom: true, top: '#d3cabb'})
    s.box(0, -0.06, f * 0.535, length, 0.035, 0.04, shade(cream, 0.88), {bottom: true})
  }
  s.box(0, -0.16, 0, length, 0.16, 0.84, grey, {bottom: true, top: '#a49b92'})
  s.look({season: 'zwykly'})
  const pier = (x: number): void => {
    s.prism(
      [
        [x - 0.12, 0.42],
        [x, 0.54],
        [x + 0.12, 0.42],
        [x + 0.12, -0.42],
        [x, -0.54],
        [x - 0.12, -0.42]
      ],
      DEEP,
      0.86,
      grey,
      {top: '#c9c1b4'}
    )
    s.box(x, -0.25, 0, 0.32, 0.1, 1.04, cream, {bottom: true, taper: 1.06})
    // Ślad po wysokiej wodzie
    for (const k of [-1, 1]) decal(s, k > 0 ? 1 : 3, x + k * 0.12, WATER + 0.02, 0, 0.8, 0.05, '#8b8578', 0, 0.002)
  }
  const at = i % PATTERN
  const whole = Math.floor(i / PATTERN) * PATTERN + SPAN <= n
  const under = whole && at < SPAN
  // Pod łukiem filarów nie trzeba: po to jest łuk
  if (!under || at === 0) pier(-half)
  if (i === n - 1) pier(half)
  if (under) {
    s.look({season: 'zwykly', gloss: 0.3})
    const steps = 4
    for (const f of [-1, 1]) {
      const z = f * 0.5
      for (let k = 0; k < steps; k++) {
        const t0 = (at + k / steps) / SPAN
        const t1 = (at + (k + 1) / steps) / SPAN
        const thick = 0.1 - 0.035 * Math.sin((Math.PI * (t0 + t1)) / 2)
        beam(
          s,
          [-half + (k / steps) * length, archTop(t0), z],
          [-half + ((k + 1) / steps) * length, archTop(t1), z],
          0.075,
          thick,
          k % 2 ? cream : '#ece5d6',
          {
            caps: true
          }
        )
      }
      for (const u of [0.25, 0.75]) {
        const t = (at + u) / SPAN
        stick(s, [-half + u * length, 0.04, z], [-half + u * length, archTop(t) - 0.03, z], 0.009, '#5a606b')
        s.box(-half + u * length, 0.04, z, 0.045, 0.05, 0.045, '#5a606b')
      }
    }
    // Rozpory tylko tam, gdzie łuk jest już nad drutem
    for (const u of [0, 0.5]) {
      const h = archTop((at + u) / SPAN)
      if (h > 1.42) s.box(-half + u * length, h - 0.03, 0, 0.055, 0.05, 1, cream, {bottom: true})
    }
  }
  s.look({season: 'odsniezany'})
  for (const f of [-1, 1]) {
    const z = f * 0.475
    for (let k = 0; k < 4; k++) s.box(-half + (k + 0.5) * (length / 4), 0.04, z, 0.018, 0.19, 0.018, '#4f7d8c')
    for (const y of [0.13, 0.225]) stick(s, [-half, y, z], [half, y, z], y > 0.2 ? 0.011 : 0.007, y > 0.2 ? '#5d93a4' : '#4f7d8c')
  }
  if (at === 5 || (!under && i % 2 === 1)) for (const f of [-1, 1]) lantern(s, 0, 0.04, f * 0.475, 0.66, '#4f7d8c')
  return s.look()
}

const made = new Map<string, Shape>()
/** Kawałek mostu na jedno pole: `i` z `n`, licząc od początku mostu po stronie -X */
export function bridgePiece(kind: Exclude<BridgeKind, 'filary'>, i: number, n: number, diagonal: boolean, seed: number): Shape {
  // Środkowe pola długiego mostu powtarzają się, więc nie ma sensu trzymać każdego osobno
  const s = seed % 12
  const key = `${kind}|${i}|${n}|${diagonal}|${s}`
  let shape = made.get(key)
  if (!shape) {
    if (made.size > 400) made.clear()
    const length = diagonal ? Math.SQRT2 : 1
    shape =
      kind === 'kamienny'
        ? stone(i, n, length, s)
        : kind === 'kratownica'
          ? truss(i, n, length, STEELS[s % STEELS.length]!, s)
          : arches(i, n, length, s)
    made.set(key, shape)
  }
  return shape
}

/** Miejsca, w których kawałek mostu świeci, w układzie bryły */
export function bridgeLights(kind: Exclude<BridgeKind, 'filary'>, i: number, n: number, diagonal: boolean): Vec[] {
  const half = diagonal ? Math.SQRT1_2 : 0.5
  if (kind === 'kamienny') return i % 2 === 1 || n < 3 ? [-1, 1].map((f): Vec => [-half, 0.55, f * 0.47]) : []
  if (kind === 'kratownica') return i % 3 === 1 ? [[-half, 0.66, 0.54]] : []
  const under = Math.floor(i / PATTERN) * PATTERN + SPAN <= n && i % PATTERN < SPAN
  return i % PATTERN === 5 || (!under && i % 2 === 1) ? [-1, 1].map((f): Vec => [0, 0.72, f * 0.475]) : []
}

let trestle: Shape | null = null
/** Okrągły filar pod łuk albo rozjazd na wodzie */
export function pillar(): Shape {
  if (trestle) return trestle
  const s = new Shape()
  s.cylinder(0, DEEP, 0, 0.2, 0.9, '#b7afa3', {r2: 0.17, sides: 8})
  s.cylinder(0, -0.24, 0, 0.17, 0.12, '#d3cabb', {r2: 0.36, sides: 8})
  s.look({season: 'trawa'})
  s.cylinder(0, WATER - 0.05, 0, 0.196, 0.075, '#6f8a45', {r2: 0.19, sides: 8})
  return (trestle = s.look())
}

let rubble: Shape | null = null
/** Kamienne umocnienie brzegu przy przyczółku */
export function riprap(): Shape {
  if (rubble) return rubble
  const s = new Shape()
  for (let i = 0; i < 9; i++) {
    const h = hash(i, 4, 19)
    const side = i % 2 ? 1 : -1
    s.ico(
      ((h & 255) / 255 - 0.5) * 0.4,
      -0.2 - ((h >>> 8) & 7) / 60,
      side * (0.52 + ((h >>> 11) & 15) / 45),
      0.07 + ((h >>> 15) & 7) / 110,
      STONE,
      {
        jag: 0.25,
        seed: i,
        squash: 0.75
      }
    )
  }
  for (let i = 0; i < 5; i++) pebble(s, (i - 2) * 0.09, -0.16, i % 2 ? 0.6 : -0.62, 0.035, STONE[i]!, hash(i, 3, 3))
  disc(s, 0, -0.3, 0, 0.01, '#8d8377', 3)
  return (rubble = s)
}

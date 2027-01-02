import {hash, type Random, sequence} from '../../../shared/random.ts'
import {Shape, shade, type Vec} from '../kit.ts'
import {write} from './napisy.ts'
import {beam, C, decal, stick} from './tools.ts'

// Wjazdy do tuneli. X wchodzi w głąb góry, lico patrzy w stronę -X, y = 0 to podtorze.

/** Pół szerokości rury, wysokość prostej ściany i szczyt sklepienia. Pod szczytem mieści się drut na 1.02. */
export const TUBE = {half: 0.36, wall: 0.6, top: 1.17} as const

const STEPS = 8
/** Sklepienie od prawej ściany do lewej: [w bok, w górę] */
export const VAULT: readonly (readonly [number, number])[] = Array.from({length: STEPS + 1}, (_, i) => {
  const a = (i / STEPS) * Math.PI
  return [Math.cos(a) * TUBE.half, TUBE.wall + Math.sin(a) * (TUBE.top - TUBE.wall)] as const
})
/** Cały otwór: prawa ściana od dołu, sklepienie, lewa ściana */
const OPENING: readonly (readonly [number, number])[] = [[TUBE.half, -0.05], ...VAULT, [-TUBE.half, -0.05]]

const FRONT = -0.12

type Pick = (random: Random) => string
const palette =
  (list: readonly string[]): Pick =>
  random =>
    list[Math.floor(random() * list.length)]!

const grown = ([z, y]: readonly [number, number], by: number): readonly [number, number] => {
  if (y <= TUBE.wall) return [z + Math.sign(z) * by, y]
  const l = Math.hypot(z / TUBE.half, (y - TUBE.wall) / (TUBE.top - TUBE.wall)) || 1
  const [nz, ny] = [z / TUBE.half / l, (y - TUBE.wall) / (TUBE.top - TUBE.wall) / l]
  return [z + nz * by, y + ny * by]
}

/** Komin zwęża się ku górze; 
 to numer jego ośmiu ścianek */
const corner = (n: number): number => (n / 8) * Math.PI * 2
const girth = (y: number): number => 0.24 - Math.max(0, y) * 0.05

/** Punkt przekroju przesunięty wzdłuż toru */
const at = (p: readonly [number, number], x: number): Vec => [x, p[1], p[0]]

/** Lico z otworem: wstęga między łukiem a prostokątem, i wnętrze ościeża */
function face(s: Shape, half: number, high: number, front: number, color: string, soffit: string): void {
  const rim = ([z, y]: readonly [number, number]): readonly [number, number] => {
    if (y <= TUBE.wall + 0.001) return [Math.sign(z) * half, y]
    const k = Math.min(half / Math.max(0.001, Math.abs(z)), (high - TUBE.wall) / Math.max(0.001, y - TUBE.wall))
    return [z * k, TUBE.wall + (y - TUBE.wall) * k]
  }
  for (let i = 0; i < OPENING.length - 1; i++) {
    const [a, b] = [OPENING[i]!, OPENING[i + 1]!]
    const [A, B] = [rim(a), rim(b)]
    s.quad(at(B, front), at(b, front), at(a, front), at(A, front), color)
    s.as({season: 'czysty'}, q => q.quad(at(a, front), at(b, front), at(b, 0.02), at(a, 0.02), shade(soffit, i % 2 ? 0.92 : 1)))
    if (A[0] !== B[0] && A[1] !== B[1]) s.tri(at(B, front), at(A, front), at([Math.sign(A[0] + B[0]) * half, high], front), color)
  }
}

/** Wieniec z klińców wokół otworu */
function voussoirs(s: Shape, wide: number, front: number, out: number, colors: readonly string[], key: string): void {
  const ring: (readonly [number, number])[] = [[TUBE.half, 0.3], ...VAULT, [-TUBE.half, 0.3]]
  for (let i = 0; i < ring.length - 1; i++) {
    const [a, b] = [ring[i]!, ring[i + 1]!]
    const w = wide * (i % 2 ? 1 : 0.82)
    const [A, B] = [grown(a, w), grown(b, w)]
    const c = colors[i % colors.length]!
    const f = front - out * (i % 2 ? 1 : 0.7)
    s.quad(at(B, f), at(b, f), at(a, f), at(A, f), c)
    s.quad(at(A, front), at(B, front), at(B, f), at(A, f), shade(c, 0.9))
    s.quad(at(a, f), at(b, f), at(b, front), at(a, front), shade(c, 0.7))
    s.quad(at(a, front), at(A, front), at(A, f), at(a, f), shade(c, 0.8)).quad(
      at(B, front),
      at(b, front),
      at(b, f),
      at(B, f),
      shade(c, 0.86)
    )
  }
  s.box(front - out * 0.9, TUBE.top - 0.012, 0, out * 1.8, wide * 1.45, 0.1, key, {bottom: true, taperZ: 1.3, taper: 1})
}

/** Ciosy na licu w rzędach, z przesuniętą spoiną; omijają otwór */
function courses(
  s: Shape,
  half: number,
  high: number,
  front: number,
  row: number,
  wide: number,
  pick: Pick,
  random: Random,
  ring: number
): void {
  const inside = (z: number, y: number, dz: number, dy: number): boolean => {
    for (const [sz, sy] of [
      [-1, -1],
      [1, -1],
      [-1, 1],
      [1, 1],
      [0, 0]
    ] as const) {
      const [pz, py] = [Math.abs(z + (sz * dz) / 2), y + (sy * dy) / 2]
      if (
        py < TUBE.wall ? pz < TUBE.half + ring : Math.hypot(pz / (TUBE.half + ring), (py - TUBE.wall) / (TUBE.top - TUBE.wall + ring)) < 1
      )
        return true
    }
    return false
  }
  for (let r = 0; r * row < high - 0.02; r++) {
    const y = (r + 0.5) * row
    for (let z = -half + (r % 2 ? wide / 2 : 0); z < half; z += wide) {
      const from = Math.max(-half, z)
      const to = Math.min(half, z + wide)
      if (to - from < 0.05 || inside((from + to) / 2, y, to - from, row)) continue
      s.box(front - 0.004, y - row / 2 + 0.007, (from + to) / 2, 0.03 + random() * 0.012, row - 0.014, to - from - 0.014, pick(random))
    }
  }
}

/** Bluszcz: łaty drobnych liści spływające z gzymsu */
function ivy(s: Shape, x: number, y: number, z: number, wide: number, long: number, random: Random): void {
  s.look({season: 'lisc', hue: 20 + Math.floor(random() * 10), sway: 0.05})
  const n = Math.round(wide * long * 170)
  for (let i = 0; i < n; i++) {
    const u = random()
    const pz = z + (random() - 0.5) * wide * (1 - u * 0.75)
    const py = y - u * long
    const r = 0.024 + random() * 0.02
    const px = x - 0.008 - random() * 0.02
    // Nad samym wjazdem ktoś ją przycina, bo pociąg i tak by ją zerwał
    if (py < TUBE.top + 0.05 && Math.hypot(pz / (TUBE.half + 0.05), Math.max(0, py - TUBE.wall) / (TUBE.top - TUBE.wall + 0.05)) < 1)
      continue
    const c = ['#4c7a3a', '#5f8f42', '#3f6a34', '#74a04a'][Math.floor(random() * 4)]!
    s.quad([px, py - r, pz], [px - 0.012, py, pz - r], [px - 0.004, py + r, pz], [px - 0.012, py, pz + r], c)
  }
  s.look({season: 'zwykly', sway: 0, hue: 0})
}

/** Kępa trawy i kwiatków na koronie */
export function crest(s: Shape, x: number, y: number, half: number, random: Random): void {
  s.look({season: 'trawa'})
  for (let i = 0; i < 16; i++) {
    const z = (random() - 0.5) * 2 * half
    const h = 0.05 + random() * 0.08
    const px = x + (random() - 0.5) * 0.1
    const c = ['#7d9a48', '#94a850', '#6b8a3f'][i % 3]!
    s.tri([px, y, z + 0.014], [px, y, z - 0.014], [px - 0.03, y + h, z + (random() - 0.5) * 0.05], c)
    s.tri([px, y, z - 0.014], [px, y, z + 0.014], [px - 0.03, y + h, z + (random() - 0.5) * 0.05], shade(c, 0.85))
  }
  s.look({season: 'zwykly'})
}

/** Latarnia na wysięgniku nad torem */
function bracketLamp(s: Shape, z: number, y: number, color: string): void {
  stick(s, [FRONT, y, z], [FRONT - 0.13, y + 0.06, z], 0.009, color)
  s.cylinder(FRONT - 0.14, y + 0.015, z, 0.05, 0.035, color, {r2: 0.016, sides: 6})
  s.as({neon: 0.95}, q => q.cylinder(FRONT - 0.14, y - 0.03, z, 0.018, 0.048, '#ffe0a0', {r2: 0.034, sides: 6}))
}

const plaque = (s: Shape, y: number, w: number, h: number, back: string, ink: string, text: string, x = FRONT - 0.03): void => {
  s.box(x, y - h / 2, 0, 0.03, h, w, back, {bottom: true})
  write(s, 3, x - 0.015, y, 0, text, h * 0.56, ink, {fit: w * 0.88})
}

/** Mur oporowy schodzący od portalu ku ziemi */
export function wings(s: Shape, half: number, color: string, cap: string, steps: number, from: number): void {
  for (const k of [-1, 1])
    for (let i = 0; i < steps; i++) {
      const x = FRONT - 0.09 - i * 0.17
      const h = from * (1 - (i + 1) / (steps + 0.6))
      const z = k * (half + 0.015 + i * 0.05)
      s.box(x, -0.7, z, 0.18, h + 0.7, 0.1, shade(color, 1 - (i % 2) * 0.05))
      s.box(x, h, z, 0.2, 0.035, 0.14, cap, {bottom: true, taperZ: 0.8})
    }
}

export const NAMES = ['POD OWCĄ', 'KRETOWISKO', 'CIASNY', 'U SOŁTYSA', 'ECHO', 'POD KAPCIEM', 'NOS WUJKA', 'CIEMNY']
const YEARS = ['1926', '1911', '1873', '1899']

function stonePortal(half: number, v: number, random: Random): Shape {
  const s = new Shape()
  const tones = [
    ['#b3a796', '#a89c8c', '#beb2a1', '#9f9385'],
    ['#a7a4a0', '#9b9894', '#b2afaa', '#918e8b']
  ][v % 2]!
  const high = 1.42
  face(s, half, high, FRONT, shade(tones[1]!, 0.82), '#7d746a')
  courses(s, half, high, FRONT, 0.142, 0.24, palette(tones), random, 0.12)
  voussoirs(s, 0.13, FRONT, 0.045, ['#d3c8b7', '#c3b7a5'], '#e2d8c8')
  for (const k of [-1, 1]) {
    // Pilastry z czapami
    s.box(FRONT - 0.03, -0.7, k * (half - 0.06), 0.12, 0.72, 0.18, shade(tones[0]!, 0.9))
    for (let i = 0; i < 6; i++)
      s.box(FRONT - 0.025, 0.02 + i * 0.22, k * (half - 0.06), 0.1 - (i % 2) * 0.012, 0.205, 0.155 - (i % 2) * 0.02, tones[(i + v) % 4]!)
    s.box(FRONT - 0.02, high + 0.13, k * (half - 0.06), 0.2, 0.05, 0.22, '#d8cdbc', {bottom: true})
    s.lathe(
      FRONT - 0.02,
      high + 0.18,
      k * (half - 0.06),
      [
        [0.045, 0],
        [0.085, 0.07],
        [0.06, 0.13],
        [0, 0.16]
      ],
      '#cfc3b1',
      7
    )
    decal(s, k > 0 ? 0 : 2, FRONT + 0.06, high / 2 - 0.3, k * half, 0.4, high + 0.6, shade(tones[3]!, 0.9), 0, 0)
  }
  // Gzyms na ząbkach
  for (let i = 0; i < Math.round(half / 0.055); i++)
    s.box(FRONT - 0.045, high - 0.015, -half + 0.055 + i * 0.11, 0.05, 0.05, 0.055, '#c9bdac', {bottom: true})
  s.box(FRONT + 0.02, high + 0.03, 0, 0.22, 0.05, half * 2 + 0.08, '#d8cdbc', {bottom: true})
  s.box(FRONT + 0.03, high + 0.08, 0, 0.13, 0.13, half * 2 - 0.1, tones[2]!, {top: '#8b9a55'})
  plaque(s, high + 0.145, 0.32, 0.15, '#e6dccb', '#4b4038', YEARS[v % 4]!, FRONT - 0.04)
  crest(s, FRONT + 0.06, high + 0.2, half - 0.08, random)
  ivy(s, FRONT - 0.03, high + 0.06, (v % 2 ? -1 : 1) * (half - 0.16), 0.3, 0.85, random)
  bracketLamp(s, 0, TUBE.top + 0.13, '#33383f')
  wings(s, half, tones[1]!, '#d3c8b7', 4, 0.92)
  return s
}

function brickPortal(half: number, v: number, random: Random): Shape {
  const s = new Shape()
  const brick = [
    ['#a9563f', '#b86349', '#9a4b38', '#c06d50'],
    ['#a5684a', '#b4775a', '#955b42', '#bd8263']
  ][v % 2]!
  const cream = '#e3d5b8'
  const high = 1.36
  face(s, half, high, FRONT, shade(brick[2]!, 0.8), '#7a4537')
  courses(s, half, high, FRONT, 0.085, 0.17, palette(brick), random, 0.1)
  voussoirs(s, 0.11, FRONT, 0.04, [cream, brick[0]!], cream)
  s.box(FRONT - 0.02, high - 0.02, 0, 0.12, 0.05, half * 2, cream, {bottom: true})
  s.box(FRONT + 0.02, high + 0.03, 0, 0.14, 0.15, half * 2, brick[0]!)
  // Blanki
  const teeth = Math.max(3, Math.round(half / 0.13))
  for (let i = 0; i < teeth; i++) {
    const z = -half + ((i + 0.5) * half * 2) / teeth
    if (Math.abs(z) > half - 0.12) continue
    s.box(FRONT + 0.02, high + 0.18, z, 0.15, 0.1, (half / teeth) * 1.15, brick[(i + 1) % 4]!)
    s.box(FRONT + 0.02, high + 0.28, z, 0.18, 0.025, (half / teeth) * 1.35, cream, {bottom: true})
  }
  for (const k of [-1, 1]) {
    // Wieżyczki: jedna trochę wyższa, bo zabrakło planów
    const z = k * (half - 0.02)
    const h = high + 0.34 + (k > 0 ? 0.13 : 0)
    const turn = Math.PI / 8
    s.cylinder(FRONT + 0.02, -0.7, z, 0.165, 0.86, shade(cream, 0.86), {sides: 8, turn, r2: 0.155})
    s.cylinder(FRONT + 0.02, 0.16, z, 0.14, h - 0.16, brick[1]!, {sides: 8, turn})
    for (const y of [0.55, 1.02]) s.cylinder(FRONT + 0.02, y, z, 0.15, 0.04, cream, {sides: 8, turn})
    s.cylinder(FRONT + 0.02, h, z, 0.14, 0.07, cream, {sides: 8, turn, r2: 0.185})
    s.cylinder(FRONT + 0.02, h + 0.07, z, 0.185, 0.07, brick[0]!, {sides: 8, turn})
    s.cylinder(FRONT + 0.02, h + 0.14, z, 0.215, 0.27, '#4e6b62', {sides: 8, turn, r2: 0})
    s.cylinder(FRONT + 0.02, h + 0.38, z, 0.012, 0.12, C.gold, {sides: 4})
    s.tri([FRONT + 0.02, h + 0.49, z], [FRONT + 0.02, h + 0.42, z], [FRONT - 0.09, h + 0.455, z], C.red)
    s.tri([FRONT + 0.02, h + 0.42, z], [FRONT + 0.02, h + 0.49, z], [FRONT - 0.09, h + 0.455, z], C.red)
    // Okienko strażnika, który pilnuje, żeby nikt nie ukradł dziury
    decal(s, 3, FRONT - 0.112, h - 0.25, z, 0.07, 0.17, cream, 0, 0.004)
    decal(s, 3, FRONT - 0.112, h - 0.25, z, 0.045, 0.14, '#3d4a5c', 1, 0.008)
    decal(s, 3, FRONT - 0.112, 0.78, z, 0.035, 0.12, '#3a2a28', 0, 0.006)
  }
  plaque(s, high + 0.105, 0.46, 0.1, cream, '#5a2c22', NAMES[v % 8]!, FRONT - 0.062)
  ivy(s, FRONT - 0.03, high + 0.02, (v % 2 ? 1 : -1) * (half - 0.26), 0.24, 0.7, random)
  bracketLamp(s, 0, TUBE.top + 0.12, '#2c3a36')
  wings(s, half, brick[2]!, cream, 4, 0.8)
  return s
}

function concretePortal(half: number, v: number, random: Random): Shape {
  const s = new Shape()
  const grey = '#c1bcb2'
  const accent = ['#e0a92e', '#3f8f9a', '#d0563f'][v % 3]!
  const high = 1.44
  face(s, half, high, FRONT, grey, '#8f8b84')
  // Kołnierz wysunięty przed lico i ścięty skosem
  const ring = OPENING.slice()
  for (let i = 0; i < ring.length - 1; i++) {
    const [a, b] = [ring[i]!, ring[i + 1]!]
    const [A, B] = [grown(a, 0.085), grown(b, 0.085)]
    const f = (y: number): number => FRONT - 0.34 + Math.max(0, y) * 0.17
    s.quad(at(B, f(B[1])), at(b, f(b[1])), at(a, f(a[1])), at(A, f(A[1])), i % 2 ? accent : shade(accent, 1.08))
    s.quad(at(A, FRONT), at(B, FRONT), at(B, f(B[1])), at(A, f(A[1])), '#d5d0c6')
    s.quad(at(a, f(a[1])), at(b, f(b[1])), at(b, FRONT), at(a, FRONT), '#8a867f')
  }
  // Pas światła pod kołnierzem
  s.look({neon: 0.8, season: 'czysty'})
  for (let i = 2; i < ring.length - 3; i++) {
    const [a, b] = [grown(ring[i]!, -0.012), grown(ring[i + 1]!, -0.012)]
    s.quad(at(a, FRONT - 0.1), at(b, FRONT - 0.1), at(b, FRONT - 0.07), at(a, FRONT - 0.07), '#fff1cf')
  }
  s.look({neon: 0, season: 'zwykly'})
  // Szalunek odcisnął się w betonie
  for (const z of [-1, 1])
    for (let i = 0; i < 4; i++) {
      const y = 0.18 + i * 0.36
      decal(s, 3, FRONT, y, z * (half - 0.045), 0.09, 0.012, shade(grey, 0.75), 0, 0.003)
      for (const dy of [-0.12, 0.12]) decal(s, 3, FRONT, y + dy, z * (half - 0.05), 0.018, 0.018, shade(grey, 0.62), 0, 0.003)
    }
  s.box(FRONT + 0.05, high, 0, 0.32, 0.06, half * 2 + 0.06, '#d8d3c9', {bottom: true})
  s.box(FRONT - 0.075, high + 0.06, 0, 0.03, 0.17, half * 2 - 0.12, accent, {bottom: true})
  write(s, 3, FRONT - 0.09, high + 0.145, 0, `TUNEL ${NAMES[(v + 2) % 8]!}`, 0.09, '#fbf7ec', {fit: half * 1.7, bold: 1.3})
  for (const k of [-1, 1]) {
    // Żebra zamiast pilastrów
    s.box(FRONT - 0.12, -0.7, k * half, 0.28, 0.86, 0.06, '#cec9bf')
    beam(s, [FRONT - 0.23, 0.1, k * half], [FRONT - 0.02, high, k * half], 0.06, 0.05, '#cec9bf')
    // Czarno-żółte paski: skrajnia
    for (let i = 0; i < 4; i++)
      s.box(FRONT - 0.275, 0.02 + i * 0.13, k * half, 0.02, 0.13, 0.062, i % 2 ? '#2b2c33' : '#f0c52a', {bottom: true})
    s.look({neon: 0.9, season: 'czysty'})
    s.box(FRONT - 0.02, TUBE.top + 0.05, k * (half - 0.1), 0.03, 0.04, 0.07, k > 0 ? '#ff4a35' : '#5fe08a', {bottom: true})
    s.look({neon: 0, season: 'zwykly'})
  }
  // Barierka na koronie, a za nią ktoś zawsze suszy koc
  for (let i = 0; i <= 5; i++)
    stick(
      s,
      [FRONT + 0.12, high + 0.06, -half + (i * half * 2) / 5],
      [FRONT + 0.12, high + 0.27, -half + (i * half * 2) / 5],
      0.008,
      '#6d7684'
    )
  for (const y of [0.17, 0.27]) stick(s, [FRONT + 0.12, high + y, -half], [FRONT + 0.12, high + y, half], 0.009, '#6d7684')
  const z = (random() - 0.5) * half
  for (let i = 0; i < 4; i++)
    decal(s, 3, FRONT + 0.105, high + 0.2, z + (i - 1.5) * 0.05, 0.05, 0.16, i % 2 ? '#e8dcc4' : '#c4574a', 0, 0.002)
  wings(s, half + 0.03, '#b3aea4', '#d5d0c6', 5, 0.98)
  return s
}

const MOTTOS = ['PER ASPERA AD PERON', 'SALVE', 'CIEMNOŚĆ WIDZĘ', 'NIC NIE WIDAĆ']
function templePortal(half: number, v: number, random: Random): Shape {
  const s = new Shape()
  const marble = '#e2d7c3'
  const wall = ['#c7b697', '#bfae92', '#d0c0a2', '#b8a68a']
  const high = 1.3
  face(s, half, high, FRONT, shade(wall[1]!, 0.85), '#8a7d6b')
  courses(s, half, high, FRONT, 0.16, 0.3, palette(wall), random, 0.1)
  voussoirs(s, 0.09, FRONT, 0.035, [marble, shade(marble, 0.92)], '#f0e6d4')
  for (const k of [-1, 1]) {
    // Po dwie kolumny z każdej strony, jak przed bankiem
    for (const [i, z] of [half - 0.075, half + 0.115].entries()) {
      const x = FRONT - 0.1
      s.box(x, -0.7, k * z, 0.17, 0.75, 0.17, shade(marble, 0.86), {top: marble})
      s.cylinder(x, 0.05, k * z, 0.07, 0.04, marble, {sides: 8})
      s.cylinder(x, 0.09, k * z, 0.056, high - 0.2, i ? '#ddd1bc' : marble, {sides: 8, r2: 0.046})
      s.cylinder(x, high - 0.11, k * z, 0.046, 0.05, marble, {sides: 8, r2: 0.07})
      s.box(x, high - 0.06, k * z, 0.17, 0.06, 0.17, marble, {bottom: true})
    }
  }
  const wide = half + 0.24
  s.box(FRONT - 0.04, high, 0, 0.32, 0.17, wide * 2, '#d8ccb6', {bottom: true})
  s.box(FRONT - 0.05, high + 0.17, 0, 0.38, 0.035, wide * 2 + 0.08, marble, {bottom: true})
  write(s, 3, FRONT - 0.2, high + 0.085, 0, MOTTOS[v % 4]!, 0.085, '#6a4f33', {fit: wide * 1.75, bold: 1.2})
  // Tympanon ze skrzydlatym kołem
  s.gable(FRONT - 0.04, high + 0.205, 0, 0.34, 0.34, wide * 2 + 0.04, '#cbbda4', {along: 'x', wall: '#d8ccb6'})
  for (const k of [-1, 1])
    beam(s, [FRONT - 0.215, high + 0.215, k * (wide + 0.03)], [FRONT - 0.215, high + 0.555, 0], 0.05, 0.05, marble, {caps: true})
  const cy = high + 0.31
  s.barrel(FRONT - 0.215, cy, 0, 0.075, 0.02, '#c08a2e', {sides: 10, cap: '#e0b04a'})
  s.barrel(FRONT - 0.228, cy, 0, 0.03, 0.02, '#8a6424', {sides: 6, cap: '#8a6424'})
  for (const k of [-1, 1])
    for (let i = 0; i < 3; i++)
      beam(
        s,
        [FRONT - 0.215, cy + 0.03 - i * 0.03, k * 0.07],
        [FRONT - 0.215, cy + 0.075 - i * 0.045, k * (0.28 - i * 0.05)],
        0.012,
        0.03,
        '#e0b04a',
        {tip: 0.3}
      )
  s.lathe(
    FRONT - 0.04,
    high + 0.53,
    0,
    [
      [0.03, 0],
      [0.06, 0.05],
      [0.035, 0.12],
      [0, 0.17]
    ],
    marble,
    7
  )
  ivy(s, FRONT - 0.06, high - 0.02, (v % 2 ? -1 : 1) * (half - 0.03), 0.22, 0.8, random)
  bracketLamp(s, 0, TUBE.top + 0.06, '#5a4632')
  wings(s, half + 0.13, wall[1]!, marble, 3, 0.7)
  return s
}

export const PORTAL_STYLES = ['kamienny', 'ceglany', 'betonowy', 'antyczny'] as const
export type PortalStyle = (typeof PORTAL_STYLES)[number]
const MAKE: Record<PortalStyle, (half: number, v: number, random: Random) => Shape> = {
  kamienny: stonePortal,
  ceglany: brickPortal,
  betonowy: concretePortal,
  antyczny: templePortal
}

const portals = new Map<string, Shape>()
/** Wjazd do tunelu. `narrow` ma pół pola szerokości, żeby obok zmieścił się bliźniaczy. */
export function portal(style: PortalStyle, variant: number, narrow = false): Shape {
  const v = variant % 8
  const key = `${style}${v}${narrow}`
  let s = portals.get(key)
  if (!s) portals.set(key, (s = MAKE[style](narrow ? 0.495 : style === 'betonowy' ? 0.62 : 0.6, v, sequence(hash(v, 3, 77)))))
  return s
}

// --- Skała wokół portalu ---

const CRAG = ['#9a9186', '#a3937c', '#8d8378', '#b09d82', '#90857d', '#a69c92'] as const
const TURF = ['#7f8f49', '#93954f', '#869a4c'] as const

const mounds = new Map<string, Shape>()
/**
 * Skalny grzbiet nad pierwszym polem rury: góra zaczyna się dopiero pół pola za licem,
 * więc bez niego widać byłoby gołą rurę. Zwęża się tam, gdzie obok biegnie drugi tunel.
 */
export function mound(variant: number, left: boolean, right: boolean): Shape {
  const v = variant % 6
  const key = `${v}${left}${right}`
  const known = mounds.get(key)
  if (known) return known
  const s = new Shape()
  const wobble = (i: number, k: number, salt: number): number => (hash(i * 31 + k, v, salt) & 255) / 255 - 0.5
  const rows = [-0.02, 0.3, 0.68, 1.1, 1.55].map((x, i) => {
    const grow = i * 0.17
    const wide = (tight: boolean): number => (tight ? 0.5 : 0.6 + grow)
    const [l, r] = [wide(left), wide(right)]
    const top = 1.36 + i * 0.2
    const ring: [number, number][] = [
      [r * 1.22, -0.9],
      [r * 1.12, 0.35],
      [r * 0.98, top * 0.66],
      [r * 0.55, top * 0.96],
      [0, top * 1.03],
      [-l * 0.55, top * 0.95],
      [-l * 0.98, top * 0.62],
      [-l * 1.12, 0.3],
      [-l * 1.22, -0.9]
    ]
    return ring.map(([z, y], k): Vec => {
      const calm = i === 0 ? 0.25 : 1
      const tight = z > 0 ? right : left
      return [
        x + wobble(i, k, 1) * 0.16 * calm,
        y + (k % 8 ? wobble(i, k, 2) * 0.2 * calm : 0),
        z + (tight ? 0 : wobble(i, k, 3) * 0.2 * calm)
      ]
    })
  })
  const paint = (a: Vec, b: Vec, c: Vec, seed: number): void => {
    const [ux, uy, uz] = [b[0] - a[0], b[1] - a[1], b[2] - a[2]]
    const [wx, wy, wz] = [c[0] - a[0], c[1] - a[1], c[2] - a[2]]
    const up = (uz * wx - ux * wz) / (Math.hypot(uy * wz - uz * wy, uz * wx - ux * wz, ux * wy - uy * wx) || 1)
    const layer = Math.floor((a[1] + b[1] + c[1]) / 3 / 0.31 + 20) % CRAG.length
    if (up > 0.72)
      s.look({season: 'trawa'})
        .tri(a, b, c, TURF[seed % 3]!)
        .look()
    else s.tri(a, b, c, shade(CRAG[layer]!, 0.94 + (seed % 7) * 0.02))
  }
  for (let i = 1; i < rows.length; i++)
    for (let k = 1; k < 9; k++) {
      const [a, b] = [rows[i - 1]!, rows[i]!]
      const h = hash(i, k, v)
      // Od strony, w której stoi drugi tunel, ściana jest pionowa i zasłania ją sąsiad
      paint(a[k - 1]!, b[k - 1]!, b[k]!, h)
      paint(a[k - 1]!, b[k]!, a[k]!, h >>> 4)
    }
  mounds.set(key, s)
  return s
}

const flanks = new Map<string, Shape>()
/** Głazy, krzaki i woda po jednej stronie portalu (`side` = 1 to +Z). `drop` mówi, o ile niżej leży grunt pół pola przed licem. */
export function flank(variant: number, side: 1 | -1, drop: number): Shape {
  const v = variant % 8
  const deep = Math.round(Math.max(0, drop) * 10) / 10
  const ground = (x: number): number => (x < 0 ? Math.max(-deep, x * 2 * deep) : 0)
  const key = `${v}${side}${deep}`
  const known = flanks.get(key)
  if (known) return known
  const s = new Shape()
  const random = sequence(hash(v, side + 5, 21))
  const boulders = 4 + Math.floor(random() * 2)
  for (let i = 0; i < boulders; i++) {
    const r = 0.42 - i * 0.055 + random() * 0.08
    const x = 0.22 - i * 0.24 + random() * 0.12
    const z = side * (0.92 + random() * 0.28 + (i === 0 ? 0.08 : 0))
    s.ico(x, ground(x) - 0.14 + r * 0.3, z, r, [CRAG[i % 6]!, CRAG[(i + 1) % 6]!, shade(CRAG[i % 6]!, 1.07)], {
      jag: 0.22,
      seed: v * 10 + i,
      squash: i ? 0.8 : 1.35,
      detail: 0
    })
    // Murawa na wierzchu większych głazów
    if (i < 2) {
      s.look({season: 'trawa'})
      s.ico(x + 0.02, ground(x) - 0.04 + r * (i ? 0.72 : 1.3), z, r * 0.52, TURF, {jag: 0.25, seed: v + i, squash: 0.3})
      s.look()
    }
  }
  for (let i = 0; i < 6; i++)
    s.ico(-0.32 - random() * 0.63, -deep, side * (0.68 + random() * 0.6), 0.05 + random() * 0.06, CRAG, {
      jag: 0.3,
      seed: i + v,
      squash: 0.7
    })
  // Krzaki i paprocie, które rosną z każdej szczeliny
  for (let i = 0; i < 3; i++) {
    const x = -0.28 - random() * 0.6
    const z = side * (0.82 + random() * 0.35)
    const r = 0.13 + random() * 0.09
    s.look({season: 'lisc', hue: Math.floor(random() * 31), sway: 0.12})
    const h = ground(x)
    s.ico(x, h + r * 0.6, z, r, ['#6d8f3f', '#7c9e48', '#5d8038'], {jag: 0.24, seed: i * 3 + v, detail: 0})
    s.ico(x + r * 0.7, h + r * 0.42, z + side * r * 0.5, r * 0.66, ['#7c9e48', '#8aab50'], {jag: 0.24, seed: i * 5 + v})
  }
  s.look({season: 'trawa', sway: 0.2})
  for (let i = 0; i < 5; i++) {
    const [x, z] = [-0.18 - random() * 0.8, side * (0.6 + random() * 0.5)]
    const h = ground(x)
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * Math.PI * 2 + random()
      const tip: Vec = [x + Math.cos(a) * 0.13, h + 0.1 + random() * 0.05, z + Math.sin(a) * 0.13]
      const [px, pz] = [Math.sin(a) * 0.022, -Math.cos(a) * 0.022]
      s.tri([x - px, h, z - pz], [x + px, h, z + pz], tip, k % 2 ? '#7fa04a' : '#6a8a3e').tri(
        [x + px, h, z + pz],
        [x - px, h, z - pz],
        tip,
        '#5f7d38'
      )
    }
  }
  s.look({season: 'zwykly', sway: 0, hue: 0})
  if (v % 3 === 1) {
    // Woda cieknie z rury wprost do beczki po ogórkach
    const z = side * 0.72
    s.box(-0.1, 0.62, z, 0.16, 0.05, 0.05, '#8a4b33', {bottom: true})
    s.as({season: 'czysty', gloss: 0.9}, q => {
      q.box(-0.2, 0.24, z, 0.025, 0.4, 0.03, '#a9dbe8')
      q.cylinder(-0.2, 0.2, z, 0.085, 0.035, '#7cc3d8', {sides: 8})
    })
    s.box(-0.2, -0.4, z, 0.2, 0.36, 0.2, '#8d8378')
    s.cylinder(-0.2, -0.05, z, 0.085, 0.28, '#8a6238', {sides: 8, r2: 0.1, top: '#4f8ca0'})
    for (const y of [0.02, 0.14]) s.cylinder(-0.2, y, z, 0.1, 0.02, '#4a4f58', {sides: 8})
  }
  flanks.set(key, s)
  return s
}

let chimney: Shape | null = null
/** Komin wentylacyjny na zboczu, w = 0 stoi na ziemi */
export function vent(): Shape {
  if (chimney) return chimney
  const s = new Shape()
  const random = sequence(12)
  const rows = 9
  for (let i = -3; i < rows; i++)
    for (let k = 0; k < 8; k++) {
      // Cegły na przemian ciemniejsze, każda jako jedna ścianka
      const [y0, y1] = [i * 0.12, (i + 1) * 0.12]
      const p = (n: number, y: number): Vec => [Math.cos(corner(n)) * girth(y), y, -Math.sin(corner(n)) * girth(y)]
      s.quad(p(k, y0), p(k + 1, y0), p(k + 1, y1), p(k, y1), shade('#a9604a', 0.86 + random() * 0.24))
    }
  s.cylinder(0, 1.06, 0, 0.225, 0.06, '#d3c8b7', {sides: 8, top: '#2a2628'})
  s.cylinder(0, 1.12, 0, 0.17, 0.004, '#2a2628', {sides: 8})
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 8
    stick(s, [Math.cos(a) * 0.17, 1.1, Math.sin(a) * 0.17], [Math.cos(a) * 0.17, 1.32, Math.sin(a) * 0.17], 0.014, '#4d5566')
  }
  s.cylinder(0, 1.3, 0, 0.3, 0.13, '#5d6b72', {sides: 8, r2: 0.03})
  s.cylinder(0, 1.29, 0, 0.29, 0.012, '#414b52', {sides: 8})
  for (let i = 0; i < 8; i++) s.box(0.232 - i * 0.004, 0.1 + i * 0.12, 0, 0.03, 0.014, 0.1, '#4d5566', {bottom: true})
  decal(s, 0, 0, 0.72, 0.205, 0.17, 0.1, C.yellow, 0, 0.004)
  write(s, 0, 0, 0.72, 0.205, 'SAPIE', 0.055, C.black, {lift: 0.007, fit: 0.14})
  for (let i = 0; i < 6; i++) {
    const a = random() * Math.PI * 2
    s.ico(Math.cos(a) * 0.32, 0, Math.sin(a) * 0.32, 0.08 + random() * 0.07, CRAG, {jag: 0.3, seed: i, squash: 0.7})
  }
  return (chimney = s)
}

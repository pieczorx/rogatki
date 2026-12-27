import {pick, type Random} from '../../../shared/random.ts'
import type {Resource} from '../../../shared/worldgen.ts'
import {Shape, shade, type Vec} from '../kit.ts'
import {beam, C, carved, disc, dots, flat, stick, turned, variants} from './tools.ts'

export type TreeKind = 'lisciaste' | 'swierk' | 'brzoza' | 'wierzba' | 'krzak' | 'owocowe'

type Greens = readonly [string, string, string]

/**
 * Kępa liści: spód, boki i czubek w trzech odcieniach, bo z daleka to one robią bryłę.
 * Spód jest domknięty, inaczej słońce świeciłoby przez środek i cień miałby dziurę.
 */
function crown(x: number, y: number, z: number, r: number, h: number, colors: Greens, sides: number, turn: number): Shape {
  return new Shape().lathe(
    x,
    y,
    z,
    [
      [0, 0],
      [r, h * 0.34],
      [r * 0.74, h * 0.76],
      [0, h]
    ],
    colors,
    sides,
    turn
  )
}

const trunk = (s: Shape, height: number, r: number, color: string, sides = 3): Shape =>
  s.lathe(
    0,
    0,
    0,
    [
      [r, 0],
      [r * 0.7, height]
    ],
    color,
    sides
  )

const LEAVES: readonly Greens[] = [
  ['#35702f', '#4f9140', '#6cad4b'],
  ['#3d7d37', '#5a9f45', '#82bb50'],
  ['#2f6a3a', '#428349', '#5b9d52'],
  ['#4a7f2f', '#71a63e', '#97c14c']
]

/** Osiem drzew liściastych: jedna duża korona, dwie kępy albo wysokie „lody”, do tego kasztan ze świecami */
const lisciaste = variants(8, (v, random) => {
  const s = new Shape()
  const g = LEAVES[v % 4]!
  const t = random() * 6
  if (v < 3) {
    trunk(s, 0.4, 0.06, C.woodDark)
    // Druga kępa na czubku łamie obrys, bo sama kula wygląda jak oszlifowany kamień
    const off = v % 2 ? 0.1 : -0.1
    s.add(carved(crown(0, 0.22, 0, 0.41, 0.66 + v * 0.05, [g[0], g[1], g[1]], 6, t), 0.045, v))
    s.add(carved(crown(off, 0.6 + v * 0.05, off * 0.6, 0.27, 0.46, [g[1], g[1], g[2]], 5, t + 1), 0.035, v + 5))
  } else if (v < 6) {
    trunk(s, 0.42, 0.06, '#7a5636')
    const side = v % 2 ? 1 : -1
    s.add(carved(crown(-0.1 * side, 0.32, 0.04, 0.35, 0.86, g, 6, t), 0.035, v))
    s.add(carved(crown(0.2 * side, 0.22, -0.06, 0.27, 0.56, [g[0], g[2], g[2]], 6, t + 1), 0.03, v + 9))
  } else if (v === 6) {
    trunk(s, 0.36, 0.05, C.woodDark)
    s.add(carved(crown(0, 0.2, 0, 0.27, 1.22, g, 7, t), 0.035, v))
  } else {
    trunk(s, 0.34, 0.07, C.woodDark)
    s.add(carved(crown(0, 0.22, 0, 0.45, 0.86, ['#2f6a34', '#3f8040', '#56954a'], 6, t), 0.04, v))
    for (let i = 0; i < 6; i++) {
      const a = t + i * 1.05
      const r = i % 2 ? 0.2 : 0.33
      s.cylinder(Math.cos(a) * r, i % 2 ? 0.9 : 0.7, Math.sin(a) * r, 0.062, 0.22, '#fff3e0', {sides: 3, r2: 0})
    }
  }
  return s
})

/** Świerki z trzech spódniczek, a co czwarte „iglaste” to sosna z rudym pniem i płaską koroną */
const swierk = variants(8, (v, random) => {
  const s = new Shape()
  if (v >= 6) {
    const lean = v === 6 ? 0.07 : -0.05
    beam(s, [0, 0, 0], [lean, 0.86, 0], 0.075, 0.075, '#b8693c', {tip: 0.7})
    s.add(carved(crown(lean, 0.74, 0, 0.36, 0.44, ['#2f6248', '#447a4c', '#5f9455'], 6, v), 0.035, v))
    s.add(carved(crown(-0.17, 0.56, 0.1, 0.19, 0.26, ['#2f6248', '#4f8650', '#5f9455'], 5, 1), 0.02, v))
    return s
  }
  const tall = 1.12 + (v % 3) * 0.17
  const wide = 0.3 + (v % 2) * 0.05
  const dark = ['#24523d', '#2f6248', '#2b5a4c'][v % 3]!
  const light = ['#3b7552', '#3f7d55', '#4c8560'][v % 3]!
  trunk(s, 0.2, 0.05, C.woodDark)
  for (let i = 0; i < 3; i++) {
    const y = 0.13 + (i * (tall - 0.2)) / 3.3
    const r = wide * (1 - i * 0.25)
    const h = (tall - y) * (i === 2 ? 1 : 0.62)
    const skirt = new Shape().lathe(
      0,
      y,
      0,
      [
        [0, 0.05],
        [r, 0],
        [0, h]
      ],
      [dark, i === 1 ? light : dark],
      6,
      i * 0.52 + random()
    )
    s.add(carved(skirt, 0.014, v * 3 + i))
  }
  return s
})

const brzoza = variants(5, (v, random) => {
  const s = new Shape()
  const tall = 1.1 + (v % 3) * 0.14
  // Pierścienie na korze to cała brzoza: bez nich z daleka jest zwykłym drzewem
  s.lathe(
    0,
    0,
    0,
    [
      [0.052, 0],
      [0.048, 0.16],
      [0.046, 0.21],
      [0.042, 0.5]
    ],
    ['#f6f3ea', '#33313a', '#f6f3ea'],
    3,
    random() * 2
  )
  const g: Greens = v % 2 ? ['#86ad3c', '#a9c94f', '#c4da68'] : ['#7ba33d', '#9bc04b', '#b5d05a']
  s.add(carved(crown(0.02, 0.34, 0, 0.24, tall - 0.34, g, 6, v), 0.03, v))
  if (v % 2 === 0) s.add(carved(crown(-0.15, 0.28, 0.06, 0.15, 0.42, [g[0], g[1], g[1]], 4, 1), 0.02, v))
  return s
})

/** Mazowiecka wierzba: krzywy pień, wielka głowa i czupryna witek; jedna na trzy płacze */
const wierzba = variants(6, (v, random) => {
  const s = new Shape()
  if (v % 3 === 2) {
    trunk(s, 0.4, 0.07, '#7a6248', 4)
    // Witki to osobne ostrza w dwóch zieleniach; bez przerw między nimi wychodzi kryształ, nie wierzba
    const n = 10
    const c = new Shape()
    const at = (i: number, r: number, y: number): Vec => [Math.cos((i / n) * Math.PI * 2) * r, y, -Math.sin((i / n) * Math.PI * 2) * r]
    for (let i = 0; i < n; i++) {
      const color = i % 2 ? '#a5be50' : '#87a53f'
      c.tri(at(i, 0.27, 0.86), at(i + 1, 0.27, 0.86), [0, 1.02, 0], i % 2 ? '#bccf66' : '#abc257')
      c.quad(at(i, 0.42, 0.5), at(i + 1, 0.42, 0.5), at(i + 1, 0.27, 0.86), at(i, 0.27, 0.86), color)
      c.tri(at(i + 0.5, 0.44, i % 3 ? 0.08 : 0.24), at(i + 1, 0.42, 0.5), at(i, 0.42, 0.5), color)
    }
    return s.add(carved(c, 0.025, v))
  }
  const lean = (v % 2 ? 1 : -1) * (0.05 + random() * 0.06)
  beam(s, [0, 0, 0], [lean, 0.5, 0], 0.17, 0.17, '#6d5844', {tip: 0.8})
  s.add(carved(crown(lean, 0.42, 0, 0.17, 0.22, ['#5d4a3a', '#7a644d', '#7a644d'], 4, v), 0.02, v))
  const n = 8
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + random() * 0.4
    const out = i % 3 === 0 ? 0.13 : 0.3 + random() * 0.1
    const top: Vec = [lean + Math.cos(a) * out, (i % 3 === 0 ? 1.12 : 0.9) + random() * 0.12, Math.sin(a) * out]
    beam(s, top, [lean + Math.cos(a) * 0.06, 0.56, Math.sin(a) * 0.06], 0.12, 0.12, ['#a9bf4d', '#8fab42', '#bccd62'][i % 3]!, {tip: 0})
  }
  return s
})

const BUSHES: readonly Greens[] = [
  ['#3f7d3a', '#5a9a45', '#74b04e'],
  ['#4f8a35', '#79ab42', '#9cc254'],
  // Bez, dzika róża i forsycja, czyli wszystko, co rośnie przy polskiej drodze
  ['#3f7d3a', '#8c6cb8', '#b59ad6'],
  ['#3f7d3a', '#e27b93', '#f4aebb'],
  ['#6f9a35', '#eccb35', '#f7e36a'],
  ['#356d45', '#4c8850', '#639f58']
]
const krzak = variants(6, v =>
  carved(
    new Shape().lathe(
      0,
      0,
      0,
      [
        [0.2, 0],
        [0.24 + (v % 2) * 0.04, 0.16],
        [0, 0.36 + (v % 3) * 0.05]
      ],
      [BUSHES[v]![0], BUSHES[v]![v > 1 && v < 5 ? 1 : 2]],
      6,
      v
    ),
    0.03,
    v
  )
)

const FRUIT = [C.red, '#6b3f9a', '#ffc83a'] as const
/** Pień bielony wapnem do połowy, jak w każdym sadzie */
const owocowe = variants(6, v => {
  const s = new Shape()
  const blossom = v % 4 === 3
  s.lathe(
    0,
    0,
    0,
    [
      [0.055, 0],
      [0.05, 0.22],
      [0.045, 0.38]
    ],
    ['#fbf9f2', C.woodDark],
    3
  )
  const g: Greens = blossom ? ['#e7a3b6', '#f6c9d4', '#ffe6ec'] : LEAVES[v % 2 ? 3 : 1]!
  const leaves = carved(crown(0, 0.25, 0, 0.33, 0.6, g, 6, v), 0.03, v)
  s.add(leaves)
  // Ścianki 6-17 to boki korony, 18-23 jej czubek
  dots(s, leaves, [6, 8, 11, 13, 14, 17, 18, 21], blossom ? 0.045 : 0.04, blossom ? '#fffafc' : FRUIT[v % 3]!)
  return s
})

export const treeShape = (kind: TreeKind, seed: number): Shape => ({lisciaste, swierk, brzoza, wierzba, krzak, owocowe})[kind](seed)

// --- Pole ---

/** Zagony wzdłuż X łączą się z sąsiednim polem, więc łan ciągnie się bez szwów */
export const fieldShape = variants(6, (v, random) => {
  const s = new Shape()
  const rape = v < 3
  const top = rape ? ['#f7d62f', '#efc824', '#f9df4d'] : ['#e6b850', '#dba943', '#edc567']
  const side = rape ? '#7ba23a' : '#c08d38'
  for (let i = 0; i < 4; i++) {
    const z = -0.375 + i * 0.25
    const h = (rape ? 0.19 : 0.16) + random() * 0.03
    const color = top[(i + v) % 3]!
    const a = 0.115
    const b = 0.08
    s.quad([-0.5, h, z + b], [0.5, h, z + b], [0.5, h, z - b], [-0.5, h, z - b], color)
    s.quad([-0.5, 0, z + a], [0.5, 0, z + a], [0.5, h, z + b], [-0.5, h, z + b], side)
    s.quad([0.5, 0, z - a], [-0.5, 0, z - a], [-0.5, h, z - b], [0.5, h, z - b], side)
    s.tri([0.5, 0, z + a], [0.5, 0, z - a], [0.5, h, z], side).tri([-0.5, 0, z - a], [-0.5, 0, z + a], [-0.5, h, z], side)
  }
  // Maki i chabry w co drugim łanie
  if (v % 2) {
    for (let i = 0; i < 6; i++) {
      const x = random() * 0.9 - 0.45
      const z = -0.375 + (i % 4) * 0.25 + (random() - 0.5) * 0.12
      s.tri([x - 0.045, 0.225, z + 0.03], [x + 0.045, 0.225, z + 0.03], [x, 0.225, z - 0.045], v === 5 ? '#3f64c8' : '#e2352b')
    }
  }
  return s
})

// --- Skały ---

const boulder = (r: number, h: number, seed: number, color: string): Shape =>
  carved(
    new Shape().lathe(
      0,
      0,
      0,
      [
        [r * 0.92, 0],
        [r, h * 0.45],
        [r * 0.55, h],
        [0, h * 1.02]
      ],
      [shade(color, 0.88), color, shade(color, 1.16)],
      6,
      seed
    ),
    r * 0.16,
    seed
  )

export const rockShape = variants(5, (v, random) => {
  const color = ['#948c9a', '#8a8290', '#a39a9c'][v % 3]!
  const s = new Shape()
  const lift = (one: Shape, x: number, z: number): void => {
    s.add(one, x, 0.05, z)
  }
  lift(boulder(0.26 + random() * 0.06, 0.3 + random() * 0.14, v + 1, color), 0, 0)
  if (v !== 1) lift(boulder(0.15, 0.17, v + 11, shade(color, 1.08)), 0.27, 0.12)
  if (v > 2) lift(boulder(0.11, 0.12, v + 21, color), -0.2, 0.24)
  return s
})

// --- Złoża ---

/** Kłoda z jasnym przekrojem */
const log = (s: Shape, x: number, y: number, z: number, r: number, length: number, along: 'x' | 'z', bark: string): Shape =>
  s.barrel(x, y, z, r, length, bark, {along, sides: 6, cap: '#edc88c'})

function heap(random: Random, colors: readonly string[], n: number, reach: number, size: number): Shape {
  const s = new Shape()
  for (let i = 0; i < n; i++) {
    const a = i * 2.4
    const r = Math.sqrt(i / n) * reach
    const k = size * (1.25 - (r / reach) * 0.6) * (0.8 + random() * 0.4)
    s.add(boulder(k, k * 1.25, i + 3, pick(colors, random)), Math.cos(a) * r, 0.03, Math.sin(a) * r, random() * 6)
  }
  return s
}

const deposits: Record<Resource, (random: Random) => Shape> = {
  drewno: () => {
    const s = new Shape()
    const bark = ['#8a5a34', '#7a4d2c', '#966740']
    for (let i = 0; i < 4; i++) log(s, -0.42 + i * 0.27, 0.13, 0.3, 0.13, 1.05, 'z', bark[i % 3]!)
    for (let i = 0; i < 3; i++) log(s, -0.285 + i * 0.27, 0.35, 0.32, 0.13, 1, 'z', bark[(i + 1) % 3]!)
    for (let i = 0; i < 2; i++) log(s, -0.15 + i * 0.27, 0.57, 0.3, 0.13, 0.94, 'z', bark[(i + 2) % 3]!)
    for (const [x, z] of [
      [-0.7, -0.55],
      [-0.15, -0.72],
      [0.72, -0.62],
      [0.78, 0.1]
    ] as const)
      s.cylinder(x, 0, z, 0.12, 0.13, '#8a5a34', {sides: 7, top: '#edc88c'})
    // Siekiera czeka w pieńku
    beam(s, [-0.16, 0.12, -0.72], [0.1, 0.42, -0.62], 0.035, 0.035, C.woodLight)
    s.box(-0.13, 0.12, -0.7, 0.05, 0.11, 0.14, '#c9d0d8')
    s.add(treeShape('swierk', 3), 0.36, 0, -0.62, 0, 0.8)
    return s
  },
  wegiel: random => {
    const s = new Shape()
    disc(s, 0, 0.012, 0, 0.95, '#6b6570', 10)
    s.add(heap(random, ['#45434f', '#5a5866', '#383642'], 13, 0.68, 0.27))
    // Kilof mówi, że to kopalina, a nie dziura w ziemi
    beam(s, [0.52, 0.2, 0.5], [0.34, 0.72, 0.3], 0.04, 0.04, C.woodLight)
    beam(s, [0.34, 0.72, 0.3], [0.58, 0.63, 0.13], 0.055, 0.055, '#aab2be', {tip: 0})
    beam(s, [0.34, 0.72, 0.3], [0.1, 0.63, 0.47], 0.055, 0.055, '#aab2be', {tip: 0})
    return s
  },
  ruda: random => {
    const s = new Shape()
    disc(s, 0, 0.012, 0, 0.95, '#a8603c', 10)
    s.add(heap(random, ['#b34a2c', '#c9643a', '#8f3d2a'], 11, 0.66, 0.29))
    for (let i = 0; i < 7; i++) {
      const a = i * 0.95
      const r = i % 2 ? 0.3 : 0.55
      s.lathe(
        Math.cos(a) * r,
        i % 2 ? 0.34 : 0.2,
        Math.sin(a) * r,
        [
          [0.07, 0],
          [0, 0.15]
        ],
        i % 3 ? '#ffb27a' : '#dfe4ee',
        4,
        i
      )
    }
    return s
  },
  zboze: random => {
    const s = new Shape()
    flat(s, 0, 0.012, 0, 1.9, 1.9, '#d9ae52')
    for (let i = 0; i < 6; i++) flat(s, 0, 0.018, -0.8 + i * 0.32, 1.9, 0.09, '#c4943c')
    for (const [i, [x, z]] of (
      [
        [-0.5, -0.45],
        [0.08, -0.55],
        [0.6, -0.4],
        [-0.55, 0.35],
        [0.05, 0.25],
        [0.62, 0.42]
      ] as const
    ).entries()) {
      // Snopek: przewężony powrósłem, z rozchyloną czupryną kłosów
      const sheaf = new Shape().lathe(
        0,
        0,
        0,
        [
          [0.2, 0],
          [0.095, 0.27],
          [0.095, 0.32],
          [0.22, 0.58],
          [0, 0.4]
        ],
        ['#dba63a', C.red, '#e8b843', '#c08a2c'],
        6,
        i
      )
      s.add(carved(sheaf, 0.03, i), x, 0, z, random() * 6, 0.95 + random() * 0.2)
    }
    return s
  },
  bursztyn: random => {
    const s = new Shape()
    disc(s, 0, 0.012, 0, 0.96, '#e6cd8c', 11)
    // Pas wodorostów po sztormie, bo w nim leży bursztyn
    for (let i = 0; i < 6; i++) {
      s.add(
        carved(new Shape().cylinder(0, 0, 0, 0.15, 0.06, '#5a6b3c', {sides: 5, r2: 0.09, top: '#6f8048'}), 0.02, i),
        -0.75 + i * 0.3,
        0,
        0.34 + Math.sin(i * 1.4) * 0.14
      )
    }
    for (let i = 0; i < 9; i++) {
      const a = i * 2.4
      const r = 0.12 + Math.sqrt(i / 9) * 0.62
      const k = i === 0 ? 0.34 : 0.11 + random() * 0.07
      const gem = new Shape().lathe(
        0,
        0,
        0,
        [
          [k * 0.7, 0],
          [k, k * 0.55],
          [k * 0.5, k * 1.15],
          [0, k * 1.2]
        ],
        ['#c96a12', '#f0941f', '#ffc04a'],
        5,
        i
      )
      const x = i ? Math.cos(a) * r : 0
      const z = i ? Math.sin(a) * r : -0.16
      s.add(turned(carved(gem, k * 0.12, i), 0, i, 0), x, 0.02, z)
    }
    // Komar w największym kawałku
    stick(s, [-0.12, 0.41, -0.1], [0.14, 0.43, -0.09], 0.028, '#4a2a12')
    for (const k of [-1, 1]) s.tri([0, 0.45, -0.1], [k > 0 ? 0.12 : -0.02, 0.46, -0.3], [k > 0 ? 0.02 : -0.12, 0.46, -0.3], '#fff1c9')
    return s
  }
}

const piles = new Map<Resource, Shape>()
export function depositShape(resource: Resource): Shape {
  let s = piles.get(resource)
  if (!s) {
    // Stałe losy: złoże ma jeden wygląd, żeby gracz poznawał je od razu
    let k = 0
    piles.set(resource, (s = deposits[resource](() => ((k = (k * 0.618 + 0.377) % 1), k))))
  }
  return s
}

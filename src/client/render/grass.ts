import {
  BufferAttribute,
  BufferGeometry,
  DoubleSide,
  DynamicDrawUsage,
  Frustum,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  Matrix4,
  Mesh,
  MeshStandardMaterial,
  type Object3D,
  Quaternion,
  type Scene,
  Sphere,
  Vector3,
  Vector4
} from 'three'
import {BIOME_IDS, type BiomeId} from '../../shared/biomy.ts'
import {drogaPod, scina} from '../../shared/drogi.ts'
import {CHUNK, smooth} from '../../shared/geo.ts'
import {hash, noise2} from '../../shared/random.ts'
import type {Year} from '../../shared/climate.ts'
import {isRock, isWater, Terrain} from '../../shared/worldgen.ts'
import {world} from '../world.ts'
import type {Frame} from './diorama.ts'
import {obokJezdni} from './jezdnie.ts'
import {dress, type Seasonal, Shape, shade, type Vec} from './kit.ts'
import {mingled, PAINTS} from './paleta.ts'
import {parcel} from './parcels.ts'

// --- Kształty ---

/** Kępa wygiętych źdźbeł. Każde to dwa albo trzy trójkąty, ciemne przy ziemi i jasne na czubku. */
function tuft(seed: number, blades: number, high: number, spread: number, tones: readonly string[], season: Seasonal, wide = 0.02): Shape {
  const s = new Shape().look({season})
  for (let i = 0; i < blades; i++) {
    const h = hash(seed, i, 6)
    const a = i * 2.4 + (h & 255) / 300
    const out = Math.sqrt((i + 0.4) / blades)
    const [c, d] = [Math.cos(a), Math.sin(a)]
    const [x, z] = [c * out * spread * 0.32, d * out * spread * 0.32]
    const tall = high * (1.05 - out * 0.42) * (0.78 + ((h >>> 8) & 255) / 580)
    const lean = spread * (0.25 + out * 0.9)
    const w = wide * (0.8 + ((h >>> 16) & 255) / 500)
    const mid: Vec = [x + c * lean * 0.34, tall * 0.62, z + d * lean * 0.34]
    const tip: Vec = [x + c * lean, tall, z + d * lean]
    const tone = tones[(h >>> 20) % tones.length]!
    const at = (p: Vec, k: number): Vec => [p[0] - d * w * k, p[1], p[2] + c * w * k]
    s.quad(at([x, 0, z], 1), at([x, 0, z], -1), at(mid, -0.72), at(mid, 0.72), tone)
    s.tri(at(mid, 0.72), at(mid, -0.72), tip, shade(tone, 1.12))
  }
  return s
}

/** Krótka darń: po jednym trójkącie na źdźbło, bo jest jej najwięcej */
function turf(seed: number, blades: number, high: number, spread: number, tones: readonly string[]): Shape {
  const s = new Shape().look({season: 'trawa'})
  for (let i = 0; i < blades; i++) {
    const h = hash(seed, i, 9)
    const a = i * 2.4
    const r = Math.sqrt((i + 0.3) / blades) * spread
    const [x, z] = [Math.cos(a) * r, Math.sin(a) * r]
    const face = (h & 255) / 40
    const [c, d] = [Math.cos(face) * 0.0125, Math.sin(face) * 0.0125]
    const tall = high * (0.55 + ((h >>> 8) & 255) / 400)
    s.tri([x - c, 0, z - d], [x + c, 0, z + d], [x + d * 2.6 + c, tall, z - c * 2.6 + d], tones[(h >>> 16) % tones.length]!)
  }
  return s
}

const stem = (s: Shape, x: number, z: number, h: number, color: string): void => {
  s.look({season: 'trawa'})
    .tri([x - 0.007, 0, z], [x + 0.007, 0, z], [x, h, z], color)
    .tri([x, 0, z - 0.007], [x, 0, z + 0.007], [x, h, z], color)
}

/** Kwiat z płatków dookoła środka, lekko nachylony do słońca */
function bloom(s: Shape, x: number, y: number, z: number, r: number, petals: number, color: string, heart: string, cup = 0.3): void {
  s.look({season: 'czysty'})
  for (let i = 0; i < petals; i++) {
    const [a, b] = [(i / petals) * 6.2832, ((i + 0.86) / petals) * 6.2832]
    s.tri(
      [x, y, z],
      [x + Math.cos(b) * r, y + r * cup, z + Math.sin(b) * r],
      [x + Math.cos(a) * r, y + r * cup, z + Math.sin(a) * r],
      i % 2 ? color : shade(color, 0.9)
    )
  }
  s.cylinder(x, y + r * 0.05, z, r * 0.3, r * 0.28, heart, {sides: 4, r2: r * 0.18})
}

const poppies = (): Shape => {
  const s = new Shape()
  for (const [i, [x, z]] of (
    [
      [0, 0],
      [0.075, 0.05],
      [-0.06, 0.07]
    ] as const
  ).entries()) {
    const h = 0.17 + i * 0.022
    stem(s, x, z, h, '#6f8a45')
    bloom(s, x, h, z, 0.034, 5, '#d8402c', '#2a2028', 0.55)
  }
  return s
}
const cornflowers = (): Shape => {
  const s = new Shape()
  for (const [i, [x, z]] of (
    [
      [0, 0],
      [0.06, -0.06],
      [-0.07, 0.02],
      [0.02, 0.08]
    ] as const
  ).entries()) {
    const h = 0.15 + i * 0.018
    stem(s, x, z, h, '#75905a')
    bloom(s, x, h, z, 0.026, 6, '#5073cf', '#35408c', 0.7)
  }
  return s
}
const daisies = (): Shape => {
  const s = new Shape()
  for (const [i, [x, z]] of (
    [
      [0, 0],
      [0.07, 0.03],
      [-0.05, 0.06],
      [-0.04, -0.06]
    ] as const
  ).entries()) {
    const h = 0.08 + (i % 3) * 0.02
    stem(s, x, z, h, '#7c9a4a')
    bloom(s, x, h, z, 0.024, 6, '#f6f3e8', '#eebf33', 0.18)
  }
  return s
}
const dandelions = (): Shape => {
  const s = new Shape()
  for (const [i, [x, z]] of (
    [
      [0, 0],
      [0.06, 0.05],
      [-0.06, 0.03]
    ] as const
  ).entries()) {
    const h = 0.06 + i * 0.015
    stem(s, x, z, h, '#86a04c')
    s.look({season: 'czysty'}).cylinder(x, h, z, 0.024, 0.018, '#f0c42c', {sides: 6, r2: 0.03, top: '#f7d64a'})
  }
  return s
}
const blowballs = (): Shape => {
  const s = new Shape()
  for (const [i, [x, z]] of (
    [
      [0, 0],
      [0.07, -0.03],
      [-0.04, 0.07]
    ] as const
  ).entries()) {
    const h = 0.12 + i * 0.02
    stem(s, x, z, h, '#93a05e')
    s.look({season: 'czysty'}).ico(x, h + 0.02, z, 0.027, ['#f1efe8', '#dedbd2'])
  }
  return s
}
const heather = (): Shape => {
  const s = new Shape()
  for (let i = 0; i < 7; i++) {
    const a = i * 2.4
    const r = 0.05 * Math.sqrt(i)
    s.look({season: 'czysty'}).cylinder(
      Math.cos(a) * r,
      0,
      Math.sin(a) * r,
      0.014,
      0.1 + (i % 3) * 0.02,
      ['#a765a5', '#8d5597', '#c084b4'][i % 3]!,
      {sides: 3, r2: 0}
    )
  }
  return s
}
const snowdrops = (): Shape => {
  const s = new Shape()
  for (const [x, z] of [
    [0, 0],
    [0.05, 0.03],
    [-0.04, 0.04]
  ] as const) {
    stem(s, x, z, 0.09, '#6f9a52')
    s.look({season: 'czysty'}).cylinder(x + 0.008, 0.056, z, 0.018, 0.034, '#fbfaf4', {sides: 4, r2: 0.004})
  }
  return s
}
const fern = (): Shape => {
  const s = new Shape().look({season: 'trawa'})
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * 6.2832
    const [c, d] = [Math.cos(a), Math.sin(a)]
    const long = 0.2 + (i % 3) * 0.025
    const spine = (t: number): Vec => [c * long * t, 0.02 + Math.sin(t * 2.3) * 0.125, d * long * t]
    const color = i % 2 ? '#5f8a3a' : '#4f7a35'
    // Pióropusz to łańcuszek coraz mniejszych rombów
    for (let k = 0; k < 3; k++) {
      const [p, q, e] = [spine(k / 3), spine((k + 0.5) / 3), spine((k + 1) / 3)]
      const w = 0.05 * (1 - k * 0.26)
      s.tri([q[0] - d * w, q[1] - 0.01, q[2] + c * w], p, e, color).tri(p, [q[0] + d * w, q[1] - 0.01, q[2] - c * w], e, shade(color, 1.14))
    }
  }
  return s
}
const mushrooms = (): Shape => {
  const s = new Shape().look({season: 'zwykly'})
  for (const [x, z, h, cap] of [
    [0, 0, 0.08, '#c23b2a'],
    [0.07, 0.03, 0.05, '#c23b2a'],
    [-0.06, 0.05, 0.06, '#9b6a3c']
  ] as const) {
    s.cylinder(x, 0, z, h * 0.17, h, '#efe6d2', {sides: 5, r2: h * 0.13})
    s.lathe(
      x,
      h * 0.82,
      z,
      [
        [h * 0.2, 0],
        [h * 0.62, h * 0.06],
        [h * 0.42, h * 0.4],
        [0, h * 0.52]
      ],
      ['#e2d5bb', cap, shade(cap, 1.12)],
      6
    )
    if (cap === '#c23b2a')
      for (let i = 0; i < 4; i++)
        s.box(x + Math.cos(i * 1.7) * h * 0.3, h * 1.18, z + Math.sin(i * 1.7) * h * 0.3, h * 0.13, h * 0.06, h * 0.13, '#f7f1e2')
  }
  return s
}
/** Opadłe liście; pora roku farbuje je tak samo jak korony */
const litter = (): Shape => {
  const s = new Shape().look({season: 'lisc'})
  for (let i = 0; i < 9; i++) {
    const a = i * 2.4
    const r = Math.sqrt(i / 9) * 0.3
    const [x, z] = [Math.cos(a) * r, Math.sin(a) * r]
    const t = i * 1.3
    const y = 0.008 + (i % 3) * 0.006
    const [c, d] = [Math.cos(t) * 0.032, Math.sin(t) * 0.032]
    s.tri([x - c, y, z - d], [x + d * 0.7, y + 0.012, z - c * 0.7], [x + c, y, z + d], '#7f9a45').tri(
      [x - c, y, z - d],
      [x + c, y, z + d],
      [x - d * 0.7, y + 0.012, z + c * 0.7],
      '#6f8a3d'
    )
  }
  return s
}

/** Płaskie drobiazgi rozsypane po ziemi: płatki, liście, muszle. Dwa trójkąty na sztukę. */
const flakes = (n: number, spread: number, r: number, tones: readonly string[], lift = 0.01): Shape => {
  const s = new Shape().look({season: 'czysty'})
  for (let i = 0; i < n; i++) {
    const a = i * 2.4
    const far = Math.sqrt((i + 0.5) / n) * spread
    const [x, z] = [Math.cos(a) * far, Math.sin(a) * far]
    const [c, d] = [Math.cos(i * 1.3) * r, Math.sin(i * 1.3) * r]
    const y = 0.006 + (i % 3) * 0.005
    const tone = tones[i % tones.length]!
    s.tri([x - c, y, z - d], [x + d * 0.7, y + lift, z - c * 0.7], [x + c, y, z + d], tone)
    s.tri([x - c, y, z - d], [x + c, y, z + d], [x - d * 0.7, y + lift, z + c * 0.7], shade(tone, 0.9))
  }
  return s
}
const pebbles =
  (tones: readonly string[]): (() => Shape) =>
  () => {
    const s = new Shape().look({season: 'czysty'})
    for (let i = 0; i < 5; i++) {
      const [r, a] = [0.045 - i * 0.006, i * 2.4]
      s.ico(Math.cos(a) * 0.11 * Math.sqrt(i), r * 0.3, Math.sin(a) * 0.11 * Math.sqrt(i), r, [tones[i % tones.length]!], {
        squash: 0.62,
        seed: i
      })
    }
    return s
  }
/** Kwiaty na łodyżkach: kilka główek o podanym kształcie */
const posy = (
  heads: readonly (readonly [number, number, number])[],
  stalk: string,
  head: (s: Shape, x: number, y: number, z: number, i: number) => void
): Shape => {
  const s = new Shape()
  for (const [i, [x, z, h]] of heads.entries()) {
    stem(s, x, z, h, stalk)
    s.look({season: 'czysty'})
    head(s, x, h, z, i)
  }
  return s
}
const tulips = (): Shape =>
  posy(
    [
      [0, 0, 0.15],
      [0.07, 0.04, 0.13],
      [-0.05, 0.06, 0.17]
    ],
    '#7a9550',
    (s, x, y, z, i) => s.cylinder(x, y - 0.01, z, 0.02, 0.04, ['#e0452f', '#f2b632', '#e0452f'][i]!, {sides: 5, r2: 0.028})
  )
/** Wełnianka: tundra udaje, że spadł śnieg */
const cotton = (): Shape =>
  posy(
    [
      [0, 0, 0.17],
      [0.06, 0.05, 0.14],
      [-0.07, 0.03, 0.15],
      [0.02, -0.06, 0.12]
    ],
    '#9a8f5c',
    (s, x, y, z) => s.ico(x, y + 0.01, z, 0.027, ['#ffffff', '#f0ede2'], {squash: 1.3})
  )
const orchids = (): Shape =>
  posy(
    [
      [0, 0, 0.2],
      [0.08, 0.03, 0.15],
      [-0.05, 0.07, 0.17]
    ],
    '#4f8a3a',
    (s, x, y, z, i) => bloom(s, x, y, z, 0.036, 5, ['#f0509a', '#ff8a2e', '#f5e14a'][i]!, '#7a1f4a', 0.4)
  )
const crystals = (): Shape => {
  const s = new Shape().look({season: 'czysty', gloss: 0.6})
  for (let i = 0; i < 5; i++) {
    const a = i * 2.4
    const r = 0.05 * Math.sqrt(i)
    s.cylinder(Math.cos(a) * r, -0.01, Math.sin(a) * r, 0.02, 0.05 + (i % 3) * 0.035, i % 2 ? '#ffffff' : '#e6f2fa', {sides: 4, r2: 0})
  }
  return s
}
const embers = (): Shape => {
  const s = flakes(5, 0.24, 0.03, ['#2c272b', '#3a3338', '#57494a'])
  s.look({neon: 0.8})
  for (let i = 0; i < 2; i++) s.tri([0.1 * i, 0.012, 0.05], [0.1 * i + 0.05, 0.012, 0.08], [0.1 * i + 0.05, 0.012, 0.03], '#ff8a2a')
  return s
}

const FRESH = ['#7da043', '#92b04c', '#6c9040', '#a3b655']
const DRY = ['#b5a45c', '#a3964f', '#c4b26a', '#92954c']

// --- Rozmieszczenie ---

interface Spot {
  x: number
  y: number
  /** Kraina, z której pochodzi zieleń na tym polu */
  biome: BiomeId
  kind: Terrain
  /** Szum żyzności: kępy rosną razem, a nie po równo */
  lush: number
  field: boolean
  shore: boolean
  town: boolean
}

interface Species {
  shape: () => Shape
  /** Najwięcej kopii na polu */
  most: number
  /** Ile kopii rośnie na tym polu, 0..most; ułamek losuje się osobno dla każdego pola */
  count: (s: Spot, roll: number) => number
  /** Kiedy rośnie: 0 niewidoczne, 1 pełne */
  season: (y: Year) => number
  size?: [number, number]
  /** Rzuca cień; tylko większe kępy, bo reszta i tak ginie w swoim */
  shadow?: boolean
  /** Źdźbła, które w każdej krainie mają inny kolor */
  blades?: boolean
}

/** Ile krótkiej darni, kęp, suchej trawy, polnych kwiatów i paproci rośnie w krainie względem łąk */
type Greens = readonly [turf: number, tuft: number, dry: number, flowers: number, fern: number]
const GREENS: Readonly<Record<BiomeId, Greens>> = {
  laki: [1, 1, 1, 1, 1],
  puszcza: [0.9, 1.1, 0.4, 0.4, 2],
  bor: [0.55, 0.5, 1, 0.15, 0.5],
  bagna: [0.8, 1.6, 1.3, 0.12, 1],
  wrzosowiska: [0.6, 0.4, 0.8, 0.1, 0.2],
  lawenda: [0.7, 0.5, 1, 0.5, 0],
  step: [1, 1, 2.6, 0.25, 0],
  sawanna: [0.8, 0.9, 2.4, 0, 0],
  pustynia: [0, 0, 0.12, 0, 0],
  kanion: [0.03, 0.05, 0.3, 0, 0],
  tundra: [0.5, 0.2, 0.8, 0, 0],
  tajga: [0.6, 0.4, 0.4, 0.05, 0.8],
  lodowiec: [0, 0, 0, 0, 0],
  dzungla: [0.9, 1.6, 0, 0, 2.2],
  bambus: [0.9, 0.7, 0.2, 0.1, 0.8],
  sakura: [1, 0.8, 0.1, 0.4, 0.3],
  wulkan: [0, 0, 0.14, 0, 0],
  solnisko: [0, 0, 0.05, 0, 0],
  tropiki: [0.8, 0.9, 0.2, 0, 0.6],
  jesienny: [0.9, 0.7, 1, 0.05, 0.4]
}
const LAKI: BiomeId = 'laki'

const always = (): number => 1
const meadow = (s: Spot): boolean => s.kind === Terrain.GRASS || s.kind === Terrain.HILL
/** Rozsypane po całej krainie; w lesie i poza nim różnie gęsto */
const strewn =
  (id: BiomeId, open: number, wood = open) =>
  (s: Spot): number =>
    s.biome === id && !s.field ? (s.kind === Terrain.FOREST ? wood : open) * (s.town ? 0.4 : 1) : 0
const summer = (y: Year): number => Math.max(0, 1 - y.bloom * 0.9 - y.autumn * 1.2 - y.bare * 2)
const spring = (y: Year): number => smooth(0.25, 0.9, y.bloom)

const SPECIES: readonly Species[] = [
  {
    shape: () => turf(1, 15, 0.115, 0.21, FRESH),
    most: 13,
    count: s => (meadow(s) ? 7 + s.lush * 6 : s.kind === Terrain.FOREST ? 2.5 : 0) * (s.shore ? 0.6 : 1) * GREENS[s.biome][0],
    blades: true,
    season: y => 1 - y.snow * 0.55,
    size: [0.75, 1.25]
  },
  {
    shape: () => tuft(5, 15, 0.21, 0.13, FRESH, 'trawa'),
    most: 3,
    count: s => (meadow(s) ? 0.5 + s.lush * 1.8 : s.kind === Terrain.FOREST ? 0.25 : 0) * (s.town ? 0.35 : 1) * GREENS[s.biome][1],
    blades: true,
    season: y => 1 - y.snow * 0.3,
    size: [0.6, 1.25],
    shadow: true
  },
  {
    shape: () => tuft(11, 13, 0.24, 0.17, DRY, 'trawa', 0.017),
    most: 2,
    count: s =>
      (s.town ? 0.08 : meadow(s) ? 0.75 - s.lush * 0.7 : s.kind === Terrain.BEACH ? 0.32 : s.kind === Terrain.FOREST ? 0.12 : 0) *
      GREENS[s.biome][2],
    blades: true,
    season: always,
    size: [0.6, 1.2],
    shadow: true
  },
  {
    shape: fern,
    most: 2,
    count: s => (s.kind === Terrain.FOREST ? 0.9 : 0) * GREENS[s.biome][4],
    blades: true,
    season: y => 1 - y.bare * 0.75,
    size: [0.75, 1.4],
    shadow: true
  },
  {
    shape: poppies,
    most: 2,
    count: (s, r) => (meadow(s) && !s.town && patchy(s, 11) > 0.26 ? 1.3 : s.field ? 0.5 : r < 0.03 ? 0.5 : 0) * GREENS[s.biome][3],
    season: summer,
    size: [0.85, 1.3]
  },
  {
    shape: cornflowers,
    most: 2,
    count: s => (meadow(s) && !s.town && patchy(s, 47) > 0.28 ? 1.4 : s.field ? 0.4 : 0) * GREENS[s.biome][3],
    season: summer,
    size: [0.85, 1.25]
  },
  {
    shape: daisies,
    most: 2,
    count: s => (meadow(s) ? 0.12 + Math.max(0, patchy(s, 83)) * 2.2 : 0) * GREENS[s.biome][3],
    season: y => Math.max(0, 1 - y.autumn * 1.3 - y.bare * 2),
    size: [0.8, 1.3]
  },
  {
    shape: dandelions,
    most: 2,
    count: s => (meadow(s) ? 0.15 + Math.max(0, patchy(s, 131)) * 2.6 : 0) * GREENS[s.biome][3],
    season: spring,
    size: [0.8, 1.3]
  },
  {
    shape: blowballs,
    most: 1,
    count: s => (meadow(s) ? 0.05 + Math.max(0, patchy(s, 131)) * 1.1 : 0) * GREENS[s.biome][3],
    season: y => (y.season === 'wiosna' ? smooth(0.6, 0.95, y.progress) : y.season === 'lato' ? 1 - smooth(0.35, 0.7, y.progress) : 0),
    size: [0.9, 1.3]
  },
  {
    shape: heather,
    most: 3,
    count: s => (s.biome === LAKI && (s.kind === Terrain.HILL || s.kind === Terrain.FOREST) && patchy(s, 171) > 0.14 ? 2 : 0),
    season: y => (y.season === 'lato' ? smooth(0.55, 0.95, y.progress) : y.season === 'jesien' ? 1 - y.bare : 0),
    size: [0.8, 1.4]
  },
  {
    shape: snowdrops,
    most: 2,
    count: s => (s.kind === Terrain.FOREST ? 0.7 : meadow(s) && s.lush > 0.6 ? 0.3 : 0) * GREENS[s.biome][3],
    season: y => (y.season === 'wiosna' ? 1 - smooth(0.3, 0.55, y.progress) : smooth(0.86, 0.98, y.season === 'zima' ? y.progress : 0)),
    size: [0.9, 1.3]
  },
  {
    shape: mushrooms,
    most: 1,
    count: s => (s.kind === Terrain.FOREST && PAINTS[BIOME_IDS.indexOf(s.biome)]!.seasonal ? 0.24 : 0),
    season: y => (y.season === 'lato' ? smooth(0.6, 1, y.progress) : y.season === 'jesien' ? 1 - y.snow : 0),
    size: [0.8, 1.5],
    shadow: true
  },
  {
    shape: litter,
    most: 2,
    count: s => (s.biome === LAKI || s.biome === 'puszcza' ? (s.kind === Terrain.FOREST ? 1.7 : meadow(s) ? 0.3 : 0) : 0),
    season: y => smooth(0.25, 0.9, y.autumn) * (1 - y.snow),
    size: [0.8, 1.3]
  },
  // Dalej drobiazgi, po których poznaje się krainę, patrząc pod nogi
  {shape: heather, most: 4, count: strewn('wrzosowiska', 2.6, 2), season: always, size: [0.9, 1.7]},
  {shape: () => flakes(11, 0.34, 0.022, ['#f7b9cb', '#ffdfe8', '#ee9db6']), most: 3, count: strewn('sakura', 1.3, 2.6), season: always},
  {
    shape: () => flakes(9, 0.34, 0.034, ['#d8742a', '#c04a22', '#e8a83c', '#a8542a']),
    most: 3,
    count: strewn('jesienny', 1, 2.8),
    season: always,
    size: [0.8, 1.3]
  },
  {shape: pebbles(['#a8522f', '#d8824f', '#8c4029']), most: 2, count: strewn('kanion', 1.1), season: always, size: [0.7, 1.5]},
  {shape: pebbles(['#d2a566', '#e8c68c', '#bd8c50']), most: 1, count: strewn('pustynia', 0.4), season: always, size: [0.6, 1.4]},
  {shape: embers, most: 2, count: strewn('wulkan', 1.2), season: always, size: [0.8, 1.5]},
  {shape: crystals, most: 2, count: s => strewn('solnisko', 0.9)(s) + strewn('lodowiec', 0.35)(s), season: always, size: [0.7, 1.6]},
  {
    shape: () => flakes(4, 0.3, 0.026, ['#fff4e6', '#f2a88e', '#f7d9c4'], 0.022),
    most: 2,
    count: s => (s.biome === 'tropiki' && s.kind === Terrain.BEACH ? 0.8 : 0),
    season: always,
    size: [0.7, 1.4]
  },
  {
    shape: cotton,
    most: 2,
    count: s => (s.biome === 'tundra' && patchy(s, 11) > 0.05 ? 1.5 : 0),
    season: y => 1 - y.snow * 0.9,
    size: [0.9, 1.4]
  },
  {shape: orchids, most: 1, count: s => strewn('dzungla', 0.3)(s) + strewn('tropiki', 0.12)(s), season: always, size: [0.9, 1.5]},
  {
    shape: tulips,
    most: 2,
    count: s => (s.biome === 'step' && meadow(s) && patchy(s, 47) > 0.18 ? 1.4 : 0),
    season: y => 1 - Math.max(y.bare, y.autumn),
    size: [0.9, 1.3]
  }
]

const lushness = noise2(3407)
const patches = noise2(6151)
const patchy = (s: Spot, shift: number): number => patches(s.x / 7.5 + shift, s.y / 7.5 - shift)

// --- Rysowanie ---

/** Bok kwadratu pól wokół kamery, w którym rośnie trawa */
const SIDE = 60
const REACH = SIDE / 2 - 1
/** Tyle czasu w klatce wolno sadzić, a w długiej klatce wolnego komputera taką jej część; pełny kwadrat to kilkadziesiąt milisekund */
const NA_KLATKE = 3
const CZESC = 0.15
/** Tyle pól na klatkę sprawdzamy po budowie w okolicy */
const KONTROLA = 600
/** Pola kwadratu od środka: najpierw rośnie to, co pod nogami */
const KOLEJNO = Array.from({length: SIDE * SIDE}, (_, i) => [(i % SIDE) - SIDE / 2, Math.floor(i / SIDE) - SIDE / 2] as const).sort(
  ([ax, ay], [bx, by]) => Math.hypot(ax, ay) - Math.hypot(bx, by)
)
/** Ile osób i pociągów naraz rozchyla trawę */
const FEET = 6

const shared = {
  uCentre: {value: new Vector3()},
  uFeet: {value: Array.from({length: FEET}, () => new Vector4(0, 0, 0, 0))}
}

/** Barwy źdźbeł pod numerami krain. Zero to łąki, a one mają własne, bardziej rozbielone odcienie. */
const BLADE = {value: PAINTS.map(p => new Vector3(...p.blade))}
const RECOLOR = /* glsl */ `
int home = int(mood.w * 255.0 + 0.5);
if (home > 0) vColor.rgb = uBlade[home] * clamp(dot(vColor.rgb, vec3(0.3, 0.6, 0.1)) / 0.26, 0.6, 1.5);
`

/** Kopia stoi w miejscu `place`, a wszystko poza tym liczy zwykły materiał świata: pory roku, wiatr, cienie i latarnie */
function grassMaterial(grow: {value: number}, blades: boolean): MeshStandardMaterial {
  const material = dress(new MeshStandardMaterial({vertexColors: true, roughness: 0.95, side: DoubleSide}))
  const dressed = material.onBeforeCompile
  material.onBeforeCompile = (shader, renderer) => {
    dressed.call(material, shader, renderer)
    Object.assign(shader.uniforms, {uGrow: grow, uBlade: BLADE, ...shared})
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        /* glsl */ `#include <common>
        attribute vec4 place;
        attribute vec4 mood;
        uniform float uGrow;
        uniform vec3 uBlade[${BIOME_IDS.length}];
        uniform vec3 uCentre;
        uniform vec4 uFeet[${FEET}];`
      )
      .replace(
        '#include <beginnormal_vertex>',
        // Źdźbło jest za cienkie na własne światło, więc bierze je z ziemi, a od siebie dokłada tylko odrobinę
        /* glsl */ `
        float spin = mood.x * 6.2831853;
        vec2 rot = vec2(cos(spin), sin(spin));
        vec3 objectNormal = normalize(vec3(normal.x * rot.x + normal.z * rot.y, 0.0, normal.z * rot.x - normal.x * rot.y) * 0.38 + vec3(0.0, 1.0, 0.0));`
      )
      .replace(
        '#include <begin_vertex>',
        /* glsl */ `
        float away = distance(place.xz, uCentre.xz);
        float full = place.w * uGrow * (1.0 - smoothstep(uCentre.y * 0.68, uCentre.y * 0.97, away + mood.y * 2.0));
        vec3 transformed = vec3(position.x * rot.x + position.z * rot.y, position.y, position.z * rot.x - position.x * rot.y) * full;
        float tip = position.y * full;
        vec2 foot = place.xz;
        for (int i = 0; i < ${FEET}; i++) {
          vec2 gap = foot + transformed.xz - uFeet[i].xy;
          float d = length(gap);
          float press = (1.0 - smoothstep(uFeet[i].z * 0.35, uFeet[i].z, d)) * uFeet[i].w;
          transformed.xz += gap / max(d, 0.05) * press * min(0.16, tip * 1.3);
          transformed.y *= 1.0 - press * 0.55;
        }
        transformed += place.xyz;`
      )
      // Źdźbło udaje, że patrzy w niebo, więc po deszczu lśniłoby jak kałuża
      .replace('#include <project_vertex>', 'vUp = 0.6;\n#include <project_vertex>')
      // Ciemniej przy ziemi, jaśniej na czubku; każda kępa ma odrobinę inny odcień
      .replace(
        '#include <color_vertex>',
        `#include <color_vertex>
${blades ? RECOLOR : ''}
vColor.rgb *= mix(0.74, 1.16, smoothstep(0.0, 0.12, position.y)) * (0.88 + mood.z * 0.28);`
      )
  }
  material.onBeforeCompile = (inner => (shader, renderer) => {
    inner.call(material, shader, renderer)
    // Druga strona źdźbła jest tak samo jasna jak pierwsza; bez tego co drugie byłoby czarne
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <normal_fragment_begin>',
      '#include <normal_fragment_begin>\nnormal = normalize(vNormal);\nnonPerturbedNormal = normal;'
    )
  })(material.onBeforeCompile)
  material.customProgramCacheKey = () => `trawa3d${blades ? 1 : 0}`
  return material
}

interface Bed {
  species: Species
  mesh: Mesh<InstancedBufferGeometry, MeshStandardMaterial>
  /** Wszystkie kopie w kwadracie, po `most` na pole */
  spots: Float32Array
  moods: Uint8Array
  /** Tylko te, które widać: idą na kartę graficzną */
  place: InstancedBufferAttribute
  mood: InstancedBufferAttribute
  grow: {value: number}
}

/** Gdzie w tablicach leży to pole */
const miejsce = (x: number, y: number): number => (((y % SIDE) + SIDE) % SIDE) * SIDE + (((x % SIDE) + SIDE) % SIDE)

/** Czy na polu ma gdzie rosnąć (1) i czy to miejscowość (2) */
function stanPola(x: number, y: number): number {
  const kind = world.kind(x, y)
  const open =
    world.chunks.size > 0 &&
    !isWater(kind) &&
    !isRock(kind) &&
    !world.rail(x, y) &&
    !world.tram(x, y) &&
    (!world.road(x, y) || obokJezdni(x, y) > 0.62) &&
    !world.blocked(x, y) &&
    !world.roofed(x, y) &&
    !world.tasma(x, y)
  return open ? (world.townAt(x, y) ? 3 : 1) : 0
}

/** Źdźbła, kwiaty i kępy wokół kamery. Kwadrat pól zawija się jak koło młyńskie: krok w bok wymienia tylko jeden rząd. */
export class Grass {
  readonly #scene: Scene
  readonly #beds: Bed[] = []
  /** Pole, które siedzi teraz w danym miejscu tablicy */
  readonly #tiles = new Int32Array(SIDE * SIDE * 2).fill(0x7fffffff)
  readonly #stan = new Uint8Array(SIDE * SIDE)
  /** Pola, na których coś się zmieniło. Do czasu sadzenia rośnie na nich to, co rosło. */
  readonly #stare = new Uint8Array(SIDE * SIDE)
  #sadzi = true
  /** Ile pól zostało do sprawdzenia i na którym stanęło */
  #kontrola = 0
  #miejsce = 0
  #x = 0x7fffffff
  #y = 0x7fffffff
  readonly #look = new Quaternion()
  readonly #seen = new Vector3()
  #reach = 0
  readonly #sight = new Frustum()
  readonly #matrix = new Matrix4()
  readonly #ball = new Sphere(new Vector3(), 1.3)

  constructor(scene: Scene) {
    this.#scene = scene
    // Przystanek odzywa się co sekundę, a budynek zajmuje kilka pól, więc sadzi się od nowa tylko tam, gdzie coś się zmieniło
    const sprawdz = (): void => void (this.#kontrola = SIDE * SIDE)
    for (const event of ['building', 'building-gone', 'station', 'station-gone', 'plots'] as const) world.on(event, sprawdz)
    world.on('chunk', ({cx, cy}) => this.#zmienione(cx * CHUNK - 1, cy * CHUNK - 1, CHUNK + 2))
    // Skos i szeroka jezdnia wchodzą rogiem na sąsiednie pola
    world.on('tiles', pola =>
      pola.forEach(p => {
        // Koniec szerokiej drogi przesuwa zwężenie, a obok niego też rośnie trawa
        const far = world.pasy(p.x, p.y) ? 8 : 2
        this.#zmienione(p.x - far, p.y - far, far * 2 + 1)
      })
    )
    world.on('reset', () => {
      this.#tiles.fill(0x7fffffff)
      this.#sadzi = true
    })
  }

  #zmienione(x0: number, y0: number, bok: number): void {
    for (let y = y0; y < y0 + bok; y++) {
      for (let x = x0; x < x0 + bok; x++) {
        const slot = miejsce(x, y)
        if (this.#tiles[slot * 2] !== x || this.#tiles[slot * 2 + 1] !== y) continue
        this.#stare[slot] = 1
        this.#sadzi = true
      }
    }
  }

  #sprawdz(): void {
    for (let i = Math.min(KONTROLA, this.#kontrola); i > 0; i--, this.#kontrola--) {
      const slot = (this.#miejsce = (this.#miejsce + 1) % (SIDE * SIDE))
      const x = this.#tiles[slot * 2]!
      if (x === 0x7fffffff || stanPola(x, this.#tiles[slot * 2 + 1]!) === this.#stan[slot]) continue
      this.#stare[slot] = 1
      this.#sadzi = true
    }
  }

  /** Sadzi, ile zdąży. Pole bez świeżej trawy leży zawsze na brzegu, gdzie i tak nic jeszcze nie widać. */
  #sadz(dt: number): void {
    const until = performance.now() + Math.max(NA_KLATKE, dt * 1000 * CZESC)
    this.#sadzi = false
    for (const [dx, dy] of KOLEJNO) {
      const x = this.#x + dx
      const y = this.#y + dy
      const slot = miejsce(x, y)
      if (this.#tiles[slot * 2] === x && this.#tiles[slot * 2 + 1] === y && !this.#stare[slot]) continue
      if (performance.now() > until) {
        this.#sadzi = true
        return
      }
      this.#tiles[slot * 2] = x
      this.#tiles[slot * 2 + 1] = y
      this.#stare[slot] = 0
      this.#fill(x, y, slot)
    }
  }

  #plant(): void {
    for (const species of SPECIES) {
      const shape = species.shape()
      let top = 0
      for (let i = 1; i < shape.position.length; i += 3) top = Math.max(top, shape.position[i]!)
      const flat = shape.bend(0.9, Math.max(0.1, top)).build()
      const g = new InstancedBufferGeometry()
      for (const name of ['position', 'normal', 'color', 'fx'] as const)
        g.setAttribute(name, (flat as BufferGeometry).getAttribute(name) as BufferAttribute)
      const n = SIDE * SIDE * species.most
      const place = new InstancedBufferAttribute(new Float32Array(n * 4), 4)
      const mood = new InstancedBufferAttribute(new Uint8Array(n * 4), 4, true)
      place.setUsage(DynamicDrawUsage)
      mood.setUsage(DynamicDrawUsage)
      g.setAttribute('place', place)
      g.setAttribute('mood', mood)
      g.instanceCount = 0
      const grow = {value: 0}
      const mesh = new Mesh(g, grassMaterial(grow, species.blades === true))
      mesh.frustumCulled = false
      mesh.receiveShadow = true
      this.#scene.add(mesh as Object3D)
      this.#beds.push({species, mesh, spots: new Float32Array(n * 4), moods: new Uint8Array(n * 4), place, mood, grow})
    }
  }

  #fill(x: number, y: number, slot: number): void {
    const kind = world.kind(x, y)
    const stan = (this.#stan[slot] = stanPola(x, y))
    const open = stan > 0
    let spot: Spot | null = null
    let biome = 0
    // Rogiem pola bez drogi może biec skos, a źdźbło w asfalcie to jednak przesada
    const skos = open && scina(world, x, y) !== null
    if (open) {
      biome = mingled(x, y, (hash(x, y, 83) & 1023) / 1024)
      const town = stan === 3
      const p = kind === Terrain.FIELD && !town ? parcel(x, y) : null
      const grassy = kind !== Terrain.FIELD || town || p!.balk || p!.crop === 'laka' || p!.crop === 'sad'
      let shore = false
      for (let dy = -1; dy <= 1 && !shore; dy++) for (let dx = -1; dx <= 1 && !shore; dx++) shore = isWater(world.kind(x + dx, y + dy))
      spot = {
        x,
        y,
        biome: BIOME_IDS[biome]!,
        kind: kind === Terrain.FIELD && grassy ? Terrain.GRASS : kind,
        lush: Math.max(0, Math.min(1, 0.5 + lushness(x / 6.5, y / 6.5) * 1.1)),
        field: !grassy,
        shore,
        town
      }
    }
    this.#beds.forEach(({species, spots, moods}, k) => {
      const roll = hash(x, y, 400 + k)
      const wanted = spot ? species.count(spot, (roll & 1023) / 1024) : 0
      const n = Math.min(species.most, Math.floor(wanted + ((roll >>> 10) & 1023) / 1024))
      for (let i = 0; i < species.most; i++) {
        const at = (slot * species.most + i) * 4
        spots[at + 3] = 0
        if (i >= n) continue
        const h = hash(x, y, 1000 + k * 40 + i)
        const px = x + (h & 1023) / 1023
        const pz = y + ((h >>> 10) & 1023) / 1023
        if ((skos && drogaPod(world, px, pz)) || world.przody.sciana(px, pz)) continue
        const [least, most] = species.size ?? [1, 1]
        const r = ((h >>> 20) & 255) / 255
        // Na skarpie nad wodą grunt schodzi poniżej zera, a tam trawa wisiałaby w powietrzu
        const ground = spot!.shore ? Math.min(world.ground(px, pz), world.gen.height(px, pz)) : world.ground(px, pz)
        // Pod ścianą skalną pole wznosi się stromo, a tam nic nie rośnie
        if (ground < -0.12 || ground > 1.1) continue
        if (ground > 0.3 && Math.abs(world.ground(px + 0.15, pz) - ground) + Math.abs(world.ground(px, pz + 0.15) - ground) > 0.14) continue
        spots[at] = px
        spots[at + 1] = ground
        spots[at + 2] = pz
        spots[at + 3] = least + (most - least) * r
        moods[at] = h >>> 3
        moods[at + 1] = h >>> 13
        moods[at + 2] = h >>> 23
        moods[at + 3] = biome
      }
    })
  }

  update(f: Frame): void {
    const {stage} = f
    const near = stage.inside
    // Z wysoka źdźbła są mniejsze niż piksel, a z oczu liczy się tylko najbliższa okolica
    const reach = Math.min(REACH, Math.max(near * 26, Math.min(stage.distance * 1.15 + 3, REACH)))
    const strength = Math.max(near, 1 - smooth(34, 52, stage.distance))
    const show = stage.high && strength > 0.01
    if (!show) {
      for (const {mesh} of this.#beds) mesh.visible = false
      return
    }
    if (!this.#beds.length) this.#plant()
    const x = Math.floor(f.x)
    const y = Math.floor(f.y)
    this.#sprawdz()
    const moved = x !== this.#x || y !== this.#y || this.#sadzi
    this.#x = x
    this.#y = y
    if (moved) this.#sadz(f.dt)
    const {camera} = stage
    const turned = 1 - Math.abs(camera.quaternion.dot(this.#look)) > 0.0006
    if (moved || turned || Math.abs(this.#reach - reach) > 0.6 || this.#seen.distanceToSquared(camera.position) > 0.8) {
      this.#look.copy(camera.quaternion)
      this.#seen.copy(camera.position)
      this.#reach = reach
      this.#pack(f, reach)
    }
    shared.uCentre.value.set(f.x, reach, f.y)
    this.#trample(f)
    for (const {species, mesh, grow} of this.#beds) {
      grow.value = species.season(stage.year) * strength
      mesh.visible = grow.value > 0.02
    }
  }

  /** Na kartę idą tylko kopie z pól, które widać: za plecami i poza kadrem trawa nie kosztuje nic */
  #pack(f: Frame, reach: number): void {
    const {camera} = f.stage
    this.#sight.setFromProjectionMatrix(this.#matrix.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse))
    const counts = this.#beds.map(() => 0)
    for (let slot = 0; slot < SIDE * SIDE; slot++) {
      const tx = this.#tiles[slot * 2]! + 0.5
      const ty = this.#tiles[slot * 2 + 1]! + 0.5
      if (Math.hypot(tx - f.x, ty - f.y) > reach + 0.7) continue
      this.#ball.center.set(tx, 0.2, ty)
      if (!this.#sight.intersectsSphere(this.#ball)) continue
      this.#beds.forEach(({species, spots, moods, place, mood}, k) => {
        const from = slot * species.most * 4
        for (let at = from; at < from + species.most * 4; at += 4) {
          if (!spots[at + 3]) continue
          const to = counts[k]! * 4
          counts[k]!++
          const p = place.array
          const m = mood.array
          p[to] = spots[at]!
          p[to + 1] = spots[at + 1]!
          p[to + 2] = spots[at + 2]!
          p[to + 3] = spots[at + 3]!
          m[to] = moods[at]!
          m[to + 1] = moods[at + 1]!
          m[to + 2] = moods[at + 2]!
          m[to + 3] = moods[at + 3]!
        }
      })
    }
    this.#beds.forEach(({mesh, place, mood}, k) => {
      mesh.geometry.instanceCount = counts[k]!
      for (const a of [place, mood]) {
        a.clearUpdateRanges()
        a.addUpdateRange(0, counts[k]! * 4)
        a.needsUpdate = true
      }
    })
  }

  /** Najbliższe osoby i czoła pociągów rozgarniają trawę */
  #trample(f: Frame): void {
    const feet = shared.uFeet.value
    let n = 0
    const put = (x: number, y: number, r: number, force: number): void => {
      if (n < FEET) feet[n++]!.set(x, y, r, force)
    }
    if (f.stage.inside > 0.5 && f.riding === null) put(f.x, f.y, 0.3, 0.8)
    for (const w of world.players.values()) {
      if (w.info.riding === null && Math.abs(w.x - f.x) < 14 && Math.abs(w.y - f.y) < 14) put(w.x, w.y, 0.34, 1)
    }
    while (n < FEET) feet[n++]!.set(0, 0, 0.01, 0)
  }
}

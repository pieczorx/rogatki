import {Color} from 'three'
import {BIOME, BIOME_IDS, type BiomeId} from '../../shared/biomy.ts'
import {chunkAt, tileIndex} from '../../shared/geo.ts'
import {Terrain} from '../../shared/worldgen.ts'
import type {Blend} from '../../shared/worldgen.ts'
import {world} from '../world.ts'
import {rgb} from './kit.ts'

/** Barwy krain: jedno miejsce dla ziemi, trawy, horyzontu i mapy, żeby wszędzie były te same. */
export type Tone = readonly [number, number, number]
export const mixTone = (a: Tone, b: Tone, t: number): Tone => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]

type Three = readonly [string, string, string]
interface Look {
  /** Dwa odcienie, między którymi przechodzi szum, i trzeci na plamy */
  grass: Three
  forest?: Three
  field?: Three
  hill?: Three
  beach?: Three
  /** Warstwy skał od dołu */
  rock?: readonly string[]
  /** Jak gruba jest jedna warstwa skały */
  layer?: number
  /** Wydeptana ziemia: ścieżki i prześwity w lesie */
  dirt?: string
  /** Mokry brzeg */
  shore?: readonly [string, string]
  /** Korony drzew widziane z daleka */
  trees: readonly [string, string]
  /** Źdźbła; na łąkach mają własne kolory */
  blade: string
  /** Kolor na mapie */
  map: string
}

const GREY = ['#8d8378', '#a3937c', '#7f7a78', '#b09d82', '#90857d', '#9d7f69', '#a69c92', '#86817f']
const RED = ['#9c4a30', '#c96a40', '#a8522f', '#e0a06c', '#b85a36', '#8c4029', '#d8824f', '#c46240']
const BASALT = ['#474046', '#5a5156', '#3c363b', '#675b5d', '#4f474c', '#39343a', '#5e5254', '#454045']
const ICY = ['#a9c4da', '#c4d8e8', '#8fb2ce', '#d6e5f0', '#b4cde0', '#9dbcd4', '#cfe0ec', '#bdd3e4']

const LOOKS: Readonly<Record<BiomeId, Look>> = {
  laki: {
    grass: ['#7f9f47', '#93a951', '#6b8f3f'],
    forest: ['#5f7239', '#6e6a3c', '#54682f'],
    field: ['#94744d', '#84653f', '#a1845a'],
    hill: ['#8b9b4e', '#a19f5c', '#7a8d47'],
    trees: ['#4a6b34', '#3d5e33'],
    blade: '#86a348',
    map: '#a9c46c'
  },
  puszcza: {
    grass: ['#5f7f39', '#6f8a42', '#4d6d30'],
    forest: ['#4a5f2f', '#5c5a33', '#3f5628'],
    trees: ['#3b5a2c', '#2f4d28'],
    blade: '#6b8c3c',
    map: '#5f8a4a'
  },
  bor: {
    grass: ['#8c9450', '#a59c62', '#7a8646'],
    forest: ['#8a8250', '#9a8a58', '#76793f'],
    dirt: '#c2a878',
    trees: ['#5a7440', '#4c683c'],
    blade: '#9a9f56',
    map: '#8fa468'
  },
  bagna: {
    grass: ['#6a7440', '#7c7d48', '#555f36'],
    forest: ['#4f5a34', '#5e5a38', '#434f2d'],
    dirt: '#5d4f38',
    shore: ['#5f5a3a', '#6d6442'],
    trees: ['#4b5c36', '#5f6a40'],
    blade: '#848a42',
    map: '#7d8a5a'
  },
  wrzosowiska: {
    grass: ['#8f7a78', '#a583a0', '#7f8150'],
    hill: ['#97799a', '#ab88a8', '#84834f'],
    forest: ['#7a7250', '#86706c', '#6b6d45'],
    dirt: '#8a7a68',
    trees: ['#7b6a78', '#6c7048'],
    blade: '#a87f9c',
    map: '#bb93bd'
  },
  lawenda: {
    grass: ['#a0a45e', '#b7b06c', '#8f985a'],
    field: ['#a68c62', '#9a7f58', '#b39a70'],
    forest: ['#8c9058', '#9c9560', '#7c8450'],
    beach: ['#e3d2a4', '#d8c08c', '#eadcb6'],
    dirt: '#c8ab7c',
    trees: ['#7e9068', '#4c6a42'],
    blade: '#aaa85c',
    map: '#ab94dc'
  },
  step: {
    grass: ['#b4ad5a', '#c6bb6c', '#a19c4e'],
    field: ['#a98c54', '#9a7c48', '#b89a60'],
    dirt: '#c0a468',
    trees: ['#a09c50', '#8e9048'],
    blade: '#cdbd66',
    map: '#d3cb7a'
  },
  sawanna: {
    grass: ['#b99c56', '#c8ae66', '#a98a4a'],
    forest: ['#a88e4e', '#b69a58', '#957c42'],
    beach: ['#e2c288', '#d6b074', '#ebd09c'],
    dirt: '#b07c50',
    shore: ['#a87844', '#b88a52'],
    trees: ['#8f9446', '#a39c4a'],
    blade: '#dcae50',
    map: '#e2ba62'
  },
  pustynia: {
    grass: ['#e2c288', '#ecd09c', '#d6b076'],
    hill: ['#e6b86e', '#efca86', '#d6a45c'],
    forest: ['#d8b56c', '#e0c07c', '#b8a45c'],
    beach: ['#efd298', '#e4c080', '#f5dfae'],
    rock: ['#d09a5c', '#e2b274', '#c08a50', '#ecc48a', '#d8a466', '#b87e48', '#e6ba7e', '#c89254'],
    dirt: '#d8a45e',
    shore: ['#b89a5c', '#a8a05c'],
    trees: ['#7f9a4c', '#c8ac62'],
    blade: '#d8bc70',
    map: '#f3d796'
  },
  kanion: {
    grass: ['#cd7c4c', '#dc9462', '#b9643a'],
    hill: ['#c46c40', '#d98a58', '#ad5834'],
    forest: ['#bb7a4a', '#c88a58', '#a26a40'],
    beach: ['#dfa878', '#d09464', '#eabc90'],
    rock: RED,
    layer: 0.42,
    dirt: '#a8522f',
    shore: ['#9c5a38', '#b0704a'],
    trees: ['#8c8a4a', '#b8784a'],
    blade: '#c8a052',
    map: '#d67a4c'
  },
  tundra: {
    grass: ['#93925e', '#a89a68', '#8c6c4a'],
    hill: ['#9c9868', '#b0a478', '#94785a'],
    forest: ['#8a8456', '#98885c', '#7a744c'],
    beach: ['#b8ae98', '#a89e8a', '#c8c0ac'],
    dirt: '#8f8468',
    shore: ['#80785a', '#928a70'],
    trees: ['#9a7a48', '#8a8a58'],
    blade: '#a89c5c',
    map: '#b9b796'
  },
  tajga: {
    grass: ['#5f7650', '#71805a', '#4f6746'],
    forest: ['#4c5f42', '#5a5c44', '#5f7a66'],
    hill: ['#6f8060', '#828a6c', '#5f7254'],
    trees: ['#3a5a48', '#dfe8ee'],
    blade: '#6f8a58',
    map: '#6d9686'
  },
  lodowiec: {
    grass: ['#edf3f9', '#f8fbfd', '#d3e4f1'],
    hill: ['#e4eef6', '#f4f8fc', '#c8dcec'],
    beach: ['#dce8f2', '#cbdcea', '#eaf2f8'],
    rock: ICY,
    layer: 0.6,
    dirt: '#c4d8e8',
    shore: ['#c0d6e6', '#d0e2ee'],
    trees: ['#dfeaf4', '#c4dcec'],
    blade: '#dce8f0',
    map: '#eef6fd'
  },
  dzungla: {
    grass: ['#4f7f36', '#619343', '#3f6c30'],
    forest: ['#3d5f2c', '#4f5c30', '#33542a'],
    beach: ['#d8c08a', '#c8ae78', '#e4d09e'],
    dirt: '#6b5030',
    shore: ['#5c5a34', '#6c6a3c'],
    trees: ['#357a34', '#4f9a3c'],
    blade: '#5f9c3c',
    map: '#4da05a'
  },
  bambus: {
    grass: ['#86a44a', '#9bb75a', '#74923f'],
    forest: ['#7d8f45', '#8f9a50', '#a89a5c'],
    dirt: '#a08c54',
    trees: ['#8fbc48', '#78a83e'],
    blade: '#9cc054',
    map: '#b0d873'
  },
  sakura: {
    grass: ['#8cb45c', '#a2c46e', '#e6a8bc'],
    forest: ['#93ac62', '#c898a0', '#f0bccb'],
    hill: ['#92b562', '#aac878', '#e2a4b8'],
    dirt: '#d8a8a8',
    trees: ['#f0a8bf', '#f8ccd8'],
    blade: '#9cc466',
    map: '#f4bfd0'
  },
  wulkan: {
    grass: ['#4d454a', '#5c5256', '#3d373c'],
    hill: ['#544a4e', '#64585a', '#423b40'],
    forest: ['#524a44', '#5e5448', '#454038'],
    beach: ['#4a4448', '#575054', '#3e383c'],
    rock: BASALT,
    layer: 0.55,
    dirt: '#6e4a3c',
    shore: ['#5a4c48', '#4c4444'],
    trees: ['#3a3436', '#5c6040'],
    blade: '#8a7a50',
    map: '#6a5f66'
  },
  solnisko: {
    grass: ['#f1e8e3', '#fbf6f2', '#eccfcb'],
    hill: ['#ece0da', '#f8f1ec', '#e4c4c0'],
    beach: ['#f4ebe6', '#ead9d4', '#fbf6f3'],
    rock: ['#eadfd8', '#f6eee9', '#dccbc6', '#fbf6f2', '#e6cfc9', '#f0e4de', '#d8c4be', '#f4e8e2'],
    dirt: '#d9c4b8',
    shore: ['#e6b8b4', '#efd2cc'],
    trees: ['#eadfd8', '#d8c8c0'],
    blade: '#c8b088',
    map: '#f7ece7'
  },
  tropiki: {
    grass: ['#7db852', '#95c862', '#e4d090'],
    forest: ['#73a348', '#8fae58', '#c8b878'],
    beach: ['#f6e4b6', '#fdf2d2', '#ecd49c'],
    rock: ['#a8937a', '#bca588', '#93806c', '#cab698', '#b09a80', '#8c7a66', '#c0aa8e', '#a08c74'],
    dirt: '#e6cc92',
    shore: ['#e0c88e', '#ecd8a4'],
    trees: ['#5cae48', '#7cc054'],
    blade: '#86c850',
    map: '#8fdfa0'
  },
  jesienny: {
    grass: ['#b08c40', '#c49c4a', '#a06a34'],
    forest: ['#a8683a', '#b8803e', '#8c4e2c'],
    field: ['#94744d', '#84653f', '#a1845a'],
    hill: ['#ac8a44', '#c0984c', '#9a6634'],
    dirt: '#8f5a30',
    trees: ['#d07a30', '#b84a28'],
    blade: '#c89c44',
    map: '#e39a4c'
  }
}

export interface Paint {
  land: Record<Terrain, readonly [Tone, Tone, Tone]>
  rock: readonly Tone[]
  layer: number
  dirt: Tone
  shore: readonly [Tone, Tone]
  trees: readonly [Tone, Tone]
  blade: Tone
  map: string
  /** Trawa żółknie jesienią i znika pod śniegiem. Gdzie zawsze jest ta sama pora, tam ziemia nie zmienia się wcale. */
  seasonal: boolean
  /** Na szczytach leży śnieg */
  capped: boolean
}

const three = (t: Three): readonly [Tone, Tone, Tone] => [rgb(t[0]), rgb(t[1]), rgb(t[2])]
const OCEAN = three(['#7d8a6c', '#5f7466', '#8f8f6c'])
const SEA = three(['#c2b184', '#a39a72', '#8d8f6d'])
const LAKE = three(['#a4946a', '#7f8160', '#8c7a58'])
const RIVER = three(['#a8977a', '#8b8270', '#77736a'])
const MOUNTAIN = three(['#9a9186', '#857f7c', '#a89a85'])
const PEAK = three(['#a39d98', '#8f8b8b', '#b0a596'])

const paintOf = (id: BiomeId): Paint => {
  const l = LOOKS[id]
  const {climate} = BIOME[id]
  return {
    land: {
      [Terrain.OCEAN]: OCEAN,
      [Terrain.SEA]: SEA,
      [Terrain.LAKE]: LAKE,
      [Terrain.RIVER]: RIVER,
      [Terrain.BEACH]: three(l.beach ?? ['#dcc793', '#cfb67f', '#e5d5a6']),
      [Terrain.GRASS]: three(l.grass),
      [Terrain.FIELD]: three(l.field ?? l.grass),
      [Terrain.FOREST]: three(l.forest ?? l.grass),
      [Terrain.HILL]: three(l.hill ?? l.grass),
      [Terrain.MOUNTAIN]: MOUNTAIN,
      [Terrain.PEAK]: PEAK
    },
    rock: (l.rock ?? GREY).map(rgb),
    layer: l.layer ?? 0.75,
    dirt: rgb(l.dirt ?? '#8e7049'),
    shore: [rgb(l.shore?.[0] ?? '#7c7a49'), rgb(l.shore?.[1] ?? '#a99467')],
    trees: [rgb(l.trees[0]), rgb(l.trees[1])],
    blade: rgb(l.blade),
    map: l.map,
    seasonal: climate === 'zwykly' || climate === 'chlod',
    capped: climate !== 'gorac'
  }
}
/** Barwy krain pod ich numerami */
export const PAINTS: readonly Paint[] = BIOME_IDS.map(paintOf)

let seed = NaN
const grids = new Map<number, Blend[]>()
/** Krainy na polu, z pamięci: pytają o nie ziemia, trawa i drzewa tego samego kawałka */
export function blendAt(x: number, y: number): Blend {
  if (world.gen.seed !== seed) {
    seed = world.gen.seed
    grids.clear()
  }
  const key = chunkAt(x, y)
  let grid = grids.get(key)
  if (!grid) {
    if (grids.size > 120) grids.clear()
    grids.set(key, (grid = []))
  }
  return (grid[tileIndex(x, y)] ??= world.gen.blend(x + 0.5, y + 0.5))
}

/** Numer krainy, której rośliny rosną na polu. Przy granicy losuje się go z udziałem sąsiadki, więc lasy się przenikają. */
export const mingled = (x: number, y: number, roll: number): number => {
  const {a, b, t} = blendAt(x, y)
  return roll < t ? b : a
}

/** Czy śnieg leży tu cały rok, więc drzewo liściaste wyglądałoby na pomyłkę */
export const zimno = (x: number, y: number): boolean => ['chlod', 'mroz'].includes(BIOME[BIOME_IDS[blendAt(x, y).a]!].climate)

const probe = new Color()
const murawy = new Map<string, string>()
/** Zieleń posadzona przez ludzi, podana jak dla łąki: w innej krainie zmienia się tak samo jak ziemia obok */
export function murawa(color: string, x: number, y: number): string {
  const m = blendAt(x, y)
  const t = Math.round(m.t * 12) / 12
  if (!m.a && !t) return color
  const key = `${color} ${m.a} ${m.b} ${t}`
  let out = murawy.get(key)
  if (!out) {
    const [own, tu, laka] = [rgb(color), blended({...m, t}, p => p.land[Terrain.GRASS][0]), PAINTS[0]!.land[Terrain.GRASS][0]]
    const part = (i: 0 | 1 | 2): number => Math.min(1, (own[i] * tu[i]) / laka[i])
    out = `#${probe.setRGB(part(0), part(1), part(2)).getHexString()}`
    murawy.set(key, out)
  }
  return out
}

/** Barwa pomieszana z dwóch krain */
export const blended = (m: Blend, pick: (p: Paint) => Tone): Tone => {
  const own = pick(PAINTS[m.a]!)
  return m.t > 0.01 ? mixTone(own, pick(PAINTS[m.b]!), m.t) : own
}

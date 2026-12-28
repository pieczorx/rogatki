import {BIOME_IDS, type BiomeId} from '../../shared/biomy.ts'
import type {Shape} from './kit.ts'
import {type FloraKind, floraShape} from './models/krainy.ts'
import {rockShape, screeShape, type TreeKind, treeShape} from './models/nature.ts'

/** Co rośnie w krainach poza łąkami. Łąki mają własne reguły w `nature.ts`, bo są starsze niż mapa. */
type Tree = `drzewo:${TreeKind}`
export type Growth = FloraKind | Tree | 'skala' | 'piarg'
/** Co i jak często względem reszty listy */
type Mix = readonly (readonly [Growth, number])[]

export interface Flora {
  /** Drzewa w lesie i szansa, że pole je dostanie */
  trees: Mix
  wood: number
  /** Pod drzewami, obok drzewa */
  under: Mix
  dense: number
  /** Na otwartym terenie */
  open: Mix
  sparse: number
  /** Zagajniki na otwartym terenie */
  grove?: Mix
  /** Obrzeża wzgórz i niskie półki skalne */
  slope?: Mix
  /** Na wysokich graniach */
  crest?: Mix
  /** Całe pola jednej uprawy zamiast działek */
  field?: Mix
  /** Tuż nad wodą */
  bank?: Mix
  /** Na plaży */
  sand?: Mix
  /** Stoi w płytkiej wodzie */
  afloat?: Mix
  drift?: number
  /** Rzadkie osobliwości, po jednej na paręset pól */
  odd?: Mix
  /** W ogródkach wsi i miast */
  garden: Mix
  /** Trzciny i lilie przy brzegu */
  reeds?: boolean
}

const FLORAS: Readonly<Record<Exclude<BiomeId, 'laki'>, Flora>> = {
  puszcza: {
    trees: [
      ['drzewo:dab', 6],
      ['drzewo:lipa', 3],
      ['drzewo:swierk', 3],
      ['drzewo:brzoza', 1],
      ['drzewo:suche', 0.4]
    ],
    wood: 0.82,
    under: [
      ['drzewo:krzak', 4],
      ['muchomor', 1.6],
      ['drzewo:kloda', 1],
      ['drzewo:choinka', 2],
      ['skala', 0.8],
      ['paproc', 1]
    ],
    dense: 0.42,
    open: [
      ['drzewo:krzak', 5],
      ['drzewo:dab', 2],
      ['muchomor', 1],
      ['drzewo:kloda', 1]
    ],
    sparse: 0.16,
    odd: [['muchomor', 1]],
    garden: [
      ['drzewo:jablon', 2],
      ['drzewo:lipa', 1],
      ['muchomor', 1]
    ],
    reeds: true
  },
  bor: {
    trees: [
      ['drzewo:sosna', 9],
      ['drzewo:brzoza', 1],
      ['drzewo:swierk', 0.7]
    ],
    wood: 0.72,
    under: [
      ['wrzos', 3],
      ['drzewo:choinka', 2],
      ['muchomor', 0.5],
      ['mrowisko', 0.7],
      ['drzewo:pien', 0.8]
    ],
    dense: 0.24,
    open: [
      ['wrzos', 3],
      ['drzewo:sosna', 2],
      ['drzewo:choinka', 1.5],
      ['mrowisko', 0.4]
    ],
    sparse: 0.13,
    odd: [
      ['namiot', 2],
      ['mrowisko', 1]
    ],
    garden: [
      ['drzewo:sosna', 1],
      ['drzewo:kwitnacy', 1],
      ['wrzos', 1]
    ],
    reeds: true
  },
  bagna: {
    trees: [
      ['cyprysnik', 6],
      ['drzewo:wierzba', 3],
      ['drzewo:suche', 2]
    ],
    wood: 0.5,
    under: [
      ['drzewo:krzak', 3],
      ['drzewo:kloda', 1],
      ['muchomor', 0.6]
    ],
    dense: 0.24,
    open: [
      ['drzewo:krzak', 4],
      ['drzewo:suche', 1.4],
      ['cyprysnik', 1.2],
      ['drzewo:kloda', 0.8]
    ],
    sparse: 0.13,
    afloat: [['cyprysnik', 1]],
    drift: 0.07,
    odd: [['kalosz', 1]],
    garden: [
      ['drzewo:wierzba', 1],
      ['drzewo:krzak', 2]
    ],
    reeds: true
  },
  wrzosowiska: {
    trees: [
      ['drzewo:brzoza', 3],
      ['drzewo:sosna', 2]
    ],
    wood: 0.5,
    under: [['wrzos', 1]],
    dense: 0.6,
    open: [
      ['wrzos', 20],
      ['drzewo:brzoza', 0.5],
      ['skala', 0.8],
      ['menhir', 0.25]
    ],
    sparse: 0.52,
    slope: [
      ['wrzos', 6],
      ['skala', 1]
    ],
    odd: [['menhir', 1]],
    garden: [
      ['wrzos', 3],
      ['drzewo:brzoza', 1]
    ],
    reeds: true
  },
  lawenda: {
    trees: [
      ['oliwka', 5],
      ['cyprys', 3]
    ],
    wood: 0.55,
    under: [['krzakLawendy', 1]],
    dense: 0.3,
    open: [
      ['krzakLawendy', 6],
      ['cyprys', 1.4],
      ['oliwka', 1.2],
      ['skala', 0.4]
    ],
    sparse: 0.14,
    field: [['lawenda', 1]],
    garden: [
      ['krzakLawendy', 3],
      ['cyprys', 1],
      ['oliwka', 1]
    ],
    reeds: true
  },
  step: {
    trees: [['drzewo:suche', 1]],
    wood: 0.2,
    under: [['ostnica', 1]],
    dense: 0.8,
    open: [
      ['ostnica', 24],
      ['biegacz', 0.7],
      ['skala', 0.4],
      ['drzewo:krzak', 0.5]
    ],
    sparse: 0.42,
    odd: [
      ['kamienStepowy', 2],
      ['biegacz', 1]
    ],
    garden: [
      ['ostnica', 2],
      ['drzewo:topola', 1]
    ],
    reeds: true
  },
  sawanna: {
    trees: [
      ['akacja', 7],
      ['baobab', 1]
    ],
    wood: 0.34,
    under: [
      ['sloniowa', 6],
      ['termitiera', 0.6]
    ],
    dense: 0.4,
    open: [
      ['sloniowa', 22],
      ['akacja', 2],
      ['baobab', 0.5],
      ['termitiera', 0.8],
      ['krzakSuchy', 0.8]
    ],
    sparse: 0.36,
    odd: [
      ['baobab', 2],
      ['kosci', 1]
    ],
    garden: [
      ['akacja', 1],
      ['sloniowa', 2]
    ],
    reeds: true
  },
  pustynia: {
    trees: [
      ['saguaro', 5],
      ['opuncja', 3],
      ['beczka', 2]
    ],
    wood: 0.32,
    under: [
      ['beczka', 1],
      ['krzakSuchy', 1]
    ],
    dense: 0.1,
    open: [
      ['wydma', 6],
      ['saguaro', 1.6],
      ['krzakSuchy', 1.6],
      ['opuncja', 0.9],
      ['beczka', 0.9],
      ['kosci', 0.4]
    ],
    sparse: 0.1,
    bank: [
      ['daktylowiec', 3],
      ['sloniowa', 4]
    ],
    odd: [['kosci', 1]],
    garden: [
      ['daktylowiec', 2],
      ['opuncja', 1]
    ]
  },
  kanion: {
    trees: [
      ['krzakSuchy', 4],
      ['iglica', 2],
      ['grzybek', 1.4],
      ['saguaro', 1]
    ],
    wood: 0.36,
    under: [['glazCzerwony', 1]],
    dense: 0.1,
    open: [
      ['krzakSuchy', 5],
      ['glazCzerwony', 3.4],
      ['iglica', 1.1],
      ['grzybek', 0.7],
      ['saguaro', 0.8]
    ],
    sparse: 0.1,
    slope: [
      ['glazCzerwony', 3],
      ['krzakSuchy', 2]
    ],
    crest: [
      ['krzakSuchy', 2],
      ['glazCzerwony', 1],
      ['grzybek', 0.4]
    ],
    bank: [
      ['krzakSuchy', 1],
      ['sloniowa', 2]
    ],
    odd: [
      ['lukSkalny', 3],
      ['kosci', 1]
    ],
    garden: [
      ['saguaro', 1],
      ['opuncja', 1]
    ]
  },
  tundra: {
    trees: [
      ['karzelek', 4],
      ['drzewo:choinka', 1]
    ],
    wood: 0.6,
    under: [['porost', 1]],
    dense: 0.5,
    open: [
      ['porost', 9],
      ['karzelek', 7],
      ['skala', 1.4],
      ['zaspa', 1.6]
    ],
    sparse: 0.24,
    slope: [
      ['skala', 2],
      ['porost', 3]
    ],
    afloat: [['kra', 1]],
    drift: 0.012,
    odd: [['kopiec', 1]],
    garden: [
      ['karzelek', 2],
      ['kopiec', 0.3]
    ]
  },
  tajga: {
    trees: [
      ['swierkSnieg', 8],
      ['drzewo:swierk', 3],
      ['drzewo:suche', 0.5]
    ],
    wood: 0.84,
    under: [
      ['drzewo:choinka', 3],
      ['drzewo:kloda', 1],
      ['zaspa', 1.2],
      ['mrowisko', 0.3]
    ],
    dense: 0.26,
    open: [
      ['swierkSnieg', 3],
      ['drzewo:choinka', 2],
      ['zaspa', 2],
      ['skala', 1]
    ],
    sparse: 0.16,
    slope: [['swierkSnieg', 1]],
    odd: [
      ['namiot', 1],
      ['balwan', 1]
    ],
    garden: [
      ['swierkSnieg', 2],
      ['balwan', 0.6]
    ]
  },
  lodowiec: {
    trees: [
      ['lodowaIglica', 3],
      ['lodowaBryla', 2],
      ['swierkSnieg', 1.6]
    ],
    wood: 0.4,
    under: [['zaspa', 1]],
    dense: 0.3,
    open: [
      ['zaspa', 6],
      ['lodowaBryla', 1.5],
      ['lodowaIglica', 1.2]
    ],
    sparse: 0.09,
    slope: [
      ['zaspa', 2],
      ['lodowaIglica', 1]
    ],
    crest: [['lodowaIglica', 1]],
    afloat: [['kra', 1]],
    drift: 0.1,
    odd: [
      ['iglo', 2],
      ['balwan', 2]
    ],
    garden: [
      ['balwan', 1],
      ['zaspa', 2]
    ]
  },
  dzungla: {
    trees: [
      ['olbrzym', 5],
      ['bananowiec', 2.4],
      ['palma', 1.6],
      ['paproc', 1.4]
    ],
    wood: 0.62,
    under: [
      ['monstera', 4],
      ['paproc', 2.4],
      ['bananowiec', 1]
    ],
    dense: 0.46,
    open: [
      ['monstera', 4],
      ['paproc', 3],
      ['bananowiec', 2],
      ['palma', 1]
    ],
    sparse: 0.32,
    bank: [
      ['paproc', 2],
      ['monstera', 2]
    ],
    afloat: [['namorzyn', 1]],
    drift: 0.09,
    odd: [['posag', 1]],
    garden: [
      ['bananowiec', 2],
      ['monstera', 2],
      ['palma', 1]
    ],
    reeds: true
  },
  bambus: {
    trees: [
      ['bambus', 9],
      ['klon', 0.35]
    ],
    wood: 0.76,
    under: [
      ['ped', 3],
      ['paproc', 1],
      ['skala', 0.4]
    ],
    dense: 0.2,
    open: [
      ['bambus', 3],
      ['ped', 2],
      ['paproc', 1],
      ['skala', 0.6]
    ],
    sparse: 0.14,
    slope: [['herbata', 1]],
    odd: [
      ['lampionKamienny', 3],
      ['torii', 1]
    ],
    garden: [
      ['bambus', 2],
      ['lampionKamienny', 1]
    ],
    reeds: true
  },
  sakura: {
    trees: [
      ['kwitnaca', 9],
      ['drzewo:sosna', 0.8],
      ['bambus', 0.6]
    ],
    wood: 0.58,
    under: [
      ['drzewo:kwitnacy', 2],
      ['skala', 0.6]
    ],
    dense: 0.16,
    open: [
      ['kwitnaca', 4],
      ['drzewo:kwitnacy', 2],
      ['skala', 0.6]
    ],
    sparse: 0.08,
    slope: [
      ['kwitnaca', 2],
      ['herbata', 1]
    ],
    odd: [
      ['torii', 2],
      ['lampionKamienny', 3]
    ],
    garden: [
      ['kwitnaca', 3],
      ['lampionKamienny', 1]
    ],
    reeds: true
  },
  wulkan: {
    trees: [
      ['zweglone', 5],
      ['bazalt', 2]
    ],
    wood: 0.42,
    under: [['zuzel', 1]],
    dense: 0.16,
    open: [
      ['zuzel', 4],
      ['bazalt', 2.6],
      ['zweglone', 1.4],
      ['fumarola', 0.8]
    ],
    sparse: 0.12,
    slope: [
      ['zuzel', 2],
      ['bazalt', 1]
    ],
    odd: [['fumarola', 1]],
    garden: [
      ['zuzel', 1],
      ['krzakSuchy', 2]
    ]
  },
  solnisko: {
    trees: [['solnaWieza', 1]],
    wood: 0.3,
    under: [['solnaPlyta', 1]],
    dense: 0.3,
    open: [
      ['solnaPlyta', 16],
      ['solnaWieza', 1.1],
      ['solnaKupa', 1],
      ['krzakSuchy', 0.3]
    ],
    sparse: 0.3,
    odd: [
      ['kosci', 1],
      ['solnaWieza', 1]
    ],
    garden: [
      ['solnaKupa', 1],
      ['krzakSuchy', 2]
    ]
  },
  tropiki: {
    trees: [
      ['palma', 6],
      ['bananowiec', 2],
      ['monstera', 1.4]
    ],
    wood: 0.52,
    under: [
      ['monstera', 3],
      ['paproc', 1]
    ],
    dense: 0.22,
    open: [
      ['palma', 4],
      ['monstera', 3],
      ['bananowiec', 1]
    ],
    sparse: 0.14,
    sand: [
      ['palma', 5],
      ['lezak', 1],
      ['skala', 0.7]
    ],
    afloat: [['namorzyn', 1]],
    drift: 0.05,
    odd: [['wrak', 1]],
    garden: [
      ['palma', 3],
      ['monstera', 2],
      ['lezak', 0.4]
    ]
  },
  jesienny: {
    trees: [
      ['klon', 9],
      ['drzewo:suche', 0.4]
    ],
    wood: 0.74,
    under: [
      ['muchomor', 1.6],
      ['drzewo:kloda', 0.7],
      ['drzewo:pien', 0.7],
      ['dynia', 0.4]
    ],
    dense: 0.16,
    open: [
      ['klon', 4],
      ['dynia', 1],
      ['muchomor', 0.7],
      ['skala', 0.4]
    ],
    sparse: 0.075,
    slope: [['klon', 1]],
    odd: [['dynia', 1]],
    garden: [
      ['klon', 1],
      ['dynia', 2]
    ],
    reeds: true
  }
}
/** Flora pod numerem krainy; łąki nie mają swojej */
export const FLORA_OF: readonly (Flora | null)[] = BIOME_IDS.map(id => (id === 'laki' ? null : FLORAS[id]))

/** Losuje z listy; `roll` 0-1 */
export function pickFrom(mix: Mix, roll: number): Growth {
  let left = roll * mix.reduce((sum, [, share]) => sum + share, 0)
  for (const [what, share] of mix) if ((left -= share) < 0) return what
  return mix[0]![0]
}

export function growthShape(what: Growth, seed: number): Shape {
  if (what === 'skala') return rockShape(seed)
  if (what === 'piarg') return screeShape(seed)
  return what.startsWith('drzewo:') ? treeShape(what.slice(7) as TreeKind, seed) : floraShape(what as FloraKind, seed)
}

/** Te stoją prosto, bo mają przód albo rzędy */
export const LINED: ReadonlySet<Growth> = new Set<Growth>(['lawenda', 'herbata'])

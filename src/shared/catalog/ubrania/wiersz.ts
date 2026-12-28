import type {BiomeId} from '../../biomy.ts'
import type {CutId} from '../ubrania.ts'

/** Farbiarnia: kilkadziesiąt zgaszonych barw, żeby każda para rzeczy do siebie pasowała */
export const FARBY = {
  czarny: '#26242d',
  bialy: '#f7f5ee',
  krem: '#efe3c8',
  szary: '#8f949c',
  grafit: '#4a4e58',
  srebro: '#c3c9d2',
  granat: '#24345c',
  niebieski: '#2f6fb0',
  blekit: '#8fc0dc',
  turkus: '#2fa8a0',
  mieta: '#8fd0b4',
  zielen: '#3f7a4a',
  trawa: '#6aa84a',
  khaki: '#83805a',
  oliwka: '#56603a',
  zolty: '#f2c21a',
  musztarda: '#c9973a',
  zloto: '#d9a93c',
  pomarancz: '#e8762c',
  ceglasty: '#b4502f',
  czerwien: '#cf352d',
  bordo: '#7a2433',
  roz: '#ea8fae',
  fuksja: '#cf3f86',
  fiolet: '#6a4a9a',
  lila: '#b49ad0',
  bez: '#cdb58f',
  piasek: '#dcc79c',
  braz: '#6f4528',
  czekolada: '#43291d',
  koniak: '#a8642f',
  neon: '#d6f03a',
  jeans: '#4a6c9c',
  jeansc: '#2f4568',
  jeansj: '#8fb0cc',
  losos: '#f0a080'
} as const
export type Farba = keyof typeof FARBY

/**
 * Gdzie to wisi, po literze na sklep. Outlet i centrum handlowe wybierają same z rzeczy z metką.
 * Małe litery to nowe sklepy z półki „moda”, a duże to te, które już stoją.
 */
export const LITERY = {
  c: 'ciucholand',
  w: 'na-wage',
  b: 'bazar',
  s: 'sieciowka',
  t: 'klapkownia',
  p: 'sport-kanapa',
  m: 'militaria',
  g: 'garnitury',
  u: 'suknie',
  k: 'berety',
  a: 'atelier',
  l: 'luj-wita',
  i: 'bielizna',
  d: 'przebieralnia',
  r: 'skarpeciarnia',
  O: 'odziezowy',
  K: 'kapelusznik',
  B: 'obuwniczy',
  S: 'sportowy',
  D: 'dom-mody',
  Y: 'optyk',
  J: 'jubiler-lux',
  V: 'kram',
  T: 'targ-krainy',
  Z: 'zegarmistrz'
} as const

export interface Dodatki {
  print?: string
  level?: number
  biome?: BiomeId
  /** Jak dobrze grzeje, 0-1 */
  warm?: number
  /** Jak dobrze trzyma suchość, 0-1 */
  wet?: number
}

/** Jedna rzecz na wieszaku; `id` bez przedrostka, a kolory to nazwy z farbiarni: główny, drugi, ozdobny */
export type Wiersz = readonly [
  id: string,
  name: string,
  cut: CutId,
  brand: string,
  colors: string,
  price: number,
  gdzie: string,
  joke: string,
  o?: Dodatki
]

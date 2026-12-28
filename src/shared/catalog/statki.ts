import type {Fuel} from './auta.ts'
import type {Goods} from './types.ts'

export type StatekGroup = 'drewno' | 'zagiel' | 'motor' | 'jacht' | 'praca' | 'pasazer' | 'wojenny' | 'mem'

/** Najmniejsza woda, na której statek się zmieści: rzeka, jezioro albo morze */
export type Akwen = 'rzeka' | 'jezioro' | 'morze'

export interface StatekType {
  id: string
  name: string
  /** Prawdziwy statek, na który mruga nazwa */
  real?: string
  group: StatekGroup
  price: number
  level: number
  /** Długość i szerokość kadłuba w polach */
  length: number
  width: number
  water: Akwen
  /** Pola na sekundę: na silniku albo na wiosłach */
  speed: number
  /** Dodatkowa prędkość pod żaglem przy pełnym, dobrym wietrze; bez silnika `speed` to samo wiosłowanie */
  sail?: number
  fuel?: Fuel
  /** Ile pól przepłynie na pełnym baku */
  range?: number
  /** Ile osób wejdzie na pokład razem ze sternikiem; tyle miejsc daje `statekSeats` */
  seats: number
  /** Ile sztuk towaru mieści ładownia */
  hold?: number
  /** Co trzeba zwieźć do składu, zanim stocznia go zbuduje */
  materials?: Partial<Record<Goods, number>>
  colors: readonly string[]
  joke: string
}

export const STATEK_LIST: readonly StatekType[] = [
  {
    id: 'tratwa',
    name: 'Tratwa z palet',
    group: 'drewno',
    price: 180,
    level: 1,
    length: 0.9,
    width: 0.6,
    water: 'rzeka',
    speed: 1.9,
    seats: 2,
    hold: 4,
    colors: ['#c39a5f', '#a8703d', '#8a8f86'],
    joke: 'Palety zwrotne. Pasażerowie niekoniecznie.'
  },
  {
    id: 'omega',
    name: 'Łomega',
    real: 'Omega',
    group: 'zagiel',
    price: 2400,
    level: 3,
    length: 1.35,
    width: 0.44,
    water: 'jezioro',
    speed: 1.4,
    sail: 5,
    seats: 3,
    colors: ['#c4392c', '#2f78b7', '#1f8f5f', '#f0bf2a'],
    joke: 'Bom uczy pokory. Codziennie o tej samej wysokości.'
  },
  {
    id: 'motorowka',
    name: 'Motorówka Bajzlajner',
    real: 'Bayliner',
    group: 'motor',
    price: 7800,
    level: 5,
    length: 1.3,
    width: 0.48,
    water: 'rzeka',
    speed: 7.4,
    fuel: 'benzyna',
    range: 1500,
    seats: 4,
    colors: ['#2f78b7', '#d2382c', '#26262e', '#1f8f5f'],
    joke: 'Pół litra na sto metrów. Benzyny.'
  },
  {
    id: 'kuter',
    name: 'Kuter z Łustki',
    real: 'Kuter rybacki',
    group: 'praca',
    price: 16_000,
    level: 7,
    length: 2.3,
    width: 0.84,
    water: 'jezioro',
    speed: 4.6,
    fuel: 'benzyna',
    range: 3200,
    seats: 4,
    hold: 40,
    colors: ['#2f6f9c', '#1f8f5f', '#b5402f', '#33506b'],
    joke: 'Zapach dorsza w standardzie, bez dopłaty.'
  },
  {
    id: 'slonsiker',
    name: 'Jacht Słonsiker 60',
    real: 'Sunseeker',
    group: 'jacht',
    price: 96_000,
    level: 13,
    length: 3.1,
    width: 0.84,
    water: 'jezioro',
    speed: 8.2,
    fuel: 'benzyna',
    range: 2600,
    seats: 6,
    hold: 10,
    colors: ['#f4f1e8', '#1f3157', '#26262e', '#7a2f3a'],
    joke: 'Kupiony na firmę. Firma robi zdjęcia na jachcie.'
  },
  {
    id: 'prom',
    name: 'Prom Bielizna',
    real: 'Prom Bielik ze Świnoujścia',
    group: 'pasazer',
    price: 120_000,
    level: 14,
    length: 3.8,
    width: 1.5,
    water: 'jezioro',
    speed: 3.6,
    fuel: 'benzyna',
    range: 2800,
    seats: 8,
    hold: 60,
    colors: ['#1f5a8c', '#b5402f', '#1f8f5f', '#f0bf2a'],
    joke: 'Kolejka na prom jest dłuższa niż rejs. I ma własny bufet.'
  },
  {
    id: 'blyskotka',
    name: 'ORP Błyskotka',
    real: 'ORP Błyskawica',
    group: 'wojenny',
    price: 620_000,
    level: 22,
    length: 7,
    width: 0.94,
    water: 'morze',
    speed: 9,
    fuel: 'benzyna',
    range: 5000,
    seats: 6,
    hold: 40,
    colors: ['#8d9aa3', '#6f8794', '#a3a58f'],
    joke: 'Działa błyszczą, bo strzelać nie wolno, a polerować trzeba.'
  },
  {
    id: 'titanik',
    name: 'Titanik',
    real: 'RMS Titanic',
    group: 'mem',
    price: 2_400_000,
    level: 28,
    length: 14,
    width: 1.9,
    water: 'morze',
    speed: 6.5,
    fuel: 'benzyna',
    range: 9000,
    seats: 12,
    hold: 220,
    colors: ['#26262e', '#1f3157', '#5a2430'],
    joke: 'Niezatapialny. Tym razem mówimy to ciszej.'
  }
]
export const STATKI: ReadonlyMap<string, StatekType> = new Map(STATEK_LIST.map(s => [s.id, s]))
export function statekType(id: string): StatekType {
  const type = STATKI.get(id)
  if (!type) throw new Error(`Nieznany statek: ${id}`)
  return type
}

/** Które stocznie co budują: szopa tylko małe, dok to, co wejdzie na pochylnię, a duża wszystko, na co trzeba suwnicy */
const STOCZNIE: Readonly<Record<string, (s: StatekType) => boolean>> = {
  'stocznia-mala': s => s.length <= 1.7,
  stocznia: s => s.length > 1.1 && s.length <= 4.6,
  'stocznia-duza': s => s.length > 3.6
}
const offers = new Map(Object.entries(STOCZNIE).map(([id, builds]) => [id, STATEK_LIST.filter(builds).sort((a, b) => a.price - b.price)]))
/** Co można kupić w tym budynku, od najtańszego. Pusta lista znaczy, że to nie stocznia. */
export const statkiIn = (building: string): readonly StatekType[] => offers.get(building) ?? []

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
    colors: ['#b98a4f', '#8a5a33'],
    joke: 'Palety zwrotne. Pasażerowie niekoniecznie.'
  }
]
export const STATKI: ReadonlyMap<string, StatekType> = new Map(STATEK_LIST.map(s => [s.id, s]))
export function statekType(id: string): StatekType {
  const type = STATKI.get(id)
  if (!type) throw new Error(`Nieznany statek: ${id}`)
  return type
}

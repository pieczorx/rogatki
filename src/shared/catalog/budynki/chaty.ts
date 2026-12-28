import type {BuildingType} from '../buildings.ts'

/** Od tego zaczyna każda wieś i każdy gracz: deski, papa i dobre chęci */
export const CHATY: readonly BuildingType[] = [
  {
    id: 'papowka',
    name: 'Chata z papy',
    group: 'dom',
    size: 1,
    price: 160,
    level: 1,
    housing: 6,
    into: ['dom'],
    joke: 'Dach trzyma się na cegle i na słowie honoru.'
  }
]

/** Z tych chat generator układa świeżą wieś */
export const VILLAGE_HOMES: readonly string[] = ['papowka']

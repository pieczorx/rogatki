import type {BuildingType} from '../buildings.ts'

/** Wszystko nad wodą i na wodzie: stocznie sprzedają statki, a pomosty je trzymają. Co buduje która stocznia, mówi `statkiIn`. */
export const PORTY: readonly BuildingType[] = [
  {
    id: 'pomost',
    name: 'Pomost',
    group: 'uslugi',
    shelf: 'port',
    size: 2,
    plan: ['. ', '. '],
    price: 160,
    level: 1,
    mood: 0.01,
    onWater: true,
    deck: true,
    joke: 'Trzy deski skrzypią. Czwarta tylko udaje, że nie.'
  },
  {
    id: 'stocznia-mala',
    name: 'Szopa szkutnika',
    group: 'uslugi',
    shelf: 'port',
    size: 2,
    price: 650,
    level: 1,
    jobs: 4,
    mood: 0.02,
    nearWater: 2,
    river: true,
    joke: 'Tratwy, łódki i drzazgi. Drzazgi gratis.'
  },
  {
    id: 'przystan',
    name: 'Przystań',
    group: 'uslugi',
    shelf: 'port',
    size: 3,
    plan: ['. .', '. .', '#..'],
    price: 1900,
    level: 3,
    jobs: 3,
    mood: 0.05,
    visitors: 6,
    onWater: true,
    deck: true,
    joke: 'Bosman wszystko widział i nikomu nie powie.'
  }
]

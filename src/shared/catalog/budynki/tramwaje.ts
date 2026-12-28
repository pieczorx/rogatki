import type {BuildingType} from '../buildings.ts'

/** Zajezdnia: trzy tory wchodzą od frontu pod dach. Stawia ją narzędzie tramwajowe razem z torami, ale sam budynek też wolno. */
export const TRAMWAJE: readonly BuildingType[] = [
  {
    id: 'zajezdnia',
    name: 'Zajezdnia tramwajowa',
    group: 'uslugi',
    shelf: 'technika',
    size: 5,
    plan: ['#####', '#...#', '#...#', '#...#', '#...#'],
    real: 'Zajezdnia Chocianowice, Łódź',
    price: 7600,
    level: 4,
    jobs: 24,
    effect: {kind: 'maszynisci', power: 0.35, reach: 40},
    joke: 'Pierwszy tramwaj wyjeżdża o czwartej. Kawa o trzeciej.'
  }
]

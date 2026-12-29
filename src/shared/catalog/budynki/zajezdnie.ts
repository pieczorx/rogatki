import type {BuildingType} from '../buildings.ts'

/** Zajezdnie z placem od frontu: autobusy stoją na nim nosem do ulicy. Co która sprzedaje i ile mieści, mówi shared/zajezdnie.ts. */
const PLAC_4 = ['####', '....', '....', '....']
const PLAC_6 = ['######', '######', '......', '......', '......', '......']

export const ZAJEZDNIE: readonly BuildingType[] = [
  {
    id: 'zajezdnia-autobusowa',
    name: 'Zajezdnia autobusowa',
    group: 'uslugi',
    shelf: 'technika',
    size: 4,
    plan: PLAC_4,
    real: 'Zajezdnia Ostrobramska, Warszawa',
    price: 4200,
    level: 2,
    jobs: 12,
    effect: {kind: 'maszynisci', power: 0.2, reach: 30},
    joke: 'Autobusy wyjeżdżają punktualnie. O której, to już inna sprawa.'
  },
  {
    id: 'zajezdnia-trolejbusowa',
    name: 'Zajezdnia trolejbusowa',
    group: 'uslugi',
    shelf: 'technika',
    size: 4,
    plan: PLAC_4,
    real: 'Zajezdnia przy Zakręcie do Oksywia, Gdynia',
    price: 5600,
    level: 3,
    jobs: 14,
    effect: {kind: 'maszynisci', power: 0.2, reach: 30},
    joke: 'Na noc wszystkie pałąki w dół. Prąd też musi się wyspać.'
  },
  {
    id: 'zajezdnia-autobusowa-duza',
    name: 'Wielka zajezdnia autobusowa',
    group: 'uslugi',
    shelf: 'technika',
    size: 6,
    plan: PLAC_6,
    real: 'Zajezdnia Płaszów, Kraków',
    price: 14_500,
    level: 8,
    jobs: 40,
    effect: {kind: 'maszynisci', power: 0.35, reach: 50},
    joke: 'Dziesięć stanowisk i jedna myjnia. Kolejka do niej sięga przystanku.'
  },
  {
    id: 'zajezdnia-trolejbusowa-duza',
    name: 'Wielka zajezdnia trolejbusowa',
    group: 'uslugi',
    shelf: 'technika',
    size: 6,
    plan: PLAC_6,
    real: 'Zajezdnia przy Grunwaldzkiej, Lublin',
    price: 17_800,
    level: 9,
    jobs: 44,
    effect: {kind: 'maszynisci', power: 0.35, reach: 50},
    joke: 'Drutów tu tyle, że gołębie mają własny rozkład.'
  }
]

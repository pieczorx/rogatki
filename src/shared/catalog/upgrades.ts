import type {Upgrade} from '../protocol.ts'

export interface UpgradeType {
  id: Upgrade
  name: string
  what: string
  joke: string
  /** Cena jako część ceny pojazdu, ale nie mniej niż `min` */
  share: number
  min: number
}

export const UPGRADES: readonly UpgradeType[] = [
  {
    id: 'silnik',
    name: 'Mocniejszy silnik',
    what: 'Szybciej o 15%',
    joke: 'Mechanik mówi, że teraz „idzie jak zły”.',
    share: 0.35,
    min: 600
  },
  {id: 'fotele', name: 'Miękkie fotele', what: 'Bilet droższy o 15%', joke: 'Wzór tapicerki: dywan z autobusu.', share: 0.2, min: 300},
  {id: 'klima', name: 'Klimatyzacja', what: 'Bilet droższy o 10%', joke: 'Działa. Głównie zimą.', share: 0.15, min: 300},
  {
    id: 'zderzak',
    name: 'Zderzak z materaca',
    what: 'Zderzenie trwa krócej i kosztuje mniej',
    joke: 'Sprężyny z wersalki po babci.',
    share: 0.1,
    min: 250
  },
  {
    id: 'trabka',
    name: 'Klakson z ciężarówki',
    what: 'Kierowcy rozumieją dwa razy szybciej',
    joke: 'Słychać go w sąsiednim powiecie.',
    share: 0.08,
    min: 200
  },
  {id: 'plug', name: 'Pług śnieżny', what: 'Zimą jedzie jak latem', joke: 'Latem odgarnia grzybiarzy.', share: 0.12, min: 350}
]

export const upgradePrice = (u: UpgradeType, vehiclePrice: number): number =>
  Math.max(u.min, Math.round((vehiclePrice * u.share) / 10) * 10)

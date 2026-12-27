import type {Resource} from '../worldgen.ts'
import type {Goods} from './types.ts'

export type BuildingGroup = 'dom' | 'uslugi' | 'fabryka' | 'kurort' | 'wydobycie'

export interface BuildingType {
  id: string
  name: string
  group: BuildingGroup
  /** Bok kwadratu, w polach */
  size: 1 | 2 | 3
  /** Null = stawia się samo, nie da się go kupić */
  price: number | null
  /** Poziom gracza */
  level: number
  housing?: number
  jobs?: number
  /** Ilu gości na minutę chce tu przyjechać koleją */
  visitors?: number
  /** O ile szybciej rośnie miasto, 0.1 = 10% */
  mood?: number
  needs?: readonly Goods[]
  makes?: Goods
  /** Sztuk na minutę przy pełnej obsadzie */
  rate?: number
  /** Musi stać najwyżej tyle pól od jeziora albo morza */
  nearWater?: number
  /** Stawia się tylko na złożu */
  deposit?: Resource
  joke: string
}

const LIST: readonly BuildingType[] = [
  {
    id: 'dom',
    name: 'Dom',
    group: 'dom',
    size: 1,
    price: null,
    level: 1,
    housing: 6,
    joke: 'Kostka z czasów, gdy wszyscy mieli ten sam projekt.'
  },
  {
    id: 'kamienica',
    name: 'Kamienica',
    group: 'dom',
    size: 1,
    price: null,
    level: 1,
    housing: 22,
    joke: 'Z frontu zabytek, od podwórka też.'
  },
  {
    id: 'blok',
    name: 'Blok w pastelach',
    group: 'dom',
    size: 2,
    price: 2400,
    level: 3,
    housing: 120,
    joke: 'Morela, seledyn i łosoś na jednej ścianie.'
  },
  {id: 'wiezowiec', name: 'Wieżowiec', group: 'dom', size: 2, price: 16_000, level: 9, housing: 480, joke: 'Winda działa. W poniedziałki.'},

  {id: 'park', name: 'Park', group: 'uslugi', size: 2, price: 900, level: 2, mood: 0.12, visitors: 2, joke: 'Kaczki są w cenie.'},
  {
    id: 'targ',
    name: 'Targowisko',
    group: 'uslugi',
    size: 2,
    price: 1600,
    level: 2,
    mood: 0.1,
    jobs: 8,
    visitors: 5,
    joke: 'Skarpetki, trzy pary za dychę.'
  },
  {
    id: 'szkola',
    name: 'Tysiąclatka',
    group: 'uslugi',
    size: 2,
    price: 4200,
    level: 5,
    mood: 0.2,
    jobs: 16,
    visitors: 8,
    joke: 'Na parapecie paprotka, w szatni zapach.'
  },
  {
    id: 'pomnik',
    name: 'Pomnik Opóźnionego Pociągu',
    group: 'uslugi',
    size: 1,
    price: 3000,
    level: 4,
    mood: 0.1,
    visitors: 10,
    joke: 'Odsłonięcie przełożono o 40 minut.'
  },
  {
    id: 'stadion',
    name: 'Orlik',
    group: 'uslugi',
    size: 3,
    price: 12_000,
    level: 8,
    mood: 0.3,
    jobs: 20,
    visitors: 30,
    joke: 'Czwarta liga, ale emocje jak w pierwszej.'
  },

  {
    id: 'stolarnia',
    name: 'Fabryka meblościanek',
    group: 'fabryka',
    size: 2,
    price: 3500,
    level: 3,
    jobs: 24,
    needs: ['drewno'],
    makes: 'meble',
    rate: 10,
    joke: 'Wysoki połysk i miejsce na kryształy.'
  },
  {
    id: 'pierogarnia',
    name: 'Pierogarnia',
    group: 'fabryka',
    size: 2,
    price: 3000,
    level: 3,
    jobs: 20,
    needs: ['zboze'],
    makes: 'pierogi',
    rate: 12,
    joke: 'Babcia nadzoruje linię produkcyjną.'
  },
  {
    id: 'huta',
    name: 'Huta',
    group: 'fabryka',
    size: 3,
    price: 14_000,
    level: 6,
    jobs: 70,
    needs: ['wegiel', 'ruda'],
    makes: 'stal',
    rate: 16,
    joke: 'Widać ją z trzech powiatów.'
  },
  {
    id: 'jubiler',
    name: 'Pracownia bursztynu',
    group: 'fabryka',
    size: 1,
    price: 6000,
    level: 6,
    jobs: 12,
    needs: ['bursztyn'],
    makes: 'bizuteria',
    rate: 5,
    joke: 'Komar w środku podnosi cenę.'
  },

  {
    id: 'osrodek',
    name: 'Ośrodek wczasowy',
    group: 'kurort',
    size: 2,
    price: 5000,
    level: 4,
    jobs: 14,
    visitors: 26,
    mood: 0.05,
    nearWater: 4,
    joke: 'Turnus, dancing i zupa mleczna o ósmej.'
  },
  {
    id: 'smazalnia',
    name: 'Smażalnia',
    group: 'kurort',
    size: 1,
    price: 2200,
    level: 3,
    jobs: 6,
    visitors: 12,
    nearWater: 5,
    joke: 'Flądra na wagę. Waga tajna.'
  },
  {
    id: 'hotel',
    name: 'Hotel z widokiem na parawan',
    group: 'kurort',
    size: 2,
    price: 18_000,
    level: 8,
    jobs: 40,
    visitors: 70,
    nearWater: 4,
    joke: 'Miejsce na plaży trzeba zająć o szóstej.'
  },
  {
    id: 'aquapark',
    name: 'Aquapark',
    group: 'kurort',
    size: 3,
    price: 40_000,
    level: 12,
    jobs: 60,
    visitors: 150,
    mood: 0.1,
    nearWater: 6,
    joke: 'Jezioro obok jest za darmo, więc nikt tam nie chodzi.'
  },

  {
    id: 'wyrab',
    name: 'Tartak',
    group: 'wydobycie',
    size: 2,
    price: 1400,
    level: 2,
    makes: 'drewno',
    rate: 16,
    deposit: 'drewno',
    joke: 'Las rośnie, tartak też.'
  },
  {
    id: 'kopalnia',
    name: 'Kopalnia węgla',
    group: 'wydobycie',
    size: 2,
    price: 3200,
    level: 3,
    makes: 'wegiel',
    rate: 16,
    deposit: 'wegiel',
    joke: 'Orkiestra dęta gra za darmo.'
  },
  {
    id: 'odkrywka',
    name: 'Kopalnia rudy',
    group: 'wydobycie',
    size: 2,
    price: 4000,
    level: 5,
    makes: 'ruda',
    rate: 14,
    deposit: 'ruda',
    joke: 'Dziura, z której miasto jest dumne.'
  },
  {
    id: 'kombajn',
    name: 'Gospodarstwo',
    group: 'wydobycie',
    size: 2,
    price: 1100,
    level: 2,
    makes: 'zboze',
    rate: 18,
    deposit: 'zboze',
    joke: 'Kombajn Bizon, rocznik 1978, chodzi jak nowy.'
  },
  {
    id: 'polawiacz',
    name: 'Poławiacze bursztynu',
    group: 'wydobycie',
    size: 1,
    price: 4500,
    level: 5,
    makes: 'bursztyn',
    rate: 5,
    deposit: 'bursztyn',
    joke: 'Cztery wodery i jedna latarka.'
  }
]

export const BUILDINGS: ReadonlyMap<string, BuildingType> = new Map(LIST.map(b => [b.id, b]))
export const BUILDING_LIST = LIST
export const buildingType = (id: string): BuildingType => {
  const type = BUILDINGS.get(id)
  if (!type) throw new Error(`Nieznany budynek: ${id}`)
  return type
}

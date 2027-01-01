import {payLevel} from './balance.ts'
import type {Goods} from './catalog/types.ts'
import type {FindGroup} from './finds.ts'
import type {Msg} from './i18n/tlumacz.ts'

/** Zlecenia z tablicy na stacji: krótkie zadania z nagrodą i licznikiem czasu */

export type OrderKind =
  | 'goscie'
  | 'tesciowa'
  | 'towar'
  | 'zbior'
  | 'ryby'
  | 'zdjecia'
  | 'kierowcy'
  | 'objazd'
  | 'wyprawa'
  | 'kurier'
  | 'wspolne'

export interface Order {
  id: string
  kind: OrderKind
  title: Msg
  /** Co trzeba zrobić */
  task: Msg
  joke: string
  need: number
  done: number
  reward: number
  /** Ile ma trwać i do kiedy trwa; w ofercie `until` to 0 */
  time: number
  until: number
  /** Dokąd trzeba dotrzeć */
  place?: {x: number; y: number; name: string}
  town?: number
  group?: FindGroup
  /** Towar, który okoliczni przywiozą na peron, gdy ktoś weźmie kartkę */
  goods?: Goods
  /** Stacja, na której czeka teściowa */
  from?: number
  /** Teściowa już siedzi w pociągu */
  aboard?: boolean
  /** Stacje, na których cyrk już był */
  seen?: number[]
  /** We wspólnym zleceniu: ile z tego to moja robota */
  mine?: number
}

export const MAX_ORDERS = 3
/** Co pół doby na tablicy wiszą nowe kartki */
export const ORDER_SLOT_MS = 8 * 60_000

/** Tyle razy więcej płacą zlecenia, im wyższy poziom */
export const growth = (level: number): number => 1 + payLevel(level) * 0.14

/**
 * Za zlecenie na towar. Rośnie jak pozostałe, ale odległość liczy się tylko do pewnego miejsca: jeden wagon, który przez to samo
 * osiem minut wozi towar do jednej wsi, ma zawsze zarobić więcej, niż wynosi ta nagroda.
 */
export const haulReward = (level: number, far: number): number => (130 + Math.min(150, far)) * growth(level)

interface Flavor {
  title: string
  task: string
  joke: string
}

/** Grupy, które chcą dojechać do jednego miejsca. `{n}` to liczba osób, `{miasto}` to cel. */
export const GROUPS: readonly (Flavor & {size: number})[] = [
  {title: 'Wesele: {miasto}', task: 'Dowieź {n} gości', joke: 'Orkiestra już gra. Kotlety stygną.', size: 1},
  {title: 'Szkolna wycieczka: {miasto}', task: 'Dowieź {n} dzieci', joke: 'Połowa już zjadła kanapki.', size: 1.15},
  {title: 'Mecz B-klasy: {miasto}', task: 'Dowieź {n} kibiców', joke: 'Obie drużyny też jadą waszym pociągiem.', size: 1.3},
  {title: 'Zjazd wędkarzy: {miasto}', task: 'Dowieź {n} wędkarzy', joke: 'Każda ryba była większa.', size: 0.8},
  {title: 'Kurs tańca: {miasto}', task: 'Dowieź {n} tancerzy', joke: 'Ćwiczą w przejściu. Uwaga na stopy.', size: 0.7},
  {title: 'Pielgrzymka po pierogi: {miasto}', task: 'Dowieź {n} głodnych', joke: 'Z cebulką, oczywiście.', size: 1}
]

export const FORAGE: Record<FindGroup, Flavor> = {
  grzyby: {title: 'Zupa grzybowa', task: 'Znajdź {n} grzyby', joke: 'Muchomor też się liczy. Zje ktoś inny.'},
  owoce: {title: 'Konfitury babci', task: 'Znajdź {n} owoce', joke: 'Słoiki czekają od 1994.'},
  kwiaty: {title: 'Bukiet na wczoraj', task: 'Znajdź {n} kwiaty', joke: 'Ktoś zapomniał o rocznicy.'},
  las: {title: 'Szyszki na opał', task: 'Znajdź {n} rzeczy z lasu', joke: 'Gaz drogi, las za darmo.'},
  plaza: {title: 'Sklepik z pamiątkami', task: 'Znajdź {n} rzeczy z plaży', joke: 'Muszle znad morza, naklejki z hurtowni.'},
  swieta: {title: 'Święta tuż, tuż', task: 'Znajdź {n} świąteczne rzeczy', joke: 'Jak co roku: znienacka.'},
  zguby: {title: 'Biuro rzeczy znalezionych', task: 'Znajdź {n} zguby przy torach', joke: 'Prosimy nie przynosić teściowej.'}
}

export const FLAVORS = {
  tesciowa: {
    title: 'Teściowa z walizkami: {miasto}',
    task: 'Zawieź ją osobiście, bez stłuczki',
    joke: 'Trzy walizki i jedno zdanie na każdy temat.'
  },
  towar: {title: 'Pilny transport', task: 'Dostarcz {n} sztuk towaru', joke: 'Pierogi, meble, węgiel. Byle nie pomieszać.'},
  ryby: {title: 'Kolacja wójta', task: 'Złów {n} ryby', joke: 'But też oprawią, ale się nie liczy.'},
  zdjecia: {title: 'Gazeta szuka zdjęć', task: 'Zdobądź {n} nowe stemple', joke: 'Płacą od sztuki, chwalą od święta.'},
  kierowcy: {title: 'Akcja „Wyłam szlaban”', task: 'Uratuj {n} kierowców', joke: 'Ulotki nie pomogły.'},
  objazd: {title: 'Objazdowy cyrk', task: 'Zatrzymaj pociąg na {n} przystankach', joke: 'Lew ma bilet ulgowy.'},
  wyprawa: {title: 'Biała plama na mapie', task: 'Odkryj {n} kawałków mapy', joke: 'Kartograf wyszedł po bułki w 2003.'},
  kurier: {title: 'List polecony: {miasto}', task: 'Zanieś go do celu', joke: 'Awizo zostawiono, zanim list powstał.'},
  wspolne: {title: 'Koncert: {miasto}', task: 'Razem dowieźcie {n} osób', joke: 'Zespół gra jeden przebój. Cztery godziny.'}
} as const satisfies Record<string, Flavor>

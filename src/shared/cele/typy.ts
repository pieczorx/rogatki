import type {SightKind} from '../cudanatury.ts'
import type {BiomeId} from '../biomy.ts'
import type {Goods} from '../catalog/types.ts'
import type {Stat} from '../goals.ts'

/**
 * Cele po głównej liście. Lista `GOALS` prowadzi nową osobę krok po kroku, a tu każdy ma trzy cele naraz
 * i nigdy nie zostaje bez nich.
 */

/** Liczniki, które ktoś mierzy co jakiś czas z majątku i dziennika gracza, zamiast dodawać po jednym; zostaje największy wynik */
export const MIERZONE = [
  /** Stemple w albumie, razem z górskimi */
  'stemple',
  /** Rodzaje połowu */
  'okazy',
  'krainy',
  'krainy-stacje',
  'cuda-natury',
  /** Rodzaje misji, z których każdy jest zrobiony po trzy razy */
  'trojki',
  'rodzaje-budynkow',
  'modele',
  'rodzaje-towarow',
  /** Ludność największej własnej miejscowości */
  'mieszkancy',
  'uczelnie',
  /** Pola najdłuższej linii */
  'dluga-linia',
  'zarobek-pojazdu',
  /** Ile rodzajów pojazdów staje w jednym miejscu: pociąg, tramwaj, autobus i prom */
  'wezel',
  'linie-przystanku',
  /** Najdłuższa gra bez zderzenia, w minutach */
  'spokoj',
  /** Linie z trzema gwiazdkami naraz */
  'gwiazdki',
  /** Znajomi, do których przystanków jeździ własna linia */
  'wspolne-linie',
  // Słynne trasy
  'ekspres',
  'miasta-linii',
  'morza',
  'lod-palmy'
] as const
export type Mierzony = (typeof MIERZONE)[number]

/** Liczniki, które rosną po jednym jak wszystkie inne */
export type Doliczany =
  /** Kursy, w których pojazd z każdego przystanku ruszył pełny */
  | 'pelne-kursy'
  /** Turyści, którzy wysiedli przy cudzie świata właściciela pociągu */
  | 'turysci'
  /** Pola przejechane przez znajomego w cudzym pojeździe; liczą się właścicielowi */
  | 'podwozka'
  | 'gminy'
  | 'wyzwania'
  | 'pory'
  | 'tygodnie'

export type StatCelow = Mierzony | Doliczany

/** Trzy cele naraz mają być o czym innym, więc każdy ma swoją dziedzinę */
export type Dziedzina = 'kolej' | 'miasto' | 'wyprawa' | 'ludzie'

export interface CelDalej {
  /** Stoi w zapisie gracza, więc nie zmienia się nigdy */
  id: string
  text: string
  hint: string
  stat: Stat
  count: number
  dziedzina: Dziedzina
  /** Na wiele godzin: daje trzy razy tyle i zwykle tytuł */
  duzy?: true
  /** Wcześniej nie ma na to szans */
  level?: number
  /** Najpierw ten */
  po?: string
}

/** Cel, który gracz ma teraz w ręku */
export interface CelWReku {
  /** Z listy `CELE` albo `dokladka:<licznik>` */
  id: string
  stat: Stat
  ile: number
}

export interface Gmina {
  id: number
  name: string
  x: number
  y: number
}

/** Zamówienie gminy: kurs między dwiema miejscowościami. Bez `do` czeka jeszcze na zgodę gracza. */
export interface Zamowienie {
  a: Gmina
  b: Gmina
  do?: number
}

/** Wyzwanie na czas. Bez `do` zegar jeszcze nie ruszył. */
export interface Wyzwanie {
  id: string
  ile: number
  od?: number
  do?: number
}

/** Cel na porę roku: liczy się od chwili, w której gracz pierwszy raz tę porę zobaczył */
export interface CelPory {
  /** Numer pory od początku czasu */
  nr: number
  id: string
  od: number
  gotowe?: true
}

/** To, co widzi gracz */
export interface CeleGracza {
  teraz: CelWReku[]
  /** Ile celów zrobił po głównej liście; z tego wynika rozdział */
  ile: number
  /** Od kiedy wolno wymienić następny */
  wymiana: number
  /** Ile progów każdego licznika ma już za sobą */
  kamienie: Partial<Record<Stat, number>>
  pora?: CelPory
  gmina?: Zamowienie
  wyzwanie?: Wyzwanie
  /** Kiedy gmina znowu czegoś zechce i kiedy będzie następne wyzwanie */
  gminaPo: number
  wyzwaniePo: number
  /** Odkryte ukryte cele */
  ukryte: string[]
}

/** To, co o celach pamięta serwer */
export interface StanCelow extends CeleGracza {
  /** Zrobione cele z listy `CELE` */
  zrobione: string[]
  /** Ostatnio wymienione: nie wracają od razu */
  odlozone: string[]
  /** Pary miejscowości z poprzednich zamówień */
  gminy: string[]
  /** Które wyzwanie ma ile wygranych: każda podnosi poprzeczkę */
  stopnie: Record<string, number>
  /** Ile wyzwań już było: po nich się zmieniają */
  kolej: number
  widziane: {krainy: BiomeId[]; cuda: SightKind[]; towary: Goods[]; modele: string[]}
  /** Drobne liczniki ukrytych celów */
  slady: Record<string, number>
}

/** Cel całego serwera na ten tydzień */
export interface CelTygodnia {
  nr: number
  stat: Stat
  cel: number
  suma: number
  /** Ile dołożył ten gracz i od ilu dostanie nagrodę */
  moje: number
  prog: number
  /** Koniec tygodnia */
  do: number
}

/** Jak idzie jedna linia gracza */
export interface LiniaZGwiazdkami {
  /** Numer na tablicy */
  linia: string
  warstwa: 'rail' | 'tram' | 'bus' | 'woda'
  /** Pierwszy i ostatni przystanek kursu */
  od: string
  do: string
  pojazdy: number
  /** Średnie zapełnienie przy odjeździe, 0-1 */
  tlok: number
  /** Złotych na minutę z całej linii */
  zarobek: number
  /** Część przyjazdów o czasie, 0-1 */
  punktualnosc: number
  /** Pola w jedną stronę; 0 = jeszcze nikt nie przejechał całej */
  pola: number
}

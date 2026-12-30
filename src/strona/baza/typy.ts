import type {Texts} from '../typy.ts'
import type {MeasureId} from './miary.ts'
import type {Say} from './slowa.ts'

export type SectionId =
  | 'pociagi'
  | 'tramwaje'
  | 'autobusy'
  | 'trolejbusy'
  | 'ciezarowki'
  | 'przystanki'
  | 'auta'
  | 'statki'
  | 'domy'
  | 'cuda'
  | 'sklepy'
  | 'mosty'
  | 'wiadukty'
  | 'drogi'
  | 'krainy'
  | 'cuda-natury'
  | 'przedmioty'
  | 'towary'
  | 'zwierzeta'
  | 'ryby'
  | 'znaleziska'
  | 'stroje'

/** Odnośnik do rzeczy: 'auta/maluch' */
export type Ref = `${SectionId}/${string}`

export interface Fact {
  name: string
  value?: string
  refs?: readonly Ref[]
}

/** Coś, co rzecz umie albo czego nie umie */
export interface Mark {
  text: string
  ok: boolean
}

/** Rzecz z gry. Napisy z katalogów są tu po polsku i tłumaczą się dopiero na stronie. */
export interface Item {
  /** Ten sam co w katalogu, tylko bez dwukropków: jest w adresie obrazka i w kotwicy */
  id: string
  name: string
  /** Nazwa, której nie ma w grze, więc nie ma jej też w słownikach */
  named?: Texts
  group: string
  measures: Partial<Record<MeasureId, number>>
  /** Co to jest, w kilku słowach, małą literą po dwukropku i wielką na początku zdania */
  kind: (say: Say) => string
  joke?: string
  /** Nasze jedno zdanie, gdy gra nie ma żartu */
  about?: Texts
  /** Prawdziwy pierwowzór */
  real?: string
  flag?: string
  facts?: (say: Say) => Fact[]
  marks?: (say: Say) => Mark[]
  /** Jak zdobyć: krótkie zdania w kolejności */
  how?: (say: Say) => Fact[]
  /** Poradniki; te, których jeszcze nie ma, strona pomija */
  guides?: readonly string[]
}

export interface Group {
  id: string
  name: Texts
}

export interface Section {
  id: SectionId
  /** Końcówka adresu */
  slug: Texts
  groups: readonly Group[]
  /** Miary do sortowania, pasków i porównania, od najważniejszej */
  measures: readonly MeasureId[]
  /** Te dwie widać na karcie */
  card: readonly MeasureId[]
  /** Każda rzecz ma swoją stronę, a nie tylko kartę */
  pages: boolean
  /** Zdjęcie z terenem zamiast wyciętej bryły */
  ground?: boolean
  items: readonly Item[]
  guides: readonly string[]
}

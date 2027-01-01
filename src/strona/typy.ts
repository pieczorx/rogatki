import type {Component} from 'vue'
import type {LangId} from '../shared/i18n/jezyki.ts'

/** Tekst w każdym języku. Brak tłumaczenia to błąd typów, więc nowy język sam pokaże, czego nie ma. */
export type Texts = Readonly<Record<LangId, string>>

/** Pliki z `src/strona/klient/<nazwa>.ts`; każdy może ładować własne style */
export type Asset = 'podstawa' | 'landing' | 'bilet' | 'wiki' | 'baza' | 'ranking' | 'nowosci' | 'prawne'

export interface Page {
  /** Stały numer strony we wszystkich językach: 'start', 'wiki', 'wiki/pierwsze-kroki' */
  id: string
  /** Adres bez początku języka: '' albo '/wiki/first-steps' */
  path: Texts
  /** Do karty przeglądarki i wyszukiwarki, najwyżej 60 znaków; nazwa gry dokłada się sama, gdy się mieści */
  title: Texts
  /** Krótka nazwa do okruszków i odnośników, gdy tytuł jest na to za długi */
  name?: Texts
  /** Od 70 do 160 znaków */
  description: Texts
  /** Dodatkowe słowa dla naszej wyszukiwarki, na przykład prawdziwa nazwa modelu */
  keywords?: Texts
  /** Obrazek do udostępniania, 1200×630, ścieżka w `public`; bez niego idzie wspólny */
  image?: string | Texts
  kind?: 'website' | 'article'
  /** Bez komponentu jest tylko gra: jej dokument powstaje z `gra.html` */
  component?: Component
  props?: Record<string, unknown>
  assets?: readonly Asset[]
  /** Okruszki: numery stron nadrzędnych, od góry */
  parents?: readonly string[]
  /** Dodatkowe dane schema.org */
  ld?: (lang: LangId, address: (id: string) => string) => readonly object[]
  /** Data ostatniej zmiany treści, RRRR-MM-DD */
  updated?: string
  /** Strony, których nie ma w wyszukiwarkach */
  hidden?: boolean
  priority?: number
}

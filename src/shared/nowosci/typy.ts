/**
 * Co nowego w grze. Każda wersja ma swój folder, a każda część wersji swój plik, więc kilka osób dopisuje się naraz.
 * Zasady pisania są w docs/NOWOSCI.md.
 */

/** Miejsce, w którym gracz spotka nowość. Tam sama się przedstawi. */
export type Gdzie =
  /** Panel z `state.ts`, na przykład `stacja`; `karta` to zakładka w środku */
  | {panel: string; karta?: string}
  /** Przycisk na półce narzędzi albo obok mapki, numer z `narzedzia.ts` i `skroty.ts` */
  | {przycisk: string}
  /** Rzecz z katalogu: `pojazd:sor-nb18`, `przystanek:wiata`, `budynek:zajezdnia`, `statek:prom` */
  | {rzecz: string}

export interface Nowosc {
  /** Nie zmienia się nigdy: po nim przeglądarka pamięta, co już było widziane */
  id: string
  rodzaj: 'nowe' | 'lepsze' | 'naprawione'
  /** Do 40 znaków */
  tytul: string
  /** Jedno albo dwa krótkie zdania: co się teraz da zrobić i gdzie */
  opis: string
  /** Pierwsze miejsce otwiera przycisk „Pokaż”. Puste, gdy zmianę po prostu widać w świecie. */
  gdzie: readonly Gdzie[]
  /** Figurka z `bryly.ts` albo rzecz z katalogu, zapisana tak jak w `Gdzie` */
  obraz: string
  /** Największe rzeczy wersji: stoją na górze i mają duży obrazek */
  wielka?: true
  /** Czy ta nowość jest dla wszystkich, czy na bilet miesięczny. Od wersji 0.11 musi to mieć każde `nowe`; zasady w docs/BILET.md. */
  bilet?: 'wolne' | 'na-bilet'
  /** Opowiada o samym bilecie, więc gra mówi o tym tylko temu, kto może go kupić; patrz `mowiOBilecie` w client/bilet.ts */
  oBilecie?: true
}

export interface Wersja {
  /** Na przykład 0.4 */
  id: string
  nazwa: string
  /** Dzień wydania, RRRR-MM-DD */
  dzien: string
  /** Jedno zdanie o całej wersji */
  opis: string
  nowosci: readonly Nowosc[]
}

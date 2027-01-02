import type {Msg} from './i18n/tlumacz.ts'
import type {PlaceInfo} from './protocol.ts'
import type {Punkty, ZrodloPunktow} from './punkty.ts'

/** Ekran poziomu: skąd są punkty, co je mnoży i co zrobić, żeby było ich więcej. Liczy serwer, zdania składa client/ui/poziom.ts. */

/** Tyle minut gry wstecz pokazuje wykres */
export const MINUTY_WYKRESU = 60
/** Z krótszego pomiaru tempo byłoby zgadywaniem */
export const MINUTY_NA_TEMPO = 5
/** Do tego poziomu gra podpowiada samo abecadło, bez rachunków */
export const POCZATEK_DO = 3
/** Dłuższej listy nikt nie przeczyta */
export const NAJWYZEJ_RAD = 6

/** Dostaje się je raz, więc nie mnożą się przez godzinę: cel za 3000 punktów z pierwszych pięciu minut nie daje 36 tysięcy na godzinę */
export const JEDNORAZOWE: ReadonlySet<ZrodloPunktow> = new Set(['cele', 'sekrety', 'budowa', 'ziemia', 'tabor'])

export const sumaPunktow = (p: Punkty): number => Object.values(p).reduce((sum, n) => sum + n, 0)

/** Ile punktów na godzinę daje taka gra, jak przez ostatnie `minuty`; null, gdy to za mało, żeby coś powiedzieć */
export function tempoOf(godzina: Punkty, minuty: number): number | null {
  if (minuty < MINUTY_NA_TEMPO) return null
  let stale = 0
  let razowe = 0
  for (const [za, n] of Object.entries(godzina) as [ZrodloPunktow, number][]) {
    if (JEDNORAZOWE.has(za)) razowe += n
    else stale += n
  }
  return (stale * 60) / minuty + razowe
}

export type Mnoznik =
  | {co: 'jedzenie'; k: number; until: number}
  /** Dyplom, encyklopedia albo notes: liczy się najlepsza z nich */
  | {co: 'rzecz'; id: string; k: number}
  /** Dotyczy samego czynszu */
  | {co: 'szkola'; k: number}
  | {co: 'kometa'; k: number; until: number}

/** Gdzie to kupić: znany sklep albo null, gdy gracz żadnego jeszcze nie widział */
type Sklep = PlaceInfo | null

type Co =
  | {co: 'rzecz'; id: string; cena: number; sklep: Sklep}
  /** `minut` to czas działania jednej sztuki w plecaku tej osoby */
  | {co: 'jedzenie'; id: string; k: number; minut: number; cena: number; sklep: Sklep}
  /** Najlepsze miejsce na szkołę i ile własnych domów z niego skorzysta */
  | {co: 'szkola'; typ: string; cena: number; domy: number; x: number; y: number}
  /** Pojazdy, które nic nie dają, i dlaczego */
  | {co: 'pojazdy'; garaz: number; bezMaszynisty: number; bezPunktow: number}
  | {co: 'miejsce'; wolne: number}
  /** Pieniądze bez zajęcia; `zaraz` to punkty za samo budowanie */
  | {co: 'kasa'; kwota: number; zaraz: number}
  | {co: 'cel'; cel: Msg; brakuje: number}
  // Na pierwsze poziomy
  | {co: 'linia'}
  | {co: 'maszynista'}
  | {co: 'dom'}

/** `ile` punktów na godzinę albo jednorazowo; zero, gdy nie ma z czego tego policzyć */
export type Rada = Co & {ile: number; na: 'godzina' | 'raz'}

export interface PoziomInfo {
  /** Punkty z ostatniej godziny przy grze */
  godzina: Punkty
  /** Ile z tej godziny już zmierzono */
  minuty: number
  /** Od kiedy gra zapisuje źródła */
  razem: Punkty
  tempo: number | null
  mnozniki: Mnoznik[]
  /** Od największego zysku */
  rady: Rada[]
}

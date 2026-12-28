/** Kiedy wolno puścić reklamę na cały ekran. Same reguły, bez przeglądarki, więc da się je sprawdzić w testach. */

const MINUTA = 60_000

export const REKLAMY = {
  /** Tyle prawdziwej gry, razem ze wszystkich dni, nowa osoba nie widzi żadnej przerwy */
  nowy: 20 * MINUTA,
  /** I nikt nie widzi jej zaraz po wejściu */
  poWejsciu: 4 * MINUTA,
  /** Od jednej reklamy do następnej */
  odstep: 6 * MINUTA,
  /** Google nie miał czego pokazać: po takim czasie wolno zapytać znowu */
  ponowienie: MINUTA,
  /** Najwięcej przerw na jedno wejście do gry */
  naWejscie: 6,
  /**
   * Tyle trzeba nie dotykać klawiszy, myszy i ekranu. Kto właśnie w coś stuka, trafiłby w reklamę niechcący,
   * a za takie kliknięcia Google zamyka konta.
   */
  spokoj: 1_800,
  /** Tyle serwer pilnuje, żeby pod reklamą nikomu nic się nie stało */
  oslona: 1.5 * MINUTA,
  /** I jeszcze tyle po niej, żeby się rozejrzeć */
  poReklamie: 4_000
} as const

/** Chwile, w których gracz i tak czeka */
export type Przerwa =
  /** Zamknięty szlaban */
  | 'szlaban'
  /** Jazda jako pasażer, zaraz po odjeździe */
  | 'podroz'
  | 'tankowanie'
  /** Pociąg, który się prowadzi, dojechał na stację i ludzie wsiadają */
  | 'postoj'
  /** Po wypadku, gdy postać wstaje już u siebie */
  | 'szpital'
  | 'laweta'

/** Ile po zgłoszeniu chwila jest jeszcze aktualna. Szlaban zgłasza się cały czas, dopóki jest zamknięty, a laweta raz. */
export const WAZNA: Record<Przerwa, number> = {
  szlaban: 600,
  podroz: 9_000,
  tankowanie: 600,
  postoj: 600,
  szpital: 5_000,
  laweta: 7_000
}

/** Zajęcia, których nie wolno przerwać; wystarczy jedno */
export interface Zajecie {
  /** Trzyma kierownicę albo nastawnik czegoś, co jedzie */
  prowadzi: boolean
  buduje: boolean
  /** Czat, telefon albo dowolny otwarty panel */
  rozmawia: boolean
  wyscig: boolean
  scigany: boolean
  wypadek: boolean
  lowi: boolean
  plynie: boolean
  /** Bierze udział w czymś, co ma zegar: zlecenie albo misja, która zaraz przepadnie */
  naCzas: boolean
}
export const zajety = (z: Zajecie): boolean => Object.values(z).some(Boolean)

/** Zlecenie z takim zapasem czasu przeżyje reklamę */
export const ZAPAS_CZASU = 3 * MINUTA

export interface Licznik {
  /** Ile ta przeglądarka już grała, w ms */
  grane: number
  /** Kiedy weszła do gry */
  wejscie: number
  /** Kiedy skończyła się ostatnia reklama; null, gdy jeszcze żadnej nie było */
  ostatnia: number | null
  /** Kiedy Google ostatnio nie miał reklamy */
  pusto: number | null
  ile: number
  /** Kiedy ostatnio coś wciśnięto */
  dotyk: number
}

/** Czy minęło dość czasu od wszystkiego, od czego ma minąć */
export function pora(l: Licznik, teraz: number): boolean {
  if (l.grane < REKLAMY.nowy || teraz - l.wejscie < REKLAMY.poWejsciu || l.ile >= REKLAMY.naWejscie) return false
  if (l.ostatnia !== null && teraz - l.ostatnia < REKLAMY.odstep) return false
  if (l.pusto !== null && teraz - l.pusto < REKLAMY.ponowienie) return false
  return teraz - l.dotyk >= REKLAMY.spokoj
}

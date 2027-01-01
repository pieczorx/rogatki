/**
 * Umowa między przeglądarką a serwerem w sprawie statystyk. Co się zbiera i na jakiej podstawie, opisuje docs/ANALITYKA.md,
 * a dla gracza polityka prywatności w `src/strona/tresc/prawne/`.
 */

/** Zmiana tego, o co pytamy, to nowa wersja: stare zgody przestają działać i okno pokazuje się jeszcze raz */
export const WERSJA_ZGODY = 1
/** Tyle dni ważna jest odpowiedź, w przeglądarce i na serwerze */
export const ZGODA_DNI = 365

/** Losowy numer przeglądarki, nadany dopiero po zgodzie */
export const NUMER = /^[\da-f]{32}$/

/** Jak ktoś odpowiedział: jednym przyciskiem, wybierając osobno, albo cofając wcześniejszą zgodę */
export const SPOSOBY_ZGODY = ['wszystko', 'nic', 'wybor', 'cofniecie'] as const
export type SposobZgody = (typeof SPOSOBY_ZGODY)[number]

export interface DecyzjaZgody {
  statystyki: boolean
  /** Brak, gdy o reklamy nikt nie pytał */
  reklamy?: boolean
  jak: SposobZgody
  gdzie: 'strona' | 'gra'
  jezyk: string
  wersja: number
  /** Numer przeglądarki: nowy przy zgodzie, stary przy cofnięciu */
  nr?: string
}

/** Co wolno przysłać po zgodzie. Nieznany rodzaj serwer wyrzuca. */
export const RODZAJE = [
  /** `co` to napis na przycisku, `cel` adres albo miejsce, `x` i `y` położenie w procentach szerokości okna i w pikselach od góry */
  'klik',
  /** Najgłębiej przewinięte miejsce strony, w procentach */
  'przewijanie',
  /** Sekundy, przez które strona była na wierzchu */
  'czas',
  /** `co` to LCP, CLS, INP albo TTFB */
  'vital',
  /** `co` to rozmiar okna, `cel` rozmiar ekranu i strefa czasowa */
  'ekran',
  /** Zamknięty panel w grze: `co` to jego rodzaj, `ile` sekundy */
  'panel',
  /** Karta z objaśnieniem: `ile` sekund leżała otwarta; do trzech sekund to zamknięta bez czytania */
  'objasnienie',
  /** Klatki na sekundę, `co` to jakość obrazu */
  'klatki',
  /** `co` to szukane słowa, `ile` liczba wyników */
  'szukanie'
] as const
export type Rodzaj = (typeof RODZAJE)[number]

export interface Wpis {
  t: Rodzaj
  /** Strona, na której to było */
  s: string
  /** Ile milisekund temu, licząc od wysłania: zegar w przeglądarce bywa przestawiony */
  temu: number
  co?: string
  cel?: string
  ile?: number
  x?: number
  y?: number
}

export interface Paczka {
  nr: string
  gdzie: 'strona' | 'gra'
  wpisy: Wpis[]
}

/** Błąd skryptu. Jedzie bez numeru, bo ma pomóc naprawić grę, a nie rozpoznać gracza. */
export interface Blad {
  gdzie: 'strona' | 'gra'
  tekst: string
  stos: string
  sciezka: string
}

/** Tyle wpisów mieści się w jednej paczce */
export const WPISOW = 40
/** Najdłuższy napis, jaki przyjmie serwer */
export const NAPIS = 120

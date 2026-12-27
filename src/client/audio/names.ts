// Ten plik robi scripts/dzwieki/lista.ts. Nie zmieniaj go ręcznie.

/** Nazwa dźwięku i liczba wariantów. Jeden wariant to plik nazwa.mp3, więcej to nazwa-1.mp3, nazwa-2.mp3... */
export const SOUNDS = {
  awans: 1,
  'brak-pieniedzy': 1,
  bum: 3,
  'drzwi-otworz': 1,
  'drzwi-zamknij': 1,
  'dzwonek-drezyny': 2,
  'dzwonek-tramwaju': 2,
  'gwizd-parowy': 1,
  gwizdek: 2,
  hamulec: 1,
  kasa: 4,
  klakson: 3,
  'krok-deski': 5,
  'krok-trawa': 5,
  'krok-zwir': 5,
  krowa: 3,
  mamrot: 4,
  most: 2,
  pieczatka: 2,
  poslizg: 2,
  stacja: 1,
  'szlaban-trzask': 2,
  tor: 4,
  'trabka-diesel': 1,
  'trabka-elektryk': 1,
  'trabka-tir': 1,
  trakcja: 2,
  tunel: 2,
  'ui-blad': 1,
  'ui-klik': 3,
  'ui-otworz': 1,
  'ui-zamknij': 1,
  zakup: 1,
  zapowiedz: 1,
  zburz: 2
} as const

/** Pętla i jej długość w sekundach. Plik ma jeszcze 0.1 s dźwięku przed pętlą i za nią */
export const LOOPS = {
  diesel: 3.075,
  drezyna: 4.8045,
  elektryk: 3.5638,
  hamowanie: 2.6,
  las: 18.3524,
  miasto: 19.1079,
  noc: 19.7323,
  para: 4.0125,
  przejazd: 3.6,
  tory: 2.3,
  tramwaj: 3,
  wiatr: 17.947,
  woda: 17.1649
} as const

export type SoundName = keyof typeof SOUNDS
export type LoopName = keyof typeof LOOPS

/** Skrót zawartości plików: po zmianie dźwięków przeglądarka nie weźmie starych z pamięci */
export const VERSION = 'dccea7c2'

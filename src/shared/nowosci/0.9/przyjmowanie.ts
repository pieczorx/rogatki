import type {Nowosc} from '../typy.ts'

/** Właściciel przystanku wybiera, jakie towary przyjmuje rampa */
export default [
  {
    id: 'przyjmowane-towary',
    rodzaj: 'nowe',
    tytul: 'Przystanek bierze tylko, co chcesz',
    opis: 'Kliknij swój przystanek z rampą i odkliknij towary, których tu nie chcesz. Pojazdy powiozą je dalej.',
    gdzie: [{panel: 'stacja'}],
    obraz: 'towary'
  }
] satisfies readonly Nowosc[]

import type {Nowosc} from '../typy.ts'

/** Pineska na mapie prowadzi krok po kroku, wszystkimi liniami */
export default [
  {
    id: 'nawigacja',
    rodzaj: 'nowe',
    tytul: 'Mapa sama zaprowadzi do celu',
    opis: 'Wskaż miejsce na mapie i kliknij „Nawiguj”. Pasek i strzałka prowadzą najszybszą drogą: pieszo, pociągiem, tramwajem, autobusem i promem.',
    gdzie: [{panel: 'mapa'}],
    obraz: 'mapa',
    wielka: true
  },
  {
    id: 'unikaj-oplat',
    rodzaj: 'nowe',
    tytul: 'Jazda tylko swoimi pojazdami',
    opis: '„Unikaj opłat” na mapie i w pasku nawigacji omija cudze linie. Bez niego widać z góry, ile mniej więcej kosztują bilety.',
    gdzie: [{panel: 'mapa'}],
    obraz: 'moneta'
  }
] satisfies readonly Nowosc[]

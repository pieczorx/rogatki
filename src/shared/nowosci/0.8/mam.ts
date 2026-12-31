import type {Nowosc} from '../typy.ts'

/** Sklep wie, co gracz już postawił */
export default [
  {
    id: 'ile-mam',
    rodzaj: 'nowe',
    tytul: 'Widać, ile czego masz',
    opis: 'Budynki i przystanki w sklepie mają tabliczkę „masz 3”. Kliknij ją, a zobaczysz, gdzie stoją, i włączysz do nich nawigację.',
    gdzie: [{panel: 'budynki'}, {panel: 'przystanki'}],
    obraz: 'budynek:magazyn'
  }
] satisfies readonly Nowosc[]

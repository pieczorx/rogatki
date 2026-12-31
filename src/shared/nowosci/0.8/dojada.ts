import type {Nowosc} from '../typy.ts'

/** Panel przystanku mówi, co może na niego dojechać */
export default [
  {
    id: 'moga-dojechac',
    rodzaj: 'nowe',
    tytul: 'Przystanek wie, co tu dojedzie',
    opis: 'Kliknij przystanek i otwórz zakładkę „Mogą dojechać”. Są tam twoje i cudze pojazdy z prawdziwym połączeniem, od najbliższego.',
    gdzie: [{panel: 'stacja', karta: 'dojada'}],
    obraz: 'pociagi'
  },
  {
    id: 'czego-brakuje',
    rodzaj: 'nowe',
    tytul: 'Pusta lista mówi, czego brakuje',
    opis: 'Gdy żaden twój pojazd nie dojedzie na przystanek, panel pokazuje przerwany tor, brakujący drut albo znak, który nie puszcza.',
    gdzie: [{panel: 'stacja', karta: 'dojada'}],
    obraz: 'tory'
  }
] satisfies readonly Nowosc[]

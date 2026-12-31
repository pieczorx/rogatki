import type {Wersja} from './typy.ts'

export default {
  id: '0.6.2',
  nazwa: 'Kto tu dojedzie',
  dzien: '2026-12-31',
  opis: 'Panel przystanku pokazuje wszystkie pojazdy, które mają do niego drogę.',
  nowosci: [
    {
      id: '0.6.2-moga-dojechac',
      rodzaj: 'nowe',
      tytul: 'Przystanek wie, co tu dojedzie',
      opis: 'Kliknij przystanek i otwórz zakładkę „Mogą dojechać”. Są tam twoje i cudze pojazdy z prawdziwym połączeniem, od najbliższego.',
      gdzie: [{panel: 'stacja', karta: 'dojada'}],
      obraz: 'pociagi'
    },
    {
      id: '0.6.2-czego-brakuje',
      rodzaj: 'nowe',
      tytul: 'Pusta lista mówi, czego brakuje',
      opis: 'Gdy żaden twój pojazd nie dojedzie na przystanek, panel pokazuje przerwany tor, brakujący drut albo znak, który nie puszcza.',
      gdzie: [{panel: 'stacja', karta: 'dojada'}],
      obraz: 'tory'
    }
  ]
} satisfies Wersja

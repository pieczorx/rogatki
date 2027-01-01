import type {Wersja} from './typy.ts'

export default {
  id: '0.11.1',
  nazwa: 'Poziomy bez końca',
  dzien: '2027-01-01',
  opis: 'Trzydziesty poziom nie jest już ostatni, za to na najlepsze rzeczy pracuje się dużo dłużej. Twój poziom zostaje.',
  nowosci: [
    {
      id: '0.11.1-poziomy',
      rodzaj: 'nowe',
      bilet: 'wolne',
      tytul: 'Poziomy nie mają końca',
      opis: 'Każdy awans kosztuje o 10 000 punktów więcej niż poprzedni. Poziom, który już masz, zostaje razem z nadwyżką.',
      gdzie: [{panel: 'cele'}],
      obraz: 'poziom',
      wielka: true
    },
    {
      id: '0.11.1-dzialki',
      rodzaj: 'lepsze',
      tytul: 'Działek przybywa bez końca',
      opis: 'Poziom daje co najmniej 8 działek, a im wyższy, tym więcej. Ile będzie na następnym, zobaczysz w Celach.',
      gdzie: [{panel: 'dzialka'}],
      obraz: 'granica'
    },
    {
      id: '0.11.1-limit',
      rodzaj: 'naprawione',
      tytul: 'Limit działek działa wszędzie',
      opis: 'Tory, drogi i przystanki nie przekroczą już limitu przez działki z budynkami. Goła ziemia pod nimi dalej się nie liczy.',
      gdzie: [],
      obraz: 'tory'
    }
  ]
} satisfies Wersja

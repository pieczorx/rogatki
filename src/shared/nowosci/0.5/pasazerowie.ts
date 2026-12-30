import type {Nowosc} from '../typy.ts'

/** Perony, kamera i znajomi */
export default [
  {
    id: '0.5-kolejka',
    rodzaj: 'naprawione',
    tytul: 'Kolejka na miarę miejscowości',
    opis: 'Przy małej wsi nie stoi już kilkaset osób. Panel przystanku mówi, czy kolejkę ogranicza peron, czy liczba mieszkańców.',
    gdzie: [{panel: 'stacja'}],
    obraz: 'ludzie'
  },
  {
    id: '0.5-wsiadanie',
    rodzaj: 'nowe',
    tytul: 'Poczekaj na peronie, a wsiądziesz',
    opis: 'Stań na peronie i nie ruszaj się, gdy podjedzie pociąg, tramwaj, autobus albo prom. W środku wybierz, gdzie wysiadasz.',
    gdzie: [],
    obraz: 'stacja'
  },
  {
    id: '0.5-prezenty',
    rodzaj: 'nowe',
    tytul: 'Zdjęcia i prezenty z telefonu',
    opis: 'W rozmowie ze znajomym plus otwiera zdjęcia, pieniądze i rzeczy z plecaka. Prezent poczeka, aż ta osoba wróci do gry.',
    gdzie: [{panel: 'telefon'}],
    obraz: 'telefon'
  },
  {
    id: '0.5-oczy',
    rodzaj: 'lepsze',
    tytul: 'Świat na wysokości oczu',
    opis: 'Widok z oczu jest wyżej, nad rzeką nie zagląda pod ziemię, a gałęzie tuż przed twarzą robią się przezroczyste.',
    gdzie: [],
    obraz: 'oko'
  }
] satisfies readonly Nowosc[]

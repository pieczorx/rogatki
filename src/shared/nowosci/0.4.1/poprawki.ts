import type {Nowosc} from '../typy.ts'

export default [
  {
    id: 'powrot-kodem',
    rodzaj: 'nowe',
    tytul: 'Wróć do swojej postaci kodem',
    opis: 'Kod postaci czeka w Ustawieniach. Na nowym urządzeniu kliknij przed wejściem „Mam już postać” i wklej go.',
    gdzie: [{panel: 'ustawienia'}],
    obraz: 'osoba',
    wielka: true
  },
  {
    id: 'podglad-mowi-czemu-nie',
    rodzaj: 'lepsze',
    tytul: 'Podgląd drogi mówi, co przeszkadza',
    opis: 'Przystanek na trasie widać od razu, zanim klikniesz. Tak samo przy węzłach i burzeniu.',
    gdzie: [{przycisk: 'droga'}],
    obraz: 'droga'
  },
  {
    id: 'menu-na-lezacym-telefonie',
    rodzaj: 'naprawione',
    tytul: 'Całe menu na leżącym telefonie',
    opis: 'Czat, Pełny ekran i Ustawienia nie chowają się już pod krawędzią.',
    gdzie: [],
    obraz: 'ekran'
  }
] satisfies readonly Nowosc[]
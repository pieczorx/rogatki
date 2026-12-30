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
  },
  {
    id: 'skosem-przez-las',
    rodzaj: 'naprawione',
    tytul: 'Auta jeżdżą na skos przez las',
    opis: 'Zderzak nie staje już na drzewach obok jezdni. Dróg nie trzeba przebudowywać.',
    gdzie: [],
    obraz: 'auto'
  },
  {
    id: 'autobus-widzi-przejazd',
    rodzaj: 'naprawione',
    tytul: 'Autobus widzi nowy przejazd',
    opis: 'Gdy położysz tor w poprzek jego trasy, kierowca od razu czeka przed szlabanem, a nie pod pociągiem.',
    gdzie: [],
    obraz: 'przejazd'
  },
  {
    id: 'kto-tu-prowadzi',
    rodzaj: 'lepsze',
    tytul: 'W cudzym aucie widać, kto prowadzi',
    opis: 'Gdy za kierownicą pusto, a gaz nie działa, deska rozdzielcza mówi, na kogo czekasz.',
    gdzie: [],
    obraz: 'auto'
  }
] satisfies readonly Nowosc[]
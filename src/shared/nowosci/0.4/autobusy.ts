import type {Nowosc} from '../typy.ts'

export default [
  {
    id: '0.4-autobusy',
    rodzaj: 'nowe',
    tytul: 'Autobusy na ulicach',
    opis: 'Postaw dwa przystanki przy ulicy i kup autobus. Trasę znajdzie sam, torów nie trzeba, a kierowca pojedzie bez ciebie.',
    gdzie: [{przycisk: 'autobus'}],
    obraz: 'autobus',
    wielka: true
  },
  {
    id: '0.4-trolejbusy',
    rodzaj: 'nowe',
    tytul: 'Trolejbusy i druty nad ulicą',
    opis: 'Włącz „Druty” przy autobusie i poprowadź je ulicą. Trolejbus jest tańszy od autobusu, a niektóre mają też baterię.',
    gdzie: [{przycisk: 'autobus'}, {panel: 'sklep', karta: 'trolejbus'}],
    obraz: 'siec',
    wielka: true
  },
  {
    id: '0.4-autobusy-swiata',
    rodzaj: 'nowe',
    tytul: 'Autobusy z całego świata',
    opis: 'Nocny zarabia po zmroku, szkolny rano, a piętrowy na turystach. Sklep mówi, co który umie.',
    gdzie: [{panel: 'sklep', karta: 'autobus'}],
    obraz: 'pojazd:routemaster'
  },
  {
    id: '0.4-zajezdnie',
    rodzaj: 'nowe',
    tytul: 'Zajezdnie autobusowe',
    opis: 'We własnej zajezdni kupisz tramwaj, autobus i trolejbus bez dopłaty za dowóz. Sklep pokazuje, gdzie masz najbliższą.',
    gdzie: [{rzecz: 'budynek:zajezdnia-autobusowa'}, {przycisk: 'autobus'}],
    obraz: 'budynek:zajezdnia-autobusowa'
  },
  {
    id: '0.4-linie-na-mapie',
    rodzaj: 'lepsze',
    tytul: 'Linie autobusowe na mapie',
    opis: 'Każda twoja linia ma na dużej mapie swój kolor i biegnie ulicami od przystanku do przystanku.',
    gdzie: [{panel: 'mapa'}],
    obraz: 'mapa'
  },
  {
    id: '0.4-ceny-tramwajow',
    rodzaj: 'lepsze',
    tytul: 'Tramwaje staniały',
    opis: 'Za tyle samo miejsc płacisz teraz podobnie jak za pociąg, więc linia w mieście zwraca się równie szybko.',
    gdzie: [{panel: 'sklep', karta: 'tramwaj'}],
    obraz: 'tramwaj'
  }
] satisfies readonly Nowosc[]

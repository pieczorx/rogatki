import type {Nowosc} from '../typy.ts'

/** Skosy, połączenia i pobocza */
export default [
  {
    id: 'aleje-na-skos',
    rodzaj: 'nowe',
    tytul: 'Aleje i ekspresówki na skos',
    opis: 'Weź Drogę, wybierz szerokość i wskaż dwa końce. Każda skręca już po 45 stopni, a klawisz R wymusza skos albo go wyłącza.',
    gdzie: [{panel: 'drogi'}, {przycisk: 'droga'}],
    obraz: 'droga',
    wielka: true
  },
  {
    id: 'lagodne-styki',
    rodzaj: 'lepsze',
    tytul: 'Drogi łączą się łagodnie',
    opis: 'Aleja zwęża się w ulicę po krzywej, a nawierzchnie, chodniki i krawężniki przechodzą jedne w drugie. Stare drogi też.',
    gdzie: [{przycisk: 'droga'}],
    obraz: 'droga',
    wielka: true
  },
  {
    id: 'przejazd-na-ukos',
    rodzaj: 'nowe',
    tytul: 'Droga przetnie tor na ukos',
    opis: 'Prowadź ją przez tory prosto albo na skos. Szeroka droga ma teraz jeden przejazd z rogatkami przy krawędziach.',
    gdzie: [{przycisk: 'droga'}, {przycisk: 'tory'}],
    obraz: 'przejazd'
  },
  {
    id: 'aleja-dwa-tory',
    rodzaj: 'nowe',
    tytul: 'Dwa tory w alei',
    opis: 'Aleja z torowiskiem mieści po jednym torze w każdą stronę. Dawną poszerzysz, prowadząc nową po niej.',
    gdzie: [{panel: 'drogi'}, {przycisk: 'tramwaj'}],
    obraz: 'tramwaj'
  },
  {
    id: 'pobocze-w-lesie',
    rodzaj: 'naprawione',
    tytul: 'Zjedziesz na pobocze także w lesie',
    opis: 'Drzewa odsunęły się od jezdni. Można stanąć obok niej i nikomu nie zagradzać drogi.',
    gdzie: [],
    obraz: 'auto'
  },
  {
    id: 'krowa-i-tramwaj',
    rodzaj: 'nowe',
    tytul: 'Krowa stanie przed tramwajem',
    opis: 'Postaw ją na torach tramwajowych, a motorniczy zahamuje i poczeka, aż zejdzie. Auta i autobusy też.',
    gdzie: [{przycisk: 'krowa'}],
    obraz: 'tramwaj'
  }
] satisfies readonly Nowosc[]
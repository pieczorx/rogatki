import type {Nowosc} from '../typy.ts'

/** Układanie torów, wiadukty i dworce pod kątem */
export default [
  {
    id: '0.5-wiadukt-z-menu',
    rodzaj: 'nowe',
    tytul: 'Wiadukt kupisz jak most',
    opis: 'Wybierz go w menu mostów i postaw nad przeszkodą. Potem poprowadzisz po nim tor, tramwaj, drogę albo chodnik.',
    gdzie: [{panel: 'mosty', karta: 'wiadukt'}],
    obraz: 'wiadukt',
    wielka: true
  },
  {
    id: '0.5-wiadukt-na-stoku',
    rodzaj: 'lepsze',
    tytul: 'Wiadukt stanie też na stoku',
    opis: 'Rampy i słupy same dopasują się do łagodnego zbocza. Gdy coś przeszkadza, gra pokaże dokładnie które pola.',
    gdzie: [{panel: 'mosty', karta: 'wiadukt'}],
    obraz: 'wiadukt'
  },
  {
    id: '0.5-tory-obok-siebie',
    rodzaj: 'nowe',
    tytul: 'Tory obok siebie',
    opis: 'Nowa linia łączy się ze starą tylko tam, gdzie wskażesz tor, i widać to na podglądzie. Klawisz N wyłącza łączenie całkiem.',
    gdzie: [{przycisk: 'tory'}, {przycisk: 'tramwaj'}],
    obraz: 'tory'
  },
  {
    id: '0.5-pary-lacza-sie',
    rodzaj: 'lepsze',
    tytul: 'Dwie pary torów łączą się gładko',
    opis: 'Para, która dochodzi z boku, wjeżdża w linię dwoma łukami, w obie strony. Bez kątów prostych i przypadkowych zwrotnic.',
    gdzie: [{przycisk: 'tory'}],
    obraz: 'mijanka'
  },
  {
    id: '0.5-drugi-tor-przy-peronie',
    rodzaj: 'nowe',
    tytul: 'Drugi tor przy peronie robi się sam',
    opis: 'Postaw peron wyspowy albo kładkę, a drugi tor położy się razem z rozjazdami. Cenę widać przed kliknięciem.',
    gdzie: [{rzecz: 'przystanek:rail-wyspa'}, {panel: 'stacja'}],
    obraz: 'przystanek:rail-kladka'
  },
  {
    id: '0.5-dworce-na-skos',
    rodzaj: 'nowe',
    tytul: 'Dworzec stanie też na skos',
    opis: 'Każdy przystanek kolejowy i tramwajowy stoi teraz w ośmiu kierunkach. R obraca go w polu, a przy torze przerzuca na drugą stronę.',
    gdzie: [{przycisk: 'stacja'}, {panel: 'przystanki'}],
    obraz: 'przystanek:rail-glowny'
  },
  {
    id: '0.5-rozjazd-przy-peronie',
    rodzaj: 'naprawione',
    tytul: 'Rozjazd zmieści się przy peronie',
    opis: 'Na końcu dłuższego peronu tor może się rozwidlić. A gdy coś przeszkadza, podgląd pokaże to przed kliknięciem.',
    gdzie: [{przycisk: 'tory'}],
    obraz: 'tory'
  }
] satisfies readonly Nowosc[]

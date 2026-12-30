import type {Nowosc} from '../typy.ts'

/** Pierwsze kroki, misje i dźwięk */
export default [
  {
    id: 'wlasny-start',
    rodzaj: 'nowe',
    tytul: 'Każdy zaczyna u siebie',
    opis: 'Nowa osoba dostaje dwie sąsiednie wsie z planem pierwszej linii, z dala od cudzych torów i z miejscem na więcej.',
    gdzie: [],
    obraz: 'dom',
    wielka: true
  },
  {
    id: 'cel-krok-po-kroku',
    rodzaj: 'lepsze',
    tytul: 'Główny cel mówi, co kliknąć',
    opis: 'Karta prowadzi krok po kroku, a żółta ramka pokazuje właściwy przycisk. Naklejka w celach przypomni, jak to było.',
    gdzie: [{panel: 'cele'}],
    obraz: 'cel',
    wielka: true
  },
  {
    id: 'link-dla-znajomych',
    rodzaj: 'nowe',
    tytul: 'Link dla znajomych',
    opis: 'Skopiuj go w ustawieniach. Kto z niego wejdzie, zacznie niedaleko ciebie, ale na swoich dwóch wsiach.',
    gdzie: [{panel: 'ustawienia'}],
    obraz: 'telefon'
  },
  {
    id: 'sprawy-poboczne',
    rodzaj: 'lepsze',
    tytul: 'Sprawy poboczne stoją osobno',
    opis: 'Misje, zlecenia i wydarzenia mają własny nagłówek pod głównym celem. Kliknij go, żeby je zwinąć.',
    gdzie: [{panel: 'misje'}],
    obraz: 'misja'
  },
  {
    id: 'dzwiek-przed-wejsciem',
    rodzaj: 'nowe',
    tytul: 'Ściszysz grę jeszcze przed wejściem',
    opis: 'Głośnik na ekranie startowym ma te same suwaki co ustawienia. Jeden przycisk wycisza wszystko.',
    gdzie: [{panel: 'ustawienia'}],
    obraz: 'ustawienia'
  },
  {
    id: 'pusty-dom',
    rodzaj: 'lepsze',
    tytul: 'Wiadomo, czemu dom stoi pusty',
    opis: 'Panel domu mówi, skąd wezmą się lokatorzy, a gdy w miejscowości nie ma przystanku, od razu daje go do ręki.',
    gdzie: [{panel: 'budynek'}],
    obraz: 'ludzie'
  },
  {
    id: 'cel-towar-z-krainy',
    rodzaj: 'lepsze',
    tytul: 'Towar krain ma jasny cel',
    opis: 'Kup go w kramie i sprzedaj w innej krainie. Strzałka pokaże jedno i drugie miejsce.',
    gdzie: [{panel: 'kram', karta: 'towary'}],
    obraz: 'towary'
  },
  {
    id: 'strajk-golebi-widac',
    rodzaj: 'naprawione',
    tytul: 'Do strajku gołębi da się trafić',
    opis: 'Kalendarz prowadzi do nich strzałką, krzyk słychać z daleka, a na przycisku widać, ile gołębi jeszcze siedzi.',
    gdzie: [{panel: 'kalendarz'}],
    obraz: 'megafon'
  },
  {
    id: 'latarnie-swieca',
    rodzaj: 'naprawione',
    tytul: 'Zapalona latarnia naprawdę świeci',
    opis: 'W misji z latarniami lampa gasła po zapaleniu. Od tej wersji świeci do rana i widzą ją wszyscy obok.',
    gdzie: [],
    obraz: 'latarnia'
  }
] satisfies readonly Nowosc[]

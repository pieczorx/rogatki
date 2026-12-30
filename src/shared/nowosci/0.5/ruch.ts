import type {Nowosc} from '../typy.ts'

/** Kursy, pętle, mijanki i stacje końcowe */
export default [
  {
    id: 'znak-kierunku',
    rodzaj: 'nowe',
    tytul: 'Tor tylko w jedną stronę',
    opis: 'Postaw przy torze Kierunek i obróć go klawiszem R. Pociągi z maszynistą pojadą tym odcinkiem tylko w stronę strzałki.',
    gdzie: [{przycisk: 'znak'}],
    obraz: 'znak',
    wielka: true
  },
  {
    id: 'petla-zamiast-zawracania',
    rodzaj: 'lepsze',
    tytul: 'Pociąg objeżdża pętlę',
    opis: 'Zepnij koniec linii w pętlę, a pociąg wróci przodem. W miejscu zawraca już tylko na ślepym końcu.',
    gdzie: [{panel: 'pociag', karta: 'kurs'}],
    obraz: 'tory'
  },
  {
    id: 'mijanka-na-dlugosc',
    rodzaj: 'lepsze',
    tytul: 'Mijanka na długość pociągu',
    opis: 'Od razu mieści najdłuższy skład linii. Gdy jest za krótka, widać, ilu pól brakuje i w którym miejscu.',
    gdzie: [{przycisk: 'mijanka'}],
    obraz: 'mijanka'
  },
  {
    id: 'bez-semaforow',
    rodzaj: 'lepsze',
    tytul: 'Pociągi mijają się bez semaforów',
    opis: 'Maszyniści umawiają się, kto wjeżdża na jeden tor, a reszta czeka na mijance. Na dwóch torach każdy trzyma się swojego.',
    gdzie: [{panel: 'pociag'}],
    obraz: 'semafor'
  },
  {
    id: 'brakuje-toru',
    rodzaj: 'lepsze',
    tytul: 'Koniec z objazdem przez całą mapę',
    opis: 'Gdy ktoś rozbierze tor, pociąg staje i pokazuje, którego pola brakuje. Krótkim objazdem pojedzie sam.',
    gdzie: [{panel: 'pociag'}, {panel: 'pociagi'}],
    obraz: 'burz'
  },
  {
    id: 'przystanek-przestawiony',
    rodzaj: 'nowe',
    tytul: 'Przystanek da się przestawić',
    opis: 'Zburz go i w ciągu pięciu minut postaw nowy tuż obok. Przejmie nazwę, kolejkę i miejsce w kursach.',
    gdzie: [{panel: 'stacja'}],
    obraz: 'stacja'
  },
  {
    id: 'peron-z-dwoch-stron',
    rodzaj: 'naprawione',
    tytul: 'Ludzie przechodzą przez peron',
    opis: 'Pociąg podjechał z drugiej strony wyspy? Kto jedzie tam, dokąd on, przejdzie i wsiądzie, zamiast patrzeć, jak odjeżdża pusty.',
    gdzie: [{panel: 'stacja'}],
    obraz: 'ludzie'
  },
  {
    id: 'mniej-tramwajowych-kraks',
    rodzaj: 'naprawione',
    tytul: 'Tramwaje nie zderzają się na pętlach',
    opis: 'Na łukach, zwrotnicach i krzyżowaniach szyn wcześniej hamują i czekają, aż pociąg albo drugi tramwaj zjedzie z toru.',
    gdzie: [],
    obraz: 'tramwaj'
  }
] satisfies readonly Nowosc[]

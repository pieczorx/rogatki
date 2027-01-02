import type {Nowosc} from '../typy.ts'

/** Budowa dróg, mostów i wiaduktów */
export default [
  {
    id: '0.14-most-z-droga',
    rodzaj: 'nowe',
    bilet: 'wolne',
    tytul: 'Most staje razem z drogą',
    opis: 'Przeciągnij drogę z brzegu na brzeg, także na skos. Most wybierzesz obok ceny, a pod autostradą stanie estakada.',
    gdzie: [{przycisk: 'droga'}, {panel: 'drogi'}, {panel: 'mosty'}],
    obraz: 'most-dlugi',
    wielka: true
  },
  {
    id: '0.14-szeroki-tunel',
    rodzaj: 'nowe',
    bilet: 'wolne',
    tytul: 'Autostrada przejedzie pod górą',
    opis: 'Poprowadź szeroką drogę prosto przez skałę. Stanie jeden tunel na wszystkie pasy, ze światłami nad każdym z nich.',
    gdzie: [{panel: 'drogi'}],
    obraz: 'tunel'
  },
  {
    id: '0.14-domy-na-skos',
    rodzaj: 'nowe',
    bilet: 'wolne',
    tytul: 'Domy frontem do drogi na skos',
    opis: 'Mały dom sam obróci się do takiej drogi. Przy większym widać na pomarańczowo, które rogi pól droga już zajęła.',
    gdzie: [{panel: 'budynki'}],
    obraz: 'dom'
  },
  {
    id: '0.14-koniec-autostrady',
    rodzaj: 'lepsze',
    tytul: 'Autostrada łagodnie zmienia się w drogę',
    opis: 'Pasy schodzą się na sześciu polach, a tablice mówią, gdzie autostrada się kończy. Przy jezdni stoją bariery.',
    gdzie: [{panel: 'drogi'}],
    obraz: 'droga'
  },
  {
    id: '0.14-droga-w-porcie',
    rodzaj: 'lepsze',
    tytul: 'Droga gładko wchodzi do portu',
    opis: 'Przy stawianiu przystani i drogi od razu widać, czy auta wjadą na prom i do którego pola doprowadzić jezdnię.',
    gdzie: [{przycisk: 'prom'}, {rzecz: 'przystanek:woda-rampa'}],
    obraz: 'przystanek:woda-rampa'
  },
  {
    id: '0.14-wiadukty-lacza',
    rodzaj: 'naprawione',
    tytul: 'Wiadukt łączy się z drogą z obu stron',
    opis: 'Estakada przejdzie też nad cudzymi torami, a szyny tramwaju nie znikają już pod chodnikiem.',
    gdzie: [],
    obraz: 'wiadukt'
  }
] as const satisfies readonly Nowosc[]

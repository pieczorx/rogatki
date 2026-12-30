import type {Nowosc} from '../typy.ts'

export default [
  {
    id: 'plynniej-przez-miasto',
    rodzaj: 'lepsze',
    tytul: 'Przez wielkie miasto jedzie się płynniej',
    opis: 'Domy i ulice przed tobą stają po kawałku, więc auto i pociąg rzadziej szarpią.',
    gdzie: [],
    obraz: 'auto',
    wielka: true
  },
  {
    id: 'start-bez-zawieszki',
    rodzaj: 'lepsze',
    tytul: 'Wejście do gry mniej się zacina',
    opis: 'Ekran startowy zostaje, aż świat będzie gotowy, a okolica układa się szybciej.',
    gdzie: [],
    obraz: 'oko'
  },
  {
    id: 'mapa-bez-szarpniecia',
    rodzaj: 'lepsze',
    tytul: 'Mapa świata otwiera się lżej',
    opis: 'Tory, szczyty i linie autobusów dorysowują się chwilę później, a gra jedzie dalej.',
    gdzie: [{panel: 'mapa'}],
    obraz: 'mapa'
  }
] satisfies readonly Nowosc[]
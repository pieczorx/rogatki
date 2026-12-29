import type {Nowosc} from '../typy.ts'

export default [
  {
    id: 'drogi-na-skos',
    rodzaj: 'nowe',
    tytul: 'Drogi na skos',
    opis: 'Weź Drogę i wskaż dwa końce, a sama pójdzie na skos, gdy tak krócej. Klawisz R każe jej iść na skos zawsze albo wcale.',
    gdzie: [{panel: 'drogi'}, {przycisk: 'droga'}],
    obraz: 'droga',
    wielka: true
  },
  {
    id: 'chodniki-na-skos',
    rodzaj: 'nowe',
    tytul: 'Chodniki i ścieżki też na skos',
    opis: 'Każda nawierzchnia, chodnik i ścieżka rowerowa skręcają łagodnie po 45 stopni. Most na skos też już przepuści auta.',
    gdzie: [{panel: 'drogi'}, {panel: 'mosty'}],
    obraz: 'most'
  },
  {
    id: 'burzenie-po-skosie',
    rodzaj: 'lepsze',
    tytul: 'Burzenie idzie za drogą',
    opis: 'Wskaż oba końce, a zniknie droga razem ze skosami. Klawisz Z oddaje ją z powrotem.',
    gdzie: [{przycisk: 'burz'}],
    obraz: 'burz'
  }
] satisfies readonly Nowosc[]

import type {Nowosc} from '../typy.ts'

/** Nowe cele, kamienie milowe i ukryte cele */
export default [
  {
    id: '0.12-trzy-cele',
    rodzaj: 'nowe',
    bilet: 'wolne',
    tytul: 'Cele już się nie kończą',
    opis: 'Po głównej liście masz trzy cele naraz. Zrobiony zmienia się w nowy, a jednego możesz wymienić co 16 minut.',
    gdzie: [{panel: 'cele'}],
    obraz: 'cel',
    wielka: true
  },
  {
    id: '0.12-pomniki',
    rodzaj: 'nowe',
    bilet: 'wolne',
    tytul: 'Pięć celów to pomnik',
    opis: 'Co pięć celów zamyka się rozdział, a ty stawiasz nowy pomnik. Jest ich osiem, od Złotej Łopaty po Globus z Torem.',
    gdzie: [{panel: 'cele'}, {panel: 'ozdoby'}],
    obraz: 'poziom'
  },
  {
    id: '0.12-tydzien',
    rodzaj: 'nowe',
    bilet: 'wolne',
    tytul: 'Cel tygodnia dla całego serwera',
    opis: 'Wszyscy pracują na jeden pasek. Kto dołoży coś od siebie, ten dostanie nagrodę, także gdy go akurat nie ma.',
    gdzie: [{panel: 'cele'}],
    obraz: 'ludzie'
  },
  {
    id: '0.12-wyzwania',
    rodzaj: 'nowe',
    bilet: 'wolne',
    tytul: 'Wyzwania na czas i zamówienia gminy',
    opis: 'Przewieź tłum w 10 minut albo połącz dwie miejscowości w 3 dni. Zegar rusza dopiero, gdy się zgodzisz.',
    gdzie: [{panel: 'cele'}],
    obraz: 'kalendarz'
  },
  {
    id: '0.12-kamienie',
    rodzaj: 'nowe',
    bilet: 'wolne',
    tytul: 'Kamienie milowe bez ostatniego',
    opis: 'Milion pasażerów, potem dwa, pięć i dziesięć. To, co już masz, liczy się od razu, a płaci każdy następny próg.',
    gdzie: [{panel: 'cele'}],
    obraz: 'moneta'
  },
  {
    id: '0.12-gwiazdki',
    rodzaj: 'nowe',
    bilet: 'wolne',
    tytul: 'Linie dostają gwiazdki',
    opis: 'Po jednej za tłok, zarobek i punktualność. Od razu widać, która linia prosi o pomoc.',
    gdzie: [{panel: 'cele'}],
    obraz: 'pociagi'
  },
  {
    id: '0.12-ukryte',
    rodzaj: 'nowe',
    bilet: 'wolne',
    tytul: 'Ponad dwadzieścia ukrytych celów',
    opis: 'Gra nie powie, za co są, póki na nie nie trafisz. Każdy ma nazwę, żart i nagrodę.',
    gdzie: [{panel: 'cele'}],
    obraz: 'prezent'
  },
  {
    id: '0.12-koniec-listy',
    rodzaj: 'naprawione',
    tytul: 'Nowe cele także dla tych z kompletem',
    opis: 'Gra pamięta teraz, po którym celu skończyła się twoja lista, więc dopisane później cele już cię nie ominą.',
    gdzie: [{panel: 'cele'}],
    obraz: 'znak'
  }
] as const satisfies readonly Nowosc[]

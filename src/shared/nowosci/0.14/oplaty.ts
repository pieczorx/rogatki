import type {Nowosc} from '../typy.ts'

/** Opłaty za tory i bramki na autostradzie */
export default [
  {
    id: '0.14-bramki',
    rodzaj: 'nowe',
    bilet: 'wolne',
    wielka: true,
    tytul: 'Bramki na twojej autostradzie',
    opis: 'Postaw je na prostej i ustal cenę do 30 zł. Kto jedzie pierwszy raz, zobaczy ją na tablicy i sam zdecyduje.',
    gdzie: [{panel: 'drogi'}, {panel: 'myto'}],
    obraz: 'bramki'
  },
  {
    id: '0.14-stawka-torow',
    rodzaj: 'nowe',
    bilet: 'wolne',
    tytul: 'Ustal cenę za swoje tory',
    opis: 'Od zera do trzech razy zwykłej ceny. Kto już u ciebie jeździ, o podwyżce dowie się dobę wcześniej.',
    gdzie: [{panel: 'pociagi'}, {panel: 'stacja'}],
    obraz: 'tory'
  },
  {
    id: '0.14-oplaty-kursu',
    rodzaj: 'lepsze',
    tytul: 'Kurs mówi, ile wezmą cudze tory',
    opis: 'Zanim zatrudnisz maszynistę, widzisz komu i ile zapłacisz. Te opłaty są też osobno w zarobkach.',
    gdzie: [{panel: 'pociag', karta: 'kurs'}, {panel: 'finanse'}],
    obraz: 'moneta'
  }
] as const satisfies readonly Nowosc[]

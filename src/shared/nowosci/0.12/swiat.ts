import type {Nowosc} from '../typy.ts'

/** Easter eggi: budynki, drogi, woda, rzeczy, nazwy, ekran, daty, wspólne i rzadkie */
export default [
  {
    id: 'sekrety-miasta',
    rodzaj: 'nowe',
    tytul: 'Nie opieraj się o wieżę',
    opis: 'Budynki, auta i jeziora mają własne humory. Oprzyj się, zrób zdjęcie albo popatrz na rondo. Nie zawsze skończy się na sucho.',
    gdzie: [],
    obraz: 'budynek:piza',
    wielka: true,
    bilet: 'wolne'
  },
  {
    id: 'sekrety-nazwy',
    rodzaj: 'nowe',
    tytul: 'Nazwa zmienia pociąg',
    opis: 'Niektóre nazwy pociągów, statków i przystanków mają skutki. Zacznij od takiej, jaką wymyśliłby przedszkolak.',
    gdzie: [],
    obraz: 'pojazd:ol49',
    bilet: 'wolne'
  },
  {
    id: 'sekrety-czapki',
    rodzaj: 'nowe',
    tytul: 'Czapki, na które ktoś reaguje',
    opis: 'Załóż semafor, pachołek, wianek albo czapkę konduktora i przejdź się. Maszyniści, kierowcy i krowy to zauważą.',
    gdzie: [],
    obraz: 'krowa',
    bilet: 'wolne'
  },
  {
    id: 'sekrety-daty',
    rodzaj: 'nowe',
    tytul: 'Kolej obchodzi swoje święta',
    opis: 'W tłusty czwartek, 1 kwietnia i w Wigilię świat wygląda albo mówi inaczej. Bardzo rzadko przejeżdża też złoty pociąg.',
    gdzie: [],
    obraz: 'budynek:cukiernia',
    bilet: 'wolne'
  },
  {
    id: 'sekrety-razem',
    rodzaj: 'nowe',
    tytul: 'We czworo przy ognisku gra gitara',
    opis: 'Zatańczcie w pięć osób, załóżcie takie same czapki albo pomachajcie sobie z mijających się pociągów.',
    gdzie: [],
    obraz: 'budynek:kino',
    bilet: 'wolne'
  }
] as const satisfies readonly Nowosc[]

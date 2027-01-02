import type {Wersja} from './typy.ts'

export default {
  id: '0.11.7',
  nazwa: 'Baner szuka miejsca',
  dzien: '2027-01-02',
  opis: 'Kto kupił baner, od razu widzi, że trzeba go postawić, i wie, gdzie go potem znaleźć.',
  nowosci: [
    {
      id: '0.11.7-baner',
      rodzaj: 'lepsze',
      tytul: 'Zapłacony baner już się nie zgubi',
      opis: 'Gra przypomina o nim, aż go postawisz albo klikniesz „Nie teraz”. Potem czeka w menu, pod „Moje banery”.',
      gdzie: [{przycisk: 'banery'}, {panel: 'baner'}],
      obraz: 'baner'
    }
  ]
} satisfies Wersja

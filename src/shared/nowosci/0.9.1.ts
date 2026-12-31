import type {Wersja} from './typy.ts'

export default {
  id: '0.9.1',
  nazwa: 'Rogatki dla tramwaju',
  dzien: '2026-12-31',
  opis: 'Tam, gdzie tramwaj przecina ulicę, można wreszcie postawić rogatki, a szerokie drogi na wzgórzach mają znowu wszystkie pasy.',
  nowosci: [
    {
      id: '0.9.1-rogatki-tramwaju',
      rodzaj: 'nowe',
      tytul: 'Rogatki przy torach tramwaju',
      opis: 'Kliknij miejsce, w którym tramwaj przecina ulicę. Światła i szlabany zatrzymają auta, a tramwaj przejedzie szybciej.',
      gdzie: [{panel: 'przejazd'}],
      obraz: 'przejazd'
    },
    {
      id: '0.9.1-pasy-na-wzgorzu',
      rodzaj: 'naprawione',
      tytul: 'Pasy nie znikają na wzgórzu',
      opis: 'Autostrady i aleje na nierównym terenie nie chowają już linii pod asfaltem.',
      gdzie: [],
      obraz: 'droga'
    }
  ]
} satisfies Wersja

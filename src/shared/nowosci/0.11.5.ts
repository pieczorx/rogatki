import type {Wersja} from './typy.ts'

export default {
  id: '0.11.5',
  nazwa: 'Tory do przejęcia',
  dzien: '2027-01-02',
  opis: 'Porzucona linia nie dzieli już świata na pół: kto kupi działkę po terminie, dostaje ją razem z torami.',
  nowosci: [
    {
      id: '0.11.5-przejecie',
      rodzaj: 'lepsze',
      tytul: 'Wygasła działka idzie z torami',
      opis: 'Kup ziemię, której akt wygasł, a tory, przystanki i mosty jej właściciela przejdą na ciebie. Są już w cenie.',
      gdzie: [{panel: 'dzialka'}],
      obraz: 'tory',
      wielka: true
    },
    {
      id: '0.11.5-przedluzanie',
      rodzaj: 'nowe',
      bilet: 'wolne',
      tytul: 'Przedłuż wszystkie akty naraz',
      opis: 'W ostatnim tygodniu otwórz dowolną swoją działkę i przedłuż wszystkie jednym biletem. Inaczej ktoś kupi je z torami.',
      gdzie: [{panel: 'dzialka'}],
      obraz: 'granica'
    }
  ]
} satisfies Wersja

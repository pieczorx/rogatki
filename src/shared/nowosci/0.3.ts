import type {Wersja} from './typy.ts'

export default {
  id: '0.3',
  nazwa: 'Życie',
  dzien: '2026-12-28',
  opis: 'Prawdziwi ludzie, ubrania, statki, misje i konto, które pilnuje postaci.',
  nowosci: [
    {
      id: '0.3-ludzie',
      rodzaj: 'nowe',
      tytul: 'Jesteś człowiekiem',
      opis: 'Zaczynasz w skórze mamuta, a resztę kupujesz w ciucholandzie.',
      gdzie: [{panel: 'postac'}],
      obraz: 'osoba',
      wielka: true
    },
    {
      id: '0.3-statki',
      rodzaj: 'nowe',
      tytul: 'Statki',
      opis: 'Od tratwy po Titanika. Kupuje się je w stoczni nad wodą.',
      gdzie: [{panel: 'statki'}],
      obraz: 'statek',
      wielka: true
    },
    {
      id: '0.3-misje',
      rodzaj: 'nowe',
      tytul: 'Misje od mieszkańców',
      opis: 'Kto ma wykrzyknik nad głową, ten czegoś chce i za to zapłaci.',
      gdzie: [{panel: 'misje'}],
      obraz: 'misja'
    },
    {
      id: '0.3-tramwaje',
      rodzaj: 'nowe',
      tytul: 'Tramwaje w ulicach',
      opis: 'Tory w jezdni, pętle i zajezdnia. Miasto robi się od nich mniejsze.',
      gdzie: [{przycisk: 'tramwaj'}],
      obraz: 'tramwaj'
    },
    {
      id: '0.3-drogi',
      rodzaj: 'nowe',
      tytul: 'Szerokie drogi i węzły',
      opis: 'Pasy, ronda, estakady i autostrada. Stawia się je jednym kliknięciem.',
      gdzie: [{przycisk: 'droga'}],
      obraz: 'droga'
    },
    {
      id: '0.3-konto',
      rodzaj: 'nowe',
      tytul: 'Konto',
      opis: 'Postać przeżyje zgubiony telefon i nową przeglądarkę.',
      gdzie: [{panel: 'konto'}],
      obraz: 'ustawienia'
    }
  ]
} satisfies Wersja

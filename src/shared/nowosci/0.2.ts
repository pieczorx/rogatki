import type {Wersja} from './typy.ts'

export default {
  id: '0.2',
  nazwa: 'Wielki świat',
  dzien: '2026-12-28',
  opis: 'Dwadzieścia krain, własna ziemia, auta, mosty i towary, które opłaca się wieźć daleko.',
  nowosci: [
    {
      id: '0.2-krainy',
      rodzaj: 'nowe',
      tytul: 'Dwadzieścia krain',
      opis: 'Od tundry po pustynię. Każda ma towar, którego nie ma nigdzie indziej.',
      gdzie: [{panel: 'mapa'}],
      obraz: 'mapa',
      wielka: true
    },
    {
      id: '0.2-auta',
      rodzaj: 'nowe',
      tytul: 'Auta z salonu',
      opis: 'Jeżdżą, palą i dają się ukraść. Policja też ma swoje.',
      gdzie: [{panel: 'auta'}],
      obraz: 'auto',
      wielka: true
    },
    {
      id: '0.2-ziemia',
      rodzaj: 'nowe',
      tytul: 'Własna ziemia',
      opis: 'Działki mają właścicieli i ceny. Kupujesz je Ziemią z paska.',
      gdzie: [{przycisk: 'dzialka'}],
      obraz: 'granica'
    },
    {
      id: '0.2-mosty',
      rodzaj: 'nowe',
      tytul: 'Mosty z patyków i ze stali',
      opis: 'Jedne utrzymają pociąg, inne najwyżej kota. Sprawdź przed wjazdem.',
      gdzie: [{przycisk: 'most'}],
      obraz: 'most'
    },
    {
      id: '0.2-cuda',
      rodzaj: 'nowe',
      tytul: 'Cuda świata',
      opis: 'Stawia się je z towarów zwiezionych z dalekich krain, a turyści przyjeżdżają sami.',
      gdzie: [{panel: 'budynki', karta: 'cud'}],
      obraz: 'budynki'
    }
  ]
} satisfies Wersja

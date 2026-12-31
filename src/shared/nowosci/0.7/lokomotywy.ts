import type {Nowosc} from '../typy.ts'

/** Dwanaście nowych lokomotyw */
export default [
  {
    id: 'dwanascie-lokomotyw',
    rodzaj: 'nowe',
    tytul: 'Dwanaście nowych lokomotyw',
    opis: 'Od Pchełki na drugi poziom po Zimorodka na dwudziesty siódmy. Stoją w sklepie na każdym przystanku, między starymi znajomymi.',
    gdzie: [
      {panel: 'sklep', karta: 'lokomotywa'},
      {rzecz: 'pojazd:sm03'},
      {rzecz: 'pojazd:et21'},
      {rzecz: 'pojazd:st43'},
      {rzecz: 'pojazd:sp45'}
    ],
    obraz: 'pojazd:sp45',
    wielka: true
  },
  {
    id: 'parowozy-0.7',
    rodzaj: 'nowe',
    tytul: 'Cztery parowozy prosto z muzeum',
    opis: 'Osiołek z Kopalni, Okejka, Siłaczka z jedenastoma wagonami i Paryżanka w sukni z gładkiej blachy. Żaden nie prosi o drut.',
    gdzie: [
      {panel: 'sklep', karta: 'lokomotywa'},
      {rzecz: 'pojazd:tkh49'},
      {rzecz: 'pojazd:ok22'},
      {rzecz: 'pojazd:ty51'},
      {rzecz: 'pojazd:pm36-1'}
    ],
    obraz: 'pojazd:pm36-1'
  },
  {
    id: 'czternascie-wagonow',
    rodzaj: 'nowe',
    tytul: 'Czternaście wagonów za jedną maszyną',
    opis: 'Tyle ciągnie Dziewięciotysięcznik, i to bez drutu. Tańsze Dwojaczki biorą dwanaście, ale tylko pod prądem.',
    gdzie: [{panel: 'sklep', karta: 'lokomotywa'}, {rzecz: 'pojazd:euro9000'}, {rzecz: 'pojazd:et42'}],
    obraz: 'pojazd:euro9000'
  },
  {
    id: 'szybkie-lokomotywy',
    rodzaj: 'nowe',
    tytul: 'Własne wagony, a jadą 180 na godzinę',
    opis: 'Wektor rozpędza dziesięć wagonów do 180 km/h. Zimorodek robi 220 na samym wodorze, tylko każe na siebie długo czekać.',
    gdzie: [{panel: 'sklep', karta: 'lokomotywa'}, {rzecz: 'pojazd:vectron'}, {rzecz: 'pojazd:zimorodek'}],
    obraz: 'pojazd:zimorodek'
  }
] satisfies readonly Nowosc[]

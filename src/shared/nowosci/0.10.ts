import type {Wersja} from './typy.ts'

export default {
  id: '0.10',
  nazwa: 'Prawdziwe ładowanie',
  dzien: '2026-12-31',
  opis: 'Elektryki ładują się tyle co w prawdziwym świecie, więc podłącz auto, zajmij się czymś innym i wróć do niego później.',
  nowosci: [
    {
      id: '0.10-ladowanie',
      rodzaj: 'nowe',
      tytul: 'Elektryk ładuje się sam',
      opis: 'Podłącz auto, wysiądź i wróć później. Od kwadransów po godziny, a prąd płynie nawet wtedy, gdy wyjdziesz z gry.',
      gdzie: [{panel: 'auta'}, {rzecz: 'budynek:superladowajka'}],
      obraz: 'budynek:superladowajka',
      wielka: true
    },
    {
      id: '0.10-postoj',
      rodzaj: 'nowe',
      tytul: 'Opłata za zajmowanie ładowarki',
      opis: 'Po naładowaniu masz chwilę za darmo, a potem płacisz za każdą minutę. Cenę widać przed podłączeniem auta.',
      gdzie: [{rzecz: 'budynek:megapasek'}],
      obraz: 'budynek:megapasek'
    },
    {
      id: '0.10-gminne-ladowarki',
      rodzaj: 'nowe',
      tytul: 'Gminne ładowarki i kolejki',
      opis: 'Stoją w wielu miejscowościach. Gdy ktoś akurat się ładuje, stań w kolejce, a nikt się przed ciebie nie wepchnie.',
      gdzie: [{rzecz: 'budynek:slupek-miejski'}],
      obraz: 'budynek:slupek-miejski'
    },
    {
      id: '0.10-zielone-tablice',
      rodzaj: 'nowe',
      tytul: 'Zielone tablice',
      opis: 'Auta na prąd i na wodór mają zielone tablice, także te, które mijasz na drodze.',
      gdzie: [],
      obraz: 'auto'
    }
  ]
} satisfies Wersja

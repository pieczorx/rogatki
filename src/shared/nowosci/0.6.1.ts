import type {Wersja} from './typy.ts'

export default {
  id: '0.6.1',
  nazwa: 'Miejsce dla drewna',
  dzien: '2026-12-31',
  opis: 'Pociąg towarowy nie rozkłada już garści towaru po wszystkich wagonach.',
  nowosci: [
    {
      id: '0.6.1-garsc',
      rodzaj: 'naprawione',
      tytul: 'Parę dyń nie zajmuje całego pociągu',
      opis: 'Mała sterta jedzie w jednym wagonie, a reszta czeka na to, co leży dalej. Place przy trasie zapełnią się bez zmian w kursie.',
      gdzie: [{panel: 'pociag', karta: 'kurs'}],
      obraz: 'towary'
    },
    {
      id: '0.6.1-zajete-wagony',
      rodzaj: 'lepsze',
      tytul: 'Widać, czemu towar został na rampie',
      opis: 'Gdy pociąg staje, ale wagony ma pełne czegoś innego, panel Surowce mówi, który to pociąg i co wiezie.',
      gdzie: [{panel: 'surowce'}],
      obraz: 'pociagi'
    }
  ]
} satisfies Wersja

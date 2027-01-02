import type {Nowosc} from '../typy.ts'

/** Groźne zjawiska i ochrona przed nimi */
export default [
  {
    id: '0.12-grozna-pogoda',
    rodzaj: 'nowe',
    bilet: 'wolne',
    tytul: 'Ogień, tornado i kamień z kosmosu',
    opis: 'Raz na kilkanaście godzin przychodzi groźna pogoda. Megafon ostrzega dwie minuty wcześniej i mówi, co i gdzie.',
    gdzie: [],
    obraz: 'tornado',
    wielka: true
  },
  {
    id: '0.12-na-zla-pogode',
    rodzaj: 'nowe',
    bilet: 'wolne',
    tytul: 'Wentylator na tornado, worki na powódź',
    opis: 'Na półce „Na złą pogodę” jest ochrona przed żywiołami. Zasięg widać przed kupnem, a sąsiedzi korzystają gratis.',
    gdzie: [{panel: 'ozdoby'}],
    obraz: 'wentylator'
  },
  {
    id: '0.12-do-naprawy',
    rodzaj: 'nowe',
    bilet: 'wolne',
    tytul: 'Naprawa jednym przyciskiem',
    opis: 'Lista „Do naprawy” pokazuje, co ucierpiało i za ile. Nic nie znika na zawsze, a po czasie naprawia się samo.',
    gdzie: [{panel: 'szkody'}],
    obraz: 'burz'
  },
  {
    id: '0.12-plonaca-teslunia',
    rodzaj: 'nowe',
    bilet: 'wolne',
    tytul: 'Teslunia na torach pali się długo',
    opis: 'Po spotkaniu z pociągiem dymi przez dziesięć minut i zapala się jeszcze raz. Auto potem wraca do właściciela.',
    gdzie: [],
    obraz: 'teslunia'
  }
] as const satisfies readonly Nowosc[]

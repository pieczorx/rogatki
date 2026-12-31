import type {Nowosc} from '../typy.ts'

/** Budowa tylko z własnych towarów */
export default [
  {
    id: '0.7-ze-swojego',
    rodzaj: 'lepsze',
    tytul: 'Budujesz ze swoich towarów',
    opis: 'Cegły, deski i stal biorą się tylko ze składu podręcznego i z twoich magazynów. Hurtownia na budowy już nie wozi.',
    gdzie: [{panel: 'budynki'}, {panel: 'budynek'}],
    obraz: 'budynek:cegielnia',
    wielka: true
  },
  {
    id: '0.7-czego-brakuje',
    rodzaj: 'nowe',
    tytul: 'Katalog mówi, czego brakuje',
    opis: 'Przy budynku i statku widać, ile masz, ile jeszcze trzeba, kto to zrobi i jaki magazyn to przechowa.',
    gdzie: [{panel: 'budynki'}, {panel: 'stocznia'}],
    obraz: 'budynek:plac-skladowy'
  },
  {
    id: '0.7-hurtownia-dla-zakladow',
    rodzaj: 'lepsze',
    tytul: 'Hurtownia wozi dla zakładów',
    opis: 'Zamów surowiec do magazynu tuż obok cegielni albo huty. Zbudować z niego nic nie można, ale to, co zrobi zakład, jest już twoje.',
    gdzie: [{panel: 'surowce', karta: 'magazyny'}],
    obraz: 'budynek:halda'
  },
  {
    id: '0.7-bez-stali-przed-huta',
    rodzaj: 'lepsze',
    tytul: 'Kopalnia rudy bez stali',
    opis: 'Do pierwszej huty wystarczą deski i cegły: z nich stają kopalnia rudy, hala i reszta wczesnych budynków. Ceny się nie zmieniły.',
    gdzie: [{panel: 'budynki', karta: 'wydobycie'}, {rzecz: 'budynek:odkrywka'}],
    obraz: 'budynek:odkrywka'
  }
] satisfies readonly Nowosc[]

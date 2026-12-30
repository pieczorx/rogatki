import type {Nowosc} from '../typy.ts'

/** Budowy i dostawy materiałów */
export default [
  {
    id: '0.5-budowa',
    rodzaj: 'nowe',
    tytul: 'Budynki stawia się na oczach',
    opis: 'Chata staje w kilkanaście sekund, wieżowiec w minutę, a cud w trzy. Rosną mury i rusztowanie, stuka ekipa, a przy dużych pracuje żuraw.',
    gdzie: [{panel: 'budynki'}, {panel: 'budynek'}],
    obraz: 'budynek:blok',
    wielka: true
  },
  {
    id: '0.5-dostawy-na-budowe',
    rodzaj: 'nowe',
    tytul: 'Materiały przyjeżdżają same',
    opis: 'Przed kliknięciem widać, z którego magazynu przyjadą cegły, za ile i kiedy. Czego nie masz, dowiezie hurtownia, tylko dwa razy drożej.',
    gdzie: [{panel: 'budynki'}],
    obraz: 'budynek:magazyn'
  },
  {
    id: '0.5-przebudowa',
    rodzaj: 'lepsze',
    tytul: 'Przebudowa bez wyprowadzki',
    opis: 'Póki trwa przebudowa, lokatorzy mieszkają po staremu i płacą czynsz. Przerwaną budowę oddają w całości, razem z materiałem.',
    gdzie: [{panel: 'budynek'}],
    obraz: 'budynek:kamienica'
  }
] satisfies readonly Nowosc[]

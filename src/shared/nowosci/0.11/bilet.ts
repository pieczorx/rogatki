import type {Nowosc} from '../typy.ts'

export default [
  {
    id: '0.11-bilet-miesieczny',
    rodzaj: 'nowe',
    tytul: 'Bilet miesięczny',
    opis: 'Kosmodrom, lotniskowiec i dziesiątki innych okazów. Płacisz co miesiąc albo raz, a rezygnujesz jednym przyciskiem.',
    gdzie: [{przycisk: 'bilet'}, {panel: 'bilet'}],
    obraz: 'bilet',
    wielka: true,
    bilet: 'na-bilet',
    oBilecie: true
  },
  {
    id: '0.11-okazy-na-bilet',
    rodzaj: 'nowe',
    tytul: 'Żółty znaczek przy największych okazach',
    opis: 'Część rzeczy od poziomu 20 kupuje się teraz z biletem. Kliknij, żeby je obejrzeć. Co już masz, zostaje twoje.',
    gdzie: [{panel: 'budynki', karta: 'cud'}, {panel: 'sklep'}, {panel: 'salon'}, {panel: 'stocznia'}],
    obraz: 'budynek:kosmodrom',
    bilet: 'na-bilet',
    oBilecie: true
  },
  {
    id: '0.11-kod-na-bilet',
    rodzaj: 'nowe',
    tytul: 'Kod na darmowy bilet',
    opis: 'Masz kod ze streama albo w nagrodę? Wpisz go w ustawieniach, pod „Bilet miesięczny”. Działa też bez konta.',
    gdzie: [{panel: 'bilet'}, {panel: 'ustawienia'}],
    obraz: 'prezent',
    bilet: 'wolne',
    oBilecie: true
  }
] satisfies Nowosc[]

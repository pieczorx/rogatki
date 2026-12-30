import type {Nowosc} from '../typy.ts'

/** Promy i rzeki */
export default [
  {
    id: '0.5-rejs',
    rodzaj: 'nowe',
    tytul: 'W rejsie jest co robić',
    opis: 'Gdy prom płynie, karm z burty mewy, łów ryby albo postaw wszystkim herbatę w barze. Przy brzegu wszystko kończy się samo.',
    gdzie: [{przycisk: 'prom'}],
    obraz: 'statek:prom',
    wielka: true
  },
  {
    id: '0.5-glebokosc',
    rodzaj: 'nowe',
    tytul: 'Im szersza rzeka, tym głębsza',
    opis: 'Mały prom popłynie prawie wszędzie, duży potrzebuje szerokiej rzeki. Na mapie kursu za płytka woda jest w czerwone kreski.',
    gdzie: [{panel: 'statek', karta: 'kapitan'}, {panel: 'mapa'}, {panel: 'stocznia'}],
    obraz: 'statek:barka',
    wielka: true
  },
  {
    id: '0.5-przeprawa',
    rodzaj: 'nowe',
    tytul: 'Przeprawa w poprzek rzeki',
    opis: 'Postaw dwie przystanie naprzeciw siebie, nawet na wąskiej rzece. Podgląd powie, jaki największy statek tam podpłynie.',
    gdzie: [{panel: 'przystanki', karta: 'woda'}, {przycisk: 'prom'}],
    obraz: 'przystanek:woda-rampa'
  },
  {
    id: '0.5-prom-na-korbe',
    rodzaj: 'nowe',
    tytul: 'Prom na korbę, pychówka i tratwa',
    opis: 'Trzy małe promy bez silnika wchodzą na rzeki, na których większe siadają na mieliźnie. Dwa auta zabierze ten na korbę.',
    gdzie: [{rzecz: 'statek:korbowy'}, {rzecz: 'statek:pychowka'}, {rzecz: 'statek:splaw'}],
    obraz: 'statek:korbowy'
  },
  {
    id: '0.5-mijanie',
    rodzaj: 'lepsze',
    tytul: 'Promy ustępują sobie drogi',
    opis: 'Mijają się prawą burtą, a na wolne miejsce przy pomoście czekają z boku. Gdy prom stoi, jego panel mówi, na kogo czeka.',
    gdzie: [{panel: 'statek'}],
    obraz: 'prom'
  }
] satisfies readonly Nowosc[]

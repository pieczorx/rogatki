import type {Wersja} from './typy.ts'

/** Ropa, rafineria, stacje ze zbiornikami i budynki na otwartym morzu, docs/PALIWO.md */
export default {
  id: '0.13',
  nazwa: 'Ropa, fale i paprykarz',
  dzien: '2027-01-02',
  opis: 'Z ropy spod morza robisz paliwo i wozisz je na własne stacje. Na otwartym morzu staje też hotel, akwarium i całe księstwo.',
  nowosci: [
    {
      id: '0.13-rafineria',
      rodzaj: 'nowe',
      bilet: 'wolne',
      tytul: 'Paliwo z własnej rafinerii',
      opis: 'Postaw platformę na polu ropy, czyli tam, gdzie na morzu pływa boja. Rafineria na lądzie zrobi z tej ropy paliwo.',
      gdzie: [{panel: 'budynki', karta: 'morze'}, {rzecz: 'budynek:rafineria'}, {rzecz: 'budynek:platforma'}],
      obraz: 'budynek:rafineria',
      wielka: true
    },
    {
      id: '0.13-morze',
      rodzaj: 'nowe',
      bilet: 'wolne',
      tytul: 'Buduj na otwartym morzu',
      opis: 'Zakładka „Morze” w Budynkach ma hotel, akwarium i resztę na palach. Pirs i tragarze są w cenie, więc dopłynie tam statek z kursem.',
      gdzie: [{panel: 'budynki', karta: 'morze'}, {rzecz: 'budynek:hotel-pale'}, {rzecz: 'budynek:akwarium-morskie'}],
      obraz: 'budynek:hotel-pale',
      wielka: true
    },
    {
      id: '0.13-stacje',
      rodzaj: 'nowe',
      bilet: 'wolne',
      tytul: 'Mieszkańcy tankują u ciebie',
      opis: 'Dowieź paliwo na swoją stację, a auta przyjadą same i zapłacą tobie całą cenę. Ty tankujesz u siebie za darmo.',
      gdzie: [{panel: 'budynki', karta: 'paliwo'}, {rzecz: 'budynek:dystrybutor'}, {rzecz: 'budynek:stacja-plywajaca'}],
      obraz: 'budynek:dystrybutor'
    },
    {
      id: '0.13-ryby',
      rodzaj: 'nowe',
      bilet: 'wolne',
      tytul: 'Ryby z własnej hodowli',
      opis: 'Smażalnia, tawerna i hala rybna zarabiają z nimi o połowę więcej. Gdy dodasz zboże, fabryka zrobi z nich paprykarz.',
      gdzie: [{panel: 'budynki', karta: 'morze'}, {rzecz: 'budynek:hodowla-ryb'}, {rzecz: 'budynek:paprykarnia'}],
      obraz: 'budynek:hodowla-ryb'
    },
    {
      id: '0.13-wagony',
      rodzaj: 'nowe',
      bilet: 'wolne',
      tytul: 'Wagony na ropę, paliwo, ryby i paprykarz',
      opis: 'Każdy z tych towarów ma po dwa własne wagony. Ropa jedzie w kałamarzu, a ryby w dziobie pelikana.',
      gdzie: [{panel: 'sklep', karta: 'towarowy'}, {rzecz: 'pojazd:towarowy-pelikan'}, {rzecz: 'pojazd:towarowy-kalamarz'}],
      obraz: 'pojazd:towarowy-pelikan'
    },
    {
      id: '0.13-ksiestwo',
      rodzaj: 'nowe',
      bilet: 'wolne',
      tytul: 'Własne księstwo na morzu',
      opis: 'Na Księstwie na Palach mieszka 120 osób. Postaw je z dala od innych, a założysz nową miejscowość na środku morza.',
      gdzie: [{panel: 'budynki', karta: 'morze'}, {rzecz: 'budynek:fort-morski'}],
      obraz: 'budynek:fort-morski'
    },
    {
      id: '0.13-latarnia',
      rodzaj: 'nowe',
      bilet: 'wolne',
      tytul: 'Latarnia, przy której sztorm nie straszy',
      opis: 'Do 90 pól od Latarni na Ostatnim Kamieniu zła pogoda nie spowalnia statków. Latarnia odkrywa też wielki kawał mapy.',
      gdzie: [{panel: 'budynki', karta: 'morze'}, {rzecz: 'budynek:latarnia-skala'}],
      obraz: 'budynek:latarnia-skala'
    },
    {
      id: '0.13-wiatraki',
      rodzaj: 'nowe',
      bilet: 'wolne',
      tytul: 'Wiatraki zarabiają tyle, ile wieje',
      opis: 'Farma na morzu nie potrzebuje miasta ani klientów. W ciszę zarabia mało, a w wichurę nawet trzy razy więcej niż zwykle.',
      gdzie: [{panel: 'budynki', karta: 'morze'}, {rzecz: 'budynek:farma-wiatrowa'}],
      obraz: 'budynek:farma-wiatrowa'
    },
    {
      id: '0.13-pelne-zbiorniki',
      rodzaj: 'lepsze',
      tytul: 'Twoje stacje mają zapas na start',
      opis: 'Dystrybutory, które już stały, dostały pełne zbiorniki. Gdy paliwo się skończy, zawiśnie nad nimi tabliczka „Brak paliwa”.',
      gdzie: [{rzecz: 'budynek:dystrybutor-prl'}, {rzecz: 'budynek:szybki-slupek'}],
      obraz: 'budynek:dystrybutor-prl'
    }
  ]
} satisfies Wersja

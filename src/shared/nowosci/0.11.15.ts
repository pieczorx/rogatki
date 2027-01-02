import type {Wersja} from './typy.ts'

export default {
  id: '0.11.15',
  nazwa: 'Wagony z pomysłem',
  dzien: '2027-01-02',
  opis: 'Każdy towar ma teraz własne wagony, a wagon mieszany bierze każdego po trochu.',
  nowosci: [
    {
      id: '0.11.15-wagony-na-towar',
      rodzaj: 'nowe',
      bilet: 'wolne',
      wielka: true,
      tytul: 'Wagony zrobione pod jeden towar',
      opis: 'Jest ich 76 i każdy wygląda inaczej. Za te same pieniądze mieszczą dużo więcej i ładują się dwa razy szybciej.',
      gdzie: [{panel: 'sklep', karta: 'towarowy'}, {rzecz: 'pojazd:towarowy-wiadro'}, {rzecz: 'pojazd:towarowy-garnek'}],
      obraz: 'pojazd:towarowy-kopciuch'
    },
    {
      id: '0.11.15-przegrody',
      rodzaj: 'lepsze',
      wielka: true,
      tytul: 'Wagon mieszany ma przegrody',
      opis: 'W każdej jedzie inny towar, więc pociąg mijający trzy kopalnie bierze z każdej po trochu i żadnej nie omija.',
      gdzie: [{panel: 'pociag', karta: 'sklad'}],
      obraz: 'pojazd:towarowy-res'
    },
    {
      id: '0.11.15-polki',
      rodzaj: 'lepsze',
      tytul: 'Wagony w sklepie stoją na półkach',
      opis: 'Wybierasz towar i widzisz wagony na niego. Tak samo działa „Dodaj wagon” w panelu pociągu.',
      gdzie: [{panel: 'sklep', karta: 'towarowy'}],
      obraz: 'pojazd:towarowy-garnek'
    },
    {
      id: '0.11.15-wyladunek',
      rodzaj: 'naprawione',
      tytul: 'Wyładujesz wagon także bez maszynisty',
      opis: 'Gdy prowadzisz sam i stoisz przy rampie, w panelu pociągu czeka „Wyładuj na rampę”. Wcześniej przycisku brakowało.',
      gdzie: [{panel: 'pociag', karta: 'sklad'}],
      obraz: 'towary'
    }
  ]
} satisfies Wersja

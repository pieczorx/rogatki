import type {Wersja} from './typy.ts'

export default {
  id: '0.10.3',
  nazwa: 'Nowa nazwa',
  dzien: '2027-01-01',
  opis: 'Rogatki nazywają się teraz Wykolejka i mieszkają pod adresem wykolejka.pl. Świat, postacie i długi zostają te same.',
  nowosci: [
    {
      id: '0.10.3-wykolejka',
      rodzaj: 'nowe',
      tytul: 'Rogatki to teraz Wykolejka',
      opis: 'Nowy adres to wykolejka.pl. Ze starego trafisz tu razem ze swoją postacią, zdjęciami i znacznikiem na mapie.',
      gdzie: [],
      obraz: 'pociagi',
      wielka: true
    }
  ]
} satisfies Wersja

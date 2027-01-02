import type {Wersja} from './typy.ts'

export default {
  id: '0.11.5',
  nazwa: 'Wiki zna każdą rzecz',
  dzien: '2027-01-02',
  opis: 'Wyszukiwarka w wiki znajduje też rzeczy ze sklepów, stroje, towary, zwierzęta, ryby i znaleziska.',
  nowosci: [
    {
      id: '0.11.5-wiki-szuka',
      rodzaj: 'naprawione',
      tytul: 'Wiki znajdzie nawet burgera w złocie',
      opis: 'Wpisz nazwę, a wynik zaprowadzi prosto do tej rzeczy. Przy rzeczach ze sklepów i strojach jest też, gdzie je kupisz.',
      gdzie: [{przycisk: 'wiki'}],
      obraz: 'wiki'
    }
  ]
} satisfies Wersja

import type {Wersja} from './typy.ts'

export default {
  id: '0.11.13',
  nazwa: 'Mysz, która nie ginie w śniegu',
  dzien: '2027-01-02',
  opis: 'Gra ma własną mysz: żółtą, z ciemnym brzegiem, więc widać ją w śniegu, na trawie i w nocy.',
  nowosci: [
    {
      id: '0.11.13-mysz',
      rodzaj: 'nowe',
      bilet: 'wolne',
      tytul: 'Mysz widać nawet na śniegu',
      opis: 'Zamiast białej strzałki masz żółtą, z ogonkiem w paski jak szlaban. Nad przyciskiem zmienia się w rękawicę.',
      gdzie: [],
      obraz: 'mysz',
      wielka: true
    },
    {
      id: '0.11.13-celownik',
      rodzaj: 'lepsze',
      tytul: 'Wyraźny celownik w widoku z oczu',
      opis: 'Zamiast białej kropki na środku jest żółty romb z ciemnym brzegiem. Pierścień wokół mówi, że możesz kliknąć.',
      gdzie: [],
      obraz: 'celownik'
    }
  ]
} satisfies Wersja

import type {Wersja} from './typy.ts'

export default {
  id: '0.11.14',
  nazwa: 'Przystanek, który tylko daje',
  dzien: '2027-01-02',
  opis: 'Gdy zabronisz przywozić towar na przystanek, nadal można go stamtąd wywozić.',
  nowosci: [
    {
      id: '0.11.14-tylko-przyjazd',
      rodzaj: 'lepsze',
      wielka: true,
      tytul: 'Co może tu przyjechać',
      opis: 'Tak nazywa się teraz lista „Przyjmowane towary”. Odkliknięty towar nie przyjedzie na przystanek, ale zawsze może z niego odjechać.',
      gdzie: [{panel: 'stacja'}],
      obraz: 'towary'
    },
    {
      id: '0.11.14-kopalnia-wysyla',
      rodzaj: 'naprawione',
      tytul: 'Kopalnia nie staje przez zakaz przyjazdu',
      opis: 'Wcześniej odkliknięcie węgla przy kopalni zatrzymywało też samą kopalnię. Teraz dalej sypie na rampę, a pociągi go zabierają.',
      gdzie: [{panel: 'stacja'}],
      obraz: 'budynek:kopalnia'
    }
  ]
} satisfies Wersja

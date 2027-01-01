import type {Wersja} from './typy.ts'

export default {
  id: '0.10.1',
  nazwa: 'Szlaban w górę',
  dzien: '2027-01-01',
  opis: 'Gdy wychodzi nowa wersja, gra mówi o tym wprost, zamiast udawać awarię, i wpuszcza z powrotem po jednym kliknięciu.',
  nowosci: [
    {
      id: '0.10.1-aktualizacja',
      rodzaj: 'lepsze',
      tytul: 'Aktualizacja bez zerwanego połączenia',
      opis: 'Przy nowej wersji zobaczysz, co w niej jest, i jeden przycisk. Po odświeżeniu stoisz tam, gdzie wcześniej.',
      gdzie: [],
      obraz: 'przejazd'
    }
  ]
} satisfies Wersja

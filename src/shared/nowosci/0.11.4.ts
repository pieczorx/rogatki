import type {Wersja} from './typy.ts'

export default {
  id: '0.11.4',
  nazwa: 'Gdzie ja właściwie jestem',
  dzien: '2027-01-02',
  opis: 'Gra mówi, w jakiej krainie stoisz, a mapa, co to za kraina pod kursorem.',
  nowosci: [
    {
      id: '0.11.4-kraina',
      rodzaj: 'nowe',
      bilet: 'wolne',
      tytul: 'Nazwa krainy pod mapką',
      opis: 'Nad współrzędnymi stoi nazwa krainy, w której jesteś. Zmienia się, gdy tylko przejdziesz granicę.',
      gdzie: [],
      obraz: 'granica'
    },
    {
      id: '0.11.4-mapa',
      rodzaj: 'nowe',
      bilet: 'wolne',
      tytul: 'Mapa mówi, co to za kraina',
      opis: 'Najedź na odkryte miejsce, a przy kursorze pokaże się nazwa krainy. Na telefonie dotknij mapy.',
      gdzie: [{panel: 'mapa'}],
      obraz: 'mapa'
    }
  ]
} satisfies Wersja

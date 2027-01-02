import type {Wersja} from './typy.ts'

export default {
  id: '0.11.6',
  nazwa: 'Cała flota w jednym miejscu',
  dzien: '2027-01-02',
  opis: 'Lista „Moje pojazdy” pokazuje wszystkie twoje statki, także te bez kapitana.',
  nowosci: [
    {
      id: '0.11.6-statki',
      rodzaj: 'naprawione',
      tytul: 'Statki nie znikają z listy',
      opis: 'W „Moich pojazdach” są już wszystkie twoje statki. Wcześniej brakowało tych, które nigdy nie miały kapitana.',
      gdzie: [{panel: 'pociagi'}],
      obraz: 'statek:wodolot'
    }
  ]
} satisfies Wersja

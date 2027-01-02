import type {Wersja} from './typy.ts'

export default {
  id: '0.11.12',
  nazwa: 'Nic się już nie zgubi',
  dzien: '2027-01-02',
  opis: '„Moje pojazdy” pokazują wszystko, co masz: pociągi, samochody i każdy statek, także z drugiego końca świata.',
  nowosci: [
    {
      id: '0.11.12-samochody',
      rodzaj: 'nowe',
      bilet: 'wolne',
      wielka: true,
      tytul: 'Samochody na liście pojazdów',
      opis: 'Przycisk „Pociągi” to teraz „Pojazdy”. Przy każdym aucie widać, jak jest daleko i ile ma w baku, a oko pokaże, gdzie stoi.',
      gdzie: [{panel: 'pociagi'}],
      obraz: 'pojazdy'
    },
    {
      id: '0.11.12-statki',
      rodzaj: 'naprawione',
      tytul: 'Statki nie znikają z listy',
      opis: 'W „Moich pojazdach” są już wszystkie twoje statki. Wcześniej brakowało tych, które nigdy nie miały kapitana.',
      gdzie: [{panel: 'pociagi'}],
      obraz: 'statek:wodolot'
    }
  ]
} satisfies Wersja

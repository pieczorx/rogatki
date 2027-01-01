import type {Wersja} from './typy.ts'

export default {
  id: '0.10.4',
  nazwa: 'Kapitan patrzy w obie strony',
  dzien: '2027-01-01',
  opis: 'Kapitan ułoży kurs także tam, gdzie od strony celu przystań zasłania brzeg albo niski most.',
  nowosci: [
    {
      id: '0.10.4-druga-burta',
      rodzaj: 'naprawione',
      tytul: 'Kapitan nie wymyśla już „za wąsko”',
      opis: 'Gdy przed dziobem jest brzeg albo niski most, statek odbija w drugą stronę. Ułóż kurs jeszcze raz tam, gdzie się nie dało.',
      gdzie: [{panel: 'statek', karta: 'kapitan'}],
      obraz: 'statek:tramwaj-wodny'
    }
  ]
} satisfies Wersja

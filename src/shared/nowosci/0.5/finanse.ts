import type {Nowosc} from '../typy.ts'

/** Panel surowców, kasa i statystyki */
export default [
  {
    id: '0.5-surowce',
    rodzaj: 'nowe',
    tytul: 'Panel Surowce',
    opis: 'Co masz, gdzie to leży i czemu huta stoi. Stąd zamówisz towar do magazynu, z ceną i czasem przed kliknięciem.',
    gdzie: [{panel: 'surowce'}],
    obraz: 'towary'
  },
  {
    id: '0.5-zarobki',
    rodzaj: 'nowe',
    tytul: 'Na czym zarabiasz',
    opis: 'Zarobki na minutę pod pieniędzmi, a w panelu wykres, wpływy i wydatki po kolei oraz najlepsze i najsłabsze pojazdy.',
    gdzie: [{panel: 'finanse'}],
    obraz: 'moneta'
  },
  {
    id: '0.5-ladunek',
    rodzaj: 'lepsze',
    tytul: 'Widać, co wiezie pociąg',
    opis: 'Każdy wagon pokazuje swój towar, a przystanek mówi, co leży na rampie i kto to zabierze. Przy kopalni kasa zaczyna od wagonów towarowych.',
    gdzie: [
      {panel: 'pociag', karta: 'sklad'},
      {panel: 'sklep', karta: 'towarowy'}
    ],
    obraz: 'pociagi'
  },
  {
    id: '0.5-postoj',
    rodzaj: 'nowe',
    tytul: 'Towar na przystankach kursu',
    opis: 'W kursie pociągu towarowego wybierzesz, co gdzie ładuje i czy czeka na pełne wagony. Bez zmian sam wie, co robić.',
    gdzie: [{panel: 'pociag', karta: 'kurs'}],
    obraz: 'towary'
  },
  {
    id: '0.5-oplaty',
    rodzaj: 'lepsze',
    tytul: 'Rachunek za cudze tory',
    opis: 'Gdy twój pociąg jedzie po cudzych torach, co jakiś czas dostajesz jeden napis: ile, komu i za który pociąg.',
    gdzie: [{panel: 'finanse'}],
    obraz: 'tory'
  }
] satisfies readonly Nowosc[]

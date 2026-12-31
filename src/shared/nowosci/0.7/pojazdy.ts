import type {Nowosc} from '../typy.ts'

/** Lista „Moje pojazdy”: stoi w miejscu, jest niższa, a kłopoty mieszczą się w ikonce */
export default [
  {
    id: 'lista-pojazdow-stoi',
    rodzaj: 'naprawione',
    tytul: 'Lista pojazdów już nie skacze',
    opis: 'Na górze stoją ostatnio kupione, a kolejność zmieniasz tylko ty: wybierz najbliższe, najlepiej zarabiające albo te z kłopotami.',
    gdzie: [{panel: 'pociagi'}],
    obraz: 'pociagi',
    wielka: true
  },
  {
    id: 'lista-pojazdow-niska',
    rodzaj: 'lepsze',
    tytul: 'Cztery razy więcej pojazdów naraz',
    opis: 'Wiersze są niskie, a pojazd widać z boku w całej okazałości. Przy dłuższej liście szukasz po nazwie, numerze linii i rodzaju.',
    gdzie: [{panel: 'pociagi'}],
    obraz: 'tramwaj'
  },
  {
    id: 'klopot-w-ikonce',
    rodzaj: 'lepsze',
    tytul: 'Kłopot to jedna ikonka',
    opis: 'Czerwona czeka na ciebie, żółta minie sama. Wskaż ją albo dotknij, a zobaczysz powód i przyciski. Krótkich postojów nie zgłasza.',
    gdzie: [{panel: 'pociagi'}],
    obraz: 'znak'
  }
] satisfies readonly Nowosc[]

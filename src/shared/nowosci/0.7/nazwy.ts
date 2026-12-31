import type {Nowosc} from '../typy.ts'

/** Miliony nazw miejscowości */
export default [
  {
    id: '0.7-miliony-nazw',
    rodzaj: 'lepsze',
    tytul: 'Miliony nowych nazw miejscowości',
    opis: 'Nowo odkryta wieś nazywa się inaczej niż wszystkie na mapie, na przykład Dolina Kałuż. Te, które już znasz, się nie zmieniły.',
    gdzie: [{panel: 'mapa'}],
    obraz: 'mapa'
  },
  {
    id: '0.7-kostka-z-nazwami',
    rodzaj: 'lepsze',
    tytul: 'Kostka nie losuje w kółko tego samego',
    opis: 'Stawiasz dom z dala od innych? Klikaj kostkę obok nazwy osady, aż trafisz na swoje Pierogowo bez Asfaltu.',
    gdzie: [{panel: 'budynki'}],
    obraz: 'dom'
  }
] satisfies readonly Nowosc[]

import type {Nowosc} from '../typy.ts'

/** Perony, kamera i znajomi */
export default [
  {
    id: '0.5-kolejka',
    rodzaj: 'naprawione',
    tytul: 'Kolejka na miarę miejscowości',
    opis: 'Przy małej wsi nie stoi już kilkaset osób. Panel przystanku mówi, czy kolejkę ogranicza peron, czy liczba mieszkańców.',
    gdzie: [{panel: 'stacja'}],
    obraz: 'ludzie'
  }
] satisfies readonly Nowosc[]

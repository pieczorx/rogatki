import type {Nowosc} from '../typy.ts'

/** Jazda autem, policja, piesi i ruch */
export default [
  {
    id: '0.14-auto-trzyma-sie-drogi',
    rodzaj: 'nowe',
    bilet: 'wolne',
    wielka: true,
    tytul: 'Auto trzyma się drogi',
    opis: 'W zakręcie pomaga skręcać, a przy dużej prędkości nie wypada za krawężnik. Zwolnij, żeby zjechać z drogi.',
    gdzie: [{panel: 'ustawienia'}],
    obraz: 'auto'
  }
] as const satisfies readonly Nowosc[]

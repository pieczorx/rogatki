import type {Nowosc} from '../typy.ts'

export default [
  {
    id: '0.11-prywatnosc',
    rodzaj: 'lepsze',
    tytul: 'Wiesz, co zapisujemy',
    opis: 'Gra pyta o zgodę na statystyki, a grać da się i bez niej. Zdanie zmienisz w ustawieniach, pod „Prywatność”.',
    gdzie: [{panel: 'prywatnosc'}, {panel: 'ustawienia'}],
    obraz: 'osoba'
  }
] satisfies Nowosc[]

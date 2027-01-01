import type {Nowosc} from '../typy.ts'

export default [
  {
    id: '0.11-haslo',
    rodzaj: 'nowe',
    tytul: 'Konto na e-mail i hasło',
    opis: 'Wchodzisz od razu, bez czekania na list z kodem. Masz już konto? Hasło ustawisz w ustawieniach, pod „Konto”.',
    gdzie: [{panel: 'konto'}, {panel: 'ustawienia'}],
    obraz: 'osoba',
    bilet: 'wolne'
  }
] satisfies Nowosc[]

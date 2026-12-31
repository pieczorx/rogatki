import type {Nowosc} from '../typy.ts'

/** Wiki otwierana w trakcie grania */
export default [
  {
    id: 'wiki-w-grze',
    rodzaj: 'nowe',
    tytul: 'Wiki bez wychodzenia z gry',
    opis: 'Otwiera ją klawisz U albo książka w menu. W środku są poradniki, baza i wyszukiwarka, a świat jedzie dalej.',
    gdzie: [{przycisk: 'wiki'}],
    obraz: 'wiki',
    wielka: true
  },
  {
    id: 'wiki-czeka',
    rodzaj: 'nowe',
    tytul: 'Wiki czeka tam, gdzie ją zamkniesz',
    opis: 'Przerwij w pół zdania i graj. Po otwarciu stoi ta sama strona, przewinięta tak samo, z tym samym w wyszukiwarce.',
    gdzie: [{przycisk: 'wiki'}],
    obraz: 'album'
  },
  {
    id: 'poradnik-obok-swiata',
    rodzaj: 'lepsze',
    tytul: 'Cały poradnik obok świata',
    opis: 'Odnośnik pod „Jak to działa?” otwiera właściwy poradnik w grze, a nie w nowej karcie przeglądarki.',
    gdzie: [],
    obraz: 'semafor'
  }
] satisfies readonly Nowosc[]

import type {Nowosc} from '../typy.ts'

/** Mniej przycisków na wierzchu: szuflady na półce i działy w menu */
export default [
  {
    id: 'szuflady-na-polce',
    rodzaj: 'lepsze',
    tytul: 'Kolej, Drogi i Miasto na półce',
    opis: 'Kliknij jedno z nich, a narzędzia wysuną się obok. Klawisze działają jak dotąd, a Burzenie i Mapa zostają na wierzchu.',
    gdzie: [],
    obraz: 'tory',
    wielka: true
  },
  {
    id: 'menu-z-dzialami',
    rodzaj: 'lepsze',
    tytul: 'Jedno menu zamiast rzędu ikon',
    opis: 'Album, sklepy, czat i cała reszta czekają w „Menu” przy mapce. Mają podpisy i działy, więc nie trzeba zgadywać z obrazka.',
    gdzie: [],
    obraz: 'ustawienia'
  }
] satisfies readonly Nowosc[]

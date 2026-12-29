import type {Nowosc} from '../typy.ts'

/** Początek od torów, nowości przy panelach, „Jak to działa?” i sklepy na mapie */
export default [
  {
    id: '0.4-pierwsze-szyny',
    rodzaj: 'lepsze',
    tytul: 'Tory od pierwszych minut',
    opis: 'Kto zaczyna, od razu kładzie szyny, a gmina za nie płaci. Dobra chwila, żeby kogoś zaprosić.',
    gdzie: [{panel: 'cele'}],
    obraz: 'tory',
    wielka: true
  },
  {
    id: '0.4-nowosci',
    rodzaj: 'nowe',
    tytul: 'Gra sama mówi, co doszło',
    opis: 'Zielona tabliczka „Nowe” prowadzi do zmiany. Cała historia jest w Ustawieniach.',
    gdzie: [{panel: 'ustawienia'}],
    obraz: 'megafon'
  }
] satisfies readonly Nowosc[]

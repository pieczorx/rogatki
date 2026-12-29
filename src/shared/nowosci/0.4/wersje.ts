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
  },
  {
    id: '0.4-sklepy',
    rodzaj: 'nowe',
    tytul: 'Sklepy na mapie',
    opis: 'Kram, ubrania, telefony, auta i statki mają na mapie własne znaki. „Prowadź” zaprowadzi pod drzwi.',
    gdzie: [{panel: 'sklepy'}, {panel: 'mapa'}],
    obraz: 'sklep'
  },
  {
    id: '0.4-jak-to-dziala',
    rodzaj: 'nowe',
    tytul: 'Jak to działa?',
    opis: 'Znak zapytania przy mijance, semaforze i innych trudnych rzeczach. Pod nim ruchomy obrazek i dwa zdania.',
    gdzie: [],
    obraz: 'mijanka'
  },
  {
    id: '0.4-zloza',
    rodzaj: 'lepsze',
    tytul: 'Do węgla prowadzi strzałka',
    opis: 'Przy kopalni i tartaku widać, jak daleko jest najbliższe złoże. „Prowadź” wskaże drogę.',
    gdzie: [{panel: 'budynki', karta: 'wydobycie'}],
    obraz: 'budynek:kopalnia'
  }
] satisfies readonly Nowosc[]

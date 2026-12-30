import type {Nowosc} from '../typy.ts'

/** Układanie torów, wiadukty i dworce pod kątem */
export default [
  {
    id: '0.5-wiadukt-z-menu',
    rodzaj: 'nowe',
    tytul: 'Wiadukt kupisz jak most',
    opis: 'Wybierz go w menu mostów i postaw nad przeszkodą. Potem poprowadzisz po nim tor, tramwaj, drogę albo chodnik.',
    gdzie: [{panel: 'mosty', karta: 'wiadukt'}],
    obraz: 'wiadukt',
    wielka: true
  },
  {
    id: '0.5-wiadukt-na-stoku',
    rodzaj: 'lepsze',
    tytul: 'Wiadukt stanie też na stoku',
    opis: 'Rampy i słupy same dopasują się do łagodnego zbocza. Gdy coś przeszkadza, gra pokaże dokładnie które pola.',
    gdzie: [{panel: 'mosty', karta: 'wiadukt'}],
    obraz: 'wiadukt'
  }
] satisfies readonly Nowosc[]

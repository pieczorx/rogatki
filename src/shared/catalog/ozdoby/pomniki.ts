import type {OzdobaType} from '../ozdoby.ts'

const group = 'pomniki'

/** Pomniki za rozdziały celów, po kolei. Który jest za który rozdział, mówi `shared/cele/rozdzialy.ts`. */
export const POMNIKI: readonly OzdobaType[] = [
  {id: 'pomnik-lopata', name: 'Złota Łopata', group, price: 2000, solid: 0.24, joke: 'Pierwsza, którą wbito. Nikt nie pamięta po co.'},
  {id: 'pomnik-kanapka', name: 'Pomnik Kanapki', group, price: 3000, solid: 0.26, joke: 'Jedyna na dworcu, która jest zawsze świeża.'},
  {id: 'pomnik-golab', name: 'Gołąb na Cokole', group, price: 4000, solid: 0.26, joke: 'Na pomniku gołębia też siedzą gołębie.'},
  {id: 'pomnik-bilet', name: 'Kamienny Bilet', group, price: 5000, solid: 0.26, joke: 'Ważny bezterminowo. Trzeba go tylko jakoś wnieść.'},
  {
    id: 'pomnik-zawiadowca',
    name: 'Pomnik Zawiadowcy',
    group,
    price: 6000,
    solid: 0.24,
    joke: 'Daje odjazd od lat. Pociągi już się przyzwyczaiły.'
  },
  {id: 'pomnik-zegar', name: 'Zegar bez Wskazówek', group, price: 7000, solid: 0.22, joke: 'Nigdy się nie spóźnia. Nie ma czym.'},
  {
    id: 'pomnik-parowoz',
    name: 'Parowóz na Postumencie',
    group,
    price: 8000,
    solid: 0.3,
    joke: 'Stoi dokładnie tam, gdzie powinien, o każdej porze.'
  },
  {id: 'pomnik-globus', name: 'Globus z Torem', group, price: 9000, solid: 0.28, joke: 'Kolej dookoła świata, w wersji do ogródka.'}
]

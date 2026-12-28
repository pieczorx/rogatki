import type {OzdobaType} from '../ozdoby.ts'

export const LAMPKI: readonly OzdobaType[] = [
  {
    id: 'hju-kula',
    name: 'Kula Hju',
    group: 'lampki',
    price: 40,
    light: {color: '#8f6bff', r: 1.7, power: 1.2},
    tint: true,
    solid: 0.09,
    joke: 'Szesnaście milionów kolorów, a i tak będzie fioletowa.'
  }
]

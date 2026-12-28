import type {OzdobaType} from '../ozdoby.ts'

export const LATARNIE: readonly OzdobaType[] = [
  {
    id: 'latarnia',
    name: 'Latarnia z gazowni',
    group: 'latarnie',
    price: 60,
    light: {color: '#ffc36b', r: 3.2, power: 1.3, effect: 'swieca'},
    solid: 0.05,
    joke: 'Świeci, odkąd ktoś przestał o nią dbać.'
  }
]

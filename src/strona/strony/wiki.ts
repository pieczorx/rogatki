import type {Page} from '../typy.ts'
import Zaslepka from '../Zaslepka.vue'

/** Wiki: poradniki */
export const wiki = (): Page[] => [
  {
    id: 'wiki',
    path: {en: '/wiki', pl: '/wiki'},
    title: {en: 'Rogatki wiki', pl: 'Wiki gry Rogatki'},
    description: {en: 'Rogatki wiki', pl: 'Wiki gry Rogatki'},
    assets: ['wiki'],
    component: Zaslepka
  }
]

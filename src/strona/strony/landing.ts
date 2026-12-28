import type {Page} from '../typy.ts'
import Zaslepka from '../Zaslepka.vue'

/** Strona główna */
export const landing = (): Page[] => [
  {
    id: 'start',
    path: {en: '', pl: ''},
    title: {en: 'Rogatki: a free railway sandbox in your browser', pl: 'Rogatki: darmowy kolejowy sandbox w przeglądarce'},
    description: {en: 'Rogatki: a free railway sandbox in your browser', pl: 'Rogatki: darmowy kolejowy sandbox w przeglądarce'},
    assets: ['landing'],
    priority: 1,
    component: Zaslepka
  }
]

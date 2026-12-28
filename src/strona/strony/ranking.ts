import type {Page} from '../typy.ts'
import Zaslepka from '../Zaslepka.vue'

/** Najlepsi gracze */
export const ranking = (): Page[] => [
  {
    id: 'ranking',
    path: {en: '/ranking', pl: '/ranking'},
    title: {en: 'Top players', pl: 'Najlepsi gracze'},
    description: {en: 'Top players', pl: 'Najlepsi gracze'},
    assets: ['ranking'],
    component: Zaslepka
  }
]

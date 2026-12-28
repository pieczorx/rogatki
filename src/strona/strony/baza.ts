import type {Page} from '../typy.ts'
import Zaslepka from '../Zaslepka.vue'

/** Baza przedmiotów */
export const baza = (): Page[] => [
  {
    id: 'baza',
    path: {en: '/items', pl: '/przedmioty'},
    title: {en: 'Everything in the game', pl: 'Wszystko, co jest w grze'},
    description: {en: 'Everything in the game', pl: 'Wszystko, co jest w grze'},
    assets: ['baza'],
    component: Zaslepka
  }
]

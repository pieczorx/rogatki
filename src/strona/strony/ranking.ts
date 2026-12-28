import Ranking from '../Ranking.vue'
import {RANKING} from '../tresc/ranking.ts'
import type {Page} from '../typy.ts'

/** Najlepsi gracze */
export const ranking = (): Page[] => [
  {
    id: 'ranking',
    path: {en: '/ranking', pl: '/ranking'},
    title: RANKING.title,
    name: RANKING.heading,
    description: RANKING.description,
    image: {en: '/og/ranking-en.jpg', pl: '/og/ranking-pl.jpg'},
    assets: ['ranking'],
    component: Ranking,
    priority: 0.6
  }
]

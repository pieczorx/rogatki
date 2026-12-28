import type {Page} from '../typy.ts'
import Zaslepka from '../Zaslepka.vue'

/** Regulamin, prywatność, pliki cookie, kontakt i strona 404 */
export const prawne = (): Page[] => [
  {
    id: 'prywatnosc',
    path: {en: '/privacy', pl: '/prywatnosc'},
    title: {en: 'Privacy policy', pl: 'Polityka prywatności'},
    description: {en: 'Privacy policy', pl: 'Polityka prywatności'},
    component: Zaslepka
  },
  {
    id: 'regulamin',
    path: {en: '/terms', pl: '/regulamin'},
    title: {en: 'Terms of use', pl: 'Regulamin'},
    description: {en: 'Terms of use', pl: 'Regulamin'},
    component: Zaslepka
  },
  {
    id: 'cookies',
    path: {en: '/cookies', pl: '/cookies'},
    title: {en: 'Cookies', pl: 'Pliki cookie'},
    description: {en: 'Cookies', pl: 'Pliki cookie'},
    component: Zaslepka
  },
  {
    id: 'kontakt',
    path: {en: '/contact', pl: '/kontakt'},
    title: {en: 'Contact', pl: 'Kontakt'},
    description: {en: 'Contact', pl: 'Kontakt'},
    component: Zaslepka
  },
  {
    id: '404',
    path: {en: '/404', pl: '/404'},
    title: {en: 'This train does not stop here', pl: 'Ten pociąg się tu nie zatrzymuje'},
    description: {en: 'This train does not stop here', pl: 'Ten pociąg się tu nie zatrzymuje'},
    hidden: true,
    component: Zaslepka
  }
]

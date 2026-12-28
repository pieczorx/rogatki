import Kontakt from '../Kontakt.vue'
import Prawne from '../Prawne.vue'
import type {Page} from '../typy.ts'
import Zgubiony from '../Zgubiony.vue'

/** Zmiana tekstu to zmiana daty: stoi u góry strony i w mapie dla wyszukiwarek */
const CHANGED = '2026-12-28'

/** Regulamin, prywatność, pliki cookie, kontakt i strona 404 */
export const prawne = (): Page[] => [
  {
    id: 'prywatnosc',
    path: {en: '/privacy', pl: '/prywatnosc'},
    title: {en: 'Privacy policy', pl: 'Polityka prywatności'},
    description: {
      en: 'What Rogatki stores about you, why, where and for how long. No accounts, no adverts, no tracking, and how to delete your character.',
      pl: 'Co gra Rogatki o tobie zapisuje, po co, gdzie i na jak długo. Bez kont, reklam i śledzenia. Jest też instrukcja, jak usunąć postać.'
    },
    assets: ['prawne'],
    updated: CHANGED,
    priority: 0.2,
    component: Prawne
  },
  {
    id: 'regulamin',
    path: {en: '/terms', pl: '/regulamin'},
    title: {en: 'Terms of use', pl: 'Regulamin'},
    description: {
      en: 'The rules of Rogatki in plain English: chat and names, cartoon blood, money that isn’t money, and what happens when the server forgets.',
      pl: 'Zasady gry Rogatki po ludzku: czat i nazwy, kreskówkowa krew, pieniądze, które nie są pieniędzmi, i co robimy ze zgłoszeniami.'
    },
    assets: ['prawne'],
    updated: CHANGED,
    priority: 0.2,
    component: Prawne
  },
  {
    id: 'cookies',
    path: {en: '/cookies', pl: '/cookies'},
    title: {en: 'Cookies', pl: 'Pliki cookie'},
    description: {
      en: 'One cookie, no adverts and no tracking. A full list of what Rogatki keeps in your browser, what it is for and how to get rid of it.',
      pl: 'Jedno ciasteczko, zero reklam i śledzenia. Cała lista tego, co Rogatki trzymają w przeglądarce, po co to jest i jak się tego pozbyć.'
    },
    assets: ['prawne'],
    updated: CHANGED,
    priority: 0.2,
    component: Prawne
  },
  {
    id: 'kontakt',
    path: {en: '/contact', pl: '/kontakt'},
    title: {en: 'Contact', pl: 'Kontakt'},
    description: {
      en: 'How to report a bug, suggest a silly hat, complain about a rude player or ask about your data. A person answers, not a recorded message.',
      pl: 'Jak zgłosić błąd, podsunąć pomysł na głupią czapkę, poskarżyć się na gracza albo zapytać o swoje dane. Odpowiada człowiek, a nie automat.'
    },
    assets: ['prawne'],
    updated: CHANGED,
    priority: 0.3,
    component: Kontakt
  },
  {
    id: '404',
    path: {en: '/404', pl: '/404'},
    title: {en: 'This train does not stop here', pl: 'Ten pociąg się tu nie zatrzymuje'},
    description: {
      en: 'There is no page at this address. The game, the wiki and the home page are all one stop away, and none of them needs a ticket.',
      pl: 'Pod tym adresem nie ma strony. Gra, wiki i strona główna są o jeden przystanek stąd i do żadnej nie trzeba kupować biletu.'
    },
    hidden: true,
    assets: ['prawne'],
    component: Zgubiony
  }
]

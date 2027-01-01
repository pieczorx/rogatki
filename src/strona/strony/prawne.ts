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
      en: 'What Wykolejka stores about you, why, where and for how long. Google adverts only with your consent, an optional account, and how to delete it all.',
      pl: 'Co gra Wykolejka o tobie zapisuje, po co, gdzie i na jak długo. Reklamy Google tylko po zgodzie, konto dla chętnych. I jak to wszystko usunąć.'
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
      en: 'The rules of Wykolejka in plain English: chat and names, cartoon blood, money that isn’t money, and what happens when the server forgets.',
      pl: 'Zasady gry Wykolejka po ludzku: czat i nazwy, kreskówkowa krew, pieniądze, które nie są pieniędzmi, i co robimy ze zgłoszeniami.'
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
      en: 'A full list of what Wykolejka keeps in your browser, what Google adds if you agree to adverts, and how to get rid of it all.',
      pl: 'Cała lista tego, co Wykolejka trzyma w przeglądarce, co dokłada Google po zgodzie na reklamy i jak się tego wszystkiego pozbyć.'
    },
    assets: ['prawne'],
    updated: CHANGED,
    priority: 0.2,
    component: Prawne
  },
  {
    id: 'usuwanie',
    path: {en: '/delete-account', pl: '/usun-konto'},
    title: {en: 'How to delete your account and data', pl: 'Jak usunąć konto i dane'},
    name: {en: 'Deleting your account', pl: 'Usuwanie konta'},
    description: {
      en: 'How to delete your Wykolejka account, character and everything we know about you, also after signing in with Google or Facebook. It takes a minute.',
      pl: 'Jak usunąć konto w Wykolejce, postać i wszystko, co o tobie wiemy, także po logowaniu przez Google albo Facebooka. Zajmuje to minutę.'
    },
    assets: ['prawne'],
    updated: CHANGED,
    priority: 0.1,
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

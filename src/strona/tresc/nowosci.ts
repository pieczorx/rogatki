import type {Texts} from '../typy.ts'

export const NOWOSCI = {
  heading: {en: 'What’s new', pl: 'Co nowego'},
  title: {en: 'What’s new in Rogatki, version by version', pl: 'Co nowego w Rogatkach, wersja po wersji'},
  description: {
    en: 'The full history of Rogatki, the railway game: new trains, stops, lands and repairs, version by version, with pictures and an RSS feed.',
    pl: 'Cała historia zmian gry Rogatki: nowe pociągi, przystanki, krainy i poprawki, wersja po wersji, z obrazkami i kanałem RSS.'
  },
  lead: {
    en: 'Everything we added, version by version. In the game, a green “New” label leads you to each change.',
    pl: 'Wszystko, co doszło, wersja po wersji. W grze do każdej zmiany prowadzi zielona tabliczka „Nowe”.'
  },
  version: {en: 'Version {n}, {day}', pl: 'Wersja {n}, {day}'},
  rss: {en: 'RSS feed', pl: 'Kanał RSS'},
  small: {en: 'And also', pl: 'Do tego'}
} as const satisfies Record<string, Texts>

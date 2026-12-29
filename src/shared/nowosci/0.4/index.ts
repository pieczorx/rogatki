import autobusy from './autobusy.ts'
import kursy from './kursy.ts'
import promy from './promy.ts'
import przystanki from './przystanki.ts'
import skosy from './skosy.ts'
import teren from './teren.ts'
import tory from './tory.ts'
import wersje from './wersje.ts'
import znajomi from './znajomi.ts'
import type {Nowosc, Wersja} from '../typy.ts'

export default {
  id: '0.4',
  nazwa: 'Wszyscy na pokład',
  dzien: '2026-12-29',
  opis: 'Autobusy, trolejbusy i promy, przystanki do wyboru i kursy, które układają się same.',
  nowosci: [
    ...przystanki,
    ...autobusy,
    ...promy,
    ...kursy,
    ...tory,
    ...skosy,
    ...teren,
    ...znajomi,
    ...wersje
  ] satisfies readonly Nowosc[]
} satisfies Wersja

import {language, LANGUAGES} from '../../shared/i18n/jezyki.ts'
import {WERSJE} from '../../shared/nowosci/index.ts'
import {translate} from '../../shared/i18n/tlumacz.ts'
import Nowosci from '../Nowosci.vue'
import {NOWOSCI} from '../tresc/nowosci.ts'
import type {Page, Texts} from '../typy.ts'

/** Historia zmian, prosto z `shared/nowosci` */
export const nowosci = (): Page[] => [
  {
    id: 'nowosci',
    path: {en: '/whats-new', pl: '/nowosci'},
    title: NOWOSCI.title,
    name: NOWOSCI.heading,
    description: NOWOSCI.description,
    keywords: Object.fromEntries(
      LANGUAGES.map(l => [
        l.id,
        `changelog rss ${WERSJE.flatMap(w => [w.id, w.nazwa, ...w.nowosci.map(n => n.tytul)].map(t => translate(l.id, t))).join(' ')}`
      ])
    ) as unknown as Texts,
    assets: ['nowosci'],
    component: Nowosci,
    updated: WERSJE[0]!.dzien,
    priority: 0.6,
    ld: (lang, address) => [
      {
        '@type': 'VideoGame',
        name: 'Wykolejka',
        url: address('start'),
        softwareVersion: WERSJE[0]!.id,
        dateModified: WERSJE[0]!.dzien,
        inLanguage: language(lang).id,
        releaseNotes: address('nowosci')
      }
    ]
  }
]

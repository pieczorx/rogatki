import {NAME, ORIGIN, REPO} from '../adres.ts'
import Landing from '../Landing.vue'
import {TRESC} from '../tresc/landing.ts'
import type {Page} from '../typy.ts'

const opis = {
  en: 'Free train game in your browser: lay track, drive, and see who’s stuck between the barriers. Everyone shares one map, and there’s a city builder thrown in.',
  pl: 'Darmowa gra o pociągach w przeglądarce: kładziesz tory, jeździsz i patrzysz, kto utknął między rogatkami. Multiplayer na jednej mapie, miasto w gratisie.'
}

/** Strona główna */
export const landing = (): Page[] => [
  {
    id: 'start',
    path: {en: '', pl: ''},
    title: {en: 'Wykolejka: a free online train game, no download', pl: 'Wykolejka: darmowa gra o pociągach online, bez pobierania'},
    description: opis,
    assets: ['landing'],
    priority: 1,
    component: Landing,
    ld: (lang, address) => [
      {
        '@type': 'WebSite',
        '@id': `${ORIGIN}/#strona`,
        name: NAME,
        url: address('start'),
        inLanguage: lang,
        potentialAction: {
          '@type': 'SearchAction',
          target: {'@type': 'EntryPoint', urlTemplate: `${address('wiki')}?q={q}`},
          'query-input': 'required name=q'
        }
      },
      {
        '@type': 'VideoGame',
        '@id': `${ORIGIN}/#gra`,
        name: NAME,
        url: address('gra'),
        description: opis[lang],
        inLanguage: ['en', 'pl'],
        genre: ['Simulation', 'Sandbox', 'City builder'],
        applicationCategory: 'GameApplication',
        gamePlatform: ['Web browser', 'PC', 'Mobile'],
        operatingSystem: 'Any',
        playMode: 'MultiPlayer',
        isAccessibleForFree: true,
        image: `${ORIGIN}/obrazy/landing/hero-poziom.webp`,
        sameAs: REPO,
        // Grać można za nic, a bilet miesięczny jest dodatkiem ze swoją stroną i ceną
        offers: {'@type': 'Offer', price: 0, priceCurrency: 'PLN', availability: 'https://schema.org/InStock', url: address('gra')}
      },
      {
        '@type': 'FAQPage',
        mainEntity: TRESC[lang].pytania.lista.map(([name, text]) => ({
          '@type': 'Question',
          name,
          acceptedAnswer: {'@type': 'Answer', text}
        }))
      }
    ]
  }
]

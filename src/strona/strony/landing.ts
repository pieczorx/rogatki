import {NAME, ORIGIN, REPO} from '../adres.ts'
import Landing from '../Landing.vue'
import {TRESC} from '../tresc/landing.ts'
import type {Page} from '../typy.ts'

const opis = {
  en: 'Free browser game: start in a cave with nothing and end up with a city, a port and a railway. Multiplayer, no download, no account needed.',
  pl: 'Darmowa gra przeglądarkowa: zaczynasz w jaskini z zerem na koncie, a kończysz z miastem, portem i koleją. Multiplayer, bez pobierania i bez konta.'
}

/** Strona główna */
export const landing = (): Page[] => [
  {
    id: 'start',
    path: {en: '', pl: ''},
    title: {en: 'Rogatki: a free browser game about trains and towns', pl: 'Rogatki: darmowa gra o pociągach i mieście w przeglądarce'},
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
        genre: ['Sandbox', 'Simulation', 'City builder'],
        applicationCategory: 'GameApplication',
        gamePlatform: ['Web browser', 'PC', 'Mobile'],
        operatingSystem: 'Any',
        playMode: 'MultiPlayer',
        isAccessibleForFree: true,
        image: `${ORIGIN}/obrazy/landing/opowiesc-laka-poziom.webp`,
        sameAs: REPO,
        offers: {'@type': 'Offer', price: 0, priceCurrency: 'PLN', availability: 'https://schema.org/InStock'}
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

import {CENA_BILETU, ILE_NA_BILET, STRONA_BILETU} from '../../shared/bilet.ts'
import type {Waluta} from '../../shared/ceny.ts'
import type {LangId} from '../../shared/i18n/jezyki.ts'
import {ORIGIN} from '../adres.ts'
import Bilet from '../Bilet.vue'
import {CENA, TRESC_BILETU} from '../tresc/bilet.ts'
import type {Page, Texts} from '../typy.ts'

const opis: Texts = {
  en: `Wykolejka stays free. The Monthly Pass adds the ${ILE_NA_BILET} biggest showpieces and turns off adverts for ${CENA.en} a month. See what’s in it and what isn’t.`,
  pl: `Wykolejka zostaje za darmo. Bilet miesięczny dokłada ${ILE_NA_BILET} największych okazów i wyłącza reklamy za ${CENA.pl}. Zobacz, co w nim jest, a czego nie ma.`
}
const nazwa: Texts = {en: 'Monthly Pass', pl: 'Bilet miesięczny'}
/** Waluty, które podaje strona w danym języku */
const WALUTY: Readonly<Record<LangId, readonly Waluta[]>> = {en: ['eur', 'usd'], pl: ['pln']}

/** Strona o bilecie miesięcznym */
export const bilet = (): Page[] => [
  {
    id: 'bilet',
    path: STRONA_BILETU,
    title: {en: 'Monthly Pass: what you get and what stays free', pl: 'Bilet miesięczny: co daje i co zostaje za darmo'},
    name: nazwa,
    description: opis,
    image: {en: '/og/bilet-en.jpg', pl: '/og/bilet-pl.jpg'},
    assets: ['bilet'],
    priority: 0.8,
    component: Bilet,
    ld: (lang, address) => [
      {
        '@type': 'Product',
        name: `Wykolejka: ${nazwa[lang]}`,
        description: opis[lang],
        image: `${ORIGIN}/og/bilet-${lang}.jpg`,
        brand: {'@type': 'Brand', name: 'Wykolejka'},
        isRelatedTo: {'@id': `${ORIGIN}/#gra`},
        offers: WALUTY[lang].map(w => ({
          '@type': 'Offer',
          url: address('bilet'),
          price: (CENA_BILETU[w] / 100).toFixed(2),
          priceCurrency: w.toUpperCase(),
          category: 'subscription'
        }))
      },
      {
        '@type': 'FAQPage',
        mainEntity: TRESC_BILETU[lang].pytania.lista.map(([name, text]) => ({
          '@type': 'Question',
          name,
          acceptedAnswer: {'@type': 'Answer', text}
        }))
      }
    ]
  }
]

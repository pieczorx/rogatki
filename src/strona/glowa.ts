import {DEFAULT, type LangId, language, LANGUAGES, WORLD} from '../shared/i18n/jezyki.ts'
import {NAME, ORIGIN, REPO} from './adres.ts'
import {kanal} from './nowosci.ts'
import {pathOf, shortTitle} from './strona.ts'
import {NOWOSCI} from './tresc/nowosci.ts'
import type {Page, Texts} from './typy.ts'

export const escape = (text: string): string =>
  text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;')

const OG_IMAGE: Texts = {en: '/og/wykolejka-en.jpg', pl: '/og/wykolejka-pl.jpg'}

export const fullTitle = (title: string): string =>
  title.includes(NAME) || title.length + NAME.length + 3 > 60 ? title : `${title} | ${NAME}`

type Data = Readonly<Record<string, unknown>>

/** Czym jest cały serwis. Wyszukiwarki czytają to ze strony głównej i stąd biorą nazwę i znak przy wynikach. */
const SITE: readonly Data[] = [
  {
    '@type': 'WebSite',
    '@id': `${ORIGIN}/#strona`,
    name: NAME,
    url: `${ORIGIN}/`,
    inLanguage: LANGUAGES.map(l => l.id),
    publisher: {'@id': `${ORIGIN}/#wydawca`}
  },
  {
    '@type': 'Organization',
    '@id': `${ORIGIN}/#wydawca`,
    name: NAME,
    url: `${ORIGIN}/`,
    logo: `${ORIGIN}/ikona-512.png`,
    sameAs: [REPO]
  }
]

/** Zainstalowana gra otwiera się w języku strony, z której ją dodano */
export const manifestOf = (lang: LangId): string => `/wykolejka${lang === DEFAULT ? '' : `-${lang}`}.webmanifest`

/** Wszystko, co wyszukiwarki i komunikatory chcą wiedzieć o stronie */
export function headOf(pages: ReadonlyMap<string, Page>, page: Page, lang: LangId): string {
  const url = (p: Page, l: LangId): string => ORIGIN + pathOf(p, l)
  const title = escape(fullTitle(page.title[lang]))
  const description = escape(page.description[lang])
  const picture = page.image ?? OG_IMAGE
  const image = ORIGIN + (typeof picture === 'string' ? picture : picture[lang])
  const {og} = language(lang)
  const trail = [...(page.parents ?? []).map(id => pages.get(id)!), page]
  const own = (page.ld?.(lang, id => url(pages.get(id)!, lang)) ?? []) as readonly Data[]
  // Strona główna może opisać serwis po swojemu i wtedy drugi opis tylko by przeszkadzał
  const common = page.id === 'start' ? SITE.filter(s => !own.some(o => o['@type'] === s['@type'])) : []
  const data: Data[] = [
    ...common,
    ...(trail.length > 1
      ? [
          {
            '@type': 'BreadcrumbList',
            itemListElement: trail.map((p, i) => ({'@type': 'ListItem', position: i + 1, name: shortTitle(p, lang), item: url(p, lang)}))
          }
        ]
      : []),
    ...own
  ]
  return [
    `<title>${title}</title>`,
    `<meta name="description" content="${description}">`,
    page.hidden ? '<meta name="robots" content="noindex">' : '<meta name="robots" content="index,follow,max-image-preview:large">',
    ...(page.hidden
      ? []
      : [
          `<link rel="canonical" href="${url(page, lang)}">`,
          ...LANGUAGES.map(l => `<link rel="alternate" hreflang="${l.id}" href="${url(page, l.id)}">`),
          `<link rel="alternate" hreflang="x-default" href="${url(page, WORLD)}">`
        ]),
    `<link rel="alternate" type="application/rss+xml" title="${escape(NOWOSCI.title[lang])}" href="${kanal(lang)}">`,
    `<link rel="manifest" href="${manifestOf(lang)}">`,
    `<meta property="og:site_name" content="${NAME}">`,
    `<meta property="og:type" content="${page.kind ?? 'website'}">`,
    `<meta property="og:title" content="${title}">`,
    `<meta property="og:description" content="${description}">`,
    `<meta property="og:url" content="${url(page, lang)}">`,
    `<meta property="og:image" content="${image}">`,
    // Własny obrazek strony ma inne wymiary, a lepiej nie podać żadnych niż podać złe
    ...(image.includes('/og/')
      ? ['<meta property="og:image:width" content="1200">', '<meta property="og:image:height" content="630">']
      : []),
    `<meta property="og:image:alt" content="${title}">`,
    `<meta property="og:locale" content="${og}">`,
    ...LANGUAGES.filter(l => l.id !== lang).map(l => `<meta property="og:locale:alternate" content="${l.og}">`),
    ...(page.updated && page.kind === 'article' ? [`<meta property="article:modified_time" content="${page.updated}">`] : []),
    '<meta name="twitter:card" content="summary_large_image">',
    `<meta name="twitter:title" content="${title}">`,
    `<meta name="twitter:description" content="${description}">`,
    `<meta name="twitter:image" content="${image}">`,
    ...(data.length
      ? [
          `<script type="application/ld+json">${JSON.stringify({'@context': 'https://schema.org', '@graph': data}).replaceAll('<', '\\u003c')}</script>`
        ]
      : [])
  ].join('\n    ')
}

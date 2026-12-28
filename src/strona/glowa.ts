import {DEFAULT, type LangId, language, LANGUAGES} from '../shared/i18n/jezyki.ts'
import {NAME, ORIGIN} from './adres.ts'
import {pathOf, shortTitle} from './strona.ts'
import type {Page, Texts} from './typy.ts'

export const escape = (text: string): string =>
  text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;')

const OG_IMAGE: Texts = {en: '/og/rogatki-en.jpg', pl: '/og/rogatki-pl.jpg'}

export const fullTitle = (title: string): string =>
  title.includes(NAME) || title.length + NAME.length + 3 > 62 ? title : `${title} | ${NAME}`

/** Wszystko, co wyszukiwarki i komunikatory chcą wiedzieć o stronie */
export function headOf(pages: ReadonlyMap<string, Page>, page: Page, lang: LangId): string {
  const url = (p: Page, l: LangId): string => ORIGIN + pathOf(p, l)
  const title = escape(fullTitle(page.title[lang]))
  const description = escape(page.description[lang])
  const picture = page.image ?? OG_IMAGE
  const image = ORIGIN + (typeof picture === 'string' ? picture : picture[lang])
  const {og} = language(lang)
  const trail = [...(page.parents ?? []).map(id => pages.get(id)!), page]
  const data: object[] = [
    ...(trail.length > 1
      ? [
          {
            '@type': 'BreadcrumbList',
            itemListElement: trail.map((p, i) => ({'@type': 'ListItem', position: i + 1, name: shortTitle(p, lang), item: url(p, lang)}))
          }
        ]
      : []),
    ...(page.ld?.(lang, id => url(pages.get(id)!, lang)) ?? [])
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
          `<link rel="alternate" hreflang="x-default" href="${url(page, DEFAULT)}">`
        ]),
    `<meta property="og:site_name" content="${NAME}">`,
    `<meta property="og:type" content="${page.kind ?? 'website'}">`,
    `<meta property="og:title" content="${title}">`,
    `<meta property="og:description" content="${description}">`,
    `<meta property="og:url" content="${url(page, lang)}">`,
    `<meta property="og:image" content="${image}">`,
    // Własny obrazek strony ma inne wymiary, a lepiej nie podać żadnych niż podać złe
    ...(page.image ? [] : ['<meta property="og:image:width" content="1200">', '<meta property="og:image:height" content="630">']),
    `<meta property="og:image:alt" content="${title}">`,
    `<meta property="og:locale" content="${og}">`,
    ...LANGUAGES.filter(l => l.id !== lang).map(l => `<meta property="og:locale:alternate" content="${l.og}">`),
    ...(page.updated ? [`<meta property="article:modified_time" content="${page.updated}">`] : []),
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

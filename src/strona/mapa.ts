import {type LangId, language, LANGUAGES, WORLD} from '../shared/i18n/jezyki.ts'
import {NAME, ORIGIN} from './adres.ts'
import {pathOf, shortTitle} from './strona.ts'
import type {Page} from './typy.ts'

/** Pliki dla robotów: mapa strony, robots.txt i llms.txt */

const escape = (text: string): string => text.replaceAll('&', '&amp;').replaceAll('<', '&lt;')
const open = (pages: Iterable<Page>): Page[] => [...pages].filter(p => !p.hidden)

/** Każdy język strony ma własny wpis, a w nim komplet odnośników do pozostałych: Google uznaje tylko pary w obie strony */
export function sitemap(pages: Iterable<Page>): string {
  const url = (page: Page, lang: LangId): string => escape(encodeURI(ORIGIN + pathOf(page, lang)))
  const entries = open(pages).flatMap(page => {
    const others = [...LANGUAGES.map(l => [l.id, url(page, l.id)]), ['x-default', url(page, WORLD)]]
      .map(([id, address]) => `    <xhtml:link rel="alternate" hreflang="${id}" href="${address}"/>\n`)
      .join('')
    const changed = page.updated ? `    <lastmod>${page.updated}</lastmod>\n` : ''
    return LANGUAGES.map(
      l => `  <url>\n    <loc>${url(page, l.id)}</loc>\n${changed}${others}    <priority>${page.priority ?? 0.5}</priority>\n  </url>\n`
    )
  })
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${entries.join('')}</urlset>
`
}

export const robots = (): string => `User-agent: *\nAllow: /\nDisallow: /api/\n\nSitemap: ${ORIGIN}/sitemap.xml\n`

/** Spis dla modeli językowych (llmstxt.org): co to za gra i gdzie co leży. Setki pojedynczych przedmiotów znajdą w dziale bazy. */
export function llms(pages: Iterable<Page>): string {
  const lang = WORLD
  const listed = open(pages).filter(p => p.id !== 'start' && p.id.split('/').length < 3)
  const group = (title: string, wanted: (id: string) => boolean): string => {
    const lines = listed
      .filter(p => wanted(p.id))
      .map(p => `- [${shortTitle(p, lang)}](${ORIGIN}${pathOf(p, lang)}): ${p.description[lang]}`)
    return lines.length ? `## ${title}\n\n${lines.join('\n')}\n` : ''
  }
  const versions = LANGUAGES.filter(l => l.id !== lang).map(l => `${l.name}: ${ORIGIN}${language(l.id).path}`)
  return [
    `# ${NAME}\n`,
    '> A free multiplayer railway sandbox that runs in the browser. Everyone builds in one shared world: tracks, trains, cars, land and towns. No download, no account needed. The game is free; an optional Monthly Pass adds a few dozen showpieces from level 20 and removes adverts. The game is named after the barriers at a Polish level crossing.\n',
    `Every page also exists in other languages. ${versions.join(', ')}\n`,
    group('Play', id => /^(gra|ranking|nowosci|bilet)$/.test(id)),
    group('Guides', id => /^wiki(\/|$)/.test(id)),
    group('Item database', id => /^baza(\/|$)/.test(id)),
    group('Optional', id => !/^(gra|ranking|nowosci|bilet|wiki|baza)(\/|$)/.test(id))
  ]
    .filter(Boolean)
    .join('\n')
}

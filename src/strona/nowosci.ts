import {type LangId, language, LANGUAGES} from '../shared/i18n/jezyki.ts'
import {translate} from '../shared/i18n/tlumacz.ts'
import {type Wersja, WERSJE} from '../shared/nowosci/index.ts'
import {NAME, ORIGIN} from './adres.ts'
import {NOWOSCI} from './tresc/nowosci.ts'

/** Obrazek nowości z `node scripts/obrazki-bazy.mjs nowosci`, ten sam, który gra rysuje na żywo */
export const obrazekNowosci = (obraz: string): string => `/obrazy/nowosci/${obraz.replace(':', '-')}.webp`

export const dzienWersji = (w: Wersja, lang: LangId): string =>
  new Date(`${w.dzien}T00:00Z`).toLocaleDateString(language(lang).locale, {day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC'})

const escape = (text: string): string => text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')

export const kanal = (lang: LangId): string => `/rss/${lang}.xml`

/** Kanał RSS: jedna wersja gry to jeden wpis z listą zmian */
export function rss(lang: LangId, page: string): string {
  const t = (text: string): string => translate(lang, text)
  const items = WERSJE.map(w => {
    const list = w.nowosci.map(n => `<li><b>${escape(t(n.tytul))}</b>. ${escape(t(n.opis))}</li>`).join('')
    return `    <item>
      <title>${escape(`${NAME} ${w.id}: ${t(w.nazwa)}`)}</title>
      <link>${ORIGIN}${page}#${w.id}</link>
      <guid>${ORIGIN}${page}#${w.id}</guid>
      <pubDate>${new Date(`${w.dzien}T12:00Z`).toUTCString()}</pubDate>
      <description>${escape(`<p>${escape(t(w.opis))}</p><ul>${list}</ul>`)}</description>
    </item>
`
  })
  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${escape(NOWOSCI.title[lang])}</title>
    <link>${ORIGIN}${page}</link>
    <description>${escape(NOWOSCI.description[lang])}</description>
    <language>${lang}</language>
    <atom:link href="${ORIGIN}${kanal(lang)}" rel="self" type="application/rss+xml"/>
${items.join('')}  </channel>
</rss>
`
}

export const kanaly = (page: (lang: LangId) => string): {path: string; body: string}[] =>
  LANGUAGES.map(l => ({path: kanal(l.id), body: rss(l.id, page(l.id))}))

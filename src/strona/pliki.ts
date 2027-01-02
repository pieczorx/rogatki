import {type LangId, LANGUAGES} from '../shared/i18n/jezyki.ts'
import {descriptionOf, imageOf, nameOf, SECTIONS} from './baza/dzialy.ts'
import {sayIn} from './baza/slowa.ts'
import {kanaly} from './nowosci.ts'
import {pathOf, shortTitle} from './strona.ts'
import {allPages} from './strony/index.ts'
import type {Page} from './typy.ts'
import {thumbOf} from './wiki/odnosniki.ts'
import type {Entry} from './wiki/szukanie.ts'

/** Pliki, które powstają razem ze stronami i leżą obok nich, na przykład spis do wyszukiwarki */
export interface StaticFile {
  /** Ścieżka od ukośnika, na przykład /szukaj/en.json */
  path: string
  body: string
}

const TEXT = 130
const short = (text: string): string =>
  text.length <= TEXT ? text : `${text.slice(0, text.lastIndexOf(' ', TEXT)).replace(/[,.:;]$/, '')}…`

/** Drobne rzeczy, na przykład jedzenie i stroje, nie mają własnych stron, więc wynik prowadzi prosto do karty w dziale */
function cards(page: Page, lang: LangId): Entry[] {
  const section = SECTIONS.find(s => !s.pages && page.id === `baza/${s.id}`)
  if (!section) return []
  const say = sayIn(lang)
  return section.items.map(item => ({
    title: nameOf(say, item),
    url: `${pathOf(page, lang)}#${item.id}`,
    text: short(descriptionOf(say, section, item)),
    section: shortTitle(page, lang),
    image: imageOf(section, item)
  }))
}

/** Spis wszystkich stron i kart dla wyszukiwarki. Bierze je prosto z listy, więc nowy dział serwisu trafia tu sam. */
export function searchIndex(pages: readonly Page[], lang: LangId): Entry[] {
  const known = new Map(pages.map(p => [p.id, p]))
  return pages
    .filter(p => !p.hidden)
    .flatMap(p => {
      const title = shortTitle(p, lang)
      const parent = known.get(p.parents?.at(-1) ?? '')
      const words = [p.title[lang] === title ? '' : p.title[lang], p.keywords?.[lang] ?? ''].filter(Boolean).join(' ')
      const image = typeof p.image === 'string' ? p.image : p.image?.[lang]
      const entry: Entry = {
        title,
        url: pathOf(p, lang),
        text: short(p.description[lang]),
        section: parent ? shortTitle(parent, lang) : '',
        ...(words && {words}),
        ...(image && {image: thumbOf(image)})
      }
      return [entry, ...cards(p, lang)]
    })
}

export const staticFiles = (): StaticFile[] => {
  const pages = allPages()
  const nowosci = pages.find(p => p.id === 'nowosci')!
  return [
    ...LANGUAGES.map(l => ({path: `/szukaj/${l.id}.json`, body: JSON.stringify(searchIndex(pages, l.id))})),
    ...kanaly(lang => pathOf(nowosci, lang))
  ]
}

import {inject, type InjectionKey} from 'vue'
import {DEFAULT, type LangId, language, LANGUAGES} from '../shared/i18n/jezyki.ts'
import {type Params, translate} from '../shared/i18n/tlumacz.ts'
import type {Page, Texts} from './typy.ts'

/** To, co wie każdy komponent strony: gdzie jest, w jakim języku i jak trafić gdzie indziej */
export interface Here {
  lang: LangId
  page: Page
  /** Adres innej strony w tym samym języku; nieznany numer zatrzymuje budowanie, więc martwych odnośników nie ma */
  href: (id: string, lang?: LangId) => string
  /** Krótka nazwa strony do odnośników i okruszków */
  titleOf: (id: string) => string
  /** Tekst w bieżącym języku */
  pick: (texts: Texts) => string
  /** Napis z gry: nazwa budynku, pojazdu albo żart */
  game: (text: string, params?: Params, context?: string) => string
}

export const HERE: InjectionKey<Here> = Symbol('strona')
export const useHere = (): Here => inject(HERE)!

/** Pełna ścieżka strony w danym języku */
export const pathOf = (page: Page, lang: LangId): string => language(lang).path + page.path[lang] || '/'

export const shortTitle = (page: Page, lang: LangId): string => (page.name ?? page.title)[lang]

export function hereOf(pages: ReadonlyMap<string, Page>, page: Page, lang: LangId): Here {
  const find = (id: string): Page => {
    const target = pages.get(id)
    if (!target) throw new Error(`Odnośnik do strony, której nie ma: ${id} (na stronie ${page.id})`)
    return target
  }
  return {
    lang,
    page,
    href: (id, other = lang) => pathOf(find(id), other),
    titleOf: id => shortTitle(find(id), lang),
    pick: texts => texts[lang],
    game: (text, params, context) => translate(lang, text, params, context)
  }
}

export {DEFAULT, LANGUAGES}

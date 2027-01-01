import {bestLanguage, isLang, type LangId, language, WORLD} from '../shared/i18n/jezyki.ts'

/** Pasek nad stroną mówi językiem przeglądarki, a nie strony, bo jest dla kogoś, kto właśnie jej nie rozumie */
export const TEXT: Record<LangId, {here: string; go: string; close: string}> = {
  en: {here: 'Wykolejka speaks English too.', go: 'Switch to English', close: 'Stay on this version'},
  pl: {here: 'Wykolejka mówi też po polsku.', go: 'Przejdź na polski', close: 'Zostań przy tej wersji'}
}

/** Cookie z wybranym językiem: na stronach w tym języku pasek już nie wraca */
export const COOKIE = 'jezyk'

const chosen = (cookies: string | undefined): LangId | null => {
  const value = /(?:^|;\s*)jezyk=([a-z-]+)/.exec(cookies ?? '')?.[1]
  return isLang(value) ? value : null
}

/**
 * Język, w którym warto zaproponować tę stronę; null, gdy wszystko się zgadza. Wybór jest ważniejszy od przeglądarki,
 * a kto nie zna żadnego z naszych języków, prędzej poradzi sobie z angielskim.
 */
export function offerFor(page: LangId, headers: {cookie?: string | undefined; 'accept-language'?: string | undefined}): LangId | null {
  const wanted = headers['accept-language']
  const best = chosen(headers.cookie) ?? (wanted ? (bestLanguage(wanted) ?? WORLD) : page)
  return best === page ? null : best
}

export function banner(to: LangId, href: string): string {
  const {here, go, close} = TEXT[to]
  return `<aside class="pasek" lang="${to}" data-pasek>
      <img src="/flagi/${language(to).flag}.svg" alt="" width="24" height="16">
      <p>${here}</p>
      <a href="${href}" hreflang="${to}" data-jezyk="${to}">${go}</a>
      <button type="button" aria-label="${close}" title="${close}" data-zostan>×</button>
    </aside>`
}

const MARK = /<!--wstaw:([\w-]+)-->/g
/** Wkłada w dokument to, co wiadomo dopiero przy odwiedzinach */
export const fill = (html: string, inserts: Readonly<Record<string, string>>): string =>
  html.replace(MARK, (_, name: string) => inserts[name] ?? '')
export const marksIn = (html: string): string[] => [...html.matchAll(MARK)].map(m => m[1]!)

import {type LangId, language} from './jezyki.ts'

/**
 * Adresy, do których prowadzi sama gra. Spis stron serwisu ciągnie za sobą komponenty, a klient ma ich nie ładować.
 * Zgodności ze spisem pilnuje `tests/kraje.test.ts`.
 */
export const PATHS = {
  start: {en: '', pl: ''},
  gra: {en: '/play', pl: '/graj'},
  regulamin: {en: '/terms', pl: '/regulamin'},
  prywatnosc: {en: '/privacy', pl: '/prywatnosc'},
  cookies: {en: '/cookies', pl: '/cookies'}
} as const satisfies Record<string, Record<LangId, string>>

export const addressOf = (page: keyof typeof PATHS, lang: LangId): string => language(lang).path + PATHS[page][lang] || '/'

/** Na początku pod ukośnikiem stał angielski, a polski pod /pl. Takie linki już krążą po świecie i mają dalej działać. */
export function movedTo(path: string, exists: (path: string) => boolean): string | null {
  const now = path === '/pl' || path.startsWith('/pl/') ? path.slice(3) || '/' : language('en').path + path
  return exists(now) ? now : null
}

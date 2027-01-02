import {STRONA_BILETU} from '../bilet.ts'
import {type LangId, language} from './jezyki.ts'

/**
 * Adresy, do których prowadzi sama gra. Spis stron serwisu ciągnie za sobą komponenty, a klient ma ich nie ładować.
 * Zgodności ze spisem pilnuje `tests/kraje.test.ts`.
 */
export const PATHS = {
  start: {en: '', pl: ''},
  gra: {en: '/play', pl: '/graj'},
  bilet: STRONA_BILETU,
  regulamin: {en: '/terms', pl: '/regulamin'},
  prywatnosc: {en: '/privacy', pl: '/prywatnosc'},
  cookies: {en: '/cookies', pl: '/cookies'},
  wiki: {en: '/wiki', pl: '/wiki'},
  baza: {en: '/items', pl: '/przedmioty'},
  'wiki/jak-zbierac-punkty': {en: '/wiki/how-to-earn-xp', pl: '/wiki/jak-zbierac-punkty'},
  'wiki/mijanki': {en: '/wiki/passing-loops', pl: '/wiki/mijanki'},
  'wiki/wiadukty': {en: '/wiki/viaducts', pl: '/wiki/wiadukty'},
  'wiki/semafory': {en: '/wiki/signals', pl: '/wiki/semafory'},
  'wiki/tunele-i-trakcja': {en: '/wiki/tunnels-and-overhead-wire', pl: '/wiki/tunele-i-trakcja'},
  'wiki/maszynisci': {en: '/wiki/hire-drivers', pl: '/wiki/maszynisci'},
  'wiki/stacje': {en: '/wiki/stations', pl: '/wiki/stacje'},
  'wiki/przejazdy': {en: '/wiki/level-crossings', pl: '/wiki/przejazdy'},
  'wiki/wezly': {en: '/wiki/roundabouts-and-junctions', pl: '/wiki/ronda-i-wezly'},
  'wiki/tramwaje': {en: '/wiki/trams', pl: '/wiki/tramwaje'},
  'wiki/autobusy': {en: '/wiki/buses-and-trolleybuses', pl: '/wiki/autobusy-i-trolejbusy'},
  'wiki/promy': {en: '/wiki/ferries', pl: '/wiki/promy'},
  'wiki/budowanie': {en: '/wiki/building-houses', pl: '/wiki/budowanie-domow'},
  'wiki/miasta-i-burmistrz': {en: '/wiki/towns-and-mayors', pl: '/wiki/miasta-i-burmistrz'},
  'wiki/wedkowanie': {en: '/wiki/fishing', pl: '/wiki/wedkowanie'},
  'wiki/misje': {en: '/wiki/missions', pl: '/wiki/misje'}
} as const satisfies Record<string, Record<LangId, string>>

export const addressOf = (page: keyof typeof PATHS, lang: LangId): string => language(lang).path + PATHS[page][lang] || '/'

/** Na początku pod ukośnikiem stał angielski, a polski pod /pl. Takie linki już krążą po świecie i mają dalej działać. */
export function movedTo(path: string, exists: (path: string) => boolean): string | null {
  const now = path === '/pl' || path.startsWith('/pl/') ? path.slice(3) || '/' : language('en').path + path
  return exists(now) ? now : null
}

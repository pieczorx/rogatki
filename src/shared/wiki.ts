import {PATHS} from './i18n/adresy.ts'
import {LANGUAGES} from './i18n/jezyki.ts'

/**
 * Wiki w środku gry to zwykłe strony serwisu w ramce. Tu jest to, co muszą wiedzieć obie strony tej ramki:
 * gra (`src/client/wiki/`) i sama strona (`src/strona/klient/wgrze.ts`).
 */

/** Co strona mówi grze. Zdarzenie `wiki` na ramce wystarcza, bo obie są z tej samej domeny. */
export type Wiesc =
  /** Zdjęła swój nagłówek i można ją pokazać */
  | {co: 'gotowa'}
  /** Odjeżdża, bo zaraz będzie następna */
  | {co: 'znika'}
  | {co: 'idz'; adres: string}
  | {co: 'krok'; ile: -1 | 1}
  | {co: 'zamknij'}

/** Dokąd prowadzi odnośnik: dalej w tym samym oknie, z powrotem do gry albo do nowej karty przeglądarki */
export type Dokad = 'tutaj' | 'gra' | 'karta'

const adresy = (page: keyof typeof PATHS): string[] => LANGUAGES.map(l => l.path + PATHS[page][l.id])
const WIKI = [...adresy('wiki'), ...adresy('baza')]
const GRA = adresy('gra')

const pod = (sciezka: string, adres: string): boolean => sciezka === adres || sciezka.startsWith(`${adres}/`)

export function dokad(link: string, skad: string): Dokad {
  const cel = new URL(link, skad)
  if (cel.origin !== new URL(skad).origin) return 'karta'
  if (WIKI.some(a => pod(cel.pathname, a))) return 'tutaj'
  return GRA.some(a => pod(cel.pathname, a)) ? 'gra' : 'karta'
}

/** Adres z pamięci przeglądarki albo z odnośnika, sprawdzony, bo ramka otwiera go bez pytania. Null, gdy to nie wiki ani baza. */
export function adresWiki(adres: string | null | undefined): string | null {
  if (!adres?.startsWith('/')) return null
  const u = new URL(adres, 'https://gra.invalid')
  return dokad(u.href, 'https://gra.invalid') === 'tutaj' ? u.pathname + u.search + u.hash : null
}

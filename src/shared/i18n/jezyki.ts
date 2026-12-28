/**
 * Lista języków. Nowy język to wiersz tutaj, katalog ze słownikiem gry obok i teksty strony w `src/strona/tresc`.
 * Kolejność ma znaczenie: tak stoją w wyborze języka.
 */
export const LANGUAGES = [
  {
    id: 'pl',
    name: 'Polski',
    /** Kod kraju z `public/flagi` */
    flag: 'pl',
    locale: 'pl-PL',
    og: 'pl_PL',
    /** Początek adresów na stronie. Język domyślny stoi pod samym ukośnikiem. */
    path: '',
    /** Formy liczby w tej kolejności, w jakiej podaje się je w napisach: {n|pole|pola|pól} */
    plurals: ['one', 'few', 'many']
  },
  {id: 'en', name: 'English', flag: 'gb', locale: 'en-GB', og: 'en_GB', path: '/en', plurals: ['one', 'other']}
] as const satisfies readonly Language[]

export interface Language {
  id: string
  name: string
  flag: string
  locale: string
  og: string
  path: string
  plurals: readonly Intl.LDMLPluralRule[]
}

export type LangId = (typeof LANGUAGES)[number]['id']

/** Pod samym ukośnikiem */
export const DEFAULT: LangId = 'pl'
/** Dla każdego, kogo języka jeszcze nie ma */
export const WORLD: LangId = 'en'
/** W tym języku są napisy w kodzie gry */
export const SOURCE: LangId = 'pl'

export const isLang = (id: unknown): id is LangId => LANGUAGES.some(l => l.id === id)
export const language = (id: LangId): Language => LANGUAGES.find(l => l.id === id)!

/** Najlepszy z naszych języków dla nagłówka Accept-Language; null, gdy przeglądarka nie zna żadnego */
export function bestLanguage(header: string | undefined): LangId | null {
  const wanted = (header ?? '')
    .split(',')
    .map(part => {
      const [tag = '', ...rest] = part.trim().toLowerCase().split(';')
      const q = rest.map(r => /^\s*q=([\d.]+)/.exec(r)?.[1]).find(Boolean)
      return {id: tag.split('-')[0]!, q: q === undefined ? 1 : Number(q)}
    })
    .filter(w => w.id && w.q > 0)
    .sort((a, b) => b.q - a.q)
  return (wanted.find(w => isLang(w.id))?.id as LangId | undefined) ?? null
}

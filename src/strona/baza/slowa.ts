import type {LangId} from '../../shared/i18n/jezyki.ts'
import {money, type Msg, number, type Params, translate} from '../../shared/i18n/tlumacz.ts'
import type {Texts} from '../typy.ts'

/** Mówi w jednym języku: nasze napisy podaje się w obu, a nazwy z gry po polsku */
export interface Say {
  (texts: Texts, params?: Params): string
  lang: LangId
  game: (text: Msg) => string
  /** Nazwa z gry w środku zdania */
  low: (text: string) => string
  zl: (n: number) => string
  number: (n: number) => string
}

const made = new Map<LangId, Say>()
export function sayIn(lang: LangId): Say {
  let say = made.get(lang)
  if (!say) {
    say = Object.assign((texts: Texts, params?: Params) => (params ? translate(lang, texts[lang], params) : texts[lang]), {
      lang,
      game: (m: Msg) => (typeof m === 'string' ? translate(lang, m) : translate(lang, m.t, m.p, m.c)),
      low: (text: string) => translate(lang, text).toLowerCase(),
      zl: (n: number) => money(lang, n),
      number: (n: number) => number(lang, n)
    })
    made.set(lang, say)
  }
  return say
}

export const capital = (text: string): string => text.charAt(0).toUpperCase() + text.slice(1)
/** Zdanie z kropką na końcu, także gdy żart kończy się pytajnikiem */
export const sentence = (text: string): string => (/[.!?…”"]$/.test(text) ? text : `${text}.`)

/** Polskie „w” i „z” nie zostają same na końcu wiersza, a „zł” na początku */
export const glue = (text: string): string => text.replace(/(?<=^|\s)([aiouwz×]) /gi, '$1\u00a0').replace(/ (?=zł|×)/g, '\u00a0')

const LETTERS: Record<string, string> = {ł: 'l', ø: 'o', ß: 'ss', æ: 'ae', đ: 'd'}
/** Końcówka adresu z nazwy: małe litery bez ogonków, a w środku kreski */
export const slug = (text: string): string =>
  text
    .toLowerCase()
    .replace(/[łøßæđ]/g, c => LETTERS[c]!)
    .normalize('NFD')
    .replace(/[\u0300-\u036f'’]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')

/** Najdłuższa z propozycji, która się mieści; propozycje idą od najlepszej */
export const fit = (max: number, options: readonly string[]): string => options.find(o => o.length <= max) ?? options.at(-1)!.slice(0, max)

/** Zdania po kolei, dopóki się mieszczą. Za długie przepuszcza następne, więc opis nie kończy się w pół słowa. */
export function compose(sentences: readonly (string | false | undefined)[], max = 158): string {
  let out = ''
  for (const s of sentences) if (s && out.length + s.length + 1 <= max) out += (out && ' ') + s
  return out
}

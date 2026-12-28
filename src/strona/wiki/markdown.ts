import {Marked, type Token, type Tokens} from 'marked'
import {escape} from '../glowa.ts'
import {fold} from './szukanie.ts'

/** Adres strony o tym numerze albo null, gdy jeszcze jej nie ma */
export type Address = (id: string) => string | null

export interface Section {
  id: string
  text: string
}

export interface Article {
  html: string
  /** Nagłówki drugiego stopnia do spisu treści */
  sections: Section[]
  /** Kroki z pierwszej listy numerowanej, samym tekstem */
  steps: string[]
}

/** Obrazki poradników i bazy mają umówione wymiary, więc nie trzeba zaglądać do plików */
const sizeOf = (src: string): [number, number] => (src.startsWith('/obrazy/wiki/') ? [1200, 675] : [640, 480])

const plain = (tokens: readonly Token[]): string =>
  tokens.map(t => ('tokens' in t && t.tokens ? plain(t.tokens) : t.type === 'br' ? ' ' : 'text' in t ? String(t.text) : '')).join('')

const slug = (text: string): string =>
  fold(text)
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')

const marked = new Marked({
  renderer: {
    heading({tokens, depth}) {
      return `<h${depth} id="${slug(plain(tokens))}">${this.parser.parseInline(tokens)}</h${depth}>\n`
    },
    image({href, text}) {
      const [width, height] = sizeOf(href)
      return `<img src="${escape(href)}" alt="${escape(text)}" width="${width}" height="${height}" loading="lazy">`
    },
    blockquote({tokens}) {
      return `<div class="rada">${this.parser.parse(tokens)}</div>\n`
    }
  }
})

const isHeading = (t: Token): t is Tokens.Heading => t.type === 'heading'
const isSteps = (t: Token): t is Tokens.List => t.type === 'list' && (t as Tokens.List).ordered

export const linksIn = (body: string): string[] => [...body.matchAll(/\]\(@([\w/-]+)\)/g)].map(m => m[1]!)

/** Treść poradnika. Odnośnik `@numer` prowadzi do strony serwisu, a gdy jej nie ma, zostaje sam tekst. */
export function toArticle(body: string, address: Address): Article {
  const text = body.replace(/\[([^\]]+)\]\(@([\w/-]+)\)/g, (_, label: string, id: string) => {
    const url = address(id)
    return url === null ? label : `[${label}](${url})`
  })
  const tokens = marked.lexer(text)
  const steps = tokens.find(isSteps)
  const html = marked
    .parser(tokens)
    // Szeroka tabela przewija się sama, a nie razem z całą stroną
    .replaceAll('<table>', '<div class="tabela" tabindex="0"><table>')
    .replaceAll('</table>', '</table></div>')
    // Liczba trzyma się swojej jednostki, a „18 000” się nie rozpada
    .replace(/(\d) (?=\d{3}(?!\d)|zł|km\/h|kV)/g, '$1\u00a0')
  return {
    html,
    sections: tokens
      .filter(isHeading)
      .filter(t => t.depth === 2)
      .map(t => ({id: slug(plain(t.tokens)), text: plain(t.tokens)})),
    steps: steps?.items.map(item => plain(item.tokens)) ?? []
  }
}

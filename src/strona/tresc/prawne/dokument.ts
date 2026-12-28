import {Marked, type Tokens} from 'marked'
import {type LangId, language} from '../../../shared/i18n/jezyki.ts'
import type {Here} from '../../strona.ts'
import {facts} from './kto.ts'

/** Napisy wokół samego tekstu */
export const LABELS: Record<LangId, {short: string; list: string; changed: string}> = {
  en: {short: 'In short', list: 'On this page', changed: 'Last changed'},
  pl: {short: 'W skrócie', list: 'Na tej stronie', changed: 'Ostatnia zmiana'}
}

const FILES = import.meta.glob<string>('./*/*.md', {eager: true, query: '?raw', import: 'default'})

export interface Legal {
  lead: string
  html: string
  chapters: {id: string; title: string}[]
}

/** Dokument z `tresc/prawne/<język>/<strona>.md`: pierwszy akapit to wstęp, ramka `>` to skrót, a `{#id}` w nagłówku to kotwica */
export function legalText({lang, page, href}: Here): Legal {
  const source = FILES[`./${lang}/${page.id}.md`]
  if (!source) throw new Error(`Brak tekstu: src/strona/tresc/prawne/${lang}/${page.id}.md`)
  const known = facts(lang)
  const text = source.replaceAll('\r\n', '\n').replace(/\{([a-z-]+)\}/g, (_, name: string) => {
    if (!known[name]) throw new Error(`Nieznana wstawka {${name}} w ${lang}/${page.id}.md`)
    return known[name]
  })
  const chapters: Legal['chapters'] = []
  const marked = new Marked({
    renderer: {
      heading({text, depth}) {
        const [, title, id] = /^(.+?) \{#([\w-]+)\}$/.exec(text) ?? []
        if (!title || !id) throw new Error(`Nagłówek bez kotwicy: ${text}`)
        chapters.push({id, title})
        return `<h${depth} id="${id}">${title}</h${depth}>\n`
      },
      link({href: to, tokens}) {
        const [, id, anchor = ''] = /^@([^#]+)(#.+)?$/.exec(to) ?? []
        const inside = this.parser.parseInline(tokens)
        return id ? `<a href="${href(id)}${anchor}">${inside}</a>` : `<a href="${to}" rel="noopener">${inside}</a>`
      },
      blockquote({tokens}) {
        return `<section class="skrot"><h2>${LABELS[lang].short}</h2>${this.parser.parse(tokens)}</section>\n`
      },
      // Na telefonie wiersz zmienia się w kartkę, więc komórka musi sama wiedzieć, jak nazywa się jej kolumna
      table({header, rows}: Tokens.Table) {
        const cell = (c: Tokens.TableCell, i: number): string =>
          `<td data-kolumna="${header[i]!.text}"><span>${this.parser.parseInline(c.tokens)}</span></td>`
        const head = header.map(h => `<th scope="col">${h.text}</th>`).join('')
        return `<table><thead><tr>${head}</tr></thead><tbody>${rows.map(r => `<tr>${r.map(cell).join('')}</tr>`).join('')}</tbody></table>\n`
      }
    }
  })
  const [first, ...rest] = marked.lexer(text)
  if (first?.type !== 'paragraph') throw new Error(`${lang}/${page.id}.md ma się zaczynać od akapitu ze wstępem`)
  const lead = marked.parser([first]).replace(/^<p>|<\/p>\s*$/g, '')
  return {lead, html: marked.parser(rest), chapters}
}

export const dateText = (lang: LangId, day: string): string =>
  new Intl.DateTimeFormat(language(lang).locale, {dateStyle: 'long', timeZone: 'UTC'}).format(new Date(day))

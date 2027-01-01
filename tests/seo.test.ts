import {existsSync, globSync, readFileSync} from 'node:fs'
import {join} from 'node:path'
import {beforeAll, describe, expect, it} from 'vitest'
import {DEFAULT, type LangId, LANGUAGES, WORLD} from '../src/shared/i18n/jezyki.ts'
import {ORIGIN} from '../src/strona/adres.ts'
import {fullTitle, headOf, manifestOf} from '../src/strona/glowa.ts'
import {llms, robots, sitemap} from '../src/strona/mapa.ts'
import {pages, render, staticFiles} from '../src/strona/render.ts'
import {pathOf} from '../src/strona/strona.ts'
import type {Page} from '../src/strona/typy.ts'
import Zaslepka from '../src/strona/Zaslepka.vue'

/** Zaślepka znika, gdy ktoś napisze stronę, i od tej chwili strona musi spełniać wszystko poniżej */
const ready = [...pages.values()].filter(p => p.component !== Zaslepka)
const LANGS = LANGUAGES.map(l => l.id)
const docs = new Map<string, {page: Page; lang: LangId; html: string}>()

beforeAll(async () => {
  for (const page of ready)
    for (const lang of LANGS)
      docs.set(pathOf(page, lang), {
        page,
        lang,
        // Gra dostaje dokument z gra.html, więc sprawdzamy u niej samą głowę
        html: page.component ? await render(page, lang, () => '') : `<head>${headOf(pages, page, lang)}</head>`
      })
}, 120_000)

/** Zbiera uwagi ze wszystkich stron naraz, żeby nie poprawiać ich po jednej */
const check = (find: (doc: {page: Page; lang: LangId; html: string}, path: string) => (string | false | undefined)[]): void => {
  const wrong = [...docs].flatMap(([path, doc]) => find(doc, path).flatMap(text => (text ? [`${path}: ${text}`] : [])))
  expect(wrong).toEqual([])
}
const plain = (text: string): string =>
  text.replaceAll('&quot;', '"').replaceAll('&lt;', '<').replaceAll('&gt;', '>').replaceAll('&amp;', '&')

/**
 * Od kiedy jest bilet miesięczny, żadne z tych zdań nie jest prawdą o całej grze. Historia zmian opowiada o dawnych wersjach, a regulamin
 * wylicza każdy zakup osobno, więc tam takie zdanie może być o jednym z nich.
 */
const OBIETNICE =
  /tak, cała gra|cała gra (jest |zostaje )?za darmo|wszystko (jest )?(za darmo|w cenie zera)|nic nie odnawia się samo|żadna nie daje przewagi|yes, all of it|all yours for nothing|(everything|the whole game|all of it) (is|stays) free|nothing renews by itself|nothing to buy|completely free/i

describe('każda gotowa strona', () => {
  it('nie obiecuje, że za darmo jest wszystko', () => {
    check(({page, html}) => [!/^(nowosci|regulamin)/.test(page.id) && OBIETNICE.exec(html)?.[0]])
    expect(llms(pages.values())).not.toMatch(OBIETNICE)
  })

  it('ma tytuł do 60 znaków i opis od 70 do 160', () => {
    check(({page, lang}) => {
      const title = fullTitle(page.title[lang])
      const {length} = page.description[lang]
      return [title.length > 60 && `tytuł ma ${title.length} znaków`, (length < 70 || length > 160) && `opis ma ${length} znaków`]
    })
  })

  it('ma tytuł i opis, których nie ma żadna inna w tym języku', () => {
    for (const pick of ['title', 'description'] as const)
      for (const lang of LANGS) {
        const seen = new Map<string, string>()
        const twice = ready.flatMap(p => {
          const text = p[pick][lang]
          const other = seen.get(text)
          seen.set(text, p.id)
          return other ? [`${lang} ${pick}: ${other} i ${p.id}`] : []
        })
        expect(twice).toEqual([])
      }
  })

  it('ma jedno h1 i nagłówki bez przeskoków', () => {
    check(({page, html}) => {
      if (!page.component) return []
      const levels = [...html.matchAll(/<h([1-6])[\s>]/g)].map(m => Number(m[1]))
      const jump = levels.findIndex((level, i) => level > (levels[i - 1] ?? 0) + 1)
      const ones = levels.filter(l => l === 1).length
      return [ones !== 1 && `nagłówków h1: ${ones}`, jump >= 0 && `h${levels[jump]} po h${levels[jump - 1] ?? 0}`]
    })
  })

  it('ma obrazki z opisem i wymiarami', () => {
    check(({html}) =>
      [...html.matchAll(/<img\b[^>]*>/g)].map(([tag]) => {
        const missing = ['alt', 'width', 'height'].filter(name => !new RegExp(`\\s${name}(=|[\\s>])`).test(tag))
        return missing.length > 0 && `brak ${missing.join(', ')}: ${tag}`
      })
    )
  })

  it('prowadzi tylko tam, gdzie coś jest', () => {
    const all = new Set([...pages.values()].flatMap(p => LANGS.map(lang => pathOf(p, lang))))
    const made = new Set(staticFiles().map(f => f.path))
    const files = new Map<string, boolean>()
    const known = (path: string): boolean => {
      if (!files.has(path)) files.set(path, existsSync(join('public', path)))
      return files.get(path)!
    }
    const ids = new Map<string, Set<string>>()
    const has = (path: string, id: string): boolean => {
      const html = docs.get(path)?.html
      // Zaślepka jeszcze nie wie, jakie będzie miała rozdziały
      if (html === undefined) return true
      if (!ids.has(path)) ids.set(path, new Set([...html.matchAll(/\sid="([^"]+)"/g)].map(m => m[1]!)))
      return ids.get(path)!.has(id)
    }
    check(({html}, here) => {
      const links = [...html.matchAll(/\s(?:src|href|poster|data-src)="([^"]*)"/g)].map(m => plain(m[1]!))
      const sets = [...html.matchAll(/\ssrcset="([^"]*)"/g)].flatMap(m => m[1]!.split(',').map(s => s.trim().split(/\s+/)[0]!))
      return [...links, ...sets].map(link => {
        const local = link.startsWith(`${ORIGIN}/`) ? link.slice(ORIGIN.length) : link === ORIGIN ? '/' : link
        if (/^(https:|data:|mailto:)/.test(local)) return false
        const [address = '', anchor] = local.split('#')
        const path = decodeURI(address.split('?')[0]!) || here
        if (!path.startsWith('/')) return `adres bez ukośnika na początku: ${link}`
        if (!all.has(path) && !made.has(path) && !known(path)) return `nie ma pliku ani strony ${link}`
        return anchor !== undefined && all.has(path) && !has(path, anchor) && `nie ma miejsca ${link}`
      })
    })
  })

  it('ma obrazek do udostępniania', () => {
    check(({html}) => {
      const image = /<meta property="og:image" content="([^"]+)">/.exec(html)?.[1]
      return [
        !image?.startsWith(`${ORIGIN}/`) && `zły adres obrazka: ${image}`,
        !!image && !existsSync(join('public', image.slice(ORIGIN.length))) && `nie ma obrazka ${image}`
      ]
    })
  })

  it('ma poprawne dane schema.org', () => {
    check(({html, page}) => {
      const blocks = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map(m => m[1]!)
      return blocks.flatMap(block => {
        const data = JSON.parse(block) as {'@context': string; '@graph': {'@type'?: unknown; itemListElement?: {position: number}[]}[]}
        const types = data['@graph'].map(d => d['@type'])
        return [
          data['@context'] !== 'https://schema.org' && 'zły @context',
          types.some(t => !t) && 'dane bez @type',
          types.filter(t => t === 'BreadcrumbList').length > 1 && 'okruszki dwa razy',
          page.id === 'start' && !(types.includes('WebSite') && types.includes('Organization')) && 'brak WebSite albo Organization',
          /undefined|\[object/.test(block) && 'śmieci w danych'
        ]
      })
    })
  })

  // Nagłówek Content-Security-Policy w src/server/www.ts odrzuca wszystko, co nie jest osobnym plikiem
  it('nie ma skryptów wpisanych w dokument', () => {
    check(({html}) => [
      /<script(?![^>]*\b(?:src=|type="application\/ld\+json"))/.test(html) && 'skrypt w dokumencie',
      /<[a-z][^>]*\son[a-z]+="/.test(html) && 'zdarzenie w atrybucie',
      /(?:src|href)="(?:http:|javascript:)/.test(html) && 'adres, którego przeglądarka nie otworzy'
    ])
  })
})

it('każda strona wskazuje siebie i swoje wersje językowe', () => {
  for (const page of pages.values())
    for (const lang of LANGS) {
      const head = headOf(pages, page, lang)
      const url = (l: LangId): string => ORIGIN + pathOf(page, l)
      const alternates = [...head.matchAll(/<link rel="alternate" hreflang="([^"]+)" href="([^"]+)">/g)].map(m => [m[1], m[2]])
      expect(head.match(/<title>/g), page.id).toHaveLength(1)
      if (page.hidden) {
        expect(head).toContain('noindex')
        expect(alternates).toEqual([])
        continue
      }
      expect(head).toContain(`<link rel="canonical" href="${url(lang)}">`)
      expect(alternates).toEqual([...LANGS.map(l => [l, url(l)]), ['x-default', url(WORLD)]])
    }
})

it('adresy są krótkie, małymi literami i każdy prowadzi w jedno miejsce', () => {
  const all = [...pages.values()].flatMap(p => LANGS.map(lang => pathOf(p, lang)))
  expect(all.filter(path => !/^\/(?:[a-z0-9]+(?:[-/][a-z0-9]+)*)?$/.test(path))).toEqual([])
  expect(new Set(all).size).toBe(all.length)
})

describe('pliki dla robotów', () => {
  it('mapa strony zna każdą stronę w każdym języku i nie zna ukrytych', () => {
    const map = sitemap(pages.values())
    const places = [...map.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => m[1]!)
    const open = [...pages.values()].filter(p => !p.hidden)
    expect(places.toSorted()).toEqual(open.flatMap(p => LANGS.map(lang => ORIGIN + pathOf(p, lang))).toSorted())
    expect(map.match(/hreflang="x-default"/g)).toHaveLength(places.length)
    const today = new Date(Date.now() + 86_400_000).toISOString().slice(0, 10)
    for (const page of open) if (page.updated) expect(page.updated <= today && /^\d{4}-\d\d-\d\d$/.test(page.updated), page.id).toBe(true)
  })

  it('robots wskazuje mapę, a llms.txt opisuje główne strony', () => {
    expect(robots()).toContain(`Sitemap: ${ORIGIN}/sitemap.xml`)
    const text = llms(pages.values())
    expect(text.startsWith('# Wykolejka\n\n> ')).toBe(true)
    for (const id of ['gra', 'wiki', 'baza', 'ranking', 'prywatnosc']) expect(text).toContain(`${ORIGIN}${pathOf(pages.get(id)!, WORLD)})`)
  })

  it('manifest w każdym języku otwiera grę w tym języku i ma wszystkie ikony', () => {
    const paths = new Set([...pages.values()].flatMap(p => LANGS.map(lang => pathOf(p, lang))))
    for (const lang of LANGS) {
      const manifest = JSON.parse(readFileSync(join('public', manifestOf(lang)), 'utf8')) as {
        start_url: string
        icons: {src: string; purpose: string}[]
        shortcuts: {url: string}[]
      }
      expect(manifest.start_url).toBe(pathOf(pages.get('gra')!, lang))
      expect(manifest.icons.filter(i => !existsSync(join('public', i.src)))).toEqual([])
      expect(manifest.icons.some(i => i.purpose === 'maskable')).toBe(true)
      expect(manifest.shortcuts.filter(s => !paths.has(s.url))).toEqual([])
    }
  })
})

it('strona o ciasteczkach wymienia wszystko, co zapisuje kod', () => {
  const code = globSync(['src/client/**/*.{ts,vue}', 'src/strona/**/*.{ts,vue}'])
    .map(file => readFileSync(file, 'utf8'))
    .join('\n')
  const names = new Set([...code.matchAll(/['"`](wykolejka-(?!pl\b|en\b)[a-z]+)/g)].map(m => m[1]!))
  expect(names.size).toBeGreaterThan(5)
  for (const lang of LANGS) {
    const text = readFileSync(`src/strona/tresc/prawne/${lang}/cookies.md`, 'utf8')
    expect([...names].filter(name => !text.includes(`\`${name}`))).toEqual([])
  }
})

it('regulaminy mają w każdym języku te same rozdziały i nic do uzupełnienia', () => {
  const read = (lang: LangId, id: string): string => readFileSync(`src/strona/tresc/prawne/${lang}/${id}.md`, 'utf8')
  const anchors = (text: string): string[] => [...text.matchAll(/^## .+ \{#([\w-]+)\}$/gm)].map(m => m[1]!)
  for (const id of ['prywatnosc', 'regulamin', 'cookies']) {
    const expected = anchors(read(DEFAULT, id))
    expect(expected.length).toBeGreaterThan(3)
    for (const lang of LANGS) {
      expect(anchors(read(lang, id)), `${lang}/${id}`).toEqual(expected)
      expect(read(lang, id)).not.toMatch(/TODO|uzupełni|\?\?\?|lorem/i)
    }
  }
})

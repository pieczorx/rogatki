import {existsSync, statSync} from 'node:fs'
import {describe, expect, it} from 'vitest'
import {LANGUAGES} from '../src/shared/i18n/jezyki.ts'
import {searchIndex, staticFiles} from '../src/strona/pliki.ts'
import {allPages} from '../src/strona/strony/index.ts'
import {linksIn, toArticle} from '../src/strona/wiki/markdown.ts'
import {readSource} from '../src/strona/wiki/naglowek.ts'
import {collect, GUIDES, nextOf, relatedTo} from '../src/strona/wiki/poradniki.ts'
import {type Entry, match, prepare, search} from '../src/strona/wiki/szukanie.ts'

const LANGS = LANGUAGES.map(l => l.id)

const header = (over: Record<string, string> = {}): string =>
  `---\n${Object.entries({
    adres: 'signals',
    tytul: 'How signals work',
    nazwa: 'Signals',
    opis: 'A description that is long enough to be shown under the link in a search engine, but not longer.',
    grupa: 'kolej',
    kolejnosc: '6',
    obrazek: '/obrazy/wiki/semafory.webp',
    zmiana: '2026-12-28',
    ...over
  })
    .filter(([, value]) => value)
    .map(([key, value]) => `${key}: ${value}`)
    .join('\n')}\n---\n\nText.\n`

describe('nagłówek poradnika', () => {
  it('czyta poprawny plik', () => {
    const {header: h, body, errors} = readSource(header())
    expect(errors).toEqual([])
    expect(h).toMatchObject({adres: 'signals', grupa: 'kolej', kolejnosc: 6})
    expect(body).toBe('Text.')
  })

  it.each([
    [{adres: ''}, 'brak pola adres'],
    [{adres: 'Sygnały'}, 'adres tylko'],
    [{tytul: 'x'.repeat(61)}, '61 znaków'],
    [{opis: 'Za krótki.'}, 'od 70 do 160'],
    [{grupa: 'inne'}, 'nie ma grupy inne'],
    [{obrazek: '/x.png'}, 'WebP'],
    [{zmiana: 'wczoraj'}, 'RRRR-MM-DD'],
    [{autor: 'ktoś'}, 'nieznane pole autor']
  ])('zgłasza błąd: %o', (over, message) => {
    expect(readSource(header(over as Record<string, string>)).errors.join('\n')).toContain(message)
  })

  it('zatrzymuje budowanie, gdy brakuje języka albo adres się powtarza', () => {
    expect(() => collect({'a/a/en.md': header()})).toThrow('a: brakuje pl.md')
    const both = (id: string): Record<string, string> => ({[`x/${id}/en.md`]: header(), [`x/${id}/pl.md`]: header()})
    expect(() => collect({...both('a'), ...both('b')})).toThrow('ten sam adres')
    expect(collect(both('a'))).toHaveLength(1)
  })
})

describe('poradniki', () => {
  const ids = new Set(allPages().map(p => p.id))

  it.each(GUIDES.flatMap(g => LANGS.map(lang => [g.id, lang, g] as const)))('%s (%s) ma dość treści i nagłówków', (_, lang, g) => {
    const {html, sections} = toArticle(g.body[lang], () => '/x')
    const words = html
      .replace(/<[^>]+>/g, ' ')
      .split(/\s+/)
      .filter(w => /[\p{L}\p{N}]/u.test(w)).length
    expect(words).toBeGreaterThanOrEqual(300)
    expect(words).toBeLessThanOrEqual(900)
    expect(sections.length).toBeGreaterThanOrEqual(2)
    expect(new Set(sections.map(s => s.id)).size).toBe(sections.length)
  })

  it('odnośniki prowadzą do stron, które są', () => {
    // Z LUZEM=1 buduje się jedną część serwisu bez innych, więc brak cudzej strony nie jest wtedy błędem
    const missing = GUIDES.flatMap(g =>
      LANGS.flatMap(lang =>
        linksIn(g.body[lang])
          .filter(id => !ids.has(id))
          .map(id => `${g.id}/${lang}: ${id}`)
      )
    )
    if (process.env.LUZEM !== '1') expect(missing).toEqual([])
  })

  it('obie wersje poradnika odsyłają w te same miejsca', () => {
    for (const g of GUIDES) {
      const [first, ...rest] = LANGS.map(lang => [...new Set(linksIn(g.body[lang]))].sort())
      for (const other of rest) expect(other, g.id).toEqual(first)
    }
  })

  it('obrazki są i są lekkie', () => {
    for (const g of GUIDES) {
      const file = `public${g.image}`
      if (process.env.LUZEM === '1' && !existsSync(file)) continue
      expect(existsSync(file), file).toBe(true)
      expect(statSync(file).size, file).toBeLessThanOrEqual(90 * 1024)
    }
  })

  it('proponuje inne poradniki, a nie ten sam', () => {
    for (const g of GUIDES) {
      const related = relatedTo(g, 'pl')
      expect(related).toHaveLength(3)
      expect(new Set([g, nextOf(g), ...related]).size).toBe(5)
    }
  })
})

describe('wyszukiwarka', () => {
  const page = (title: string, url: string, text = '', words = ''): Entry => ({title, url, text, section: 'Wiki', words})
  const index = prepare([
    page('Semafory', '/pl/wiki/semafory', 'Gdzie stawiać i czemu czerwone.'),
    page('Mijanki', '/pl/wiki/mijanki', 'Dwa pociągi na jednym torze, cztery semafory.'),
    page('Żółta Strzała', '/pl/baza/pociagi/zolta', 'Szybki pociąg.', 'EN57'),
    page('Łódzki tramwaj', '/pl/baza/tramwaje/lodz', 'Tramwaj z Łodzi.'),
    page('Mosty', '/pl/wiki/mosty', 'Który most utrzyma pociąg.')
  ])
  const first = (query: string): string | undefined => search(index, query)[0]?.title

  it.each([
    ['semafory', 'Semafory'],
    ['zolta strzala', 'Żółta Strzała'],
    ['ŁÓDZKI', 'Łódzki tramwaj'],
    ['mijankę', 'Mijanki'],
    ['mijanek', 'Mijanki'],
    ['semfaor', 'Semafory'],
    ['semafr', 'Semafory'],
    ['en57', 'Żółta Strzała'],
    ['jak postawić most', 'Mosty'],
    ['mos', 'Mosty']
  ])('%s → %s', (query, title) => expect(first(query)).toBe(title))

  it('nie zgaduje na siłę', () => {
    expect(search(index, 'hipopotam')).toEqual([])
    expect(search(index, '   ')).toEqual([])
    expect(match('tor', 'kot')).toBe(0)
  })

  it('stawia poradnik przed pojedynczą rzeczą', () => {
    const both = prepare([page('Tramwaj Bis', '/pl/baza/tramwaje/bis'), page('Tramwaje', '/pl/wiki/tramwaje')])
    expect(search(both, 'tramwaj')[0]!.title).toBe('Tramwaje')
  })

  it('ma w spisie każdą stronę, której nie ukryto', () => {
    const pages = allPages()
    const shown = pages.filter(p => !p.hidden)
    for (const lang of LANGS) expect(searchIndex(pages, lang)).toHaveLength(shown.length)
    expect(staticFiles().map(f => f.path)).toEqual(LANGS.map(l => `/szukaj/${l}.json`))
  })

  it('na prawdziwym spisie znajduje poradniki w obu językach', () => {
    const ask = (lang: 'en' | 'pl', query: string): string | undefined => search(prepare(searchIndex(allPages(), lang)), query)[0]?.url
    expect(ask('pl', 'jak zarobić')).toBe('/pl/wiki/jak-zarobic')
    expect(ask('pl', 'maszynista')).toBe('/pl/wiki/maszynisci')
    expect(ask('en', 'how to make money')).toBe('/wiki/how-to-make-money')
    expect(ask('en', 'passing loop')).toBe('/wiki/passing-loops')
  })
})

import {existsSync, readdirSync, statSync} from 'node:fs'
import {join} from 'node:path'
import {expect, it} from 'vitest'
import {inserts} from '../src/server/strona.ts'
import {createSSRApp, h} from 'vue'
import {renderToString} from 'vue/server-renderer'
import en from '../src/shared/i18n/en/index.ts'
import {type LangId, LANGUAGES} from '../src/shared/i18n/jezyki.ts'
import {install} from '../src/shared/i18n/tlumacz.ts'
import {part, SECTIONS} from '../src/strona/baza/dzialy.ts'
import {sayIn} from '../src/strona/baza/slowa.ts'
import {fullTitle} from '../src/strona/glowa.ts'
import {HERE, hereOf, pathOf} from '../src/strona/strona.ts'
import {baza} from '../src/strona/strony/baza.ts'
import {gra} from '../src/strona/strony/gra.ts'
import {ranking} from '../src/strona/strony/ranking.ts'
import {COVERS} from '../src/strona/tresc/baza.ts'
import type {Page} from '../src/strona/typy.ts'
import {raise, TestGame} from './pomoc.ts'

install('en', en)

const PICTURES = join(import.meta.dirname, '../public/obrazy')
const mine = [...baza(), ...ranking()]
const pages = new Map([...mine, ...gra()].map(p => [p.id, p]))
const languages = LANGUAGES.map(l => l.id)

it('każda rzecz w bazie ma swój adres, a tytuł i opis pasują do wyszukiwarki', () => {
  expect(mine.length).toBeGreaterThan(500)
  for (const lang of languages) {
    const [paths, titles, descriptions] = [new Set<string>(), new Set<string>(), new Set<string>()]
    for (const p of mine) {
      const at = `${lang} ${p.id}`
      const path = pathOf(p, lang)
      expect(path, at).toMatch(/^(\/[a-z0-9-]+)+$/)
      expect(p.title[lang].length, `${at}: ${p.title[lang]}`).toBeLessThanOrEqual(60)
      expect(fullTitle(p.title[lang]).length, at).toBeLessThanOrEqual(62)
      expect(p.description[lang].length, `${at}: ${p.description[lang]}`).toBeGreaterThanOrEqual(70)
      expect(p.description[lang].length, `${at}: ${p.description[lang]}`).toBeLessThanOrEqual(160)
      expect(p.description[lang], at).not.toMatch(/[{}]|undefined|NaN|\. \.|\(\w+\)\)/)
      paths.add(path)
      titles.add(p.title[lang])
      descriptions.add(p.description[lang])
    }
    expect(paths.size).toBe(mine.length)
    expect(titles.size).toBe(mine.length)
    expect(descriptions.size).toBe(mine.length)
  }
})

it('każda rzecz ma lekki obrazek', () => {
  let [bytes, count] = [0, 0]
  for (const s of SECTIONS) {
    const files = new Set(readdirSync(join(PICTURES, s.id)))
    for (const i of s.items) expect(files.has(`${i.id}.webp`), `node scripts/obrazki-bazy.mjs ${s.id} --tylko ${i.id}`).toBe(true)
    // Obrazek rzeczy, której już nie ma, tylko zajmuje miejsce
    expect(files.size, s.id).toBe(s.items.length)
    for (const f of files) bytes += statSync(join(PICTURES, s.id, f)).size
    count += files.size
    expect(
      s.items.some(i => i.id === COVERS[s.id]),
      `okładka działu ${s.id}`
    ).toBe(true)
  }
  // Dziś wszystkie razem ważą 12 MB; średnia nie wywróci się, gdy w grze przybędzie rzeczy
  expect(bytes / count).toBeLessThan(15_000)
})

it('kotwice, grupy i paski są poprawne w każdym dziale', () => {
  for (const s of SECTIONS) {
    expect(new Set(s.items.map(i => i.id)).size, s.id).toBe(s.items.length)
    for (const i of s.items) {
      expect(i.id, s.id).toMatch(/^[\w-]+$/)
      expect(
        s.groups.some(g => g.id === i.group),
        `${s.id}/${i.id}: ${i.group}`
      ).toBe(true)
      for (const id of s.measures) {
        const n = i.measures[id]
        if (n === undefined) continue
        const p = part(s, id, n)
        expect(p >= 0 && p <= 1, `${s.id}/${i.id} ${id}`).toBe(true)
      }
    }
  }
})

/** Sama treść strony, bez nagłówka i stopki */
function render(page: Page, lang: LangId): Promise<string> {
  const app = createSSRApp({render: () => h(page.component!, page.props)})
  app.provide(HERE, hereOf(pages, page, lang))
  return renderToString(app)
}

it('strony bazy składają się w całości i nie mają martwych odnośników', async () => {
  const known = new Map(languages.flatMap(lang => [...pages.values()].map(p => [pathOf(p, lang), p] as const)))
  const anchors = new Map(SECTIONS.map(s => [`baza/${s.id}`, new Set(s.items.map(i => i.id))]))
  const checked = new Set<string>()
  // Po jednej stronie z każdej grupy: wszystkie składa budowanie, a tu wystarczy każdy rodzaj
  const some = SECTIONS.flatMap(s =>
    s.pages ? s.groups.flatMap(g => s.items.find(i => i.group === g.id) ?? []).map(i => `baza/${s.id}/${i.id}`) : []
  )
  for (const id of ['baza', 'ranking', ...SECTIONS.map(s => `baza/${s.id}`), ...some])
    for (const lang of languages) {
      const html = await render(pages.get(id)!, lang)
      expect(html, id).not.toMatch(/undefined|NaN|\[object/)
      expect(html.match(/<h1/g)?.length, id).toBe(1)
      for (const [, to] of html.matchAll(/<a [^>]*href="(\/[^"]*)"/g)) {
        const [path, hash] = to!.split('#') as [string, string | undefined]
        const target = known.get(path)
        expect(target, `${id} -> ${to}`).toBeDefined()
        if (hash) expect(anchors.get(target!.id)?.has(hash), `${id} -> ${to}`).toBe(true)
      }
      for (const [, src] of html.matchAll(/<img [^>]*src="(\/[^"]+)"/g)) checked.add(src!)
    }
  for (const src of checked) expect(existsSync(join(PICTURES, '..', src)), src).toBe(true)
}, 60_000)

it('nazwy odmieniają się przez liczby', () => {
  const [pl, en] = [sayIn('pl'), sayIn('en')]
  const seats = {en: '{n} {n|seat|seats}', pl: '{n} {n|miejsce|miejsca|miejsc}'}
  expect([1, 2, 5, 22].map(n => pl(seats, {n}))).toEqual(['1 miejsce', '2 miejsca', '5 miejsc', '22 miejsca'])
  expect([1, 2, 21].map(n => en(seats, {n}))).toEqual(['1 seat', '2 seats', '21 seats'])
})

it('bez kluczy strona sama dopowiada, czego jeszcze nie ma', () => {
  const parts = inserts(() => new TestGame().game)
  expect(parts.kasa!('pl')).toContain('Kasa jest jeszcze zamknięta')
  expect(parts.kasa!('en')).toContain('The till isn’t open yet')
  expect(parts.konta!('pl')).toContain('Kont jeszcze nie zakładamy')
})

it('ranking pokazuje najlepszych, ucieka nicki i radzi sobie bez kraju', () => {
  const empty = new TestGame()
  const {ranking, online, 'na-zywo': live} = inserts(() => empty.game)
  expect(online!('pl')).toBe('')
  // Ktoś zajrzał, ale nic jeszcze nie zrobił
  const guest = empty.join('gosc')
  expect(ranking!('pl')).toContain('Podium jest puste')
  expect(ranking!('pl')).not.toContain(guest.name)
  expect(live!('pl')).toContain('<b>1</b> <span>osoba gra teraz</span>')

  const g = new TestGame()
  const now = inserts(() => g.game)
  const [zly, mama] = [g.join('zly'), g.join('mama')]
  const home = [...g.world.towns.values()][0]!
  raise(g, mama, 'dom', home).people = 10
  home.owner = mama.id
  Object.assign(zly, {name: '<img src=x>"&', xp: 50, money: 5000, country: 'pl'})
  Object.assign(mama, {name: 'Mama', xp: 900, level: 5, money: 9_000_000, country: '"><script>'})
  mama.stats.pasazerowie = 1234
  const html = now.ranking!('pl')
  expect(html).toContain('&lt;img src=x&gt;&quot;&amp;')
  expect(html).not.toMatch(/<img src=x|<script/)
  expect(html).toContain('src="/flagi/pl.svg" alt="Polska"')
  expect(html.match(/\/flagi\//g)!.length).toBe(html.match(/&lt;img/g)!.length)
  // Bogatsza osoba stoi wyżej, a dom i miasto dają jej miejsca w pozostałych tablicach
  expect(html.indexOf('Mama')).toBeLessThan(html.indexOf('&lt;img'))
  expect(html.match(/<b>Mama<\/b>/g)!.length).toBe(5)
  expect(now['na-zywo']!('pl')).toContain('dowiezieni pasażerowie')
  expect(now.ranking!('en')).toContain('>1,234<')
  expect(now['na-zywo']!('en')).toContain('<b>2</b> <span>people playing now</span>')
  expect(now.online!('pl')).toContain('2 online')
})

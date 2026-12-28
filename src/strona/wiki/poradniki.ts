import {type LangId, LANGUAGES} from '../../shared/i18n/jezyki.ts'
import type {Texts} from '../typy.ts'
import {fill} from './liczby.ts'
import {type GroupId, GROUPS, type Header, readSource} from './naglowek.ts'

export interface Guide {
  /** Nazwa folderu, a zarazem koniec numeru strony: `wiki/<id>` */
  id: string
  group: GroupId
  order: number
  image: string
  updated: string
  path: Texts
  title: Texts
  name: Texts
  description: Texts
  body: Texts
}

const texts = (of: (lang: LangId) => string): Texts => Object.fromEntries(LANGUAGES.map(l => [l.id, of(l.id)])) as Record<LangId, string>

/** Składa poradniki z plików `<poradnik>/<język>.md`. Wszystkie błędy wypisuje naraz, żeby nie poprawiać po jednym. */
export function collect(files: Readonly<Record<string, string>>): Guide[] {
  const errors: string[] = []
  const found = new Map<string, Partial<Record<LangId, {header: Header; body: string}>>>()
  for (const [path, text] of Object.entries(files)) {
    const [, id, lang] = /([^/]+)\/([^/]+)\.md$/.exec(path) ?? []
    if (!id || !LANGUAGES.some(l => l.id === lang)) {
      errors.push(`${path}: plik nazywa się <poradnik>/<język>.md`)
      continue
    }
    const {text: filled, errors: holes} = fill(text, lang as LangId)
    const source = readSource(filled)
    errors.push(...[...holes, ...source.errors].map(e => `${id}/${lang}.md: ${e}`))
    found.set(id, {...found.get(id), [lang!]: source})
  }

  const out: Guide[] = []
  for (const [id, versions] of found) {
    const missing = LANGUAGES.filter(l => !versions[l.id])
    if (missing.length) {
      errors.push(...missing.map(l => `${id}: brakuje ${l.id}.md`))
      continue
    }
    const all = versions as Record<LangId, {header: Header; body: string}>
    const {grupa, kolejnosc, obrazek} = all[LANGUAGES[0].id].header
    for (const l of LANGUAGES)
      for (const [key, value] of Object.entries({grupa, kolejnosc, obrazek}))
        if (all[l.id].header[key as keyof Header] !== value) errors.push(`${id}: pole ${key} jest inne w ${l.id}.md`)
    out.push({
      id,
      group: grupa,
      order: kolejnosc,
      image: obrazek,
      updated: LANGUAGES.map(l => all[l.id].header.zmiana).reduce((a, b) => (a > b ? a : b)),
      path: texts(l => `/wiki/${all[l].header.adres}`),
      title: texts(l => all[l].header.tytul),
      name: texts(l => all[l].header.nazwa),
      description: texts(l => all[l].header.opis),
      body: texts(l => all[l].body)
    })
  }
  for (const {id: lang} of LANGUAGES) {
    const taken = new Map<string, string>()
    for (const g of out) {
      const other = taken.get(g.path[lang])
      if (other) errors.push(`${g.id} i ${other} mają ten sam adres w języku ${lang}: ${g.path[lang]}`)
      taken.set(g.path[lang], g.id)
    }
  }
  if (errors.length) throw new Error(`Poradniki wiki:\n  ${errors.join('\n  ')}`)
  return out.sort((a, b) => GROUPS.indexOf(a.group) - GROUPS.indexOf(b.group) || a.order - b.order || (a.id < b.id ? -1 : 1))
}

const FILES = import.meta.glob<string>('../tresc/wiki/*/*.md', {query: '?raw', import: 'default', eager: true})

/** Wszystkie poradniki: grupami, a w grupie po kolei */
export const GUIDES: readonly Guide[] = collect(FILES)

export const pageId = (guide: Pick<Guide, 'id'>): string => `wiki/${guide.id}`

export const nextOf = (guide: Guide): Guide => GUIDES[(GUIDES.indexOf(guide) + 1) % GUIDES.length]!

/** Trzy poradniki na potem: najpierw te, do których ten sam odsyła, potem sąsiedzi z grupy, a na końcu reszta */
export function relatedTo(guide: Guide, lang: LangId): Guide[] {
  const next = nextOf(guide)
  const linked = [...guide.body[lang].matchAll(/\]\(@wiki\/([\w-]+)\)/g)].map(m => GUIDES.find(g => g.id === m[1]))
  const near = GUIDES.filter(g => g.group === guide.group).sort((a, b) => Math.abs(a.order - guide.order) - Math.abs(b.order - guide.order))
  const all = [...linked, ...near, ...GUIDES].filter((g): g is Guide => g !== undefined && g !== guide && g !== next)
  return [...new Set(all)].slice(0, 3)
}

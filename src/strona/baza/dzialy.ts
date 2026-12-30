import type {LangId} from '../../shared/i18n/jezyki.ts'
import {DEPARTMENTS, LABELS} from '../tresc/baza.ts'
import {cars} from './auta.ts'
import {houses, landmarks, shops} from './budynki.ts'
import {animals, finds, fish, goods, outfits, things} from './drobne.ts'
import {measureOf, type MeasureId} from './miary.ts'
import {buses, lorries, trains, trams, trolleybuses} from './pojazdy.ts'
import {stops} from './przystanki.ts'
import {ships} from './statki.ts'
import {capital, compose, fit, type Say, sayIn, sentence, slug} from './slowa.ts'
import {bridges, regions, roads, viaducts, wonders} from './swiat.ts'
import type {Item, Ref, Section, SectionId} from './typy.ts'

/** Kolejność na stronie: od tego, od czego zaczyna się grę */
export const SECTIONS: readonly Section[] = [
  trains(),
  trams(),
  buses(),
  trolleybuses(),
  lorries(),
  stops(),
  cars(),
  ships(),
  houses(),
  shops(),
  landmarks(),
  bridges(),
  viaducts(),
  roads(),
  regions(),
  wonders(),
  goods(),
  things(),
  outfits(),
  animals(),
  fish(),
  finds()
]
const byId = new Map(SECTIONS.map(s => [s.id, s]))
export const sectionOf = (id: SectionId): Section => byId.get(id)!
export const TOTAL = SECTIONS.reduce((sum, s) => sum + s.items.length, 0)

const items = new Map<string, Item>(SECTIONS.flatMap(s => s.items.map(i => [`${s.id}/${i.id}`, i])))
export function itemOf(ref: Ref): Item {
  const item = items.get(ref)
  if (!item) throw new Error(`Baza nie zna rzeczy ${ref}`)
  return item
}
export const splitRef = (ref: Ref): {section: Section; id: string} => {
  const at = ref.indexOf('/')
  return {section: sectionOf(ref.slice(0, at) as SectionId), id: ref.slice(at + 1)}
}

export const nameOf = (say: Say, item: Item): string => (item.named ? say(item.named) : say.game(item.name))
export const imageOf = (section: Section, item: Item): string => `/obrazy/${section.id}/${item.id}.webp`
export const show = (say: Say, id: MeasureId, n: number): string => measureOf(id).show(say, n)

/** Końcówki adresów rzeczy w dziale. Gdy dwie nazywają się tak samo, druga dostaje dopisek z katalogu. */
const slugs = new Map<string, Map<string, string>>()
export function slugOf(section: Section, item: Item, lang: LangId): string {
  const key = `${section.id} ${lang}`
  let known = slugs.get(key)
  if (!known) {
    known = new Map()
    const taken = new Set<string>()
    for (const i of section.items) {
      const base = slug(nameOf(sayIn(lang), i)) || slug(i.id)
      const end = taken.has(base) ? `${base}-${slug(i.id)}` : base
      taken.add(end)
      known.set(i.id, end)
    }
    slugs.set(key, known)
  }
  return known.get(item.id)!
}

// --- Tytuły i opisy ---

const REAL = /^[^,(]+/

/** Tytuł do 60 znaków: nazwa, a obok to, czego ktoś mógłby szukać */
export function titleOf(say: Say, section: Section, item: Item): string {
  const name = nameOf(say, item)
  const kind = item.kind(say)
  const real = item.real && say.game(item.real)
  return fit(60, [
    ...(real
      ? [`${name}, ${say({en: 'or', pl: 'czyli'})} ${real}`, `${name}, ${say({en: 'or', pl: 'czyli'})} ${REAL.exec(real)![0]}`]
      : []),
    `${name}: ${kind}`,
    `${name} (${say(DEPARTMENTS[section.id].name).toLowerCase()})`,
    name
  ])
}

/** Najważniejsze liczby jednym ciągiem: 87 zł, od poziomu 3, 120 km/h, 48 miejsc */
function numbers(say: Say, section: Section, item: Item, count: number): string {
  const {cena, poziom} = item.measures
  const out = [
    ...(cena === undefined ? [] : [show(say, 'cena', cena)]),
    ...(poziom === undefined || poziom < 2 ? [] : [say(LABELS.levelIn, {n: poziom})]),
    ...section.measures.flatMap(id => {
      const n = item.measures[id]
      if (n === undefined || id === 'cena' || id === 'poziom' || id === 'dlugosc' || id === 'rozmiar' || id === 'zwrot') return []
      const {name, full} = measureOf(id)
      if (full) return [full(say, n)]
      return id === 'predkosc' || id === 'czynsz' ? [show(say, id, n)] : [`${say(name).toLowerCase()} ${show(say, id, n)}`]
    })
  ]
  return out.length ? sentence(capital(out.slice(0, count).join(', '))) : ''
}

/** Opis od 70 do 160 znaków, złożony z całych zdań */
export function descriptionOf(say: Say, section: Section, item: Item): string {
  const name = nameOf(say, item)
  const real = item.real && say.game(item.real)
  const quote = item.joke ? say.game(item.joke) : item.about && say(item.about)
  // Nawias w nawiasie źle się czyta, a prawdziwe nazwy miewają własny
  const model = !real ? '' : real.includes('(') ? `, ${real}` : ` (${real})`
  const head = sentence(`${name}: ${item.kind(say)}${model}`)
  // Przy długiej nazwie lepsze trzy liczby niż żadna
  const facts = [5, 3].map(count => numbers(say, section, item, count)).find(t => compose([head, t]).length > head.length)
  const text = compose([head, facts, quote && sentence(quote)])
  return text.length >= 70 ? text : compose([text, say(LABELS.inGame)])
}

// --- Sąsiedzi ---

/** Rzeczy z tej samej grupy, najbliższe pod względem ceny albo poziomu; sama rzecz stoi w środku */
export function neighbours(section: Section, item: Item, count = 5): Item[] {
  const rank = (i: Item): number => (i.measures.cena ?? i.measures['cena-pola'] ?? 0) + (i.measures.poziom ?? 0) / 100
  // Radiowozu nie da się kupić, więc nie ma go co porównywać z autem na sprzedaż
  const same = section.items.filter(i => i.group === item.group && (i.measures.cena === undefined) === (item.measures.cena === undefined))
  const row = same.length > 2 ? same : section.items
  const sorted = [...row].sort((a, b) => rank(a) - rank(b))
  const at = sorted.indexOf(item)
  const from = Math.max(0, Math.min(at - (count >> 1), sorted.length - count))
  return sorted.slice(from, from + count)
}

/** Najlepszy wynik w dziale: do niego mierzą paski */
const tops = new Map<string, number>()
export function part(section: Section, id: MeasureId, n: number): number {
  const key = `${section.id} ${id}`
  let top = tops.get(key)
  const {less} = measureOf(id)
  if (top === undefined) {
    const all = section.items.flatMap(i => i.measures[id] ?? [])
    tops.set(key, (top = less ? Math.min(...all) : Math.max(...all)))
  }
  return top && n ? (less ? top / n : n / top) : 0
}

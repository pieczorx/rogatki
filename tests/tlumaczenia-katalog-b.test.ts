import {expect, it} from 'vitest'
import {PAGES, STAMPS} from '../src/shared/album.ts'
import {BIOME, BIOMES} from '../src/shared/biomy.ts'
import {ITEM_LIST, type Trait, traitName, whatFor} from '../src/shared/catalog/rzeczy.ts'
import {GOODS} from '../src/shared/catalog/types.ts'
import {ANIMALS, GESTURES, GLASSES, HATS, OUTFITS} from '../src/shared/characters.ts'
import {SEASON_NAMES, WEATHER_NAMES} from '../src/shared/climate.ts'
import {SIGHTS} from '../src/shared/cudanatury.ts'
import {EVENTS} from '../src/shared/events.ts'
import {FINDS} from '../src/shared/finds.ts'
import {FISH} from '../src/shared/fish.ts'
import {GOALS} from '../src/shared/goals.ts'
import wszystko from '../src/shared/i18n/en/index.ts'
import rzeczy from '../src/shared/i18n/en/rzeczy.ts'
import swiat from '../src/shared/i18n/en/swiat.ts'
import uslugi from '../src/shared/i18n/en/uslugi.ts'
import type {Msg} from '../src/shared/i18n/tlumacz.ts'
import {FLAVORS, FORAGE, GROUPS} from '../src/shared/orders.ts'
import {SEASON_NEWS, TROUBLE_NEWS} from '../src/shared/seasons.ts'
import {TITLES} from '../src/shared/titles.ts'

/** Wszystko, co gracz przeczyta z tych katalogów */
const texts = new Set<string>()
const add = (...list: (Msg | null | undefined)[]): void => {
  for (const m of list) if (m) texts.add(typeof m === 'string' ? m : m.t)
}

for (const a of Object.values(ANIMALS)) add(a.name)
for (const names of [HATS, GLASSES, OUTFITS, GESTURES, SEASON_NAMES, WEATHER_NAMES, BIOMES, SEASON_NEWS]) add(...Object.values(names))
for (const i of ITEM_LIST) {
  // Nazwy pojazdów osobistych stoją obok aut, w pojazdy.ts
  if (i.kind !== 'pojazd') add(i.name)
  add(i.joke, i.what)
  for (const trait of [i.buff?.trait, i.perk?.trait] as (Trait | undefined)[]) if (trait) add(traitName(trait))
  // Czas działania skleja się z nazwą cechy, więc to zdanie nie jest kluczem
  if (!i.buff) add(whatFor(i))
}
for (const g of Object.values(GOODS)) add(g.name)
for (const f of [...Object.values(FINDS), ...Object.values(FISH)]) add(f.name, f.joke)

for (const b of Object.values(BIOME)) add(b.motto)
for (const s of Object.values(SIGHTS)) add(s.what, ...s.names)
for (const e of Object.values(EVENTS)) add(e.name, e.what, e.soon, e.start, e.end)
for (const news of Object.values(TROUBLE_NEWS)) add(...news)
for (const p of Object.values(PAGES)) add(p.name)
for (const s of Object.values(STAMPS)) add(s.name, s.hint)
for (const g of GOALS) add(g.text, g.hint)
for (const o of [...GROUPS, ...Object.values(FORAGE), ...Object.values(FLAVORS)]) add(o.title, o.task, o.joke)
for (const t of Object.values(TITLES)) add(t.name, t.what)

const dict: Record<string, string> = {...rzeczy, ...swiat}
/** Nowsze części gry trzymają swoje napisy we własnych plikach */
const checked: Record<string, string> = {...dict, ...uslugi}

it('każdy napis z katalogów ma angielski wpis i żaden wpis nie jest zbędny', () => {
  expect(texts.size).toBeGreaterThan(700)
  // Nowsze części gry trzymają swoje wpisy we własnych plikach
  expect([...texts].filter(t => !(t in wszystko))).toEqual([])
  expect(Object.keys(dict).filter(key => !texts.has(key.split('##')[0]!))).toEqual([])
  expect(Object.keys(rzeczy).filter(key => key in swiat)).toEqual([])
})

it('wstawki są te same co po polsku', () => {
  const holes = (text: string): string[] => [...text.matchAll(/\{[^{}|]*/g)].map(m => m[0]).sort()
  for (const [key, text] of Object.entries(checked)) expect(holes(text), key).toEqual(holes(key.split('##')[0]!))
})

it('po angielsku nie zostają polskie litery ani puste miejsca', () => {
  /** Waluta zostaje polska */
  const names = /\bzł|Toruń|Kraków|Gdańsk|Poznań|Wrocław/g
  for (const [key, text] of Object.entries(checked)) {
    expect(text.replaceAll(names, ''), key).not.toMatch(/[ąćęłńóśźż„]/i)
    expect(text, key).toBe(text.trim())
    expect(text.length, key).toBeGreaterThan(0)
    // Kropka na końcu tam, gdzie po polsku, bo część napisów stoi w środku większego zdania
    expect(/[.!?]$/.test(text), key).toBe(/[.!?]$/.test(key))
  }
})

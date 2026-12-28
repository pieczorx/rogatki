import {ozdobaType} from '../../shared/catalog/ozdoby.ts'
import {ITEMS, SHELVES} from '../../shared/catalog/rzeczy.ts'
import {statkiIn} from '../../shared/catalog/statki.ts'
import {garment} from '../../shared/catalog/ubrania.ts'
import {type RoadType, ROADS} from '../../shared/drogi.ts'
import en from '../../shared/i18n/en/index.ts'
import type {LangId} from '../../shared/i18n/jezyki.ts'
import {install} from '../../shared/i18n/tlumacz.ts'
import {PRZEKROJE} from '../../shared/pasy.ts'
import {type Dziedzina, ZJAWISKA, type ZjawiskoId} from '../../shared/skutki.ts'
import {cenaWezla, ESTAKADA, typWezla} from '../../shared/wezly.ts'
import {itemOf, nameOf, show, splitRef} from '../baza/dzialy.ts'
import {MEASURES, type MeasureId} from '../baza/miary.ts'
import {type Say, sayIn} from '../baza/slowa.ts'
import type {Ref} from '../baza/typy.ts'
import {NUMBERS, PARAMS} from './stale.ts'

// Poradniki składają się już przy wczytywaniu plików, zanim ktokolwiek zdąży podać słownik
install('en', en)

/**
 * Liczby w poradnikach biorą się z kodu gry, więc zmiana ceny w katalogu zmienia też tekst:
 *   {cena:statki/kajak}   miara rzeczy z bazy, każda z `MEASURES`
 *   {nazwa:statki/kajak}  jej nazwa w języku strony
 *   {od:sklepy/bazar}     najtańsza rzecz na półce sklepu, a {do:…} najdroższa
 *   {skutek:mroz/kawa}    co pogoda robi z zarobkiem, w procentach i ze znakiem, a {o-ile:…} bez znaku
 *   {cena:drobiazgi/znicz} to samo dla rzeczy bez strony w bazie: `drobiazgi`, `przekroje` (za pole długości) i `wezly`
 *   {max-statkow}, {bilet:100}  liczby ze spisów `NUMBERS` i `PARAMS` w stale.ts
 */
/** Rzecz, która nie ma własnej strony w bazie */
interface Small {
  name: string
  price: number
  level?: number
  text?: number
}
/** Ceny szerokich dróg i węzłów podaje się na asfalcie, a gdy na nim nie wolno, to na najtańszej drodze, na której wolno */
const roadFor = (keys: readonly string[]): RoadType => {
  const allowed = ROADS.filter(r => keys.includes(r.key)).toSorted((a, b) => a.cost - b.cost)
  return allowed.find(r => r.key === 'asfalt') ?? allowed[0]!
}
const SMALL: Readonly<Record<string, (id: string) => Small>> = {
  drobiazgi: ozdobaType,
  przekroje(id) {
    const p = PRZEKROJE.find(one => one.key === id)
    if (!p) throw new Error('nie ma takiego przekroju')
    const road = roadFor(p.roads)
    return {name: p.name, price: Math.round(road.cost * p.razy) * p.wide, level: Math.max(road.level, p.level)}
  },
  wezly(id) {
    const w = typWezla(id)
    if (!w) throw new Error('nie ma takiego węzła')
    const price = cenaWezla({type: id, turn: 0, n: ESTAKADA.min, przekroj: 0, kind: roadFor(w.roads).id})
    return {name: w.name, price, level: w.level}
  }
}
function small(say: Say, what: string, {name, price, level = 1, text}: Small): string | undefined {
  if (what === 'nazwa') return say.game(name)
  if (what === 'cena') return say.zl(price)
  if (what === 'poziom') return say.number(level)
  return what === 'napis' && text ? say.number(text) : undefined
}

/** Ceny tego, co stoi na półce sklepu albo na pochylni stoczni */
function shelf(building: string): number[] {
  const things = (SHELVES[building] ?? []).flatMap(id => ITEMS.get(id)?.price ?? garment(id)?.price ?? [])
  return [...things, ...statkiIn(building).map(s => s.price)]
}

/** Co pogoda robi z zarobkiem albo zużyciem, na przykład `mroz/kawa`: „+35%” */
function effect(say: Say, ref: string, signed: boolean): string | undefined {
  const [weather, on] = ref.split('/') as [ZjawiskoId, Dziedzina]
  const by = (ZJAWISKA[weather]?.skutki as Partial<Record<Dziedzina, number>> | undefined)?.[on]
  if (by === undefined) return undefined
  return `${signed ? (by < 1 ? '−' : '+') : ''}${say.number(Math.round(Math.abs(by - 1) * 100))}%`
}

function valueOf(say: Say, what: string, ref: string | undefined): string | undefined {
  if (!ref) return NUMBERS[what]?.(say)
  if (what === 'skutek' || what === 'o-ile') return effect(say, ref, what === 'skutek')
  if (Object.hasOwn(PARAMS, what)) return PARAMS[what]!(ref)(say)
  const [group, thing] = ref.split('/') as [string, string]
  if (Object.hasOwn(SMALL, group)) return small(say, what, SMALL[group]!(thing))
  const {section, id} = splitRef(ref as Ref)
  const item = itemOf(ref as Ref)
  if (what === 'nazwa') return nameOf(say, item)
  if (what === 'od' || what === 'do') {
    const prices = section.id === 'sklepy' ? shelf(id) : []
    return prices.length ? say.zl(what === 'od' ? Math.min(...prices) : Math.max(...prices)) : undefined
  }
  const n = what in MEASURES ? item.measures[what as MeasureId] : undefined
  return n === undefined ? undefined : show(say, what as MeasureId, n)
}

/** Wstawia liczby w miejsca w klamrach. Czego nie zna, to zostawia i zgłasza autorowi poradnika. */
export function fill(text: string, lang: LangId): {text: string; errors: string[]} {
  const errors: string[] = []
  const say = sayIn(lang)
  const out = text.replace(/\{([a-z][a-z0-9_-]*)(?::([\w/+-]+))?\}/g, (hole, what: string, ref?: string) => {
    try {
      const value = valueOf(say, what, ref)
      if (value !== undefined && !value.includes('NaN')) return value
      errors.push(`nie ma liczby ${hole}`)
    } catch (error) {
      errors.push(`${hole}: ${(error as Error).message}`)
    }
    return hole
  })
  return {text: out, errors}
}

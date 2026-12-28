import {REFUND} from '../../shared/balance.ts'
import {GRAFIKA_CZEKA_DNI, MIESIECY_MAX} from '../../shared/banery.ts'
import {ozdobaType} from '../../shared/catalog/ozdoby.ts'
import {SHELVES, ITEMS} from '../../shared/catalog/rzeczy.ts'
import {statekType, statkiIn} from '../../shared/catalog/statki.ts'
import {TABLICE} from '../../shared/catalog/tablice.ts'
import {garment} from '../../shared/catalog/ubrania.ts'
import {CENY, kwotaTekstem, WALUTY} from '../../shared/ceny.ts'
import {type RoadType, ROADS} from '../../shared/drogi.ts'
import {LIMIT} from '../../shared/geo.ts'
import en from '../../shared/i18n/en/index.ts'
import {language, type LangId} from '../../shared/i18n/jezyki.ts'
import {install} from '../../shared/i18n/tlumacz.ts'
import {KOD_CYFR} from '../../shared/konto.ts'
import {MAX_MISJI, MAX_WPADEK, RODZINA_IDS} from '../../shared/misje.ts'
import {PLOT_TRINKETS, SCENE_REACH, trinketLimit} from '../../shared/ozdoby.ts'
import {PRZEKROJE, SWIATLA_OD} from '../../shared/pasy.ts'
import {
  type Dziedzina,
  HART,
  KULIG_LUDZI,
  KULIG_MS,
  KULIG_ZA_POLE,
  ODSNIEZONE_MS,
  ZA_POLE,
  ZJAWISKA,
  type ZjawiskoId
} from '../../shared/skutki.ts'
import {EFEKTY, SCENY} from '../../shared/swiatlo.ts'
import {cenaWezla, ESTAKADA, typWezla} from '../../shared/wezly.ts'
import {
  FERRY,
  guestRoom,
  haulMs,
  haulPrice,
  MAX_STATKI,
  PORT_CUT,
  RAIL_PRICE,
  RAIL_REACH,
  RAIL_TIME,
  repairOf,
  RHYTHM,
  SHORT_TRIP,
  tripFare
} from '../../shared/zegluga.ts'
import {itemOf, nameOf, show, splitRef} from '../baza/dzialy.ts'
import {MEASURES, type MeasureId} from '../baza/miary.ts'
import {type Say, sayIn} from '../baza/slowa.ts'
import type {Ref} from '../baza/typy.ts'

// Poradniki składają się już przy wczytywaniu plików, zanim ktokolwiek zdąży podać słownik
install('en', en)

/**
 * Liczby w poradnikach biorą się z kodu gry, więc zmiana ceny w katalogu zmienia też tekst:
 *   {cena:statki/kajak}   miara rzeczy z bazy, każda z `MEASURES`
 *   {nazwa:statki/kajak}  jej nazwa w języku strony
 *   {od:sklepy/bazar}     najtańsza rzecz na półce sklepu, a {do:…} najdroższa
 *   {skutek:mroz/kawa}    co pogoda robi z zarobkiem, w procentach i ze znakiem, a {o-ile:…} bez znaku
 *   {cena:drobiazgi/znicz} to samo dla rzeczy bez strony w bazie: `drobiazgi`, `przekroje` (za pole długości) i `wezly`
 *   {max-statkow}         liczba ze spisu niżej
 */

type Value = (say: Say) => string
const count =
  (n: number): Value =>
  say =>
    say.number(n)
const zl =
  (n: number): Value =>
  say =>
    say.zl(n)
/** Część jako procent: 0.175 to 17,5 */
const percent = (part: number): Value => count(Math.round(part * 1000) / 10)
const minutes = (ms: number): Value => count(ms / 60_000)

const kayak = statekType('kajak')
const waterTram = statekType('tramwaj-wodny')

const NUMBERS: Readonly<Record<string, Value>> = {
  // Statki
  'max-statkow': count(MAX_STATKI),
  'statki-szopa': count(statkiIn('stocznia-mala').length),
  'statki-stocznia': count(statkiIn('stocznia').length),
  'statki-suwnica': count(statkiIn('stocznia-duza').length),
  'rytm-wiosel': percent(RHYTHM - 1),
  'laweta-kajak': zl(haulPrice(kayak, 400)),
  'laweta-kajak-tor': zl(haulPrice(kayak, 400, true)),
  'laweta-titanik': zl(haulPrice(statekType('titanik'), 400)),
  'laweta-najdluzej': minutes(haulMs(kayak, 1e6)),
  'laweta-stacja': count(RAIL_REACH),
  'tor-cena': percent(RAIL_PRICE),
  'tor-czas': percent(RAIL_TIME),
  'naprawa-titanika': zl(repairOf(statekType('titanik'))),
  'rejs-najblizej': count(SHORT_TRIP),
  'rejs-kajak': zl(tripFare(kayak, 100)),
  'rejs-tramwaj': zl(tripFare(waterTram, 100)),
  'rejs-kajak-daleko': zl(tripFare(kayak, 300)),
  'rejs-tramwaj-daleko': zl(tripFare(waterTram, 300)),
  'rejs-tramwaj-komplet': zl(tripFare(waterTram, 300) * guestRoom(waterTram)),
  'prom-dodatek': percent(FERRY - 1),
  'port-bierze': percent(1 - PORT_CUT),

  // Misje
  'rodziny-misji': count(RODZINA_IDS.length),
  'max-misji': count(MAX_MISJI),
  'max-wpadek': count(MAX_WPADEK),

  // Pogoda
  'plug-pole': zl(ZA_POLE),
  'plug-trzyma': minutes(ODSNIEZONE_MS),
  'kulig-ludzi': count(KULIG_LUDZI),
  'kulig-pole': count(KULIG_ZA_POLE),
  'kulig-przerwa': minutes(KULIG_MS),
  hart: count(HART),

  // Światła, tabliczki i banery
  'drobiazgi-na-dzialce': count(PLOT_TRINKETS),
  'drobiazgi-na-start': count(trinketLimit(1)),
  'drobiazgi-co-poziom': count(trinketLimit(2) - trinketLimit(1)),
  odkup: percent(REFUND),
  'efekty-swiatla': count(Object.keys(EFEKTY).length),
  'sceny-swiatla': count(Object.keys(SCENY).length),
  'scena-zasieg': count(SCENE_REACH),
  'baner-cena': say => {
    const all = WALUTY.map(w => kwotaTekstem(CENY.baner[w], w, language(say.lang).locale))
    return `${all.slice(0, -1).join(', ')} ${say({en: 'or', pl: 'albo'})} ${all.at(-1)}`
  },
  'baner-nosniki': count(TABLICE.length),
  'baner-miesiecy': count(MIESIECY_MAX),
  'baner-czeka': count(GRAFIKA_CZEKA_DNI),

  // Mapa i konto
  'swiat-szerokosc': count(2 * LIMIT),
  'kod-cyfr': count(KOD_CYFR),

  // Drogi
  'swiatla-od': count(SWIATLA_OD),
  'estakada-od': count(ESTAKADA.min),
  'estakada-do': count(ESTAKADA.max)
}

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
      if (value !== undefined) return value
      errors.push(`nie ma liczby ${hole}`)
    } catch (error) {
      errors.push(`${hole}: ${(error as Error).message}`)
    }
    return hole
  })
  return {text: out, errors}
}

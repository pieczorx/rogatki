import {SHELVES, ITEMS} from '../../shared/catalog/rzeczy.ts'
import {statekType, statkiIn} from '../../shared/catalog/statki.ts'
import {garment} from '../../shared/catalog/ubrania.ts'
import en from '../../shared/i18n/en/index.ts'
import type {LangId} from '../../shared/i18n/jezyki.ts'
import {install} from '../../shared/i18n/tlumacz.ts'
import {MAX_MISJI, MAX_WPADEK, RODZINA_IDS} from '../../shared/misje.ts'
import {type Dziedzina, KULIG_LUDZI, KULIG_ZA_POLE, ODSNIEZONE_MS, ZA_POLE, ZJAWISKA, type ZjawiskoId} from '../../shared/skutki.ts'
import {
  FERRY,
  guestRoom,
  haulMs,
  haulPrice,
  MAX_STATKI,
  PORT_CUT,
  RAIL_REACH,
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
 *   {skutek:mroz/kawa}    co pogoda robi z zarobkiem, w procentach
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
  'kulig-pole': count(KULIG_ZA_POLE)
}

/** Ceny tego, co stoi na półce sklepu albo na pochylni stoczni */
function shelf(building: string): number[] {
  const things = (SHELVES[building] ?? []).flatMap(id => ITEMS.get(id)?.price ?? garment(id)?.price ?? [])
  return [...things, ...statkiIn(building).map(s => s.price)]
}

/** Co pogoda robi z zarobkiem albo zużyciem, na przykład `mroz/kawa`: „+35%” */
function effect(say: Say, ref: string): string | undefined {
  const [weather, on] = ref.split('/') as [ZjawiskoId, Dziedzina]
  const by = (ZJAWISKA[weather]?.skutki as Partial<Record<Dziedzina, number>> | undefined)?.[on]
  return by === undefined ? undefined : `${by < 1 ? '−' : '+'}${say.number(Math.round(Math.abs(by - 1) * 100))}%`
}

function valueOf(say: Say, what: string, ref: string | undefined): string | undefined {
  if (!ref) return NUMBERS[what]?.(say)
  if (what === 'skutek') return effect(say, ref)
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
  const out = text.replace(/\{([a-z][a-z0-9_-]*)(?::([\w/-]+))?\}/g, (hole, what: string, ref?: string) => {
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

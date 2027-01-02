import {countDirs, distance, tileOf} from '../../shared/geo.ts'
import {msg} from '../../shared/i18n/tlumacz.ts'
import {przystankiKursu} from '../../shared/linia.ts'
import {poseAt} from '../../shared/motion.ts'
import type {Game} from '../game.ts'
import type {Station, Train} from '../types.ts'
import {ktoZagradza, tlumacz} from './postoj.ts'
import {specOf} from './trains.ts'

/**
 * Odstępy na linii. Kto dogonił poprzednika, ten jedzie pusty, bo tamten właśnie zabrał wszystkich. Dlatego drugi czeka chwilę na
 * przystanku, aż tamten odjedzie. Zamiast patrzeć co takt, gdzie kto jest, przystanek pamięta ostatnie odjazdy: z nich wiadomo,
 * ile trwa okrążenie i ile pojazdów jeździ linią.
 */

/** Taka część równego odstępu wystarcza. Gdyby żądać całego, każdy czekałby na każdego i okrążenie trwałoby coraz dłużej. */
const CZESC = 0.75
/** Najdłużej tyle stoi się na jednym przystanku ponad zwykły postój */
export const NAJDLUZEJ_MS = 20_000
/** Krócej nie warto otwierać drzwi drugi raz */
const NAJKROCEJ_MS = 2000
/** Zanim wiadomo, ile trwa okrążenie, wystarczy nie jechać zderzak w zderzak */
const NA_POCZATEK_MS = 10_000
/** Tyle ostatnich odjazdów pamięta jeden przystanek w jedną stronę: dwa okrążenia dużej linii */
const PAMIEC = 24
/** Komu zostało tyle wolnych miejsc albo mniej, ten nie ma po co czekać */
const PRAWIE_PELNY = 0.1
/** Kto ma do tego peronu mniej niż tyle pól, ten zaraz będzie chciał na niego wjechać */
const NADJEZDZA = 14
/** Tak blisko za tyłem stoi auto, któremu pojazd zagradza ulicę */
const ZA_TYLEM = 3
/** Co tyle sprawdza się, czy można już jechać */
const CO_MS = 700

interface Odjazd {
  t: Train
  kiedy: number
}
const odjazdy = new WeakMap<Station, Map<string, Odjazd[]>>()
/** Kto ostatnio utknął za tym pojazdem i kiedy to było */
const zagradza = new WeakMap<Train, number>()

/** Towar na rampie czeka i się nie obraża, więc odstępów pilnują tylko ci, którzy wożą ludzi */
const pilnuje = (t: Train): boolean => t.driver?.kind === 'maszynista' && t.stops.length > 1 && t.layer !== 'woda' && specOf(t).seats > 0

const kluczOf = (t: Train): string => `${t.owner} ${t.stops[t.next]} ${przystankiKursu(t)}`

/** Ruszył z przystanku na następny */
export function zapiszOdjazd(g: Game, t: Train, s: Station): void {
  if (!pilnuje(t)) return
  let tu = odjazdy.get(s)
  if (!tu) odjazdy.set(s, (tu = new Map()))
  const key = kluczOf(t)
  const lista = tu.get(key) ?? []
  // Nowy kurs to nowy klucz, a dawnych nikt już nie przeczyta
  tu.delete(key)
  tu.set(key, [...lista.slice(1 - PAMIEC), {t, kiedy: g.time}])
  for (const old of tu.keys()) if (tu.size > PAMIEC) tu.delete(old)
}

/** Ktoś inny stoi, bo ten pojazd zagradza mu drogę */
export const utknalZa = (g: Game, foe: Train): void => void zagradza.set(foe, g.time)

/** Ile powinno minąć od odjazdu poprzednika */
function odstep(lista: readonly Odjazd[], t: Train, teraz: number): number {
  const moje = lista.flatMap((o, i) => (o.t === t ? [i] : []))
  const ostatni = moje.at(-1)
  if (ostatni === undefined) return NA_POCZATEK_MS
  const byl = lista[ostatni]!.kiedy
  // Jedno okrążenie mogło się przeciągnąć przez korek albo naprawę, dlatego liczy się krótsze z dwóch
  const przedtem = moje.length > 1 ? byl - lista[moje.at(-2)!]!.kiedy : Infinity
  const pojazdow = new Set(lista.slice(ostatni + 1).map(o => o.t)).size + 1
  return (Math.min(teraz - byl, przedtem) / pojazdow) * CZESC
}

/** Czy ktoś stoi na szlaku właśnie dlatego, że ten pojazd nie odjeżdża */
export function blokuje(g: Game, t: Train): boolean {
  for (const o of g.track.waiting) if (o !== t && g.track.trip(o).wait?.by === t) return true
  return false
}

/** Czy ktoś stoi albo zaraz stanie przez to, że ten pojazd nie odjeżdża: na torze, na ulicy albo na przejeździe */
function komusZawadza(g: Game, t: Train): boolean {
  if (blokuje(g, t) || g.time - (zagradza.get(t) ?? -Infinity) < 2 * CO_MS) return true
  const w = g.world
  for (const key of t.layer === 'bus' ? [] : g.track.under(t)) {
    const {x, y} = tileOf(key)
    // Przejazd i skrzyżowanie pod wagonami znaczą, że stoją przez niego auta i piesi
    if (t.layer === 'rail' ? w.crossings.has(key) : countDirs(w.road(x, y)) > 2 && !w.pasy(x, y)) return true
    for (const {t: o} of g.track.zamiary.get(key) ?? []) {
      const droga = o === t ? null : g.track.przed(o)
      if (droga && o.motion.v > 0 && droga.keys.indexOf(key, droga.od) - droga.od < NADJEZDZA) return true
    }
  }
  if (t.layer === 'rail') return false
  const tyl = poseAt(t.motion, specOf(t).length)
  for (const a of w.autos.values())
    if (a.driver !== null && Math.abs((a.z ?? 0) - (tyl.z ?? 0)) < 0.5 && distance(a.x, a.y, tyl.x, tyl.y) < ZA_TYLEM) return true
  return false
}

/**
 * Maszynista jest gotów do odjazdu z przystanku `trip.postoj`. True, gdy ma jeszcze poczekać. Raz puszczony nie czeka drugi raz,
 * a gdy komukolwiek zawadza, jedzie od razu: równe odstępy to wygoda, a zator to kłopot wszystkich.
 */
export function trzymaOdstep(g: Game, t: Train): boolean {
  const trip = g.track.trip(t)
  const {postoj} = trip
  if (!postoj) return false
  trip.postoj = null
  if (!pilnuje(t) || trip.yields) return false
  const przed = odjazdy.get(postoj.s)?.get(kluczOf(t))
  const ostatni = przed?.at(-1)
  if (!ostatni || ostatni.t === t || !g.world.trains.has(ostatni.t.id)) return false
  const teraz = g.time
  const doKiedy = postoj.do ?? Math.min(teraz + NAJDLUZEJ_MS, ostatni.kiedy + odstep(przed!, t, teraz))
  if (doKiedy <= teraz || (postoj.do === null && doKiedy - teraz < NAJKROCEJ_MS)) return false
  const {seats} = specOf(t)
  if (seats - t.groups.reduce((sum, one) => sum + one.count, 0) <= seats * PRAWIE_PELNY || komusZawadza(g, t)) return false
  trip.postoj = {s: postoj.s, do: doKiedy}
  t.waitUntil = Math.max(t.waitUntil, Math.min(doKiedy, teraz + CO_MS))
  const {s} = postoj
  tlumacz(g, t, {
    text: msg('Czeka chwilę, żeby nie jechać zaraz za: {drugi}.', {drugi: ostatni.t.name}),
    x: s.x,
    y: s.y,
    drugi: ktoZagradza(g, t, ostatni.t)
  })
  return true
}

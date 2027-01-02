import {type BridgeType, bridgeType, DECK, deckAt, isSolid, type Placed} from './catalog/mosty.ts'
import type {StatekType} from './catalog/statki.ts'
import {clamp, stepLength} from './geo.ts'
import {type Msg, msg, type Said} from './i18n/tlumacz.ts'
import {PERSON_TALL} from './skala.ts'
import {airOf, BURTA, headOf, needsLift, SCRAPE, WATERLINE} from './zegluga.ts'
import {leafOf, opens} from './zwodzone.ts'

/**
 * Czy statek zmieści się pod mostem, a jak nie, to czego brakuje: wysokości czy szerokości. Jedna odpowiedź dla kapitana,
 * mapy, stoczni i kart z mostami, więc przed zakupem widać te same liczby, które potem liczy serwer.
 */

/** Co ile pól sprawdza się pomost od brzegu do brzegu */
const KROK = 0.05

/** Ile pól kadłuba musi się zmieścić między podporami */
export const burtaOf = (type: StatekType): number => type.width * BURTA

/** Wysokość w metrach, licząc człowieka za metr siedemdziesiąt pięć; tym samym mierzy się statki i mosty */
export const wMetrach = (pola: number): number => (pola / PERSON_TALL) * 1.75

/** Ile miejsca jest pod pomostem w punkcie `at`; 0 = stoi tu na dnie */
const podPomostem = (type: BridgeType, n: number, at: number): number =>
  isSolid(type, n, at) ? 0 : deckAt(type, n, clamp(at, 0, n - 1), DECK, DECK) - WATERLINE

/** Najszersza przerwa między podporami, nad którą pomost wisi co najmniej `wysoko` nad wodą */
function przerwa(type: BridgeType, b: Pick<Placed, 'dir' | 'n'>, wysoko: number): number {
  let [best, run] = [0, 0]
  const ile = Math.round(b.n / KROK)
  for (let i = 0; i < ile; i++) {
    const jest = podPomostem(type, b.n, -0.5 + (i + 0.5) * KROK)
    run = jest > 0 && jest >= wysoko ? run + 1 : 0
    best = Math.max(best, run)
  }
  return best * KROK * stepLength(b.dir)
}

/** Przejście dla statków w moście tego rodzaju: najwyższe miejsce i najszersza przerwa między podporami, w polach */
export interface Przejscie {
  wysoko: number
  szeroko: number
  /** Podnosi się, więc wysokość się nie liczy; `wysoko` mówi, co przejdzie bez podnoszenia */
  otwiera: boolean
}

export function przejscieW(type: BridgeType, n: number, dir: Placed['dir'] = 0): Przejscie {
  if (opens(type.id)) {
    const {half, low} = leafOf(type, n)
    return {wysoko: low - WATERLINE, szeroko: half * 2, otwiera: true}
  }
  let wysoko = 0
  for (let at = -0.5; at <= n - 0.5; at += KROK * 2) wysoko = Math.max(wysoko, podPomostem(type, n, at))
  return {wysoko, szeroko: przerwa(type, {dir, n}, 0), otwiera: false}
}

/** Czego brakuje: ile jest i ile statek potrzebuje, w polach */
export interface Ciasno {
  co: 'nisko' | 'wasko'
  ma: number
  chce: number
}

/** Dlaczego statek nie zmieści się pod mostem; null = zmieści się albo most się przed nim podniesie. `luz` to woda, którą kapitan chce mieć po bokach. */
export function ciasnoPod(type: StatekType, b: Placed, luz = 0): Ciasno | null {
  if (needsLift(type, b)) return null
  const most = bridgeType(b.type)
  const chce = burtaOf(type) + luz * 2
  const air = airOf(type) - SCRAPE
  if (opens(b.type)) {
    const {half, low} = leafOf(most, b.n)
    const przejdzie = headOf(type) <= low - WATERLINE ? half * 2 : 0
    return Math.max(przejdzie, przerwa(most, b, air)) >= burtaOf(type) ? null : {co: 'wasko', ma: half * 2, chce: burtaOf(type)}
  }
  const zmiesci = (wysoko: number): boolean => przerwa(most, b, wysoko) >= chce - 1e-6
  if (zmiesci(air)) return null
  const szeroko = przerwa(most, b, 0)
  if (szeroko < chce - 1e-6) return {co: 'wasko', ma: szeroko, chce}
  // Pod wygiętym mostem liczy się wysokość na całą szerokość kadłuba, a nie sam szczyt łuku
  let [ma, za] = [0, air]
  for (let i = 0; i < 12; i++) {
    const h = (ma + za) / 2
    if (zmiesci(h)) ma = h
    else za = h
  }
  return {co: 'nisko', ma, chce: airOf(type)}
}

export const przeplyniePod = (type: StatekType, b: Placed): boolean => ciasnoPod(type, b) === null

// --- Liczby dla gracza ---

const dziesiate = (n: number, w: 'ceil' | 'floor'): number => Math[w](n * 10 + (w === 'ceil' ? -1e-6 : 1e-6)) / 10
/** Przejście zaokrągla się w dół, a statek w górę, żeby nigdy nie wyszło, że 2 pola nie mieszczą się w 2 polach */
const wPolach = (n: number, w: 'ceil' | 'floor'): Said => {
  const ile = dziesiate(n, w)
  return Number.isInteger(ile) ? msg('{n} {n|pole|pola|pól}', {n: ile}) : msg('{n} pola', {n: ile})
}
export const szerokoscStatku = (type: StatekType): Msg => wPolach(burtaOf(type), 'ceil')
export const szerokoscPrzejscia = (szeroko: number): Msg => wPolach(szeroko, 'floor')

/** Ile jest i ile trzeba, gotowe do wstawienia w zdanie */
export const liczbyCiasno = ({co, ma, chce}: Ciasno): {a: Said; b: Said} =>
  co === 'wasko'
    ? {a: wPolach(ma, 'floor'), b: wPolach(chce, 'ceil')}
    : {a: msg('{n} m', {n: dziesiate(wMetrach(ma + 1e-3), 'floor')}), b: msg('{n} m', {n: dziesiate(wMetrach(chce), 'ceil')})}

/** To samo całym zdaniem, z nazwą mostu, którego dotyczy */
export function zdanieCiasno(b: Placed, c: Ciasno): Msg {
  const p = {most: msg(bridgeType(b.type).name), ...liczbyCiasno(c)}
  return c.co === 'wasko'
    ? msg('Za wąski most: {most} ma przejście na {a}, a ten statek potrzebuje {b}.', p)
    : msg('Za niski most: {most} wisi {a} nad wodą, a ten statek ma {b}.', p)
}

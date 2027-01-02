import {stopTypeOf} from '../../shared/catalog/przystanki.ts'
import {clamp, distance, DX, DY, type Point} from '../../shared/geo.ts'
import {tylkoTowar} from '../../shared/kolejka.ts'
import {celZa, obieg} from '../../shared/kursy.ts'
import {tileAt} from '../../shared/motion.ts'
import type {TrainStatus} from '../../shared/protocol.ts'
import type {Layer} from '../../shared/rail.ts'
import {przerzedz, torOf} from '../../shared/rejs.ts'
import {RIDE_FEE} from '../../shared/semafory.ts'
import type {Game} from '../game.ts'
import type {Statek, Station, Train} from '../types.ts'
import {ulicePrzed} from './autobusy.ts'
import {zapiszOdjazd} from './odstepy.ts'
import {ruchOf} from './ruchwodny.ts'
import {afloat} from './statki.ts'
import {specOf} from './trains.ts'

/**
 * Rozkład jazdy, którego nikt nie pisał. Każdy odjazd i przyjazd uczy grę, ile naprawdę trwa odcinek razem z zakrętami,
 * mijankami i światłami, a z tego i z miejsca, w którym pojazd teraz jest, wynika, kiedy stanie na każdym przystanku kursu.
 */

/** Droga z przystanku na następny, taka jaka była ostatnio */
interface Odcinek {
  /** Sekundy jazdy; null, dopóki nikt jej nie skończył */
  s: number | null
  /** Z jaką prędkością umie jechać ten, kto to zmierzył */
  speed: number
  /** Pola liczone tak jak na bilecie */
  pola: number
  /** Kreska na mapę: kolejne x i y */
  szkic: number[]
  kiedy: number
}

interface Dziennik {
  stoi: {id: number; od: number} | null
  ruszyl: {id: number; od: number} | null
  /** Ile sekund stoi zwykle na przystanku */
  postoje: Map<number, number>
  /** Po której stronie przystanku staje, gdy jedzie dalej na ten drugi */
  strony: Map<string, 0 | 1>
  /** Ile przejazdów dało się porównać ze zwykłym czasem i jaka ich część zmieściła się w nim, 0-1 */
  jazd: number
  oCzasie: number
}

const odcinki = new WeakMap<Station, Map<number, Odcinek>>()
const dzienniki = new WeakMap<Train, Dziennik>()

/** Nowy pomiar waży tyle, żeby korek zniknął z rozkładu po kilku kursach */
const NOWY = 0.4
/** Dłużej nikt nie jedzie między przystankami: w tym czasie stał w korku albo leżał na boku */
const NAJDLUZEJ_S = 1800
const SZKIC_MS = 10 * 60_000
/** Spóźnia się, kto jedzie o jedną piątą dłużej niż zwykle i do tego o parę sekund */
const SPOZNIA_SIE = 1.2
const SPOZNIA_SIE_S = 4

const dziennikOf = (t: Train): Dziennik => {
  let d = dzienniki.get(t)
  if (!d) dzienniki.set(t, (d = {stoi: null, ruszyl: null, postoje: new Map(), strony: new Map(), jazd: 0, oCzasie: 1}))
  return d
}
const uczSie = (old: number | null | undefined, now: number): number => (old == null ? now : old + (now - old) * NOWY)

/** Stanął na przystanku. Kurs wskazuje już następny. */
export function przyjechal(g: Game, t: Train, s: Station, strona: 0 | 1): void {
  const d = dziennikOf(t)
  const z = d.ruszyl && odcinki.get(g.world.stations.get(d.ruszyl.id) ?? s)?.get(s.id)
  const ile = d.ruszyl ? (g.time - d.ruszyl.od) / 1000 : 0
  if (z && ile > 0 && ile < NAJDLUZEJ_S) {
    if (z.s !== null) {
      d.jazd++
      d.oCzasie += (Number(ile <= z.s * SPOZNIA_SIE + SPOZNIA_SIE_S) - d.oCzasie) * Math.max(1 / d.jazd, 0.1)
    }
    z.s = uczSie(z.s, ile)
    z.speed = specOf(t).speed
  }
  d.ruszyl = null
  d.stoi = {id: s.id, od: g.time}
  const dalej = t.stops[t.next]
  if (dalej !== undefined) d.strony.set(`${s.id} ${dalej}`, strona)
}

/** Ruszył z przystanku na następny */
export function odjechal(g: Game, t: Train, s: Station): void {
  const d = dziennikOf(t)
  if (d.stoi?.id === s.id) d.postoje.set(s.id, uczSie(d.postoje.get(s.id), (g.time - d.stoi.od) / 1000))
  d.stoi = null
  d.ruszyl = {id: s.id, od: g.time}
  zapiszOdjazd(g, t, s)
  const cel = t.stops[t.next]
  if (t.driver?.kind !== 'maszynista' || cel === undefined || cel === s.id) return
  let znane = odcinki.get(s)
  if (!znane) odcinki.set(s, (znane = new Map()))
  const old = znane.get(cel)
  if (old && g.time - old.kiedy < SZKIC_MS) return
  const pola = drogaPrzed(g, t)
  if (pola.length < 2) return
  const szkic = przerzedz(pola, 1).flatMap(p => [Math.round(p.x), Math.round(p.y)])
  const bilet = t.layer === 'woda' ? distance(s.x, s.y, pola.at(-1)!.x, pola.at(-1)!.y) : pola.length - 1
  znane.set(cel, {s: old?.s ?? null, speed: old?.speed ?? specOf(t).speed, pola: bilet, szkic, kiedy: g.time})
}

/** Pola od czoła pojazdu do przystanku, do którego właśnie ruszył */
function drogaPrzed(g: Game, t: Train): Point[] {
  if (t.layer === 'woda') {
    const rejs = ruchOf(g).kursy.get(g.world.promy.get(t.id)?.id ?? -1)?.rejs
    return rejs ? torOf(rejs.tor).punkty() : []
  }
  if (t.layer === 'bus') return ulicePrzed(g, t)
  const m = t.motion
  let at = tileAt(m, m.seg)
  const out = [at]
  for (const d of [...m.dirs.slice(m.seg), ...t.route]) out.push((at = {x: at.x + DX[d], y: at.y + DY[d]}))
  return out
}

// --- Rozkład ---

/** Tyle z najwyższej prędkości zostaje średnio, zanim ktoś tędy przejechał i zmierzył */
const SREDNIO: Record<Layer, number> = {rail: 0.8, tram: 0.6, bus: 0.6, woda: 0.8}
/** Ruszanie i hamowanie */
const ROZPED_S = 4
const POSTOJ_S = 6
/** Tyle razy droga jest dłuższa od prostej kreski */
const KRETO = 1.12

export function czasJazdy(t: Train, a: Station, b: Station): number {
  const speed = Math.max(1, specOf(t).speed)
  const o = odcinki.get(a)?.get(b.id)
  if (o?.s != null) return o.s * clamp(o.speed / speed, 0.6, 1.6)
  return (o?.pola ?? distance(a.x, a.y, b.x, b.y) * KRETO) / (speed * SREDNIO[t.layer]) + ROZPED_S
}

/** Ile kosztuje ten odcinek w cudzym pojeździe */
export function zaBilet(t: Train, a: Station, b: Station): number {
  const prosto = distance(a.x, a.y, b.x, b.y)
  if (t.layer === 'woda') return Math.round(prosto * RIDE_FEE)
  return (odcinki.get(a)?.get(b.id)?.pola ?? prosto * KRETO) * RIDE_FEE
}

/** Ile pól ma ten odcinek i którędy biegnie; undefined, gdy nikt go jeszcze nie przejechał */
export function znanyOdcinek(a: Station, b: Station): {pola: number; szkic: readonly number[]} | undefined {
  const o = odcinki.get(a)?.get(b.id)
  return o?.s == null ? undefined : o
}

/** Jaka część ostatnich przejazdów tego pojazdu była o czasie; null, gdy jeszcze nie ma z czego liczyć */
export function punktualnoscOf(t: Train): number | null {
  const d = dzienniki.get(t)
  return d && d.jazd >= 3 ? d.oCzasie : null
}

export const szkicOdcinka = (a: Station, b: Station): readonly number[] | undefined => odcinki.get(a)?.get(b.id)?.szkic

/** Po której stronie przystanku stanie, gdy pojedzie stąd na `dalej`; undefined, gdy jeszcze tu nie był */
export const ktoraStrona = (t: Train, s: Station, dalej: Station): 0 | 1 | undefined => dzienniki.get(t)?.strony.get(`${s.id} ${dalej.id}`)

/** Jeden pojazd z maszynistą: kiedy będzie na każdym przystanku swojego obiegu. Sekundy liczą się od `Rozklad.czas`. */
export interface Bieg {
  t: Train
  statek: Statek | null
  /** Od przystanku, na którym stoi, a w drodze od tego, do którego jedzie */
  stops: Station[]
  /** Numery przystanków w `Rozklad.przystanki`; -1 = tu się nie wsiada */
  nr: Int32Array
  przyjazd: Float64Array
  odjazd: Float64Array
  /** Po tylu sekundach będzie znowu w tym samym miejscu */
  okres: number
  /** O ile postojów `stops[0]` jest za obecnym celem kursu: -1 = właśnie na nim stoi */
  od: -1 | 0
}

export interface Rozklad {
  czas: number
  biegi: Bieg[]
  przystanki: Station[]
  nr: Map<number, number>
}

const NIE_JEDZIE: ReadonlySet<TrainStatus> = new Set<TrainStatus>([
  'brak-trasy',
  'brak-pradu',
  'bocznica',
  'zderzenie',
  'wykolejony',
  'garaz'
])
/** Tyle razy dłużej niż zwykle: taki pojazd utknął i lepiej na niego nie czekać */
const UTKNAL = 4
const UTKNAL_S = 300

/** Czy tym pojazdem da się teraz dokądś dojechać jako pasażer */
export const zabiera = (g: Game, t: Train): boolean =>
  t.driver?.kind === 'maszynista' && t.stops.length > 1 && specOf(t).seats > 0 && !NIE_JEDZIE.has(t.status) && g.isActive(t.owner)

function bieg(g: Game, t: Train): Omit<Bieg, 'nr'> | null {
  const {stations} = g.world
  const statek = t.layer === 'woda' ? (g.world.promy.get(t.id) ?? null) : null
  if (t.layer === 'woda' && (!statek || !afloat(statek))) return null
  const d = dziennikOf(t)
  const n = obieg(t.stops.length, t.tryb).length
  const tu = t.stops[celZa(t, -1).next]
  const od = t.motion.v === 0 && d.stoi !== null && d.stoi.id === tu ? -1 : 0
  const stops: Station[] = []
  for (let i = 0; i < n; i++) {
    const s = stations.get(t.stops[celZa(t, od + i).next]!)
    // Zburzony przystanek wypadnie z kursu przy najbliższym odjeździe
    if (!s) return null
    stops.push(s)
  }
  const postoj = (s: Station): number => d.postoje.get(s.id) ?? POSTOJ_S
  const przyjazd = new Float64Array(n)
  const odjazd = new Float64Array(n)
  const a = stops[0]!
  if (od) {
    const stoi = (g.time - d.stoi!.od) / 1000
    przyjazd[0] = -stoi
    odjazd[0] = Math.max(1, (t.waitUntil - g.time) / 1000, postoj(a) - stoi)
    if (stoi > UTKNAL_S) return null
  } else {
    const {x, y} = g.trainSpot(t)
    const z = d.ruszyl && stations.get(d.ruszyl.id)
    const najmniej = distance(x, y, a.x + 0.5, a.y + 0.5) / Math.max(1, specOf(t).speed)
    const jedzie = z ? (g.time - d.ruszyl!.od) / 1000 : 0
    const cale = z ? czasJazdy(t, z, a) : (najmniej * KRETO) / SREDNIO[t.layer] + ROZPED_S / 2
    if (jedzie > Math.max(UTKNAL_S, cale * UTKNAL)) return null
    przyjazd[0] = Math.max(najmniej, cale - jedzie)
    odjazd[0] = przyjazd[0]! + postoj(a)
  }
  for (let i = 1; i < n; i++) {
    przyjazd[i] = odjazd[i - 1]! + czasJazdy(t, stops[i - 1]!, stops[i]!)
    odjazd[i] = przyjazd[i]! + postoj(stops[i]!)
  }
  const okres = Math.max(1, odjazd[n - 1]! + czasJazdy(t, stops[n - 1]!, a) + postoj(a) - odjazd[0]!)
  return {t, statek, stops, przyjazd, odjazd, okres, od}
}

/** Przestawia bieg policzony później niż cały rozkład na jego zegar */
function wRozkladzie(g: Game, r: Rozklad, t: Train, numer: (s: Station) => number): Bieg | null {
  const b = bieg(g, t)
  if (!b) return null
  const minelo = (g.time - r.czas) / 1000
  if (minelo) for (const czasy of [b.przyjazd, b.odjazd]) for (let k = 0; k < czasy.length; k++) czasy[k]! += minelo
  return {...b, nr: Int32Array.from(b.stops, numer)}
}

/** Ten jeden pojazd dokładnie z tej chwili: kto w nim siedzi, nie może patrzeć na rozkład sprzed kilku sekund */
export const biegTeraz = (g: Game, r: Rozklad, t: Train): Bieg | null =>
  zabiera(g, t) ? wRozkladzie(g, r, t, s => r.nr.get(s.id) ?? -1) : null

const rozklady = new WeakMap<Game, Rozklad>()
/** Tyle jeden rozkład służy wszystkim, którzy w tym czasie pytają o drogę */
const SWIEZY_MS = 4000
const PORCJA = 40

export function* rozkladOf(g: Game): Generator<void, Rozklad> {
  const old = rozklady.get(g)
  if (old && g.time - old.czas < SWIEZY_MS) return old
  // Cały spis powstaje z jednej chwili, choćby liczył się kilka taktów
  const pojazdy = [...g.world.pojazdy()].filter(t => zabiera(g, t))
  const out: Rozklad = {czas: g.time, biegi: [], przystanki: [], nr: new Map()}
  const numer = (s: Station): number => {
    if (tylkoTowar(stopTypeOf(s))) return -1
    let nr = out.nr.get(s.id)
    if (nr === undefined) out.nr.set(s.id, (nr = out.przystanki.push(s) - 1))
    return nr
  }
  for (const [i, t] of pojazdy.entries()) {
    if (i % PORCJA === PORCJA - 1) yield
    const b = wRozkladzie(g, out, t, numer)
    if (b) out.biegi.push(b)
  }
  rozklady.set(g, out)
  return out
}

import {PLOT} from './balance.ts'
import {buildingType, wartoscOf} from './catalog/buildings.ts'
import {wiaduktType} from './catalog/wiadukty.ts'
import {clamp, type Point, tileKey, tileOf} from './geo.ts'
import {cellsOf} from './obrys.ts'
import {type Msg, msg} from './i18n/tlumacz.ts'
import {hash} from './random.ts'
import {kierunekSciezki} from './rail.ts'
import {type Grunt, polaWiaduktu, type PoleWiaduktu, type Wiadukt} from './wiadukty.ts'
import {isBuildable, type Terrain, type WorldGen} from './worldgen.ts'

const DAY = 24 * 60 * 60 * 1000
/** Tyle ważny jest akt własności. Potem działka sama wraca na sprzedaż, dopóki ktoś jej nie przedłuży albo nie kupi. */
export const DEED_MS = 30 * DAY
/** Przedłużać wolno dopiero pod koniec, żeby nikt nie zajął ziemi na rok z góry */
export const RENEW_MS = 7 * DAY
const RENEW_SHARE = 0.2
export const MAX_ASK = 100_000_000

/** Działka, która ma właściciela. Czego tu nie ma, to ziemia gminy: zawsze na sprzedaż po cenie z ziarna świata. */
export interface ParcelInfo {
  plot: number
  owner: number
  ownerName: string
  ownerCountry?: string
  /** Do kiedy ważny jest akt */
  until: number
  /** Null = nie na sprzedaż. Działki spięte jednym budynkiem mają wspólną cenę za całość. */
  price: number | null
}

/** Budynek na tyle, na ile obchodzi on wycenę ziemi */
export interface Standing {
  id: number
  type: string
  x: number
  y: number
  turn?: number
  owner?: number | null
}

/** Kto komu pozwala ruszać swoje rzeczy. Świat bez tej metody zna tylko własne. */
export interface Zgody {
  zgoda?(owner: number, who: number): boolean
}

/** Czy `me` może ruszać rzeczy tej osoby: własne zawsze, cudze tylko za jej zgodą */
export const moze = (view: Zgody, me: number, owner: number | null | undefined): boolean =>
  !!owner && (owner === me || view.zgoda?.(owner, me) === true)

/** To, co wycena musi wiedzieć o świecie. Serwer i klient podają to ze swoich danych. */
export interface LandView extends Zgody {
  readonly gen: WorldGen
  kind(x: number, y: number): Terrain
  road(x: number, y: number): number
  parcel(plot: number): {owner: number; price: number | null} | undefined
  /** Budynki, które choć jednym polem stoją na działce */
  buildingsOn(plot: number): Iterable<Standing>
}

export const plotAt = (x: number, y: number): number => tileKey(Math.floor(x / PLOT), Math.floor(y / PLOT))
/** Pole, na którym zaczyna się działka */
export const plotCorner = (plot: number): Point => {
  const p = tileOf(plot)
  return {x: p.x * PLOT, y: p.y * PLOT}
}

/** Działki, na których stoi budynek */
export function plotsUnder(b: {type: string; x: number; y: number; turn?: number}): number[] {
  const type = buildingType(b.type)
  if (type.size === 1) return [plotAt(b.x, b.y)]
  return [...new Set(cellsOf(type, b.turn).map(c => plotAt(b.x + c.x, b.y + c.y)))]
}

const known = new WeakMap<WorldGen, Map<number, number>>()

/** Cena gołej ziemi: losowa stawka za pole z ziarna świata i położenia, a przy rynku wsi kilka razy drożej */
export function landPrice(gen: WorldGen, plot: number): number {
  let prices = known.get(gen)
  if (!prices) known.set(gen, (prices = new Map()))
  const cached = prices.get(plot)
  if (cached !== undefined) return cached
  const {x, y} = plotCorner(plot)
  // Okolica ma swoją stawkę, a każda działka trochę własnego szczęścia
  const area = hash(Math.floor(x / 24), Math.floor(y / 24), gen.seed ^ 0x6d1) % 1000
  const own = hash(x, y, gen.seed ^ 0x2c9) % 1000
  const rate = 2 + (area / 1000) * 3 + (own / 1000) * 2
  const village = gen.nearestVillage(x + PLOT / 2, y + PLOT / 2, 1)
  const far = village ? Math.hypot(village.x - x - PLOT / 2, village.y - y - PLOT / 2) : 99
  const price = Math.round((rate * PLOT * PLOT * (1 + 2.5 * Math.exp(-((far / 9) ** 2)))) / 5) * 5
  if (prices.size > 50_000) prices.clear()
  prices.set(plot, price)
  return price
}

/**
 * Działki, które sprzedają się razem, bo spina je wspólny budynek, i ile są warte z tym, co na nich stoi. Dom, który
 * ktoś postawił tu za zgodą właściciela ziemi, zostaje przy swoim właścicielu, więc nie podnosi ceny.
 */
export function estateOf(view: LandView, plot: number): {plots: number[]; value: number} {
  const plots = [plot]
  const counted = new Set<number>()
  let value = 0
  const host = view.parcel(plot)?.owner
  for (let i = 0; i < plots.length; i++) {
    value += landPrice(view.gen, plots[i]!)
    for (const b of view.buildingsOn(plots[i]!)) {
      if (counted.has(b.id)) continue
      counted.add(b.id)
      if (!host || !b.owner || b.owner === host) value += wartoscOf(buildingType(b.type))
      for (const next of plotsUnder(b)) if (!plots.includes(next)) plots.push(next)
    }
  }
  return {plots, value}
}

/** Cena działki dzisiaj, razem z tym, co jest z nią spięte, albo null, gdy właściciel nie sprzedaje */
export function priceOf(view: LandView, plot: number): number | null {
  const p = view.parcel(plot)
  return p ? p.price : estateOf(view, plot).value
}

/** Czy do tego pola potrzebny jest akt własności. Droga, woda i skała są niczyje. */
export const needsDeed = (view: LandView, x: number, y: number): boolean => isBuildable(view.kind(x, y)) && !view.road(x, y)

/** Czy na działce jest choć jedno pole, które da się mieć na własność. Woda też, gdy coś już na niej stoi albo ktoś ma do niej akt. */
export function sellable(view: LandView, plot: number): boolean {
  if (view.parcel(plot) || builtUp(view, plot)) return true
  const o = plotCorner(plot)
  for (let i = 0; i < PLOT * PLOT; i++) if (needsDeed(view, o.x + (i % PLOT), o.y + Math.floor(i / PLOT))) return true
  return false
}

export interface LandQuote {
  /** Działki do dokupienia i co każda kosztuje; w zestawie całą cenę ma pierwsza */
  buy: {plot: number; price: number}[]
  cost: number
  /** Działka, której właściciel nie sprzedaje */
  blocked: number | null
  /** Pole, na którym plan się wykłada */
  at: number
  /** Znajomi, na których ziemi stanie część budowy: pozwolili, więc nie kupuje się jej od nich */
  hosts: number[]
}

/** Dopisuje do wyceny działkę razem z tymi, które są z nią spięte. False = właściciel nie sprzedaje. */
function addPlot(view: LandView, me: number, plot: number, out: LandQuote, seen: Set<number>, goscinnie = true): boolean {
  if (seen.has(plot)) return true
  seen.add(plot)
  const owner = view.parcel(plot)?.owner
  if (owner === me) return true
  if (owner && goscinnie && moze(view, me, owner)) {
    if (!out.hosts.includes(owner)) out.hosts.push(owner)
    return true
  }
  const price = priceOf(view, plot)
  if (price === null) return false
  out.cost += price
  for (const [i, one] of estateOf(view, plot).plots.entries()) {
    seen.add(one)
    if (view.parcel(one)?.owner !== me) out.buy.push({plot: one, price: i ? 0 : price})
  }
  return true
}

/** Które działki trzeba dokupić, żeby budować na tych polach, i za ile */
export function quoteLand(view: LandView, me: number, tiles: readonly Point[]): LandQuote {
  const out: LandQuote = {buy: [], cost: 0, blocked: null, at: 0, hosts: []}
  const seen = new Set<number>()
  for (let i = 0; i < tiles.length; i++) {
    const {x, y} = tiles[i]!
    if (!needsDeed(view, x, y)) continue
    const plot = plotAt(x, y)
    if (!addPlot(view, me, plot, out, seen)) return {...out, blocked: plot, at: i}
  }
  return out
}

/** Co planista wiaduktów musi wiedzieć o ziemi: rampa stanie tylko na takiej, którą da się mieć */
export const gruntDla =
  (view: LandView & Szyny, me: number): Grunt =>
  (x, y) => {
    const deed = needsDeed(view, x, y) ? view.parcel(plotAt(x, y)) : undefined
    return !deed || moze(view, me, deed.owner) || deed.price !== null ? 'wolna' : podTorem(view, plotAt(x, y)) ? 'pod-torem' : 'sprzedana'
  }

/**
 * Pola, pod które nowy tor potrzebuje ziemi. Gdzie jakiś tor już leży albo stoi wiadukt, którym on pobiegnie, tam ziemia
 * jest dawno kupiona, a przęsło wolno przerzucić nad cudzą działką, po której biegnie tor: inaczej jedna długa linia
 * przecięłaby świat na pół.
 */
export function gruntPodTor(view: Szyny, path: readonly Point[], nowe: readonly Wiadukt[] = []): Point[] {
  const over = new Set(
    nowe.flatMap(w => polaWiaduktu(w).slice(wiaduktType(w.type).rampa, -wiaduktType(w.type).rampa)).map(q => tileKey(q.x, q.y))
  )
  const naGorze = ({x, y}: Point, i: number): boolean => {
    const [p, d] = [view.wiadukt?.(x, y), kierunekSciezki(path, i)]
    return p !== undefined && d !== null && ((p.w.dir ^ d) & 3) === 0
  }
  return path.filter(
    (q, i) =>
      !(view.rail(q.x, q.y) || view.tram(q.x, q.y)) && !naGorze(q, i) && !(over.has(tileKey(q.x, q.y)) && podTorem(view, plotAt(q.x, q.y)))
  )
}

interface Szyny {
  rail(x: number, y: number): number
  tram(x: number, y: number): number
  wiadukt?(x: number, y: number): PoleWiaduktu | undefined
}

/**
 * Pola pod jezdnią, która wisi wysoko w powietrzu, a mimo to potrzebują ziemi. Zasada jest ta sama co pod przęsłem
 * wiaduktu: nad torem i nad działką, po której tor biegnie, przechodzi się za darmo, czyjekolwiek by były.
 */
export const gruntPodPrzeslem = <T extends Point>(view: Szyny, tiles: readonly T[]): T[] =>
  tiles.filter(q => !view.rail(q.x, q.y) && !view.tram(q.x, q.y) && !podTorem(view, plotAt(q.x, q.y)))

function podTorem(view: Szyny, plot: number): boolean {
  const o = plotCorner(plot)
  for (let i = 0; i < PLOT * PLOT; i++) {
    const [x, y] = [o.x + (i % PLOT), o.y + Math.floor(i / PLOT)]
    if (view.rail(x, y) || view.tram(x, y)) return true
  }
  return false
}

/**
 * To samo dla całych działek: pod budynek potrzebna jest każda, której dotyka, choćby stał tam na moście.
 * Kto chce działkę mieć, a nie tylko na niej budować, płaci także temu, kto pozwala mu na niej stawiać (`goscinnie`).
 */
export function quotePlots(view: LandView, me: number, plots: readonly number[], goscinnie = true): LandQuote {
  const out: LandQuote = {buy: [], cost: 0, blocked: null, at: 0, hosts: []}
  const seen = new Set<number>()
  for (const plot of plots) if (!addPlot(view, me, plot, out, seen, goscinnie)) return {...out, blocked: plot}
  return out
}

/** Na czyjej ziemi stanie budynek po dokupieniu reszty; null, gdy połowa byłaby u jednej osoby, a połowa u drugiej */
export function hostOf(view: LandView, me: number, plots: readonly number[], quote: LandQuote): number | null {
  const bought = new Set(quote.buy.map(b => b.plot))
  const [host, ...more] = new Set(plots.map(plot => (bought.has(plot) ? me : (view.parcel(plot)?.owner ?? me))))
  return more.length ? null : host!
}
export const HALF_HERE = 'Pół domu stałoby u kogoś innego. Musi się zmieścić na ziemi jednej osoby.'

/**
 * Ile działek naraz wolno mieć na danym poziomie: każdy następny daje ich trochę więcej niż poprzedni, bez końca.
 * Ziemia kupiona pod tory, drogi i stacje się nie liczy, chyba że stoi na niej budynek.
 */
export const plotLimit = (level: number): number => Math.floor(3 + 8 * (level - 1) + 0.1 * (level - 1) ** 2)

export function builtUp(view: LandView, plot: number): boolean {
  for (const _ of view.buildingsOn(plot)) return true
  return false
}

/**
 * Powód, dla którego ziemi pod tor, drogę albo przystanek nie da się dokupić. Działka kupiona razem z budynkiem liczy się
 * do limitu jak każda inna, więc bez tego przekraczałoby się go, prowadząc tory przez cudze podwórka.
 */
export function tooManyBuilt(view: LandView, quote: LandQuote, level: number, owned: () => number): Msg | null {
  const n = quote.buy.filter(({plot}) => builtUp(view, plot)).length
  const limit = plotLimit(level)
  return n && owned() + n > limit
    ? msg(
        'Trzeba by kupić {n} {n|działkę|działki|działek} z budynkami, a na poziomie {poziom} możesz mieć najwyżej {limit}. Omiń budynki.',
        {n, poziom: level, limit}
      )
    : null
}

/** Opłata za kolejne 30 dni: tylko od gołej ziemi, żeby nikogo nie karać za ładny dom */
export const renewFee = (gen: WorldGen, plots: readonly number[]): number =>
  Math.max(5, Math.round(plots.reduce((sum, plot) => sum + landPrice(gen, plot), 0) * RENEW_SHARE))

export const canRenew = (until: number, now: number): boolean => until - now <= RENEW_MS

/** Dni do końca aktu, do pokazania na ekranie */
export const daysLeft = (until: number, now: number): number => clamp(Math.ceil((until - now) / DAY), 0, 999)

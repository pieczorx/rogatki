import {PLOT} from './balance.ts'
import {clamp, type Point, tileKey, tileOf} from './geo.ts'
import {hash} from './random.ts'
import {isBuildable, Terrain, type WorldGen} from './worldgen.ts'

/** Tyle ważny jest akt własności. Potem działka sama wraca na sprzedaż, dopóki ktoś jej nie przedłuży albo nie kupi. */
export const DEED_MS = 30 * 24 * 60 * 60 * 1000

/** Działka, która ma właściciela. Czego tu nie ma, to ziemia gminy: zawsze na sprzedaż po cenie z ziarna świata. */
export interface ParcelInfo {
  plot: number
  owner: number
  ownerName: string
  /** Do kiedy ważny jest akt */
  until: number
  /** Null = nie na sprzedaż */
  price: number | null
}

/** To, co wycena musi wiedzieć o świecie. Serwer i klient podają to ze swoich danych. */
export interface LandView {
  readonly gen: WorldGen
  kind(x: number, y: number): Terrain
  road(x: number, y: number): number
  parcel(plot: number): {owner: number; price: number | null} | undefined
  /** Ile warte są budynki stojące na działce */
  builtValue(plot: number): number
}

export const plotAt = (x: number, y: number): number => tileKey(Math.floor(x / PLOT), Math.floor(y / PLOT))
/** Pole, na którym zaczyna się działka */
export const plotCorner = (plot: number): Point => {
  const p = tileOf(plot)
  return {x: p.x * PLOT, y: p.y * PLOT}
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
  const rate = 3 + (area / 1000) * 4 + (own / 1000) * 2
  const village = gen.nearestVillage(x + PLOT / 2, y + PLOT / 2, 1)
  const far = village ? Math.hypot(village.x - x - PLOT / 2, village.y - y - PLOT / 2) : 99
  const price = Math.round((rate * PLOT * PLOT * (1 + 3 * Math.exp(-((far / 9) ** 2)))) / 5) * 5
  if (prices.size > 50_000) prices.clear()
  prices.set(plot, price)
  return price
}

/** Cena działki dzisiaj albo null, gdy właściciel nie sprzedaje */
export function priceOf(view: LandView, plot: number): number | null {
  const p = view.parcel(plot)
  return p ? p.price : landPrice(view.gen, plot) + view.builtValue(plot)
}

/** Czy do tego pola potrzebny jest akt własności. Droga, woda i skała są niczyje. */
export const needsDeed = (view: LandView, x: number, y: number): boolean => isBuildable(view.kind(x, y)) && !view.road(x, y)

export interface LandQuote {
  /** Działki do dokupienia i co każda kosztuje */
  buy: {plot: number; price: number}[]
  cost: number
  /** Działka, której właściciel nie sprzedaje */
  blocked: number | null
  /** Pole, na którym plan się wykłada */
  at: number
}

/** Które działki trzeba dokupić, żeby budować na tych polach, i za ile */
export function quoteLand(view: LandView, me: number, tiles: readonly Point[]): LandQuote {
  const out: LandQuote = {buy: [], cost: 0, blocked: null, at: 0}
  const seen = new Set<number>()
  for (let i = 0; i < tiles.length; i++) {
    const {x, y} = tiles[i]!
    if (!needsDeed(view, x, y)) continue
    const plot = plotAt(x, y)
    if (seen.has(plot)) continue
    seen.add(plot)
    if (view.parcel(plot)?.owner === me) continue
    const price = priceOf(view, plot)
    if (price === null) return {...out, blocked: plot, at: i}
    out.buy.push({plot, price})
    out.cost += price
  }
  return out
}

/** Dni do końca aktu, do pokazania na ekranie */
export const daysLeft = (until: number, now: number): number => clamp(Math.ceil((until - now) / 86_400_000), 0, 999)

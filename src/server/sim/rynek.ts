import type {BiomeId} from '../../shared/biomy.ts'
import {czynny} from '../../shared/budowy.ts'
import {buildingType} from '../../shared/catalog/buildings.ts'
import type {Goods, RegionGoods} from '../../shared/catalog/types.ts'
import {distance, tileKey} from '../../shared/geo.ts'
import {
  appetite,
  demand,
  DEPOT_ROOM,
  FAR_AWAY,
  farFrom,
  homeOf,
  HUNGER_MS,
  nearestLands,
  POOR,
  STORE,
  tradePrice,
  VILLAGE_GOODS
} from '../../shared/handel.ts'
import type {Game} from '../game.ts'
import type {Building, Player, Station} from '../types.ts'

interface Market {
  /** `miejsce|towar` -> ile sztuk jeszcze zalega i od kiedy ubywa */
  sold: Map<string, {n: number; at: number}>
  lands: Map<number, Partial<Record<BiomeId, number>>>
}

/** Popyt nie idzie do bazy: po restarcie wszyscy są po prostu znowu głodni */
const markets = new WeakMap<Game, Market>()
function marketOf(g: Game): Market {
  let m = markets.get(g)
  if (!m) markets.set(g, (m = {sold: new Map(), lands: new Map()}))
  return m
}

/** Popyt ma miejscowość, a nie sklep: dziesięć targów obok siebie kupi razem tyle samo co jeden */
const CELL = 64
export interface Place {
  town: number | null
  x: number
  y: number
}
const placeKey = (p: Place): string => (p.town === null ? `${Math.floor(p.x / CELL)},${Math.floor(p.y / CELL)}` : `m${p.town}`)

export const biomeAt = (g: Game, x: number, y: number): BiomeId => g.world.gen.biome(x, y)

/** Odległości do krain liczą się raz na kwadrat 16×16: to kilkaset pytań do generatora */
function landsAt(g: Game, x: number, y: number): Partial<Record<BiomeId, number>> {
  const {lands} = marketOf(g)
  const key = tileKey(Math.floor(x / 16), Math.floor(y / 16))
  let known = lands.get(key)
  if (!known) {
    if (lands.size > 4000) lands.clear()
    lands.set(key, (known = nearestLands((ax, ay) => biomeAt(g, ax, ay), x, y)))
  }
  return known
}

export const farAt = (g: Game, x: number, y: number, goods: RegionGoods): number =>
  biomeAt(g, x, y) === homeOf(goods) ? 0 : Math.min(FAR_AWAY, farFrom(landsAt(g, x, y), goods))

const roomAt = (g: Game, p: Place): number => appetite(p.town === null ? 0 : (g.world.towns.get(p.town)?.population ?? 0))

function soldAt(g: Game, p: Place, goods: Goods): number {
  const s = marketOf(g).sold.get(`${placeKey(p)}|${goods}`)
  const left = s ? s.n * 0.5 ** ((g.time - s.at) / HUNGER_MS) : 0
  return left < 1 ? 0 : left
}

/** Ile zapłacą tu za następną sztukę */
export const offerAt = (g: Game, p: Place, goods: RegionGoods): number =>
  tradePrice(goods, farAt(g, p.x, p.y, goods)) * demand(soldAt(g, p, goods), roomAt(g, p))

/** Czy opłaca się tu cokolwiek wyładować; na dnie ceny pociąg woli poczekać */
export const hungry = (g: Game, p: Place, goods: RegionGoods): boolean =>
  biomeAt(g, p.x, p.y) !== homeOf(goods) && demand(soldAt(g, p, goods), roomAt(g, p)) > POOR + 0.02

/** Czy w tej miejscowości jest jeszcze gdzie wsypać węgiel, drewno albo ziarno */
export const stocksUp = (g: Game, p: Place, goods: Goods): boolean =>
  p.town !== null && VILLAGE_GOODS.has(goods) && demand(soldAt(g, p, goods), roomAt(g, p)) > POOR + 0.02

/** Ile zapłacą tu za `n` sztuk naraz. Każda następna jest trochę tańsza, więc hurt nie omija nasycenia. */
export function quoteAt(g: Game, p: Place, goods: RegionGoods, n: number): number {
  return priceOf(g, p, goods, n, tradePrice(goods, farAt(g, p.x, p.y, goods)))
}

function priceOf(g: Game, p: Place, goods: Goods, n: number, base: number): number {
  const room = roomAt(g, p)
  const before = soldAt(g, p, goods)
  let sum = 0
  for (let i = 0; i < n; i++) sum += base * demand(before + i, room)
  return sum
}

export const sellAt = (g: Game, p: Place, goods: RegionGoods, n: number): number =>
  sellFor(g, p, goods, n, tradePrice(goods, farAt(g, p.x, p.y, goods)))

/** `base` to cena pierwszej sztuki w miejscu, w którym nikt jeszcze nie ma dość */
export function sellFor(g: Game, p: Place, goods: Goods, n: number, base: number): number {
  const sum = priceOf(g, p, goods, n, base)
  marketOf(g).sold.set(`${placeKey(p)}|${goods}`, {n: soldAt(g, p, goods) + n, at: g.time})
  return sum
}

/** Połączone miejscowości mają jeden apetyt: to, co zalegało w obu, zalega dalej */
export function mergeMarkets(g: Game, from: number, to: number): void {
  const {sold} = marketOf(g)
  for (const [key, s] of sold) {
    if (!key.startsWith(`m${from}|`)) continue
    sold.delete(key)
    const goods = key.slice(key.indexOf('|') + 1) as RegionGoods
    const now = (one: {n: number; at: number}): number => one.n * 0.5 ** ((g.time - one.at) / HUNGER_MS)
    const other = sold.get(`m${to}|${goods}`)
    sold.set(`m${to}|${goods}`, {n: now(s) + (other ? now(other) : 0), at: g.time})
  }
}

/** Co minutę: zapomina miejsca, w których popyt już odrósł */
export function stepMarket(g: Game): void {
  const {sold} = marketOf(g)
  for (const [key, s] of sold) if (s.n * 0.5 ** ((g.time - s.at) / HUNGER_MS) < 1) sold.delete(key)
}

const STORE_REACH = 7

/** Skład gracza przy tej stacji, w którym jest jeszcze miejsce: wtedy pociąg zwozi materiały, zamiast je sprzedawać */
export function storeAt(g: Game, s: Station, owner: Player | undefined, goods: RegionGoods): Building | null {
  if (!owner || (owner.depot[goods] ?? 0) >= DEPOT_ROOM) return null
  for (const id of g.world.buildingGrid.near(s.x, s.y, STORE_REACH + 2)) {
    const b = g.world.buildings.get(id)!
    if (czynny(b).id !== STORE || b.owner !== owner.id) continue
    const half = buildingType(b.type).size / 2
    if (distance(b.x + half, b.y + half, s.x + 0.5, s.y + 0.5) <= STORE_REACH + half) return b
  }
  return null
}

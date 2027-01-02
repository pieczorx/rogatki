import {czynny} from '../../shared/budowy.ts'
import type {BuildingType} from '../../shared/catalog/buildings.ts'
import type {Goods} from '../../shared/catalog/types.ts'
import {chunkAt} from '../../shared/geo.ts'
import {REGION_GOODS, TRADERS} from '../../shared/handel.ts'
import {budynekPogoda} from '../../shared/skutki.ts'
import {miejsceNa, placOf} from '../../shared/surowce.ts'
import type {Game} from '../game.ts'
import type {Building} from '../types.ts'
import {zabierz} from './magazyny.ts'
import {biomeAt} from './rynek.ts'
import {okolicaOf} from './wezel.ts'

/**
 * Praca kopalń i fabryk. Wyrób czeka na placu, aż ktoś go stamtąd zabierze: tragarze i taśmy są w `transport.ts`. Zasady w
 * docs/SUROWCE.md.
 */

/** Tyle towaru krainy targ szykuje dla pociągu ponad to, co leży na ladzie */
const PACZKA = 20

/** Co ten budynek teraz wytwarza; targ sprzedaje to, z czego słynie okolica */
export const wyrobOf = (g: Game, b: Building, type: BuildingType): Goods | undefined =>
  TRADERS[type.id] ? REGION_GOODS[biomeAt(g, b.x, b.y)] : type.makes

/** Sztuk na sekundę przy pełnym placu surowców: tyle, na ile pozwalają ludzie i pogoda */
export function tempoOf(g: Game, b: Building, type: BuildingType): number {
  if (b.szkoda) return 0
  const trader = TRADERS[type.id]
  const sky = budynekPogoda(type, g.world.biome(b.x, b.y), g.time, false)
  return (trader ? trader.rate / 60 : ((type.rate ?? 0) / 60) * b.staff) * sky
}

/** Co sekundę: kopalnie i fabryki pracują tak szybko, na ile mają ludzi i surowców */
export function stepIndustry(g: Game, dt: number): void {
  const {world: w} = g
  for (const id of w.industry) pracuj(g, w.buildings.get(id)!, dt)
  if (Math.floor(g.time / 1000) % POKAZ_CO === 0) pokazZapelnienie(g)
}

function pracuj(g: Game, b: Building, dt: number): void {
  const type = czynny(b)
  const needs = type.needs ?? []
  const trader = TRADERS[type.id]
  // Targ nie ma załogi: towar przynoszą okoliczni, a do pociągu idzie to, co nie mieści się na ladzie
  const makes = wyrobOf(g, b, type)
  let made = tempoOf(g, b, type) * dt
  for (const n of needs) made = Math.min(made, b.stock[n] ?? 0)
  if (makes) {
    const plac = trader ? trader.shelf + (okolicaOf(g).stad.has(b.id) ? PACZKA : 0) : placOf(type)
    made = Math.min(made, plac - (b.stock[makes] ?? 0))
  }
  if (made > 0) {
    // Szkoła i palmiarnia nic nie robią na sprzedaż, tylko palą w piecu
    for (const n of needs) zabierz(g, b, n, made, 'sasiad')
    if (makes) b.stock[makes] = (b.stock[makes] ?? 0) + made
    g.world.touch('budynek', b)
  }
}

// --- Co widać na mapie ---

/** Co tyle sekund gra sprawdza, czy sterty wyglądają już inaczej */
const POKAZ_CO = 10
/** Na tyle części dzieli się wysokość sterty */
const STOPNI = 8
const pokazane = new WeakMap<Building, string>()

/** Klient rysuje magazyn od nowa po każdej wiadomości, więc dostaje ją dopiero, gdy sterta urośnie o widoczny kawałek */
function pokazZapelnienie(g: Game): void {
  for (const id of g.world.sklady) {
    const b = g.world.buildings.get(id)!
    const type = czynny(b)
    const stan = (Object.entries(b.stock) as [Goods, number][])
      .map(([goods, n]) => [goods, Math.ceil((n / Math.max(1, miejsceNa(type, goods))) * STOPNI)] as const)
      .filter(([, n]) => n > 0)
      .sort()
      .join()
    const bylo = pokazane.get(b)
    if (bylo === stan) continue
    pokazane.set(b, stan)
    const key = chunkAt(b.x, b.y)
    if (bylo !== undefined && g.watched.has(key)) g.out.chunk(key, 'budynek', g.buildingInfo(b))
  }
}

import type {BiomeId} from './biomy.ts'
import type {BuildingType} from './catalog/buildings.ts'
import {type Dir, DX, DY, SIDES, tileKey} from './geo.ts'
import type {TileView} from './rail.ts'
import {hash} from './random.ts'
import {isRock, isWater, Terrain, type WorldGen} from './worldgen.ts'

/**
 * Deski na wodzie. Pomosty z krajobrazu wynikają z samego świata, więc klient je rysuje, a serwer po nich przepuszcza
 * bez słowa przez sieć. Pomosty graczy to pola `.` budynków, które mają `deck`.
 */

export interface Pier {
  /** Pierwsze pole wody */
  x: number
  y: number
  /** Od brzegu w głąb jeziora */
  dir: Dir
  /** Z tego model losuje deski i kolor wiaderka */
  seed: number
}

/** Poziom desek: krawężnik nad lądem, bo ląd przy brzegu ma 0, a tafla wody -0.22 */
export const PLANKS = 0.03

/**
 * Deski modelu `pierShape` od środka pierwszego pola wody: w stronę lądu, w głąb jeziora i w bok.
 * But wystaje za krawędź, więc wszędzie jest o parę centymetrów więcej niż na obrazku.
 */
const [BACK, FRONT, HALF] = [-0.9, 1.29, 0.3]

/** Nad gołą wodą północy, pustyń i lodowców nikt pomostów nie stawia. To te krainy, którym `flora.ts` nie daje trzcin. */
export const PIERLESS: ReadonlySet<BiomeId> = new Set([
  'pustynia',
  'kanion',
  'tundra',
  'tajga',
  'lodowiec',
  'wulkan',
  'solnisko',
  'tropiki'
])

/** Tafla leży na -0.22, więc wyżej to jeszcze mokry piasek i pomost stałby na plaży */
const WET = -0.24

const REMEMBERED = 20_000
const known = new WeakMap<WorldGen, Map<number, Pier | null>>()

function find(gen: WorldGen, x: number, y: number, seed: number): Pier | null {
  if (gen.kind(x, y) !== Terrain.LAKE || gen.height(x + 0.5, y + 0.5) > WET || PIERLESS.has(gen.biome(x, y))) return null
  const dir = SIDES.find(d => {
    const bank = gen.kind(x - DX[d], y - DY[d])
    return !isWater(bank) && !isRock(bank) && [1, 2, 3].every(k => isWater(gen.kind(x + DX[d] * k, y + DY[d] * k)))
  })
  return dir === undefined ? null : {x, y, dir, seed}
}

/** Pomost, którego pierwszym polem wody jest to pole */
export function pierFrom(gen: WorldGen, x: number, y: number): Pier | null {
  const seed = hash(x, y, 77)
  // Teren kosztuje, a pytanie pada przy każdym kroku, więc najpierw odpada 22 na 23 pola
  if (seed % 23) return null
  let piers = known.get(gen)
  if (!piers) known.set(gen, (piers = new Map()))
  const key = tileKey(x, y)
  let pier = piers.get(key)
  if (pier === undefined) {
    if (piers.size > REMEMBERED) piers.clear()
    piers.set(key, (pier = find(gen, x, y, seed)))
  }
  return pier
}

/** Pomost, który zajmuje to pole: brzeg, na którym się zaczyna, i dwa pola wody */
export function pierOn(gen: WorldGen, x: number, y: number): Pier | null {
  const own = pierFrom(gen, x, y)
  if (own) return own
  for (const d of SIDES) {
    const near = pierFrom(gen, x + DX[d], y + DY[d])
    if (near && near.dir % 4 === d % 4) return near
  }
  return null
}

/** Pomost z krajobrazu, którego deski są w tym punkcie */
export function pierAt(gen: WorldGen, px: number, py: number): Pier | null {
  const pier = pierOn(gen, Math.floor(px), Math.floor(py))
  if (!pier) return null
  const [dx, dy] = [px - pier.x - 0.5, py - pier.y - 0.5]
  const at = dx * DX[pier.dir] + dy * DY[pier.dir]
  const side = Math.abs(dy * DX[pier.dir] - dx * DY[pier.dir])
  return at > BACK && at < FRONT && side < HALF ? pier : null
}

export interface PlankView extends TileView {
  readonly gen: WorldGen
  /** Budynek, pod którego polem `.` leży to pole */
  under(x: number, y: number): BuildingType | undefined
  /** Środek przystani: tędy wchodzi się na statek, a po rampie także wjeżdża */
  najazd?(x: number, y: number): 'pieszo' | 'auto' | undefined
}

/** Pomost z krajobrazu ustępuje temu, co ktoś zbudował na nim albo tuż obok */
export function pierStands(view: PlankView, {x, y, dir}: Pier): boolean {
  for (const k of [-1, 0, 1]) {
    const [tx, ty] = [x + DX[dir] * k, y + DY[dir] * k]
    if (view.blocked(tx, ty) || view.under(tx, ty) || view.bridge(tx, ty)) return false
  }
  for (let dx = -1; dx <= 1; dx++)
    for (let dy = -1; dy <= 1; dy++) if (view.rail(x + dx, y + dy) | view.tram(x + dx, y + dy) | view.road(x + dx, y + dy)) return false
  return true
}

/** Czy w tym punkcie leżą deski pomostu. Jedna odpowiedź dla chodzenia, pływania, statków i obrazu. */
export function planksAt(view: PlankView, px: number, py: number): boolean {
  const [x, y] = [Math.floor(px), Math.floor(py)]
  if (isWater(view.kind(x, y)) && (view.under(x, y)?.deck || view.najazd?.(x, y))) return true
  const pier = pierAt(view.gen, px, py)
  return pier !== null && pierStands(view, pier)
}

import {PLOT, townValue, plotCost} from '../../shared/balance.ts'
import {buildingType} from '../../shared/catalog/buildings.ts'
import {GOODS, type Goods} from '../../shared/catalog/types.ts'
import {chunkAt, countDirs, type Dir, distance, DX, DY, SIDES} from '../../shared/geo.ts'
import type {TownDetails} from '../../shared/protocol.ts'
import {isBuildable, Terrain} from '../../shared/worldgen.ts'
import type {Game} from '../game.ts'
import type {Town} from '../types.ts'
import {plotOrigin} from '../world.ts'

/** Część mieszkańców, która pracuje */
const WORKERS = 0.45
/** Po tylu sekundach zostaje jedna trzecia dowiezionych do pracy */
const COMMUTE_SECONDS = 300
/** Część przyjezdnych, która zostaje na stałe, gdy są wolne domy */
const SETTLE = 0.12

export interface TownSums {
  housing: number
  jobs: number
  mood: number
}

/** Dodaje to, co dają budynki. Liczone na nowo po każdej zmianie zabudowy. */
export function sumsOf(g: Game, t: Town): TownSums {
  const known = g.world.townSums.get(t.id)
  if (known) return known
  const sums: TownSums = {housing: 0, jobs: 0, mood: 0}
  for (const id of g.world.townBuildings.get(t.id) ?? []) {
    const type = buildingType(g.world.buildings.get(id)!.type)
    sums.housing += type.housing ?? 0
    sums.jobs += type.jobs ?? 0
    sums.mood += type.mood ?? 0
  }
  g.world.townSums.set(t.id, sums)
  return sums
}

export const staffOf = (t: Town, jobs: number): number => (jobs ? Math.min(1, (t.population * WORKERS + t.commuters) / jobs) : 0)

/** Ktoś przyjechał: część szuka pracy, a część zostaje */
export function welcomeArrivals(g: Game, t: Town, n: number): void {
  const {housing, mood} = sumsOf(g, t)
  t.commuters += n
  if (t.population < housing * 1.05) t.population += n * SETTLE * (1 + mood)
  g.townsChanged.add(t)
  g.world.touch('miasto', t)
}

/** Towar w sklepach też przyciąga ludzi */
export function boost(g: Game, t: Town, goods: Goods, n: number): void {
  t.stock[goods] = (t.stock[goods] ?? 0) + n
  const {housing} = sumsOf(g, t)
  if (t.population < housing * 1.05) t.population += (n * GOODS[goods].price) / 400
  g.townsChanged.add(t)
  g.world.touch('miasto', t)
}

export function stepTowns(g: Game, dt: number): void {
  for (const t of g.world.towns.values()) {
    // Miasto, do którego nikt nie przyjeżdża, śpi: nic się w nim nie zmienia, więc nie trzeba go liczyć
    if (t.commuters < 0.5 && t.population <= sumsOf(g, t).housing * 0.92) {
      if (sumsOf(g, t).jobs) staffBuildings(g, t)
      continue
    }
    const {housing, mood} = sumsOf(g, t)
    t.commuters *= 1 - dt / COMMUTE_SECONDS
    if (t.population < housing) t.population += t.population * 0.0005 * (1 + mood) * dt
    staffBuildings(g, t)
    if (t.population > housing * 0.92 && g.random() < 0.2 * dt) growHouse(g, t)
    g.townsChanged.add(t)
    g.world.touch('miasto', t)
  }
}

function staffBuildings(g: Game, t: Town): void {
  const staff = Math.round(staffOf(t, sumsOf(g, t).jobs) * 20) / 20
  for (const id of g.world.townBuildings.get(t.id) ?? []) {
    const b = g.world.buildings.get(id)!
    if (!buildingType(b.type).jobs || b.staff === staff) continue
    b.staff = staff
    g.world.touch('budynek', b)
    g.out.chunk(chunkAt(b.x, b.y), 'budynek', g.buildingInfo(b))
  }
}

const isFree = (g: Game, x: number, y: number): boolean => {
  const w = g.world
  const kind = w.kind(x, y)
  return isBuildable(kind) && kind !== Terrain.HILL && !w.blocked(x, y) && !w.rail(x, y) && !w.tram(x, y) && !w.road(x, y)
}

/** Stawia dom przy ulicy, a gdy nie ma gdzie, buduje kawałek ulicy albo zamienia dom na kamienicę */
export function growHouse(g: Game, t: Town): boolean {
  const w = g.world
  const spots: {x: number; y: number; far: number}[] = []
  const ends: {x: number; y: number; d: Dir}[] = []
  for (const plot of t.plots) {
    const o = plotOrigin(plot)
    for (let x = o.x; x < o.x + PLOT; x++) {
      for (let y = o.y; y < o.y + PLOT; y++) {
        if (isFree(g, x, y)) {
          if (SIDES.some(d => w.road(x + DX[d], y + DY[d]))) spots.push({x, y, far: distance(x, y, t.x, t.y) + g.random() * 3})
          continue
        }
        const road = w.road(x, y)
        if (!road || countDirs(road) > 2 || w.rail(x, y)) continue
        for (const d of SIDES) {
          const clear = [1, 2, 3].every(i => {
            const at = {x: x + DX[d] * i, y: y + DY[d] * i}
            return isFree(g, at.x, at.y) && w.townAt(at.x, at.y) === t
          })
          if (clear) ends.push({x, y, d})
        }
      }
    }
  }
  if (spots.length) {
    const spot = spots.reduce((a, b) => (b.far < a.far ? b : a))
    const b = {id: w.newId(), type: 'dom', x: spot.x, y: spot.y, town: t.id, owner: null, stock: {}, staff: 0}
    w.addBuilding(b)
    g.out.chunk(chunkAt(b.x, b.y), 'budynek', g.buildingInfo(b))
    return true
  }
  if (ends.length) {
    const {x, y, d} = ends[Math.floor(g.random() * ends.length)]!
    const tiles = [{x, y}]
    for (let i = 0; i < 3; i++) {
      w.link('road', x + DX[d] * i, y + DY[d] * i, d)
      tiles.push({x: x + DX[d] * (i + 1), y: y + DY[d] * (i + 1)})
    }
    g.sendTiles(tiles)
    return true
  }
  if (t.population < 100) return false
  for (const id of w.townBuildings.get(t.id) ?? []) {
    const old = w.buildings.get(id)!
    if (old.type !== 'dom') continue
    w.removeBuilding(old)
    g.out.chunk(chunkAt(old.x, old.y), 'bez-budynku', old.id)
    const b = {...old, id: w.newId(), type: 'kamienica'}
    w.addBuilding(b)
    g.out.chunk(chunkAt(b.x, b.y), 'budynek', g.buildingInfo(b))
    return true
  }
  return false
}

export function townDetails(g: Game, t: Town): TownDetails {
  const {housing, jobs, mood} = sumsOf(g, t)
  return {
    ...g.townInfo(t),
    value: townValue(t.population, t.invested),
    priceFactor: t.priceFactor,
    housing,
    jobs,
    staff: staffOf(t, jobs),
    mood,
    plots: t.plots.length,
    nextPlot: plotCost(t.plots.length),
    stock: t.stock
  }
}

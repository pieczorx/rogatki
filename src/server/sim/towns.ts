import {GROWTH, PLOT, plotCost, TOWN_RANKS, townRank, townValue, TRAVEL_RATE} from '../../shared/balance.ts'
import {buildingType} from '../../shared/catalog/buildings.ts'
import {GOODS, type Goods} from '../../shared/catalog/types.ts'
import {chunkAt, type Dir, distance, DX, DY, hasDir, inWorld, SIDES, tileKey, tileOf} from '../../shared/geo.ts'
import type {TownDetails} from '../../shared/protocol.ts'
import {hash} from '../../shared/random.ts'
import {isBuildable, Terrain} from '../../shared/worldgen.ts'
import type {Game} from '../game.ts'
import type {Building, Town} from '../types.ts'
import {plotOrigin} from '../world.ts'

/** Część mieszkańców, która pracuje */
const WORKERS = 0.45
/** Po tylu sekundach zostaje jedna trzecia dowiezionych do pracy */
const COMMUTE_SECONDS = 300
/** Tylu przyjezdnych na mieszkańca jest w miejscowości, do której kolej dowozi wszystkich chętnych */
const WELL_SERVED = (TRAVEL_RATE * COMMUTE_SECONDS) / 60
/** Od tylu mieszkańców ta sama dostawa towaru cieszy coraz mniej */
const SMALL_TOWN = 60

/** Do tylu zbliża się premia za usługi, choćby stały wszystkie */
const MOOD_TOP = 1.5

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
  // Pięć parków to nie pięć razy szybszy rozrost: każdy następny cieszy trochę mniej
  sums.mood = MOOD_TOP * (1 - Math.exp(-sums.mood / MOOD_TOP))
  g.world.townSums.set(t.id, sums)
  return sums
}

export const staffOf = (t: Town, jobs: number): number => (jobs ? Math.min(1, (t.population * WORKERS + t.commuters) / jobs) : 0)

const hasRoom = (g: Game, t: Town): boolean => t.population < sumsOf(g, t).housing * 1.05

/** Mieszkańcy na minutę. Bez przyjezdnych nie przybywa nikt, a ponad komplet więcej się nie da. */
export const paceOf = (g: Game, t: Town): number =>
  hasRoom(g, t) ? GROWTH * (1 + sumsOf(g, t).mood) * Math.min(1, t.commuters / (t.population * WELL_SERVED)) : 0

/** Nowi mieszkańcy. Wyższą rangę widać na miejscu, więc słyszą o niej ci, którzy są w pobliżu, i burmistrz. */
function settle(g: Game, t: Town, n: number): void {
  const rank = townRank(t.population)
  t.population += n
  if (townRank(t.population) === rank) return
  const here = chunkAt(t.x, t.y)
  for (const s of g.sessions.values())
    if (s.player.id === t.owner || s.chunks.has(here))
      g.toast(s.player, `${t.name}: to już ${TOWN_RANKS[townRank(t.population)]![1]}`, 'dobrze')
}

/** Ktoś przyjechał: szuka pracy, a im więcej takich, tym szybciej miasto rośnie */
export function welcomeArrivals(g: Game, t: Town, n: number): void {
  t.commuters += n
  g.townsChanged.add(t)
  g.world.touch('miasto', t)
}

/** Towar w sklepach też przyciąga ludzi */
export function boost(g: Game, t: Town, goods: Goods, n: number): void {
  t.stock[goods] = (t.stock[goods] ?? 0) + n
  if (hasRoom(g, t)) settle(g, t, ((n * GOODS[goods].price) / 400) * Math.min(1, SMALL_TOWN / t.population))
  g.townsChanged.add(t)
  g.world.touch('miasto', t)
}

/** Miasto bez miejsca na nic nowego nie szuka go od razu znowu */
const full = new WeakMap<Town, number>()
const REST = 600

export function stepTowns(g: Game, dt: number): void {
  for (const t of g.world.towns.values()) {
    // Miasto, do którego nikt nie przyjeżdża, śpi: nic się w nim nie zmienia, więc nie trzeba go liczyć
    if (t.commuters < 0.5 && t.population <= sumsOf(g, t).housing * 0.92) {
      if (sumsOf(g, t).jobs) staffBuildings(g, t)
      continue
    }
    settle(g, t, (paceOf(g, t) / 60) * dt)
    t.commuters *= 1 - dt / COMMUTE_SECONDS
    staffBuildings(g, t)
    if (t.population > sumsOf(g, t).housing * 0.92 && g.random() < 0.2 * dt && (full.get(t) ?? 0) <= g.tick && !growHouse(g, t))
      full.set(t, g.tick + REST)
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

// --- Rozrost ---

/** Ulice samorosłego miasta układają kratę: co tyle pól od rynku, więc w kwartale mieszczą się cztery bloki */
const GRID = 5
/** Tyle budynków miasto przegląda najwyżej, zanim postawi jeden; reszta poczeka na następny raz */
const LOOK = 60
const MOST_PLOTS = 400

/** Ile pól od rynku sięga dana zabudowa */
const reach = {
  tenement: (people: number): number => (people < 150 ? 0 : 2.5 + Math.sqrt(people) / 6),
  block: (people: number): number => (people < 500 ? 0 : 3 + Math.sqrt(people) / 9),
  tower: (people: number): number => (people < 2000 ? 0 : 2 + Math.sqrt(people) / 22)
}

/** Co miasto otwiera sobie samo na rogach, gdy jest już dla kogo */
const CORNER_SHOPS = ['fryzjer', 'lodziarnia', 'zapiekanki', 'pizzeria', 'barmleczny'] as const

const ring = (v: number): number => ((v % GRID) + GRID) % GRID

const isFree = (g: Game, x: number, y: number): boolean => {
  const w = g.world
  const kind = w.kind(x, y)
  return isBuildable(kind) && kind !== Terrain.HILL && !w.blocked(x, y) && !w.rail(x, y) && !w.tram(x, y) && !w.road(x, y)
}

function raise(g: Game, t: Town, type: string, x: number, y: number): void {
  const b: Building = {id: g.world.newId(), type, x, y, town: t.id, owner: null, stock: {}, staff: 0}
  g.world.addBuilding(b)
  g.out.chunk(chunkAt(x, y), 'budynek', g.buildingInfo(b))
}

function clear(g: Game, b: Building): void {
  g.world.removeBuilding(b)
  g.out.chunk(chunkAt(b.x, b.y), 'bez-budynku', b.id)
}

/** To, co miasto postawiło samo i samo może przebudować. Budynki graczy są nietykalne. */
const own = (g: Game, t: Town, x: number, y: number): Building | null => {
  const b = g.world.buildings.get(g.world.occupied.get(tileKey(x, y)) ?? -1)
  return b && b.town === t.id && b.owner === null ? b : null
}

const byRoad = (g: Game, x: number, y: number, size = 1): boolean => {
  for (let i = 0; i < size; i++)
    if (g.world.road(x + i, y - 1) || g.world.road(x + i, y + size) || g.world.road(x - 1, y + i) || g.world.road(x + size, y + i))
      return true
  return false
}

const onCorner = (g: Game, x: number, y: number): boolean => {
  const w = g.world
  return (w.road(x - 1, y) || w.road(x + 1, y)) !== 0 && (w.road(x, y - 1) || w.road(x, y + 1)) !== 0
}

/** Czy w pobliżu stoi już budynek tego rodzaju */
function nearby(g: Game, x: number, y: number, far: number, type: string): boolean {
  for (const id of g.world.buildingGrid.near(x, y, far)) {
    const b = g.world.buildings.get(id)!
    if (b.type === type && Math.abs(b.x - x) <= far && Math.abs(b.y - y) <= far) return true
  }
  return false
}

const has = (g: Game, t: Town, type: string): boolean => {
  for (const id of g.world.townBuildings.get(t.id) ?? []) if (g.world.buildings.get(id)!.type === type) return true
  return false
}

/** Sklep na rogu dwóch ulic, jeśli w okolicy jeszcze takiego nie ma */
function shopAt(g: Game, t: Town, x: number, y: number): string | null {
  const h = hash(x, y, 47)
  if (t.population < 40 || h % 3 || !onCorner(g, x, y) || nearby(g, x, y, 4, 'sklepik')) return null
  const shop = CORNER_SHOPS[(h >>> 4) % CORNER_SHOPS.length]!
  return t.population >= 600 && (h >>> 9) % 2 === 0 && !has(g, t, shop) ? shop : 'sklepik'
}

/** Co stanie na wolnej działce przy ulicy: im bliżej rynku i im większe miasto, tym gęściej */
function choose(g: Game, t: Town, x: number, y: number): string {
  const shop = shopAt(g, t, x, y)
  if (shop) return shop
  if (t.population >= 60 && hash(x, y, 47) % 11 === 5 && !nearby(g, x, y, 6, 'skwer')) return 'skwer'
  return distance(x, y, t.x, t.y) < reach.tenement(t.population) * 0.75 ? 'kamienica' : 'dom'
}
/** Cztery pola pod większy budynek: puste albo zajęte przez niską samorosłą zabudowę */
function quarter(g: Game, t: Town, x: number, y: number, type: string): Building[] | null {
  const w = g.world
  const old = new Set<Building>()
  let homes = 0
  for (const [dx, dy] of [
    [0, 0],
    [1, 0],
    [0, 1],
    [1, 1]
  ] as const) {
    if (w.townAt(x + dx, y + dy) !== t) return null
    if (isFree(g, x + dx, y + dy)) continue
    const b = own(g, t, x + dx, y + dy)
    if (!b || b.type === type) return null
    // Blok może ustąpić wieżowcowi, ale tylko gdy stoi dokładnie na tych samych polach
    if (buildingType(b.type).size > 1 && (b.x !== x || b.y !== y || b.type !== 'blok')) return null
    if (!old.has(b)) homes += buildingType(b.type).housing ?? 0
    old.add(b)
  }
  return homes < buildingType(type).housing! && byRoad(g, x, y, 2) ? [...old] : null
}

/** Większy budynek zamiast kilku małych, najbliżej rynku jak się da */
function merge(g: Game, t: Town, type: 'blok' | 'wiezowiec', far: number): boolean {
  const from = type === 'blok' ? 0 : 1
  let best: {x: number; y: number; far: number; old: Building[]} | null = null
  let looked = 0
  for (const id of g.world.townBuildings.get(t.id) ?? []) {
    const b = g.world.buildings.get(id)!
    if (b.owner !== null || distance(b.x, b.y, t.x, t.y) > far) continue
    // W kwartale liczonym od ulicy pary pól zaczynają się na pierwszym i trzecim
    const x = b.x - (ring(b.x - t.x) % 2 === 0 ? 1 : 0)
    const y = b.y - (ring(b.y - t.y) % 2 === 0 ? 1 : 0)
    // Część kwartałów na zawsze zostaje niska, inaczej śródmieście byłoby jednym osiedlem
    if (hash(x, y, 9) % 5 !== from && hash(x, y, 9) % 5 !== from + 2) continue
    if (++looked > LOOK) break
    const d = distance(x + 1, y + 1, t.x, t.y) + g.random() * 2
    if (best && d >= best.far) continue
    const old = quarter(g, t, x, y, type)
    if (old) best = {x, y, far: d, old}
  }
  if (!best) return false
  for (const b of best.old) clear(g, b)
  raise(g, t, type, best.x, best.y)
  return true
}

/** Dom w śródmieściu ustępuje kamienicy */
function rebuild(g: Game, t: Town, far: number): boolean {
  let best: Building | null = null
  let nearest = Infinity
  for (const id of g.world.townBuildings.get(t.id) ?? []) {
    const b = g.world.buildings.get(id)!
    if (b.type !== 'dom' || b.owner !== null) continue
    const d = distance(b.x, b.y, t.x, t.y)
    if (d > far || d + g.random() * 2 >= nearest) continue
    best = b
    nearest = d
  }
  if (!best) return false
  clear(g, best)
  raise(g, t, shopAt(g, t, best.x, best.y) ?? 'kamienica', best.x, best.y)
  return true
}

/** Zagęszcza zabudowę od środka */
function densify(g: Game, t: Town): boolean {
  const people = t.population
  const roll = g.random()
  if (people >= 2000 && roll < 0.35 && merge(g, t, 'wiezowiec', reach.tower(people))) return true
  if (people >= 500 && roll < 0.8 && merge(g, t, 'blok', reach.block(people))) return true
  return people >= 150 && rebuild(g, t, reach.tenement(people))
}

interface Street {
  x: number
  y: number
  d: Dir
  n: number
  cost: number
}

/** Czy pole leży na linii, którą krata ulic biegnie w stronę `d` */
const onLine = (t: Town, x: number, y: number, d: Dir): boolean => (DX[d] ? ring(y - t.y) : ring(x - t.x)) === 0

/** Dom, który może ustąpić miejsca ulicy kraty */
const inTheWay = (g: Game, t: Town, x: number, y: number): boolean => {
  const b = t.population < 150 ? null : own(g, t, x, y)
  return b !== null && buildingType(b.type).size === 1
}

/** Ile pól nowej ulicy zmieści się od (x, y) w stronę `d`; dochodzi do następnej linii kraty albo do istniejącej ulicy */
function clearRun(g: Game, t: Town, x: number, y: number, d: Dir): number {
  const w = g.world
  const [sx, sy] = [DY[d], DX[d]]
  const line = onLine(t, x, y, d)
  for (let i = 1; i <= GRID; i++) {
    const [px, py] = [x + DX[d] * i, y + DY[d] * i]
    if (w.townAt(px, py) !== t) return i > 3 ? i - 1 : 0
    if (w.road(px, py) && !w.rail(px, py)) return i > 1 ? i : 0
    if (!isFree(g, px, py) && !(line && inTheWay(g, t, px, py))) return i > 3 ? i - 1 : 0
    // Druga jezdnia o krok od istniejącej to zmarnowane działki
    if (i < GRID) for (const k of i > 2 ? [-2, -1, 1, 2] : [-1, 1]) if (w.road(px + sx * k, py + sy * k)) return 0
  }
  return GRID
}

function layStreet(g: Game, t: Town, s: Street): void {
  const tiles = [{x: s.x, y: s.y}]
  for (let i = 1; i <= s.n; i++) {
    const [x, y] = [s.x + DX[s.d] * i, s.y + DY[s.d] * i]
    const old = own(g, t, x, y)
    if (old) clear(g, old)
    g.world.link('road', x - DX[s.d], y - DY[s.d], s.d)
    tiles.push({x, y})
  }
  g.sendTiles(tiles)
}

/** Działka na linii kraty czeka na ulicę, jeśli da się ją tędy poprowadzić */
const reserved = (g: Game, t: Town, x: number, y: number): boolean =>
  SIDES.some(d => g.world.road(x - DX[d], y - DY[d]) !== 0 && onLine(t, x, y, d) && clearRun(g, t, x - DX[d], y - DY[d], d) > 0)
/** Miasto bez właściciela samo przesuwa granice; w mieście gracza decyduje gracz */
function annex(g: Game, t: Town): boolean {
  const w = g.world
  if (t.owner !== null || t.plots.length >= Math.min(MOST_PLOTS, 12 + t.population / 10)) return false
  let best: {plot: number; far: number} | null = null
  for (const plot of t.plots) {
    const p = tileOf(plot)
    for (const d of SIDES) {
      const next = tileKey(p.x + DX[d], p.y + DY[d])
      const o = plotOrigin(next)
      const far = distance(o.x + PLOT / 2, o.y + PLOT / 2, t.x, t.y)
      if ((best && far >= best.far) || w.plots.has(next) || !inWorld(o.x, o.y)) continue
      let dry = 0
      for (let i = 0; i < PLOT * PLOT; i++) if (isBuildable(w.kind(o.x + (i % PLOT), o.y + Math.floor(i / PLOT)))) dry++
      if (dry > PLOT * 2) best = {plot: next, far}
    }
  }
  if (!best) return false
  // Działka wchodzi do wyceny, żeby po kupnie miasta nie dało się na niej zarobić
  t.invested += plotCost(t.plots.length)
  w.addPlot(t, best.plot)
  const o = plotOrigin(best.plot)
  g.out.chunk(chunkAt(o.x, o.y), 'dzialki', [[best.plot, t.id]])
  adoptStations(g)
  return true
}

/** Po zmianie granic stacje z okolicy mogą zacząć obsługiwać inne miasto */
export function adoptStations(g: Game): void {
  for (const s of g.world.stations.values()) {
    const town = g.world.townNear(s.x, s.y)?.id ?? null
    if (town === s.town) continue
    s.town = town
    g.world.touch('stacja', s)
    g.stationsChanged.add(s)
  }
}

/**
 * Jedna zmiana w mieście, któremu brakuje domów: dom, kamienica, sklep albo skwer przy ulicy, blok zamiast kilku domów,
 * nowa ulica kraty albo większe granice. Wszystko zaczyna się od rynku i rozchodzi na zewnątrz.
 */
export function growHouse(g: Game, t: Town): boolean {
  const w = g.world
  if (g.random() < (t.population < 150 ? 0 : t.population < 500 ? 0.35 : 0.5) && densify(g, t)) return true
  let spot: {x: number; y: number; far: number} | null = null
  let street: Street | null = null
  for (const plot of t.plots) {
    const o = plotOrigin(plot)
    // Dalsza działka nie wygra z tym, co już znaleźliśmy
    if (spot && street && distance(o.x + PLOT / 2, o.y + PLOT / 2, t.x, t.y) - PLOT > Math.max(spot.far, street.cost)) continue
    for (let x = o.x; x < o.x + PLOT; x++) {
      for (let y = o.y; y < o.y + PLOT; y++) {
        const road = w.road(x, y)
        const far = distance(x, y, t.x, t.y) + g.random() * 3
        if (!road) {
          if ((!spot || far < spot.far) && byRoad(g, x, y) && isFree(g, x, y) && !reserved(g, t, x, y)) spot = {x, y, far}
          continue
        }
        if (w.rail(x, y) || (street && far - 3 > street.cost)) continue
        for (const d of SIDES) {
          // Krata ma pierwszeństwo; krzywa ulica powstaje tylko tam, gdzie krata nie sięga
          const cost = far + (onLine(t, x, y, d) ? 2 : 14)
          if (hasDir(road, d) || (street && cost >= street.cost)) continue
          const n = clearRun(g, t, x, y, d)
          if (n) street = {x, y, d, n, cost}
        }
      }
    }
  }
  // Zamiast rozciągać się wzdłuż szosy, miasto najpierw dokłada ulice bliżej rynku
  if (street && (!spot || (t.population >= 40 && street.cost + 1 < spot.far))) {
    layStreet(g, t, street)
    return true
  }
  if (spot) {
    raise(g, t, choose(g, t, spot.x, spot.y), spot.x, spot.y)
    return true
  }
  return densify(g, t) || annex(g, t)
}
export function townDetails(g: Game, t: Town): TownDetails {
  const {housing, jobs, mood} = sumsOf(g, t)
  return {
    ...g.townInfo(t),
    value: townValue(t.population, t.invested),
    priceFactor: t.priceFactor,
    housing,
    jobs,
    staff: Math.round(staffOf(t, jobs) * jobs),
    mood,
    pace: paceOf(g, t),
    plots: t.plots.length,
    nextPlot: plotCost(t.plots.length),
    stock: t.stock
  }
}

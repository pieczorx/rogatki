import {SETTLE_SHARE, STATION_TOWN_REACH, TOWN_RANKS, townRank, WALK_IN, WALK_TOWN} from '../../shared/balance.ts'
import {buildingType} from '../../shared/catalog/buildings.ts'
import type {Goods} from '../../shared/catalog/types.ts'
import {appealOf, customersOf, tradeOf} from '../../shared/czynsz.ts'
import {chunkAt} from '../../shared/geo.ts'
import {msg} from '../../shared/i18n/tlumacz.ts'
import type {Game} from '../game.ts'
import type {Building, Town} from '../types.ts'
import type {TownSums} from '../world.ts'
import {aroundOf} from './ziemia.ts'

/** Część mieszkańców, która pracuje */
const WORKERS = 0.45
/** Po tylu sekundach zostaje jedna trzecia dowiezionych do pracy */
export const COMMUTE_SECONDS = 300
/** Do tylu zbliża się premia za usługi, choćby stały wszystkie */
const MOOD_TOP = 1.5
/** Wprowadzają się rodzinami */
const FAMILY = 4
/** Tyle mieszkań ogląda rodzina, zanim wybierze najładniejszą okolicę */
const VIEWINGS = 6
/** Co który przywieziony towar ściąga jedną osobę na zakupy */
const SHOPPERS = 0.1

/** Dodaje to, co dają budynki. Liczone na nowo po każdej zmianie zabudowy. */
export function sumsOf(g: Game, t: Town): TownSums {
  const known = g.world.townSums.get(t.id)
  if (known) return known
  const sums: TownSums = {housing: 0, jobs: 0, mood: 0, customers: 0, visitors: 0, homes: [], huts: []}
  for (const id of g.world.townBuildings.get(t.id) ?? []) {
    const b = g.world.buildings.get(id)!
    const type = buildingType(b.type)
    // Gminny sklep prowadzi się sam: nie zabiera klientów ani ludzi do pracy sklepom graczy
    if (b.owner === null && !type.housing) continue
    sums.jobs += type.jobs ?? 0
    sums.mood += type.mood ?? 0
    sums.customers += customersOf(type)
    if (tradeOf(type) === 'turysci') sums.visitors += type.visitors ?? 0
    if (!type.housing) continue
    sums.housing += type.housing
    ;(b.owner === null ? sums.huts : sums.homes).push(b)
  }
  // Pięć parków to nie pięć razy więcej: każdy następny cieszy trochę mniej
  sums.mood = MOOD_TOP * (1 - Math.exp(-sums.mood / MOOD_TOP))
  g.world.townSums.set(t.id, sums)
  return sums
}

export const staffOf = (t: Town, jobs: number): number => (jobs ? Math.min(1, (t.population * WORKERS + t.commuters) / jobs) : 0)

const walkers = (t: Town): number => WALK_IN * Math.max(0, 1 - t.population / WALK_TOWN)

/** Ilu mieszkańców przybywa na minutę: kto przyjedzie albo przyjdzie, zostaje tylko tam, gdzie jest wolne mieszkanie */
export function paceOf(g: Game, t: Town): number {
  const {housing, mood} = sumsOf(g, t)
  if (t.population >= housing) return 0
  return walkers(t) + (t.commuters / (COMMUTE_SECONDS / 60)) * SETTLE_SHARE * (1 + mood)
}

const space = (b: Building): number => buildingType(b.type).housing! - (b.people ?? 0)

/** Wolne mieszkanie dla jednej rodziny, w najładniejszej okolicy z tych, które obejrzy */
function findHome(g: Game, homes: readonly Building[]): Building | null {
  let best: Building | null = null
  let score = 0
  const look = (b: Building): void => {
    if (space(b) <= 0) return
    const s = appealOf(aroundOf(g, b))
    if (s <= score) return
    best = b
    score = s
  }
  const from = Math.floor(g.random() * homes.length)
  // W dużym mieście wystarczy obejrzeć kilka; dopiero gdy wszystkie są pełne, szuka się po kolei
  for (let i = 0; i < Math.min(VIEWINGS, homes.length); i++) look(homes[Math.floor((from + (i * homes.length) / VIEWINGS) % homes.length)]!)
  for (let i = 0; !best && i < homes.length; i++) look(homes[(from + i) % homes.length]!)
  return best
}

/** Wprowadza ludzi do wolnych mieszkań i mówi, ilu znalazło dach nad głową */
export function moveIn(g: Game, t: Town, people: number): number {
  const {homes, huts, housing} = sumsOf(g, t)
  let left = Math.min(people, Math.round(housing - t.population))
  const rank = townRank(t.population)
  let moved = 0
  while (left > 0) {
    // O dom gracza ktoś dba, więc chaty gminy zostają na koniec
    const b = findHome(g, homes) ?? findHome(g, huts)
    if (!b) break
    const n = Math.min(left, FAMILY, space(b))
    const owner = b.owner === null ? undefined : g.sessions.get(b.owner)?.player
    if (owner && !b.people && g.ready(owner, 'lokatorzy', 45_000))
      g.toast(owner, msg('{dom}: są pierwsi lokatorzy', {dom: msg(buildingType(b.type).name)}), 'dobrze')
    b.people = (b.people ?? 0) + n
    g.world.touch('budynek', b)
    moved += n
    left -= n
  }
  if (!moved) return 0
  t.population += moved
  g.townsChanged.add(t)
  g.world.touch('miasto', t)
  // Wyższą rangę widać na miejscu, więc słyszą o niej ci, którzy są w pobliżu, i burmistrz
  if (townRank(t.population) !== rank) {
    const here = chunkAt(t.x, t.y)
    for (const s of g.sessions.values())
      if (s.player.id === t.owner || s.chunks.has(here))
        g.toast(s.player, msg('{miasto}: to już {ranga}', {miasto: t.name, ranga: msg(TOWN_RANKS[townRank(t.population)]![1])}), 'dobrze')
  }
  return moved
}

/** Ułamki rodzin, które jeszcze się nie uzbierały */
const knocking = new WeakMap<Town, number>()

function settle(g: Game, t: Town, n: number): void {
  if (t.population >= sumsOf(g, t).housing) {
    knocking.delete(t)
    return
  }
  const waiting = (knocking.get(t) ?? 0) + n
  const whole = Math.floor(waiting)
  knocking.set(t, waiting - whole)
  if (whole) moveIn(g, t, whole)
}

/** Ktoś przyjechał: szuka pracy i zakupów, a co czwarty także mieszkania */
export function welcomeArrivals(g: Game, t: Town, n: number): void {
  t.commuters += n
  settle(g, t, n * SETTLE_SHARE * (1 + sumsOf(g, t).mood))
  g.townsChanged.add(t)
  g.world.touch('miasto', t)
}

/** Towar w sklepach też przyciąga ludzi */
export function boost(g: Game, t: Town, goods: Goods, n: number): void {
  t.stock[goods] = (t.stock[goods] ?? 0) + n
  welcomeArrivals(g, t, n * SHOPPERS)
}

export function stepTowns(g: Game, dt: number): void {
  for (const t of g.world.towns.values()) {
    const walking = t.population < WALK_TOWN && t.population < sumsOf(g, t).housing
    if (walking) settle(g, t, (walkers(t) / 60) * dt)
    if (t.commuters > 0.5) {
      t.commuters *= 1 - dt / COMMUTE_SECONDS
      g.world.touch('miasto', t)
    } else t.commuters = 0
    staffBuildings(g, t)
  }
}

const staffed = new WeakMap<TownSums, number>()

function staffBuildings(g: Game, t: Town): void {
  const sums = sumsOf(g, t)
  if (!sums.jobs) return
  const staff = Math.round(staffOf(t, sums.jobs) * 20) / 20
  // Dopóki obsada i zabudowa są te same, nie ma po co przeglądać całego miasta
  if (staffed.get(sums) === staff) return
  staffed.set(sums, staff)
  for (const id of g.world.townBuildings.get(t.id) ?? []) {
    const b = g.world.buildings.get(id)!
    if (!buildingType(b.type).jobs || b.staff === staff) continue
    b.staff = staff
    g.world.touch('budynek', b)
    g.out.chunk(chunkAt(b.x, b.y), 'budynek', g.buildingInfo(b))
  }
}

/** Po zmianie granic stacje z okolicy mogą zacząć obsługiwać inną miejscowość */
export function adoptStations(g: Game, x: number, y: number, radius: number): void {
  for (const id of g.world.stationGrid.near(x, y, radius + STATION_TOWN_REACH)) {
    const s = g.world.stations.get(id)!
    const town = g.world.townNear(s.x, s.y)?.id ?? null
    if (town === s.town) continue
    s.town = town
    g.world.touch('stacja', s)
    g.stationsChanged.add(s)
  }
}

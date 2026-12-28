import {MAYOR_VALUE, PLOT} from '../../shared/balance.ts'
import {BUILDINGS, buildingType} from '../../shared/catalog/buildings.ts'
import {chunkAt, distance, DX, DY, type Point, SIDES, tileKey} from '../../shared/geo.ts'
import {msg} from '../../shared/i18n/tlumacz.ts'
import {foundingPlots} from '../../shared/miasta.ts'
import {villageName} from '../../shared/names.ts'
import {NAME_LIMIT} from '../../shared/nazwy.ts'
import type {Place, RankingRow, TownDetails} from '../../shared/protocol.ts'
import {fold} from '../../shared/slownictwo.ts'
import {isWater, START_SHOPS} from '../../shared/worldgen.ts'
import {landPrice, plotAt} from '../../shared/ziemia.ts'
import {type Game, refuse} from '../game.ts'
import {adoptStations, paceOf, staffOf, sumsOf} from '../sim/towns.ts'
import {totalIncome} from '../sim/ziemia.ts'
import type {Building, Player, Town} from '../types.ts'
import {annex} from './budynki.ts'
import {properName, rename as giveName, spreadTownName} from './nazwy.ts'
import {neighboursOf} from './unia.ts'

const theTown = (g: Game, id: number): Town => g.world.towns.get(id) ?? refuse('Nie ma takiej miejscowości')

/** Nazwę i burmistrza widać na mapie, więc zmianę dostają wszyscy */
export const proclaim = (g: Game, t: Town): void => {
  g.world.touch('miasto', t)
  g.out.all('miasta', [g.townInfo(t)])
}

// --- Burmistrz ---

/** Ile kto ma w tej miejscowości w ziemi i budynkach */
function sharesOf(g: Game, t: Town): Map<number, number> {
  const w = g.world
  const out = new Map<number, number>()
  const add = (owner: number, value: number): void => void out.set(owner, (out.get(owner) ?? 0) + value)
  for (const plot of t.plots) {
    const deed = w.parcel(plot)
    if (deed) add(deed.owner, landPrice(w.gen, plot))
  }
  for (const id of w.townBuildings.get(t.id) ?? []) {
    const b = w.buildings.get(id)!
    if (b.owner !== null) add(b.owner, buildingType(b.type).price ?? 0)
  }
  return out
}

/** Rządzi ten, kto ma najwięcej. Przy remisie zostaje dotychczasowy burmistrz. */
function leader(shares: Map<number, number>, now: number | null): number | null {
  let best = now !== null && shares.has(now) ? now : null
  let most = best === null ? MAYOR_VALUE - 1 : Math.max(MAYOR_VALUE - 1, shares.get(best)!)
  for (const [owner, value] of shares) {
    if (value <= most) continue
    best = owner
    most = value
  }
  return best
}

/** Ta z dwóch, która zostaje po połączeniu. Przy remisie wynik nie może zależeć od tego, kto pyta. */
export const larger = (a: Town, b: Town): Town => ((a.population === b.population ? a.id < b.id : a.population > b.population) ? a : b)

/** Kto rządziłby po połączeniu: zgoda na nie bywa zgodą na oddanie urzędu, więc trzeba to wiedzieć wcześniej */
export function mayorAfter(g: Game, a: Town, b: Town): number | null {
  const shares = sharesOf(g, a)
  for (const [owner, value] of sharesOf(g, b)) shares.set(owner, (shares.get(owner) ?? 0) + value)
  return leader(shares, larger(a, b).owner)
}

export function electMayor(g: Game, t: Town): void {
  const best = leader(sharesOf(g, t), t.owner)
  if (best === t.owner) return
  const old = t.owner === null ? undefined : g.world.players.get(t.owner)
  t.owner = best
  proclaim(g, t)
  if (old) g.toast(old, msg('{miasto}: rządzi tu już ktoś inny', {miasto: t.name}), 'zle')
  const mayor = best === null ? undefined : g.world.players.get(best)
  if (!mayor) return
  g.toast(mayor, msg('{miasto}: urząd burmistrza jest twój', {miasto: t.name}), 'dobrze')
  if (!mayor.stats.miasta) g.out.player(mayor.id, 'nazwij', t.id)
  countRuled(g, mayor)
}

/** Licznik pamięta najlepszy wynik, więc oddawanie i odbieranie jednej wsi niczego nie nabija */
function countRuled(g: Game, mayor: Player): void {
  let ruled = 0
  for (const t of g.world.towns.values()) if (t.owner === mayor.id) ruled++
  const more = ruled - (mayor.stats.miasta ?? 0)
  if (more > 0) g.bump(mayor, 'miasta', more)
}

// --- Nowa osada ---

/** Dwie takie same nazwy na mapie myliłyby wszystkich; `besides` to miejscowości, które i tak zmieniają nazwę */
export function needFreeName(g: Game, name: string, besides: readonly Town[] = []): void {
  for (const t of g.world.towns.values()) if (!besides.includes(t) && fold(t.name) === fold(name)) refuse('Ta nazwa jest już zajęta')
}

/**
 * Nazwa dla nowej osady: wpisana przez gracza albo wylosowana, gdy pole zostało puste. Gracz nie zna wszystkich wsi na mapie,
 * więc zajęta nazwa nie zatrzymuje budowy, tylko dostaje numer, tak jak wsie z generatora.
 */
export function nameForNew(g: Game, name: string): string {
  const taken = new Set([...g.world.towns.values()].map(t => fold(t.name)))
  if (name.trim()) {
    const clean = properName(name, NAME_LIMIT.miasto)
    for (const mark of ['', ' II', ' III', ' IV', ' V']) {
      const one = clean.slice(0, NAME_LIMIT.miasto - mark.length).trim() + mark
      if (!taken.has(fold(one))) return one
    }
    refuse('Ta nazwa jest już zajęta')
  }
  for (let i = 0; i < 40; i++) {
    const drawn = villageName(g.random)
    if (!taken.has(fold(drawn))) return drawn
  }
  return `Osada ${g.world.towns.size + 1}`
}

/** Dom z dala od innych to nowa osada, a kto go stawia, zostaje jej burmistrzem. Działki dostaje od razu, żeby było widać granicę. */
export function foundTown(g: Game, p: Player, name: string, x: number, y: number, plots: readonly number[]): Town {
  const t: Town = {
    id: g.world.newId(),
    site: null,
    name,
    x,
    y,
    population: 0,
    commuters: 0,
    owner: p.id,
    founded: g.time,
    plots: [],
    stock: {}
  }
  g.world.addTown(t)
  // Najpierw nazwa, potem granica: klient podpisuje nią tablice
  proclaim(g, t)
  annex(
    g,
    t,
    foundingPlots(plot => g.world.plots.get(plot), plots)
  )
  countRuled(g, p)
  g.experience(p, 20)
  return t
}

/** Osada założona przez gracza, z której zniknął ostatni dom, znika z mapy. Wsie z generatora zostają. */
export function dissolve(g: Game, t: Town): void {
  if (t.site !== null || t.sites?.length || g.world.townBuildings.get(t.id)?.size) return
  g.world.removeTown(t)
  g.townsChanged.delete(t)
  adoptStations(g, t.x, t.y, PLOT * 6)
  g.out.all('bez-miasta', t.id, null)
}

export function rename(g: Game, p: Player, id: number, form: {name: unknown; price: unknown}): undefined {
  const t = theTown(g, id)
  if (t.owner !== p.id) refuse('Nazwę zmienia tylko burmistrz')
  const taken = (name: string): boolean => [...g.world.towns.values()].some(other => other !== t && fold(other.name) === fold(name))
  // Cena rośnie z ludnością, więc ekran mógł pamiętać starą; po odmowie ma już nową
  g.out.player(p.id, 'miasta', [g.townInfo(t)])
  const old = giveName(g, p, t, {co: 'miasto', population: Math.floor(t.population)}, form, {built: t.founded, taken})
  const places: Place[] = []
  for (const s of g.world.stations.values()) {
    if (s.town !== t.id || !s.name.startsWith(old)) continue
    s.name = t.name + s.name.slice(old.length)
    g.world.touch('stacja', s)
    g.stationsChanged.add(s)
    places.push(g.placeOf(s.id)!)
  }
  proclaim(g, t)
  if (places.length) g.out.all('nazwy', places)
  spreadTownName(g, t, old)
  g.out.chunk(chunkAt(t.x, t.y), 'megafon', msg('Uwaga, uwaga! {stara} to od dziś {nowa}. Pieczątki już jadą.', {stara: old, nowa: t.name}))
}

// --- Opisy ---

export function details(g: Game, id: number): TownDetails {
  const t = theTown(g, id)
  const {housing, jobs, mood} = sumsOf(g, t)
  return {
    ...g.townInfo(t),
    shares: [...sharesOf(g, t)]
      .map(([owner, value]) => ({id: owner, name: g.nameOf(owner), country: g.countryOf(owner), value}))
      .sort((a, b) => b.value - a.value)
      .slice(0, 5),
    housing,
    jobs,
    staff: Math.round(staffOf(t, jobs) * jobs),
    mood,
    pace: paceOf(g, t),
    plots: t.plots.length,
    stock: t.stock,
    fees: Math.floor(t.fees ?? 0),
    districts: (t.districts ?? []).map(d => d.name),
    neighbours: neighboursOf(g, t)
  }
}

export function ranking(g: Game): RankingRow[] {
  const towns = new Map<number, number>()
  for (const t of g.world.towns.values()) if (t.owner !== null) towns.set(t.owner, (towns.get(t.owner) ?? 0) + 1)
  return [...g.world.players.values()]
    .sort((a, b) => (b.stats.pasazerowie ?? 0) - (a.stats.pasazerowie ?? 0) || b.money - a.money)
    .slice(0, 20)
    .map(p => ({
      id: p.id,
      name: p.name,
      look: p.look,
      country: p.country ?? '',
      level: p.level,
      money: p.money,
      passengers: p.stats.pasazerowie ?? 0,
      towns: towns.get(p.id) ?? 0,
      income: Math.round(totalIncome(g, p.id))
    }))
}

// --- Początek gry ---

/** Nowa osoba ma mieć co kupić, więc gdy wieś jest rozebrana, następni zaczynają w kolejnej */
const FREE_PLOTS = 5

/** Wieś, w której pojawi się nowa osoba: najbliżej środka świata z tych, gdzie zostało trochę wolnej ziemi */
export function spawnVillage(g: Game): Town {
  const w = g.world
  const now = w.towns.get(w.spawnTown ?? -1)!
  const free = (t: Town): boolean => t.plots.filter(plot => !w.parcels.has(plot)).length >= FREE_PLOTS
  let best = now
  let near = Infinity
  for (const t of free(now) ? [] : w.towns.values()) {
    const far = Math.hypot(t.x, t.y)
    if (t.site === null || far >= near || !free(t)) continue
    best = t
    near = far
  }
  if (best !== now) w.setSpawn(best)
  openShops(g, best)
  return best
}

/** Najdalej tyle pól od rynku stoją sklepy z pierwszych celów */
const START_REACH = 15

/**
 * Kram, szopa i ciucholand muszą być tam, gdzie ktoś zaczyna. Wieś mogła powstać przed nimi, mieć z przydziału inne sklepy
 * albo zostać zabudowana co do pola, więc miejsca szuka się też za jej granicą.
 */
export function openShops(g: Game, t: Town): void {
  const w = g.world
  const around = [...w.buildingGrid.near(t.x, t.y, START_REACH)].map(id => w.buildings.get(id)!)
  const open = new Set(around.filter(b => distance(b.x, b.y, t.x, t.y) <= START_REACH).map(b => b.type))
  for (const type of START_SHOPS) {
    if (open.has(type) || !BUILDINGS.has(type)) continue
    const at = startLot(g, t)
    if (!at) return
    const town = w.townAt(at.x, at.y) ?? t
    if (!w.townAt(at.x, at.y)) annex(g, t, [plotAt(at.x, at.y)])
    const b: Building = {id: w.newId(), type, ...at, town: town.id, owner: null, stock: {}, staff: 0}
    w.addBuilding(b)
    w.touch('miasto', town)
    g.out.chunk(chunkAt(b.x, b.y), 'budynek', g.buildingInfo(b))
  }
}

/** Wolne pole najbliżej rynku, do którego da się z niego dojść: przy drodze, a gdy tam wszystko zajęte, to na trawie */
function startLot(g: Game, t: Town): Point | null {
  const w = g.world
  const people = w.crowd()
  const seen = new Set([tileKey(t.x, t.y)])
  const queue: Point[] = [{x: t.x, y: t.y}]
  let best: Point | null = null
  let least = Infinity
  for (const {x, y} of queue) {
    for (const d of SIDES) {
      const q = {x: x + DX[d], y: y + DY[d]}
      const key = tileKey(q.x, q.y)
      const far = distance(q.x, q.y, t.x, t.y)
      if (seen.has(key) || far > START_REACH) continue
      seen.add(key)
      // Po lodzie dojdzie się tylko zimą
      const dry = !isWater(w.kind(q.x, q.y)) || w.bridgeInfo(q.x, q.y) !== undefined
      if (!dry || w.blocked(q.x, q.y) || !g.canStand(q.x + 0.5, q.y + 0.5)) continue
      queue.push(q)
      const rank = far + (w.byRoad(q.x, q.y) ? 0 : START_REACH)
      if (rank >= least || people.has(key) || !w.vacant(q.x, q.y)) continue
      least = rank
      best = q
    }
  }
  return best
}

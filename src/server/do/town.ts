import {FOUND_COST, FOUND_SPACING, MAYOR_VALUE, PLOT} from '../../shared/balance.ts'
import {buildingType} from '../../shared/catalog/buildings.ts'
import {chunkAt, distance, DX, DY, SIDES} from '../../shared/geo.ts'
import {COBBLES, improves} from '../../shared/drogi.ts'
import {msg} from '../../shared/i18n/tlumacz.ts'
import {NAME_LIMIT} from '../../shared/nazwy.ts'
import type {Place, RankingRow, TownDetails} from '../../shared/protocol.ts'
import {fold} from '../../shared/slownictwo.ts'
import {isBuildable, Terrain} from '../../shared/worldgen.ts'
import {landPrice, plotAt, quotePlots} from '../../shared/ziemia.ts'
import {type Game, refuse} from '../game.ts'
import {paceOf, staffOf, sumsOf} from '../sim/towns.ts'
import {totalIncome} from '../sim/ziemia.ts'
import type {Player, Town} from '../types.ts'
import {widen} from './budynki.ts'
import {properName, rename as giveName, spreadTownName} from './nazwy.ts'
import {needNear, needTool} from './wejscie.ts'
import {agreed, needRoom, takeLand} from './ziemia.ts'

const theTown = (g: Game, id: number): Town => g.world.towns.get(id) ?? refuse('Nie ma takiej miejscowości')

/** Nazwę i burmistrza widać na mapie, więc zmianę dostają wszyscy */
const proclaim = (g: Game, t: Town): void => {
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
export function electMayor(g: Game, t: Town): void {
  const shares = sharesOf(g, t)
  let best = t.owner !== null && shares.has(t.owner) ? t.owner : null
  let most = best === null ? MAYOR_VALUE - 1 : Math.max(MAYOR_VALUE - 1, shares.get(best)!)
  for (const [owner, value] of shares) {
    if (value <= most) continue
    best = owner
    most = value
  }
  if (best === t.owner) return
  const old = t.owner === null ? undefined : g.world.players.get(t.owner)
  t.owner = best
  proclaim(g, t)
  if (old) g.toast(old, msg('{miasto}: rządzi tu już ktoś inny', {miasto: t.name}), 'zle')
  const mayor = best === null ? undefined : g.world.players.get(best)
  if (!mayor) return
  g.toast(mayor, msg('{miasto}: urząd burmistrza jest twój', {miasto: t.name}), 'dobrze')
  if (!mayor.stats.miasta) g.out.player(mayor.id, 'nazwij', t.id)
  let ruled = 0
  for (const other of g.world.towns.values()) if (other.owner === mayor.id) ruled++
  // Licznik pamięta najlepszy wynik, więc oddawanie i odbieranie jednej wsi niczego nie nabija
  const more = ruled - (mayor.stats.miasta ?? 0)
  if (more > 0) g.bump(mayor, 'miasta', more)
}

// --- Nowa osada ---

export function found(g: Game, p: Player, x: number, y: number, name: string): number {
  needTool(p, 'miasto')
  needNear(p, x, y, 20)
  const w = g.world
  const clean = properName(name, NAME_LIMIT.miasto)
  for (const t of w.towns.values()) {
    if (distance(t.x, t.y, x, y) < FOUND_SPACING) refuse(msg('Za blisko: {miasto}', {miasto: t.name}))
    if (fold(t.name) === fold(clean)) refuse('Ta nazwa jest już zajęta')
  }
  const market = new Set<number>()
  for (let dx = -2; dx <= 2; dx++) {
    for (let dy = -2; dy <= 2; dy++) {
      const kind = w.kind(x + dx, y + dy)
      if (!isBuildable(kind) || kind === Terrain.HILL) refuse('Potrzebny jest płaski, suchy kawałek 5 na 5 pól')
      if (w.blocked(x + dx, y + dy) || w.rail(x + dx, y + dy)) refuse('Rynek potrzebuje pustego miejsca 5 na 5 pól')
      market.add(plotAt(x + dx, y + dy))
    }
  }
  const land = agreed(g, quotePlots(w, p.id, [...market]))
  needRoom(g, p, land.buy.length)
  g.charge(p, FOUND_COST + land.cost)
  const t: Town = {
    id: w.newId(),
    site: null,
    name: clean,
    x,
    y,
    population: 0,
    commuters: 0,
    owner: p.id,
    founded: g.time,
    plots: [],
    stock: {}
  }
  w.addTown(t)
  const around: number[] = []
  for (let px = -1; px <= 1; px++) for (let py = -1; py <= 1; py++) around.push(plotAt(x + px * PLOT, y + py * PLOT))
  takeLand(g, p, land, false)
  const cross = SIDES.flatMap(d => [0, 1, 2].map(i => ({x: x + DX[d] * i, y: y + DY[d] * i})))
  // Kto już wcześniej położył tu coś lepszego, nie traci tego na rzecz bruku
  for (const q of cross) if (improves(w, q.x, q.y, COBBLES)) w.setTile('surface', q.x, q.y, COBBLES)
  for (const d of SIDES) for (let i = 0; i < 2; i++) w.link('road', x + DX[d] * i, y + DY[d] * i, d)
  g.sendTiles(cross)
  widen(g, t, around, around[0]!, around[0]!)
  proclaim(g, t)
  g.bump(p, 'miasta')
  g.experience(p, 60)
  return t.id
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
    places.push(g.placeOf(-s.id)!)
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
    stock: t.stock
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
  if (free(now)) return now
  let best = now
  let near = Infinity
  for (const t of w.towns.values()) {
    const far = Math.hypot(t.x, t.y)
    if (t.site === null || far >= near || !free(t)) continue
    best = t
    near = far
  }
  if (best !== now) w.setSpawn(best)
  return best
}

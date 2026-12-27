import {
  FOUND_COST,
  FOUND_POPULATION,
  FOUND_SPACING,
  PLOT,
  plotCost,
  PRICE_MAX,
  PRICE_MIN,
  PROTECTION_MS,
  REFUND
} from '../../shared/balance.ts'
import {BUILDINGS, type BuildingType} from '../../shared/catalog/buildings.ts'
import {cleanName} from '../../shared/characters.ts'
import {chunkAt, distance, DX, DY, SIDES, tileKey, tileOf} from '../../shared/geo.ts'
import type {RankingRow, TownDetails} from '../../shared/protocol.ts'
import {isBuildable, isWater, Terrain} from '../../shared/worldgen.ts'
import {needNear, needTool} from '../actions.ts'
import {type Game, refuse} from '../game.ts'
import {growHouse, townDetails} from '../sim/towns.ts'
import type {Building, Player, Town} from '../types.ts'
import {plotOrigin, World} from '../world.ts'

const MAX_PLOTS = 400
const TOWN_NAME = 24

const theTown = (g: Game, id: number): Town => g.world.towns.get(id) ?? refuse('Nie ma takiego miasta')
const ownTown = (g: Game, p: Player, id: number): Town => {
  const t = theTown(g, id)
  return t.owner === p.id ? t : refuse('To nie twoje miasto')
}

/** Nazwę i właściciela widać na mapie, więc zmianę dostają wszyscy */
const proclaim = (g: Game, t: Town): void => {
  g.world.touch('miasto', t)
  g.out.all('miasta', [g.townInfo(t)])
}

export function found(g: Game, p: Player, x: number, y: number, name: string): number {
  needTool(p, 'miasto')
  needNear(p, x, y, 20)
  const w = g.world
  const clean = cleanName(name, '', TOWN_NAME) || refuse('Miasto potrzebuje nazwy')
  for (const t of w.towns.values()) {
    if (distance(t.x, t.y, x, y) < FOUND_SPACING) refuse(`Za blisko: ${t.name}`)
    if (t.name.toLowerCase() === clean.toLowerCase()) refuse('Taka nazwa już jest na mapie')
  }
  for (let dx = -2; dx <= 2; dx++) {
    for (let dy = -2; dy <= 2; dy++) {
      const kind = w.kind(x + dx, y + dy)
      if (!isBuildable(kind) || kind === Terrain.HILL) refuse('Potrzebny jest płaski, suchy kawałek 5 na 5 pól')
      if (w.blocked(x + dx, y + dy) || w.rail(x + dx, y + dy)) refuse('Rynek potrzebuje pustego miejsca 5 na 5 pól')
    }
  }
  g.charge(p, FOUND_COST)
  const t: Town = {
    id: w.newId(),
    site: null,
    name: clean,
    x,
    y,
    population: FOUND_POPULATION,
    commuters: 0,
    owner: p.id,
    priceFactor: 2,
    invested: FOUND_COST,
    founded: g.time,
    protectedUntil: g.time + PROTECTION_MS,
    plots: [],
    stock: {}
  }
  for (let px = -1; px <= 1; px++) {
    for (let py = -1; py <= 1; py++) {
      const key = tileKey(Math.floor(x / PLOT) + px, Math.floor(y / PLOT) + py)
      if (!w.plots.has(key)) t.plots.push(key)
    }
  }
  w.addTown(t)
  for (const d of SIDES) for (let i = 0; i < 2; i++) w.link('road', x + DX[d] * i, y + DY[d] * i, d)
  const tiles = SIDES.flatMap(d => [0, 1, 2].map(i => ({x: x + DX[d] * i, y: y + DY[d] * i})))
  g.sendTiles(tiles)
  sendPlots(g, t.plots, t.id)
  for (let i = 0; i < 3; i++) growHouse(g, t)
  w.setSpawn(t)
  adoptStations(g)
  proclaim(g, t)
  g.bump(p, 'miasta')
  g.experience(p, 60)
  return t.id
}

const sendPlots = (g: Game, plots: number[], town: number): void => {
  for (const plot of plots) {
    const o = plotOrigin(plot)
    g.out.chunk(chunkAt(o.x, o.y), 'dzialki', [[plot, town]])
  }
}

/** Po zmianie granic stacje z okolicy mogą zacząć obsługiwać inne miasto */
function adoptStations(g: Game): void {
  for (const s of g.world.stations.values()) {
    const town = g.world.townNear(s.x, s.y)?.id ?? null
    if (town === s.town) continue
    s.town = town
    g.world.touch('stacja', s)
    g.stationsChanged.add(s)
  }
}

export function rename(g: Game, p: Player, id: number, name: string): undefined {
  const t = ownTown(g, p, id)
  const clean = cleanName(name, '', TOWN_NAME) || refuse('Miasto potrzebuje nazwy')
  for (const other of g.world.towns.values())
    if (other !== t && other.name.toLowerCase() === clean.toLowerCase()) refuse('Taka nazwa już jest na mapie')
  const old = t.name
  t.name = clean
  for (const s of g.world.stations.values()) {
    if (s.town !== t.id || !s.name.startsWith(old)) continue
    s.name = clean + s.name.slice(old.length)
    g.world.touch('stacja', s)
    g.stationsChanged.add(s)
  }
  proclaim(g, t)
}

/** Miasto rośnie z każdą sekundą, więc cena z ekranu jest zawsze trochę stara. Do tej różnicy obowiązuje ta z ekranu. */
const PRICE_DRIFT = 1.05

/** `price` to kwota, którą kupujący widział: nigdy nie bierzemy więcej bez pytania */
export function buy(g: Game, p: Player, id: number, price: number): undefined {
  const t = theTown(g, id)
  if (t.owner === p.id) refuse('To już twoje miasto')
  needNear(p, t.x, t.y)
  const current =
    g.townPrice(t) ??
    refuse(t.protectedUntil > g.time ? 'Miasto jest jeszcze pod ochroną' : 'To jedyne miasto tej osoby, nie można go zabrać')
  if (!(current <= price * PRICE_DRIFT)) refuse(`Cena wzrosła do ${current.toLocaleString('pl-PL')} zł`)
  const now = Math.min(current, Math.round(price))
  g.charge(p, now)
  const seller = t.owner === null ? undefined : g.world.players.get(t.owner)
  if (seller) {
    g.earn(seller, now)
    if (g.isOnline(seller.id)) g.toast(seller, `${p.name} kupuje ${t.name} za ${now.toLocaleString('pl-PL')} zł`, 'info')
  }
  t.owner = p.id
  t.priceFactor = 2
  t.protectedUntil = g.time + PROTECTION_MS
  proclaim(g, t)
  g.bump(p, 'miasta')
  g.experience(p, 40)
}

export function setPrice(g: Game, p: Player, id: number, factor: number): undefined {
  const t = ownTown(g, p, id)
  if (!(factor >= PRICE_MIN && factor <= PRICE_MAX)) refuse(`Cena może wynosić od ${PRICE_MIN} do ${PRICE_MAX} wycen`)
  t.priceFactor = Math.round(factor * 10) / 10
  proclaim(g, t)
}

/** Dokłada działkę do granic miasta albo ją oddaje */
export function togglePlot(g: Game, p: Player, id: number, plot: number): undefined {
  const t = ownTown(g, p, id)
  const w = g.world
  const {x: px, y: py} = tileOf(plot)
  const o = plotOrigin(plot)
  needNear(p, o.x, o.y)
  const holder = w.plots.get(plot)
  if (holder === t.id) {
    if (tileKey(Math.floor(t.x / PLOT), Math.floor(t.y / PLOT)) === plot) refuse('Rynek musi zostać w mieście')
    for (let x = o.x; x < o.x + PLOT; x++) {
      for (let y = o.y; y < o.y + PLOT; y++) {
        const b = w.buildings.get(w.occupied.get(tileKey(x, y)) ?? -1)
        if (b?.town === t.id) refuse('Na tej działce coś stoi')
      }
    }
    w.dropPlot(t, plot)
    sendPlots(g, [plot], 0)
    g.earn(p, plotCost(t.plots.length) * REFUND)
  } else {
    if (holder !== undefined) refuse(`Ta działka należy do: ${theTown(g, holder).name}`)
    if (!SIDES.some(d => w.plots.get(tileKey(px + DX[d], py + DY[d])) === t.id)) refuse('Granica musi być w jednym kawałku')
    if (t.plots.length >= MAX_PLOTS) refuse('Większe miasto się nie zmieści')
    const cost = plotCost(t.plots.length)
    g.charge(p, cost)
    t.invested += cost
    w.addPlot(t, plot)
    sendPlots(g, [plot], t.id)
  }
  adoptStations(g)
}

const nearWater = (g: Game, type: BuildingType, x: number, y: number): boolean => {
  const reach = type.nearWater ?? 0
  for (let dx = -reach; dx < type.size + reach; dx++) {
    for (let dy = -reach; dy < type.size + reach; dy++) {
      const kind = g.world.kind(x + dx, y + dy)
      if (isWater(kind) && kind !== Terrain.RIVER) return true
    }
  }
  return false
}

export function construct(g: Game, p: Player, id: string, x: number, y: number): number {
  const w = g.world
  const type = BUILDINGS.get(id) ?? refuse('Nie ma takiego budynku')
  if (type.price === null) return refuse('Domy stawiają się same, gdy przybywa ludzi')
  if (type.level > p.level) refuse(`${type.name}: od poziomu ${type.level}`)
  needNear(p, x, y)
  const tiles = World.footprint(type, x, y)
  const deposit = type.deposit ? w.deposits.get(tileKey(x, y)) : undefined
  if (type.deposit && (deposit?.resource !== type.deposit || deposit.x !== x || deposit.y !== y)) refuse('To stawia się dokładnie na złożu')
  let town: Town | null = null
  for (const [tx, ty] of tiles) {
    if (w.occupied.has(tileKey(tx, ty)) || (!type.deposit && w.deposits.has(tileKey(tx, ty)))) refuse('Coś tu stoi')
    if (w.rail(tx, ty) || w.tram(tx, ty) || w.road(tx, ty)) refuse('Tędy ktoś jeździ')
    if (type.deposit) continue
    if (!isBuildable(w.kind(tx, ty))) refuse('Za mokro albo za stromo')
    town = w.townAt(tx, ty)
    if (town?.owner !== p.id) refuse('Budować można w granicach swojego miasta')
  }
  if (type.nearWater && !nearWater(g, type, x, y)) refuse('Kurort musi stać nad jeziorem albo morzem')
  g.charge(p, type.price)
  const b: Building = {id: w.newId(), type: id, x, y, town: town?.id ?? null, owner: p.id, stock: {}, staff: type.deposit ? 1 : 0}
  w.addBuilding(b)
  if (town) {
    town.invested += type.price
    w.touch('miasto', town)
    g.townsChanged.add(town)
  }
  g.out.chunk(chunkAt(x, y), 'budynek', g.buildingInfo(b))
  g.bump(p, 'budynki')
  if (type.group === 'kurort') g.bump(p, 'kurorty')
  g.experience(p, 10 + type.price / 200)
  return b.id
}

export function demolish(g: Game, p: Player, id: number): undefined {
  const b = g.world.buildings.get(id) ?? refuse('Nie ma takiego budynku')
  const town = b.town === null ? null : theTown(g, b.town)
  if (b.owner !== p.id && town?.owner !== p.id) refuse('To nie twój budynek')
  needNear(p, b.x, b.y)
  const price = BUILDINGS.get(b.type)!.price ?? 0
  g.world.removeBuilding(b)
  if (town) {
    town.invested = Math.max(0, town.invested - price)
    g.world.touch('miasto', town)
    g.townsChanged.add(town)
  }
  g.out.chunk(chunkAt(b.x, b.y), 'bez-budynku', b.id)
  g.earn(p, price * REFUND)
}

export const details = (g: Game, id: number): TownDetails => townDetails(g, theTown(g, id))

export function ranking(g: Game): RankingRow[] {
  const towns = new Map<number, number>()
  for (const t of g.world.towns.values()) if (t.owner !== null) towns.set(t.owner, (towns.get(t.owner) ?? 0) + 1)
  return [...g.world.players.values()]
    .map(p => ({id: p.id, name: p.name, level: p.level, money: p.money, passengers: p.stats.pasazerowie ?? 0, towns: towns.get(p.id) ?? 0}))
    .sort((a, b) => b.passengers - a.passengers || b.money - a.money)
    .slice(0, 20)
}

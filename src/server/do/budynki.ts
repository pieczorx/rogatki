import {MAX_MARGIN, PLOT, REFUND, TOWN_REACH} from '../../shared/balance.ts'
import {shoreTrouble, waterNear} from '../../shared/brzeg.ts'
import {BUILDINGS, type BuildingType, buildingType} from '../../shared/catalog/buildings.ts'
import {GOODS, type Goods} from '../../shared/catalog/types.ts'
import {appealOf} from '../../shared/czynsz.ts'
import {chunkAt, distance, inWorld, type Point, tileKey, tileOf} from '../../shared/geo.ts'
import {msg, type Said} from '../../shared/i18n/tlumacz.ts'
import {startMargin} from '../../shared/jazda.ts'
import {cellsOf, fitsUnder} from '../../shared/obrys.ts'
import type {BuildingDetails} from '../../shared/protocol.ts'
import {isBuildable, isRock} from '../../shared/worldgen.ts'
import {plotCorner, plotsUnder, quotePlots} from '../../shared/ziemia.ts'
import {type Game, refuse} from '../game.ts'
import {adoptStations, moveIn} from '../sim/towns.ts'
import {aroundOf, incomeOf, totalIncome} from '../sim/ziemia.ts'
import type {Building, Player, Town} from '../types.ts'
import {sweepOzdoby} from './ozdoby.ts'
import {electMayor} from './town.ts'
import {type Doer, int, needLevel, needNear, text, tile} from './wejscie.ts'
import {agreed, landOf, needRoom, reprice, takeLand} from './ziemia.ts'

const known = (id: string): BuildingType => BUILDINGS.get(id) ?? refuse('Nie ma takiego budynku')

const ownBuilding = (g: Game, p: Player, id: number): Building => {
  const b = g.world.buildings.get(id) ?? refuse('Nie ma takiego budynku')
  return b.owner === p.id ? b : refuse('To nie twój budynek')
}

/** Dom i fabryka potrzebują sąsiadów; reszta poradzi sobie na pustkowiu */
const needsTown = (type: BuildingType): boolean => !!type.housing || type.group === 'fabryka'

/** Czy budynek zmieści się na tych polach. Pod łukiem wolno mieć tor, drogę i wodę, ściana potrzebuje gołej ziemi. */
function needSpace(g: Game, type: BuildingType, x: number, y: number, turn: number): void {
  const w = g.world
  for (const c of cellsOf(type, turn)) {
    const [tx, ty] = [x + c.x, y + c.y]
    if (!inWorld(tx, ty)) refuse('Tam kończy się świat')
    const kind = w.kind(tx, ty)
    const key = tileKey(tx, ty)
    const roof = w.buildings.get(w.roofed.get(key) ?? 0)
    if (roof && !(c.solid && fitsUnder(type, buildingType(roof.type)))) refuse('To miejsce ma już dach')
    // Numer ujemny to peron, a ten pod dachem może stać
    const wall = w.occupied.get(key) ?? 0
    if (wall && (c.solid || (wall > 0 && !fitsUnder(buildingType(w.buildings.get(wall)!.type), type)))) refuse('Coś tu stoi')
    if (type.deposit) continue
    if (w.deposits.has(key)) refuse('Tu jest złoże, szkoda zabudować')
    if (!c.solid && !type.onWater) {
      if (isRock(kind)) refuse('Za stromo')
      continue
    }
    if (w.rail(tx, ty) || w.tram(tx, ty) || w.road(tx, ty))
      refuse(type.plan && !type.onWater ? 'Tor i droga zmieszczą się tylko pod łukiem' : 'Tędy ktoś jeździ')
    if (!type.onWater && !isBuildable(kind)) refuse('Za mokro albo za stromo')
  }
  const trouble = type.onWater && shoreTrouble(type, x, y, turn, (tx, ty) => w.kind(tx, ty))
  if (trouble) refuse(trouble)
}

const missingGoods = (p: Player, type: BuildingType): Said[] =>
  Object.entries(type.materials ?? {}).flatMap(([goods, need]) => {
    const n = need - (p.depot[goods as Goods] ?? 0)
    return n > 0 ? [msg('{co} {n}', {co: msg(GOODS[goods as Goods].name), n})] : []
  })

function useGoods(g: Game, p: Player, type: BuildingType): void {
  if (!type.materials) return
  for (const [goods, need] of Object.entries(type.materials) as [Goods, number][]) {
    p.depot[goods] = (p.depot[goods] ?? 0) - need
    if (p.depot[goods]! <= 0) delete p.depot[goods]
  }
  g.tell(p, {depot: p.depot})
}

const needGoods = (p: Player, type: BuildingType): void => {
  const missing = missingGoods(p, type)
  if (missing.length) refuse(msg('W składzie brakuje: {lista}', {lista: missing.reduce((lista, co) => msg('{lista}, {co}', {lista, co}))}))
}

// --- Miejscowość ---

/** Miejscowość, której działka leży najbliżej, najwyżej `reach` działek stąd */
function townBy(g: Game, plots: readonly number[], reach: number): {town: Town; from: number; to: number} | null {
  let best: {town: Town; from: number; to: number} | null = null
  let near = Infinity
  for (const from of plots) {
    const {x, y} = tileOf(from)
    for (let dx = -reach; dx <= reach; dx++) {
      for (let dy = -reach; dy <= reach; dy++) {
        const far = Math.abs(dx) + Math.abs(dy)
        if (far >= near) continue
        const to = tileKey(x + dx, y + dy)
        const town = g.world.towns.get(g.world.plots.get(to) ?? -1)
        if (!town) continue
        near = far
        best = {town, from, to}
      }
    }
  }
  return best
}

/** Poszerza granice o działki budynku i o te po drodze, żeby miejscowość była w jednym kawałku */
export function widen(g: Game, town: Town, plots: readonly number[], from: number, to: number): void {
  const w = g.world
  const path = [...plots]
  const end = tileOf(to)
  const at = {...tileOf(from)}
  while (at.x !== end.x || at.y !== end.y) {
    if (Math.abs(end.x - at.x) >= Math.abs(end.y - at.y)) at.x += Math.sign(end.x - at.x)
    else at.y += Math.sign(end.y - at.y)
    path.push(tileKey(at.x, at.y))
  }
  const fresh = [...new Set(path)].filter(plot => !w.plots.has(plot))
  if (!fresh.length) return
  for (const plot of fresh) {
    w.addPlot(town, plot)
    const o = plotCorner(plot)
    g.out.chunk(chunkAt(o.x, o.y), 'dzialki', [[plot, town.id]])
    for (const b of w.buildingsOn(plot)) if (b.town === null && !buildingType(b.type).deposit) w.joinTown(b, town)
  }
  const o = plotCorner(plots[0]!)
  adoptStations(g, o.x, o.y, PLOT * 6)
}

// --- Czynności ---

/** Po każdej zmianie zabudowy: burmistrz, dochód, ceny i spis ziemi */
function settled(g: Game, p: Player, plots: readonly number[], town: Town | null): void {
  reprice(g, plots)
  if (town) {
    electMayor(g, town)
    g.world.touch('miasto', town)
    g.townsChanged.add(town)
  }
  g.tell(p, {income: Math.round(totalIncome(g, p.id)), ...landOf(g, p)})
}

/** Kto stoi na placu budowy, ten przechodzi obok, zamiast zostać w ścianie */
function clearSite(g: Game, b: Building): void {
  const solid = new Set(
    cellsOf(buildingType(b.type), b.turn)
      .filter(c => c.solid)
      .map(c => tileKey(b.x + c.x, b.y + c.y))
  )
  const {size} = buildingType(b.type)
  for (const {player: p} of g.sessions.values()) {
    if (p.riding !== null || p.auto !== null || p.statek !== null || !solid.has(tileKey(Math.floor(p.x), Math.floor(p.y)))) continue
    let best: {x: number; y: number} | null = null
    for (let x = b.x - 1; x <= b.x + size; x++) {
      for (let y = b.y - 1; y <= b.y + size; y++) {
        if (solid.has(tileKey(x, y)) || g.world.blocked(x, y) || !g.canStand(x + 0.5, y + 0.5)) continue
        if (!best || distance(p.x, p.y, x + 0.5, y + 0.5) < distance(p.x, p.y, best.x, best.y)) best = {x: x + 0.5, y: y + 0.5}
      }
    }
    if (best) g.teleport(p, best.x, best.y)
  }
}

const tilesOf = (b: Building): Point[] => cellsOf(buildingType(b.type), b.turn).map(c => ({x: b.x + c.x, y: b.y + c.y}))

export function construct(g: Game, p: Player, id: string, x: number, y: number, turn = 0): number {
  const w = g.world
  const type = known(id)
  const price = type.price ?? refuse('Tego nie da się kupić')
  needLevel(p, type)
  if (!(turn >= 0 && turn < 4)) refuse('Źle obrócone')
  needNear(p, x + type.size / 2, y + type.size / 2)
  const deposit = type.deposit ? w.deposits.get(tileKey(x, y)) : undefined
  if (type.deposit && (deposit?.resource !== type.deposit || deposit.x !== x || deposit.y !== y)) refuse('To stawia się dokładnie na złożu')
  needSpace(g, type, x, y, turn)
  if (type.nearWater && !waterNear(type, x, y, (tx, ty) => w.kind(tx, ty)))
    refuse(
      type.river
        ? 'Musi stać nad wodą'
        : type.group === 'kurort'
          ? 'Kurort musi stać nad jeziorem albo morzem'
          : 'Musi stać nad jeziorem albo morzem'
    )
  const plots = plotsUnder({type: id, x, y, turn})
  const home = type.deposit ? null : townBy(g, plots, TOWN_REACH)
  if (!home && needsTown(type)) refuse('Za daleko od ludzi. Postaw bliżej wsi albo załóż osadę.')
  needGoods(p, type)
  const land = agreed(g, quotePlots(w, p.id, plots))
  const rails = plots.map(plot => w.parcel(plot)).filter(d => d?.owner === p.id && d.rail)
  needRoom(g, p, land.buy.length + rails.length)
  g.charge(p, price + land.cost)
  useGoods(g, p, type)
  takeLand(g, p, land, false)
  // Ziemia spod torów, na której staje dom, to już zwykła działka
  for (const {rail: _, ...d} of rails.filter(d => d !== undefined)) w.setParcel(d)

  if (home) widen(g, home.town, plots, home.from, home.to)
  const b: Building = {
    id: w.newId(),
    type: id,
    x,
    y,
    turn,
    town: home?.town.id ?? null,
    owner: p.id,
    stock: {},
    staff: home && type.jobs ? 0 : 1,
    ...(type.housing && {people: 0})
  }
  w.addBuilding(b)
  clearSite(g, b)
  sweepOzdoby(g, tilesOf(b))
  g.out.chunk(chunkAt(x, y), 'budynek', g.buildingInfo(b))
  settled(g, p, plots, home?.town ?? null)
  count(g, p, type)
  g.experience(p, 10 + price / 150)
  if (type.effect?.kind === 'mapa') g.reveal(p, x + type.size / 2, y + type.size / 2, type.effect.reach)
  return b.id
}

function count(g: Game, p: Player, type: BuildingType): void {
  g.bump(p, 'budynki')
  if (type.group === 'kurort') g.bump(p, 'kurorty')
  if (type.group === 'cud') g.bump(p, 'cuda')
  if (type.group === 'wiezowiec') g.bump(p, 'wiezowce')
}

/** Wyprowadza lokatorów; kto może, znajduje w miejscowości inne mieszkanie */
function evict(g: Game, town: Town | null, people: number): void {
  if (!town || !people) return
  town.population = Math.max(0, town.population - people)
  moveIn(g, town, people)
}

export function demolish(g: Game, p: Player, id: number): undefined {
  const b = ownBuilding(g, p, id)
  const type = buildingType(b.type)
  needNear(p, b.x + type.size / 2, b.y + type.size / 2)
  const plots = plotsUnder(b)
  const town = g.world.towns.get(b.town ?? -1) ?? null
  g.world.removeBuilding(b)
  sweepOzdoby(g, tilesOf(b))
  evict(g, town, b.people ?? 0)
  g.out.chunk(chunkAt(b.x, b.y), 'bez-budynku', b.id)
  g.earn(p, (type.price ?? 0) * REFUND)
  settled(g, p, plots, town)
}

/** Czy po przebudowie ściany staną dokładnie tam, gdzie stały */
const sameShape = (a: BuildingType, b: BuildingType, turn = 0): boolean => {
  const [one, two] = [cellsOf(a, turn), cellsOf(b, turn)]
  return (
    a.size === b.size &&
    one.length === two.length &&
    one.every((c, i) => c.x === two[i]!.x && c.y === two[i]!.y && c.solid === two[i]!.solid)
  )
}

/** Na co da się przebudować: ten sam obrys, a dopłaca się tylko różnicę */
export const upgradesOf = (b: Building): {to: string; price: number}[] =>
  (buildingType(b.type).into ?? []).flatMap(to => {
    const next = BUILDINGS.get(to)
    if (!next || next.price === null || !sameShape(buildingType(b.type), next, b.turn)) return []
    return [{to, price: Math.max(0, next.price - (buildingType(b.type).price ?? 0))}]
  })

function upgrade(g: Game, p: Player, id: number, to: string): void {
  const b = ownBuilding(g, p, id)
  const type = known(to)
  needNear(p, b.x + type.size / 2, b.y + type.size / 2)
  const {price} = upgradesOf(b).find(u => u.to === to) ?? refuse('Tego nie da się tak przebudować')
  needLevel(p, type)
  needGoods(p, type)
  g.charge(p, price)
  useGoods(g, p, type)
  const town = g.world.towns.get(b.town ?? -1) ?? null
  g.world.removeBuilding(b)
  const people = Math.min(b.people ?? 0, type.housing ?? 0)
  const next: Building = {...b, type: to, ...(type.housing ? {people} : {})}
  if (!type.housing) delete next.people
  g.world.addBuilding(next)
  evict(g, town, (b.people ?? 0) - people)
  g.out.chunk(chunkAt(b.x, b.y), 'budynek', g.buildingInfo(next))
  settled(g, p, plotsUnder(next), town)
  count(g, p, type)
  g.experience(p, 10 + price / 150)
}

function setMargin(g: Game, p: Player, id: number, margin: number): void {
  const b = ownBuilding(g, p, id)
  if (!(margin >= 0 && margin <= MAX_MARGIN)) refuse(msg('Prowizja może mieć najwyżej {ile}%', {ile: MAX_MARGIN * 100}))
  b.margin = Math.round(margin * 100) / 100
  g.world.touch('budynek', b)
}

/** Czy właściciel dolicza tu coś do cen */
const hasMargin = (type: BuildingType): boolean => type.group === 'sklep' || type.group === 'paliwo' || type.shelf === 'motoryzacja'

export function details(g: Game, id: number): BuildingDetails {
  const b = g.world.buildings.get(id) ?? refuse('Nie ma takiego budynku')
  const type = buildingType(b.type)
  const around = aroundOf(g, b)
  return {
    id,
    type: b.type,
    owner: b.owner,
    ownerName: b.owner === null ? '' : g.nameOf(b.owner),
    ownerCountry: g.countryOf(b.owner),
    people: type.housing ? (b.people ?? 0) : Math.round((type.jobs ?? 0) * b.staff),
    room: type.housing ?? type.jobs ?? 0,
    income: Math.round(incomeOf(g, b) * 10) / 10,
    margin: hasMargin(type) ? (b.margin ?? startMargin(type)) : null,
    upgrades: upgradesOf(b),
    around,
    appeal: appealOf(around)
  }
}

/** Stawianie, burzenie i przebudowa budynków, prowizje i panel budynku */
export const doBuildings: Doer = (g, p, a) => {
  switch (a.t) {
    case 'budynek': {
      const at = tile(a.x, a.y)
      return {ok: true, id: construct(g, p, text(a.type), at.x, at.y, a.turn === undefined ? undefined : int(a.turn))}
    }
    case 'zburz-budynek':
      demolish(g, p, int(a.id))
      return {ok: true}
    case 'ulepsz-budynek':
      upgrade(g, p, int(a.id), text(a.to))
      return {ok: true}
    case 'marza':
      setMargin(g, p, int(a.id), Number(a.margin))
      return {ok: true}
    case 'budynek-info':
      return {ok: true, building: details(g, int(a.id))}
    case 'sklad-z-kolei':
      p.hoard = a.on === true
      g.tell(p, {hoard: p.hoard})
      g.world.touch('gracz', p)
      return {ok: true}
    default:
      return undefined
  }
}

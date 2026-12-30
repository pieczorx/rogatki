import {MAX_MARGIN, PLOT, REFUND} from '../../shared/balance.ts'
import {shoreTrouble, waterNear} from '../../shared/brzeg.ts'
import {BUILDINGS, type BuildingType, buildingType} from '../../shared/catalog/buildings.ts'
import {GOODS, type Goods} from '../../shared/catalog/types.ts'
import {appealOf} from '../../shared/czynsz.ts'
import {scina} from '../../shared/drogi.ts'
import {chunkAt, distance, inWorld, type Point, tileKey} from '../../shared/geo.ts'
import {ROG_ZAJETY} from '../../shared/skosy.ts'
import {msg, type Said} from '../../shared/i18n/tlumacz.ts'
import {startMargin} from '../../shared/jazda.ts'
import {cellsOf, fitsUnder} from '../../shared/obrys.ts'
import type {BuildingDetails} from '../../shared/protocol.ts'
import {isBuildable, isRock} from '../../shared/worldgen.ts'
import {townBy, wideningPlots} from '../../shared/miasta.ts'
import {HALF_HERE, hostOf, plotCorner, plotLimit, plotsUnder, quotePlots} from '../../shared/ziemia.ts'
import {type Game, refuse} from '../game.ts'
import {stirStops} from '../sim/okolica.ts'
import {adoptStations, moveIn} from '../sim/towns.ts'
import {zajetyPlac} from '../sim/zajezdnie.ts'
import {aroundOf, incomeOf, totalIncome} from '../sim/ziemia.ts'
import type {Building, Player, Town} from '../types.ts'
import {zwroc} from '../zgody.ts'
import {sweepOzdoby} from './ozdoby.ts'
import {dissolve, electMayor, foundTown, nameForNew} from './town.ts'
import {type Doer, int, needLevel, needNear, text, tile} from './wejscie.ts'
import {agreed, countPlots, landOf, needRoom, reprice, takeLand} from './ziemia.ts'

const known = (id: string): BuildingType => BUILDINGS.get(id) ?? refuse('Nie ma takiego budynku')

const ownBuilding = (g: Game, p: Player, id: number): Building => {
  const b = g.world.buildings.get(id) ?? refuse('Nie ma takiego budynku')
  return b.owner === p.id ? b : refuse('To nie twój budynek')
}

/** Zburzyć wolno swój budynek i dom gościa, który stoi na własnej ziemi: inaczej ziemia byłaby zajęta na zawsze */
const razeable = (g: Game, p: Player, id: number): Building => {
  const b = g.world.buildings.get(id) ?? refuse('Nie ma takiego budynku')
  const guest = b.owner !== p.id && plotsUnder(b).every(plot => g.world.parcel(plot)?.owner === p.id)
  return b.owner === p.id || guest ? b : refuse('To nie twój budynek')
}

/** Dom i fabryka to już miejscowość, choćby nowa; reszta poradzi sobie na pustkowiu */
const makesTown = (type: BuildingType): boolean => !!type.housing || type.group === 'fabryka'

/** Czy budynek zmieści się na tych polach. Pod łukiem wolno mieć tor, drogę i wodę, ściana potrzebuje gołej ziemi. */
function needSpace(g: Game, type: BuildingType, x: number, y: number, turn: number): void {
  const w = g.world
  for (const c of cellsOf(type, turn)) {
    const [tx, ty] = [x + c.x, y + c.y]
    if (!inWorld(tx, ty)) refuse('Tam kończy się świat')
    const kind = w.kind(tx, ty)
    const key = tileKey(tx, ty)
    const roof = w.buildings.get(w.roofed.get(key) ?? 0)
    if (w.spis.nad(tx, ty) < Infinity) refuse('Nad głową wisi jezdnia')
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
    if (scina(w, tx, ty)) refuse(ROG_ZAJETY)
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

/** Przyłącza działki do miejscowości razem z tym, co już na nich stało */
export function annex(g: Game, town: Town, fresh: readonly number[]): void {
  if (!fresh.length) return
  const w = g.world
  for (const plot of fresh) {
    w.addPlot(town, plot)
    const o = plotCorner(plot)
    g.out.chunk(chunkAt(o.x, o.y), 'dzialki', [[plot, town.id]])
    for (const b of w.buildingsOn(plot)) if (b.town === null && !buildingType(b.type).deposit) w.joinTown(b, town)
  }
  const o = plotCorner(fresh[0]!)
  adoptStations(g, o.x, o.y, PLOT * 6)
}

// --- Czynności ---

/** Po każdej zmianie zabudowy: burmistrz, dochód, ceny i spis ziemi. `owner` to ktoś inny, kogo ta zmiana też dotyczy. */
function settled(g: Game, p: Player, plots: readonly number[], town: Town | null, owner: number | null = p.id): void {
  reprice(g, plots)
  if (town) {
    electMayor(g, town)
    g.world.touch('miasto', town)
    g.townsChanged.add(town)
  }
  for (const id of new Set([p.id, owner])) {
    const one = id === null ? undefined : g.sessions.get(id)?.player
    if (one) g.tell(one, {income: Math.round(totalIncome(g, one.id)), ...landOf(g, one)})
  }
}

/** Kto stoi na placu budowy, ten przechodzi obok, zamiast zostać w ścianie */
export function clearSite(g: Game, pola: readonly Point[]): void {
  if (!pola.length) return
  const solid = new Set(pola.map(q => tileKey(q.x, q.y)))
  const [xs, ys] = [pola.map(q => q.x), pola.map(q => q.y)]
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)]
  for (const {player: p} of g.sessions.values()) {
    if (p.riding !== null || p.auto !== null || p.statek !== null || !solid.has(tileKey(Math.floor(p.x), Math.floor(p.y)))) continue
    let best: {x: number; y: number} | null = null
    for (let x = x0 - 1; x <= x1 + 1; x++) {
      for (let y = y0 - 1; y <= y1 + 1; y++) {
        if (solid.has(tileKey(x, y)) || g.world.blocked(x, y) || !g.canStand(x + 0.5, y + 0.5)) continue
        if (!best || distance(p.x, p.y, x + 0.5, y + 0.5) < distance(p.x, p.y, best.x, best.y)) best = {x: x + 0.5, y: y + 0.5}
      }
    }
    if (best) g.teleport(p, best.x, best.y)
  }
}

const tilesOf = (b: Building): Point[] => cellsOf(buildingType(b.type), b.turn).map(c => ({x: b.x + c.x, y: b.y + c.y}))

/** `name` to nazwa nowej osady; przydaje się tylko domom stawianym z dala od innych */
export function construct(g: Game, p: Player, id: string, x: number, y: number, turn = 0, name = ''): number {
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
  const townOn = (plot: number): number | undefined => w.plots.get(plot)
  const joins = type.deposit ? null : townBy(townOn, plots)
  const founded = !joins && makesTown(type) ? nameForNew(g, name) : null
  needGoods(p, type)
  const land = agreed(g, p, quotePlots(w, p.id, plots))
  const host = w.players.get(hostOf(w, p.id, plots, land) ?? refuse(HALF_HERE))!
  const rails = plots.map(plot => w.parcel(plot)).filter(d => d?.owner === host.id && d.rail)
  if (host === p) needRoom(g, p, land.buy.length + rails.length)
  else if (rails.length && countPlots(g, host.id) + rails.length > plotLimit(host.level))
    refuse(msg('Tu leży tylko ziemia pod tor, a {kto} ma już komplet działek. Dom się nie zmieści.', {kto: host.name}))
  g.charge(p, price + land.cost, 'budowa')
  useGoods(g, p, type)
  takeLand(g, p, land, false)
  // Ziemia spod torów, na której staje dom, to już zwykła działka
  for (const {rail: _, ...d} of rails.filter(d => d !== undefined)) w.setParcel(d)

  const town = joins
    ? w.towns.get(joins.town)!
    : founded === null
      ? null
      : foundTown(g, p, founded, x + Math.floor(type.size / 2), y + Math.floor(type.size / 2), plots)
  if (joins) annex(g, town!, wideningPlots(townOn, plots, joins))
  const b: Building = {
    id: w.newId(),
    type: id,
    x,
    y,
    turn,
    town: town?.id ?? null,
    owner: p.id,
    stock: {},
    staff: town && type.jobs ? 0 : 1,
    ...(type.housing && {people: 0})
  }
  w.addBuilding(b)
  clearSite(
    g,
    cellsOf(type, turn)
      .filter(c => c.solid)
      .map(c => ({x: x + c.x, y: y + c.y}))
  )
  sweepOzdoby(g, tilesOf(b))
  g.out.chunk(chunkAt(x, y), 'budynek', g.buildingInfo(b))
  settled(g, p, plots, town, host.id)
  stirStops(g, x, y)
  count(g, p, type)
  g.experience(p, 10 + price / 150)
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
  const b = razeable(g, p, id)
  const type = buildingType(b.type)
  needNear(p, b.x + type.size / 2, b.y + type.size / 2)
  if (zajetyPlac(g, b)) refuse('Na placu stoi autobus: najpierw go stąd wyprowadź')
  const plots = plotsUnder(b)
  const town = g.world.towns.get(b.town ?? -1) ?? null
  g.world.removeBuilding(b)
  sweepOzdoby(g, tilesOf(b))
  evict(g, town, b.people ?? 0)
  g.out.chunk(chunkAt(b.x, b.y), 'bez-budynku', b.id)
  zwroc(g, p, b.owner, (type.price ?? 0) * REFUND)
  settled(g, p, plots, town, b.owner)
  stirStops(g, b.x, b.y)
  if (town) dissolve(g, town)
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
  g.charge(p, price, 'budowa')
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
      return {ok: true, id: construct(g, p, text(a.type), at.x, at.y, a.turn === undefined ? undefined : int(a.turn), text(a.name))}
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

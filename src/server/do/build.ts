import {
  COW_COST,
  MAX_STATION_LEVEL,
  REFUND,
  SIGN_COST,
  STATION_SPACING,
  stationCost,
  trackLimits,
  upgradeCost
} from '../../shared/balance.ts'
import {bit, chunkAt, DIRS, dirsOf, dirTo, DX, DY, hasDir, opposite, type Point, tileKey, turn} from '../../shared/geo.ts'
import {msg} from '../../shared/i18n/tlumacz.ts'
import {checkTrack, isCrossing, type Layer, straightAxis, tileCost, TRACK_ERRORS, WIRE_COST} from '../../shared/rail.ts'
import {drugiTor} from '../../shared/pierwszenstwo.ts'
import {miejsceNaPrzystanek, PODKLADY} from '../../shared/tramwaj.ts'
import {fold} from '../../shared/slownictwo.ts'
import {isBuildable} from '../../shared/worldgen.ts'
import {needNear, needReach, needTool} from './wejscie.ts'
import {type Game, refuse} from '../game.ts'
import {placeCow} from '../sim/crossings.ts'
import {dropSignal, signalsChanged} from '../sim/semafory.ts'
import {tilesUnder} from '../sim/trains.ts'
import type {Crossing, Player, Station} from '../types.ts'
import {signalId} from '../world.ts'
import {rename} from './nazwy.ts'
import {sweepOzdoby} from './ozdoby.ts'
import {giveFirst} from './rail.ts'
import {needLand, takeLand} from './ziemia.ts'

const MAX_STATIONS = 80
/** W tym promieniu dwa przystanki nie nazywają się tak samo */
const SAME_NAME = 120

export function layTrack(g: Game, p: Player, layer: Layer, path: Point[], bed = 0): undefined {
  const w = g.world
  if (layer === 'tram') needTool(p, 'tramwaj')
  for (const end of [path[0]!, path.at(-1)!]) needNear(p, end.x, end.y)
  const check = checkTrack(w, layer, path, trackLimits(p.level))
  if (check.error) refuse(TRACK_ERRORS[check.error])
  if (
    !check.added &&
    path.every((a, i) => i === 0 || hasDir(w.mask(layer, path[i - 1]!.x, path[i - 1]!.y), dirTo(path[i - 1]!.x, path[i - 1]!.y, a.x, a.y)!))
  ) {
    refuse('Ten tor już tu leży')
  }
  for (const tile of path) {
    const station = w.stationAt.get(tileKey(tile.x, tile.y))
    if (station !== undefined && w.stations.get(station)!.layer === layer && bends(g, layer, path, tile)) refuse(TRACK_ERRORS['zla-stacja'])
  }
  const land = needLand(g, p, path)
  g.charge(p, check.cost + land.cost)
  takeLand(g, p, land)

  const fresh = path.filter(tile => !w.mask(layer, tile.x, tile.y))
  for (let i = 1; i < path.length; i++) {
    const a = path[i - 1]!
    const b = path[i]!
    w.link(layer, a.x, a.y, dirTo(a.x, a.y, b.x, b.y)!)
  }
  for (const tile of fresh) {
    if (!w.trackOwner(tile.x, tile.y)) w.setTrackOwner(tile.x, tile.y, p.id)
    if (layer === 'tram' && PODKLADY[bed] && !w.road(tile.x, tile.y)) w.setTile('surface', tile.x, tile.y, bed)
    // Tramwaj bez drutu to autobus zastępczy
    if (layer === 'rail' && w.road(tile.x, tile.y)) openCrossing(g, p, tile)
  }
  g.network.joined(layer, path)
  g.sendTiles(path)
  sweepOzdoby(g, fresh)
  g.bump(p, 'tory', check.added)
  if (check.tunnels) g.bump(p, 'tunele')
  g.experience(p, check.added * 0.3)
}

/** Czy po dołożeniu ścieżki tor przy peronie przestałby być prosty */
function bends(g: Game, layer: Layer, path: Point[], tile: Point): boolean {
  let mask = g.world.mask(layer, tile.x, tile.y)
  path.forEach((a, i) => {
    if (a.x !== tile.x || a.y !== tile.y) return
    for (const b of [path[i - 1], path[i + 1]]) if (b) mask |= bit(dirTo(a.x, a.y, b.x, b.y)!)
  })
  return straightAxis(mask) === null
}

export function openCrossing(g: Game, p: Player, tile: Point): void {
  // Na moście i przy nim droga idzie razem z torem, więc nie ma czego zamykać rogatkami
  if (g.world.crossings.has(tileKey(tile.x, tile.y)) || !isCrossing(g.world.rail(tile.x, tile.y), g.world.road(tile.x, tile.y))) return
  const c: Crossing = {x: tile.x, y: tile.y, category: 'D', sign: false, owner: p.id, accidents: 0}
  g.world.addCrossing(c)
  g.out.chunk(chunkAt(c.x, c.y), 'przejazd', g.crossingInfo(c))
}

export function closeCrossing(g: Game, x: number, y: number): void {
  const c = g.world.crossings.get(tileKey(x, y))
  if (!c) return
  g.world.removeCrossing(c)
  g.out.chunk(chunkAt(x, y), 'bez-przejazdu', x, y)
}

export function removeTrack(g: Game, p: Player, layer: Layer, tiles: Point[]): undefined {
  const w = g.world
  const mine = tiles.filter(tile => w.mask(layer, tile.x, tile.y) && w.trackOwner(tile.x, tile.y) === p.id)
  if (!mine.length) refuse('Tu nie ma twojego toru')
  needNear(p, mine[0]!.x, mine[0]!.y)
  const keys = new Set(mine.map(tile => tileKey(tile.x, tile.y)))
  for (const tile of mine) {
    const station = w.stationAt.get(tileKey(tile.x, tile.y))
    if (station !== undefined && w.stations.get(station)!.layer === layer) refuse('Najpierw zburz stację przy tym torze')
  }
  for (const t of w.trains.values()) {
    if (t.layer === layer && tilesUnder(t).some(q => keys.has(tileKey(q.x, q.y)))) refuse('Stoi tu pociąg')
  }
  g.network.cut(layer, mine)
  const changed: Point[] = []
  let refund = 0
  for (const tile of mine) {
    refund += tileCost(w.kind(tile.x, tile.y), layer) * REFUND
    for (const d of dirsOf(w.mask(layer, tile.x, tile.y))) {
      const n = {x: tile.x + DX[d], y: tile.y + DY[d]}
      w.setTile(layer, n.x, n.y, w.mask(layer, n.x, n.y) & ~bit(opposite(d)))
      changed.push(n)
    }
    w.setTile(layer, tile.x, tile.y, 0)
    if (layer === 'rail') w.setTile('wire', tile.x, tile.y, 0)
    else if (!w.road(tile.x, tile.y)) w.setTile('surface', tile.x, tile.y, 0)
    changed.push(tile)
  }
  // Pole, od którego odcięto wszystkich sąsiadów, nie jest już torem
  for (const tile of changed) {
    if (!w.rail(tile.x, tile.y) && !w.tram(tile.x, tile.y)) w.setTrackOwner(tile.x, tile.y, 0)
    if (!w.rail(tile.x, tile.y)) closeCrossing(g, tile.x, tile.y)
  }
  // Semafor bez toru, którego pilnuje, idzie na złom razem z nim
  for (const tile of changed) {
    for (const d of DIRS) {
      const s = w.signals.get(signalId(tile.x, tile.y, d))
      if (s && !hasDir(w.rail(tile.x, tile.y) | w.tram(tile.x, tile.y), d)) dropSignal(g, s)
    }
  }
  signalsChanged(g, mine[0]!.x, mine[0]!.y)
  // Pociąg jadący tędy ma już ten tor w planie: skracamy mu go do pól, które zostały
  for (const t of w.trains.values()) if (t.layer === layer) g.trimPlan(t)
  g.sendTiles(changed)
  g.earn(p, refund)
}

export function wireTrack(g: Game, p: Player, tiles: Point[]): undefined {
  needTool(p, 'trakcja')
  const w = g.world
  const fresh = tiles.filter(tile => w.rail(tile.x, tile.y) && !w.wire(tile.x, tile.y))
  if (!fresh.length) refuse('Drut wiesza się nad torem, który go jeszcze nie ma')
  needNear(p, fresh[0]!.x, fresh[0]!.y)
  g.charge(p, fresh.length * WIRE_COST)
  for (const tile of fresh) w.setTile('wire', tile.x, tile.y, 1)
  g.network.version++
  g.sendTiles(fresh)
  g.bump(p, 'trakcja', fresh.length)
}

// --- Stacje ---

function stationName(g: Game, x: number, y: number): string {
  const town = g.world.townNear(x, y)
  if (!town) return `Przystanek ${g.world.stations.size + 1}`
  const taken = new Set([...g.world.stations.values()].filter(s => s.town === town.id).map(s => s.name))
  const side =
    Math.abs(x - town.x) > Math.abs(y - town.y) ? (x > town.x ? 'Wschodnia' : 'Zachodnia') : y > town.y ? 'Południowa' : 'Północna'
  const options = [town.name, `${town.name} Główna`, `${town.name} ${side}`, `${town.name} Osiedle`, `${town.name} Rogatki`]
  return options.find(name => !taken.has(name)) ?? `${town.name} ${taken.size + 1}`
}

export function buildStation(g: Game, p: Player, layer: Layer, x: number, y: number): number {
  const w = g.world
  needNear(p, x, y)
  const found = layer === 'tram' ? miejsceNaPrzystanek(w, x, y) : null
  const spot = typeof found === 'string' ? refuse(found) : found
  const axis = spot?.axis ?? straightAxis(w.mask(layer, x, y))
  if (axis === null) refuse(w.mask(layer, x, y) ? TRACK_ERRORS['zla-stacja'] : 'Stację stawia się przy torze')
  if (w.road(x, y) && layer === 'rail') refuse('Na przejeździe stacja się nie zmieści')
  const other = spot && drugiTor(w, x, y, spot.axis)
  if (other && w.stationAt.has(tileKey(x + DX[turn(spot.axis, 2 * other)], y + DY[turn(spot.axis, 2 * other)])))
    refuse('Ten przystanek obsługuje już oba tory')
  for (const id of w.stationGrid.near(x, y, STATION_SPACING)) {
    const s = w.stations.get(id)!
    if (s.layer === layer && Math.max(Math.abs(s.x - x), Math.abs(s.y - y)) < STATION_SPACING) refuse('Za blisko innej stacji')
  }
  if ([...w.stations.values()].filter(s => s.owner === p.id).length >= MAX_STATIONS)
    refuse(msg('Jedna osoba może mieć {n} {n|stację|stacje|stacji}', {n: MAX_STATIONS}))
  const side =
    spot?.side ??
    ([turn(axis!, 2), turn(axis!, -2)] as const).find(d => {
      const at = {x: x + DX[d], y: y + DY[d]}
      const kind = w.kind(at.x, at.y)
      return isBuildable(kind) && !w.blocked(at.x, at.y) && !w.rail(at.x, at.y) && !w.tram(at.x, at.y) && !w.road(at.x, at.y)
    })
  if (side === undefined) refuse('Obok toru nie ma miejsca na peron')
  const land = needLand(g, p, [spot?.waski ? {x, y} : {x: x + DX[side!], y: y + DY[side!]}])
  g.charge(p, stationCost(1) + land.cost)
  takeLand(g, p, land)
  const s: Station = {
    id: w.newId(),
    name: stationName(g, x, y),
    layer,
    x,
    y,
    axis: axis!,
    side: side!,
    ...(spot?.waski && {waski: true}),
    level: 1,
    owner: p.id,
    town: w.townNear(x, y)?.id ?? null,
    waiting: {},
    cargo: {},
    built: g.time
  }
  w.addStation(s)
  g.out.chunk(chunkAt(x, y), 'stacja', g.stationInfo(s))
  sweepOzdoby(g, [{x: x + DX[side!], y: y + DY[side!]}])
  g.bump(p, 'stacje')
  g.experience(p, 5)
  if ((p.stats.stacje ?? 0) >= 2) giveFirst(g, p, s)
  return s.id
}

export const ownStation = (g: Game, p: Player, id: number): Station => {
  const s = g.world.stations.get(id) ?? refuse('Nie ma takiej stacji')
  return s.owner === p.id ? s : refuse('To nie twoja stacja')
}

export function upgradeStation(g: Game, p: Player, id: number): undefined {
  const s = ownStation(g, p, id)
  if (s.level >= MAX_STATION_LEVEL) refuse('Większej stacji już nie ma')
  g.charge(p, stationCost(s.level + 1))
  s.level++
  g.world.touch('stacja', s)
  g.out.chunk(chunkAt(s.x, s.y), 'stacja', g.stationInfo(s))
  g.experience(p, s.level * 10)
}

export function removeStation(g: Game, p: Player, id: number): undefined {
  const s = ownStation(g, p, id)
  needNear(p, s.x, s.y)
  let worth = 0
  for (let l = 1; l <= s.level; l++) worth += stationCost(l)
  g.world.removeStation(s)
  g.out.chunk(chunkAt(s.x, s.y), 'bez-stacji', s.id)
  g.earn(p, worth * REFUND)
}

export function renameStation(g: Game, p: Player, id: number, form: {name: unknown; price: unknown}): undefined {
  const s = ownStation(g, p, id)
  const at = chunkAt(s.x, s.y)
  const taken = (name: string): boolean =>
    [...g.world.stationGrid.near(s.x, s.y, SAME_NAME)].some(other => {
      const o = g.world.stations.get(other)!
      return o !== s && o.layer === s.layer && fold(o.name) === fold(name)
    })
  // Cena rośnie z ruchem, więc ekran mógł pamiętać starą; po odmowie ma już nową
  g.out.player(p.id, 'stacja', g.stationInfo(s))
  const old = rename(g, p, s, {co: 'stacja', level: s.level, served: s.served ?? 0}, form, {built: s.built, taken})
  g.world.touch('stacja', s)
  g.out.chunk(at, 'stacja', g.stationInfo(s))
  g.out.chunk(at, 'megafon', msg('Stacja {nowa}. Dawniej {stara}, ale kto by to pamiętał.', {nowa: s.name, stara: old}))
}

// --- Przejazdy ---

const crossingAt = (g: Game, at: Point): Crossing => g.world.crossings.get(tileKey(at.x, at.y)) ?? refuse('Tu nie ma przejazdu')

const updateCrossing = (g: Game, c: Crossing): void => {
  g.world.touchCrossing(c)
  g.out.chunk(chunkAt(c.x, c.y), 'przejazd', g.crossingInfo(c))
}

/** Ulepszać przejazd może każdy, bo na jego bezpieczeństwie zyskują wszyscy */
export function upgradeCrossing(g: Game, p: Player, at: Point): undefined {
  needTool(p, 'przejazd')
  needNear(p, at.x, at.y)
  const c = crossingAt(g, at)
  const up = upgradeCost(c.category) ?? refuse('Lepszego przejazdu już się nie da')
  g.charge(p, up.cost)
  c.category = up.next
  updateCrossing(g, c)
  g.experience(p, 15)
}

export function addSign(g: Game, p: Player, at: Point): undefined {
  needTool(p, 'przejazd')
  needNear(p, at.x, at.y)
  const c = crossingAt(g, at)
  if (c.sign) refuse('Tabliczka już tu wisi')
  g.charge(p, SIGN_COST)
  c.sign = true
  updateCrossing(g, c)
}

export function sendCow(g: Game, p: Player, at: Point): undefined {
  needReach(p, at.x, at.y)
  if (!g.world.rail(at.x, at.y)) refuse('Krowa woli stać na torach')
  if (g.world.obstacles.has(tileKey(at.x, at.y))) refuse('Tu już ktoś stoi')
  for (const o of g.world.obstacles.values()) if (o.by === p.id) refuse('Masz tylko jedną krowę')
  g.charge(p, COW_COST)
  placeCow(g, p, at.x, at.y)
}

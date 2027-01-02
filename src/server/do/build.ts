import {CATEGORIES, COW_COST, REFUND, SIGN_COST, trackLimits, upgradeCost} from '../../shared/balance.ts'
import {bit, chunkAt, DIRS, dirsOf, dirTo, DX, DY, hasDir, opposite, PIETRO_TORU, type Point, tileKey} from '../../shared/geo.ts'
import {type Msg, msg} from '../../shared/i18n/tlumacz.ts'
import {bezDrutu, checkTrack, kierunekSciezki, type Szyny, tileCost, type TrackCheck, TRACK_ERRORS, WIRE_COST} from '../../shared/rail.ts'
import {polaPrzejazdu, coPrzecina} from '../../shared/przejazdy.ts'
import {psujePeron} from '../../shared/przystanki.ts'
import {PODKLADY} from '../../shared/tramwaj.ts'
import {gora, os, type PlanWiaduktu, polaWiaduktu, type Wiadukt} from '../../shared/wiadukty.ts'
import {Terrain} from '../../shared/worldgen.ts'
import {WIADUKTY} from '../../shared/catalog/wiadukty.ts'
import {gruntPodTor} from '../../shared/ziemia.ts'
import {needLevel, needNear, needReach, needTool} from './wejscie.ts'
import {type Game, refuse} from '../game.ts'
import {placeCow} from '../sim/crossings.ts'
import {dropSignal, signalsChanged} from '../sim/semafory.ts'
import type {Crossing, Player} from '../types.ts'
import {signalId} from '../world.ts'
import {wolno, zwroc} from '../zgody.ts'
import {sweepOzdoby} from './ozdoby.ts'
import {pairUp, showLine} from './pierwsza.ts'
import {torDoPrzejecia} from './przejecie.ts'
import {doPodniesienia, naTorach, postawWiadukt, replan, zajmij, zdejmijSzyny} from './wiadukty.ts'
import {needLand, takeLand} from './ziemia.ts'

export interface Dodatki {
  /** Podkład wydzielonego torowiska */
  bed?: number
  /** Od razu z drutem */
  drut?: boolean
  wiadukty?: readonly PlanWiaduktu[]
}

export function layTrack(g: Game, p: Player, layer: Szyny, path: Point[], {bed = 0, drut = false, wiadukty = []}: Dodatki = {}): undefined {
  const w = g.world
  if (layer === 'tram') needTool(p, 'tramwaj')
  for (const {type} of wiadukty) needLevel(p, WIADUKTY.get(type) ?? refuse('Nie ma takiego wiaduktu'))
  for (const end of [path[0]!, path.at(-1)!]) needNear(p, end.x, end.y)
  const check = checkTrack(w, layer, path, trackLimits(p.level), wiadukty)
  if (check.error) refuse(TRACK_ERRORS[check.error])
  const wires = drut && layer === 'rail' ? bezDrutu(w, path, check.wiadukty) : []
  if (wires.length) needTool(p, 'trakcja')
  if (
    !check.added &&
    !check.wiadukty.length &&
    !wires.length &&
    path.every((a, i) => i === 0 || hasDir(w.mask(layer, path[i - 1]!.x, path[i - 1]!.y), dirTo(path[i - 1]!.x, path[i - 1]!.y, a.x, a.y)!))
  ) {
    refuse('Ten tor już tu leży')
  }
  const peron = psujePeron(w, layer, [path], w.stations.values())
  if (peron) refuse(peron.error)
  for (const tile of layer === 'rail' ? path : [])
    if (w.stations.get(w.stationAt.get(tileKey(tile.x, tile.y)) ?? -1)?.layer === 'bus') refuse('Na przejeździe kolejowym nikt nie czeka')
  needConsent(g, p, layer, path, check.wiadukty)
  const land = needLand(g, p, gruntPodTor(w, path, check.wiadukty))
  // Podnieść da się tylko pusty tor, a to trzeba wiedzieć, zanim ktoś zapłaci
  for (const one of check.wiadukty)
    if (naTorach(g, layer, new Set(doPodniesienia(g, one).map(q => tileKey(q.x, q.y)))).length) refuse('Stoi tu pociąg')
  g.charge(p, check.cost + wires.length * WIRE_COST + land.cost, 'tory')
  takeLand(g, p, land)
  putTrack(g, p, layer, path, check, bed, wires)
  pairUp(g, p)
  showLine(g, p)
}

/** Czyj to tor i co zrobić, żeby wolno było go ruszyć */
const cudzy = (g: Game, p: Player, owner: number, at: Point): Msg => {
  const kto = g.nameOf(owner)
  if (torDoPrzejecia(g, owner, at))
    return msg('{kto} ma tu swój tor, ale akt tej działki wygasł. Kup ją, a tor przejdzie na ciebie.', {kto})
  return p.friends.includes(owner)
    ? msg('{kto} ma tu swój tor, ale może pozwolić ci go ruszać: telefon, Znajomi.', {kto})
    : msg('To cudzy tor: {kto}. Zgodę na wspólne budowanie dają tylko znajomi.', {kto})
}

/** Czy wolno ruszać tory tej osoby. Tor po kimś, kogo już nie ma w grze, jest niczyj. */
const mozna = (g: Game, p: Player, owner: number): boolean => !owner || !g.world.plays(owner) || wolno(g, p, owner)

/** Odmawia, gdy to tor kogoś, kto na jego ruszanie nie pozwala */
export function pytajOTor(g: Game, p: Player, owner: number, at: Point): void {
  if (!mozna(g, p, owner)) refuse(cudzy(g, p, owner, at))
}

/** Do cudzego toru wolno się dołączyć i przeciąć go w poziomie tylko za zgodą. Górą przechodzi się bez pytania. */
function needConsent(g: Game, p: Player, layer: Szyny, path: readonly Point[], nowe: readonly Wiadukt[]): void {
  const w = g.world
  const over = new Set(nowe.flatMap(one => polaWiaduktu(one)).map(q => tileKey(q.x, q.y)))
  for (const [i, {x, y}] of path.entries()) {
    const d = kierunekSciezki(path, i)
    const raised = over.has(tileKey(x, y))
    if (raised ? !(w.mask(layer, x, y) & os(d!)) : !w.gora(layer, x, y, d) && !w.naZiemi('rail', x, y) && !w.naZiemi('tram', x, y)) continue
    const owner = w.wlascicielToru(layer, x, y, d)
    if (w.wiadukt(x, y)?.w.layer === null && w.gora(layer, x, y, d) && !mozna(g, p, owner)) refuse('To cudzy wiadukt')
    pytajOTor(g, p, owner, {x, y})
  }
}

/** Kładzie tor, za który już zapłacono */
export function putTrack(
  g: Game,
  p: Player,
  layer: Szyny,
  path: readonly Point[],
  check: TrackCheck,
  bed = 0,
  wires: readonly (Point & {bit: number})[] = []
): void {
  const w = g.world
  const fresh = path.filter((tile, i) => !w.mask(layer, tile.x, tile.y, kierunekSciezki(path, i)))
  for (const one of check.wiadukty) {
    const [old] = doPodniesienia(g, one)
    // Podniesiony tor zostaje przy tym, kto go położył
    postawWiadukt(g, {...one, owner: (old && w.trackOwner(old.x, old.y)) || p.id})
  }
  // Pusty wiadukt od tej chwili należy do tej warstwy, więc szyny trafią na górę, a nie pod niego
  for (const [i, tile] of path.entries()) {
    const [here, d] = [w.wiadukt(tile.x, tile.y), kierunekSciezki(path, i)]
    if (here?.w.layer === null && d !== null && gora(here, layer, d)) zajmij(g, here.w, layer)
  }
  for (const [i, tile] of path.entries()) {
    const up = w.gora(layer, tile.x, tile.y, kierunekSciezki(path, i))
    if (!up && !w.naZiemi('rail', tile.x, tile.y) && !w.naZiemi('tram', tile.x, tile.y)) w.setTrackOwner(tile.x, tile.y, p.id)
  }
  for (let i = 1; i < path.length; i++) {
    const a = path[i - 1]!
    const b = path[i]!
    w.link(layer, a.x, a.y, dirTo(a.x, a.y, b.x, b.y)!)
  }
  for (const {x, y, bit: level} of wires) w.setDrut(x, y, level, true)
  if (wires.length) g.bump(p, 'trakcja', wires.length)
  for (const tile of fresh) {
    if (layer === 'tram' && PODKLADY[bed] && !w.road(tile.x, tile.y) && !w.wiadukt(tile.x, tile.y))
      w.setTile('surface', tile.x, tile.y, bed)
    if (w.road(tile.x, tile.y)) openCrossing(g, p, tile)
  }
  bezPrzejazdu(g, path)
  g.network.joined(layer, path)
  g.sendTiles(path)
  // Cała trasa, a nie tylko nowe pola: brama nad starym torem schodzi, gdy wyrasta pod nią rozjazd
  sweepOzdoby(g, path)
  g.bump(p, 'tory', check.added)
  if (check.tunnels) g.bump(p, 'tunele')
  g.experience(p, check.added * 0.3, 'budowa')
}

/** Tor przecina szeroką drogę na kilku polach naraz, a dla gracza to jeden przejazd */
const calyPrzejazd = (g: Game, at: Point): Crossing[] =>
  polaPrzejazdu(g.world, at.x, at.y).flatMap(q => g.world.crossings.get(tileKey(q.x, q.y)) ?? [])

export function openCrossing(g: Game, p: Player, tile: Point): void {
  // Na moście i przy nim droga idzie razem z torem, więc nie ma czego zamykać rogatkami
  const tor = coPrzecina(g.world, tile.x, tile.y)
  if (!tor || g.world.crossings.has(tileKey(tile.x, tile.y))) return
  const c: Crossing = {x: tile.x, y: tile.y, category: 'D', sign: false, owner: p.id, accidents: 0}
  // Poszerzona droga nie traci rogatek: nowe pasy dołączają do przejazdu, który już tu był
  for (const o of calyPrzejazd(g, c))
    if (o.category !== 'W' && CATEGORIES.indexOf(o.category) > CATEGORIES.indexOf(c.category)) [c.category, c.sign] = [o.category, o.sign]
  // Tramwaj radzi sobie bez rogatek, dopóki ktoś mu ich nie postawi
  if (tor.layer === 'rail' || c.category !== 'D') postawRogatki(g, c)
}

function postawRogatki(g: Game, c: Crossing): void {
  g.world.addCrossing(c)
  g.out.chunk(chunkAt(c.x, c.y), 'przejazd', g.crossingInfo(c))
}

export function closeCrossing(g: Game, x: number, y: number): void {
  const c = g.world.crossings.get(tileKey(x, y))
  if (!c) return
  g.world.removeCrossing(c)
  g.out.chunk(chunkAt(x, y), 'bez-przejazdu', x, y)
}

/** Rogatki znikają razem z torem, a przy tramwaju także wtedy, gdy tor urwał się na jezdni albo pojechał wzdłuż niej */
function bezPrzejazdu(g: Game, tiles: readonly Point[]): void {
  for (const {x, y} of tiles) if (!g.world.naZiemi('rail', x, y) && !coPrzecina(g.world, x, y)) closeCrossing(g, x, y)
}

/** Wiadukty, z których schodzą szyny razem z tymi polami, i pola toru na ziemi. Z jednego pola najpierw schodzi to, co na górze. */
function rozdziel(g: Game, layer: Szyny, tiles: readonly Point[]): {nad: Set<Wiadukt>; down: Point[]} {
  const w = g.world
  const nad = new Set<Wiadukt>()
  const down: Point[] = []
  for (const [i, q] of tiles.entries()) {
    const here = w.wiadukt(q.x, q.y)
    const up =
      here?.w.layer === layer && (tiles.length === 1 || !w.naZiemi(layer, q.x, q.y) || w.gora(layer, q.x, q.y, kierunekSciezki(tiles, i)))
    if (up) nad.add(here.w)
    else if (w.naZiemi(layer, q.x, q.y)) down.push(q)
  }
  return {nad, down}
}

export function removeTrack(g: Game, p: Player, layer: Szyny, tiles: Point[]): undefined {
  const w = g.world
  const {nad, down} = rozdziel(g, layer, tiles)
  const wiadukty = [...nad].filter(one => mozna(g, p, one.owner))
  const mine = down.filter(tile => mozna(g, p, w.trackOwner(tile.x, tile.y)))
  const first = mine[0] ?? wiadukty[0]
  if (!first) {
    const [over] = nad
    const owner = over?.owner ?? (down[0] && w.trackOwner(down[0].x, down[0].y))
    return refuse(owner ? cudzy(g, p, owner, down[0] ?? tiles[0]!) : 'Tu nie ma twojego toru')
  }
  needNear(p, first.x, first.y)
  const keys = new Set(mine.map(tile => tileKey(tile.x, tile.y)))
  for (const tile of mine) {
    const station = w.stationAt.get(tileKey(tile.x, tile.y))
    if (station !== undefined && w.stations.get(station)!.layer === layer) refuse('Najpierw zburz przystanek przy tym torze')
  }
  for (const one of wiadukty) for (const q of polaWiaduktu(one)) keys.add(tileKey(q.x, q.y) + PIETRO_TORU)
  const stoja = naTorach(g, layer, keys)
  const [zawada] = stoja
  if (zawada) {
    if (stoja.some(t => t.owner === p.id || t.motion.v > 0)) refuse('Stoi tu pociąg')
    refuse(
      msg('Stoi tu pojazd {pociag}. Należy do: {kto}. Możesz odesłać go na lawecie.', {pociag: zawada.name, kto: g.nameOf(zawada.owner)}),
      stoja.map(t => t.id)
    )
  }
  const refunds = new Map<number, number>()
  const refund = (owner: number, sum: number): void => void refunds.set(owner, (refunds.get(owner) ?? 0) + sum)
  const changed: Point[] = []
  for (const one of wiadukty) {
    refund(one.owner, tileCost(Terrain.GRASS, layer) * one.n * REFUND)
    changed.push(...zdejmijSzyny(g, one))
  }
  g.network.cut(layer, mine)
  for (const tile of mine) {
    refund(w.trackOwner(tile.x, tile.y), tileCost(w.kind(tile.x, tile.y), layer) * REFUND)
    const down = w.naZiemi(layer, tile.x, tile.y)
    for (const d of dirsOf(down)) {
      const n = {x: tile.x + DX[d], y: tile.y + DY[d]}
      w.setTile(layer, n.x, n.y, w.mask(layer, n.x, n.y) & ~bit(opposite(d)))
      changed.push(n)
    }
    w.setTile(layer, tile.x, tile.y, w.mask(layer, tile.x, tile.y) & ~down)
    if (layer === 'rail') w.setDrut(tile.x, tile.y, 1, false)
    else if (!w.road(tile.x, tile.y)) w.setTile('surface', tile.x, tile.y, 0)
    changed.push(tile)
  }
  // Pole, od którego odcięto wszystkich sąsiadów, nie jest już torem
  for (const {x, y} of changed) {
    const down = w.naZiemi('rail', x, y) | w.naZiemi('tram', x, y)
    if (!down) w.setTrackOwner(x, y, w.wiadukt(x, y)?.w.owner ?? 0)
  }
  bezPrzejazdu(g, changed)
  // Semafor bez toru, którego pilnuje, idzie na złom razem z nim
  for (const tile of changed) {
    for (const d of DIRS) {
      const s = w.signals.get(signalId(tile.x, tile.y, d))
      if (s && !hasDir(w.rail(tile.x, tile.y) | w.tram(tile.x, tile.y), d)) dropSignal(g, s)
    }
  }
  signalsChanged(g, first.x, first.y)
  // Pociąg jadący tędy ma już ten tor w planie: skracamy mu go do pól, które zostały
  replan(g, layer, [...mine, ...wiadukty.flatMap(polaWiaduktu)])
  g.sendTiles(changed)
  for (const [owner, sum] of refunds) if (w.players.has(owner)) zwroc(g, p, owner, sum, 'tory')
}

export function wireTrack(g: Game, p: Player, tiles: Point[]): undefined {
  needTool(p, 'trakcja')
  const w = g.world
  const fresh = bezDrutu(w, tiles).filter(q => (q.bit === 2 ? w.wiadukt(q.x, q.y)?.w.layer === 'rail' : w.naZiemi('rail', q.x, q.y)))
  if (!fresh.length) refuse('Drut wiesza się nad torem, który go jeszcze nie ma')
  needNear(p, fresh[0]!.x, fresh[0]!.y)
  g.charge(p, fresh.length * WIRE_COST, 'tory')
  for (const {x, y, bit: level} of fresh) w.setDrut(x, y, level, true)
  g.network.wired(fresh)
  g.sendTiles(fresh)
  g.bump(p, 'trakcja', fresh.length)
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
  const tram = coPrzecina(g.world, at.x, at.y)?.layer === 'tram'
  const c = tram ? g.world.crossings.get(tileKey(at.x, at.y)) : crossingAt(g, at)
  const up = upgradeCost(c?.category ?? 'D') ?? refuse('Lepszego przejazdu już się nie da')
  const pola = polaPrzejazdu(g.world, at.x, at.y)
  if (up.next === 'W' && tram) refuse('Lepszego przejazdu już się nie da')
  if (up.next === 'W' && pola.length > 1) refuse('Nad szeroką drogę tor albo jezdnię przenosi wiadukt. Postaw go osobno.')
  g.charge(p, up.cost, 'tory')
  for (const {x, y} of pola) {
    const o = g.world.crossings.get(tileKey(x, y))
    if (!o) {
      if (tram) postawRogatki(g, {x, y, category: up.next, sign: false, owner: p.id, accidents: 0})
      continue
    }
    if (CATEGORIES.indexOf(o.category) >= CATEGORIES.indexOf(up.next)) continue
    o.category = up.next
    updateCrossing(g, o)
  }
  g.experience(p, 15, 'budowa')
}

export function addSign(g: Game, p: Player, at: Point): undefined {
  needTool(p, 'przejazd')
  needNear(p, at.x, at.y)
  const c = crossingAt(g, at)
  if (coPrzecina(g.world, at.x, at.y)?.layer === 'tram') refuse('Przed tramwajem nikt nie utknie, więc tabliczka się tu nie przyda')
  if (c.sign) refuse('Tabliczka już tu wisi')
  g.charge(p, SIGN_COST, 'tory')
  for (const o of calyPrzejazd(g, c)) {
    o.sign = true
    updateCrossing(g, o)
  }
}

export function sendCow(g: Game, p: Player, at: Point): undefined {
  needReach(p, at.x, at.y)
  if (!g.world.naZiemi('rail', at.x, at.y) && !g.world.naZiemi('tram', at.x, at.y)) refuse('Krowa woli stać na torach')
  if (g.world.obstacles.has(tileKey(at.x, at.y))) refuse('Tu już ktoś stoi')
  for (const o of g.world.obstacles.values()) if (o.by === p.id) refuse('Masz tylko jedną krowę')
  g.charge(p, COW_COST)
  placeCow(g, p, at.x, at.y)
}

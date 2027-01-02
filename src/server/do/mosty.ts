import {REFUND} from '../../shared/balance.ts'
import {alongBridge, BRIDGES, bridgeCost, bridgeType, bridgeUnder} from '../../shared/catalog/mosty.ts'
import {chunkAt, type Dir} from '../../shared/geo.ts'
import type {BridgeInfo} from '../../shared/protocol.ts'
import {bridgeError} from '../../shared/rail.ts'
import {type Game, refuse} from '../game.ts'
import {shore} from '../sim/seasons.ts'
import type {Bridge, Player} from '../types.ts'
import {bridgeTiles} from '../world.ts'
import {wolno, zwroc} from '../zgody.ts'
import {sweepOzdoby} from './ozdoby.ts'
import {dir, type Doer, int, needBilet, needLevel, needNear, text, tile} from './wejscie.ts'

export const bridgeInfo = ({id, type, owner, x, y, dir: d, n, lift}: Bridge): BridgeInfo => ({
  id,
  type,
  owner,
  x,
  y,
  dir: d,
  n,
  ...(lift && {lift})
})

/** Wszystkie kawałki, których dotyka most razem z przyczółkami */
const chunksOf = (b: Bridge): Set<number> => new Set(bridgeTiles(b).map(q => chunkAt(q.x, q.y)))

export function showBridge(g: Game, b: Bridge): void {
  for (const key of chunksOf(b)) g.out.chunk(key, 'most', bridgeInfo(b))
}

/** Most od brzegu do brzegu: `x, y` to pierwsze pole wody, a pola przed nim i za ostatnim muszą być lądem */
export function buildBridge(g: Game, p: Player, id: string, x: number, y: number, d: Dir, n: number): number {
  const w = g.world
  const type = BRIDGES.get(id) ?? refuse('Nie ma takiego mostu')
  needLevel(p, type)
  needBilet(g, p, 'most', type)
  needNear(p, x, y)
  const b: Bridge = {id: 0, type: id, owner: p.id, x, y, dir: d, n}
  const error = bridgeError(w, type, b)
  if (error) refuse(error)
  g.charge(p, bridgeCost(type, n), 'tory')
  b.id = w.newId()
  w.addBridge(b)
  showBridge(g, b)
  g.bump(p, 'mosty')
  g.experience(p, 5 + n * 2, 'budowa')
  return b.id
}

export function removeBridge(g: Game, p: Player, id: number): void {
  const w = g.world
  const b = w.bridges.get(id) ?? refuse('Nie ma takiego mostu')
  if (!wolno(g, p, b.owner)) refuse('To nie twój most')
  needNear(p, b.x, b.y)
  for (const q of bridgeTiles(b))
    if (w.rail(q.x, q.y) || w.tram(q.x, q.y) || w.road(q.x, q.y)) refuse('Najpierw zdejmij z mostu tor albo drogę')
  drop(g, b)
  zwroc(g, p, b.owner, bridgeCost(bridgeType(b.type), b.n) * REFUND, 'tory')
}

function drop(g: Game, b: Bridge): void {
  g.world.removeBridge(b)
  for (const key of chunksOf(b)) g.out.chunk(key, 'bez-mostu', b.id)
  sweepOzdoby(g, bridgeTiles(b))
}

/** Mostek z patyków nie utrzyma nikogo: trzaska pod pierwszą osobą, która zejdzie z brzegu */
export function strainBridge(g: Game, p: Player): void {
  const b = bridgeUnder(g.world, p.x, p.y)
  if (!b || bridgeType(b.type).carries.length) return
  const {at} = alongBridge(b, p.x, p.y)
  if (at < -0.3 || at > b.n - 0.7) return
  const here = chunkAt(p.x, p.y)
  g.out.chunk(here, 'efekt', {t: 'trzask', x: b.x, y: b.y, dir: b.dir, n: b.n})
  drop(g, b)
  g.out.chunk(here, 'efekt', {t: 'chlup', x: p.x, y: p.y})
  g.toast(p, 'Trzask! Mówiliśmy, że wytrzyma motyla.')
  if (g.canStand(p.x, p.y)) return
  const dry = shore(g, p.x, p.y)
  if (dry) g.teleport(p, dry.x, dry.y)
}

export const doBridges: Doer = (g, p, a) => {
  if (a.t === 'most') {
    const at = tile(a.x, a.y)
    return {ok: true, id: buildBridge(g, p, text(a.type), at.x, at.y, dir(a.dir), int(a.n))}
  }
  if (a.t === 'zburz-most') {
    removeBridge(g, p, int(a.id))
    return {ok: true}
  }
  if (a.t === 'moje-mosty') {
    const moje = [...g.world.bridges.values()].filter(b => b.owner === p.id)
    return {ok: true, mosty: moje.map(({type, x, y, dir: d, n}) => ({type, x, y, dir: d, n}))}
  }
  return undefined
}

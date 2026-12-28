import {REFUND} from '../../shared/balance.ts'
import {BRIDGES, bridgeCost, bridgeType} from '../../shared/catalog/mosty.ts'
import {chunkAt, type Dir, DX, DY, tileKey} from '../../shared/geo.ts'
import type {BridgeInfo} from '../../shared/protocol.ts'
import {isBridgeable, structureAt} from '../../shared/rail.ts'
import {isWater} from '../../shared/worldgen.ts'
import {type Game, refuse} from '../game.ts'
import type {Bridge, Player} from '../types.ts'
import {bridgeTiles} from '../world.ts'
import {dir, type Doer, int, needNear, text, tile} from './wejscie.ts'

export const bridgeInfo = ({id, type, owner, x, y, dir: d, n}: Bridge): BridgeInfo => ({id, type, owner, x, y, dir: d, n})

/** Wszystkie kawałki, których dotyka most razem z przyczółkami */
const chunksOf = (b: Bridge): Set<number> => new Set(bridgeTiles(b).map(q => chunkAt(q.x, q.y)))

/** Most od brzegu do brzegu: `x, y` to pierwsze pole wody, a pola przed nim i za ostatnim muszą być lądem */
export function buildBridge(g: Game, p: Player, id: string, x: number, y: number, d: Dir, n: number): number {
  const w = g.world
  const type = BRIDGES.get(id) ?? refuse('Nie ma takiego mostu')
  if (type.level > p.level) refuse(`${type.name}: od poziomu ${type.level}`)
  if (n < type.min || n > type.max) refuse(`${type.name}: od ${type.min} do ${type.max} pól wody`)
  needNear(p, x, y)
  const b: Bridge = {id: 0, type: id, owner: p.id, x, y, dir: d, n}
  for (const q of bridgeTiles(b)) {
    const kind = w.kind(q.x, q.y)
    if (!isWater(kind)) refuse('Most stawia się nad wodą, od brzegu do brzegu')
    if (!isBridgeable(kind)) refuse('Za głęboko na filary mostu')
    if (w.bridgeAt.has(tileKey(q.x, q.y))) refuse('Tu już stoi most')
  }
  for (const end of [-1, n]) if (structureAt(w.kind(x + DX[d] * end, y + DY[d] * end)) !== 'ziemia') refuse('Most musi dojść do brzegu')
  g.charge(p, bridgeCost(type, n))
  b.id = w.newId()
  w.addBridge(b)
  for (const key of chunksOf(b)) g.out.chunk(key, 'most', bridgeInfo(b))
  g.bump(p, 'mosty')
  g.experience(p, 5 + n * 2)
  return b.id
}

export function removeBridge(g: Game, p: Player, id: number): void {
  const w = g.world
  const b = w.bridges.get(id) ?? refuse('Nie ma takiego mostu')
  if (b.owner !== p.id) refuse('To nie twój most')
  needNear(p, b.x, b.y)
  for (const q of bridgeTiles(b))
    if (w.rail(q.x, q.y) || w.tram(q.x, q.y) || w.road(q.x, q.y)) refuse('Najpierw zdejmij z mostu tor albo drogę')
  w.removeBridge(b)
  for (const key of chunksOf(b)) g.out.chunk(key, 'bez-mostu', b.id)
  g.earn(p, bridgeCost(bridgeType(b.type), b.n) * REFUND)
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
  return undefined
}

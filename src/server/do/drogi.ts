import {bit, dirsOf, dirTo, DX, DY, opposite, type Point, SIDES, tileKey} from '../../shared/geo.ts'
import {REFUND} from '../../shared/balance.ts'
import {bridgeTakes, crossesCleanly, TRACK_ERRORS} from '../../shared/rail.ts'
import {roadType} from '../../shared/drogi.ts'
import {isBuildable, isWater} from '../../shared/worldgen.ts'
import {type Game, refuse} from '../game.ts'
import type {Player} from '../types.ts'
import {openCrossing} from './build.ts'
import {type Doer, int, needNear, tiles} from './wejscie.ts'
import {needLand, takeLand} from './ziemia.ts'

/** Nowa droga albo lepsza nawierzchnia na starej */
export function layRoad(g: Game, p: Player, path: Point[], kind: number): void {
  const w = g.world
  const type = roadType(kind)
  if (type.id !== kind) refuse('Nie ma takiej drogi')
  if (type.level > p.level) refuse(`${type.name}: od poziomu ${type.level}`)
  for (const end of [path[0]!, path.at(-1)!]) needNear(p, end.x, end.y)
  if (path.length < 2) refuse('Droga potrzebuje co najmniej dwóch pól')
  const masks = new Map<number, number>()
  const maskAt = (q: Point): number => masks.get(tileKey(q.x, q.y)) ?? w.road(q.x, q.y)
  let cost = 0
  path.forEach((b, i) => {
    const ground = w.kind(b.x, b.y)
    if (w.blocked(b.x, b.y)) refuse(TRACK_ERRORS.zajete)
    if (!isBuildable(ground) && !isWater(ground)) refuse('Tędy drogi się nie da')
    if (!w.road(b.x, b.y) || w.surface(b.x, b.y) !== kind) cost += type.cost
    if (i === 0) return
    const a = path[i - 1]!
    const d = dirTo(a.x, a.y, b.x, b.y)
    if (d === null || !SIDES.includes(d)) return refuse('Drogi nie chodzą na skos')
    for (const q of [a, b])
      if (isWater(w.kind(q.x, q.y)) && !bridgeTakes(w, q.x, q.y, d, 'auto')) refuse('Najpierw most: ten musi utrzymać auto')
    masks.set(tileKey(a.x, a.y), maskAt(a) | bit(d))
    masks.set(tileKey(b.x, b.y), maskAt(b) | bit(opposite(d)))
  })
  for (const q of path) if (!crossesCleanly(w.rail(q.x, q.y), maskAt(q))) refuse('Droga może tor tylko przeciąć, i to na wprost')
  if (!cost) refuse('Taka droga już tu jest')
  const land = needLand(g, p, path)
  g.charge(p, cost + land.cost)
  takeLand(g, p, land)
  let fresh = 0
  for (const q of path) {
    if (!w.road(q.x, q.y)) fresh++
    w.setTile('surface', q.x, q.y, kind)
  }
  for (let i = 1; i < path.length; i++)
    w.link('road', path[i - 1]!.x, path[i - 1]!.y, dirTo(path[i - 1]!.x, path[i - 1]!.y, path[i]!.x, path[i]!.y)!)
  for (const q of path) if (w.rail(q.x, q.y)) openCrossing(g, p, q)
  g.sendTiles(path)
  g.bump(p, 'drogi', fresh)
}

/** Zrywa drogę z własnej ziemi */
export function removeRoad(g: Game, p: Player, list: Point[]): void {
  const w = g.world
  const mine = list.filter(q => w.road(q.x, q.y) && !w.rail(q.x, q.y))
  if (!mine.length) refuse('Tu nie ma drogi')
  needNear(p, mine[0]!.x, mine[0]!.y)
  const changed: Point[] = []
  let refund = 0
  for (const q of mine) {
    refund += roadType(w.surface(q.x, q.y)).cost * REFUND
    for (const d of dirsOf(w.road(q.x, q.y))) {
      const n = {x: q.x + DX[d], y: q.y + DY[d]}
      w.setTile('road', n.x, n.y, w.road(n.x, n.y) & ~bit(opposite(d)))
      changed.push(n)
    }
    w.setTile('road', q.x, q.y, 0)
    w.setTile('surface', q.x, q.y, 0)
    changed.push(q)
  }
  g.sendTiles(changed)
  g.earn(p, refund)
}

export const doRoads: Doer = (g, p, a) => {
  if (a.t === 'droga') layRoad(g, p, tiles(a.path), int(a.kind ?? 0))
  else if (a.t === 'zburz-droge') removeRoad(g, p, tiles(a.tiles))
  else return undefined
  return {ok: true}
}

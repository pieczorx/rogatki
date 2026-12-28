import {REFUND} from '../../shared/balance.ts'
import {bit, dirsOf, dirTo, DX, DY, hasDir, opposite, type Point, tileKey} from '../../shared/geo.ts'
import {bridgeTakes, isCrossing, roadMeetsRail, TRACK_ERRORS} from '../../shared/rail.ts'
import {footAt, improves, paveCost, razeError, roadMasks, roadType} from '../../shared/drogi.ts'
import {isBuildable, isWater} from '../../shared/worldgen.ts'
import {type Game, refuse} from '../game.ts'
import type {Player} from '../types.ts'
import {closeCrossing, openCrossing} from './build.ts'
import {sweepOzdoby} from './ozdoby.ts'
import {type Doer, int, needLevel, needNear, tiles} from './wejscie.ts'
import {needLand, takeLand} from './ziemia.ts'

/** Nowa droga albo lepsza nawierzchnia na starej */
export function layRoad(g: Game, p: Player, path: Point[], kind: number): void {
  const w = g.world
  const type = roadType(kind)
  if (type.id !== kind) refuse('Nie ma takiej drogi')
  needLevel(p, type)
  for (const end of [path[0]!, path.at(-1)!]) needNear(p, end.x, end.y)
  if (path.length < 2) refuse('Droga potrzebuje co najmniej dwóch pól')
  const masks = roadMasks(w, path) ?? refuse('Drogi nie chodzą na skos')
  for (const q of path) {
    const ground = w.kind(q.x, q.y)
    const mask = masks.get(tileKey(q.x, q.y))!
    if (w.blocked(q.x, q.y)) refuse(TRACK_ERRORS.zajete)
    if (!isBuildable(ground) && !isWater(ground)) refuse('Tędy drogi się nie da')
    if (isWater(ground) && !dirsOf(mask).every(d => bridgeTakes(w, q.x, q.y, d, 'auto')))
      refuse(type.foot && w.bridge(q.x, q.y) ? 'Kładka ma już swoje deski' : 'Najpierw most: ten musi utrzymać auto')
    if (!roadMeetsRail(w, q.x, q.y, w.rail(q.x, q.y), mask)) refuse('Droga może tor tylko przeciąć, i to na wprost')
  }
  const better = path.filter(q => improves(w, q.x, q.y, kind))
  const fresh = path.filter(q => !w.road(q.x, q.y))
  const joined = path.every((b, i) => i === 0 || hasDir(w.road(b.x, b.y), dirTo(b.x, b.y, path[i - 1]!.x, path[i - 1]!.y)!))
  if (!better.length && joined)
    refuse(
      type.foot && path.some(q => !footAt(w, q.x, q.y))
        ? 'Tędy jeżdżą auta. Chodnik idzie obok.'
        : 'Lepszej nie trzeba: taka droga już tu jest'
    )
  const land = needLand(g, p, path)
  g.charge(
    p,
    path.reduce((sum, q) => sum + paveCost(w, q.x, q.y, kind), land.cost)
  )
  takeLand(g, p, land)
  for (const q of better) w.setTile('surface', q.x, q.y, kind)
  for (let i = 1; i < path.length; i++)
    w.link('road', path[i - 1]!.x, path[i - 1]!.y, dirTo(path[i - 1]!.x, path[i - 1]!.y, path[i]!.x, path[i]!.y)!)
  for (const q of path) if (w.rail(q.x, q.y)) openCrossing(g, p, q)
  g.sendTiles(path)
  sweepOzdoby(g, path)
  g.bump(p, 'drogi', fresh.length)
}

/** Zrywa drogę z własnej ziemi i własnych mostów */
export function removeRoad(g: Game, p: Player, list: Point[]): void {
  const w = g.world
  const mine = list.filter(q => razeError(w, p.id, q.x, q.y) === null)
  if (!mine.length) refuse(list[0] ? razeError(w, p.id, list[0].x, list[0].y)! : 'Tu nie ma drogi')
  needNear(p, mine[0]!.x, mine[0]!.y)
  const changed: Point[] = []
  let refund = 0
  for (const q of mine) {
    // To samo pole dwa razy na liście nie może dać zwrotu dwa razy
    if (!w.road(q.x, q.y)) continue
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
  for (const q of changed) if (!isCrossing(w.rail(q.x, q.y), w.road(q.x, q.y))) closeCrossing(g, q.x, q.y)
  g.sendTiles(changed)
  g.earn(p, refund)
}

export const doRoads: Doer = (g, p, a) => {
  if (a.t === 'droga') layRoad(g, p, tiles(a.path), int(a.kind ?? 0))
  else if (a.t === 'zburz-droge') removeRoad(g, p, tiles(a.tiles))
  else return undefined
  return {ok: true}
}

import {zl} from '../../shared/balance.ts'
import {BRIDGES, bridgeCost} from '../../shared/catalog/mosty.ts'
import {type Dir, dirTo, DX, DY, type Point, SIDES} from '../../shared/geo.ts'
import {bridgeTakes, crossesCleanly, isBridgeable, structureAt} from '../../shared/rail.ts'
import {roadType} from '../../shared/drogi.ts'
import {isBuildable, isWater} from '../../shared/worldgen.ts'
import {quoteLand} from '../../shared/ziemia.ts'
import type {Draft} from '../render/overlay.ts'
import {type BuildPlan, ui} from '../state.ts'
import {tilesOfBridge, world} from '../world.ts'
import {corner, EMPTY, type Idea, type PlanContext, type Planner} from './plan.ts'

interface Price {
  cost: number
  crossings: number
  land: {cost: number; plots: number}
  error: string | null
  at: number
}

function priceOfRoad(path: Point[], road: number): Price {
  const out: Price = {cost: 0, crossings: 0, land: {cost: 0, plots: 0}, error: null, at: 0}
  const type = roadType(road)
  for (let i = 0; i < path.length; i++) {
    const p = path[i]!
    const kind = world.kind(p.x, p.y)
    const bad = (error: string): Price => ({...out, error, at: i})
    if (world.blocked(p.x, p.y)) return bad('zajete')
    if (!isBuildable(kind) && !isWater(kind)) return bad('Tędy drogi się nie da')
    let mask = world.road(p.x, p.y)
    for (const q of [path[i - 1], path[i + 1]]) {
      if (!q) continue
      const d = dirTo(p.x, p.y, q.x, q.y)!
      if (isWater(kind) && !bridgeTakes(world, p.x, p.y, d, 'auto')) return bad('Najpierw most: ten musi utrzymać auto')
      mask |= 1 << d
    }
    const rail = world.rail(p.x, p.y)
    if (!crossesCleanly(rail, mask)) return bad('Droga może tor tylko przeciąć, i to na wprost')
    if (rail && !world.road(p.x, p.y)) out.crossings++
    if (!world.road(p.x, p.y) || world.surface(p.x, p.y) !== road) out.cost += type.cost
  }
  if (!out.cost) return {...out, error: 'Taka droga już tu jest'}
  const land = quoteLand(world, ui.me?.id ?? 0, path)
  if (land.blocked !== null) return {...out, error: `Nie na sprzedaż: ${world.parcel(land.blocked)?.ownerName ?? ''}`, at: land.at}
  out.land = {cost: land.cost, plots: land.buy.length}
  out.cost += land.cost
  return out
}

export const planRoad: Planner<'droga'> = (tool, {start, hover: to}) => {
  if (!start || (start.x === to.x && start.y === to.y))
    return {draft: {cursor: {x: to.x, y: to.y, size: 1, color: '#ffe14a'}}, plan: {...EMPTY, started: start !== null}, actions: null}
  const options = [corner(start, to, true), corner(start, to, false)].map(path => ({path, ...priceOfRoad(path, tool.road)}))
  const best = options.toSorted((a, b) => Number(a.error !== null) - Number(b.error !== null) || a.cost - b.cost)[0]!
  const {path, cost, crossings, land, error, at} = best
  const plan: BuildPlan = {...EMPTY, cost, length: path.length, crossings, land, started: true, error}
  const draft: Draft = {path: {tiles: path, bad: error !== null, badAt: at}}
  return error
    ? {draft, plan, actions: null}
    : {draft, plan, actions: [{t: 'droga', path: path.map(p => [p.x, p.y]), kind: tool.road}], next: to}
}

/** Najkrótszy przeskok nad wodą przez wskazane pole: od brzegu do brzegu, w czterech kierunkach i na skos */
function spanAt(p: Point, most: number, dirs: readonly Dir[]): {x: number; y: number; dir: Dir; n: number} | null {
  if (!isWater(world.kind(p.x, p.y))) return null
  let best: {x: number; y: number; dir: Dir; n: number} | null = null
  for (const d of dirs) {
    const walk = (s: 1 | -1): number => {
      let k = 0
      while (k <= most && isWater(world.kind(p.x + DX[d] * s * (k + 1), p.y + DY[d] * s * (k + 1)))) k++
      return k
    }
    const [back, front] = [walk(-1), walk(1)]
    const n = back + front + 1
    if (!best || n < best.n) best = {x: p.x - DX[d] * back, y: p.y - DY[d] * back, dir: d, n}
  }
  return best
}

export const planBridge: Planner<'most'> = (tool, c: PlanContext): Idea => {
  const type = BRIDGES.get(tool.type)!
  const {hover} = c
  const cursor = (color: string): Draft => ({cursor: {x: hover.x, y: hover.y, size: 1, color}})
  const span = spanAt(hover, type.max, type.carries.includes('auto') ? SIDES.slice(0, 2) : [0, 1, 2, 3])
  if (!span) return c.fail(cursor('#ffe14a'), 'Wskaż wodę między dwoma brzegami')
  const tiles = tilesOfBridge(span)
  const cost = bridgeCost(type, span.n)
  const bad = (error: string): Idea => c.fail({path: {tiles, bad: true}}, error, {length: span.n})
  if (span.n > type.max) return bad(`Za szeroko: ten most sięga ${type.max} pól`)
  if (span.n < type.min) return bad(`Za wąsko: ten most potrzebuje ${type.min} pól wody`)
  if (tiles.some(q => !isBridgeable(world.kind(q.x, q.y)))) return bad('za-gleboko')
  if (tiles.some(q => world.bridge(q.x, q.y))) return bad('Tu już stoi most')
  for (const end of [-1, span.n])
    if (structureAt(world.kind(span.x + DX[span.dir] * end, span.y + DY[span.dir] * end)) !== 'ziemia')
      return bad('Most musi dojść do brzegu')
  if (!c.near(hover)) return bad('Za daleko, trzeba podejść bliżej')
  return {
    draft: {path: {tiles, bad: false}, text: {x: hover.x, y: hover.y, text: `${type.name} · ${zl(cost)}`, bad: false}},
    plan: {...EMPTY, cost, length: span.n, bridges: span.n},
    actions: [{t: 'most', type: type.id, x: span.x, y: span.y, dir: span.dir, n: span.n}]
  }
}

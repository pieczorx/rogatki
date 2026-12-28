import {REFUND} from '../../shared/balance.ts'
import {bridgeCost, bridgeType, type Carry} from '../../shared/catalog/mosty.ts'
import {cutOff, footAt, improves, paveCost, razeError, roadMasks, roadType} from '../../shared/drogi.ts'
import {type Dir, dirsOf, dirTo, DX, DY, isDiagonal, type Point, SIDES, tileKey} from '../../shared/geo.ts'
import {msg, say, tr} from '../../shared/i18n/tlumacz.ts'
import {bridgeError, bridgeTakes, isCrossing, MAX_TILES, roadMeetsRail} from '../../shared/rail.ts'
import {buildingType} from '../../shared/catalog/buildings.ts'
import {isBuildable, isWater} from '../../shared/worldgen.ts'
import {plotAt, quoteLand} from '../../shared/ziemia.ts'
import {bridgeModel} from '../render/models/mosty/index.ts'
import {centreOfBridge, turnOfBridge} from '../render/mosty.ts'
import type {Draft} from '../render/overlay.ts'
import {type BuildPlan, facing, openPanel, type Span, ui} from '../state.ts'
import {zl} from '../ui/slowa.ts'
import {tilesOfBridge, world} from '../world.ts'
import {corner, EMPTY, type Idea, type PlanContext, type Planner} from './plan.ts'

type Fail = PlanContext['fail']

const RED = '#ff4b3e'
const YELLOW = '#ffe14a'
const FAR = tr('Za daleko, trzeba podejść bliżej')
/** Szerszej rzeki nie przeskoczy żaden most */
const WIDEST = 9
const square = (p: Point, color: string): Draft => ({cursor: {x: p.x, y: p.y, size: 1, color}})

// --- Woda na drodze ---

/** Przeskoki od brzegu do brzegu przez to pole wody, od najkrótszego. Szersze niż najdłuższy most mają o jedno pole za dużo. */
function spansAt(p: Point, dirs: readonly Dir[]): Span[] {
  if (!isWater(world.kind(p.x, p.y))) return []
  return dirs
    .map(dir => {
      const walk = (s: 1 | -1): number => {
        let k = 0
        while (k <= WIDEST && isWater(world.kind(p.x + DX[dir] * s * (k + 1), p.y + DY[dir] * s * (k + 1)))) k++
        return k
      }
      const back = walk(-1)
      return {x: p.x - DX[dir] * back, y: p.y - DY[dir] * back, dir, n: back + walk(1) + 1}
    })
    .toSorted((a, b) => a.n - b.n)
}

const STRAIGHT: readonly Dir[] = [0, 2]
const ANY: readonly Dir[] = [0, 1, 2, 3]

/** Trasa trafiła na wodę: zamiast samej odmowy kliknięcie otwiera panel z mostami, które sięgną drugiego brzegu */
export function wantBridge(fail: Fail, at: Point, dir: Dir | null, who: Carry, draft: Draft): Idea {
  const dirs = dir !== null ? [(dir & 3) as Dir] : who === 'auto' ? STRAIGHT : ANY
  const span = spansAt(at, dirs)[0]
  if (!span || span.n > WIDEST) return fail(draft, tr('Za szeroka woda na jakikolwiek most'))
  const back = ui.tool ? {...ui.tool} : undefined
  const text = tr('Potrzebny most na {n} {n|pole|pola|pól}', {n: span.n})
  return {
    ...fail(
      {...draft, text: {x: at.x, y: at.y, text, bad: true}},
      tr('Potrzebny most na {n} {n|pole|pola|pól}. Kliknij, jest z czego wybrać.', {n: span.n})
    ),
    label: tr('Wybierz most'),
    open: () => openPanel({kind: 'mosty', span, who, back})
  }
}

// --- Drogi ---

interface Price {
  cost: number
  crossings: number
  land: {cost: number; plots: number}
  /** Żadne pole nie jest nowe, tylko nawierzchnia lepsza */
  upgrade: boolean
  error: string | null
  at: number
  /** Pole wody bez mostu, na którym trasa utknęła */
  wet: boolean
}

function priceOfRoad(path: Point[], road: number): Price {
  const out: Price = {cost: 0, crossings: 0, land: {cost: 0, plots: 0}, upgrade: true, error: null, at: 0, wet: false}
  const masks = roadMasks(world, path)!
  let news = false
  for (let i = 0; i < path.length; i++) {
    const {x, y} = path[i]!
    const kind = world.kind(x, y)
    const bad = (error: string, wet = false): Price => ({...out, error, at: i, wet})
    if (world.blocked(x, y)) return bad('zajete')
    if (!isBuildable(kind) && !isWater(kind)) return bad(tr('Tędy drogi się nie da'))
    const mask = masks.get(tileKey(x, y))!
    if (isWater(kind) && !dirsOf(mask).every(d => bridgeTakes(world, x, y, d, 'auto'))) {
      const bridge = world.bridge(x, y)
      if (!bridge) return bad(tr('Najpierw most'), true)
      if (roadType(road).foot && !bridge.type.carries.includes('auto')) return bad(tr('Kładka ma już swoje deski'))
      return bad(bridge.type.carries.includes('auto') ? tr('Z mostu zjeżdża się na końcu') : tr('Ten most nie utrzyma auta'))
    }
    if (!roadMeetsRail(world, x, y, world.rail(x, y), mask)) return bad(tr('Droga może tor tylko przeciąć, i to na wprost'))
    if (isCrossing(world.rail(x, y), mask) && !world.road(x, y)) out.crossings++
    if (!world.road(x, y)) out.upgrade = false
    if (mask !== world.road(x, y) || improves(world, x, y, road)) news = true
    out.cost += paveCost(world, x, y, road)
  }
  if (!news)
    return {
      ...out,
      error:
        roadType(road).foot && path.some(q => !footAt(world, q.x, q.y))
          ? tr('Tędy jeżdżą auta. Chodnik idzie obok.')
          : tr('Lepszej nie trzeba: taka droga już tu jest')
    }
  const land = quoteLand(world, ui.me?.id ?? 0, path)
  if (land.blocked !== null)
    return {...out, error: tr('Nie na sprzedaż: {kto}', {kto: world.parcel(land.blocked)?.ownerName ?? ''}), at: land.at}
  out.land = {cost: land.cost, plots: land.buy.length}
  out.cost += land.cost
  return out
}

export const planRoad: Planner<'droga'> = (tool, {start, hover: to, near, fail}) => {
  if (!start || (start.x === to.x && start.y === to.y)) {
    if (!near(to)) return fail(square(to, RED), FAR)
    if (!start && isWater(world.kind(to.x, to.y)) && !world.bridge(to.x, to.y)) return wantBridge(fail, to, null, 'auto', square(to, RED))
    return {draft: square(to, YELLOW), plan: {...EMPTY, started: start !== null}, actions: null}
  }
  const options = [corner(start, to, true), corner(start, to, false)].map(path => ({path, ...priceOfRoad(path, tool.road)}))
  const best = options.toSorted(
    (a, b) => Number(a.error !== null) - Number(b.error !== null) || Number(b.wet) - Number(a.wet) || a.cost - b.cost
  )[0]!
  const {path, cost, crossings, land, upgrade, error, at, wet} = best
  const draft: Draft = {path: {tiles: path, bad: error !== null, badAt: at}}
  if (wet) {
    const [p, q] = at ? [path[at - 1]!, path[at]!] : [path[0]!, path[1]!]
    return wantBridge(fail, path[at]!, dirTo(p.x, p.y, q.x, q.y), 'auto', draft)
  }
  const plan: BuildPlan = {...EMPTY, cost, length: path.length, crossings, land, started: true, error}
  if (error) return {draft, plan, actions: null}
  if (!near(to) || !near(start)) return fail({path: {tiles: path, bad: true}}, FAR, {length: path.length})
  if (path.length > MAX_TILES) return fail({path: {tiles: path, bad: true}}, tr('Za długi odcinek naraz'))
  const text = !cost
    ? tr('Połącz')
    : upgrade
      ? `${tr('Ulepszenie')} · ${zl(cost)}`
      : tr('{n} {n|pole|pola|pól} · {cena:zl}', {n: path.length, cena: cost})
  return {
    draft: {...draft, text: {x: to.x, y: to.y, text, bad: false}},
    plan,
    actions: [{t: 'droga', path: path.map(p => [p.x, p.y]), kind: tool.road}],
    next: to
  }
}

// --- Mosty ---

const sameSpan = (a: Span, b: Span | undefined): boolean => b !== undefined && a.x === b.x && a.y === b.y && a.dir === b.dir

export const planBridge: Planner<'most'> = (tool, {hover, near, fail}): Idea => {
  const type = bridgeType(tool.type)
  // Palcem łatwiej trafić w brzeg niż w wodę
  const wet = [hover, ...SIDES.map(d => ({x: hover.x + DX[d], y: hover.y + DY[d]}))].find(q => isWater(world.kind(q.x, q.y)))
  const spans = wet ? spansAt(wet, type.carries.includes('auto') ? STRAIGHT : ANY) : tool.span ? [tool.span] : []
  const good = spans
    .filter(s => bridgeError(world, type, s) === null)
    .toSorted((a, b) => Number(sameSpan(b, tool.span)) - Number(sameSpan(a, tool.span)))
  const span = good.length ? good[((facing.turn % good.length) + good.length) % good.length]! : spans[0]
  if (!span) return fail(square(hover, YELLOW), tr('Wskaż wodę między dwoma brzegami'))
  const error = bridgeError(world, type, span)
  if (span.n < type.min || span.n > type.max) {
    const idea = fail({path: {tiles: tilesOfBridge(span), bad: true}}, say(error!))
    if (span.n > WIDEST) return idea
    const open = (): void => openPanel({kind: 'mosty', span, who: type.carries.at(-1), back: tool.back})
    return {...idea, label: tr('Inny most'), open}
  }
  const ghost: NonNullable<Draft['ghost']> = {
    key: `most ${type.id} ${span.n} ${isDiagonal(span.dir)}`,
    shape: () => bridgeModel(type.id, span.n, isDiagonal(span.dir)).shape,
    ...centreOfBridge(span),
    z: 0,
    turn: turnOfBridge(span),
    bad: false
  }
  if (error) return fail({ghost: {...ghost, bad: true}}, say(error))
  if (!near(span)) return fail({ghost: {...ghost, bad: true}}, FAR)
  const cost = bridgeCost(type, span.n)
  return {
    draft: {ghost, text: {x: Math.floor(ghost.x), y: Math.floor(ghost.y), text: `${tr(type.name)} · ${zl(cost)}`, bad: false}},
    plan: {...EMPTY, cost, bridges: span.n},
    actions: [{t: 'most', type: type.id, ...span}]
  }
}

// --- Burzenie ---

function footprint(x: number, y: number): Point[] | null {
  for (const b of world.buildingsOn(plotAt(x, y))) {
    const {size} = buildingType(b.type)
    if (x < b.x || y < b.y || x >= b.x + size || y >= b.y + size) continue
    return Array.from({length: size * size}, (_, i) => ({x: b.x + (i % size), y: b.y + Math.floor(i / size)}))
  }
  return null
}

export function razeRoad(from: Point, to: Point, fail: Fail): Idea {
  const me = ui.me?.id ?? 0
  const [a, b] = [true, false].map(first => corner(from, to, first).filter(q => world.road(q.x, q.y)))
  const tiles = (a!.length >= b!.length ? a! : b!).slice(0, MAX_TILES)
  const mine = tiles.filter(q => razeError(world, me, q.x, q.y) === null)
  if (!mine.length) return fail({tiles: {at: tiles, color: RED}}, say(razeError(world, me, from.x, from.y) ?? msg('Tu nie ma drogi')))
  const lost = cutOff(world, footprint, mine)
  const refund = mine.reduce((sum, q) => sum + roadType(world.surface(q.x, q.y)).cost * REFUND, 0)
  const text = lost
    ? tr('{n} {n|dom|domy|domów} bez dojazdu!', {n: lost})
    : tr('{n} {n|pole|pola|pól} · zwrot {ile:zl}', {n: mine.length, ile: refund})
  return {
    draft: {tiles: {at: mine, color: RED}, text: {x: to.x, y: to.y, text, bad: lost > 0}},
    plan: {...EMPTY, length: mine.length, started: true},
    actions: [{t: 'zburz-droge', tiles: mine.map(q => [q.x, q.y])}]
  }
}

export function razeBridge(at: Point, fail: Fail): Idea {
  const b = world.bridgeInfo(at.x, at.y)!
  const type = bridgeType(b.type)
  const draft: Draft = {tiles: {at: tilesOfBridge(b), color: RED}}
  if (b.owner !== ui.me?.id) return fail(draft, tr('To nie twój most'))
  const text = tr('{co} · zwrot {ile:zl}', {co: tr(type.name), ile: bridgeCost(type, b.n) * REFUND})
  return {draft: {...draft, text: {x: at.x, y: at.y, text, bad: false}}, plan: EMPTY, actions: [{t: 'zburz-most', id: b.id}]}
}

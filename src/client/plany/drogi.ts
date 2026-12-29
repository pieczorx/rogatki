import {canUse, REFUND} from '../../shared/balance.ts'
import {bridgeCost, bridgeType, type Carry} from '../../shared/catalog/mosty.ts'
import {cutOff, razeError} from '../../shared/drogi.ts'
import {type Dir, DX, DY, isDiagonal, type Point, SIDES, tileKey} from '../../shared/geo.ts'
import {msg, say, tr} from '../../shared/i18n/tlumacz.ts'
import {bridgeError, MAX_TILES, TRACK_ERRORS} from '../../shared/rail.ts'
import {calyKawalek, planujDroge, wartoscPola} from '../../shared/ukladanie.ts'
import {buildingType} from '../../shared/catalog/buildings.ts'
import {isWater} from '../../shared/worldgen.ts'
import {plotAt, quoteLand} from '../../shared/ziemia.ts'
import {bridgeModel} from '../render/models/mosty/index.ts'
import {centreOfBridge, turnOfBridge} from '../render/mosty.ts'
import type {Draft} from '../render/overlay.ts'
import {facing, openPanel, type Span, ui} from '../state.ts'
import {zl} from '../ui/slowa.ts'
import {tilesOfBridge, world} from '../world.ts'
import {corner, EMPTY, type Idea, notForSale, type PlanContext, type Planner} from './plan.ts'
import {obrys, pasyPlanu, znikaja} from './wezly.ts'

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

export const planRoad: Planner<'droga'> = (tool, {start, hover: to, near, fail}) => {
  if (!start || (start.x === to.x && start.y === to.y)) {
    if (!near(to)) return fail(square(to, RED), FAR)
    if (!start && isWater(world.kind(to.x, to.y)) && !world.bridge(to.x, to.y)) return wantBridge(fail, to, null, 'auto', square(to, RED))
    return {draft: square(to, YELLOW), plan: {...EMPTY, started: start !== null}, actions: null}
  }
  const me = ui.me?.id ?? 0
  const id = tool.przekroj ?? 0
  const straight = start.x === to.x || start.y === to.y
  const paths = [corner(start, to, true), ...(straight ? [] : [corner(start, to, false)])]
  if (paths[0]!.length > MAX_TILES) return fail({path: {tiles: paths[0]!, bad: true}}, tr('Za długi odcinek naraz'))
  const {path, plan: p} = paths
    .map(path => ({path, plan: planujDroge(world, path, tool.road, id, me)}))
    .toSorted(
      (a, b) =>
        Number(a.plan.error !== null) - Number(b.plan.error !== null) ||
        Number(b.plan.mokro !== null) - Number(a.plan.mokro !== null) ||
        a.plan.cost - b.plan.cost
    )[0]!
  const zle = new Set(p.zle.map(q => tileKey(q.x, q.y)))
  const badAt = path.findIndex(q => zle.has(tileKey(q.x, q.y)))
  const line = (bad: boolean): Draft => ({path: {tiles: path, bad, ...(badAt < 0 ? {} : {badAt})}})
  if (p.mokro) return wantBridge(fail, p.mokro.at, p.mokro.dir, 'auto', line(true))
  // Szeroka droga pokazuje każde pole, na którym się nie mieści, a nie tylko to na osi
  if (p.error) return fail({...line(true), ...(id ? {tiles: {at: p.zle, color: RED}} : {})}, say(p.error), {length: path.length})
  if (p.tunele && !canUse('tunel', ui.me?.level ?? 1)) return fail(line(true), say(TRACK_ERRORS['brak-tuneli']), {length: path.length})
  if (!near(to) || !near(start)) return fail(line(true), FAR, {length: path.length})
  const land = quoteLand(world, me, p.pola)
  if (land.blocked !== null) return fail(line(true), notForSale(land.blocked), {length: path.length})
  const cost = p.cost + land.cost
  const gone = znikaja(p.zmiany, p.pola)
  const text = !cost
    ? tr('Połącz')
    : p.nowych
      ? tr('{n} {n|pole|pola|pól} · {cena:zl}', {n: path.length, cena: cost})
      : `${tr('Ulepszenie')} · ${zl(cost)}`
  const [ox, oy] = [path[0]!.x, path[0]!.y]
  const ghost: Draft['ghost'] = {
    key: `droga ${id} ${tool.road} ${ox} ${oy} ${to.x} ${to.y} ${path[1]!.x} ${world.mapa.wersja}`,
    shape: () => pasyPlanu(p.zmiany, ox, oy),
    x: ox,
    y: oy,
    z: 0,
    turn: 0,
    bad: false,
    still: true
  }
  return {
    draft: {
      ...(id ? {ghost, area: obrys(p.pola)} : line(false)),
      ...(gone.at.length ? {tiles: {at: gone.at, color: RED}} : {}),
      text: {x: to.x, y: to.y, text, bad: false}
    },
    plan: {
      ...EMPTY,
      cost,
      length: path.length,
      crossings: p.przejazdy.length,
      tunnels: p.tunele,
      land: {cost: land.cost, plots: land.buy.length},
      started: true,
      znika: gone.ile
    },
    actions: [{t: 'droga', path: path.map(q => [q.x, q.y]), kind: tool.road, ...(id ? {przekroj: id} : {})}],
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
  // Szeroka droga schodzi z mapy całymi plastrami, więc od razu widać, ile naprawdę zniknie
  const mine = calyKawalek(
    world,
    tiles.filter(q => razeError(world, me, q.x, q.y) === null && !world.spis.ziemia(q.x, q.y))
  )
  if (!mine.length) return fail({tiles: {at: tiles, color: RED}}, say(razeError(world, me, from.x, from.y) ?? msg('Tu nie ma drogi')))
  const lost = cutOff(world, footprint, mine)
  const refund = mine.reduce((sum, q) => sum + wartoscPola(world, q) * REFUND, 0)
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

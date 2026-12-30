import {reactive} from 'vue'
import {PLOT, trackLimits} from '../shared/balance.ts'
import {gotowy} from '../shared/budowy.ts'
import {BUILDING_LIST, buildingType} from '../shared/catalog/buildings.ts'
import {distance, type Point, tileKey, tileOf} from '../shared/geo.ts'
import {FIRST_RAILS, type GoalSpot, GOALS} from '../shared/goals.ts'
import type {Miejsce, Trasa} from '../shared/miasta.ts'
import {checkTrack} from '../shared/rail.ts'
import {plotAt, plotCorner, priceOf, quoteLand, sellable} from '../shared/ziemia.ts'
import {ui} from './state.ts'
import {znaneStacje} from './ui/pamiec.ts'
import {world} from './world.ts'

/** Dokąd prowadzi strzałka celu. Kartka z celem pokazuje to samo, co znacznik w świecie. */
export interface Target extends Point {
  /** Podpowiedziane miejsce na przystanek */
  stop?: Miejsce
}

export const doCelu = reactive({
  at: null as Target | null,
  /** Ile pól, w zaokrągleniu */
  far: 0
})

export const goalSpot = (): GoalSpot | undefined => GOALS[ui.me?.goal ?? -1]?.spot

const nearest = <T extends Point>(list: Iterable<T>, from: Point): T | null => {
  let best: T | null = null
  let near = Infinity
  for (const one of list) {
    const far = distance(one.x, one.y, from.x, from.y)
    if (far >= near) continue
    near = far
    best = one
  }
  return best
}

const shopAt = (type: string, from: Point): Point | null => {
  const {size} = buildingType(type)
  const b = nearest(
    [...world.buildings.values()].filter(one => one.type === type && gotowy(one)),
    from
  )
  return b && {x: b.x + size / 2 - 0.5, y: b.y + size}
}

/** Wolna działka we wsi: najbliższa, ale nie za wszelką cenę */
function plotFor(from: Point): Point | null {
  const at = tileOf(plotAt(from.x, from.y))
  let best: Point | null = null
  let least = Infinity
  for (let dx = -9; dx <= 9; dx++) {
    for (let dy = -9; dy <= 9; dy++) {
      const plot = tileKey(at.x + dx, at.y + dy)
      if (!world.plots.has(plot) || world.buildingsOn(plot).length) continue
      const mine = world.parcel(plot)?.owner === ui.me?.id
      if (!mine && (world.parcel(plot) || !sellable(world, plot))) continue
      const o = plotCorner(plot)
      const [x, y] = [o.x + PLOT / 2 - 0.5, o.y + PLOT / 2 - 0.5]
      // Na środku działki musi się zmieścić dom
      if (world.road(Math.floor(x), Math.floor(y)) || world.blocked(Math.floor(x), Math.floor(y))) continue
      const score = Math.hypot(dx, dy) * 12 + (mine ? 0 : (priceOf(world, plot) ?? Infinity))
      if (score >= least) continue
      least = score
      best = {x, y}
    }
  }
  return best
}

/** Najtańszy dom, na jaki pozwala poziom */
export const firstHome = () =>
  BUILDING_LIST.filter(b => b.housing && b.price && b.level <= (ui.me?.level ?? 1)).toSorted((a, b) => a.price! - b.price!)[0]!

// --- Pierwsza linia ---

const laid = ([x, y]: readonly [number, number]): boolean => world.rail(x, y) !== 0

/** Czego jeszcze brakuje: od którego końca zacząć i dokąd iść. Kolejność pól to kolejność układania. */
export function gapOf(t: Trasa, from: Point): [number, number][] {
  const near = (p: readonly [number, number] | undefined): number => (p ? distance(p[0], p[1], from.x, from.y) : Infinity)
  const first = t.path.findIndex(p => !laid(p))
  if (first < 0) return []
  const last = t.path.findLastIndex(p => !laid(p))
  // Ostatnia leżąca szyna też należy do odcinka, bo do niej trzeba się podłączyć
  const ahead = t.path.slice(Math.max(0, first - 1), last + 2)
  // Dopóki nie stoi żaden przystanek, zaczyna się od pierwszej wsi: na tyle gmina dała pieniądze
  if (t.a.stop === undefined && t.b.stop === undefined) return ahead
  return near(ahead[0]) <= near(ahead.at(-1)) ? ahead : ahead.toReversed()
}

/** Pola do położenia w tym celu. Pierwsze szyny opłaca gmina, i to co do złotówki, więc wtedy ani pola więcej. */
function piece(t: Trasa, from: Point): [number, number][] {
  const gap = gapOf(t, from)
  if (GOALS[ui.me?.goal ?? -1]?.id !== 'pierwszy-tor' || !gap.length) return gap
  // Szyna, do której się dokłada, już leży i nie liczy się do celu
  return gap.slice(0, FIRST_RAILS - (ui.me?.stats.tory ?? 0) + (laid(gap[0]!) ? 1 : 0))
}

/** Ile zostało do zapłacenia za tor między przystankami, a na początku za same pierwsze szyny */
export function leftToPay(t: Trasa): number {
  const path = piece(t, {x: 0, y: 0}).map(([x, y]) => ({x, y}))
  if (path.length < 2) return 0
  return checkTrack(world, 'rail', path, trackLimits(ui.me?.level ?? 1)).cost + quoteLand(world, ui.me?.id ?? 0, path).cost
}

/** Najdłuższy kawałek toru, na który teraz stać; null, gdy nie ma nawet na trzy pola */
export function affordable(t: Trasa, from: Point, reach: number): {path: [number, number][]; cost: number; added: number} | null {
  const gap = piece(t, from)
  const {money = 0, level = 1, id = 0} = ui.me ?? {}
  // Ostatnie brakujące pole też trzeba dać położyć
  for (let n = Math.min(40, gap.length); n >= Math.min(3, gap.length) && n > 1; n = Math.min(n - 1, Math.floor(n * 0.85))) {
    const path = gap.slice(0, n)
    const [x, y] = path.at(-1)!
    if (distance(x, y, from.x, from.y) > reach) continue
    const tiles = path.map(([px, py]) => ({x: px, y: py}))
    const check = checkTrack(world, 'rail', tiles, trackLimits(level))
    const land = quoteLand(world, id, tiles)
    if (check.error || land.blocked !== null) continue
    const cost = check.cost + land.cost
    if (cost <= money && check.added) return {path, cost, added: check.added}
  }
  return null
}

/** Dokąd iść z bieżącym celem */
export function targetOf(self: Point, find: Point | null, train: Point | null): Target | null {
  const {me} = ui
  if (!me) return null
  const stops = (): Point | null =>
    nearest(
      [...znaneStacje().values()].filter(s => s.owner === me.id),
      self
    )
  const village = (): Point | null => nearest(world.towns.values(), self)
  switch (goalSpot()) {
    case 'znalezisko':
      return find
    case 'kram':
      return shopAt('kram', self)
    case 'ciucholand':
      return shopAt('ciucholand', self) ?? village()
    case 'dzialka':
      return plotFor(self) ?? village()
    case 'przystanek': {
      const {trasa} = me
      if (!trasa) return village()
      const stop = [trasa.a, trasa.b].find(m => m.stop === undefined)
      return stop ? {x: stop.x, y: stop.y, stop} : null
    }
    case 'tor': {
      const gap = me.trasa ? gapOf(me.trasa, self) : []
      return gap.length ? {x: gap[0]![0], y: gap[0]![1]} : null
    }
    case 'pociag':
      return train ?? stops()
    case 'stacja':
      return stops()
    case 'wies':
      return village()
    case undefined:
      return null
  }
}

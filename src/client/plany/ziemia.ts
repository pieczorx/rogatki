import {type Point, tileKey, tileOf} from '../../shared/geo.ts'
import {tr} from '../../shared/i18n/tlumacz.ts'
import {estateOf, plotAt, priceOf, sellable} from '../../shared/ziemia.ts'
import type {Draft} from '../render/overlay.ts'
import {openPanel, ui} from '../state.ts'
import {zl} from '../ui/slowa.ts'
import {world} from '../world.ts'
import {middleOf} from './budynki.ts'
import {EMPTY, noRoom, notForSale, type Planner} from './plan.ts'

/** Tyle działek w każdą stronę od wskaźnika pokazuje swoją cenę */
const TAGS = 2

/** Działka na początek: najbliższa, którą da się kupić, żeby ceny było widać od razu, zanim ktoś cokolwiek wskaże */
export function firstPlot({x, y}: Point): Point {
  const at = tileOf(plotAt(x, y))
  let best = {x: Math.floor(x), y: Math.floor(y)}
  let near = Infinity
  for (let dx = -TAGS; dx <= TAGS; dx++) {
    for (let dy = -TAGS; dy <= TAGS; dy++) {
      const plot = tileKey(at.x + dx, at.y + dy)
      if (!sellable(world, plot) || world.parcel(plot)?.owner === ui.me?.id || priceOf(world, plot) === null) continue
      const middle = middleOf(plot)
      const far = Math.hypot(middle.x - x, middle.y - y)
      if (far >= near) continue
      near = far
      best = {x: Math.floor(middle.x), y: Math.floor(middle.y)}
    }
  }
  return best
}

/** Kupowanie działek po jednej: okolica pokazuje ceny, żeby było z czego wybierać */
export const planParcel: Planner<'dzialka'> = (_tool, c) => {
  const plot = plotAt(c.hover.x, c.hover.y)
  const at = tileOf(plot)
  const me = ui.me?.id
  const free: Point[] = []
  const own: Point[] = []
  const tags: {x: number; y: number; text: string}[] = []
  for (let dx = -TAGS; dx <= TAGS; dx++) {
    for (let dy = -TAGS; dy <= TAGS; dy++) {
      const near = tileKey(at.x + dx, at.y + dy)
      if (!sellable(world, near)) continue
      if (world.parcel(near)?.owner === me) own.push(tileOf(near))
      const price = world.parcel(near)?.owner === me ? null : priceOf(world, near)
      if (price === null) continue
      free.push(tileOf(near))
      if (near !== plot) tags.push({...middleOf(near), text: zl(price)})
    }
  }
  const {plots} = estateOf(world, plot)
  const show = (bad: boolean): Draft => ({
    plots: {free, own, hover: at, bad},
    tags
  })
  if (!sellable(world, plot)) return c.fail(show(true), tr('Droga, woda i skała są niczyje'))
  const middle = middleOf(plot)
  const text = (what: string): Draft['text'] => ({x: middle.x - 0.5, y: middle.y - 0.5, text: what, bad: false})
  if (world.parcel(plot)?.owner === me)
    return {draft: {...show(false), text: text(tr('Twoja'))}, plan: EMPTY, actions: null, open: () => openPanel({kind: 'dzialka', plot})}
  const price = priceOf(world, plot)
  if (price === null) return c.fail(show(true), notForSale(plot))
  const land = {cost: price, plots: plots.length}
  if (!c.near({x: middle.x - 0.5, y: middle.y - 0.5})) return c.fail(show(true), tr('Za daleko, trzeba podejść bliżej'))
  const full = noRoom(plots.length)
  if (full) return c.fail(show(true), full, {cost: price, land})
  return {
    draft: {...show(false), text: text(zl(price))},
    plan: {...EMPTY, cost: price, land},
    actions: [{t: 'kup-dzialke', plot, price}]
  }
}

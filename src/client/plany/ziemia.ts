import {PLOT, zl} from '../../shared/balance.ts'
import {tileOf} from '../../shared/geo.ts'
import {plotAt, plotCorner, priceOf} from '../../shared/ziemia.ts'
import {ui} from '../state.ts'
import {world} from '../world.ts'
import {EMPTY, type Planner} from './plan.ts'

/** Kupowanie działek po jednej */
export const planParcel: Planner<'dzialka'> = (_tool, c) => {
  const plot = plotAt(c.hover.x, c.hover.y)
  const at = plotCorner(plot)
  const mine = world.parcel(plot)?.owner === ui.me?.id
  const price = priceOf(world, plot)
  const plots = {free: [], own: mine ? [tileOf(plot)] : [], hover: tileOf(plot), bad: price === null && !mine}
  if (mine) return {draft: {plots}, plan: EMPTY, actions: null}
  if (price === null) return c.fail({plots}, `Nie na sprzedaż: ${world.parcel(plot)?.ownerName ?? ''}`)
  return {
    draft: {plots, text: {x: at.x + PLOT / 2, y: at.y + PLOT / 2, text: zl(price), bad: false}},
    plan: {...EMPTY, cost: price, land: {cost: price, plots: 1}},
    actions: [{t: 'kup-dzialke', plot, price}]
  }
}

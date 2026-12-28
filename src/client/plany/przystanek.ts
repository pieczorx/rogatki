import {STATION_SPACING, stationCost, trackLimits} from '../../shared/balance.ts'
import {buildingType} from '../../shared/catalog/buildings.ts'
import {carAt} from '../../shared/drogi.ts'
import {type Dir, dirTo, DX, DY, type Point} from '../../shared/geo.ts'
import {say as powiedz, tr} from '../../shared/i18n/tlumacz.ts'
import {platformSide, priceUnder, serves, stopReach, stubFor} from '../../shared/miasta.ts'
import {checkTrack, type Layer, straightAxis} from '../../shared/rail.ts'
import {blizniak, miejsceNaPrzystanek, zaczatek} from '../../shared/tramwaj.ts'
import {quoteLand} from '../../shared/ziemia.ts'
import {levelOf} from '../render/tracks.ts'
import {stationShape} from '../render/models/index.ts'
import type {Draft} from '../render/overlay.ts'
import {ulica, ZANURZENIE} from '../render/torowisko.ts'
import {surveyAt, verdict} from '../rozeznanie.ts'
import {ui} from '../state.ts'
import {zl} from '../ui/slowa.ts'
import {world} from '../world.ts'
import {EMPTY, type Idea, notForSale, type PlanContext, type Planner} from './plan.ts'

const mask = (layer: Layer, x: number, y: number): number => (layer === 'rail' ? world.rail(x, y) : world.tram(x, y))

/** Najbliższe pole, które pasuje: palcem trudno trafić w jedno */
function closest(at: Point, reach: number, fits: (x: number, y: number) => boolean): Point | null {
  let best: Point | null = null
  let near = Infinity
  for (let dx = -reach; dx <= reach; dx++) {
    for (let dy = -reach; dy <= reach; dy++) {
      const far = Math.hypot(dx, dy)
      if (far > reach + 0.5 || far >= near || !fits(at.x + dx, at.y + dy)) continue
      near = far
      best = {x: at.x + dx, y: at.y + dy}
    }
  }
  return best
}

/** Domy i zakłady, z których ludzie przyjdą właśnie tutaj */
function servedFrom(layer: Layer, at: Point): {x: number; y: number; size: number}[] {
  const rivals = [...world.stations.values()].filter(s => s.layer === layer && !(s.x === at.x && s.y === at.y))
  const out = []
  for (const b of world.buildings.values()) {
    const {size, housing, jobs, visitors} = buildingType(b.type)
    if (!housing && !jobs && !visitors) continue
    if (serves({...at, level: 1}, rivals, b.x + size / 2, b.y + size / 2, size)) out.push({x: b.x, y: b.y, size})
  }
  return out
}

/** Miejsce, które podpowiada cel; z bliska kursor sam w nie wpada */
function hinted(layer: Layer, at: Point): (Point & {axis: Dir}) | null {
  const line = layer === 'rail' ? ui.me?.trasa : null
  if (!line) return null
  return [line.a, line.b].find(m => m.stop === undefined && Math.hypot(m.x - at.x, m.y - at.y) <= 3) ?? null
}

/**
 * Przystanek na torze albo w szczerym polu, wtedy razem z trzema polami szyn. Na ziemi widać, z jak daleka przyjdą ludzie,
 * a w karcie narzędzia jedno zdanie mówi, ilu ich będzie i dokąd pojadą. Tramwajowy staje też na ulicy: na chodniku.
 */
export const planStop: Planner<'stacja'> = ({layer, axis: want}, c: PlanContext): Idea => {
  const tram = layer === 'tram'
  const hint = hinted(layer, c.hover)
  const fits = (x: number, y: number): boolean =>
    tram ? typeof miejsceNaPrzystanek(world, x, y) !== 'string' : straightAxis(mask(layer, x, y)) !== null
  const at = closest(c.hover, 2, fits) ?? hint ?? c.hover
  const limits = trackLimits(ui.me?.level ?? 1)
  const rails = mask(layer, at.x, at.y)
  const red: Draft = {cursor: {x: at.x, y: at.y, size: 1, color: '#ff4b3e'}}
  const stub = rails
    ? null
    : tram
      ? zaczatek(world, at.x, at.y, want, limits)
      : stubFor(world, layer, at.x, at.y, want ?? hint?.axis, limits)
  if (!rails && !stub) return c.fail(red, tr('Przystanek nie ma tu miejsca na tor i peron'))
  const me = ui.me?.id ?? 0
  const price = priceUnder(world, me)
  const spot = tram ? miejsceNaPrzystanek(world, at.x, at.y, {stub, price}) : null
  if (typeof spot === 'string') return c.fail(red, powiedz(spot))
  const axis = spot?.axis ?? (stub ? dirTo(stub[0]!.x, stub[0]!.y, at.x, at.y) : straightAxis(rails))
  if (axis === null) return c.fail(red, 'zla-stacja')
  if (layer === 'rail' && world.road(at.x, at.y)) return c.fail(red, tr('Na przejeździe przystanek się nie zmieści'))
  const side = spot ? spot.side : platformSide(world, at.x, at.y, axis, price)
  if (side === null) return c.fail(red, tr('Obok toru nie ma miejsca na peron'))

  const reach = {x: at.x + 0.5, y: at.y + 0.5, r: stopReach(1), homes: servedFrom(layer, at)}
  const draft = (bad: boolean, good = !bad): Draft => ({
    ghost: {
      key: `stacja${layer}${spot?.waski}`,
      shape: () => stationShape(1, layer, 1, spot?.waski ? 'jeden' : undefined),
      x: at.x + 0.5,
      y: at.y + 0.5,
      z: levelOf(at.x, at.y) + (spot?.waski && ulica(at.x, at.y) === 'wydzielone' ? ZANURZENIE : 0),
      turn: Math.atan2(DX[side], DY[side]),
      bad
    },
    ...(stub && {path: {tiles: stub, bad}}),
    reach: {...reach, good}
  })
  const turns = {turns: stub !== null && !carAt(world, at.x, at.y)}
  const twin = tram ? blizniak(world, {...at, axis}) : null
  for (const s of world.stations.values())
    if (tram && s.layer === layer && twin && s.x === twin.x && s.y === twin.y)
      return c.fail(draft(true), tr('Ten przystanek obsługuje już oba tory'), turns)
    else if (s.layer === layer && Math.max(Math.abs(s.x - at.x), Math.abs(s.y - at.y)) < STATION_SPACING)
      return c.fail(draft(true), tr('Za blisko innego przystanku'), turns)
  if (!c.near(at)) return c.fail(draft(true), tr('Za daleko, trzeba podejść bliżej'), turns)
  const land = quoteLand(world, me, [...(stub ?? []), spot?.waski ? at : {x: at.x + DX[side], y: at.y + DY[side]}])
  if (land.blocked !== null) return c.fail(draft(true), notForSale(land.blocked), turns)
  const cost = stationCost(1) + (stub ? checkTrack(world, layer, stub, limits).cost : 0) + land.cost
  const r = surveyAt(layer, at.x, at.y)
  const say = r ? verdict(r, at.x, at.y) : null
  return {
    draft: {...draft(false, say?.good ?? true), text: {x: at.x, y: at.y, text: zl(cost), bad: false}},
    plan: {...EMPTY, ...turns, cost, land: {cost: land.cost, plots: land.buy.length}, say},
    actions: [{t: 'stacja', layer, x: at.x, y: at.y, axis}],
    // Można postawić i na pustkowiu, ale przycisk nie udaje, że to dobry pomysł
    ...(say && !say.good && {label: tr('Postaw mimo to · {cena:zl}', {cena: cost})})
  }
}

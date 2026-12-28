import {BUILD_RANGE, trackLimits, zl} from '../../shared/balance.ts'
import {type Dir, DIRS, dirsOf, opposite, type Point} from '../../shared/geo.ts'
import type {Layer} from '../../shared/rail.ts'
import type {SignalInfo} from '../../shared/protocol.ts'
import {planLoop, SIGNAL_COST, signalKey} from '../../shared/semafory.ts'
import {quoteLand} from '../../shared/ziemia.ts'
import {lightSignal, semaphoreMast} from '../render/models/signals.ts'
import type {Draft} from '../render/overlay.ts'
import {signalSpot} from '../render/signals.ts'
import {facing, ui} from '../state.ts'
import {world} from '../world.ts'
import {EMPTY, type Planner} from './plan.ts'

const RED = '#ff4b3e'
const maskAt = (p: Point): number => world.rail(p.x, p.y) || world.tram(p.x, p.y)

/** Najbliższe pole toru: w sam tor trudno trafić, zwłaszcza palcem */
function trackNear(at: Point): Point | null {
  let best: Point | null = null
  let near = 2.5
  for (let dy = -2; dy <= 2; dy++)
    for (let dx = -2; dx <= 2; dx++) {
      const p = {x: at.x + dx, y: at.y + dy}
      const far = Math.hypot(dx, dy)
      if (far >= near || !maskAt(p)) continue
      near = far
      best = p
    }
  return best
}

/** W którą stronę toru patrzy teraz semafor: ta z dwóch, która jest bliżej kierunku wybranego przez gracza */
export function signalDir(mask: number, wanted: Dir): Dir {
  const away = (d: Dir): number => Math.min((d - wanted + 8) % 8, (wanted - d + 8) % 8)
  return dirsOf(mask).toSorted((a, b) => away(a) - away(b))[0]!
}

/** Odwraca semafor pod wskaźnikiem */
export function turnSignal(at: Point | null): void {
  const p = at && trackNear(at)
  facing.dir = opposite(p ? signalDir(maskAt(p), facing.dir) : facing.dir)
}

export const planSignal: Planner<'semafor'> = (_tool, c) => {
  const at = trackNear(c.hover)
  if (!at) return c.fail({cursor: {x: c.hover.x, y: c.hover.y, size: 1, color: RED}}, 'Semafor stoi przy torze')
  const mask = maskAt(at)
  const dir = signalDir(mask, facing.dir)
  const spot = signalSpot(at.x, at.y, dir)
  const wire = world.wire(at.x, at.y) !== 0
  const ghost: NonNullable<Draft['ghost']> = {
    key: `semafor${wire}`,
    shape: wire ? lightSignal : semaphoreMast,
    x: spot.x,
    y: spot.z,
    z: spot.y,
    turn: spot.turn,
    bad: false
  }
  const ways = [{x: at.x, y: at.y, options: [dir], chosen: dir}]
  const bad = (error: string): ReturnType<typeof c.fail> => c.fail({ghost: {...ghost, bad: true}, ways}, error)
  if (dirsOf(mask).length > 2) return bad('Na zwrotnicy nie stanie. Postaw go pole wcześniej.')
  if (world.road(at.x, at.y)) return bad('Na przejeździe stoją już rogatki')
  if (world.signals.has(signalKey(at.x, at.y, dir))) return bad('W tę stronę już tu stoi. Obróć go.')
  if (!c.near(at, BUILD_RANGE)) return bad('Za daleko, trzeba podejść bliżej')
  return {
    draft: {ghost, ways, text: {x: at.x, y: at.y, text: `Semafor · ${zl(SIGNAL_COST)}`, bad: false}},
    plan: {...EMPTY, cost: SIGNAL_COST},
    actions: [{t: 'semafor', x: at.x, y: at.y, dir}]
  }
}

export const planPassing: Planner<'mijanka'> = (_tool, c) => {
  const at = trackNear(c.hover) ?? c.hover
  const layer: Layer = world.rail(at.x, at.y) || !world.tram(at.x, at.y) ? 'rail' : 'tram'
  const loop = planLoop(world, layer, at.x, at.y, trackLimits(ui.me?.level ?? 1))
  if (typeof loop === 'string') return c.fail({cursor: {x: at.x, y: at.y, size: 1, color: RED}}, loop)
  const {path, signals} = loop
  const land = quoteLand(world, ui.me?.id ?? 0, path)
  const bad = (error: string, badAt?: number): ReturnType<typeof c.fail> => c.fail({path: {tiles: path, bad: true, badAt}}, error)
  if (land.blocked !== null) return bad(`Nie na sprzedaż: ${world.parcel(land.blocked)?.ownerName ?? ''}`, land.at)
  if (!c.near(path[0]!) || !c.near(path.at(-1)!)) return bad('Za daleko, trzeba podejść bliżej')
  const fresh = signals.filter(s => !world.signals.has(signalKey(s.x, s.y, s.dir)))
  const cost = loop.cost - (signals.length - fresh.length) * SIGNAL_COST + land.cost
  const middle = path[Math.floor(path.length / 2)]!
  return {
    draft: {
      path: {tiles: path, bad: false},
      ways: signals.map(s => ({x: s.x, y: s.y, options: [s.dir], chosen: s.dir})),
      text: {x: middle.x, y: middle.y, text: `Mijanka i ${signals.length} semafory · ${zl(cost)}`, bad: false}
    },
    plan: {...EMPTY, cost, length: path.length - 2, land: {cost: land.cost, plots: land.buy.length}},
    actions: [{t: 'tor', layer, path: path.map(p => [p.x, p.y])}, ...fresh.map(s => ({t: 'semafor' as const, x: s.x, y: s.y, dir: s.dir}))]
  }
}

/** Semafor na polu, które wskazuje burzący: najpierw znika on, a dopiero potem tor */
export const signalOn = (p: Point): SignalInfo | undefined =>
  DIRS.map(d => world.signals.get(signalKey(p.x, p.y, d))).find(s => s && s.owner === ui.me?.id)

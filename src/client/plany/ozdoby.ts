import {REFUND} from '../../shared/balance.ts'
import {colorOf, OZDOBY, type OzdobaType, ozdobaType} from '../../shared/catalog/ozdoby.ts'
import {DX, DY, type Point, SIDES} from '../../shared/geo.ts'
import {tr} from '../../shared/i18n/tlumacz.ts'
import {frontOf} from '../../shared/brzeg.ts'
import {stoiNaSkos} from '../../shared/naSkosie.ts'
import {clash, mayTake, placeError, PLOT_TRINKETS, SNAP, snap} from '../../shared/ozdoby.ts'
import type {EfektId} from '../../shared/swiatlo.ts'
import {plotAt} from '../../shared/ziemia.ts'
import {obrazOzdoby, ozdobaModel} from '../render/models/ozdoby/index.ts'
import {type Poza, pozaOf} from '../render/ozdoby.ts'
import {facing, ui} from '../state.ts'
import {zl} from '../ui/slowa.ts'
import {world} from '../world.ts'
import {zasiegOchrony} from './ochrona.ts'
import {EMPTY, type Idea, type Planner} from './plan.ts'

/** To, co jest teraz w ręku i gdzie: z tego warstwa drobiazgów rysuje światło, zanim rzecz naprawdę stanie */
export const podglad: {now: {type: string; color: string; effect: EfektId; poza: Poza} | null} = {now: null}

/** Lampa świeci na ulicę, ławka patrzy na przechodniów, a szyld wisi przodem do ludzi. Klawisz obrotu dokłada resztę. */
function turnAt(type: OzdobaType, x: number, y: number): number {
  const [tx, ty] = [Math.floor(x), Math.floor(y)]
  const [u, v] = [x - tx, y - ty]
  /** Jak daleko stąd do krawędzi pola w stronę `d` */
  const edge = (d: number): number => (DX[d]! ? (DX[d]! > 0 ? 1 - u : u) : DY[d]! > 0 ? 1 - v : v)
  if (type.mount === 'sciana') {
    const dom = world.buildingsAt(tx, ty).find(q => q.solid)?.b
    // Dom stojący na skos ma ściany na skos, a wiesza się najpierw na froncie
    if (stoiNaSkos(dom?.turn)) return (frontOf(dom!.turn!) + 4 + 2 * (facing.turn % 4)) % 8
    const free = SIDES.filter(d => !world.occupied(tx + DX[d], ty + DY[d])).toSorted((a, b) => edge(a) - edge(b))
    const d = free.length ? free[facing.turn % free.length]! : 4
    return (d + 4) % 8
  }
  let front = 4
  if (world.road(tx, ty)) {
    // Na chodniku frontem do środka jezdni, a nie do najbliższej ściany
    const [a, b] = [0.5 - u, 0.5 - v]
    front = Math.abs(a) > Math.abs(b) ? (a > 0 ? 2 : 6) : b > 0 ? 4 : 0
  } else {
    const near = SIDES.filter(d => world.road(tx + DX[d], ty + DY[d])).toSorted((a, b) => edge(a) - edge(b))
    if (near.length) front = near[0]!
  }
  return (front + 4 + facing.turn) % 8
}

const crowded = (type: OzdobaType, at: Point): boolean => {
  for (const o of world.ozdoby.values())
    if (Math.abs(o.x - at.x) < 1.2 && Math.abs(o.y - at.y) < 1.2 && clash(type, at, ozdobaType(o.type), o)) return true
  return false
}

/** Powód odmowy w tym punkcie albo null */
const refusal = (type: OzdobaType, at: Point): string | null =>
  placeError(world, ui.me?.id ?? -1, type, at.x, at.y) ?? (crowded(type, at) ? 'Tu już coś stoi. Kawałek dalej wejdzie.' : null)

/** Najbliższe wolne miejsce obok wskaźnika: z jezdni rzecz zjeżdża sama na chodnik, a z zajętego punktu tuż obok */
function settle(type: OzdobaType, at: Point): {at: Point; error: string | null} {
  const error = refusal(type, at)
  if (!error) return {at, error}
  let best: Point | null = null
  let near = 0.46
  for (let i = -3; i <= 3; i++)
    for (let k = -3; k <= 3; k++) {
      const far = Math.hypot(i, k) / SNAP
      if (far >= near) continue
      const p = {x: at.x + i / SNAP, y: at.y + k / SNAP}
      if (refusal(type, p)) continue
      near = far
      best = p
    }
  return best ? {at: best, error: null} : {at, error}
}

export const planOzdoba: Planner<'ozdoba'> = (tool, c) => {
  const type = OZDOBY.get(tool.type)
  if (!type) return c.fail({}, tr('Tego jeszcze nie ma w grze'))
  const {at, error} = settle(type, {x: snap(c.exact.x), y: snap(c.exact.y)})
  const turn = turnAt(type, at.x, at.y)
  const poza = pozaOf(type, at.x, at.y, turn)
  const color = (type.tint ? tool.color : undefined) ?? colorOf(type)
  podglad.now = {type: type.id, color, effect: tool.effect ?? type.light?.effect ?? 'brak', poza}
  const plot = plotAt(Math.floor(at.x), Math.floor(at.y))
  let here = 0
  for (const o of world.ozdoby.values()) if (plotAt(Math.floor(o.x), Math.floor(o.y)) === plot) here++
  const reason =
    (type.level ?? 1) > (ui.me?.level ?? 1)
      ? tr('Od poziomu {n}', {n: type.level!})
      : !c.near({x: at.x - 0.5, y: at.y - 0.5})
        ? tr('Za daleko, trzeba podejść bliżej')
        : error
          ? tr(error)
          : here >= PLOT_TRINKETS
            ? tr('Na tej działce nie zmieści się już nawet krasnal')
            : null
  const ghost = {
    key: `ozdoba ${type.id} ${color}`,
    shape: () => (type.id === 'wentylator' ? obrazOzdoby(type.id) : ozdobaModel(type.id, color).shape),
    x: poza.x,
    y: poza.z,
    z: poza.y - 0.04,
    turn: poza.turn,
    bad: reason !== null,
    ring: 0.55
  }
  const label = {x: poza.x - 0.5, y: poza.z - 0.5}
  const chroni = zasiegOchrony(type.id, at.x, at.y, reason === null)
  const reach = chroni && {reach: chroni.reach}
  if (reason) return c.fail({ghost, ...reach, text: {...label, text: reason, bad: true}}, reason)
  return {
    draft: {ghost, ...reach, text: {...label, text: type.price ? zl(type.price) : tr('Postaw'), bad: false}},
    plan: {...EMPTY, cost: type.price, ...(chroni && {say: chroni.say})},
    actions: [
      {
        t: 'postaw',
        type: type.id,
        x: at.x,
        y: at.y,
        turn,
        ...(tool.color && {color: tool.color}),
        ...(tool.text && {text: tool.text}),
        ...(tool.effect && {effect: tool.effect}),
        ...(tool.baner && {baner: tool.baner})
      }
    ]
  }
}

/** Drobiazg pod wskaźnikiem w trybie burzenia; null, gdy nic tu nie stoi albo nie wolno tego ruszyć */
export function razeOzdoba(at: Point): Idea | null {
  let best = null
  let near = 0.32
  const me = ui.me?.id ?? -1
  for (const o of world.ozdoby.values()) {
    const far = Math.hypot(o.x - at.x, o.y - at.y) - (ozdobaType(o.type).wide ?? 0) * 0.6
    if (far >= near || !mayTake(world, me, o, ozdobaType(o.type))) continue
    near = far
    best = o
  }
  if (!best) return null
  const type = ozdobaType(best.type)
  const size = 0.5
  const text = best.owner === me && type.price ? `${tr(type.name)} · +${zl(type.price * REFUND)}` : tr(type.name)
  return {
    draft: {
      cursor: {x: best.x - size / 2, y: best.y - size / 2, size, color: '#ff4b3e'},
      text: {x: best.x - 0.5, y: best.y - 0.5, text, bad: false}
    },
    plan: EMPTY,
    actions: [{t: 'zabierz-ozdobe', id: best.id}]
  }
}

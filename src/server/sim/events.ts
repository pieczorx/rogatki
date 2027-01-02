import {
  EVENTS,
  type EventKind,
  nextPlan,
  NOTICE_MS,
  PIGEON_HEAR,
  PIGEON_REACH,
  PIGEONS,
  PIGEONS_A_SHOUT,
  type WorldEvent
} from '../../shared/events.ts'
import {chunkAt, distance} from '../../shared/geo.ts'
import {msg, type Said} from '../../shared/i18n/tlumacz.ts'
import {hash} from '../../shared/random.ts'
import type {Game} from '../game.ts'
import type {Player, Station, Town} from '../types.ts'

/** Kto pomógł gołębiom i kto w Dzień Bez Opóźnień miał wypadek. Ważne tylko do końca wydarzenia. */
const helpers = new WeakMap<Game, Set<number>>()
const late = new WeakMap<Game, Set<number>>()

const about = (e: WorldEvent, text: string): Said => msg(text, {miejsce: e.place})

/** Miejsce blisko kogoś, kto gra, żeby było do kogo przyjść. Wybiera zegar, a nie los, więc testy są powtarzalne. */
function placeFor(g: Game, kind: EventKind, day: number): {x: number; y: number; town: number | null; place: string} {
  const players = [...g.sessions.values()]
  const chosen = players.length ? players[hash(day, 3, g.world.gen.seed) % players.length]!.player : null
  const home = g.world.towns.get(g.world.spawnTown!)!
  const from = chosen ?? {x: home.x, y: home.y}
  const closest = <T extends {x: number; y: number}>(list: Iterable<T>): T | null => {
    let best: T | null = null
    let near = Infinity
    for (const item of list) {
      const far = distance(item.x, item.y, from.x, from.y)
      if (far >= near) continue
      near = far
      best = item
    }
    return best
  }
  const stations = [...g.world.stations.values()].filter(s => s.layer === 'rail' && s.town !== null)
  const station: Station | null = closest(stations)
  if (kind === 'golebie' || kind === 'zlot') {
    if (station) return {x: station.x, y: station.y, town: station.town, place: station.name}
  }
  const served = new Set(stations.map(s => s.town))
  const town: Town =
    (kind === 'festyn' ? closest([...g.world.towns.values()].filter(t => served.has(t.id))) : null) ??
    closest(g.world.towns.values()) ??
    home
  return {x: town.x, y: town.y, town: town.id, place: town.name}
}

const announce = (g: Game): void => g.out.all('wydarzenie', g.event)

/** Raz na sekundę */
export function stepEvents(g: Game): void {
  const {event} = g
  if (event) {
    if (!g.eventOn && g.time >= event.from && g.time < event.until) {
      g.eventOn = true
      g.out.all('megafon', about(event, EVENTS[event.kind].start))
    }
    if (g.time < event.until) return
    if (event.kind !== 'golebie' || event.left) g.out.all('megafon', about(event, EVENTS[event.kind].end))
    g.event = null
    g.eventOn = false
    helpers.delete(g)
    late.delete(g)
    announce(g)
    return
  }
  const plan = nextPlan(g.time)
  if (g.time < plan.from - NOTICE_MS) return
  g.event = {...plan, ...placeFor(g, plan.kind, plan.id), ...(plan.kind === 'golebie' ? {left: PIGEONS} : {})}
  announce(g)
  if (g.time < plan.from) g.out.all('megafon', about(g.event, EVENTS[plan.kind].soon))
}

/** Wydarzenie, które właśnie trwa */
export const eventNow = (g: Game, kind: EventKind): WorldEvent | null => (g.eventOn && g.event?.kind === kind ? g.event : null)

/** Ile razy więcej płacą dziś za kurs */
export function bonus(g: Game, owner: number, town: number | null, steam: boolean): number {
  if (!g.eventOn) return 1
  if (eventNow(g, 'festyn')) return g.event!.town === town ? 2 : 1
  if (eventNow(g, 'zlot')) return steam ? 2 : 1
  return eventNow(g, 'punktualnie') && !late.get(g)?.has(owner) ? 1.5 : 1
}

/** Wypadek w Dzień Bez Opóźnień zabiera dodatek */
export function delayed(g: Game, owner: Player): void {
  if (!eventNow(g, 'punktualnie') || late.get(g)?.has(owner.id)) return
  late.set(g, (late.get(g) ?? new Set()).add(owner.id))
  if (g.isOnline(owner.id)) g.toast(owner, 'I po Dniu Bez Opóźnień. Dodatek przepadł.', 'zle')
}

/** Czy między gołębiami trzeba jechać powoli */
export function flock(g: Game, x: number, y: number): boolean {
  const e = eventNow(g, 'golebie')
  return !!e && (e.left ?? 0) > 0 && Math.abs(e.x - x) <= PIGEON_REACH && Math.abs(e.y - y) <= PIGEON_REACH
}

/** Od tylu pól krzyk donikąd nie trafia, ale mówi, czego ktoś chce, więc warto powiedzieć, gdzie są gołębie */
const SHOUTS_FROM = 60

/** Krzyk słychać dalej niż pomidora. Kto krzyczy za daleko, dowiaduje się, dokąd podejść. */
export function shoutAtPigeons(g: Game, p: Player): boolean {
  if (calm(g, p, p.x, p.y, PIGEON_HEAR - PIGEON_REACH, PIGEONS_A_SHOUT)) return true
  const e = eventNow(g, 'golebie')
  if (!e?.left) return false
  const far = distance(e.x + 0.5, e.y + 0.5, p.x, p.y)
  if (far < SHOUTS_FROM && g.ready(p, 'golebie', 12_000))
    g.toast(p, msg('Gołębie cię nie słyszą. Siedzą tu: {miejsce}, {n} m stąd.', {miejsce: e.place, n: Math.round(far) * 10}))
  return false
}

/** Ktoś przekonuje gołębie: krzykiem, trąbieniem albo pomidorem */
export function calm(g: Game, p: Player, x: number, y: number, reach: number, by: number): boolean {
  const e = eventNow(g, 'golebie')
  if (!e?.left || distance(e.x + 0.5, e.y + 0.5, x, y) > PIGEON_REACH + reach) return false
  const n = Math.min(by, e.left)
  e.left -= n
  g.bump(p, 'golebie', n)
  const all = helpers.get(g) ?? new Set<number>()
  helpers.set(g, all.add(p.id))
  announce(g)
  if (e.left > 0) return true
  g.out.all('megafon', msg('{miejsce}: gołębie podpisały porozumienie. Dostaną okruszki.', {miejsce: e.place}))
  for (const id of all) {
    const helper = g.sessions.get(id)?.player
    if (!helper) continue
    g.earn(helper, 200, 'misje')
    g.experience(helper, 20, 'przygody')
    g.out.chunk(chunkAt(helper.x, helper.y), 'efekt', {t: 'brawo', player: id, text: 'Strajk zakończony!'})
  }
  return true
}

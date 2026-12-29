import {stopTypeOf} from '../../shared/catalog/przystanki.ts'
import {type Dir, distance, DX, DY, type Point, tileKey} from '../../shared/geo.ts'
import {headingAt, headTile, type Motion, reverse, segmentLength, tileAt, tilesIn} from '../../shared/motion.ts'
import {celZa, obieg} from '../../shared/kursy.ts'
import type {Game} from '../game.ts'
import type {Station, Train} from '../types.ts'
import {POCIAG} from '../znaki.ts'
import {bannedFrom, closedTo} from './kraksy.ts'
import type {RouteRules} from './rozjazdy.ts'
import {nawroty} from './nawrot.ts'
import {specOf} from './trains.ts'
import {kosztTrasy, naPeronie, peronyAt, trzymajPrawego} from './tramwaje.ts'

/** Kabina, z której można ruszyć: czoło tam, gdzie jest, albo tam, gdzie dotąd był ogon */
export interface Cab {
  way: Motion
  at: Point
  heading: Dir | null
}

export function cabs(m: Motion, length: number): [Cab, Cab] {
  const end = m.v ? tilesIn(m) - 1 : m.seg
  const back: Motion = {...m, dirs: [...m.dirs]}
  reverse(back, length)
  const tail = tilesIn(back) - 1
  return [
    {way: {...m, dirs: m.dirs.slice(0, end)}, at: tileAt(m, end), heading: headingAt(m, end)},
    {way: back, at: tileAt(back, tail), heading: headingAt(back, tail)}
  ]
}

export interface Trip {
  way: Motion
  /** Rusza tyłem */
  turned: boolean
  route: Dir[]
  cost: number
  /** Trasa kończy się przed celem: tam zmieni kabinę i pojedzie tędy */
  potem?: Trip
}

/**
 * Jak dojechać do celu przodem i tyłem, od krótszej drogi. Obie strony szukają coraz dalej na zmianę, bo jedna z nich
 * zwykle prowadzi w złą stronę i sama obeszłaby całą sieć.
 */
export function trips(g: Game, t: Train, m: Motion, to: Station, rules: RouteRules): Trip[] {
  const {electric, length} = specOf(t)
  const how = t.layer === 'tram' ? {...rules, against: trzymajPrawego(g)} : rules
  const perony = peronyAt(g, to)
  const ways = cabs(m, length).flatMap((cab, i) =>
    perony.map(q => ({...cab, turned: i === 1, q, route: 'dalej' as Dir[] | null | 'dalej'}))
  )
  const straight = Math.max(...ways.map(({at, q}) => distance(at.x, at.y, q.x, q.y)))
  for (let most = 40 + straight * 1.6; ways.some(w => w.route === 'dalej') && !ways.some(w => Array.isArray(w.route)); most *= 4)
    for (const w of ways) if (w.route === 'dalej') w.route = g.network.search(t.layer, w.at, w.heading, w.q, electric, how, most)
  const found = ways
    .flatMap(({way, turned, at, heading, route: short}) => {
      if (!Array.isArray(short)) return []
      const route = wzdluzPeronu(g, t, to, at, short, heading, how)
      return [{way, turned, route, cost: kosztTrasy(g, t, at, route, turned)}]
    })
    .sort((a, b) => a.cost - b.cost)
  return found.length || t.layer !== 'tram' ? found : podjazdem(g, t, m, to, how)
}

/** Trasa bez oglądania się na innych: ile pól przodem albo tyłem, kierunek po kierunku */
interface Zwykla {
  rev: number
  semafory: number
  turned: boolean
  route: Uint8Array
  cost: number
}
const zwykle = new WeakMap<Game, Map<string, Zwykla>>()
const NAJWIECEJ_TRAS = 30_000

/** Tramwaj patrzy też na pasy jezdni, a na cudzym torze decydują zgody: jedno i drugie zmienia się poza torami */
export const pamietana = (g: Game, t: Train): boolean => t.layer === 'rail' && !closedTo(g, t)

/**
 * Droga, którą pojechałby pociąg, gdyby na torach nikogo nie było. Na tych samych przystankach pociągi stają co okrążenie
 * tak samo, więc po pierwszym razie odpowiedź już jest. Null, gdy zwykłej drogi nie ma.
 */
export function zwyklaTrasa(g: Game, t: Train, to: Station): Trip | null {
  if (!pamietana(g, t)) return trips(g, t, t.motion, to, {closed: closedTo(g, t)})[0] ?? null
  const {electric, length} = specOf(t)
  const kabiny = cabs(t.motion, length)
  const skad = kabiny.map(({at, heading}) => `${at.x} ${at.y} ${heading}`).join()
  const key = `${skad} ${length} ${electric} ${to.id} ${to.type} ${to.x} ${to.y} ${to.side}`
  const {x, y} = headTile(t.motion)
  const rev = g.network.rev(t.layer, x, y, headingAt(t.motion, t.motion.seg))
  const semafory = g.world.signalsVersion
  let znane = zwykle.get(g)
  if (!znane) zwykle.set(g, (znane = new Map()))
  const old = znane.get(key)
  if (old?.rev === rev && old.semafory === semafory)
    return {way: kabiny[Number(old.turned)]!.way, turned: old.turned, route: [...old.route] as Dir[], cost: old.cost}
  const [trip = null] = trips(g, t, t.motion, to, {})
  if (trip) {
    if (znane.size > NAJWIECEJ_TRAS) znane.clear()
    znane.set(key, {rev, semafory, turned: trip.turned, route: Uint8Array.from(trip.route), cost: trip.cost})
  }
  return trip
}

/** Czy na tej drodze nikt nie stoi, więc żaden objazd nie będzie lepszy */
export function wolna(g: Game, t: Train, {way, route}: Trip, koszt: (key: number) => number): boolean {
  let {x, y} = tileAt(way, tilesIn(way) - 1)
  for (const d of route) {
    x += DX[d]
    y += DY[d]
    if (g.world.znaki.at(x, y) & POCIAG && koszt(g.world.klucz(t.layer, x, y, d))) return false
  }
  return true
}

/** Trasa kończy się w środku peronu. Długi skład podjeżdża dalej, żeby wagony też stanęły przy peronie, a nie za nim. */
function wzdluzPeronu(g: Game, t: Train, to: Station, from: Point, route: Dir[], heading: Dir | null, {closed}: RouteRules): Dir[] {
  const {length, electric} = specOf(t)
  const half = Math.min(stopTypeOf(to).long >> 1, Math.floor(length / 2))
  const d = route.at(-1) ?? heading
  if (!half || d === null) return route
  let {x, y} = from
  for (const one of route) [x, y] = [x + DX[one], y + DY[one]]
  const out = [...route]
  for (let i = 0; i < half && g.world.mask(t.layer, x, y, d) & (1 << d); i++) {
    ;[x, y] = [x + DX[d], y + DY[d]]
    if ((electric && !g.world.drut(t.layer, x, y, d)) || closed?.(x, y, d)) break
    out.push(d)
  }
  return out
}

/** Skład, któremu zwrotnice nie puszczają do celu, podjeżdża za jedną z nich, zmienia kabinę i dopiero stamtąd wraca */
export function podjazdem(g: Game, t: Train, m: Motion, to: Station, how: RouteRules): Trip[] {
  const {electric} = specOf(t)
  const spots = nawroty(g, t, m, how.closed)
  const perony = peronyAt(g, to)
  const wanted = new Set(perony.map(q => tileKey(q.x, q.y)))
  const starts = spots.map(one => one.start)
  const {far} = g.network.survey(t.layer, starts, wanted, electric, {closed: how.closed, enough: 1})
  let best: Trip | null = null
  if (![...wanted].some(key => far.has(key))) return []
  for (const {way, turned, route, parked, start} of spots) {
    if (best && start.far >= best.cost) break
    for (const q of perony) {
      const short = g.network.route(t.layer, start, start.heading, q, electric, how)
      if (!short) continue
      const back = wzdluzPeronu(g, t, to, start, short, start.heading, how)
      const cost = start.far + kosztTrasy(g, t, start, back, true)
      if (!best || cost < best.cost) best = {way, turned, route, cost, potem: {way: parked, turned: true, route: back, cost}}
    }
  }
  return best ? [best] : []
}

/** Pociąg po dojechaniu na miejsce, razem z tym, gdzie został mu ogon */
const arrived = (t: Train, {potem, way, route}: Trip): Motion => (potem ? arrived(t, potem) : poTrasie(way, route, specOf(t).length))

export function poTrasie(way: Motion, route: readonly Dir[], length: number): Motion {
  const whole: Motion = {...way, dirs: [...way.dirs, ...route]}
  // Dalej niż ogon pociąg już nie pamięta, którędy jechał
  const cut = Math.max(0, whole.dirs.length - Math.ceil(length) - 2)
  const out: Motion = {...whole, ...tileAt(whole, cut), dirs: whole.dirs.slice(cut), v: 0}
  out.seg = out.dirs.length
  out.d = segmentLength(out, out.seg)
  return out
}

/** Odcinki sprawdzone niedawno: panel pyta o ten sam kurs co kilka sekund, a między przystankami nic się nie zmienia */
interface Memory {
  stamp: string
  until: number
  legs: Map<string, Motion | null>
}
const memories = new WeakMap<Train, Memory>()
const REMEMBER_MS = 20_000
const MAX_LEGS = 300

function legsOf(g: Game, t: Train): Map<string, Motion | null> {
  const {length, electric} = specOf(t)
  const closed = closedTo(g, t) ? `${bannedFrom(g, t.owner)} ${[...g.track.closed].join()}` : ''
  const {x, y} = headTile(t.motion)
  const stamp = `${g.network.stamp(t.layer, x, y, headingAt(t.motion, t.motion.seg))} ${length} ${electric} ${closed}`
  const old = memories.get(t)
  if (old && old.stamp === stamp && old.until > g.time && old.legs.size < MAX_LEGS) return old.legs
  const legs = new Map<string, Motion | null>()
  memories.set(t, {stamp, until: g.time + REMEMBER_MS, legs})
  return legs
}

/** Jak stanie na następnej stacji, gdy nikt nie będzie zawadzał; null, gdy nie dojedzie. `fresh` dowiaduje się, że trzeba było liczyć. */
export function drive(g: Game, t: Train, m: Motion, to: Station, fresh?: () => void): Motion | null {
  if (naPeronie(g, to, headTile(m))) return m
  // Z miejsca, w którym pociąg właśnie stoi, wolno mu wyjechać z manewrem. Potem kurs ma już iść prosto.
  const manewr = m === t.motion && t.layer !== 'tram'
  const legs = legsOf(g, t)
  const spots = cabs(m, specOf(t).length).map(({at, heading}) => `${at.x} ${at.y} ${heading}`)
  // Ten sam przystanek po przebudowie ma dłuższy peron albo drugi tor, więc dojeżdża się do niego inaczej
  const key = `${spots.join()} ${to.id} ${stopTypeOf(to).id} ${manewr}`
  let there = legs.get(key)
  if (there === undefined) {
    fresh?.()
    const rules = {closed: closedTo(g, t)}
    const best = trips(g, t, m, to, rules)[0] ?? (manewr ? podjazdem(g, t, m, to, rules)[0] : undefined)
    legs.set(key, (there = best ? arrived(t, best) : null))
  }
  return there
}

const sameTrip = (a: Trip, b: Trip): boolean =>
  a.turned === b.turned && a.route.length === b.route.length && a.route.every((d, i) => d === b.route[i])

/** Czy z obu ustawień pociąg ma przed sobą te same drogi */
function sameSpot(a: Motion, b: Motion, length: number): boolean {
  const other = cabs(b, length)
  return cabs(a, length).every(({at, heading}, i) => at.x === other[i]!.at.x && at.y === other[i]!.at.y && heading === other[i]!.heading)
}

/** Czy po objeździe da się dokończyć kurs. Gdy pociąg stanie tak samo jak po zwykłej drodze, dalej nie ma co liczyć. */
function leadsOn(g: Game, t: Train, detour: Trip, usual: Trip): boolean {
  const {length} = specOf(t)
  let a: Motion | null = arrived(t, detour)
  let b: Motion | null = arrived(t, usual)
  for (let i = 1; i <= obieg(t.stops.length, t.tryb).length; i++) {
    if (b && sameSpot(a, b, length)) return true
    const to: Station | undefined = g.world.stations.get(t.stops[celZa(t, i).next]!)
    if (!to) continue
    a = drive(g, t, a, to)
    if (!a) return false
    b &&= drive(g, t, b, to)
  }
  return true
}

/**
 * Najkrótsza z dróg omijających zajęte tory, po której kurs jedzie dalej. Długi skład może wjechać objazdem na stację
 * tyłem do zwrotnicy i już z niej nie wyjechać, więc wtedy lepiej poczekać na zwykłej drodze.
 */
export function safest(g: Game, t: Train, to: Station, around: readonly Trip[]): Trip {
  const usual = zwyklaTrasa(g, t, to)
  if (!usual) return around[0]!
  return around.find(trip => sameTrip(trip, usual) || leadsOn(g, t, trip, usual)) ?? usual
}

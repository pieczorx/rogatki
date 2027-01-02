import {stopTypeOf} from '../../shared/catalog/przystanki.ts'
import {type Dir, distance, DX, DY, type Point, stepLength, tileKey} from '../../shared/geo.ts'
import {headingAt, headTile, type Motion, reverse, segmentLength, tileAt, tilesIn} from '../../shared/motion.ts'
import {polaPeronu} from '../../shared/przystanki.ts'
import type {Szyny} from '../../shared/rail.ts'
import type {Game} from '../game.ts'
import type {Station, Train} from '../types.ts'
import {bannedFrom, closedTo} from './kraksy.ts'
import type {RouteRules} from './rozjazdy.ts'
import {nawroty} from './nawrot.ts'
import {specOf} from './trains.ts'
import {celeNaStacji} from './torStacji.ts'
import {kosztKabiny, kosztTrasy, naPeronie, peronyAt, trzymajPrawego} from './tramwaje.ts'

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

/** Kabiny, z których wolno ruszyć: na torze ze znakiem kierunku nie zawraca się pod prąd. Kto już tak stoi, wyjeżdża, jak chce. */
export function kabinyDla(g: Game, t: Train, m: Motion): (Cab & {turned: boolean})[] {
  const [przod, tyl] = cabs(m, specOf(t).length)
  const pod = ({at, heading}: Cab): boolean => g.world.podZnak(t.layer, at.x, at.y, heading)
  return pod(tyl) && !pod(przod)
    ? [{...przod, turned: false}]
    : [
        {...przod, turned: false},
        {...tyl, turned: true}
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

/** Tyle dalej niż najtańsza znana droga szuka się tej, na którą nie trzeba zmieniać kabiny, i odwrotnie */
const SZUKA_PRZODEM = 260
const SZUKA_TYLEM = 60

/**
 * Jak dojechać do celu przodem i tyłem, od najtańszej drogi. Obie strony szukają coraz dalej na zmianę, bo jedna z nich
 * zwykle prowadzi w złą stronę i sama obeszłaby całą sieć. Z `obie` szuka się i tej dłuższej, o ile nie jest absurdalna.
 */
export function trips(g: Game, t: Train, m: Motion, to: Station, rules: RouteRules, obie = false): Trip[] {
  const perony = celeNaStacji(g, t, to)
  const found = naPerony(g, t, m, to, perony, rules, obie)
  // Na wybrany tor nie da się już wjechać: lepiej stanąć na drugim niż nigdzie
  return found.length || t.perony?.[to.id] === undefined ? found : naPerony(g, t, m, to, peronyAt(g, to), rules, obie)
}

function naPerony(g: Game, t: Train, m: Motion, to: Station, perony: readonly Point[], rules: RouteRules, obie: boolean): Trip[] {
  const {electric} = specOf(t)
  const layer = t.layer as Szyny
  const how = layer === 'tram' ? {...rules, against: trzymajPrawego(g)} : rules
  const ways = kabinyDla(g, t, m).flatMap(cab => perony.map(q => ({...cab, q, route: 'dalej' as Dir[] | null | 'dalej', koszt: Infinity})))
  const szukaj = (w: (typeof ways)[number], most: number): void => {
    w.route = g.network.search(layer, w.at, w.heading, w.q, electric, how, most)
    if (Array.isArray(w.route)) w.koszt = w.route.length ? g.network.koszt(layer) : 0
  }
  const straight = Math.max(...ways.map(({at, q}) => distance(at.x, at.y, q.x, q.y)))
  for (let most = 40 + straight * 1.6; ways.some(w => w.route === 'dalej') && !ways.some(w => Array.isArray(w.route)); most *= 4)
    for (const w of ways) if (w.route === 'dalej') szukaj(w, most)
  if (obie) {
    const best = Math.min(...ways.map(w => w.koszt))
    for (const w of ways) if (w.route === 'dalej') szukaj(w, best + (w.turned ? SZUKA_TYLEM : SZUKA_PRZODEM))
  }
  const found = ways
    .flatMap(({way, turned, at, heading, route: short, koszt}) => {
      if (!Array.isArray(short)) return []
      const route = wzdluzPeronu(g, t, to, at, short, heading, how)
      return [{way, turned, route, cost: koszt + g.network.costOf(route.slice(short.length)) + (turned ? kosztKabiny(t) : 0)}]
    })
    .sort((a, b) => a.cost - b.cost)
  return found.length || layer !== 'tram' ? found : podjazdem(g, t, m, to, how)
}

/** Trasa kończy się w środku peronu. Długi skład podjeżdża dalej, żeby wagony też stanęły przy peronie, a nie za nim. */
export function wzdluzPeronu(g: Game, t: Train, to: Station, from: Point, route: Dir[], heading: Dir | null, {closed}: RouteRules): Dir[] {
  const {length, electric} = specOf(t)
  const half = Math.min(polaPeronu(stopTypeOf(to), to.axis).at(-1)!, Math.floor(length / 2 / stepLength(to.axis)))
  const d = route.at(-1) ?? heading
  if (!half || d === null) return route
  let {x, y} = from
  for (const one of route) [x, y] = [x + DX[one], y + DY[one]]
  const out = [...route]
  for (let i = 0; i < half && g.world.mask(t.layer, x, y, d) & (1 << d); i++) {
    if (g.world.zakaz(t.layer, x, y, d) !== null) break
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
export const arrived = (t: Train, {potem, way, route}: Trip): Motion => (potem ? arrived(t, potem) : poTrasie(way, route, specOf(t).length))

export function poTrasie(way: Motion, route: readonly Dir[], length: number): Motion {
  const whole: Motion = {...way, dirs: [...way.dirs, ...route]}
  // Dalej niż ogon pociąg już nie pamięta, którędy jechał
  const cut = Math.max(0, whole.dirs.length - Math.ceil(length) - 2)
  const out: Motion = {...whole, ...tileAt(whole, cut), dirs: whole.dirs.slice(cut), v: 0}
  out.seg = out.dirs.length
  out.d = segmentLength(out, out.seg)
  return out
}

/** Pola, na których droga skręca, razem z początkiem i końcem: x, y, x, y */
export function zakrety(from: Point, dirs: readonly Dir[]): number[] {
  let {x, y} = from
  const out = [x, y]
  for (const [i, d] of dirs.entries()) {
    if (i && d !== dirs[i - 1]) out.push(x, y)
    x += DX[d]
    y += DY[d]
  }
  out.push(x, y)
  return out
}

const slady = new WeakMap<Motion, number[]>()
/** Którędy przyjechał skład, który stoi tak, jak każe `drive` */
export const sladJazdy = (m: Motion): number[] | null => slady.get(m) ?? null

const sladTrasy = ({way, route, potem}: Trip): number[] => [
  ...zakrety(tileAt(way, tilesIn(way) - 1), route),
  ...(potem ? sladTrasy(potem) : [])
]

/** Odcinki sprawdzone niedawno: panel pyta o ten sam kurs co kilka sekund, a między przystankami nic się nie zmienia */
interface Memory {
  stamp: string
  until: number
  legs: Map<string, Motion | null>
}
const memories = new WeakMap<Train, Memory>()
const REMEMBER_MS = 20_000
const MAX_LEGS = 300
/** Którędy pociąg trafił w to miejsce: z drogi, a nie z samego końca, wynika, ile i komu zapłaci za tory */
const trasy = new WeakMap<Motion, Trip>()
export const trasaDo = (koniec: Motion): Trip | undefined => trasy.get(koniec)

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
    if (best && there) {
      slady.set(there, sladTrasy(best))
      trasy.set(there, best)
    }
  }
  return there
}

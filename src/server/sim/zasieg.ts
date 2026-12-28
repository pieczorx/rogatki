import {DRIVER_SHARE, fare, STATION_SHARE} from '../../shared/balance.ts'
import {countDirs, type Dir, DIRS, distance, hasDir, DX, DY, type Point, stepLength, tileKey, tileOf} from '../../shared/geo.ts'
import {type Msg, msg} from '../../shared/i18n/tlumacz.ts'
import {headingAt, headTile, type Motion, reverse, segmentLength, tileAt, tilesIn} from '../../shared/motion.ts'
import type {Reach} from '../../shared/protocol.ts'
import type {Game} from '../game.ts'
import type {Station, Train} from '../types.ts'
import {bannedFrom, closedTo} from './kraksy.ts'
import type {RouteRules, Start} from './network.ts'
import {keysUnder, specOf} from './trains.ts'
import {kosztTrasy, naPeronie, peronyAt, trzymajPrawego} from './tramwaje.ts'

/** Tak daleko od końca toru szukamy stacji, do której warto go dociągnąć */
const WORTH = 600
/** Na wielkiej sieci końców toru są setki, a do podpowiedzi wystarczą najbliższe */
const MAX_ENDS = 200

/** Przodem albo tyłem, tak samo jak rusza maszynista */
function cabs(m: Motion, length: number): Motion[] {
  const ahead: Motion = {...m, dirs: m.v ? [...m.dirs] : m.dirs.slice(0, m.seg)}
  const behind: Motion = {...ahead, dirs: [...ahead.dirs]}
  reverse(behind, length)
  return [ahead, behind]
}

function startsOf(m: Motion, length: number): Start[] {
  return cabs(m, length).map((way, i) => {
    const last = tilesIn(way) - 1
    // Od czoła, bo to odległość między peronami ma się zgadzać, a nie droga ostatniego wagonu
    return {...tileAt(way, last), heading: headingAt(way, last), far: i ? way.dirs.reduce<number>((sum, d) => sum + stepLength(d), 0) : 0}
  })
}

/** Pociąg po dojechaniu na stację, razem z tym, gdzie został mu ogon; null, gdy nie dojedzie */
function drive(g: Game, t: Train, m: Motion, to: Station): Motion | null {
  if (naPeronie(g, to, headTile(m))) return m
  const {electric, length} = specOf(t)
  const how: RouteRules = {closed: closedTo(g, t), ...(t.layer === 'tram' && {against: trzymajPrawego(g)})}
  let best: {way: Motion; route: Dir[]; cost: number} | null = null
  for (const [i, way] of cabs(m, length).entries()) {
    const last = tilesIn(way) - 1
    const from = tileAt(way, last)
    for (const q of peronyAt(g, to)) {
      const route = g.network.route(t.layer, from, headingAt(way, last), q, electric, how)
      if (!route) continue
      const cost = kosztTrasy(g, t, from, route, i > 0)
      if (!best || cost < best.cost) best = {way, route, cost}
    }
  }
  if (!best) return null
  const {way, route} = best
  const whole: Motion = {...way, dirs: [...way.dirs, ...route]}
  // Dalej niż ogon pociąg już nie pamięta, którędy jechał
  const cut = Math.max(0, whole.dirs.length - Math.ceil(length) - 2)
  const out: Motion = {...whole, ...tileAt(whole, cut), dirs: whole.dirs.slice(cut), v: 0}
  out.seg = out.dirs.length
  out.d = segmentLength(out, out.seg)
  return out
}

/** Od którego przystanku zacznie: do stacji pod własnymi kołami nie da się dojechać */
export function firstStop(g: Game, t: Train, stops: readonly Station[]): number {
  const under = new Set(keysUnder(t))
  return Math.max(
    0,
    stops.findIndex(s => !peronyAt(g, s).some(p => under.has(keyOf(p))))
  )
}

interface Fault {
  text: Msg
  at: Point
  /** Psuje się dopiero powrót na początek, więc wystarczy dodać coś po drodze */
  closing: boolean
}

/**
 * Przejeżdża cały kurs na sucho, z powrotem na początek, tak samo jak potem maszynista. Sama odległość między stacjami
 * nie wystarczy: długi skład potrafi stanąć na peronie z ogonem za zwrotnicą i już z niej nie skorzystać.
 */
export function rehearse(g: Game, t: Train, stops: readonly Station[], first: number): {last: Motion; fault: Fault | null} {
  let m = t.motion
  let last = m
  const head = headTile(m)
  const home = g.network.component(t.layer, head.x, head.y)
  const apart = stops.find(s => !peronyW(g, s, home).length)
  if (apart) {
    const text = msg('Brak torów do stacji {stacja}', {stacja: apart.name})
    return {last, fault: {text, at: {x: apart.x, y: apart.y}, closing: false}}
  }
  for (let i = first; i <= stops.length + first; i++) {
    const to = stops[i % stops.length]!
    const next = drive(g, t, m, to)
    const closing = i >= stops.length
    if (!next) return {last, fault: {...describe(g, t, m, i === first ? null : stops[(i - 1) % stops.length]!, to), closing}}
    m = next
    if (!closing) last = m
  }
  return {last, fault: null}
}

const keyOf = (p: Point): number => tileKey(p.x, p.y)

/** Perony stacji leżące w tej samej sieci: tramwaj stanie na dowolnym z dwóch torów przystanku */
const peronyW = (g: Game, s: Station, home: number): Point[] => peronyAt(g, s).filter(p => g.network.component(s.layer, p.x, p.y) === home)

/** Pola trasy po kolei, od pierwszego za startem; null, gdy trasy nie ma */
function way(g: Game, t: Train, starts: readonly Start[], to: Station, electric: boolean, rules: RouteRules): Point[] | null {
  for (const start of starts) {
    for (const q of peronyAt(g, to)) {
      const dirs = g.network.route(t.layer, start, start.heading, q, electric, rules)
      if (!dirs) continue
      let {x, y} = start
      return dirs.map(d => ({x: (x += DX[d]), y: (y += DY[d])}))
    }
  }
  return null
}

interface Block {
  kind: 'drut' | 'zamkniete' | 'luk'
  /** Pierwsze pole, którego pociąg nie przejedzie */
  at: Point
  /** Ile takich pól jest po drodze */
  n: number
}

/** Co stoi na przeszkodzie między miejscami połączonymi torem. Null, gdy da się przejechać. */
function blockade(g: Game, t: Train, starts: readonly Start[], to: Station): Block | null {
  const {electric} = specOf(t)
  const closed = closedTo(g, t)
  if (way(g, t, starts, to, electric, {closed})) return null
  if (electric) {
    const bare = way(g, t, starts, to, false, {closed})?.filter(p => !g.world.wire(p.x, p.y))
    if (bare?.length) return {kind: 'drut', at: bare[0]!, n: bare.length}
  }
  const shut = closed && way(g, t, starts, to, false, {})?.filter(p => closed(p.x, p.y))
  if (shut?.length) return {kind: 'zamkniete', at: shut[0]!, n: shut.length}
  return {kind: 'luk', at: to, n: 0}
}

/** Dlaczego nie przejedzie tego odcinka i w którym miejscu to widać */
function describe(g: Game, t: Train, m: Motion, from: Station | null, to: Station): {text: Msg; at: Point} {
  const block = blockade(g, t, startsOf(m, specOf(t).length), to)
  const at = {x: (block?.at ?? to).x, y: (block?.at ?? to).y}
  if (block?.kind === 'drut')
    return {text: msg('Do stacji {stacja} brakuje drutu na {n} {n|polu|polach|polach}', {stacja: to.name, n: block.n}), at}
  if (block?.kind === 'zamkniete') {
    const text = bannedFrom(g, t.owner)
      ? msg('Droga do stacji {stacja} prowadzi cudzym torem, a te są dla ciebie zamknięte. Za dużo kraks.', {stacja: to.name})
      : msg('Do stacji {stacja} prowadzi prywatny tor: {kto} wpuszcza tylko swoje pociągi', {
          stacja: to.name,
          kto: g.nameOf(g.world.trackOwner(at.x, at.y))
        })
    return {text, at}
  }
  const text = from
    ? msg('Ze stacji {skad} nie wjedzie się prosto na stację {stacja}. Dodaj między nimi taką, na której pociąg zawróci.', {
        skad: from.name,
        stacja: to.name
      })
    : msg('Stąd zwrotnice nie puszczą do stacji {stacja}. Zacznij kurs od innej.', {stacja: to.name})
  return {text, at}
}

/** Dokąd ten pociąg dojedzie i skąd wróci na początek kursu */
export function reachOf(g: Game, t: Train, stops: readonly Station[]): Reach {
  const {electric, comfort, seats, length} = specOf(t)
  const closed = closedTo(g, t)
  const head = headTile(t.motion)
  const home = g.network.component(t.layer, head.x, head.y)
  const all = [...g.world.stations.values()].filter(s => s.layer === t.layer)
  const perony = new Map(all.map(s => [s, peronyW(g, s, home).map(keyOf)]))
  const joined = all.filter(s => perony.get(s)!.length)
  const wanted = new Set(joined.flatMap(s => perony.get(s)!))
  const last = stops.at(-1)
  // Kurs, który już jeździ, trwa od następnego przystanku, a nowy zacznie się tak, jak go zacznie zatrudnienie
  const running = t.driver?.kind === 'maszynista' && t.stops.length === stops.length && stops.every((s, i) => s.id === t.stops[i])
  const first = running ? t.next % stops.length : firstStop(g, t, stops)
  const {last: parked, fault} = last ? rehearse(g, t, stops, first) : {last: t.motion, fault: null}
  if (fault && !fault.closing) return {stops: [], why: {text: fault.text, ...fault.at}}
  const starts = startsOf(parked, length)
  const far = g.network.survey(t.layer, starts, wanted, electric, {closed})
  // Peron pod kołami to też stacja na trasie, choć pociąg nie jedzie do niej ani przodem, ani tyłem
  if (!last) for (const key of keysUnder(t)) far.set(key, 0)
  const begin = stops[0] && peronyAt(g, stops[0]).map(({x, y}) => ({x, y, heading: null, far: 0}))
  const back = begin ? g.network.survey(t.layer, begin, wanted, electric, {closed, back: true}) : null
  const good = joined.filter(s => perony.get(s)!.some(k => far.has(k)) && (!back || perony.get(s)!.some(k => back.has(k))))
  const origin: Point = last ?? head
  const out = good
    .filter(s => s !== last)
    .map(s => {
      const {id, name, x, y, owner} = s
      const gross = fare(distance(origin.x, origin.y, x, y), comfort) * seats * (1 - DRIVER_SHARE)
      return {
        id,
        name,
        x,
        y,
        owner,
        ownerName: g.nameOf(owner),
        far: Math.round(Math.min(...perony.get(s)!.map(k => far.get(k) ?? Infinity))),
        waiting: Object.values(s.waiting).reduce((a, b) => a + b, 0),
        pay: keyOf(s) === keyOf(origin) ? 0 : Math.round(gross * (owner === t.owner ? 1 : 1 - STATION_SHARE))
      }
    })
    .sort((a, b) => a.far - b.far)
  if (out.length < (last ? 1 : 2)) return {stops: out, why: whyNot(g, t, starts, good, joined, all)}
  return {stops: out, why: fault && stops.length > 1 ? {text: fault.text, ...fault.at} : null}
}

/** Jedno zdanie i jedno miejsce na mapie: co dobudować, żeby było dokąd jeździć */
function whyNot(
  g: Game,
  t: Train,
  starts: readonly Start[],
  good: readonly Station[],
  joined: readonly Station[],
  all: readonly Station[]
): Reach['why'] {
  const head = headTile(t.motion)
  const near = (list: readonly Station[], p: Point): Station | undefined =>
    list.toSorted((a, b) => distance(a.x, a.y, p.x, p.y) - distance(b.x, b.y, p.x, p.y))[0]
  const cut = near(
    joined.filter(s => !good.includes(s)),
    head
  )
  const block = cut && blockade(g, t, starts, cut)
  if (cut && block) {
    const {n, kind} = block
    const at = {x: block.at.x, y: block.at.y}
    const where = {stacja: cut.name, n}
    if (kind === 'drut') return {text: msg('Brakuje drutu na {n} {n|polu|polach|polach} przed stacją {stacja}.', where), ...at}
    if (kind === 'zamkniete')
      return {
        text: bannedFrom(g, t.owner)
          ? 'Dalej jest cudzy tor, a cudze tory są na razie zamknięte. Za dużo kraks.'
          : msg('Dalej tor prywatny: {kto} wpuszcza tylko swoje pociągi.', {kto: g.nameOf(g.world.trackOwner(at.x, at.y))}),
        ...at
      }
    return {text: msg('Do stacji {stacja} jest tor, ale zwrotnice nie puszczają w tę stronę.', where), ...at}
  }

  const {electric} = specOf(t)
  // Pole spoza mapy na liście szukanych każe obejść całą sieć, a nie tylko drogę do stacji
  const seen = g.network.survey(t.layer, starts, new Set([-1]), electric, {closed: closedTo(g, t)})
  const ends: Point[] = []
  for (const key of seen.keys()) {
    const p = tileOf(key)
    if (countDirs(g.world.mask(t.layer, p.x, p.y)) === 1 && ends.push(p) >= MAX_ENDS) break
  }
  let best: {end: Point; to: Station | null; gap: number} | null = null
  for (const s of all) {
    if (joined.includes(s) || distance(s.x, s.y, head.x, head.y) > WORTH * 2) continue
    for (const end of ends) {
      const gap = distance(s.x, s.y, end.x, end.y)
      if (gap < Math.min(WORTH, best?.gap ?? Infinity)) best = {end, to: s, gap}
    }
  }
  const lone = near(good, head)
  if (!best) {
    const text = lone
      ? msg('Przy tym torze jest tylko stacja {stacja}. Postaw drugą i będzie dokąd jeździć.', {stacja: lone.name})
      : 'Przy tym torze nie ma żadnej stacji. Postaw dwie i będzie dokąd jeździć.'
    return {text, ...((lone ? farthest(ends, lone) : undefined) ?? head)}
  }
  const {end, to, gap} = best
  const weak = DIRS.filter(d => !hasDir(g.world.mask(t.layer, end.x, end.y), d))
    .map(d => ({x: end.x + DX[d], y: end.y + DY[d]}))
    .find(p => g.world.bridge(p.x, p.y)?.type.carries.includes('pociag') === false)
  if (weak)
    return {text: msg('Dalej jest {most}, ale pociągu nie utrzyma.', {most: msg(g.world.bridge(weak.x, weak.y)!.type.name)}), ...weak}
  const anchor = near(good, end)
  const past = anchor ? Math.round(distance(anchor.x, anchor.y, end.x, end.y)) : 0
  const params = {stacja: anchor?.name ?? '', dalej: to!.name, n: past, m: Math.round(gap)}
  if (!anchor) return {text: msg('Tor kończy się tutaj, a do stacji {dalej} brakuje {m} {m|pola|pól|pól}.', params), ...end}
  return {
    text:
      past > 2
        ? msg('Tor kończy się {n} {n|pole|pola|pól} za stacją {stacja}, a do stacji {dalej} brakuje {m}.', params)
        : msg('Tor kończy się tuż za stacją {stacja}, a do stacji {dalej} brakuje {m} {m|pola|pól|pól}.', params),
    ...end
  }
}

const farthest = (list: readonly Point[], p: Point): Point | undefined =>
  list.toSorted((a, b) => distance(b.x, b.y, p.x, p.y) - distance(a.x, a.y, p.x, p.y))[0]

import {DRIVER_SHARE, fare, STATION_SHARE} from '../../shared/balance.ts'
import {countDirs, DIRS, distance, hasDir, DX, DY, type Point, tileKey, tileOf} from '../../shared/geo.ts'
import {type Msg, msg} from '../../shared/i18n/tlumacz.ts'
import {headingAt, headTile, type Motion, reverse, tileAt, tilesIn} from '../../shared/motion.ts'
import type {Reach} from '../../shared/protocol.ts'
import type {Game} from '../game.ts'
import type {Station, Train} from '../types.ts'
import {bannedFrom, closedTo} from './kraksy.ts'
import type {RouteRules, Start} from './network.ts'
import {keysUnder, specOf} from './trains.ts'

/** Tak daleko od końca toru szukamy stacji, do której warto go dociągnąć */
const WORTH = 600
/** Na wielkiej sieci końców toru są setki, a do podpowiedzi wystarczą najbliższe */
const MAX_ENDS = 200

/** Przodem albo tyłem, tak samo jak rusza maszynista */
function startsOf(t: Train): Start[] {
  const {motion: m} = t
  const ahead: Motion = {...m, dirs: m.v ? [...m.dirs] : m.dirs.slice(0, m.seg)}
  const behind: Motion = {...ahead, dirs: [...ahead.dirs]}
  const {length} = specOf(t)
  reverse(behind, length)
  return [ahead, behind].map((way, i) => {
    const last = tilesIn(way) - 1
    return {...tileAt(way, last), heading: headingAt(way, last), far: i * length}
  })
}

const from = (s: Station): Start[] => [{x: s.x, y: s.y, heading: null, far: 0}]
const keyOf = (p: Point): number => tileKey(p.x, p.y)

/** Pola trasy po kolei, od pierwszego za startem; null, gdy trasy nie ma */
function way(g: Game, t: Train, starts: readonly Start[], to: Point, electric: boolean, rules: RouteRules): Point[] | null {
  for (const start of starts) {
    const dirs = g.network.route(t.layer, start, start.heading, to, electric, rules)
    if (!dirs) continue
    let {x, y} = start
    return dirs.map(d => ({x: (x += DX[d]), y: (y += DY[d])}))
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

/** Pierwszy odcinek kursu, którego ten pociąg nie przejedzie, opisany słowami. Liczy się też powrót na początek. */
export function brokenLeg(g: Game, t: Train, stops: readonly Station[]): Msg | null {
  const head = headTile(t.motion)
  const home = g.network.component(t.layer, head.x, head.y)
  const apart = stops.find(s => g.network.component(s.layer, s.x, s.y) !== home)
  if (apart) return msg('Brak torów do stacji {stacja}', {stacja: apart.name})
  const under = new Set(keysUnder(t))
  const goal = stops.find(s => !under.has(keyOf(s)))
  const legs = stops.map((s, i) => ({starts: from(s), name: s.name as string | null, to: stops[(i + 1) % stops.length]!}))
  if (goal) legs.unshift({starts: startsOf(t), name: null, to: goal})
  for (const {starts, name, to} of legs) {
    const block = blockade(g, t, starts, to)
    if (!block) continue
    const {kind, at, n} = block
    if (kind === 'drut') return msg('Do stacji {stacja} brakuje drutu na {n} {n|polu|polach|polach}', {stacja: to.name, n})
    if (kind === 'zamkniete')
      return bannedFrom(g, t.owner)
        ? msg('Droga do stacji {stacja} prowadzi cudzym torem, a te są dla ciebie zamknięte. Za dużo kraks.', {stacja: to.name})
        : msg('Do stacji {stacja} prowadzi prywatny tor: {kto} wpuszcza tylko swoje pociągi', {
            stacja: to.name,
            kto: g.nameOf(g.world.trackOwner(at.x, at.y))
          })
    return name === null
      ? msg('Stąd zwrotnice nie puszczą do stacji {stacja}. Zacznij kurs od innej.', {stacja: to.name})
      : msg('Ze stacji {skad} nie wjedzie się prosto na stację {stacja}. Dodaj między nimi taką, na której pociąg zawróci.', {
          skad: name,
          stacja: to.name
        })
  }
  return null
}

/** Dokąd ten pociąg dojedzie i skąd wróci na początek kursu */
export function reachOf(g: Game, t: Train, stops: readonly Station[]): Reach {
  const {electric, comfort, seats} = specOf(t)
  const closed = closedTo(g, t)
  const head = headTile(t.motion)
  const home = g.network.component(t.layer, head.x, head.y)
  const all = [...g.world.stations.values()].filter(s => s.layer === t.layer)
  const joined = all.filter(s => g.network.component(s.layer, s.x, s.y) === home)
  const wanted = new Set(joined.map(keyOf))
  const last = stops.at(-1)
  const starts = last ? from(last) : startsOf(t)
  const far = g.network.survey(t.layer, starts, wanted, electric, {closed})
  // Peron pod kołami to też stacja na trasie, choć pociąg nie jedzie do niej ani przodem, ani tyłem
  if (!last) for (const key of keysUnder(t)) far.set(key, 0)
  const back = stops[0] ? g.network.survey(t.layer, from(stops[0]), wanted, electric, {closed, back: true}) : null
  const good = joined.filter(s => far.has(keyOf(s)) && (!back || back.has(keyOf(s))))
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
        far: Math.round(far.get(keyOf(s))!),
        waiting: Object.values(s.waiting).reduce((a, b) => a + b, 0),
        pay: keyOf(s) === keyOf(origin) ? 0 : Math.round(gross * (owner === t.owner ? 1 : 1 - STATION_SHARE))
      }
    })
    .sort((a, b) => a.far - b.far)
  return {stops: out, why: out.length < (last ? 1 : 2) ? whyNot(g, t, starts, good, joined, all) : null}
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
    const {at, n, kind} = block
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

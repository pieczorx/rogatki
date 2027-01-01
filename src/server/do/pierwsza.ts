import {trackLimits} from '../../shared/balance.ts'
import {pierwszy} from '../../shared/catalog/przystanki.ts'
import {type Dir, dirsOf, dirTo, distance, DX, DY, hasDir, opposite, type Point, tileKey, toChunk} from '../../shared/geo.ts'
import {FIRST_RAILS, type Goal, goalAt, GOALS, USUAL_GRANT} from '../../shared/goals.ts'
import {grantFor, type Miejsce, MIN_TRIP, minTrip, platformSide, priceUnder, type Trasa} from '../../shared/miasta.ts'
import {checkTrack, tileCost, type TileView, trackSteps} from '../../shared/rail.ts'
import {isBuildable} from '../../shared/worldgen.ts'
import {landPrice, plotAt, quoteLand, tooManyBuilt} from '../../shared/ziemia.ts'
import type {Game} from '../game.ts'
import {areaOf, pullOf} from '../sim/okolica.ts'
import {wonders} from '../sim/turysci.ts'
import type {Player, Station, Town} from '../types.ts'
import {zajeteDla} from './okolice.ts'
import {giveFirst} from './rail.ts'
import {countPlots} from './ziemia.ts'

/**
 * Pierwsza linia: dwa konkretne miejsca na przystanki i tor między nimi, z ceną, zanim gracz cokolwiek wyda.
 * Kto postawi przystanek gdzie indziej, dostaje plan od swojego przystanku.
 */

/** Tak daleko od domu szukamy pary wsi. Na odludziu trzeba zajrzeć dalej. */
const AROUND = [100, 170] as const
/** Tyle pól może dzielić wsie */
const NEAREST = 36
const FARTHEST = 0.95
/** Bliżej siebie przystanki zarabiałyby grosze */
const APART = 34
/** Wieś zajęta przez kogoś innego liczy się tak, jakby leżała o tyle dalej */
const CROWD = 400
/** W mniejszym przysiółku nie ma kto jeździć */
const ENOUGH = 15
/** Tylu parom układamy tor, i po tylu udanych wybieramy najtańszą */
const TRIES = 12
const CHOICES = 2
const WALLS = 2

/** Kto pyta o drogę: od niego zależy, czyja ziemia przeszkadza i co wolno kłaść */
type Who = Pick<Player, 'id' | 'level'>

interface Site extends Miejsce {
  /** Pola toru, od których można ciągnąć dalej: końce peronu albo całe miejsce */
  ends: Point[]
}

// --- Czy to już linia ---

const alive = (g: Game, s: Station): boolean => pullOf(areaOf(g, s)) > 0 || wonders(g, s) > 0

const stopsOf = (g: Game, p: Player): Station[] => [...(g.world.stops.get(p.id) ?? [])].map(id => g.world.stations.get(id)!)

/** Po każdym przystanku i torze: czy gracz ma już dwa miejsca, między którymi ktoś pojedzie, i czy łączy je tor */
export function pairUp(g: Game, p: Player): void {
  if (p.stats.linia) return
  const net = (s: Station): number => g.network.component(s.layer, s.x, s.y)
  let pair = false
  let line: Station | null = null
  for (const s of stopsOf(g, p)) {
    if (!alive(g, s)) continue
    for (const o of g.world.stations.values()) {
      if (o === s || o.layer !== s.layer || distance(o.x, o.y, s.x, s.y) < minTrip(s.layer)) continue
      const linked = net(o) === net(s) && (o.owner === p.id || !g.world.players.get(o.owner)?.closed)
      if ((!linked && o.owner !== p.id) || !alive(g, o)) continue
      pair = true
      if (linked && (!line || distance(s.x, s.y, p.x, p.y) < distance(line.x, line.y, p.x, p.y))) line = s
    }
  }
  if (pair && !p.stats.pary) g.bump(p, 'pary')
  if (!line) return
  g.bump(p, 'linia')
  giveFirst(g, p, line)
}

// --- Szukanie miejsc ---

/** Świat, w którym cudza ziemia i działki z chatami są zajęte: podpowiedź nie może kazać kupować czyjegoś domu razem z torem */
function viewFor(g: Game, p: Who): TileView {
  const w = g.world
  return {
    kind: (x, y) => w.kind(x, y),
    rail: (x, y) => w.rail(x, y),
    tram: (x, y) => w.tram(x, y),
    road: (x, y) => w.road(x, y),
    bridge: (x, y) => w.bridge(x, y),
    wiadukt: (x, y) => w.wiadukt(x, y),
    blocked: (x, y) => {
      if (w.blocked(x, y)) return true
      const plot = plotAt(x, y)
      const owner = w.parcel(plot)?.owner
      return owner === undefined ? w.buildingsOn(plot).length > 0 : owner !== p.id
    }
  }
}

/** Pola tuż za domami, z każdej strony wsi po trochu, a najchętniej od strony sąsiadów */
function edges(g: Game, view: TileView, t: Town, toward: Point): Point[] {
  const out: (Point & {score: number})[] = []
  for (let dx = -9; dx <= 9; dx++) {
    for (let dy = -9; dy <= 9; dy++) {
      if (Math.max(Math.abs(dx), Math.abs(dy)) < 4) continue
      const [x, y] = [t.x + dx, t.y + dy]
      if (view.blocked(x, y) || view.road(x, y) || view.rail(x, y) || view.tram(x, y) || !isBuildable(view.kind(x, y))) continue
      out.push({x, y, score: Math.hypot(dx, dy) + distance(x, y, toward.x, toward.y) * 0.2 + landPrice(g.world.gen, plotAt(x, y)) / 40})
    }
  }
  return out
    .sort((a, b) => a.score - b.score)
    .filter((_, i) => i % 8 === 0)
    .slice(0, 4)
}

/** Gdzie na początku ścieżki tor biegnie prosto i mieści się peron */
function stopOn(view: TileView, path: readonly Point[]): {at: number; axis: Dir} | null {
  for (let i = 1; i < Math.min(8, path.length - 1); i++) {
    const [a, b, c] = [path[i - 1]!, path[i]!, path[i + 1]!]
    const axis = dirTo(a.x, a.y, b.x, b.y)
    if (axis === null || axis !== dirTo(b.x, b.y, c.x, c.y) || view.road(b.x, b.y)) continue
    if (platformSide(view, b.x, b.y, axis) !== null) return {at: i, axis}
  }
  return null
}

/** Końce toru, przy którym stoi przystanek: stąd da się go przedłużyć. Za łukiem to dalej ten sam tor, a za zwrotnicą już nie. */
function endsOf(g: Game, s: Station): Point[] {
  return [s.axis, opposite(s.axis)].map(d => {
    let at: Point = {x: s.x, y: s.y}
    let go: Dir | undefined = d
    for (let i = 0; i < 60 && go !== undefined && hasDir(g.world.mask(s.layer, at.x, at.y, go), go); i++) {
      const back: Dir = opposite(go)
      at = {x: at.x + DX[go], y: at.y + DY[go]}
      const next: Dir[] = dirsOf(g.world.mask(s.layer, at.x, at.y, go)).filter(e => e !== back)
      go = next.length === 1 ? next[0] : undefined
    }
    return at
  })
}

const placeOf = (g: Game, s: Station): Site => ({
  x: s.x,
  y: s.y,
  axis: s.axis,
  town: s.name,
  cost: 0,
  stop: s.id,
  ends: endsOf(g, s)
})

const landFor = (g: Game, p: Who, tiles: readonly Point[]): number | null => {
  const {cost, blocked} = quoteLand(g.world, p.id, tiles)
  return blocked === null ? cost : null
}

/** Pola pod przystankiem: trzy szyny i peron. Null, gdy się tu już nie zmieści albo ktoś go zburzył. */
function underStop(g: Game, p: Who, view: TileView, path: readonly Point[], m: Miejsce): Point[] | null {
  if (m.stop !== undefined) return g.world.stations.has(m.stop) ? [] : null
  const at = path.findIndex(q => q.x === m.x && q.y === m.y)
  const side = platformSide(view, m.x, m.y, m.axis, priceUnder(g.world, p.id))
  return at < 1 || side === null ? null : [...path.slice(at - 1, at + 2), {x: m.x + DX[side], y: m.y + DY[side]}]
}

/** Ile plan kosztuje w tej chwili: szyny, które już leżą, i własna ziemia są za darmo. Null, gdy trasy nie da się już zbudować. */
function priced(g: Game, p: Who, plan: Pick<Trasa, 'a' | 'b' | 'path'>): Trasa | null {
  const w = g.world
  const view = viewFor(g, p)
  const path = plan.path.map(([x, y]) => ({x, y}))
  if (checkTrack(view, 'rail', path, trackLimits(p.level)).error) return null
  const rails = (some: readonly Point[]): number =>
    some.reduce((sum, q) => sum + (w.rail(q.x, q.y) ? 0 : tileCost(w.kind(q.x, q.y), 'rail')), 0)
  const paid = new Set<number>()
  const plots = new Set<number>()
  const stops: Miejsce[] = []
  const spod: Point[] = []
  for (const m of [plan.a, plan.b]) {
    const under = underStop(g, p, view, path, m)
    const land = under && landFor(g, p, under)
    if (!under || land === null) return null
    spod.push(...under)
    // Ziemia pod peronem jest już policzona razem z przystankiem
    for (const q of under) {
      paid.add(tileKey(q.x, q.y))
      plots.add(plotAt(q.x, q.y))
    }
    stops.push({...m, cost: m.stop === undefined ? pierwszy('rail').price + rails(under.slice(0, 3)) + land : 0})
  }
  const rest = path.filter(q => !plots.has(plotAt(q.x, q.y)))
  const land = landFor(g, p, rest)
  // Gdy po drodze jest za dużo działek z budynkami, kupno i tak by się nie udało
  if (land === null || tooManyBuilt(w, quoteLand(w, p.id, [...spod, ...rest]), p.level, () => countPlots(g, p.id))) return null
  const track = rails(path.filter(q => !paid.has(tileKey(q.x, q.y)))) + land
  return {a: stops[0]!, b: stops[1]!, path: plan.path, track, grant: grantFor(track)}
}

/** Szukanie, które można przerwać po każdym kawałku i dokończyć w następnym takcie */
type Search<T = Trasa | null> = Generator<undefined, T, undefined>

/** Układa tor między dwoma miejscami i liczy, ile to kosztuje */
function* connect(g: Game, p: Who, a: Site | Town, b: Site | Town): Search {
  const view = viewFor(g, p)
  const limits = trackLimits(p.level)
  const starts = (one: Site | Town, other: Point): Point[] =>
    'ends' in one
      ? one.ends.toSorted((q, r) => distance(q.x, q.y, other.x, other.y) - distance(r.x, r.y, other.x, other.y))
      : edges(g, view, one, other)
  let walls = 0
  for (const from of starts(a, b)) {
    for (const to of starts(b, a)) {
      const path = yield* trackSteps(view, 'rail', from, to, limits)
      yield
      // Rzeka bez mostu nie zniknie od startu trzy pola dalej, a każda próba przegląda całą okolicę
      if (!path && ++walls >= WALLS) return null
      if (!path || path.length < 8) continue
      const site = (one: Site | Town, way: readonly Point[]): {place: Miejsce; cut: number} | null => {
        if ('ends' in one) {
          const {ends: _, ...place} = one
          return {place, cut: 0}
        }
        const stop = stopOn(view, way)
        if (!stop) return null
        const {x, y} = way[stop.at]!
        return {place: {x, y, axis: stop.axis, town: one.name, cost: 0}, cut: stop.at - 1}
      }
      const one = site(a, path)
      const two = site(b, path.toReversed())
      if (!one || !two) continue
      if (distance(one.place.x, one.place.y, two.place.x, two.place.y) < ('ends' in a && 'ends' in b ? MIN_TRIP : APART)) continue
      const line = priced(g, p, {
        a: one.place,
        b: two.place,
        path: path.slice(one.cut, path.length - two.cut).map(q => [q.x, q.y])
      })
      if (line) return line
    }
  }
  return null
}

/** Tor między dwiema wsiami dla kogoś, kto dopiero wchodzi do gry i niczego jeszcze nie ma. `znany` wycenia od nowa gotowy plan. */
export function lineBetween(g: Game, a: Town, b: Town, znany?: Trasa | null): Trasa | null {
  if (znany !== undefined) return znany && priced(g, {id: -1, level: 1}, znany)
  const search = connect(g, {id: -1, level: 1}, a, b)
  let step = search.next()
  while (!step.done) step = search.next()
  return step.value
}

/** Miejscowości w okolicy, także te, do których nikt jeszcze nie doszedł */
function* townsAround(g: Game, x: number, y: number, around: number): Search<Town[]> {
  for (const v of g.world.gen.villagesIn(x - around, y - around, x + around, y + around)) {
    g.world.chunk(toChunk(v.x), toChunk(v.y))
    yield
  }
  return [...g.world.towns.values()]
    .filter(t => t.population >= ENOUGH && distance(t.x, t.y, x, y) < around)
    .sort((a, b) => distance(a.x, a.y, x, y) - distance(b.x, b.y, x, y))
}

/** Tyle złotych jest warte jedno pole drogi od domu: trochę droższa linia od swojej wsi jest lepsza niż tania u kogoś */
const WALK = 10
/** Ile gracz naprawdę wyda, po dopłacie gminy, i ile się nachodzi, zanim w ogóle zacznie */
const effort = (t: Trasa, home: Point): number => t.track + t.a.cost + t.b.cost - t.grant + distance(t.a.x, t.a.y, home.x, home.y) * WALK

/** Najtańsza sensowna linia w okolicy domu gracza albo od przystanku, który już stoi */
function* planLine(g: Game, p: Player): Search {
  const mine = stopsOf(g, p)
    .filter(s => s.layer === 'rail' && alive(g, s))
    .sort((a, b) => distance(a.x, a.y, p.x, p.y) - distance(b.x, b.y, p.x, p.y))
  for (const s of mine) {
    const other = mine.find(o => distance(o.x, o.y, s.x, s.y) >= MIN_TRIP)
    // Numery 1 i 2 widać na kartce i mapie, więc nie mogą się zamienić, gdy gracz przejdzie do drugiego
    const [a, b] = other && other.id < s.id ? [other, s] : [s, other]
    const line = b && (yield* connect(g, p, placeOf(g, a), placeOf(g, b)))
    if (line) return line
  }
  if (!mine.length) {
    const line = yield* ownLine(g, p)
    if (line) return line
  }
  const at = mine[0] ?? homeOf(g, p)
  for (const around of AROUND) {
    // Liczy się od środka wsi, a nie od nóg: plan nie może przeskoczyć tylko dlatego, że ktoś podszedł do znacznika
    const home = mine[0] ?? (yield* townsAround(g, at.x, at.y, around))[0] ?? at
    const line = yield* nearLine(g, p, mine, home, around)
    if (line) return line
  }
  return null
}

/** Linia między wsiami, które ta osoba dostała na początek, dopóki nikt się tam nie wprowadził */
function* ownLine(g: Game, p: Player): Search {
  if (!p.start) return null
  const zajete = zajeteDla(g, p)
  const ends: Town[] = []
  for (const [x, y] of [p.start.a, p.start.b]) {
    g.world.chunk(toChunk(x), toChunk(y))
    yield
    const town = g.world.townAt(x, y)
    if (!town || zajete({x, y})) return null
    ends.push(town)
  }
  return yield* connect(g, p, ends[0]!, ends[1]!)
}

/** Kto dostał swoją wieś, dla tego domem jest ona, choćby właśnie zwiedzał drugi koniec świata */
const homeOf = (g: Game, p: Player): Point => {
  const [house] = g.world.estates.get(p.id) ?? []
  if (house !== undefined) return g.world.buildings.get(house)!
  return p.start ? {x: p.start.a[0], y: p.start.a[1]} : {x: Math.floor(p.x), y: Math.floor(p.y)}
}

function* nearLine(g: Game, p: Player, mine: readonly Station[], home: Point, around: number): Search {
  const towns = yield* townsAround(g, home.x, home.y, around)
  const zajete = zajeteDla(g, p)
  const pairs: {from: Site | Town; to: Town; far: number}[] = []
  for (const from of mine.length ? mine.slice(0, 2).map(s => placeOf(g, s)) : towns.slice(0, 4)) {
    for (const to of towns) {
      const far = distance(from.x, from.y, to.x, to.y)
      // Tę samą parę wsi widać z obu stron, a zaczyna się od tej bliżej domu
      if (to === from || far < NEAREST || far > FARTHEST * around || (!mine.length && towns.indexOf(to) < towns.indexOf(from as Town)))
        continue
      // Do wsi, w której ktoś inny już buduje, prowadzi się tor dopiero wtedy, gdy nie ma innej
      const crowd = (zajete(to) ? CROWD : 0) + (!mine.length && zajete(from) ? CROWD : 0)
      pairs.push({from, to, far: far + distance(from.x, from.y, home.x, home.y) * 0.6 + crowd})
    }
  }
  pairs.sort((a, b) => a.far - b.far)
  let best: Trasa | null = null
  let found = 0
  for (const {from, to} of pairs.slice(0, TRIES)) {
    const line = yield* connect(g, p, from, to)
    if (!line) continue
    if (!best || effort(line, home) < effort(best, home)) best = line
    if (++found >= CHOICES) break
  }
  return best
}

// --- Co widzi gracz ---

interface Shown {
  trasa: Trasa | null
  stops: number
  text: string
  /** Kiedy ostatnio niczego nie znaleziono: na odludziu nie ma po co szukać co chwilę */
  failed?: number
}
const shown = new WeakMap<Player, Shown>()

/** Szukanie przegląda kilka wsi i trwa dłużej niż takt. Na zapas jest parę minut, więc wystarczy tyle z każdego. */
const SOON_MS = 2
/** W długim takcie, czyli w tłumie, zapas czeka: dostaje tylko tyle, żeby w ogóle szedł do przodu */
const LATE_MS = 10
const LATE_SOON_MS = 0.5
/** Tyle dostaje ten, kto już stoi przed celem, choćby takt i bez niego był za długi */
const BUDGET_MS = 5
/** Gdy ktoś już stoi przed celem, szukanie bierze to, co zostało z taktu, ale kończy tyle po jego początku */
const URGENT_MS = 45
const searches = new WeakMap<Game, Map<Player, Search>>()
const queueOf = (g: Game): Map<Player, Search> => {
  let queue = searches.get(g)
  if (!queue) searches.set(g, (queue = new Map()))
  return queue
}

/** Kto zaczyna w tej samej wsi, dostaje ten sam plan, dopóki da się go zbudować */
const VILLAGE_MS = 60_000
const villages = new WeakMap<Game, Map<number, {trasa: Trasa; at: number}>>()
const RETRY_MS = 60_000

const LINE_DONE = goalAt('tor')
const wantsLine = (p: Player): boolean => GOALS[p.goal]?.spot === 'przystanek' || GOALS[p.goal]?.spot === 'tor'
/** Plan przyda się za chwilę, więc szuka się go i trzyma już teraz: strzałka nie każe wtedy na siebie czekać */
const soon = (p: Player): boolean => p.goal <= LINE_DONE && !wantsLine(p)

const ownStops = (g: Game, p: Player): number => g.world.stops.get(p.id)?.size ?? 0

const standing = (t: Trasa): number => [t.a, t.b].filter(m => m.stop !== undefined).length

/** Kto postawił przystanek tam, gdzie wskazywał plan, zostaje przy tym planie, bo jego pierwsze szyny już tamtędy idą */
function settled(g: Game, p: Player, t: Trasa): Trasa {
  const mark = (m: Miejsce): Miejsce => {
    if (m.stop !== undefined) return m
    const s = g.world.stations.get(g.world.stationAt.get(tileKey(m.x, m.y)) ?? -1)
    return s?.owner === p.id && s.layer === 'rail' ? {...m, stop: s.id} : m
  }
  return {...t, a: mark(t.a), b: mark(t.b)}
}

const alike = (one: Trasa, two: Trasa): boolean =>
  one.track === two.track && (['a', 'b'] as const).every(end => one[end].cost === two[end].cost && one[end].stop === two[end].stop)

/** Ten sam plan z dzisiejszą ceną. Bez zmian oddaje ten sam obiekt, żeby nikomu nie wysyłać go drugi raz. */
function renew(g: Game, p: Player, t: Trasa): Trasa | null {
  const now = priced(g, p, t)
  return now && (alike(now, t) ? t : now)
}

const townOf = (g: Game, p: Player): number | undefined => {
  const {x, y} = homeOf(g, p)
  return g.world.townNear(x, y)?.id
}

/** Gotowy plan, który nic nie kosztuje: własny sprzed chwili albo ten, który dostał ktoś z tej samej wsi */
function readyLine(g: Game, p: Player): Trasa | null {
  const had = shown.get(p)
  const stops = ownStops(g, p)
  // Po restarcie serwera zostaje plan z zapisu
  const old = had ? had.trasa : p.trasa
  if (old) {
    const now = settled(g, p, old)
    // Przystanek postawiony gdzie indziej zmienia trasę, więc trzeba jej szukać od nowa
    if ((had?.stops ?? standing(old)) + standing(now) - standing(old) === stops) {
      const line = renew(g, p, standing(now) === standing(old) ? old : now)
      if (line) return line
    }
  }
  // Kto ma własne dwie wsie, tego nie obchodzi cudzy plan
  if (stops || p.start) return null
  const known = villages.get(g)?.get(townOf(g, p) ?? -1)
  return known && g.time - known.at < VILLAGE_MS ? renew(g, p, known.trasa) : null
}

function keep(g: Game, p: Player, trasa: Trasa | null): void {
  const stops = ownStops(g, p)
  shown.set(p, {trasa, stops, text: shown.get(p)?.text ?? 'null', ...(!trasa && {failed: g.time})})
  if (trasa) p.trasa = trasa
  else delete p.trasa
  g.world.touch('gracz', p)
  // Kto położył już swoje szyny, ma plan tylko dla siebie
  const town = stops || p.stats.tory || p.start ? undefined : townOf(g, p)
  if (!trasa || town === undefined) return
  let known = villages.get(g)
  if (!known) villages.set(g, (known = new Map()))
  if (known.get(town)?.trasa !== trasa) known.set(town, {trasa, at: g.time})
}

/** Co gmina dokłada do nagrody: na początku cały następny krok, żeby od pierwszych minut każdego było stać na tor */
export function grantOf(g: Game, p: Player, {grant}: Goal): number {
  if (grant === undefined) return 0
  if (grant === 'linia') return lineOf(g, p)?.grant ?? 0
  const line = readyLine(g, p)
  if (!line) return USUAL_GRANT[grant]
  if (grant === 'przystanek') return [line.a, line.b].find(m => m.stop === undefined)?.cost ?? 0
  const path = line.path.slice(0, FIRST_RAILS).map(([x, y]) => ({x, y}))
  return checkTrack(viewFor(g, p), 'rail', path, trackLimits(p.level)).cost + (landFor(g, p, path) ?? 0)
}

/** Plan pierwszej linii od ręki, choćby miał zająć cały takt. `fresh` układa go od nowa. */
export function lineOf(g: Game, p: Player, fresh = false): Trasa | null {
  if (!wantsLine(p)) return null
  let trasa = fresh ? null : readyLine(g, p)
  if (!trasa) {
    const search = planLine(g, p)
    let step = search.next()
    while (!step.done) step = search.next()
    trasa = step.value
  }
  queueOf(g).delete(p)
  keep(g, p, trasa)
  return trasa
}

/** Plan, który gracz już widzi */
export const shownLine = (p: Player): Trasa | null => (wantsLine(p) ? (shown.get(p)?.trasa ?? null) : null)

function tellLine(g: Game, p: Player, trasa: Trasa | null): void {
  const old = shown.get(p)
  const text = JSON.stringify(trasa)
  if ((old?.text ?? 'null') === text) return
  // Schowany plan dalej jest planem, zmienia się tylko to, co widać
  shown.set(p, {trasa, stops: 0, ...old, text})
  g.tell(p, {trasa})
}

/** Świat albo cel się zmienił: gotowy plan idzie od razu, a po nowy trzeba stanąć w kolejce */
export function showLine(g: Game, p: Player): void {
  const wants = wantsLine(p)
  if (!wants) tellLine(g, p, null)
  if (!wants && !soon(p)) {
    shown.delete(p)
    delete p.trasa
    return
  }
  const ready = readyLine(g, p)
  if (ready) {
    if (ready !== shown.get(p)?.trasa) keep(g, p, ready)
    if (wants) tellLine(g, p, ready)
    return
  }
  const old = shown.get(p)
  if (old?.failed !== undefined && old.stops === ownStops(g, p) && g.time - old.failed < RETRY_MS) {
    if (wants) tellLine(g, p, null)
    return
  }
  const queue = queueOf(g)
  if (!queue.has(p)) queue.set(p, planLine(g, p))
}

const CHECK_TICKS = 60
/** W każdym takcie po trochu szuka, a co kilka sekund sprawdza, czy strzałka dalej prowadzi w dobre miejsce */
export function stepLines(g: Game, began: number): void {
  // Po kilka osób na takt. Kto dopiero zbiera grzyby, a plan już ma, tego nie ma po co sprawdzać.
  for (const {player: p} of g.sessions.values())
    if ((g.tick + p.id) % CHECK_TICKS === 0 && (wantsLine(p) || (soon(p) && !shown.get(p)?.trasa))) showLine(g, p)
  const queue = queueOf(g)
  if (!queue.size) return
  const now = performance.now()
  if (!seek(g, queue, wantsLine, Math.max(now + BUDGET_MS, began + URGENT_MS))) return
  const then = performance.now()
  seek(g, queue, soon, then + (then - began > LATE_MS ? LATE_SOON_MS : SOON_MS))
}

/** Szuka planów tym, którzy pasują, i mówi, czy zdążyło dla wszystkich */
function seek(g: Game, queue: Map<Player, Search>, who: (p: Player) => boolean, until: number): boolean {
  for (const [p, search] of queue) {
    if (!g.sessions.has(p.id) || (!wantsLine(p) && !soon(p))) {
      queue.delete(p)
      continue
    }
    if (!who(p)) continue
    // Ktoś z tej samej wsi mógł znaleźć drogę, zanim przyszła na tego gracza kolej
    const ready = readyLine(g, p)
    let step = ready ? {done: true as const, value: ready} : search.next()
    while (!step.done && performance.now() < until) step = search.next()
    if (step.done) {
      queue.delete(p)
      keep(g, p, step.value)
      if (wantsLine(p)) tellLine(g, p, step.value)
    }
    if (performance.now() >= until) return false
  }
  return true
}

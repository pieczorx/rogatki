import {stationCost, trackLimits} from '../../shared/balance.ts'
import {type Dir, dirTo, distance, DX, DY, hasDir, opposite, type Point, tileKey, toChunk} from '../../shared/geo.ts'
import {GOALS} from '../../shared/goals.ts'
import {grantFor, type Miejsce, MIN_TRIP, platformSide, priceUnder, type Trasa} from '../../shared/miasta.ts'
import {checkTrack, planTrack, tileCost, type TileView} from '../../shared/rail.ts'
import {isBuildable} from '../../shared/worldgen.ts'
import {landPrice, plotAt, quoteLand} from '../../shared/ziemia.ts'
import type {Game} from '../game.ts'
import {areaOf, pullOf} from '../sim/okolica.ts'
import {wonders} from '../sim/turysci.ts'
import type {Player, Station, Town} from '../types.ts'
import {giveFirst} from './rail.ts'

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
/** W mniejszym przysiółku nie ma kto jeździć */
const ENOUGH = 15
/** Tylu parom układamy tor, i po tylu udanych wybieramy najtańszą */
const TRIES = 12
const CHOICES = 2
const WALLS = 2

interface Site extends Miejsce {
  /** Pola toru, od których można ciągnąć dalej: końce peronu albo całe miejsce */
  ends: Point[]
}

// --- Czy to już linia ---

const alive = (g: Game, s: Station): boolean => pullOf(areaOf(g, s)) > 0 || wonders(g, s) > 0

/** Po każdym przystanku i torze: czy gracz ma już dwa miejsca, między którymi ktoś pojedzie, i czy łączy je tor */
export function pairUp(g: Game, p: Player): void {
  if (p.stats.linia) return
  const net = (s: Station): number => g.network.component(s.layer, s.x, s.y)
  let pair = false
  let line: Station | null = null
  for (const s of g.world.stations.values()) {
    if (s.owner !== p.id || !alive(g, s)) continue
    for (const o of g.world.stations.values()) {
      if (o === s || o.layer !== s.layer || distance(o.x, o.y, s.x, s.y) < MIN_TRIP) continue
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
function viewFor(g: Game, p: Player): TileView {
  const w = g.world
  return {
    kind: (x, y) => w.kind(x, y),
    rail: (x, y) => w.rail(x, y),
    tram: (x, y) => w.tram(x, y),
    road: (x, y) => w.road(x, y),
    bridge: (x, y) => w.bridge(x, y),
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

/** Końce toru, przy którym stoi przystanek: stąd da się go przedłużyć */
function endsOf(g: Game, s: Station): Point[] {
  const mask = (x: number, y: number): number => g.world.mask(s.layer, x, y)
  return [s.axis, opposite(s.axis)].map(d => {
    let at: Point = {x: s.x, y: s.y}
    for (let i = 0; i < 12 && hasDir(mask(at.x, at.y), d); i++) at = {x: at.x + DX[d], y: at.y + DY[d]}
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

const landFor = (g: Game, p: Player, tiles: readonly Point[]): number | null => {
  const {cost, blocked} = quoteLand(g.world, p.id, tiles)
  return blocked === null ? cost : null
}

/** Układa tor między dwoma miejscami i liczy, ile to kosztuje */
function connect(g: Game, p: Player, a: Site | Town, b: Site | Town): Trasa | null {
  const w = g.world
  const view = viewFor(g, p)
  const limits = trackLimits(p.level)
  const starts = (one: Site | Town, other: Point): Point[] => ('ends' in one ? one.ends : edges(g, view, one, other))
  let walls = 0
  for (const from of starts(a, b)) {
    for (const to of starts(b, a)) {
      let path = planTrack(view, 'rail', from, to, limits)
      // Rzeka bez mostu nie zniknie od startu trzy pola dalej, a każda próba przegląda całą okolicę
      if (!path && ++walls >= WALLS) return null
      if (!path || path.length < 8) continue
      const site = (one: Site | Town, way: readonly Point[]): (Miejsce & {cut: number; tiles: Point[]}) | null => {
        if ('ends' in one) return {...one, cut: 0, tiles: []}
        const stop = stopOn(view, way)
        if (!stop) return null
        const at = way[stop.at]!
        const side = platformSide(view, at.x, at.y, stop.axis, priceUnder(w, p.id))!
        const rails = [way[stop.at - 1]!, at, way[stop.at + 1]!]
        const tiles = [...rails, {x: at.x + DX[side], y: at.y + DY[side]}]
        const land = landFor(g, p, tiles)
        if (land === null) return null
        const cost = stationCost(1) + rails.reduce((sum, q) => sum + tileCost(w.kind(q.x, q.y), 'rail'), 0) + land
        return {x: at.x, y: at.y, axis: stop.axis, town: one.name, cost, cut: stop.at - 1, tiles}
      }
      const one = site(a, path)
      const two = site(b, path.toReversed())
      if (!one || !two) continue
      path = path.slice(one.cut, path.length - two.cut)
      if (distance(one.x, one.y, two.x, two.y) < ('ends' in a && 'ends' in b ? MIN_TRIP : APART)) continue
      const check = checkTrack(view, 'rail', path, limits)
      // Pod perony ziemia jest już policzona razem z przystankiem
      const paid = new Set([...one.tiles, ...two.tiles].map(q => tileKey(q.x, q.y)))
      const plots = new Set([...one.tiles, ...two.tiles].map(q => plotAt(q.x, q.y)))
      const land = landFor(
        g,
        p,
        path.filter(q => !plots.has(plotAt(q.x, q.y)))
      )
      if (check.error || land === null) continue
      const rails = path.reduce(
        (sum, q) => sum + (paid.has(tileKey(q.x, q.y)) || w.rail(q.x, q.y) ? 0 : tileCost(w.kind(q.x, q.y), 'rail')),
        0
      )
      const place = ({x, y, axis, town, cost, stop}: Miejsce): Miejsce => ({x, y, axis, town, cost, ...(stop !== undefined && {stop})})
      const track = rails + land
      return {a: place(one), b: place(two), path: path.map(q => [q.x, q.y]), track, grant: grantFor(track)}
    }
  }
  return null
}

/** Miejscowości w okolicy, także te, do których nikt jeszcze nie doszedł */
function townsAround(g: Game, x: number, y: number, around: number): Town[] {
  for (const v of g.world.gen.villagesIn(x - around, y - around, x + around, y + around)) g.world.chunk(toChunk(v.x), toChunk(v.y))
  return [...g.world.towns.values()]
    .filter(t => t.population >= ENOUGH && distance(t.x, t.y, x, y) < around)
    .sort((a, b) => distance(a.x, a.y, x, y) - distance(b.x, b.y, x, y))
}

const total = (t: Trasa): number => t.track + t.a.cost + t.b.cost

/** Najtańsza sensowna linia w okolicy domu gracza albo od przystanku, który już stoi */
export function planLine(g: Game, p: Player): Trasa | null {
  const w = g.world
  const mine = [...w.stations.values()]
    .filter(s => s.owner === p.id && s.layer === 'rail' && alive(g, s))
    .sort((a, b) => distance(a.x, a.y, p.x, p.y) - distance(b.x, b.y, p.x, p.y))
  for (const s of mine) {
    const other = mine.find(o => distance(o.x, o.y, s.x, s.y) >= MIN_TRIP)
    const line = other && connect(g, p, placeOf(g, s), placeOf(g, other))
    if (line) return line
  }
  const house = [...(w.estates.get(p.id) ?? [])].map(id => w.buildings.get(id)!)[0]
  const home = mine[0] ?? house ?? {x: Math.floor(p.x), y: Math.floor(p.y)}
  for (const around of AROUND) {
    const line = nearLine(g, p, mine, home, around)
    if (line) return line
  }
  return null
}

function nearLine(g: Game, p: Player, mine: readonly Station[], home: Point, around: number): Trasa | null {
  const towns = townsAround(g, home.x, home.y, around)
  const pairs: {from: Site | Town; to: Town; far: number}[] = []
  for (const from of mine.length ? mine.slice(0, 2).map(s => placeOf(g, s)) : towns.slice(0, 4)) {
    for (const to of towns) {
      const far = distance(from.x, from.y, to.x, to.y)
      // Tę samą parę wsi widać z obu stron, a zaczyna się od tej bliżej domu
      if (to === from || far < NEAREST || far > FARTHEST * around || (!mine.length && towns.indexOf(to) < towns.indexOf(from as Town)))
        continue
      pairs.push({from, to, far: far + distance(from.x, from.y, home.x, home.y) * 0.6})
    }
  }
  pairs.sort((a, b) => a.far - b.far)
  let best: Trasa | null = null
  let found = 0
  for (const {from, to} of pairs.slice(0, TRIES)) {
    const line = connect(g, p, from, to)
    if (!line) continue
    if (!best || total(line) < total(best)) best = line
    if (++found >= CHOICES) break
  }
  return best
}

// --- Co widzi gracz ---

const shown = new WeakMap<Player, {trasa: Trasa | null; stops: number; text: string}>()

const wantsLine = (p: Player): boolean => GOALS[p.goal]?.spot === 'przystanek' || GOALS[p.goal]?.spot === 'tor'

const ownStops = (g: Game, p: Player): number => {
  let n = 0
  for (const s of g.world.stations.values()) if (s.owner === p.id) n++
  return n
}

/** Czy plan sprzed chwili dalej ma sens: nikt nie zabudował trasy ani nie kupił ziemi pod nią */
function holds(g: Game, p: Player, t: Trasa): boolean {
  const view = viewFor(g, p)
  const path = t.path.map(([x, y]) => ({x, y}))
  if (checkTrack(view, 'rail', path, trackLimits(p.level)).error || landFor(g, p, path) === null) return false
  return [t.a, t.b].every(m => (m.stop === undefined ? platformSide(view, m.x, m.y, m.axis) !== null : g.world.stations.has(m.stop)))
}

/** Plan pierwszej linii dla tego, kto właśnie ma ją zbudować; `fresh` układa go od nowa */
export function lineOf(g: Game, p: Player, fresh = false): Trasa | null {
  if (!wantsLine(p)) return null
  const old = shown.get(p)
  const stops = ownStops(g, p)
  if (old?.trasa && !fresh && old.stops === stops && holds(g, p, old.trasa)) return old.trasa
  const trasa = planLine(g, p)
  shown.set(p, {trasa, stops, text: old?.text ?? 'null'})
  return trasa
}

export function showLine(g: Game, p: Player, fresh = false): void {
  const trasa = lineOf(g, p, fresh)
  const text = JSON.stringify(trasa)
  const old = shown.get(p)
  if ((old?.text ?? 'null') === text) return
  shown.set(p, {trasa, stops: old?.stops ?? 0, text})
  g.tell(p, {trasa})
}

/** Co kilka sekund: świat się zmienia, a strzałka ma dalej prowadzić w dobre miejsce */
export function stepLines(g: Game): void {
  const second = Math.floor(g.tick / 10)
  for (const {player: p} of g.sessions.values()) if ((second + p.id) % 6 === 0 && (wantsLine(p) || shown.get(p)?.trasa)) showLine(g, p)
}

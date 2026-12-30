import {fare} from '../../shared/balance.ts'
import {pierwszy, STOPS, stopTypeOf} from '../../shared/catalog/przystanki.ts'
import {distance, tileKey, toChunk} from '../../shared/geo.ts'
import {chetnych, tylkoTowar} from '../../shared/kolejka.ts'
import {keenness, minTrip, type Rozeznanie} from '../../shared/miasta.ts'
import type {Layer} from '../../shared/rail.ts'
import type {Game} from '../game.ts'
import {areaAt, areaOf, pullOf} from '../sim/okolica.ts'
import {wonders} from '../sim/turysci.ts'
import type {Station} from '../types.ts'

/** Tak daleko szukamy, dokąd by stąd pojechać, gdy nic jeszcze nie jest połączone */
const SEARCH = 160
/** Sąsiednia miejscowość zaczyna się co najmniej tyle pól stąd */
const NEXT_TOWN = 22

/** Kogo obsłuży przystanek na tym polu i czy ci ludzie mają dokąd jechać. To samo widać przed budową i potem w panelu. */
export function survey(g: Game, layer: Layer, x: number, y: number, type = ''): Rozeznanie {
  const w = g.world
  const here = w.stations.get(w.stationAt.get(tileKey(x, y)) ?? -1)
  const own = here?.layer === layer ? here : undefined
  const kind = own ? stopTypeOf(own) : (STOPS.get(type) ?? pierwszy(layer))
  if (tylkoTowar(kind)) return {people: 0, workers: 0, wybor: 0, kolejka: 0, from: null, verdict: 'towar', top: []}
  const area = own ? areaOf(g, own) : areaAt(g, {layer, x, y, reach: kind.reach})
  const net = g.network.component(layer, x, y)
  const linked = (s: Station): boolean => net !== 0 && g.network.component(layer, s.x, s.y) === net

  const least = minTrip(layer)
  const others: {s: Station; far: number}[] = []
  let near = Infinity
  for (const s of w.stations.values()) {
    if (s === own || s.layer !== layer) continue
    const far = distance(s.x, s.y, x, y)
    near = Math.min(near, far)
    if (far >= least) others.push({s, far})
  }
  others.sort((a, b) => a.far - b.far)
  const reachable = others.filter(o => linked(o.s) && (pullOf(areaOf(g, o.s)) > 0 || wonders(g, o.s) > 0))

  const top = reachable
    .map(o => ({...o, want: (pullOf(areaOf(g, o.s)) * keenness(o.far, layer)) / (1 + o.far / 250)}))
    .sort((a, b) => b.want - a.want)
    .slice(0, 3)
    .map(({s, far}) => ({name: s.name, far: Math.round(far), fare: fare(far, 1)}))

  const main = [...area.towns].sort((a, b) => b[1] - a[1])[0]?.[0]
  const cud = wonders(g, own ?? {x, y})
  const visited = area.visitors > 0 || cud > 0
  // Kto stoi w polu, pyta, gdzie są ludzie, a nie dokąd by od nich pojechał: wieś za rogiem jest najlepszą odpowiedzią
  if (!area.people && !Math.round(area.workers) && !visited) {
    const t = nearestTown(g, x, y, 0)
    return {people: 0, workers: 0, wybor: 0, kolejka: 0, from: null, verdict: 'pusto', ...(t && {to: t}), top: []}
  }
  return {
    people: area.people,
    workers: Math.round(area.workers),
    wybor: Math.round([...area.shared.values()].reduce((a, b) => a + b, 0)),
    kolejka: chetnych(kind, area, cud),
    from: main === undefined ? null : (w.towns.get(main)?.name ?? null),
    verdict: reachable.length ? 'dobrze' : near < least ? 'blisko' : 'sam',
    ...goal(g, x, y, main, reachable[0], others[0]),
    top
  }
}

function nearestTown(g: Game, x: number, y: number, least: number, except?: number): Rozeznanie['to'] {
  const w = g.world
  for (const v of w.gen.villagesIn(x - SEARCH / 2, y - SEARCH / 2, x + SEARCH / 2, y + SEARCH / 2)) w.chunk(toChunk(v.x), toChunk(v.y))
  let best: Rozeznanie['to']
  for (const t of w.towns.values()) {
    const far = distance(t.x, t.y, x, y)
    if (t.id === except || t.population < 5 || far < least || far > SEARCH || far >= (best?.far ?? Infinity)) continue
    best = {name: t.name, x: t.x, y: t.y, far: Math.round(far), fare: fare(far, 1), stop: false, linked: false}
  }
  return best
}

/** Najbliższe miejsce, do którego warto jechać: połączony przystanek, inny przystanek albo sąsiednia miejscowość */
function goal(
  g: Game,
  x: number,
  y: number,
  main: number | undefined,
  linked: {s: Station; far: number} | undefined,
  other: {s: Station; far: number} | undefined
): Pick<Rozeznanie, 'to'> {
  const stop = ({s, far}: {s: Station; far: number}, joined: boolean): Pick<Rozeznanie, 'to'> => ({
    to: {name: s.name, x: s.x, y: s.y, far: Math.round(far), fare: fare(far, 1), stop: true, linked: joined}
  })
  if (linked) return stop(linked, true)
  const best = nearestTown(g, x, y, NEXT_TOWN, main)
  // Gotowy przystanek kawałek dalej jest lepszy niż wieś, w której trzeba go dopiero postawić
  if (other && other.far < Math.min(SEARCH, (best?.far ?? SEARCH) * 1.3)) return stop(other, false)
  return best ? {to: best} : {}
}

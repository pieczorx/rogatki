import {type Dir, distance, DX, DY, type Point} from '../../shared/geo.ts'
import {celZa, miejsce, obieg} from '../../shared/kursy.ts'
import {brakingDistance, distanceToTile, headingAt, tileAt, tilesIn} from '../../shared/motion.ts'
import type {Szyny} from '../../shared/rail.ts'
import type {Game} from '../game.ts'
import type {Station, Train} from '../types.ts'
import {closedTo} from './kraksy.ts'
import {podPradem} from './naprzod.ts'
import {type Trip, wzdluzPeronu} from './objazd.ts'
import {crowded} from './semafory.ts'
import {specOf} from './trains.ts'
import {peronyAt} from './tramwaje.ts'

/**
 * Na który tor przystanku wjechać. Domyślnie na dowolny wolny: na końcu linii oba są tak samo dobre, więc gdy na jednym ktoś
 * stoi, następny wjeżdża na drugi, zamiast czekać w polu. W środku linii dalej wygrywa tor po prawej, bo lewym jadą z przeciwka.
 */

/** Tyle dolicza się do drogi na zajęty tor: więcej niż za krótki kawałek lewym torem między rozjazdem a peronem */
const ZAJETY = 300
/** Tak długa pętla za stacją jest jeszcze pętlą, a nie przypadkową drogą dookoła świata */
const OBJAZD = 160
/** Dalej od stacji tor może się jeszcze zwolnić sam */
const BLISKO = 70


/** Pola, na których ten pojazd ma stanąć: tor wybrany w kursie albo każdy */
export function celeNaStacji(g: Game, t: Train, s: Station): Point[] {
  const perony = peronyAt(g, s)
  const wybrany = s.layer === 'bus' || perony.length < 2 ? undefined : t.perony?.[s.id]
  return wybrany === undefined ? perony : [perony[wybrany]!]
}

/** Czy z następnego przystanku wraca tam, skąd jedzie. Przelotem prawy tor jest jego, a lewym ktoś jedzie z przeciwka. */
function zawraca(t: Train): boolean {

  const n = t.stops.length
  const kolej = obieg(n, t.tryb)
  const at = miejsce(t)
  return kolej[(at + 1) % kolej.length] === kolej[(at - 1 + kolej.length) % kolej.length]
}

/** Ile innych pojazdów stoi na tym torze przystanku albo już do niego jedzie */
function ilu(g: Game, t: Train, s: Station, q: Point): number {
  const key = g.world.klucz(t.layer, q.x, q.y, s.axis)
  const kto = new Set(g.track.on.get(key))
  for (const one of g.track.zamiary.get(key) ?? []) kto.add(one.t)
  kto.delete(t)
  return kto.size
}

/** Dolicza zajętość torów do znalezionych dróg i układa je od najtańszej */
export function doliczZajete(g: Game, t: Train, s: Station, found: Trip[]): Trip[] {
  const perony = s.layer === 'rail' && zawraca(t) ? celeNaStacji(g, t, s) : []
  if (found.length < 2 || perony.length < 2) return found
  const ile = perony.map(q => ilu(g, t, s, q))
  if (ile[0] === ile[1]) return found
  const konce = found.map(trip => naKtory(trip, perony))
  if (konce.some(k => k && petla(g, t, perony[k.nr]!, k.d))) return found
  for (const [i, trip] of found.entries()) if (konce[i]) trip.cost += ZAJETY * ile[konce[i].nr]!
  return found.sort((a, b) => a.cost - b.cost)
}

/** Którym torem przystanku kończy się ta droga i w którą stronę się na niego wjeżdża */
function naKtory({way, route}: Trip, perony: readonly Point[]): {nr: number; d: Dir | null} | null {
  const last = tilesIn(way) - 1
  let {x, y} = tileAt(way, last)
  let d = headingAt(way, last)
  for (let i = 0; ; i++) {
    const nr = perony.findIndex(q => q.x === x && q.y === y)
    if (nr >= 0) return {nr, d}
    const dalej = route[i]
    if (dalej === undefined) return null
    d = dalej
    x += DX[d]
    y += DY[d]
  }
}

/** Czy za stacją jest pętla, którą wraca się bez zmiany kabiny: wtedy każdy tor ma swój kierunek i zamieniać ich nie wolno */
function petla(g: Game, t: Train, {x, y}: Point, d: Dir | null): boolean {
  const next = g.world.stations.get(t.stops[celZa(t, 1).next] ?? -1)
  if (!next || d === null) return false
  const how = {closed: closedTo(g, t)}
  const {electric} = specOf(t)
  return peronyAt(g, next).some(q =>
    Array.isArray(g.network.search('rail', {x, y}, d, q, electric, how, OBJAZD + distance(x, y, q.x, q.y) * 1.6))
  )
}

/**
 * W drodze: tor, na który jedzie, zajął ktoś inny, a drugi jest wolny. Zmienia się tylko to, co leży za drogą hamowania i czego
 * pociąg jeszcze nie dostał na własność, więc nikt przed nim nie musi stawać.
 */
export function zmienTor(g: Game, t: Train, goal: Station | undefined, brake: number): void {
  const m = t.motion
  const droga = g.track.przed(t)
  if (!goal || goal.layer !== 'rail' || !droga || m.szlak || !zawraca(t)) return
  const perony = celeNaStacji(g, t, goal)
  if (perony.length < 2) return
  const keys = perony.map(q => g.world.klucz(t.layer, q.x, q.y, goal.axis))
  const moj = keys.findIndex(key => droga.keys.indexOf(key, droga.od) >= 0)
  const inny = 1 - moj
  if (moj < 0 || droga.keys.indexOf(keys[moj]!, droga.od) - droga.od > BLISKO) return
  if (!(g.track.on.get(keys[moj]!) ?? []).some(o => o !== t && o.motion.v === 0) || ilu(g, t, goal, perony[inny]!)) return
  if (g.track.held.get(keys[moj]!) === t || (g.track.held.get(keys[inny]!) ?? g.track.hamuje.get(keys[inny]!))) return
  const stop = brakingDistance(m.v, brake) + m.v * 0.3 + 0.5
  const last = tilesIn(m) - 1
  let od = m.seg
  while (od < last && distanceToTile(m, od) < stop) od++
  // Tyle pól drogi zostaje takich, jakie były
  const zostaje = droga.od + od - m.seg
  if (distanceToTile(m, od) < stop && m.v > 0) return
  if (zostaje < droga.wolne) return
  const wjazd = droga.keys.indexOf(keys[moj]!, droga.od)
  if (petla(g, t, perony[moj]!, droga.dirs[wjazd]!)) return
  const {electric} = specOf(t)
  const closed = closedTo(g, t)
  const at = tileAt(m, od)
  const heading = headingAt(m, od)
  const stara = g.network.costOf([...m.dirs.slice(od), ...t.route])
  const rules = {extra: crowded(g, t), closed, prad: podPradem(g)}
  const nowa = g.network.search('rail', at, heading, perony[inny]!, electric, rules, stara + ZAJETY)
  if (!Array.isArray(nowa) || !nowa.length) return
  const route = wzdluzPeronu(g, t, goal, at, nowa, heading, {closed})
  m.dirs.length = od
  t.route = route
  let {x, y} = at
  g.track.przekieruj(
    t,
    zostaje,
    route.map(d => g.world.klucz(t.layer as Szyny, (x += DX[d]), (y += DY[d]), d)),
    route as Dir[]
  )
  g.motionChanged.add(t)
}

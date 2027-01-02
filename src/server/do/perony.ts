import {stopTypeOf} from '../../shared/catalog/przystanki.ts'
import {type Dir, DIRS, DX, DY, type Point} from '../../shared/geo.ts'
import {msg} from '../../shared/i18n/tlumacz.ts'
import {obieg} from '../../shared/kursy.ts'
import type {PeronKursu} from '../../shared/protocol.ts'
import {type Game, refuse} from '../game.ts'
import {closedTo} from '../sim/kraksy.ts'
import {specOf} from '../sim/trains.ts'
import {peronyAt} from '../sim/tramwaje.ts'
import type {Player, Station, Train} from '../types.ts'
import {ownLine} from './rail.ts'
import {type Doer, int} from './wejscie.ts'

/** Wybór toru na przystankach kursu, przy których są dwa. Kto nic nie wybierze, temu pociąg sam znajduje wolny. */

const obaTory = (g: Game, s: Station): [Point, Point] | null => {
  const [a, b] = s.layer === 'rail' ? peronyAt(g, s) : []
  return a && b ? [a, b] : null
}

/** W którą stronę świata od drugiego toru leży ten: po tym poznaje się go na mapie */
function strona(a: Point, b: Point): Dir {
  const [x, y] = [a.x - b.x, a.y - b.y]
  const ile = (d: Dir): number => (x * DX[d] + y * DY[d]) / Math.hypot(DX[d], DY[d])
  return DIRS.reduce((best, d) => (ile(d) > ile(best) + 1e-6 ? d : best))
}

function opisz(g: Game, t: Train): PeronKursu[] {
  return [...new Set(t.stops)].flatMap((id): PeronKursu[] => {
    const s = g.world.stations.get(id)
    const tory = s && obaTory(g, s)
    if (!s || !tory) return []
    const [a, b] = tory
    const wybrany = t.perony?.[id]
    return [
      {
        station: id,
        axis: s.axis,
        uklad: stopTypeOf(s).uklad ?? 'dwa',
        tory: [
          {x: a.x, y: a.y, strona: strona(a, b)},
          {x: b.x, y: b.y, strona: strona(b, a)}
        ],
        ...(wybrany !== undefined && {wybrany})
      }
    ]
  })
}

/** Czy na ten tor da się wjechać z poprzedniego przystanku kursu i wyjechać z niego na następny */
function przejezdny(g: Game, t: Train, s: Station, q: Point): boolean {
  const {electric} = specOf(t)
  const rules = {closed: closedTo(g, t)}
  const kolej = obieg(t.stops.length, t.tryb).map(i => g.world.stations.get(t.stops[i]!))
  const droga = (from: Station | undefined, to: Station | undefined): boolean =>
    !from ||
    !to ||
    (from === s ? [q] : peronyAt(g, from)).some(a =>
      (to === s ? [q] : peronyAt(g, to)).some(b => g.network.route(t.layer, a, null, b, electric, rules) !== null)
    )
  return kolej.every(
    (one, i) => one !== s || (droga(kolej[(i - 1 + kolej.length) % kolej.length], s) && droga(s, kolej[(i + 1) % kolej.length]))
  )
}

function ustawPeron(g: Game, p: Player, train: number, station: number, peron: 0 | 1 | null): void {
  const t = ownLine(g, p, train)
  if (!t.stops.includes(station)) refuse('Tego przystanku nie ma w kursie')
  const s = g.world.stations.get(station) ?? refuse('Nie ma takiego przystanku')
  const {[station]: _, ...reszta} = t.perony ?? {}
  if (peron !== null) {
    const tory = obaTory(g, s) ?? refuse('Przy tym przystanku jest tylko jeden tor')
    if (!przejezdny(g, t, s, tory[peron]))
      refuse(msg('Na ten tor przystanku {stacja} nie ma jak wjechać albo z niego wrócić. Brakuje rozjazdu.', {stacja: s.name}))
  }
  const perony: Record<number, 0 | 1> = peron === null ? reszta : {...reszta, [station]: peron}
  if (Object.keys(perony).length) t.perony = perony
  else delete t.perony
  // Kto stoi, ten przy odjeździe szuka drogi od nowa, a kto jedzie, dojedzie tam, dokąd już jedzie
  g.track.trip(t).plan = null
  g.trainsChanged.add(t)
  g.world.touch('pociag', t)
}

export const doPerony: Doer = (g, p, a) => {
  switch (a.t) {
    case 'perony':
      return {ok: true, perony: opisz(g, ownLine(g, p, int(a.train)))}
    case 'ustaw-peron':
      ustawPeron(g, p, int(a.train), int(a.station), a.peron === 0 || a.peron === 1 ? a.peron : null)
      return {ok: true, perony: opisz(g, ownLine(g, p, int(a.train)))}
    default:
      return undefined
  }
}

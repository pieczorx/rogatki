import {REACH} from '../../shared/balance.ts'
import {stopTypeOf} from '../../shared/catalog/przystanki.ts'
import {distance, DX, DY, type Point} from '../../shared/geo.ts'
import {poseAt} from '../../shared/motion.ts'
import {postoje} from '../../shared/przystanki.ts'
import {statekType} from '../../shared/catalog/statki.ts'
import {farFromHull} from '../../shared/zegluga.ts'
import {DRZWI_CO_MS, DRZWI_MS, naPasie} from '../../shared/wsiadanie.ts'
import {type Game, refuse} from '../game.ts'
import type {Player, Station, Train} from '../types.ts'
import {stationOf} from './passengers.ts'
import {getOff} from './statki.ts'
import {specOf, tilesUnder} from './trains.ts'

/** Gracz jako pasażer: czeka na peronie, prosi o przytrzymanie drzwi i mówi, gdzie wysiada */

const cele = new WeakMap<Player, {station: number; pojazd: number}>()

/** Pociąg albo prom z kursem, którym gracz teraz jedzie */
export function wiezie(g: Game, p: Player): Train | null {
  if (p.riding !== null) return g.world.trains.get(p.riding) ?? null
  return p.statek === null ? null : (g.world.statki.get(p.statek)?.kurs ?? null)
}

/** „Wysiadam tam”: gdy pojazd stanie na tym przystanku, pasażer wychodzi na peron sam */
export function wysiade(g: Game, p: Player, station: number | null): undefined {
  if (station === null) {
    cele.delete(p)
    return
  }
  const t = wiezie(g, p) ?? refuse('Nigdzie teraz nie jedziesz')
  if (!g.world.stations.has(station)) refuse('Nie ma takiego przystanku')
  cele.set(p, {station, pojazd: t.id})
}

/** Czy ktoś w środku prosił o postój właśnie tu */
export function wysiadaTu(g: Game, t: Train, s: Station): boolean {
  for (const {player} of g.sessions.values()) {
    const cel = cele.get(player)
    if (cel?.pojazd === t.id && cel.station === s.id) return true
  }
  return false
}

/** Czy na tym przystanku stoi gracz. Maszynista nie minie go tylko dlatego, że nie jest z miejscowych. */
export function graczCzeka(g: Game, s: Station): boolean {
  const {long, deep} = stopTypeOf(s)
  const daleko = Math.max(long / 2, deep) + 1
  for (const {player: p} of g.sessions.values()) {
    if (p.riding !== null || p.auto !== null || p.statek !== null) continue
    if (distance(p.x, p.y, s.x + 0.5, s.y + 0.5) <= daleko) return true
  }
  return false
}

/** Pasażer dobiega do drzwi, więc maszynista poczeka jeszcze chwilę */
export function przytrzymaj(g: Game, p: Player, id: number): undefined {
  if (p.riding !== null || p.statek !== null || p.auto !== null) return
  const s = g.world.promy.get(id)
  const t = s?.kurs ?? g.world.trains.get(id) ?? refuse('Nie ma takiego pojazdu')
  if (t.driver?.kind !== 'maszynista' || t.motion.v > 0) return
  const blisko = s
    ? farFromHull(statekType(s.type), s, p.x, p.y) <= REACH + 1
    : tilesUnder(t).some(q => distance(q.x + 0.5, q.y + 0.5, p.x, p.y) <= REACH)
  if (!blisko || !g.ready(p, 'drzwi', DRZWI_CO_MS)) return
  t.waitUntil = Math.max(t.waitUntil, g.time + DRZWI_MS)
}

/** Miejsce na peronie przy drzwiach; null, gdy pojazd nie stoi na przystanku */
export function przyDrzwiach(g: Game, t: Train): Point | null {
  if (t.motion.v > 0.6) return null
  const s = stationOf(g, t)
  if (!s) return null
  const {length} = specOf(t)
  const pol = stopTypeOf(s).long / 2
  const long = Math.hypot(DX[s.axis], DY[s.axis])
  const [ux, uy] = [DX[s.axis] / long, DY[s.axis] / long]
  // Najchętniej ze środka składu, a gdy ten wystaje poza peron, przez najbliższe drzwi, które przy nim są
  for (const behind of [length / 2, length / 4, 0.2, (length * 3) / 4, length]) {
    const at = poseAt(t.motion, behind)
    for (const q of postoje(g.world, s)) {
      const [dx, dy] = [at.x - q.x - 0.5, at.y - q.y - 0.5]
      // W poprzek liczy się od swojego toru, a wzdłuż od środka peronu, bo na skos drugi tor jest o pół pola dalej
      const wzdluz = (at.x - s.x - 0.5) * ux + (at.y - s.y - 0.5) * uy
      if (Math.abs(dx * uy - dy * ux) > 0.5 || Math.abs(wzdluz) > pol) continue
      const p = naPasie(g.world, s, q.strona, wzdluz)
      if (p && g.canStand(p.x, p.y)) return p
    }
  }
  return null
}

/** Parę razy na sekundę: kto dojechał tam, gdzie chciał, ten stoi już na peronie */
export function stepPodrozni(g: Game): void {
  for (const {player: p} of g.sessions.values()) {
    const cel = cele.get(p)
    if (!cel) continue
    const prom = g.world.promy.get(cel.pojazd)
    const t = prom?.kurs ?? g.world.trains.get(cel.pojazd)
    // Na promie z opuszczoną rampą pokład jest lądem, więc pasażer nie jest już na liście załogi
    const jedzie = t && (prom ? p.statek === prom.id || (p.statek === null && g.world.rampy.all.has(prom.id)) : p.riding === t.id)
    if (!t || !jedzie) {
      cele.delete(p)
      continue
    }
    if (t.status !== 'stacja') continue
    const s = stationOf(g, t)
    if (s?.id !== cel.station) continue
    cele.delete(p)
    if (!prom) g.stepOff(p)
    else {
      const na = naPasie(g.world, s, 0, 0)!
      if (p.statek === null) g.teleport(p, na.x, na.y)
      else getOff(g, p, na)
    }
  }
}

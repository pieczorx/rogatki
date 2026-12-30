import {type Dir, DX, DY, type Point, stepLength, tileKey} from '../../shared/geo.ts'
import {headingAt, type Motion, reverse, tileAt, tilesIn} from '../../shared/motion.ts'
import {exits} from '../../shared/rail.ts'
import type {Game} from '../game.ts'
import type {Train} from '../types.ts'
import type {Start} from './network.ts'
import type {RouteRules} from './rozjazdy.ts'
import {kabinyDla, poTrasie} from './objazd.ts'
import {specOf} from './trains.ts'

/**
 * Przystanek tuż za zwrotnicą: skład staje na nim ogonem jeszcze na niej i w bok już nie pojedzie. Motorniczy robi wtedy
 * to, co w życiu: podjeżdża kawałek dalej, aż ogon minie zwrotnicę, przechodzi do drugiej kabiny i wraca.
 */

/** Dalej niż tyle pól nikt nie podjeżdża tylko po to, żeby zawrócić */
const PODJAZD = 26

export interface Nawrot {
  way: Motion
  /** Rusza tyłem */
  turned: boolean
  /** Dojazd do miejsca, w którym zawróci */
  route: Dir[]
  /** Skład już po zmianie kabiny i to, skąd dalej liczy się trasa */
  parked: Motion
  start: Start
}

/** Miejsca w pobliżu, z których po zmianie kabiny otwiera się zwrotnica, dotąd schowana pod składem; najbliższe pierwsze */
export function nawroty(g: Game, t: Train, m: Motion, closed: RouteRules['closed']): Nawrot[] {
  const {electric, length} = specOf(t)
  const mask = (p: Point, d: Dir): number => g.world.mask(t.layer, p.x, p.y, d)
  const out: Nawrot[] = []
  for (const {way, at: from, heading, turned} of kabinyDla(g, t, m)) {
    if (heading === null) continue
    const pod = g.world.podZnak(t.layer, from.x, from.y, heading)
    const seen = new Set<number>()
    const opened = new Set<number>()
    let edge = [{...from, d: heading, route: [] as Dir[]}]
    for (let n = 0; n < PODJAZD && edge.length; n++) {
      const next: typeof edge = []
      for (const at of edge) {
        for (const d of exits(mask(at, at.d), at.d)) {
          const to = {x: at.x + DX[d], y: at.y + DY[d]}
          const state = tileKey(to.x, to.y) * 8 + d
          if (seen.has(state) || (!pod && g.world.zakaz(t.layer, at.x, at.y, d) !== null)) continue
          if (electric && !g.world.drut(t.layer, to.x, to.y, d)) continue
          if (closed?.(to.x, to.y, d) && !closed(at.x, at.y, d)) continue
          seen.add(state)
          const route = [...at.route, d]
          next.push({...to, d, route})
          const parked = poTrasie(way, route, length)
          reverse(parked, length)
          const end = tilesIn(parked) - 1
          const tail = tileAt(parked, end)
          const back = headingAt(parked, end)
          const points = back === null ? null : zwrotnica(mask, tail, back)
          if (points === null || opened.has(points) || g.world.podZnak(t.layer, tail.x, tail.y, back)) continue
          opened.add(points)
          const far = route.reduce<number>((sum, one) => sum + stepLength(one), 0) + length
          out.push({way, turned, route, parked, start: {...tail, heading: back, far}})
        }
      }
      edge = next
    }
  }
  return out.sort((a, b) => a.start.far - b.start.far)
}

/** Zwrotnica tuż przed nowym czołem, na której jest z czego wybierać */
function zwrotnica(mask: (p: Point, d: Dir) => number, at: Point, heading: Dir): number | null {
  const options = exits(mask(at, heading), heading)
  if (options.length > 1) return tileKey(at.x, at.y)
  const [d] = options
  if (d === undefined) return null
  const next = {x: at.x + DX[d], y: at.y + DY[d]}
  return exits(mask(next, d), d).length > 1 ? tileKey(next.x, next.y) : null
}

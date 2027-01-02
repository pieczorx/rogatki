import {NAJOSTRZEJ, tempoLuku} from '../../shared/luki.ts'
import {brakingDistance, type Motion, segmentLength} from '../../shared/motion.ts'

/**
 * Najszybciej, jak wolno przez łuki pod składem i tuż przed nim; na prostej Infinity. Zwalnia się przed łukiem, a rozpędza
 * dopiero, gdy zjedzie z niego ostatni wagon. Kto jedzie wolno, tego łuk nie spowalnia, więc nie ma czego liczyć.
 */
export function lukLimit(m: Motion, length: number, speed: number, brake: number, dt: number): number {
  let limit = Infinity
  if (speed <= NAJOSTRZEJ || m.szlak) return limit
  const hamuje = brakingDistance(m.v, brake)
  const reach = hamuje + m.v * dt + 0.5
  let from = -m.d
  for (let i = 0; i < m.seg; i++) from -= segmentLength(m, i)
  for (let i = 0; i < m.dirs.length && from < reach; i++) {
    const size = segmentLength(m, i)
    if (from + size > -length) {
      const slow = tempoLuku(m.dirs, i)
      if (slow < limit && slow < speed && from <= Math.max(0, hamuje - brakingDistance(slow, brake)) + m.v * dt + 0.3) limit = slow
    }
    from += size
  }
  return limit
}

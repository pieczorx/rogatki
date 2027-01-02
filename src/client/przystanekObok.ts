import type {Point} from '../shared/geo.ts'
import type {StationInfo} from '../shared/protocol.ts'
import {naPrzeciw, polaDrugiego, polaToru} from '../shared/przystanki.ts'
import {world} from './world.ts'

/**
 * Przystanek przy ulicy ma dwie strony, a zapisany jest tylko na jednej. Na szerokiej alei druga leży kilka pól dalej,
 * więc kto przy niej stoi, stoi przy tym samym przystanku.
 */
function miejsca(s: StationInfo): Point[] {
  if (s.layer !== 'bus') return [s]
  const twin = naPrzeciw(world, s)
  return [...polaToru(s), ...(twin ? polaDrugiego(s, twin) : [])]
}

export const dalekoDoPrzystanku = (s: StationInfo, x: number, y: number): number =>
  Math.min(...miejsca(s).map(p => Math.hypot(p.x + 0.5 - x, p.y + 0.5 - y)))

/** Przystanek pod ręką gracza, z dowolnej strony ulicy */
export function przystanekObok(x: number, y: number, reach: number): StationInfo | null {
  let best: StationInfo | null = null
  let near = reach
  for (const s of world.stations.values()) {
    // Najszersza aleja razem z najdłuższym przystankiem mieści się w tym z zapasem
    if (Math.abs(s.x - x) > reach + 16 || Math.abs(s.y - y) > reach + 16) continue
    const far = dalekoDoPrzystanku(s, x, y)
    if (far >= near) continue
    near = far
    best = s
  }
  return best
}

/** Kliknięty słupek po drugiej stronie ulicy to też ten przystanek */
export function drugaStrona({x, y}: Point): StationInfo | null {
  for (const s of world.stations.values()) {
    if (s.layer !== 'bus' || Math.abs(s.x - x) > 16 || Math.abs(s.y - y) > 16) continue
    const twin = naPrzeciw(world, s)
    if (twin && (twin.x !== s.x || twin.y !== s.y) && polaDrugiego(s, twin).some(p => p.x === x && p.y === y)) return s
  }
  return null
}

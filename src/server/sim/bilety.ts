import {DRIVER_SHARE, fare} from '../../shared/balance.ts'
import {distance} from '../../shared/geo.ts'
import {TOURIST_FARE} from '../../shared/semafory.ts'
import type {Game} from '../game.ts'
import type {Train} from '../types.ts'
import {specOf} from './trains.ts'
import {wonders} from './turysci.ts'

/**
 * Ile mniej więcej zapłacą ci, którzy już jadą: [dokąd, złotówki]. Bez premii i udziału cudzej stacji,
 * bo o tych decyduje chwila wysiadania; przeglądarka sama tego nie policzy, bo nie wie, skąd kto jedzie.
 */
export function dueOf(g: Game, t: Train): [number, number][] {
  const {comfort} = specOf(t)
  const kept = t.driver?.kind === 'maszynista' ? 1 - DRIVER_SHARE : 1
  const sums = new Map<number, number>()
  for (const {from: start, to, count} of t.groups) {
    const from = g.world.stations.get(start)
    const stop = to < 0 ? g.world.stations.get(-to) : undefined
    const goal = stop ?? g.world.towns.get(to)
    if (!goal) continue
    const far = from ? distance(from.x, from.y, goal.x, goal.y) : 10
    // Tramwajem na drugi koniec miasta jedzie się po bułki, a nie na wycieczkę
    const holiday = (stop !== undefined && wonders(g, stop) > 0) || (from !== undefined && wonders(g, from) > 0)
    sums.set(to, (sums.get(to) ?? 0) + fare(far, comfort) * count * (holiday ? TOURIST_FARE : 1) * kept)
  }
  return [...sums].map(([to, sum]) => [to, Math.round(sum)])
}

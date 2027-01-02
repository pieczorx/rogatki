import {type BuildingType, buildingType} from './catalog/buildings.ts'
import {distance, type Point} from './geo.ts'
import {farFrom} from './jazda.ts'
import {polaToru, type Stojacy} from './przystanki.ts'

/**
 * Odległości z czasów, gdy towar sam przechodził między tym, co stało blisko. Potrzebne już tylko do przeniesienia starych
 * światów (`sim/trasy.ts`): od wersji 0.11.9 towar noszą tragarze i wożą taśmy.
 */

type Stoi = {type: string; x: number; y: number; turn?: number}

/** Pola, od których liczy się zasięg: cały peron, bo z długiego terminala towar bierze się z obu końców */
const peron = (s: Stojacy): Point[] => [...polaToru(s), {x: s.x, y: s.y}]

/** Od ściany budynku do najbliższego pola peronu */
export function odPrzystanku(b: Stoi, s: Stojacy, type: BuildingType = buildingType(b.type)): number {
  let best = Infinity
  for (const p of peron(s)) best = Math.min(best, farFrom(type, b, p.x + 0.5, p.y + 0.5))
  return best
}

/** Dwa przystanki, między którymi towar przechodzi bez pojazdu: tor przy nabrzeżu, rampa uliczna przy stacji */
export const obokSiebie = (a: Stojacy, b: Stojacy, pol: number): boolean =>
  peron(a).some(p => peron(b).some(q => distance(p.x, p.y, q.x, q.y) <= pol))

/** Dwa budynki po sąsiedzku, liczone od ściany do ściany */
export function poSasiedzku(a: Stoi, b: Stoi, pol: number): boolean {
  const [one, two] = [buildingType(a.type).size, buildingType(b.type).size]
  const dx = Math.max(0, a.x - (b.x + two), b.x - (a.x + one))
  const dy = Math.max(0, a.y - (b.y + two), b.y - (a.y + one))
  return Math.hypot(dx, dy) <= pol
}

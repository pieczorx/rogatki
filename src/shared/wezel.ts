import {type BuildingType, buildingType} from './catalog/buildings.ts'
import {distance, type Point} from './geo.ts'
import {farFrom} from './jazda.ts'
import {polaToru, type Stojacy} from './przystanki.ts'
import {ZASIEG_WEZLA} from './surowce.ts'

/** Węzeł: co stoi dość blisko, żeby wymieniać się towarem samo. Serwer i panele liczą to tak samo. */

type Stoi = {type: string; x: number; y: number; turn?: number}

/** Pola, od których liczy się zasięg: cały peron, bo z długiego terminala towar bierze się z obu końców */
const peron = (s: Stojacy): Point[] => [...polaToru(s), {x: s.x, y: s.y}]

/** Od ściany budynku do najbliższego pola peronu */
export function odPrzystanku(b: Stoi, s: Stojacy, type: BuildingType = buildingType(b.type)): number {
  let best = Infinity
  for (const p of peron(s)) best = Math.min(best, farFrom(type, b, p.x + 0.5, p.y + 0.5))
  return best
}
export const przyRampie = (b: Stoi, s: Stojacy): boolean => odPrzystanku(b, s) <= ZASIEG_WEZLA

/** Dwa przystanki, między którymi towar przechodzi bez pojazdu: tor przy nabrzeżu, rampa uliczna przy stacji */
export const obokSiebie = (a: Stojacy, b: Stojacy): boolean =>
  peron(a).some(p => peron(b).some(q => distance(p.x, p.y, q.x, q.y) <= ZASIEG_WEZLA))

/** Dwa budynki po sąsiedzku, liczone od ściany do ściany */
export function poSasiedzku(a: Stoi, b: Stoi): boolean {
  const [one, two] = [buildingType(a.type).size, buildingType(b.type).size]
  const dx = Math.max(0, a.x - (b.x + two), b.x - (a.x + one))
  const dy = Math.max(0, a.y - (b.y + two), b.y - (a.y + one))
  return Math.hypot(dx, dy) <= ZASIEG_WEZLA
}

import {buildingType} from '../../shared/catalog/buildings.ts'
import {stopTypeOf} from '../../shared/catalog/przystanki.ts'
import {distance, type Point} from '../../shared/geo.ts'
import type {Game} from '../game.ts'
import type {Station} from '../types.ts'

/** Tyle pól od stacji turysta przejdzie jeszcze bez marudzenia */
const STROLL = 14
/** Cud natury przyciąga tylu gości na minutę, jeśli sam nie mówi ilu */
const NATURE = 18
const FRESH_MS = 30_000
/** Największy cud natury ma tyle pól */
const WIDEST = 15

/** Cud natury z generatora. Dostarcza je świat, a stary świat ich nie ma. */
interface Sight {
  x: number
  y: number
  size?: number
  visitors?: number
}
type Sights = {sightsIn?: (x0: number, y0: number, x1: number, y1: number) => readonly Sight[]}

const known = new WeakMap<Point, {until: number; pull: number}>()

/** Ilu turystów na minutę chce zobaczyć to, co stoi przy stacji: cuda świata i cuda natury */
export function wonders(g: Game, s: Point | Station): number {
  const old = known.get(s)
  if (old && old.until > g.time) return old.pull
  let pull = 'layer' in s ? (stopTypeOf(s).perk?.widok ?? 0) : 0
  for (const id of g.world.buildingGrid.near(s.x, s.y, STROLL)) {
    const b = g.world.buildings.get(id)!
    const type = buildingType(b.type)
    if (type.group === 'cud' && distance(b.x, b.y, s.x, s.y) <= STROLL + type.size) pull += type.visitors ?? NATURE
  }
  const far = STROLL + WIDEST
  const sights = (g.world.gen as Sights).sightsIn?.(s.x - far, s.y - far, s.x + far, s.y + far) ?? []
  for (const q of sights) if (distance(q.x, q.y, s.x, s.y) <= STROLL + (q.size ?? 0)) pull += q.visitors ?? NATURE
  known.set(s, {until: g.time + FRESH_MS, pull})
  return pull
}

/** Na wycieczkę jedzie się daleko: im dalej, tym więcej chętnych */
export const wanderlust = (far: number): number => 0.5 + Math.min(2.5, far / 120)

/** Cel turysty to stacja, a nie miasto, dlatego w kolejce ma ujemny numer */
export const sightseers = (s: Station): number => -s.id

import type {BiomeView} from './biomy.ts'
import {FIND_MS} from './finds.ts'
import {type Point, tileKey} from './geo.ts'
import {hash} from './random.ts'
import {Terrain} from './worldgen.ts'

/** Skarby pod ziemią: gdzie leżą, wynika z ziarna i zegara jak przy znaleziskach. Pokazuje je tylko wykrywacz metali. */

interface Buried {
  name: string
  price: number
  /** Ile razy na sto kopnięć łopatą trafia się właśnie to */
  share: number
}
const BURIED: readonly Buried[] = [
  {name: 'Garść kapsli', price: 5, share: 38},
  {name: 'Stara moneta', price: 55, share: 30},
  {name: 'Zegarek po dziadku', price: 130, share: 19},
  {name: 'Garnek monet', price: 400, share: 11},
  {name: 'Skrzynia pirata', price: 1500, share: 2}
]

/** Jeden skarb na kwadrat o takim boku */
const CELL = 48
/** Tak blisko trzeba stanąć, żeby wykopać */
export const DIG_REACH = 1.6

export const buriedEpoch = (time: number): number => Math.floor(time / FIND_MS)

function spotIn(w: BiomeView, seed: number, cx: number, cy: number, epoch: number): Point | null {
  for (let i = 0; i < 8; i++) {
    const h = hash(cx * 8 + i, cy, seed ^ Math.imul(epoch, 15_485_863))
    const x = cx * CELL + (h % CELL)
    const y = cy * CELL + ((h >>> 8) % CELL)
    const kind = w.kind(x, y)
    if (kind < Terrain.BEACH || kind > Terrain.HILL) continue
    if (!w.blocked(x, y) && !w.rail(x, y) && !w.tram(x, y) && !w.road(x, y)) return {x, y}
  }
  return null
}

/** Najbliższy skarb, którego ta osoba jeszcze nie wykopała */
export function nearestBuried(w: BiomeView, seed: number, x: number, y: number, epoch: number, dug: readonly number[]): Point | null {
  let best: Point | null = null
  let near = Infinity
  const [cx, cy] = [Math.floor(x / CELL), Math.floor(y / CELL)]
  for (let i = cx - 1; i <= cx + 1; i++)
    for (let j = cy - 1; j <= cy + 1; j++) {
      const spot = spotIn(w, seed, i, j, epoch)
      if (!spot || dug.includes(tileKey(spot.x, spot.y))) continue
      const far = Math.hypot(spot.x + 0.5 - x, spot.y + 0.5 - y)
      if (far < near) [best, near] = [spot, far]
    }
  return best
}

export function buriedAt(spot: Point, seed: number, epoch: number): Buried {
  let roll = hash(spot.x, spot.y, seed ^ epoch) % 100
  return BURIED.find(b => (roll -= b.share) < 0)!
}

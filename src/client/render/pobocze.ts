import {CHUNK, chunkAt, chunkOf} from '../../shared/geo.ts'
import {ozdobaType} from '../../shared/catalog/ozdoby.ts'
import {isRock, isWater} from '../../shared/worldgen.ts'
import {world} from '../world.ts'
import {wysokie} from './nature.ts'
import {signalSpot} from './signals.ts'
import {stoi, tracksKey} from './tracks.ts'

const {abs, cos, floor, max, min, sin} = Math

/** Tak daleko od osi toru stoi drezyna zdjęta z szyn */
const VERGE = 0.6
/** Pół jej szerokości razem z drążkiem */
const WIDE = 0.22
/** Najdalej tyle podjedzie po szynach, żeby zejść z nich tam, gdzie jest miejsce */
const REACH = 0.8
const GAP = 0.03

/** Gdzie odstawić drezynę: 1 to prawa strona toru, a -1 lewa; `along` to kawałek, który najpierw przejedzie po szynach */
export interface Berth {
  side: 1 | -1
  along: number
}

const ease = (t: number): number => {
  const k = max(0, min(1, t))
  return k * k * (3 - 2 * k)
}
/** O ile drezyna jest wzdłuż toru i w bok, gdy `aside` idzie od 0 do 1. Schodzi z szyn dopiero, gdy minie słup. */
export const berthAt = ({side, along}: Berth, aside: number): [number, number] => [
  along * ease(aside / 0.45),
  side * VERGE * ease((aside - 0.25) / 0.75)
]

const tall = (x: number, y: number): boolean => {
  const key = chunkAt(x, y)
  const c = chunkOf(key)
  return wysokie.get(key)?.[(y - c.y * CHUNK) * CHUNK + x - c.x * CHUNK] === 1
}

/** Szuka miejsca przy torze dla drezyny o połowie długości `half`. Null, dopóki nie wiadomo, co przy tym torze stoi. */
export function berth(x: number, z: number, angle: number, half: number): Berth | null {
  if (!stoi.has(tracksKey(chunkAt(floor(x), floor(z))))) return null
  const [c, s] = [cos(angle), sin(angle)]
  // Wszystko w pobliżu, widziane z drezyny: jak daleko wzdłuż toru, jak daleko w prawo i jaki ma promień
  const near: [number, number, number][] = []
  const add = (px: number, pz: number, r: number): void => {
    const [dx, dz] = [px - x, pz - z]
    if (abs(dx) + abs(dz) < 4) near.push([dx * c + dz * s, dz * c - dx * s, r])
  }
  for (const list of stoi.values()) for (let i = 0; i < list.length; i += 3) add(list[i]!, list[i + 1]!, list[i + 2]!)
  for (const q of world.signals.values()) {
    const at = signalSpot(q.x, q.y, q.dir)
    add(at.x, at.z, 0.05)
  }
  for (const o of world.ozdoby.values()) {
    const {mount, solid, wide} = ozdobaType(o.type)
    if (!mount) add(o.x, o.y, max(solid ?? 0.06, wide ?? 0))
  }

  const cost = (side: 1 | -1, along: number): number => {
    const tile = (a: number, off: number): [number, number] => [floor(x + c * a - s * off), floor(z + s * a + c * off)]
    let sum = abs(along)
    const [tx, ty] = tile(along, 0)
    if (!world.rail(tx, ty) && !world.tram(tx, ty)) sum += 100
    for (const k of [-half, 0, half]) {
      const [px, py] = tile(along + k, side * (VERGE + WIDE))
      if (world.rail(px, py) || world.tram(px, py) || world.blocked(px, py)) sum += 100
      else if (world.road(px, py) || isWater(world.kind(px, py)) || isRock(world.kind(px, py))) sum += 50
      else if (tall(px, py)) sum++
    }
    for (const [a, off, r] of near) {
      const out = off * side
      if (abs(a - along) < half + r + GAP && out > 0.1 && out < VERGE + WIDE + r + GAP) sum += 10
    }
    return sum
  }

  let best: Berth = {side: 1, along: 0}
  let least = cost(1, 0)
  for (let i = 0; i <= REACH * 20; i++)
    for (const side of [1, -1] as const) {
      const along = (i & 1 ? 1 : -1) * Math.ceil(i / 2) * 0.1
      const now = cost(side, along)
      if (now < least - 0.001) [best, least] = [{side, along}, now]
    }
  return best
}

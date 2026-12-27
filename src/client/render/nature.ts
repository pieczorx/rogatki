import {CHUNK} from '../../shared/geo.ts'
import {hash} from '../../shared/random.ts'
import {isWater, Terrain} from '../../shared/worldgen.ts'
import {type ClientChunk, world} from '../world.ts'
import {Batch} from './batch.ts'
import type {Built} from './ground.ts'
import type {Shape} from './kit.ts'
import {depositShape, fieldShape, propShape, rockShape, treeShape} from './models/index.ts'

const free = (x: number, y: number): boolean => !world.rail(x, y) && !world.tram(x, y) && !world.road(x, y) && !world.blocked(x, y)

/** Drzewa, pola, skały i drobiazgi kawałka. Liczone od nowa, gdy ktoś coś tu zbuduje. */
export function natureLayer(c: ClientChunk): Built {
  const batch = new Batch()
  const x0 = c.cx * CHUNK
  const y0 = c.cy * CHUNK
  for (let i = 0; i < CHUNK * CHUNK; i++) {
    const kind = c.kind[i] as Terrain
    if (isWater(kind)) continue
    const x = x0 + (i % CHUNK)
    const y = y0 + Math.floor(i / CHUNK)
    if (!free(x, y)) continue
    const h = hash(x, y, 77)
    const roll = (h >>> 16) / 65536
    const px = x + 0.5 + ((h & 255) / 255 - 0.5) * 0.56
    const pz = y + 0.5 + (((h >> 8) & 255) / 255 - 0.5) * 0.56
    const turn = ((h >> 4) & 255) / 40
    const size = 0.86 + ((h >> 12) & 63) / 180
    const ground = world.ground(px, pz)
    const put = (shape: Shape, scale = size, spin = turn): void =>
      batch.add(shape, px, ground, pz, spin, scale, 0.94 + ((h >> 6) & 31) / 260)
    const inTown = world.townAt(x, y) !== undefined
    switch (kind) {
      case Terrain.FOREST:
        if (roll < 0.86) put(treeShape(roll < 0.3 ? 'swierk' : roll < 0.42 ? 'brzoza' : 'lisciaste', h))
        else if (roll < 0.94) put(treeShape('krzak', h))
        break
      case Terrain.FIELD:
        if (inTown) {
          if (roll < 0.1) put(treeShape('owocowe', h))
          break
        }
        batch.add(
          fieldShape(hash(x >> 3, y >> 3, 5)),
          x + 0.5,
          ground,
          y + 0.5,
          hash(x >> 3, y >> 3, 6) % 2 ? 0 : Math.PI / 2,
          1,
          0.97 + roll * 0.06
        )
        if (roll < 0.006) put(propShape('strach', h), 1)
        break
      case Terrain.GRASS:
        if (inTown) {
          if (roll < 0.05) put(treeShape('owocowe', h))
          else if (roll < 0.075) put(propShape(roll < 0.062 ? 'lawka' : 'ule', h), 1)
          break
        }
        if (roll < 0.035) put(treeShape(roll < 0.012 ? 'wierzba' : roll < 0.022 ? 'brzoza' : 'lisciaste', h))
        else if (roll < 0.075) put(treeShape('krzak', h))
        else if (roll < 0.083) put(propShape('stog', h), 1)
        else if (roll < 0.089) put(propShape('balot', h), 1)
        else if (roll < 0.0905) put(propShape('bocian', h), 1)
        else if (roll < 0.092) put(propShape('kapliczka', h), 1, 0)
        else if (roll < 0.095) put(propShape('krowa', h), 1)
        break
      case Terrain.HILL:
        if (roll < 0.16) put(treeShape('swierk', h))
        else if (roll < 0.2) put(rockShape(h))
        else if (roll < 0.21) put(propShape('koza', h), 1)
        break
      case Terrain.MOUNTAIN:
      case Terrain.PEAK:
        if (roll < 0.05) put(rockShape(h), size * 1.5)
        break
      case Terrain.BEACH:
        if (roll < 0.045) put(propShape('parawan', h), 1)
        else if (roll < 0.075) put(rockShape(h), 0.5)
        break
    }
  }
  for (const d of c.deposits)
    if (!world.occupied(d.x, d.y)) batch.add(depositShape(d.resource), d.x + 1, world.ground(d.x + 1, d.y + 1), d.y + 1)
  return {geometry: batch.build()}
}

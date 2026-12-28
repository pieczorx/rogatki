import {planksAt} from '../shared/pomosty.ts'
import type {SeaView} from '../shared/zegluga.ts'
import {world} from './world.ts'

/** Woda oczami sternika; po stronie serwera to samo podaje sim/statki.ts */
export const morze: SeaView = {
  kind: (x, y) => world.kind(x, y),
  road: (x, y) => world.road(x, y),
  rail: (x, y) => world.rail(x, y),
  tram: (x, y) => world.tram(x, y),
  blocked: (x, y) => world.blocked(x, y),
  bridgeInfo: (x, y) => world.bridgeInfo(x, y),
  biome: (x, y) => world.biome(x, y),
  pier: (x, y) => planksAt(world, x + 0.5, y + 0.5),
  floor: (px, py) => world.gen.height(px, py),
  get spis() {
    return world.spis
  }
}

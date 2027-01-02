import {statekType} from '../shared/catalog/statki.ts'
import {planksAt} from '../shared/pomosty.ts'
import {BREAKS, breaksIce, type SeaView} from '../shared/zegluga.ts'
import {serverNow} from './state.ts'
import {type Boat, world} from './world.ts'

let breakers: Boat[] = []
let breakersAt = 0
/** Lodołamacze w okolicy; pyta o nie każdy punkt burty, więc spis starcza na chwilę */
function broken(px: number, py: number): boolean {
  const now = performance.now()
  if (now > breakersAt) {
    breakersAt = now + 400
    breakers = [...world.statki.values()].filter(b => breaksIce(statekType(b.info.type)))
  }
  return breakers.some(b => !b.info.hauled && b.info.sunk === undefined && Math.hypot(b.x - px, b.y - py) < BREAKS)
}

/** Woda oczami sternika; po stronie serwera to samo podaje sim/statki.ts */
export const morze: SeaView = {
  kind: (x, y) => world.kind(x, y),
  road: (x, y) => world.road(x, y),
  rail: (x, y) => world.rail(x, y),
  tram: (x, y) => world.tram(x, y),
  blocked: (x, y) => world.blocked(x, y),
  wiadukt: (x, y) => world.wiadukt(x, y),
  bridgeInfo: (x, y) => world.bridgeInfo(x, y),
  biome: (x, y) => world.biome(x, y),
  pier: (x, y) => planksAt(world, x + 0.5, y + 0.5),
  floor: (px, py) => world.gen.height(px, py),
  broken,
  swiatlo: (px, py) => world.wSwietle(px, py),
  get spis() {
    return world.spis
  },
  get now() {
    return serverNow()
  }
}

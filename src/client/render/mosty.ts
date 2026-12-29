import {chunkAt, DX, DY, isDiagonal} from '../../shared/geo.ts'
import type {BridgeInfo} from '../../shared/protocol.ts'
import {type ClientChunk, tilesOfBridge, world} from '../world.ts'
import {Batch, type NaRaty} from './batch.ts'
import type {Built} from './ground.ts'
import type {Lamp} from './lamps.ts'
import {bridgeModel, type Load} from './models/mosty/index.ts'

/** Co leży na moście: goły dostaje własne deski, a pod torem podsypkę */
export function loadOf(b: BridgeInfo): Load {
  const tiles = tilesOfBridge(b)
  const road = tiles.some(q => world.road(q.x, q.y) !== 0)
  const rail = tiles.some(q => world.rail(q.x, q.y) !== 0 || world.tram(q.x, q.y) !== 0)
  return road ? (rail ? 'oba' : 'droga') : rail ? 'tor' : 'goly'
}

/** Jak daleko od środka zwodzonego są zawiasy: tu kończą się dojazdy, a zaczyna przęsło */
export const hingeOf = (b: BridgeInfo): number =>
  Math.abs(bridgeModel(b.type, b.n, isDiagonal(b.dir), loadOf(b), true).parts.find(p => p.road)!.x)

export const turnOfBridge = (b: Pick<BridgeInfo, 'dir'>): number => Math.atan2(-DY[b.dir], DX[b.dir])

/** Środek przeprawy, bo tam jest zero modelu */
export const centreOfBridge = (b: Pick<BridgeInfo, 'x' | 'y' | 'dir' | 'n'>): {x: number; y: number} => ({
  x: b.x + 0.5 + (DX[b.dir] * (b.n - 1)) / 2,
  y: b.y + 0.5 + (DY[b.dir] * (b.n - 1)) / 2
})

/** Mosty, które zaczynają się w tym kawałku: cała przeprawa jest jedną bryłą */
export function* bridgesLayer(c: ClientChunk): NaRaty<Built> {
  const batch = new Batch()
  const lamps: Lamp[] = []
  let any = false
  for (const b of world.bridges.values()) {
    const home = tilesOfBridge(b)
      .map(q => chunkAt(q.x, q.y))
      .find(key => world.chunks.has(key))
    if (home !== c.key) continue
    any = true
    yield
    // Przęsła zwodzonego rysuje `Zwodzone`, bo ta bryła już się nie ruszy
    const {shape, lamps: lit} = bridgeModel(b.type, b.n, isDiagonal(b.dir), loadOf(b), true)
    const {x, y} = centreOfBridge(b)
    const turn = turnOfBridge(b)
    batch.add(shape, x, 0, y, turn)
    const [cos, sin] = [Math.cos(turn), Math.sin(turn)]
    for (const l of lit) lamps.push({...l, x: x + l.x * cos + l.z * sin, z: y - l.x * sin + l.z * cos})
  }
  return {geometry: any ? yield* batch.naRaty() : null, lamps}
}

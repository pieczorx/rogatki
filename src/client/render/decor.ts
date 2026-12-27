import type {BufferGeometry} from 'three'
import {buildingType} from '../../shared/catalog/buildings.ts'
import {CHUNK, DX, DY, SIDES} from '../../shared/geo.ts'
import {hash} from '../../shared/random.ts'
import {isBuildable, isWater, Terrain} from '../../shared/worldgen.ts'
import {type ClientChunk, world} from '../world.ts'
import {Batch} from './batch.ts'
import {Shape} from './kit.ts'
import {buildingShape, depositShape, fieldShape, propShape, rockShape, treeShape} from './models/index.ts'

const free = (x: number, y: number): boolean => !world.rail(x, y) && !world.tram(x, y) && !world.road(x, y) && !world.blocked(x, y)

/** W którą stronę budynek zwraca front: do ulicy, a jak jej nie ma, to na południe */
function facing(x: number, y: number, size: number, seed: number): number {
  const found = SIDES.filter(d => {
    for (let i = 0; i < size; i++) {
      const tx = DX[d] ? (DX[d] > 0 ? x + size : x - 1) : x + i
      const ty = DY[d] ? (DY[d] > 0 ? y + size : y - 1) : y + i
      if (world.road(tx, ty)) return true
    }
    return false
  })
  const d = found.length ? found[seed % found.length]! : 4
  return Math.atan2(DX[d], DY[d])
}

/** Przyroda i zabudowa kawałka sklejone w jedną siatkę. Liczone od nowa, gdy ktoś coś tu zbuduje. */
export function decorGeometry(c: ClientChunk): BufferGeometry | null {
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
  for (const b of world.buildings.values()) {
    if (b.x < x0 || b.y < y0 || b.x >= x0 + CHUNK || b.y >= y0 + CHUNK) continue
    const {size} = buildingType(b.type)
    const seed = hash(b.x, b.y, 13)
    const mid = size / 2
    batch.add(buildingShape(b.type, seed), b.x + mid, world.ground(b.x + mid, b.y + mid), b.y + mid, facing(b.x, b.y, size, seed))
  }
  return batch.build()
}

/** Granice miast: biało-czerwone słupki i sznur wzdłuż krawędzi działek */
export function borderGeometry(c: ClientChunk, colorOf: (town: number) => string): BufferGeometry | null {
  const s = new Shape()
  const PLOT = 4
  const x0 = c.cx * CHUNK
  const y0 = c.cy * CHUNK
  for (let x = x0; x < x0 + CHUNK; x += PLOT) {
    for (let y = y0; y < y0 + CHUNK; y += PLOT) {
      const town = world.townAt(x, y)
      if (!town) continue
      const color = colorOf(town.id)
      for (const [dx, dy, ax, ay, bx, by] of [
        [0, -1, 0, 0, 1, 0],
        [0, 1, 0, 1, 1, 1],
        [-1, 0, 0, 0, 0, 1],
        [1, 0, 1, 0, 1, 1]
      ] as const) {
        if (world.townAt(x + dx * PLOT, y + dy * PLOT)?.id === town.id) continue
        for (let i = 0; i < PLOT; i++) {
          const px = x + ax * PLOT + (bx - ax) * i - dx * 0.06
          const pz = y + ay * PLOT + (by - ay) * i - dy * 0.06
          const qx = px + (bx - ax)
          const qz = pz + (by - ay)
          // Przez ulicę, tor i wodę granica jest otwarta
          const tx = Math.floor(px + (bx - ax) * 0.5 - dx * 0.2)
          const ty = Math.floor(pz + (by - ay) * 0.5 - dy * 0.2)
          if (!isBuildable(world.kind(tx, ty)) || world.road(tx, ty) || world.rail(tx, ty) || world.tram(tx, ty)) continue
          const h1 = world.ground(px, pz)
          const h2 = world.ground(qx, qz)
          if (i % 2 === 0) {
            for (let k = 0; k < 4; k++) s.box(px, h1 + k * 0.075, pz, 0.05, 0.075, 0.05, k % 2 ? '#f7f5ee' : color)
          }
          const nx = (by - ay) * 0.012
          const nz = (bx - ax) * 0.012
          s.quad(
            [px - nx, h1 + 0.2, pz + nz],
            [qx - nx, h2 + 0.2, qz + nz],
            [qx + nx, h2 + 0.2, qz - nz],
            [px + nx, h1 + 0.2, pz - nz],
            color
          )
          s.quad(
            [px + nx, h1 + 0.2, pz - nz],
            [qx + nx, h2 + 0.2, qz - nz],
            [qx - nx, h2 + 0.2, qz + nz],
            [px - nx, h1 + 0.2, pz + nz],
            color
          )
        }
      }
    }
  }
  return s.vertices ? s.build() : null
}

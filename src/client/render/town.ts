import {buildingType} from '../../shared/catalog/buildings.ts'
import {CHUNK, DX, DY, SIDES} from '../../shared/geo.ts'
import {hash} from '../../shared/random.ts'
import {isBuildable} from '../../shared/worldgen.ts'
import {type ClientChunk, world} from '../world.ts'
import {Batch} from './batch.ts'
import type {Built} from './ground.ts'
import {Shape} from './kit.ts'
import {buildingShape} from './models/index.ts'

const TOWN_COLORS = ['#d8322a', '#14284b', '#1f8f5f', '#e08a1c', '#7a4fa3', '#1f7fa8', '#b0386f']
export const ownerColor = (owner: number | null): string => (owner === null ? '#8a8a86' : TOWN_COLORS[owner % TOWN_COLORS.length]!)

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

/** Budynki kawałka */
export function townLayer(c: ClientChunk): Built {
  const batch = new Batch()
  const x0 = c.cx * CHUNK
  const y0 = c.cy * CHUNK
  for (const b of world.buildings.values()) {
    if (b.x < x0 || b.y < y0 || b.x >= x0 + CHUNK || b.y >= y0 + CHUNK) continue
    const {size} = buildingType(b.type)
    const seed = hash(b.x, b.y, 13)
    const mid = size / 2
    batch.add(buildingShape(b.type, seed), b.x + mid, world.ground(b.x + mid, b.y + mid), b.y + mid, facing(b.x, b.y, size, seed))
  }
  return {geometry: batch.build()}
}

/** Granice miast: biało-czerwone słupki i sznur wzdłuż krawędzi działek */
export function borderLayer(c: ClientChunk): Built {
  const s = new Shape()
  const PLOT = 4
  const x0 = c.cx * CHUNK
  const y0 = c.cy * CHUNK
  for (let x = x0; x < x0 + CHUNK; x += PLOT) {
    for (let y = y0; y < y0 + CHUNK; y += PLOT) {
      const town = world.townAt(x, y)
      if (!town) continue
      const color = ownerColor(town.owner)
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
  return {geometry: s.vertices ? s.build() : null}
}

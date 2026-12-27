import {CHUNK, countDirs, type Dir, dirsOf} from '../../shared/geo.ts'
import {isWater} from '../../shared/worldgen.ts'
import {type ClientChunk, world} from '../world.ts'
import type {Built} from './ground.ts'
import {Shape} from './kit.ts'
import {along, centreLine, levelOf, ribbon, ways} from './line.ts'

const ROAD = 0.36
const ASPHALT = '#5d5f6b'

function drawRoad(s: Shape, x: number, y: number, mask: number, paved: boolean): void {
  const color = paved ? ASPHALT : '#777480'
  const deck = isWater(world.kind(x, y))
  const high = 0.035
  const low = deck ? -0.06 : -0.25
  const sides = mask & 0b01010101
  // Na skrzyżowaniu krawężniki łuków biegłyby przez środek, więc rysujemy same ramiona i pusty plac
  const square = countDirs(sides) > 2
  if (square) {
    const h = levelOf(x, y) + high
    const r = ROAD + 0.02
    s.quad(
      [x + 0.5 - r, h, y + 0.5 - r],
      [x + 0.5 - r, h, y + 0.5 + r],
      [x + 0.5 + r, h, y + 0.5 + r],
      [x + 0.5 + r, h, y + 0.5 - r],
      color
    )
  }
  for (const [a, b] of square ? dirsOf(sides).map((d): [null, Dir] => [null, d]) : ways(sides)) {
    const line = centreLine(x, y, a, b, levelOf)
    if (square)
      line[0] = {...line[0]!, x: line[0]!.x + (line.at(-1)!.x - line[0]!.x) * 0.72, z: line[0]!.z + (line.at(-1)!.z - line[0]!.z) * 0.72}
    ribbon(s, line, 0, ROAD + 0.05, ROAD, low, high, color, deck ? '#b7b0a6' : '#8f8272')
    if (paved) for (const side of [-1, 1]) ribbon(s, line, side * (ROAD + 0.055), 0.05, 0.05, low, high + 0.02, '#c9c3b8')
    if (countDirs(mask) === 2 && !world.rail(x, y)) {
      for (const k of along(line, 0.5)) {
        const tx = k.nz * 0.1
        const tz = -k.nx * 0.1
        const w = 0.014
        const h = k.y + high + 0.004
        s.quad(
          [k.x - k.nx * w - tx, h, k.z - k.nz * w - tz],
          [k.x + k.nx * w - tx, h, k.z + k.nz * w - tz],
          [k.x + k.nx * w + tx, h, k.z + k.nz * w + tz],
          [k.x - k.nx * w + tx, h, k.z - k.nz * w + tz],
          '#f1ede2'
        )
      }
    }
    if (deck) for (const side of [-1, 1]) ribbon(s, line, side * (ROAD + 0.08), 0.018, 0.018, high, 0.2, '#d8d2c6')
  }
}

/** Ulice i szosy kawałka razem z latarniami */
export function streetsLayer(c: ClientChunk): Built {
  const s = new Shape()
  const x0 = c.cx * CHUNK
  const y0 = c.cy * CHUNK
  for (let i = 0; i < CHUNK * CHUNK; i++) {
    const road = c.road[i]!
    if (!road) continue
    const x = x0 + (i % CHUNK)
    const y = y0 + Math.floor(i / CHUNK)
    drawRoad(s, x, y, road, world.townAt(x, y) !== undefined)
  }
  return {geometry: s.vertices ? s.build() : null}
}

import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest'
import {odRazu} from '../src/client/render/batch.ts'
import {centreLine, levelOf, ways} from '../src/client/render/line.ts'
import {GAUGE} from '../src/client/render/models/rails.ts'
import {streetsLayer} from '../src/client/render/streets.ts'
import {stoi} from '../src/client/render/tracks.ts'
import {world} from '../src/client/world.ts'
import type {Player} from '../src/server/types.ts'
import {ROADS} from '../src/shared/drogi.ts'
import {CHUNK, chunkAt, type Dir, DX, DY, tileKey, UX, UY} from '../src/shared/geo.ts'
import {Terrain} from '../src/shared/worldgen.ts'
import {TestGame} from './pomoc.ts'

// Tramwaj przez ulicę z chodnikami: szyny leżą niżej niż płyty, więc nic nie może ich przykryć.

const [X, Y] = [112, 80]
const ASFALT = ROADS.find(r => r.key === 'asfalt')!.id
let g: TestGame
let p: Player

beforeEach(() => {
  g = new TestGame()
  const w = g.world
  w.kind = () => Terrain.GRASS
  w.gen.height = () => 0
  w.blocked = (x, y) => w.occupied.has(tileKey(x, y))
  for (let x = X - 40; x < X + 40; x++)
    for (let y = Y - 40; y < Y + 40; y++) {
      if (w.road(x, y)) w.setTile('road', x, y, 0)
      w.occupied.delete(tileKey(x, y))
    }
  vi.stubGlobal('window', {setTimeout: () => 0, clearTimeout: () => undefined})
  vi.spyOn(world, 'townAt').mockReturnValue({id: 1, name: 'Styki', x: X, y: Y, population: 900} as never)
  vi.spyOn(world, 'kind').mockReturnValue(Terrain.GRASS)
  vi.spyOn(world, 'corner').mockReturnValue(0)
  vi.spyOn(world, 'ground').mockReturnValue(0)
  p = g.join('motorniczy')
  Object.assign(p, {level: 30, money: 1e9})
  g.put(p, X, Y)
})
afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
  world.reset(1)
})

const pas = (x: number, y: number, d: Dir, n: number): [number, number][] =>
  Array.from({length: n}, (_, i): [number, number] => [x + DX[d] * i, y + DY[d] * i])

/** Trójkąty ulic leżące nad ziemią: [x, y, z] trzech rogów po kolei */
function ulice(): number[][] {
  world.reset(g.world.gen.seed)
  for (const dx of [-CHUNK, 0, CHUNK]) for (const dy of [-CHUNK, 0, CHUNK]) world.addChunk(g.game.chunkInfo(chunkAt(X + dx, Y + dy)))
  const out: number[][] = []
  for (const c of world.chunks.values()) {
    for (const kawalek of [odRazu(streetsLayer(c)).geometry ?? []].flat()) {
      const pos = kawalek.getAttribute('position')
      for (let i = 0; i < pos.count; i += 3) out.push([0, 1, 2].flatMap(k => [pos.getX(i + k), pos.getY(i + k), pos.getZ(i + k)]))
    }
  }
  return out
}

/** Najwyżej położona płaska rzecz w punkcie (x, z), do wysokości chodnika */
function wierzch(list: readonly number[][], x: number, z: number): number {
  let up = -1
  for (const [ax, ay, az, bx, by, bz, cx, cy, cz] of list as [number, number, number, number, number, number, number, number, number][]) {
    if (Math.max(ay, by, cy) > 0.07) continue
    const pole = (bx - ax) * (cz - az) - (cx - ax) * (bz - az)
    if (Math.abs(pole) < 1e-9) continue
    const u = ((x - ax) * (cz - az) - (cx - ax) * (z - az)) / pole
    const v = ((bx - ax) * (z - az) - (x - ax) * (bz - az)) / pole
    if (u >= 0 && v >= 0 && u + v <= 1) up = Math.max(up, ay + (by - ay) * u + (cy - ay) * v)
  }
  return up
}

describe('szyny tramwaju w chodniku', () => {
  for (const [nazwa, d, droga] of [
    ['na wprost', 4, 2],
    ['na skos', 3, 2],
    ['na skos w drugą stronę', 5, 2],
    ['na wprost przez ulicę na skos', 4, 3]
  ] as const)
    it(`widać je na całej szerokości ulicy: ${nazwa}`, () => {
      g.do(p, {t: 'droga', path: pas(X - DX[droga] * 8, Y - DY[droga] * 8, droga, 17), kind: ASFALT})
      g.do(p, {t: 'tor', layer: 'tram', path: pas(X - DX[d] * 6, Y - DY[d] * 6, d, 13)})
      const list = ulice()
      // Chodnik na tej ulicy jest, tylko nie nad szynami
      expect(wierzch(list, X - DX[droga] * 5 + 0.5 - UY[droga]! * 0.44, Y - DY[droga] * 5 + 0.5 + UX[droga]! * 0.44)).toBeGreaterThan(0.045)
      for (let i = -1; i <= 1; i++) {
        const [x, y] = [X + DX[d] * i, Y + DY[d] * i]
        for (const [a, b] of ways(world.naZiemi('tram', x, y))) {
          const [p0, p1] = [centreLine(x, y, a, b, levelOf)[0]!, centreLine(x, y, a, b, levelOf).at(-1)!]
          for (let t = 0.02; t < 1; t += 0.04)
            for (const side of [-GAUGE, GAUGE]) {
              const [px, pz] = [p0.x + (p1.x - p0.x) * t + p0.nx * side, p0.z + (p1.z - p0.z) * t + p0.nz * side]
              expect(wierzch(list, px, pz), `${px.toFixed(2)}, ${pz.toFixed(2)}`).toBeLessThan(0.0371)
            }
        }
      }
      // Latarnia też nie stoi na szynach
      for (const [, slupy] of [...stoi].filter(([key]) => key.startsWith('ulice')))
        for (let i = 0; i < slupy.length; i += 3) {
          const [x, z] = [slupy[i]! - X - 0.5, slupy[i + 1]! - Y - 0.5]
          const obok = Math.abs(x * DY[d] - z * DX[d]) / Math.hypot(DX[d], DY[d])
          if (Math.hypot(x, z) < 2) expect(obok).toBeGreaterThan(GAUGE + 0.05)
        }
    })
})
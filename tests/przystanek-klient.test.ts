import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest'
import type {PlanContext} from '../src/client/plany/plan.ts'
import {planStop} from '../src/client/plany/przystanek.ts'
import {ui} from '../src/client/state.ts'
import {world} from '../src/client/world.ts'
import type {Player} from '../src/server/types.ts'
import {CHUNK, chunkAt, type Dir, DX, DY, type Point, tileKey} from '../src/shared/geo.ts'
import {Terrain} from '../src/shared/worldgen.ts'
import {TestGame} from './pomoc.ts'

// Gdzie stanie przystanek, który gracz trzyma w ręku

const O = {x: 120, y: 80}
let g: TestGame
let p: Player

const tor = (x: number, y: number, dirs: readonly Dir[]): void => {
  const path: [number, number][] = [[O.x + x, O.y + y]]
  for (const d of dirs) path.push([path.at(-1)![0] + DX[d], path.at(-1)![1] + DY[d]])
  g.put(p, ...path[path.length >> 1]!)
  g.do(p, {t: 'tor', layer: 'rail', path})
}
const wschod = (n: number): Dir[] => Array.from({length: n}, () => 2)

beforeEach(() => {
  g = new TestGame()
  const w = g.world
  w.kind = () => Terrain.GRASS
  w.blocked = (x, y) => w.occupied.has(tileKey(x, y))
  w.gen.height = () => 0
  vi.stubGlobal('window', {setTimeout: () => 0, clearTimeout: () => undefined})
  vi.spyOn(world, 'kind').mockReturnValue(Terrain.GRASS)
  p = g.join('ala')
  Object.assign(p, {level: 30, money: 1e9})
})
afterEach(() => vi.restoreAllMocks())

/** Pole, na którym stanie przystanek wskazany kursorem */
function stanie(type: string, hover: Point): Point | undefined {
  world.reset(g.world.gen.seed)
  for (let dx = -CHUNK; dx <= CHUNK; dx += CHUNK)
    for (let dy = -CHUNK; dy <= CHUNK; dy += CHUNK) world.addChunk(g.game.chunkInfo(chunkAt(O.x + dx, O.y + dy)))
  ui.me = {id: p.id, level: 30, money: 1e9, stats: {}} as unknown as typeof ui.me
  const c = {hover, near: () => true, fail: () => ({})} as unknown as PlanContext
  const [action] = planStop({kind: 'stacja', layer: 'rail', type}, c).actions ?? []
  return action?.t === 'stacja' ? {x: action.x - O.x, y: action.y - O.y} : undefined
}

describe('przystanek w ręku', () => {
  it('przy zwrotnicy przesuwa się wzdłuż wskazanego toru, a nie na drugi tor pary', () => {
    tor(-20, 0, wschod(40))
    tor(-20, -1, wschod(40))
    // Przejazd między torami: peron na 9 pól zmieści się dopiero o pole dalej
    tor(-4, -1, [3])
    expect(stanie('rail-wyspa', {x: O.x + 1, y: O.y})).toEqual({x: 2, y: 0})
  })
})

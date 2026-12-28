import {afterEach, beforeEach, describe, expect, it} from 'vitest'
import {FLORA_OF} from '../src/client/render/flora.ts'
import {pierShape} from '../src/client/render/models/nature.ts'
import {ui} from '../src/client/state.ts'
import {findPath, stepBy, Stroll} from '../src/client/walk.ts'
import {world} from '../src/client/world.ts'
import type {Player} from '../src/server/types.ts'
import {BIOME_IDS} from '../src/shared/biomy.ts'
import {BUILDINGS, type BuildingType} from '../src/shared/catalog/buildings.ts'
import {SEASON_MS} from '../src/shared/climate.ts'
import {CHUNK, chunkAt, DIRS, DX, DY, type Point} from '../src/shared/geo.ts'
import {type Pier, pierAt, pierFrom, PIERLESS, pierStands, PLANKS, planksAt} from '../src/shared/pomosty.ts'
import {isWater, Terrain} from '../src/shared/worldgen.ts'
import {TestGame} from './pomoc.ts'

const SUMMER = 1_800_000_000_000 + SEASON_MS * 1.5

let g: TestGame
let p: Player

beforeEach(() => {
  g = new TestGame()
  g.now = SUMMER
  g.run(0.1)
  p = g.join('ala')
  world.reset(g.world.gen.seed)
  ui.clockShift = g.now - Date.now()
})
afterEach(() => {
  ui.me = null
})

describe('własna postać', () => {
  const FAR = 6 * CHUNK

  it('nie znika po długim marszu, choć serwer nie odsyła jej własnego ruchu', () => {
    const other = g.join('ola')
    ui.me = g.game.meOf(p)
    world.putPlayers([g.game.playerInfo(p), g.game.playerInfo(other)])
    // Serwer przesuwa środek razem z postacią, a sprzątanie idzie kilka razy na sekundę
    for (let x = p.x; x < p.x + FAR; x += CHUNK / 2) {
      world.center = chunkAt(x, p.y)
      world.forgetFar()
    }
    expect(world.players.has(p.id)).toBe(true)
    expect(world.players.has(other.id)).toBe(false)
  })

  it('zostaje po pożegnaniu ze starego połączenia, a znika dopiero z całym światem', () => {
    ui.me = g.game.meOf(p)
    world.putPlayers([g.game.playerInfo(p)])
    world.removePlayer(p.id)
    expect(world.players.has(p.id)).toBe(true)
    world.reset(g.world.gen.seed)
    expect(world.players.has(p.id)).toBe(false)
  })
})

/** Klient dostaje okolicę taką, jaką wysłałby mu serwer */
function show(at: Point): void {
  world.reset(g.world.gen.seed)
  for (const dx of [-CHUNK, 0, CHUNK]) for (const dy of [-CHUNK, 0, CHUNK]) world.addChunk(g.game.chunkInfo(chunkAt(at.x + dx, at.y + dy)))
}

/** Pomosty z krajobrazu blisko środka świata */
function piers(n: number): Pier[] {
  const out: Pier[] = []
  for (let r = 0; r < 600 && out.length < n; r++)
    for (let i = -r; i < r; i++)
      for (const [x, y] of [
        [i, -r],
        [r, i],
        [-i, r],
        [-r, -i]
      ] as const) {
        const pier = pierFrom(g.world.gen, x, y)
        if (pier && pierStands(g.world, pier)) out.push(pier)
      }
  expect(out.length).toBeGreaterThanOrEqual(n)
  return out.slice(0, n)
}

/** Punkt względem pomostu: ile pól od środka jego pierwszego pola wody w głąb jeziora i ile w bok */
const along = ({x, y, dir}: Pier, at: number, side = 0): Point => ({
  x: x + 0.5 + DX[dir] * at - DY[dir] * side,
  y: y + 0.5 + DY[dir] * at + DX[dir] * side
})

/** Serwer i klient mają to samo zdanie o każdym punkcie okolicy */
function agree(x0: number, y0: number, size: number): void {
  const odd: string[] = []
  for (let x = x0; x < x0 + size; x += 0.13)
    for (let y = y0; y < y0 + size; y += 0.13) {
      if (g.world.blocked(Math.floor(x), Math.floor(y))) continue
      if (world.walkable(x, y) !== g.game.canStand(x, y) || world.swims(x, y) !== g.game.canSwim(x, y)) odd.push(`${x}, ${y}`)
    }
  expect(odd).toEqual([])
}

describe('pomosty z krajobrazu', () => {
  it('po deskach się chodzi, obok się pływa, a serwer i klient mówią to samo', () => {
    for (const pier of piers(12)) {
      show(pier)
      for (const at of [-0.4, 0, 0.6, 1.2]) {
        const q = along(pier, at)
        expect(g.game.canStand(q.x, q.y)).toBe(true)
        expect(world.walkable(q.x, q.y)).toBe(true)
        expect(world.ground(q.x, q.y)).toBeCloseTo(PLANKS)
      }
      for (const q of [along(pier, 0, 0.4), along(pier, 0.8, -0.4), along(pier, 1.45)]) {
        expect(g.game.canSwim(q.x, q.y)).toBe(true)
        expect(world.swims(q.x, q.y)).toBe(true)
      }
      agree(pier.x - 2, pier.y - 2, 5)
    }
  })

  it('deski leżą tam, gdzie je widać', () => {
    const [pier] = piers(1)
    const shape = pierShape(pier!.seed)
    // Deski to wszystko na wysokości pomostu; niżej są pale, a wyżej wędka i wiaderko
    const top: Point[] = []
    for (let i = 0; i < shape.vertices; i++) {
      const [x, y, z] = [shape.position[i * 3]!, shape.position[i * 3 + 1]!, shape.position[i * 3 + 2]!]
      if (y > -0.06 && y < 0.018 && Math.abs(z) < 0.27) top.push({x: x - 0.45, y: z})
    }
    const [from, to] = [Math.min(...top.map(q => q.x)), Math.max(...top.map(q => q.x))]
    const reach = (ok: (at: number) => boolean, step: number): number => {
      let at = 0
      while (ok(at + step)) at += step
      return at
    }
    const on = (at: number, side = 0): boolean => {
      const q = along(pier!, at, side)
      return pierAt(g.world.gen, q.x, q.y) !== null
    }
    expect(Math.abs(reach(at => on(at), -0.01) - from)).toBeLessThan(0.07)
    expect(Math.abs(reach(at => on(at), 0.01) - to)).toBeLessThan(0.07)
    expect(Math.abs(reach(side => on(0.5, side), 0.01) - Math.max(...top.map(q => q.y)))).toBeLessThan(0.07)
  })

  it('nie ma ich tam, gdzie nad wodą nic nie rośnie', () => {
    expect(BIOME_IDS.filter(id => PIERLESS.has(id))).toEqual(BIOME_IDS.filter((_, i) => FLORA_OF[i] && !FLORA_OF[i]!.reeds))
  })

  it('droga po kliknięciu wchodzi na pomost bez zamoczenia nóg, a serwer przyjmuje każdy krok', () => {
    for (const pier of piers(12)) {
      show(pier)
      const end = along(pier, 1.15, 0.15)
      for (const side of [-0.45, 0, 0.45]) {
        const start = along(pier, -0.6, side)
        if (!world.walkable(start.x, start.y)) continue
        const [at, stroll] = [{...start, z: 0}, new Stroll()]
        expect(stroll.start(at, end)).toBe(true)
        g.game.teleport(p, at.x, at.y)
        for (let i = 0; i < 400 && stroll.active; i++) {
          stroll.step(at, 0.05)
          expect(world.swims(at.x, at.y), `${JSON.stringify(pier)} ${at.x},${at.y}`).toBe(false)
          g.run(0.1)
          g.game.walk(p.id, at.x, at.y, false)
        }
        expect(Math.hypot(at.x - end.x, at.y - end.y)).toBeLessThan(0.2)
        expect(Math.hypot(p.x - at.x, p.y - at.y)).toBeLessThan(0.01)
      }
    }
  })

  it('z desek zeskakuje się do wody i da się na nie wrócić', () => {
    const [pier] = piers(1)
    show(pier!)
    const at = along(pier!, 0.8)
    const side = along(pier!, 0, 1)
    const out = {x: side.x - pier!.x - 0.5, y: side.y - pier!.y - 0.5}
    for (let i = 0; i < 20; i++) stepBy(at, out.x * 0.03, out.y * 0.03)
    expect(world.swims(at.x, at.y)).toBe(true)
    for (let i = 0; i < 20; i++) stepBy(at, -out.x * 0.03, -out.y * 0.03)
    expect(world.walkable(at.x, at.y)).toBe(true)
  })

  it('z końca pomostu łowi się w jeziorze, a spławik nie ląduje na deskach', () => {
    const pier = piers(1)[0]!
    for (const at of [0.2, 0.9, 1.2]) {
      const q = along(pier, at)
      g.game.teleport(p, q.x, q.y)
      const {x, y} = g.do(p, {t: 'zarzuc'}) as unknown as Point
      expect(isWater(g.world.kind(Math.floor(x), Math.floor(y)))).toBe(true)
      expect(planksAt(g.world, x, y)).toBe(false)
    }
  })

  it('ustępują drodze, która przechodzi obok', () => {
    const pier = piers(1)[0]!
    const q = along(pier, 0.5)
    expect(g.game.canStand(q.x, q.y)).toBe(true)
    g.world.setTile('road', pier.x - DX[pier.dir], pier.y - DY[pier.dir], 1)
    expect(g.game.canStand(q.x, q.y)).toBe(false)
    show(pier)
    expect(world.walkable(q.x, q.y)).toBe(false)
  })
})

describe('chodzenie nad jeziorem', () => {
  const LAKE = {x: -40, y: -90}
  /** Cała okolica, jaką klient trzyma w pamięci */
  beforeEach(() => {
    world.reset(g.world.gen.seed)
    for (let dx = -2; dx <= 2; dx++)
      for (let dy = -2; dy <= 2; dy++) world.addChunk(g.game.chunkInfo(chunkAt(LAKE.x + dx * CHUNK, LAKE.y + dy * CHUNK)))
  })

  it('z wody wychodzi się na każde pole brzegu, na którym da się stanąć', () => {
    let tried = 0
    const stuck: string[] = []
    for (let x = LAKE.x - 60; x < LAKE.x + 60; x++)
      for (let y = LAKE.y - 60; y < LAKE.y + 60; y++) {
        if (!world.swims(x + 0.5, y + 0.5)) continue
        for (const d of DIRS) {
          const [tx, ty] = [x + DX[d], y + DY[d]]
          if (isWater(world.kind(tx, ty)) || !world.walkable(tx + 0.5, ty + 0.5)) continue
          tried++
          const at = {x: x + 0.5, y: y + 0.5}
          for (let i = 0; i < 60 && world.swims(at.x, at.y); i++) stepBy(at, DX[d] * 0.04, DY[d] * 0.04)
          if (world.swims(at.x, at.y)) stuck.push(`${x},${y} ${d}`)
        }
      }
    expect(tried).toBeGreaterThan(200)
    expect(stuck).toEqual([])
  })

  it('kliknięcie na drugim końcu widocznej okolicy znajduje drogę dookoła wody', () => {
    const path = findPath({x: -74.9, y: -143.35}, {x: 10.77, y: -84.65})
    expect(path?.at(-1)).toEqual({x: 10.77, y: -84.65})
  })
})

describe('pomosty budowane przez graczy', () => {
  // Atrapa: budka na palach i dwa ramiona z desek, a między nimi woda
  const MOLO: BuildingType = {
    id: 'molo-proba',
    name: 'Molo na próbę',
    group: 'uslugi',
    size: 3,
    plan: ['. .', '. .', '#..'],
    price: 1,
    level: 1,
    deck: true,
    joke: 'Trzyma się testów.'
  }
  const types = BUILDINGS as Map<string, BuildingType>
  beforeEach(() => void types.set(MOLO.id, MOLO))
  afterEach(() => {
    world.reset(g.world.gen.seed)
    types.delete(MOLO.id)
  })

  /** Kawałek otwartej wody 5×5 bez niczego */
  function open(): Point {
    for (let r = 0; r < 1500; r += 2)
      for (let a = 0; a < 40; a++) {
        const [x, y] = [Math.round(Math.cos(a) * r), Math.round(Math.sin(a) * r)]
        const all = Array.from({length: 49}, (_, i) => [x - 1 + (i % 7), y - 1 + Math.floor(i / 7)] as const)
        if (all.every(([tx, ty]) => g.world.kind(tx, ty) === Terrain.SEA && !g.world.blocked(tx, ty))) return {x: x + 1, y: y + 1}
      }
    throw new Error('Nie ma otwartej wody')
  }

  it('po polach „.” się chodzi, po wodzie między nimi pływa, a budka zatrzymuje', () => {
    const at = open()
    g.world.addBuilding({id: g.world.newId(), type: MOLO.id, x: at.x, y: at.y, town: null, owner: p.id, stock: {}, staff: 0})
    show(at)
    MOLO.plan!.forEach((row, dy) =>
      [...row].forEach((mark, dx) => {
        for (const [u, v] of [
          [0.05, 0.05],
          [0.5, 0.5],
          [0.95, 0.9]
        ] as const) {
          const [x, y] = [at.x + dx + u, at.y + dy + v]
          expect(world.walkable(x, y), `${dx},${dy}`).toBe(mark === '.')
          expect(world.swims(x, y), `${dx},${dy}`).toBe(mark === ' ')
          if (mark === '.') expect(world.ground(x, y)).toBeCloseTo(PLANKS)
          if (mark !== '#') expect([g.game.canStand(x, y), g.game.canSwim(x, y)]).toEqual([mark === '.', mark === ' '])
        }
      })
    )
    // Z jednego ramienia na drugie: albo dookoła po deskach, albo na skróty wpław, ale nigdy przez budkę
    const path = findPath({x: at.x + 0.5, y: at.y + 0.5}, {x: at.x + 2.5, y: at.y + 0.5})!
    expect(path).not.toBeNull()
    for (const q of path) expect(world.walkable(q.x, q.y) || world.swims(q.x, q.y)).toBe(true)
  })

  it('po rozbiórce zostaje woda', () => {
    const at = open()
    const b = {id: g.world.newId(), type: MOLO.id, x: at.x, y: at.y, town: null, owner: p.id, stock: {}, staff: 0}
    g.world.addBuilding(b)
    show(at)
    expect(world.walkable(at.x + 0.5, at.y + 0.5)).toBe(true)
    g.world.removeBuilding(b)
    world.removeBuilding(b.id)
    expect(world.walkable(at.x + 0.5, at.y + 0.5)).toBe(false)
    expect(g.game.canSwim(at.x + 0.5, at.y + 0.5)).toBe(true)
  })
})

import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest'
import {obroconyBudynek, planBuilding} from '../src/client/plany/budynki.ts'
import type {Idea, PlanContext} from '../src/client/plany/plan.ts'
import {ui} from '../src/client/state.ts'
import {world} from '../src/client/world.ts'
import type {Player} from '../src/server/types.ts'
import {BUILDINGS, buildingType} from '../src/shared/catalog/buildings.ts'
import {ROADS} from '../src/shared/drogi.ts'
import {CHUNK, chunkAt, type Point, tileKey} from '../src/shared/geo.ts'
import {footing} from '../src/shared/jazda.ts'
import {obrotyNaSkos, przodyNa, srodekNaSkosie, umieNaSkos, wBudynku} from '../src/shared/naSkosie.ts'
import {Terrain} from '../src/shared/worldgen.ts'
import {dajMaterialy, TestGame} from './pomoc.ts'

// Dom przodem do drogi na skos: staje za ściętym rogiem, dochodzi do chodnika i nikomu nie wchodzi w ścianę

const O = {x: 140, y: 100}
const ASFALT = ROADS.find(r => r.key === 'asfalt')!.id
let g: TestGame
let p: Player

function pokaz(): void {
  g.world.mapa.zapomnij()
  world.reset(g.world.gen.seed)
  for (let dx = -CHUNK; dx <= CHUNK * 2; dx += CHUNK)
    for (let dy = -CHUNK; dy <= CHUNK * 2; dy += CHUNK) world.addChunk(g.game.chunkInfo(chunkAt(O.x + dx, O.y + dy)))
  world.gen.height = () => 0
  ui.me = g.game.meOf(p)
}
const POLNA = 0
const droga = (pola: readonly Point[], kind = ASFALT): void =>
  void g.do(p, {t: 'droga', path: pola.map(q => [O.x + q.x, O.y + q.y] as [number, number]), kind})
/** Skos z (0, 0) do (12, 12) */
const skos = (kind = ASFALT): void =>
  droga(
    Array.from({length: 13}, (_, i) => ({x: i, y: i})),
    kind
  )
const postaw = (type: string, x: number, y: number, turn: number): number | object => {
  dajMaterialy(g, p, type)
  return g.do(p, {t: 'budynek', type, x: O.x + x, y: O.y + y, turn}).id!
}

beforeEach(() => {
  g = new TestGame()
  p = g.join('ala')
  const w = g.world
  w.kind = () => Terrain.GRASS
  w.gen.height = () => 0
  w.deposits.clear()
  w.towns.clear()
  w.plots.clear()
  for (const b of Array.from(w.buildings.values())) w.removeBuilding(b)
  for (let x = O.x - 60; x < O.x + 90; x++)
    for (let y = O.y - 60; y < O.y + 90; y++) {
      for (const warstwa of ['road', 'rail', 'tram'] as const) if (w[warstwa](x, y)) w.setTile(warstwa, x, y, 0)
      w.occupied.delete(tileKey(x, y))
    }
  w.blocked = (x, y) => w.occupied.has(tileKey(x, y))
  vi.stubGlobal('window', {setTimeout: () => 0, clearTimeout: () => undefined})
  vi.spyOn(world, 'kind').mockReturnValue(Terrain.GRASS)
  vi.spyOn(world, 'corner').mockReturnValue(0)
  vi.spyOn(world, 'ground').mockReturnValue(0)
  Object.assign(p, {level: 60, money: 1e9})
  g.put(p, O.x + 5, O.y + 5)
})
afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
  world.reset(1)
  ui.me = null
})

const plan = (type: string, x: number, y: number, turn?: number): Idea => {
  pokaz()
  const at = {x: O.x + x, y: O.y + y}
  const c: PlanContext = {
    start: null,
    hover: at,
    exact: {x: at.x + 0.5, y: at.y + 0.5},
    near: () => true,
    fail: (draft, error, more) =>
      ({draft, plan: {cost: null, length: 0, bridges: 0, tunnels: 0, crossings: 0, started: true, ...more, error}, actions: null}) as Idea
  }
  return planBuilding({kind: 'budynek', type, ...(turn !== undefined && {turn})}, c)
}

/** Ustawienia, przez które przechodzi klawisz obrotu nad tym polem */
const obroty = (x: number, y: number): number[] => {
  const out: number[] = []
  let turn: number | undefined = 0
  for (let i = 0; i < 8; i++) {
    plan('chalupa', x, y, turn)
    out.push(turn!)
    turn = obroconyBudynek(buildingType('chalupa'))
  }
  return [...new Set(out)]
}

describe('geometria', () => {
  it('front staje pół pola od osi drogi, a z tyłu i z boków dom nie wchodzi na cudze pola', () => {
    for (const turn of [4, 5, 6, 7]) {
      const b = {x: 10, y: 10, turn}
      const c = srodekNaSkosie(b)
      const droga = przodyNa(b)
      // Oś drogi przechodzi przez róg wspólny dla obu pól z przodu i pola drogi między nimi
      const srodekDrogi = {x: droga[0].x + 0.5, y: droga[1].y + 0.5}
      const far = Math.hypot(srodekDrogi.x - c.x, srodekDrogi.y - c.y)
      expect(far - 0.49).toBeGreaterThan(0.5)
      expect(far - 0.49).toBeLessThan(0.56)
      for (let i = 0; i < 4000; i++) {
        const [x, y] = [9 + (i % 63) / 21, 9 + Math.floor(i / 63) / 21]
        if (!wBudynku(b, x, y)) continue
        const pole = {x: Math.floor(x), y: Math.floor(y)}
        expect([{x: 10, y: 10}, ...droga, {x: droga[0].x, y: droga[1].y}]).toContainEqual(pole)
      }
    }
  })

  it('umieją to tylko budynki na jedno pole', () => {
    expect(umieNaSkos(buildingType('chalupa'))).toBe(true)
    expect(umieNaSkos(buildingType('ksiegarnia'))).toBe(true)
    for (const t of BUILDINGS.values()) if (t.size > 1 || t.onWater || t.naMorzu) expect(umieNaSkos(t), t.id).toBe(false)
  })
})

describe('serwer', () => {
  it('stawia dom na skos tylko za ściętym rogiem i tylko frontem do drogi', () => {
    skos()
    expect(obrotyNaSkos(g.world, O.x + 6, O.y + 4)).toEqual([4])
    expect(obrotyNaSkos(g.world, O.x + 4, O.y + 6)).toEqual([6])
    postaw('chalupa', 6, 4, 4)
    dajMaterialy(g, p, 'chalupa')
    const zle = (x: number, y: number, turn: number): string =>
      g.refusal(p, {t: 'budynek', type: 'chalupa', x: O.x + x, y: O.y + y, turn})
    expect(zle(4, 6, 4)).toMatch(/przy drodze, która biegnie na skos/)
    expect(zle(9, 4, 4)).toMatch(/przy drodze, która biegnie na skos/)
    expect(zle(5, 4, 0)).toMatch(/ścina róg/)
    expect(g.refusal(p, {t: 'budynek', type: 'blok', x: O.x + 6, y: O.y + 2, turn: 4})).toMatch(/na jedno pole/)
  })

  it('domy przy skosie stoją jeden za drugim, a droga pod nimi dalej daje się ulepszyć', () => {
    skos(POLNA)
    for (const i of [0, 1, 2, 3]) postaw('chalupa', 5 + i, 3 + i, 4)
    expect(g.world.przodDomu(O.x + 5, O.y + 4)).toBe(true)
    skos(ASFALT)
    expect(g.world.surface(O.x + 5, O.y + 5)).toBe(ASFALT)
  })

  it('po zerwaniu drogi na polach przed domem nic nie stanie, a po zburzeniu domu już tak', () => {
    skos()
    const id = postaw('chalupa', 6, 4, 4) as number
    g.do(p, {t: 'zburz-droge', tiles: Array.from({length: 13}, (_, i) => [O.x + i, O.y + i] as [number, number])})
    const [pole] = przodyNa({x: 6, y: 4, turn: 4})
    dajMaterialy(g, p, 'chalupa')
    expect(g.refusal(p, {t: 'budynek', type: 'chalupa', x: O.x + pole.x, y: O.y + pole.y, turn: 0})).toBeTruthy()
    const przez = [0, 1, 2].map(i => [O.x + pole.x, O.y + pole.y - 1 + i] as [number, number])
    expect(g.refusal(p, {t: 'droga', path: przez, kind: ASFALT})).toBeTruthy()
    expect(g.refusal(p, {t: 'tor', layer: 'rail', path: przez})).toBeTruthy()
    g.do(p, {t: 'zburz-budynek', id})
    expect(g.world.przodDomu(O.x + pole.x, O.y + pole.y)).toBe(false)
    g.do(p, {t: 'droga', path: przez, kind: ASFALT})
  })

  it('zapis z obrotem na skos wczytuje się z powrotem razem ze spisem przodów', () => {
    skos()
    const id = postaw('chalupa', 6, 4, 4) as number
    const b = g.world.buildings.get(id)!
    expect(JSON.parse(JSON.stringify(b)).turn).toBe(4)
    g.world.removeBuilding(b)
    expect(g.world.przody.na(O.x + 5, O.y + 4)).toHaveLength(0)
    g.world.addBuilding(JSON.parse(JSON.stringify(b)))
    expect(g.world.przody.na(O.x + 5, O.y + 4)).toHaveLength(1)
  })
})

describe('ściany', () => {
  it('przez przód domu nie da się przejść ani przejechać, a chodnik przed nim jest wolny', () => {
    skos()
    postaw('chalupa', 6, 4, 4)
    pokaz()
    const c = srodekNaSkosie({x: O.x + 6, y: O.y + 4, turn: 4})
    /** Punkt `a` pól od środka domu w stronę drogi */
    const przed = (a: number): [number, number] => [c.x - Math.SQRT1_2 * a, c.y + Math.SQRT1_2 * a]
    expect(world.walkable(...przed(0.4))).toBe(false)
    expect(world.walkable(...przed(0.56))).toBe(true)
    expect(footing(world, ...przed(0.4))).toBe('stop')
    expect(footing(world, ...przed(0.56))).toBe('jedzie')
    expect(g.game.canStand(...przed(0.3))).toBe(false)
    expect(g.game.canStand(...przed(0.56))).toBe(true)
    // Klin między domami zostaje przejściem na tyły
    expect(world.walkable(O.x + 5.5, O.y + 4.5)).toBe(true)
  })
})

describe('podgląd', () => {
  it('wskazanie ściętego pola stawia dom tuż za nim, przodem do drogi', () => {
    skos()
    const i = plan('chalupa', 5, 4)
    expect(i.plan.error).toBeNull()
    expect(i.actions![0]).toMatchObject({t: 'budynek', turn: 4})
    const a = i.actions![0] as {x: number; y: number; turn: number}
    expect(przodyNa(a)).toContainEqual({x: O.x + 5, y: O.y + 4})
    expect(i.draft.ghost!.turn).toBeCloseTo(-Math.PI / 4)
    dajMaterialy(g, p, 'chalupa')
    expect(g.game.act(p.id, i.actions![0]!).ok).toBe(true)
  })

  it('pokazuje ścięte rogi, a dużemu budynkowi mówi, żeby się odsunął', () => {
    skos()
    const i = plan('blok', 5, 3)
    expect(i.plan.error).toMatch(/Zaznaczone rogi zabiera droga na skos/)
    expect(i.draft.rogi!.length).toBeGreaterThan(4)
    expect(plan('chalupa', 40, 3).draft.rogi).toEqual([])
  })

  it('klawisz obrotu zna przy skosie pięć ustawień, a gdzie indziej cztery', () => {
    skos()
    expect(obroty(6, 4)).toEqual([0, 4, 1, 2, 3])
    expect(obroty(30, 4)).toEqual([0, 1, 2, 3])
  })

  it('dom obrócony na skos wraca do zwykłego ustawienia z dala od skosu', () => {
    skos()
    const i = plan('chalupa', 30, 4, 4)
    expect(i.plan.error).toBeNull()
    expect((i.actions![0] as {turn: number}).turn).toBeLessThan(4)
  })
})

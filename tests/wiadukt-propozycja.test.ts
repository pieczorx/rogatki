import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest'
import {planRoad} from '../src/client/plany/drogi.ts'
import {EMPTY, type Idea, type PlanContext} from '../src/client/plany/plan.ts'
import {planTory} from '../src/client/plany/tory.ts'
import {tory, ui} from '../src/client/state.ts'
import {world} from '../src/client/world.ts'
import {chunkKey, type Point} from '../src/shared/geo.ts'
import {Terrain} from '../src/shared/worldgen.ts'
import {type Ulice, ulice} from './ulice.ts'

// Podgląd budowy sam proponuje wiadukt tam, gdzie szlabany są gorsze albo niemożliwe

const ALEJA = 7
let m: Ulice

function pokaz(): void {
  m.g.world.mapa.zapomnij()
  world.reset(m.g.world.gen.seed)
  for (let cx = -1; cx <= 4; cx++) for (let cy = -1; cy <= 4; cy++) world.addChunk(m.g.game.chunkInfo(chunkKey(cx, cy)))
}
const c = (start: Point, hover: Point): PlanContext => ({
  start,
  hover,
  exact: {x: 0, y: 0},
  near: () => true,
  fail: (draft, error, more): Idea => ({draft, plan: {...EMPTY, started: true, ...more, error}, actions: null})
})

beforeEach(() => {
  m = ulice(60)
  vi.spyOn(world, 'kind').mockReturnValue(Terrain.GRASS)
  vi.spyOn(world, 'corner').mockReturnValue(0)
  vi.spyOn(world, 'ground').mockReturnValue(0)
  vi.spyOn(world, 'stok').mockReturnValue(0)
  ui.me = m.g.game.meOf(m.p)
  ui.panel = null
  tory.para = false
})
afterEach(() => {
  vi.restoreAllMocks()
  world.reset(1)
  ui.me = ui.tool = ui.panel = null
  ui.plan = null
})

describe('propozycja wiaduktu na podglądzie', () => {
  it('tor przez szeroką drogę mówi, że szlabanów nie da się ulepszyć, i podaje cenę wiaduktu', () => {
    m.ulica({x: 5, y: 25}, {x: 50, y: 25}, ALEJA)
    pokaz()
    const {plan, actions} = planTory(c({x: 25, y: 12}, {x: 25, y: 40}), {x: 25, y: 40})
    expect(plan.error).toBeNull()
    // Przejazd dalej wolno postawić
    expect(actions).not.toBeNull()
    expect(plan.nad).toMatchObject({szeroka: true})
    expect(plan.nad!.cena).toBeGreaterThan(200)
    expect(plan.say).toMatchObject({good: false})
    expect(plan.say!.text).toContain('wiadukt')
  })

  it('zwykła droga i puste pole zostają po staremu', () => {
    m.ulica({x: 5, y: 25}, {x: 50, y: 25})
    pokaz()
    const {plan} = planTory(c({x: 25, y: 12}, {x: 25, y: 40}), {x: 25, y: 40})
    expect(plan.nad).toBeTruthy()
    expect(plan.nad!.szeroka).toBeUndefined()
    expect(plan.say).toBeNull()
    expect(planTory(c({x: 25, y: 30}, {x: 25, y: 40}), {x: 25, y: 40}).plan.nad).toBeNull()
  })

  it('droga przez łuk toru: kliknięcie otwiera wiadukty dla tego miejsca', () => {
    m.g.put(m.p, 25, 25)
    const path: [number, number][] = []
    for (let x = 10; x <= 25; x++) path.push([x, 25])
    for (let i = 1; i <= 10; i++) path.push([25 + i, 25 + i])
    m.g.do(m.p, {t: 'tor', layer: 'rail', path})
    pokaz()
    ui.tool = {kind: 'droga', road: 4}
    const idea = planRoad({kind: 'droga', road: 4}, c({x: 25, y: 12}, {x: 25, y: 38}))
    expect(idea.plan.error).toContain('Tor tu skręca')
    expect(idea.label).toBe('Wybierz wiadukt')
    idea.open!()
    expect(ui.panel).toMatchObject({kind: 'mosty', karta: 'wiadukt', nad: {at: {x: 25, y: 25}}})
  })
})

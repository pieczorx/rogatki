import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest'
import {EMPTY, type Idea, type PlanContext} from '../src/client/plany/plan.ts'
import {planTory} from '../src/client/plany/tory.ts'
import {tory, ui} from '../src/client/state.ts'
import {world} from '../src/client/world.ts'
import {chunkKey, type Point} from '../src/shared/geo.ts'
import {Terrain} from '../src/shared/worldgen.ts'
import {type Ulice, ulice} from './ulice.ts'

// Podgląd toru sam rysuje kierunki i ostrzega przed łukiem, na którym szybki pociąg musi zwolnić

let m: Ulice

function pokaz(): void {
  m.g.world.mapa.zapomnij()
  world.reset(m.g.world.gen.seed)
  for (let cx = -1; cx <= 5; cx++) for (let cy = -1; cy <= 5; cy++) world.addChunk(m.g.game.chunkInfo(chunkKey(cx, cy)))
}
const plan = (start: Point, hover: Point): Idea =>
  planTory(
    {
      start,
      hover,
      exact: hover,
      near: () => true,
      fail: (draft, error, more): Idea => ({draft, plan: {...EMPTY, started: true, ...more, error}, actions: null})
    } satisfies PlanContext,
    hover
  )

beforeEach(() => {
  m = ulice(90)
  vi.spyOn(world, 'kind').mockReturnValue(Terrain.GRASS)
  for (const co of ['corner', 'ground', 'stok'] as const) vi.spyOn(world, co).mockReturnValue(0)
  ui.me = m.g.game.meOf(m.p)
  tory.para = false
})
afterEach(() => {
  vi.restoreAllMocks()
  world.reset(1)
  ui.me = ui.tool = ui.plan = null
  tory.para = false
})

describe('podgląd toru', () => {
  it('przy ostrym łuku za starym torem mówi, do ilu zwolni szybki pociąg', () => {
    m.g.put(m.p, 20, 20)
    m.g.do(m.p, {t: 'tor', layer: 'rail', path: Array.from({length: 20}, (_, i) => [10 + i, 20] as [number, number])})
    pokaz()
    const ostry = plan({x: 29, y: 20}, {x: 30, y: 45})
    expect(ostry.plan.error).toBeNull()
    expect(ostry.plan.say).toMatchObject({good: false})
    expect(ostry.plan.say!.text).toContain('110 km/h')
    expect(plan({x: 29, y: 20}, {x: 60, y: 30}).plan.say).toBeNull()
    // Komu do szybkich pociągów daleko, tego łuk nie obchodzi
    ui.me = {...ui.me!, level: 1}
    expect(plan({x: 29, y: 20}, {x: 30, y: 45}).plan.say).toBeNull()
  })

  it('dwa tory mają strzałki w obie strony, znaki w czynnościach i w cenie', () => {
    pokaz()
    tory.para = true
    tory.znaki = true
    const razem = plan({x: 5, y: 20}, {x: 75, y: 20})
    expect(razem.plan.error).toBeNull()
    const kierunki = razem.draft.ways!.map(w => w.chosen)
    for (const d of [2, 6]) expect(kierunki.filter(k => k === d).length).toBeGreaterThan(10)
    const znaki = razem.actions!.filter(a => a.t === 'semafor' && a.strzalka)
    expect(znaki).toHaveLength(2)
    tory.znaki = false
    const bez = plan({x: 5, y: 20}, {x: 75, y: 20})
    expect(bez.draft.ways).toBeUndefined()
    expect(razem.plan.cost! - bez.plan.cost!).toBe(80)
    tory.znaki = true
  })
})

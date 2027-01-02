import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest'
import {planRoad} from '../src/client/plany/drogi.ts'
import type {Idea, PlanContext} from '../src/client/plany/plan.ts'
import {planStop} from '../src/client/plany/przystanek.ts'
import {ui} from '../src/client/state.ts'
import {world} from '../src/client/world.ts'
import type {Player} from '../src/server/types.ts'
import {ROADS} from '../src/shared/drogi.ts'
import {CHUNK, chunkAt, type Point, tileKey} from '../src/shared/geo.ts'
import {jestDokad, nabrzezeZa, portPrzy} from '../src/shared/konce.ts'
import {PRZEKROJE} from '../src/shared/pasy.ts'
import {dojazdDo} from '../src/shared/przystanki.ts'
import {Terrain} from '../src/shared/worldgen.ts'
import {TestGame} from './pomoc.ts'

// Koniec drogi: gdzie jest wjazd na prom, gdzie auta nie wjadą i kiedy naprawdę stanie zapora „KONIEC”

const O = {x: 140, y: 100}
const BRZEG = 10
const nawierzchnia = (key: string): number => ROADS.find(r => r.key === key)!.id
const przekroj = (key: string): number => PRZEKROJE.find(p => p.key === key)!.id
let g: TestGame
let p: Player

function pokaz(): void {
  g.world.mapa.zapomnij()
  world.reset(g.world.gen.seed)
  for (let dx = -CHUNK; dx <= CHUNK * 2; dx += CHUNK)
    for (let dy = -CHUNK; dy <= CHUNK * 2; dy += CHUNK) world.addChunk(g.game.chunkInfo(chunkAt(O.x + dx, O.y + dy)))
  for (const s of g.world.stations.values()) world.putStation(g.game.stationInfo(s))
  world.gen.height = () => 0
  ui.me = g.game.meOf(p)
}

beforeEach(() => {
  g = new TestGame()
  const w = g.world
  // Od dziesiątego wiersza na południe jest jezioro
  w.kind = (_, y) => (y >= O.y + BRZEG ? Terrain.RIVER : Terrain.GRASS)
  w.blocked = (x, y) => w.occupied.has(tileKey(x, y))
  w.gen.height = () => 0
  for (let x = O.x - 60; x < O.x + 90; x++)
    for (let y = O.y - 60; y < O.y + 90; y++) {
      if (w.road(x, y)) w.setTile('road', x, y, 0)
      w.occupied.delete(tileKey(x, y))
    }
  vi.stubGlobal('window', {setTimeout: () => 0, clearTimeout: () => undefined})
  vi.spyOn(world, 'kind').mockImplementation((x, y) => w.kind(x, y))
  vi.spyOn(world, 'corner').mockReturnValue(0)
  vi.spyOn(world, 'ground').mockReturnValue(0)
  p = g.join('ala')
  Object.assign(p, {level: 30, money: 1e9})
  g.put(p, O.x, O.y)
})
afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
  world.reset(1)
  ui.me = null
})

const c = (start: Point | null, hover: Point): PlanContext => ({
  start: start && {x: O.x + start.x, y: O.y + start.y},
  hover: {x: O.x + hover.x, y: O.y + hover.y},
  exact: {x: 0, y: 0},
  near: () => true,
  fail: (draft, error, more) =>
    ({draft, plan: {cost: null, length: 0, bridges: 0, tunnels: 0, crossings: 0, started: true, ...more, error}, actions: null}) as Idea
})
const droga = (from: Point, to: Point, road = 'asfalt', pasy = ''): Idea => {
  pokaz()
  return planRoad({kind: 'droga', road: nawierzchnia(road), ...(pasy && {przekroj: przekroj(pasy)})}, c(from, to))
}
const stacja = (type: string, x = 0): Point => {
  g.do(p, {t: 'stacja', layer: 'woda', x: O.x + x, y: O.y + BRZEG, axis: 2, type})
  const s = [...g.world.stations.values()].at(-1)!
  const at = dojazdDo(s)
  return {x: at.x - O.x, y: at.y - O.y}
}

describe('gdzie kończy się droga', () => {
  it('pole przed nabrzeżem wie, czy wjadą tam auta', () => {
    for (const [type, co] of [
      ['woda-rampa', 'rampa'],
      ['woda-baza', 'rampa'],
      ['woda-dworzec', 'port'],
      ['woda-keja', 'port']
    ] as const) {
      const at = stacja(type)
      pokaz()
      expect(nabrzezeZa(world, O.x + at.x, O.y + at.y, 4), type).toBe(co)
      // Bokiem ani z sąsiedniego pola się nie wjeżdża
      expect(nabrzezeZa(world, O.x + at.x, O.y + at.y, 2)).toBeNull()
      expect(nabrzezeZa(world, O.x + at.x + 1, O.y + at.y, 4)).toBeNull()
      expect(portPrzy(world, {x: O.x + at.x, y: O.y + at.y})).toBeDefined()
      const [s] = [...g.world.stations.values()]
      g.do(p, {t: 'zburz-stacje', id: s!.id})
    }
  })

  it('zapora „KONIEC” nie ma po co stać przed portem, a w polu i nad wodą ma', () => {
    const at = stacja('woda-baza')
    pokaz()
    const koniec = [{x: O.x + at.x, y: O.y + at.y}]
    expect(jestDokad(world, koniec, 4)).toBe(true)
    expect(jestDokad(world, koniec, 0)).toBe(false)
    expect(jestDokad(world, [{x: O.x + 20, y: O.y + BRZEG - 1}], 4)).toBe(false)
  })
})

describe('podgląd mówi o końcu drogi', () => {
  it('z rampą: stąd auta wjadą na prom', () => {
    const at = stacja('woda-rampa')
    const i = droga({x: at.x, y: 0}, at)
    expect(i.plan).toMatchObject({error: null, say: {good: true, text: 'Stąd auta wjadą na prom.'}})
  })

  it('bez rampy: auta nie wjadą, i która przystań by je zabrała', () => {
    const at = stacja('woda-dworzec')
    const i = droga({x: at.x, y: 0}, at)
    expect(i.plan.error).toBeNull()
    expect(i.plan.say?.good).toBe(false)
    expect(i.plan.say?.text).toMatch(/Auta tu nie wjadą.*„Rampa z desek i nadziei”/)
    expect(i.draft.uwagi?.length).toBe(1)
  })

  it('droga wskazana w sam port mówi to samo zamiast „coś tu stoi”', () => {
    const at = stacja('woda-rampa')
    const i = droga({x: at.x, y: 0}, {x: at.x, y: at.y + 1})
    expect(i.plan.error).toMatch(/tuż przed nabrzeżem/)
    expect(i.draft.uwagi).toEqual([{x: O.x + at.x, y: O.y + at.y}])
  })

  it('zapowiada zaporę nad wodą i na końcu szerokiej drogi, a w szczerym polu milczy', () => {
    expect(droga({x: 30, y: 0}, {x: 30, y: BRZEG - 1}).plan.say?.text).toMatch(/„KONIEC”/)
    expect(droga({x: 30, y: 0}, {x: 30, y: 5}, 'asfalt', '2+2').plan.say?.text).toMatch(/„KONIEC”/)
    expect(droga({x: 30, y: 0}, {x: 30, y: 5}).plan.say).toBeNull()
    // Polna schodzi do wody brodem, więc zapory tam nie ma
    expect(droga({x: 30, y: 0}, {x: 30, y: BRZEG - 1}, 'polna').plan.say).toBeNull()
  })

  it('w tunelu zapory nie zapowiada, bo drogę zamyka tam skała', () => {
    const {kind} = g.world
    g.world.kind = (x, y) => (x > O.x + 20 && y > O.y && y < O.y + 9 ? Terrain.MOUNTAIN : kind(x, y))
    const i = droga({x: 30, y: -3}, {x: 30, y: 5}, 'asfalt', '2+2')
    expect(i.plan.error).toBeNull()
    expect(i.plan.tunnels).toBeGreaterThan(0)
    expect(i.plan.say).toBeNull()
  })
})

const przystan = (type: string): Idea => {
  pokaz()
  return planStop({kind: 'stacja', layer: 'woda', type}, c(null, {x: 0, y: BRZEG}))
}

describe('przy stawianiu przystani', () => {
  it('ta bez rampy uprzedza, że auta tu nie wjadą, a z rampą pokazuje, dokąd doprowadzić drogę', () => {
    expect(przystan('woda-dworzec').plan.say?.text).toMatch(/Auta tu nie wjadą/)
    const rampa = przystan('woda-rampa')
    expect(rampa.plan.say?.text).toMatch(/Drogę dla aut doprowadź do zaznaczonego pola/)
    expect(rampa.draft.zlacza?.length).toBe(1)
  })

  it('gdy droga już tam jest, ostrzega mocniej', () => {
    g.do(p, {t: 'droga', path: Array.from({length: 7}, (_, i) => [O.x, O.y + i] as [number, number]), kind: nawierzchnia('asfalt')})
    const i = przystan('woda-dworzec')
    expect(i.plan.say?.good).toBe(false)
    expect(i.label).toMatch(/Postaw mimo to/)
  })
})

import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest'
import type {PlanContext} from '../src/client/plany/plan.ts'
import {planBuilding} from '../src/client/plany/budynki.ts'
import {razeCiag} from '../src/client/plany/ciag.ts'
import {planRoad, razeRoad} from '../src/client/plany/drogi.ts'
import {planOzdoba} from '../src/client/plany/ozdoby.ts'
import {planStop} from '../src/client/plany/przystanek.ts'
import {ui} from '../src/client/state.ts'
import {world} from '../src/client/world.ts'
import type {Player} from '../src/server/types.ts'
import {CHUNK, chunkAt, type Dir, DX, DY, type Point, tileKey} from '../src/shared/geo.ts'
import {Terrain} from '../src/shared/worldgen.ts'
import {plotAt} from '../src/shared/ziemia.ts'
import {TestGame} from './pomoc.ts'

// Gdzie stanie to, co gracz trzyma w ręku

// Warstwa drobiazgów pyta przeglądarkę o spokojniejszy ruch już przy wczytaniu
vi.hoisted(() => vi.stubGlobal('matchMedia', () => ({matches: false})))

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

/** Klient widzi to samo co serwer i trzyma kursor na tym polu */
function wskaz(hover: Point): PlanContext {
  world.reset(g.world.gen.seed)
  for (let dx = -CHUNK; dx <= CHUNK; dx += CHUNK)
    for (let dy = -CHUNK; dy <= CHUNK; dy += CHUNK) world.addChunk(g.game.chunkInfo(chunkAt(O.x + dx, O.y + dy)))
  ui.me = {id: p.id, level: 30, money: 1e9, stats: {}} as unknown as typeof ui.me
  const exact = {x: hover.x + 0.5, y: hover.y + 0.5}
  return {hover, exact, near: () => true, fail: () => ({})} as unknown as PlanContext
}
/** Pole, na którym stanie przystanek wskazany kursorem */
function stanie(type: string, hover: Point): Point | undefined {
  const [action] = planStop({kind: 'stacja', layer: 'rail', type}, wskaz(hover)).actions ?? []
  return action?.t === 'stacja' ? {x: action.x - O.x, y: action.y - O.y} : undefined
}

describe('przystanek w ręku', () => {
  it('przy zwrotnicy przesuwa się wzdłuż wskazanego toru, a nie na drugi tor pary', () => {
    tor(-20, 0, wschod(40))
    tor(-20, -1, wschod(40))
    // Przejazd między torami: rozjazd wolno mieć na samym końcu peronu, więc ten na 9 pól zmieści się dopiero o pole dalej
    tor(-4, -1, [3])
    expect(stanie('rail-wyspa', {x: O.x, y: O.y})).toEqual({x: 1, y: 0})
  })
})

const naPlocie = (x: number, y: number): Point => ({x: O.x + x + 0.125, y: O.y + y + 0.125})
const odmowa = ((draft: object, error: string) => ({draft, plan: {error}, actions: null})) as unknown as PlanContext['fail']
const ciagnij = (a: Point, b: Point): ReturnType<typeof planOzdoba> =>
  planOzdoba({kind: 'ozdoba', type: 'plot-deski'}, {...wskaz(b), exact: b, start: a, fail: odmowa})

describe('płot w ręku', () => {
  it('podgląd całego płotu kosztuje tyle, ile weźmie serwer, a rozbieranie zna oba końce', () => {
    for (let x = 0; x < 12; x += 4)
      for (let y = 0; y < 12; y += 4) {
        g.put(p, O.x + x, O.y + y)
        g.do(p, {t: 'kup-dzialke', plot: plotAt(O.x + x, O.y + y), price: 1e7})
      }
    tor(0, 6, wschod(11))
    const idea = ciagnij(naPlocie(2, 1), naPlocie(2, 11))
    expect(idea.plan.error).toBeNull()
    expect(idea.draft.rzad?.map(r => [r.key.split(' ')[0], r.at.length])).toEqual([
      ['brama-torowa', 1],
      // Po obu stronach toru zostaje trochę mniej i trochę więcej niż cztery i pół pola
      ['plot-deski', 10]
    ])
    const [postaw] = idea.actions!
    const przed = p.money
    g.do(p, postaw!)
    expect(przed - p.money).toBe(idea.plan.cost)
    expect(g.world.ozdoby.size).toBe(11)
    expect(ciagnij(naPlocie(2, 1), naPlocie(2, 11)).plan.error).toBe('Tu już stoi płot')

    const rozbierz = razeCiag(naPlocie(2, 1), naPlocie(2, 11), odmowa)
    g.do(p, rozbierz.actions![0]!)
    expect(g.world.ozdoby.size).toBe(0)
  })

  it('krótkie przeciągnięcie to wciąż jeden kawałek', () => {
    g.put(p, O.x, O.y)
    g.do(p, {t: 'kup-dzialke', plot: plotAt(O.x, O.y), price: 1e7})
    expect(ciagnij(naPlocie(1, 1), naPlocie(1, 1)).actions).toMatchObject([{t: 'postaw', type: 'plot-deski'}])
  })
})

describe('droga w ręku', () => {
  it('przy przystanku autobusowym od razu mówi to, co powiedziałby serwer, a nie dopiero po kliknięciu', () => {
    const pole = (x: number, y: number): Point => ({x: O.x + x, y: O.y + y})
    const trasa = (a: Point, n: number, d: Dir): [number, number][] => Array.from({length: n}, (_, i) => [a.x + DX[d] * i, a.y + DY[d] * i])
    g.put(p, O.x, O.y)
    g.do(p, {t: 'droga', path: trasa(pole(-10, 0), 21, 2), kind: 4})
    const {id} = g.do(p, {t: 'stacja', layer: 'bus', ...pole(0, 0), type: 'bus-szklana'})
    const s = g.world.stations.get(id!)!
    const podglad = (a: Point, b: Point): string | null => {
      let powod: string | null = null
      const fail = ((_: unknown, error: string) => ((powod = error), {})) as unknown as PlanContext['fail']
      planRoad({kind: 'droga', road: 4}, {...wskaz(b), start: a, fail})
      return powod
    }
    const bok = {t: 'droga', path: trasa(pole(0, 5), 6, 0), kind: 4} as const
    expect(podglad(pole(0, 5), pole(0, 0))).toBe(g.refusal(p, bok))
    expect(podglad(pole(0, 5), pole(0, 0))).toContain(s.name)
    // Kawałek dalej nikomu nie przeszkadza
    expect(podglad(pole(6, 5), pole(6, 0))).toBeNull()
    g.do(p, {...bok, path: trasa(pole(6, 5), 6, 0)})

    let powod = ''
    wskaz(pole(0, 0))
    razeRoad(pole(-1, 0), pole(1, 0), ((_: unknown, error: string) => ((powod = error), {})) as unknown as PlanContext['fail'])
    expect(powod).toBe(g.refusal(p, {t: 'zburz-droge', tiles: trasa(pole(-1, 0), 3, 2)}))
  })
})

describe('zajezdnia w ręku', () => {
  const zajezdnia = (dy: number): ReturnType<typeof planBuilding> => {
    const path = Array.from({length: 21}, (_, i): [number, number] => [O.x - 10 + i, O.y])
    g.put(p, O.x, O.y)
    g.do(p, {t: 'droga', path, kind: 4})
    return planBuilding({kind: 'budynek', type: 'zajezdnia-autobusowa'}, wskaz({x: O.x, y: O.y + dy}))
  }

  it('dosuwa się placem do ulicy, choć kursor stoi pole dalej', () => {
    const idea = zajezdnia(4)
    // Plac patrzy na północ, a pierwszy rząd leży tuż przy jezdni
    expect(idea.actions?.[0]).toMatchObject({t: 'budynek', y: O.y + 1, turn: 2})
    expect(idea.plan?.say?.text).not.toMatch(/Plac nie dochodzi/)
  })

  it('daleko od ulicy mówi, że autobusy nie wyjadą z placu', () => {
    const idea = zajezdnia(12)
    expect(idea.plan?.say).toMatchObject({good: false})
    expect(idea.label).toContain('Postaw mimo to')
  })
})

import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest'
import {planBridge, planRoad} from '../src/client/plany/drogi.ts'
import type {Idea, PlanContext} from '../src/client/plany/plan.ts'
import {planWezel} from '../src/client/plany/wezly.ts'
import {kladzenie, ui} from '../src/client/state.ts'
import {world} from '../src/client/world.ts'
import type {Player} from '../src/server/types.ts'
import {bridgeType} from '../src/shared/catalog/mosty.ts'
import {ROADS} from '../src/shared/drogi.ts'
import {CHUNK, chunkAt, type Dir, hasDir, isDiagonal, type Point, tileKey} from '../src/shared/geo.ts'
import {czytaj, PRZEKROJE} from '../src/shared/pasy.ts'
import {LAD} from '../src/shared/przeprawa.ts'
import {polaWezla, type Wezel} from '../src/shared/wezly.ts'
import {isWater, Terrain} from '../src/shared/worldgen.ts'
import {TestGame} from './pomoc.ts'

// Droga, która trafia na wodę: podgląd obiecuje całość z ceną, a serwer buduje dokładnie to i za tyle

const O = {x: 140, y: 100}
const nawierzchnia = (key: string): number => ROADS.find(r => r.key === key)!.id
const przekroj = (key: string): number => PRZEKROJE.find(p => p.key === key)!.id
let g: TestGame
let p: Player
/** Gdzie jest woda, licząc od O */
let woda: (x: number, y: number) => boolean

function pokaz(): void {
  g.world.mapa.zapomnij()
  world.reset(g.world.gen.seed)
  for (let dx = -CHUNK; dx <= CHUNK * 2; dx += CHUNK)
    for (let dy = -CHUNK; dy <= CHUNK * 2; dy += CHUNK) world.addChunk(g.game.chunkInfo(chunkAt(O.x + dx, O.y + dy)))
}

beforeEach(() => {
  g = new TestGame()
  const w = g.world
  woda = x => x >= 5 && x < 8
  w.kind = (x, y) => (woda(x - O.x, y - O.y) ? Terrain.RIVER : Terrain.GRASS)
  w.blocked = (x, y) => w.occupied.has(tileKey(x, y))
  w.gen.height = () => 0
  for (let x = O.x - 60; x < O.x + 90; x++)
    for (let y = O.y - 60; y < O.y + 90; y++) {
      if (w.road(x, y)) w.setTile('road', x, y, 0)
      w.occupied.delete(tileKey(x, y))
    }
  vi.stubGlobal('window', {setTimeout: () => 0, clearTimeout: () => undefined})
  vi.spyOn(world, 'kind').mockImplementation((x, y) => w.kind(x, y))
  vi.spyOn(world, 'blocked').mockImplementation((x, y) => w.blocked(x, y))
  vi.spyOn(world, 'corner').mockReturnValue(0)
  vi.spyOn(world, 'ground').mockReturnValue(0)
  world.gen.height = () => 0
  p = g.join('ala')
  Object.assign(p, {level: 30, money: 1e9})
  g.put(p, O.x, O.y)
  Object.assign(kladzenie, {skos: 'sam', most: null})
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
/** W którą stronę stanie most wskazany samym narzędziem mostu */
const most = (start: Point | null, hover: Point): Dir => {
  const a = planBridge({kind: 'most', type: 'kamienny'}, c(start, hover)).actions![0]!
  return a.t === 'most' ? a.dir : 0
}
const staw = (x: number, y: number): boolean => x >= 2 && x < 6 && y >= 2 && y < 6
const plan = (x0: number, y0: number, x1: number, y1: number, road = 'asfalt', pasy = ''): Idea => {
  ui.me = g.game.meOf(p)
  pokaz()
  world.gen.height = () => 0
  return planRoad({kind: 'droga', road: nawierzchnia(road), ...(pasy ? {przekroj: przekroj(pasy)} : {})}, c({x: x0, y: y0}, {x: x1, y: y1}))
}
/** Robi to, co obiecał podgląd, i mówi, ile poszło z kieszeni */
const buduj = (i: Idea): number => {
  const przed = p.money
  for (const a of i.actions!) expect(g.do(p, a)).toMatchObject({ok: true})
  return przed - p.money
}

describe('most razem z drogą', () => {
  it('jedno kliknięcie stawia najtańszy most i drogę po nim, za cenę z podglądu', () => {
    const i = plan(0, 0, 14, 0)
    expect(i.plan.error).toBeNull()
    expect(i.actions!.map(a => a.t)).toEqual(['most', 'droga'])
    expect(i.actions![0]).toMatchObject({type: 'drewniany', x: O.x + 5, y: O.y, dir: 2, n: 3})
    expect(i.plan).toMatchObject({bridges: 3, przeprawa: {typ: 'drewniany', n: 3, ile: 1}})
    expect(buduj(i)).toBe(i.plan.cost)
    for (let x = 0; x < 14; x++) expect(hasDir(g.world.road(O.x + x, O.y), 2)).toBe(true)
  })

  it('most wybrany w karcie drogi zastępuje najtańszy, dopóki sięga', () => {
    const typy = plan(0, 0, 14, 0).plan.przeprawa!.typy
    expect(typy.length).toBeGreaterThan(3)
    for (const typ of typy) expect(bridgeType(typ).carries).toContain('auto')
    kladzenie.most = 'kamienny'
    const i = plan(0, 0, 14, 0)
    expect(i.actions![0]).toMatchObject({type: 'kamienny'})
    expect(buduj(i)).toBe(i.plan.cost)
    woda = x => x >= 5 && x < 11
    expect(plan(0, 5, 14, 5).actions![0]).toMatchObject({type: 'pontony', n: 6})
  })

  it('kto wskazał wodę, dojeżdża do drugiego brzegu, a dwie rzeki dostają po moście', () => {
    const i = plan(0, 0, 6, 0)
    expect(i.next).toEqual({x: O.x + 8, y: O.y})
    woda = x => (x >= 3 && x < 5) || (x >= 9 && x < 12)
    const dwa = plan(0, 4, 15, 4)
    expect(dwa.actions!.map(a => a.t)).toEqual(['most', 'most', 'droga'])
    expect(buduj(dwa)).toBe(dwa.plan.cost)
  })

  it('woda, na którą nie ma mostu, dalej prowadzi do listy mostów', () => {
    p.level = 1
    const i = plan(0, 0, 14, 0)
    expect(i.actions).toBeNull()
    expect(i.open).toBeTypeOf('function')
  })
})

describe('most na skos', () => {
  it('kto ciągnie drogę na ukos, dostaje od razu most na ukos', () => {
    woda = (x, y) => x + y >= 8 && x + y < 13
    const i = plan(0, 0, 10, 10)
    expect(i.plan.error).toBeNull()
    expect(i.actions![0]).toMatchObject({t: 'most', dir: 3})
    expect(buduj(i)).toBe(i.plan.cost)
    kladzenie.skos = 'nigdy'
    const prosto = plan(0, 20, 10, 30)
    expect(prosto.actions?.some(a => a.t === 'most' && isDiagonal(a.dir)) ?? false).toBe(false)
  })

  it('samo narzędzie mostu staje w tę stronę, w którą się je ciągnie', () => {
    woda = (x, y) => x + y >= 8 && x + y < 11
    ui.me = g.game.meOf(p)
    pokaz()
    expect(isDiagonal(most(null, {x: 4, y: 5}))).toBe(false)
    expect(most({x: 3, y: 3}, {x: 6, y: 6})).toBe(3)
    expect(most({x: 2, y: 5}, {x: 7, y: 5})).toBe(2)
    expect(most({x: 5, y: 2}, {x: 5, y: 7})).toBe(0)
  })
})

describe('estakada na trasie autostrady', () => {
  it('autostrada przez wodę staje razem z estakadą, za cenę z podglądu', () => {
    const i = plan(-10, 0, 24, 0, 'autostrada', '2+2-bariera')
    expect(i.plan.error).toBeNull()
    expect(i.label).toMatch(/^Postaw estakadę/)
    expect(i.actions!.map(a => a.t)).toEqual(['droga', 'droga', 'wezel'])
    expect(buduj(i)).toBe(i.plan.cost)
    const [w] = [...g.world.spis.all.values()]
    expect(w).toMatchObject({type: 'estakada', turn: 0})
    // Najazdy stoją na lądzie i trafiają w oba kawałki drogi
    for (const q of polaWezla(w!)) expect(isWater(g.world.kind(q.x, q.y))).toBe(false)
    for (const [x, d] of [
      [w!.x, 6],
      [w!.x + w!.n - 1, 2]
    ] as const)
      expect(hasDir(g.world.road(x, w!.y), d)).toBe(true)
    expect(czytaj(g.world.pasy(w!.x - 1, w!.y))?.rola).toBe('prosta')
    const wjazd = g.world.mapa.ziemia(w!.x - 1, w!.y)!.odcinki.filter(o => o.wyjazd === 2)
    expect(wjazd.length).toBeGreaterThan(0)
    for (const o of wjazd) expect(g.world.mapa.dalej(o).length).toBeGreaterThan(0)
  })

  it('w każdą stronę świata i z najazdem, który cofa się za początek trasy', () => {
    woda = staw
    for (const [x0, y0, x1, y1] of [
      [0, 3, 20, 3],
      [20, 3, -8, 3],
      [3, 0, 3, 20],
      [3, 20, 3, -8]
    ] as const) {
      const i = plan(x0, y0, x1, y1, 'autostrada', '2+2-bariera')
      expect(i.plan.error).toBeNull()
      const koszt = i.plan.cost
      expect(buduj(i)).toBe(koszt)
      const w = [...g.world.spis.all.values()].at(-1)!
      expect(polaWezla(w).some(q => isWater(g.world.kind(q.x, q.y)))).toBe(false)
      for (const s of Array.from(g.world.spis.all.values())) g.do(p, {t: 'zburz-wezel', id: s.id})
      for (let x = -40; x < 40; x++)
        for (let y = -40; y < 40; y++)
          if (g.world.road(O.x + x, O.y + y)) {
            g.world.setTile('road', O.x + x, O.y + y, 0)
            g.world.setPasy(O.x + x, O.y + y, 0)
          }
    }
  })

  it('mówi, czego brakuje: poziomu, prostej przy brzegu albo węższej wody', () => {
    p.level = 8
    expect(plan(-10, 0, 24, 0, 'asfalt', '2+2').plan.error).toMatch(/od 9\. poziomu/)
    p.level = 30
    expect(plan(4, -8, 24, 0, 'asfalt', '2+2').actions ?? plan(4, -8, 24, 0, 'asfalt', '2+2').plan.error).toBeTruthy()
    woda = x => x >= 5 && x < 50
    expect(plan(-10, 0, 58, 0, 'asfalt', '2+2').plan.error).toMatch(/Za szeroka woda/)
  })

  it('nad morzem, które nie ma drugiego brzegu, mówi to od razu, zamiast szukać go w nieskończoność', () => {
    for (const morze of [(x: number) => x >= 5, (_: number, y: number) => y >= 1, (x: number, y: number) => x >= 5 || y < -6]) {
      woda = morze
      for (const x of [6, 14]) expect(plan(-10, 0, x, 0, 'asfalt', '2+2')).toMatchObject({actions: null, plan: {error: expect.any(String)}})
    }
    expect(plan(-10, 0, 14, 0, 'asfalt', '2+2').plan.error).toMatch(/Za szeroka woda/)
  })

  it('aleja z torowiskiem odmawia, zanim ktokolwiek zapłaci', () => {
    for (const pasy of ['2+t+2', '4+tt+4'])
      expect(plan(-10, 0, 24, 0, 'asfalt', pasy)).toMatchObject({actions: null, plan: {error: expect.stringContaining('tramwaj')}})
  })

  it('zakręt tuż przy brzegu: co podgląd obieca, to serwer zbuduje, a reszta odpada przed zapłatą', () => {
    woda = x => x >= 5 && x < 10
    let [dobre, zle] = [0, 0]
    for (const pasy of ['2+2', '4+4'])
      for (let x = 12; x < 18; x++)
        for (const y of [-16, 5]) {
          const i = plan(-14, 0, x, y, 'asfalt', pasy)
          if (i.plan.error) {
            expect(i.actions).toBeNull()
            if (/Zakręt jest za blisko wody/.test(i.plan.error)) zle++
            continue
          }
          dobre++
          expect(buduj(i)).toBe(i.plan.cost)
          for (const s of Array.from(g.world.spis.all.values())) g.world.removeWezel(s)
          for (let qx = O.x - 40; qx < O.x + 60; qx++)
            for (let qy = O.y - 40; qy < O.y + 40; qy++) {
              g.world.setTile('road', qx, qy, 0)
              g.world.setPasy(qx, qy, 0)
            }
        }
    expect(dobre).toBeGreaterThan(0)
    expect(zle).toBeGreaterThan(0)
  })

  it('samo narzędzie estakady ma długość, na jaką się je przeciągnie, i serwer ją buduje', () => {
    woda = () => false
    for (const [x, y] of [
      [20, 0],
      [-15, 0],
      [0, 25]
    ] as const) {
      ui.me = g.game.meOf(p)
      pokaz()
      const i = planWezel(
        {kind: 'wezel', type: 'estakada', road: nawierzchnia('asfalt'), przekroj: przekroj('2+2')},
        c({x: 0, y: 0}, {x, y})
      )
      expect(i.actions![0]).toMatchObject({t: 'wezel', n: Math.abs(x + y) + 1})
      expect(buduj(i)).toBe(i.plan.cost)
      for (const s of Array.from(g.world.spis.all.values())) g.do(p, {t: 'zburz-wezel', id: s.id})
    }
  })

  it('tyle pól najazdu, ile naprawdę stoi na ziemi', () => {
    const w: Wezel = {id: 0, type: 'estakada', x: 0, y: 0, turn: 0, n: 20, przekroj: przekroj('2+2-bariera'), kind: 6, owner: 1}
    const naZiemi = new Set(polaWezla(w).map(q => q.x))
    expect([...naZiemi].filter(x => x < 10)).toHaveLength(LAD)
    expect([...naZiemi].filter(x => x >= 10)).toHaveLength(LAD)
  })
})

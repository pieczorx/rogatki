import {beforeEach, describe, expect, it} from 'vitest'
import {homeOf, runOver} from '../src/server/sim/wypadki.ts'
import type {Player} from '../src/server/types.ts'
import {RUN_SPEED, SWIM_SPEED, WALK_SPEED} from '../src/shared/balance.ts'
import {GEARS} from '../src/shared/characters.ts'
import {SEASON_MS} from '../src/shared/climate.ts'
import {distance, type Point} from '../src/shared/geo.ts'
import {standable, swimmable} from '../src/shared/seasons.ts'
import {hospitalBill, SAFE_MS, SCENE_MS, WAVE_MS} from '../src/shared/wypadek.ts'
import {isWater, Terrain} from '../src/shared/worldgen.ts'
import {TestGame} from './pomoc.ts'

const SPRING = 1_800_000_000_000
const SUMMER = SPRING + SEASON_MS * 1.5
const WINTER = SPRING + SEASON_MS * 3.6

let g: TestGame
let p: Player

beforeEach(() => {
  g = new TestGame()
  g.now = SUMMER
  g.run(0.1)
  p = g.join('ala')
})

/** Najbliższe pole spełniające warunek */
function find(ok: (x: number, y: number) => boolean, most = 1500, step = 1): Point {
  for (let r = 1; r < most; r += step) {
    for (let a = 0; a < 40; a++) {
      const [x, y] = [Math.round(Math.cos(a) * r), Math.round(Math.sin(a) * r)]
      if (ok(x, y)) return {x, y}
    }
  }
  throw new Error('Nie ma takiego pola')
}
const kind = (x: number, y: number): Terrain => g.world.gen.kind(x, y)
/** Woda tak szeroka, żeby dało się w niej płynąć prosto na wschód */
const wide = (what: Terrain, long = 6): Point =>
  find((x, y) => Array.from({length: long}, (_, i) => kind(x + i, y) === what && !g.world.road(x + i, y)).every(Boolean), 1500, 3)

/** Idzie na wschód z podaną prędkością i zwraca, ile naprawdę przeszła */
function go(speed: number, seconds: number): number {
  Object.assign(g.game.sessions.get(p.id)!, {stride: 0, strideAt: g.now})
  const from = p.x
  let {x} = p
  for (let i = 0; i < seconds * 10; i++) {
    g.run(0.1)
    x += speed / 10
    g.game.walk(p.id, x, p.y, true)
  }
  return p.x - from
}

function meadow(): Point {
  return find((x, y) =>
    Array.from({length: 24}, (_, i) => g.game.canStand(x + i + 0.5, y + 0.5) && !isWater(kind(x + i, y))).every(Boolean)
  )
}

describe('prędkości', () => {
  it('pieszo jest wolno, na kółkach trochę szybciej, a wszystko wolniej niż auto', () => {
    expect(WALK_SPEED).toBe(2.2)
    expect(RUN_SPEED).toBe(3.6)
    expect(SWIM_SPEED).toBeLessThan(WALK_SPEED)
    for (const {speed} of Object.values(GEARS)) {
      expect(speed).toBeGreaterThan(1)
      expect(RUN_SPEED * speed).toBeLessThan(6)
    }
  })

  it('serwer wpuszcza bieg, a dawną prędkość odrzuca', () => {
    const row = meadow()
    g.put(p, row.x, row.y)
    expect(go(RUN_SPEED, 3)).toBeCloseTo(RUN_SPEED * 3, 1)
    g.put(p, row.x, row.y)
    expect(go(7.5, 3)).toBeLessThan(RUN_SPEED * 3)
  })
})

describe('pływanie', () => {
  it('jedna reguła mówi, gdzie się stoi, a gdzie płynie', () => {
    for (const water of [Terrain.OCEAN, Terrain.SEA, Terrain.LAKE, Terrain.RIVER]) {
      expect(swimmable(water, 0, 0, false)).toBe(true)
      expect(swimmable(water, 0, 4, false)).toBe(false)
      expect(swimmable(water, 16, 0, false)).toBe(false)
      expect(swimmable(water, 0, 0, true)).toBe(water === Terrain.OCEAN || water === Terrain.SEA)
    }
    for (const land of Object.values(Terrain)) {
      if (isWater(land)) continue
      expect(swimmable(land, 0, 0, false)).toBe(false)
    }
    // Nigdy jedno i drugie naraz
    for (const t of Object.values(Terrain)) {
      for (const ice of [false, true]) expect(standable(t, 0, 0, ice) && swimmable(t, 0, 0, ice)).toBe(false)
    }
  })

  it('latem jezioro się przepływa, zimą przechodzi po lodzie, a mostem idzie się górą', () => {
    const lake = wide(Terrain.LAKE)
    expect(g.game.canSwim(lake.x, lake.y)).toBe(true)
    expect(g.game.canStand(lake.x, lake.y)).toBe(false)
    g.world.addBridge({id: g.world.newId(), type: 'kladka', owner: p.id, x: lake.x, y: lake.y, dir: 2, n: 2})
    expect(g.game.canStand(lake.x, lake.y)).toBe(true)
    expect(g.game.canSwim(lake.x, lake.y)).toBe(false)
    g.now = WINTER
    g.run(0.1)
    expect(g.game.canStand(lake.x + 4, lake.y)).toBe(true)
    expect(g.game.canSwim(lake.x + 4, lake.y)).toBe(false)
  })

  it('w wodzie nie da się biec, a przepłynięte pola trafiają do licznika', () => {
    const sea = wide(Terrain.SEA, 14)
    g.put(p, sea.x, sea.y)
    expect(go(SWIM_SPEED, 6)).toBeCloseTo(SWIM_SPEED * 6, 1)
    expect(p.stats.plywanie).toBeGreaterThanOrEqual(5)
    g.put(p, sea.x, sea.y)
    expect(go(RUN_SPEED, 3)).toBeLessThan(SWIM_SPEED * 3 * 1.6)
  })

  it('hulajnoga nie pływa, ale na brzegu wraca pod nogi', () => {
    const shore = find((x, y) => isWater(kind(x, y)) && g.game.canSwim(x, y) && g.game.canStand(x + 1, y) && !g.world.blocked(x + 1, y))
    p.gears = ['hulajnoga']
    g.put(p, shore.x + 1, shore.y)
    g.do(p, {t: 'pojazd', gear: 'hulajnoga'})
    g.run(1)
    g.game.walk(p.id, shore.x + 0.5, p.y, false)
    expect(p.gear).toBeNull()
    expect(g.refusal(p, {t: 'pojazd', gear: 'hulajnoga'})).toMatch(/pieseczek/)
    g.run(1)
    g.game.walk(p.id, shore.x + 1.5, p.y, false)
    expect(p.gear).toBe('hulajnoga')
  })

  it('po szyję w wodzie nie buduje się i nie łowi', () => {
    const lake = wide(Terrain.LAKE)
    g.put(p, lake.x, lake.y)
    expect(g.refusal(p, {t: 'zarzuc'})).toMatch(/brzeg/)
    expect(g.refusal(p, {t: 'tor', layer: 'rail', path: [[lake.x, lake.y]]})).toMatch(/brzeg/)
  })

  it('ocean oddaje pływaka na brzeg, a płytkie morze zostawia go w spokoju', () => {
    const deep = find((x, y) => kind(x, y) === Terrain.OCEAN && [-1, 1].every(d => kind(x + d, y) === Terrain.OCEAN), 4000, 8)
    g.put(p, deep.x, deep.y)
    g.run(0.5)
    g.game.walk(p.id, p.x + 0.1, p.y, false)
    g.run(WAVE_MS / 1000 - 2)
    expect(g.game.canSwim(p.x, p.y)).toBe(true)
    g.run(4)
    expect(g.game.canStand(p.x, p.y)).toBe(true)
    expect(g.game.swimmers.size).toBe(0)

    const sea = wide(Terrain.SEA)
    g.put(p, sea.x, sea.y)
    g.run(0.5)
    g.game.walk(p.id, p.x + 0.1, p.y, false)
    g.run(WAVE_MS / 1000 + 4)
    expect(g.game.canSwim(p.x, p.y)).toBe(true)
  })
})

describe('pod pociągiem', () => {
  const effects = (): number => g.events('efekt').filter(e => e[1].t === 'rozjechany').length

  it('rachunek to osiem procent gotówki, ale z rozsądnym dołem i górą', () => {
    expect(hospitalBill(10_000)).toBe(800)
    expect(hospitalBill(100)).toBe(20)
    expect(hospitalBill(20)).toBe(20)
    expect(hospitalBill(12)).toBe(0)
    expect(hospitalBill(5_000_000)).toBe(5000)
  })

  it('zabiera trochę pieniędzy i to, co niesie się w rękach, a rzeczy kupione zostają', () => {
    p.money = 1000
    p.bag = {drewno: 4, miod: 2}
    p.depot = {drewno: 30}
    p.gears = ['rower']
    p.gear = 'rower'
    p.items = {telefon: 1}
    runOver(g.game, p, 0.5, 9)
    expect(p.money).toBe(920)
    expect(p.bag).toEqual({})
    expect(p.gear).toBeNull()
    expect([p.gears, p.items, p.depot]).toEqual([['rower'], {telefon: 1}, {drewno: 30}])
    expect(p.stats.rozjechany).toBe(1)
    const [, effect] = g.events('efekt').find(e => e[1].t === 'rozjechany')!
    expect(effect).toMatchObject({angle: 0.5, v: 9, player: p.id, bill: 80, dropped: 6})
  })

  it('jeden pociąg rozjeżdża raz, a po powrocie jest pięć sekund spokoju', () => {
    p.money = 1000
    runOver(g.game, p, 0, 9)
    runOver(g.game, p, 0, 9)
    g.run((SCENE_MS + SAFE_MS) / 1000 - 0.5)
    runOver(g.game, p, 0, 9)
    expect(effects()).toBe(1)
    expect(p.money).toBe(920)
    g.run(1)
    runOver(g.game, p, 0, 9)
    expect(effects()).toBe(2)
  })

  it('budzi przy najbliższym własnym budynku, a bez niego tam, gdzie zaczyna każdy', () => {
    const town = g.world.towns.get(g.world.spawnTown!)!
    const far = meadow()
    g.put(p, far.x + 200, far.y)
    const start = homeOf(g.game, p)
    expect(distance(start.x, start.y, town.x, town.y)).toBeLessThan(20)

    const free = (from: Point): Point => {
      for (let i = 0; i < 400; i++) {
        const at = {x: from.x + (i % 20), y: from.y + Math.floor(i / 20)}
        const around = [-1, 0, 1].flatMap(dx => [-1, 0, 1].map(dy => ({x: at.x + dx, y: at.y + dy})))
        if (around.every(q => g.game.canStand(q.x, q.y) && !g.world.blocked(q.x, q.y))) return at
      }
      throw new Error('Nie ma gdzie postawić domu')
    }
    const homes = [free({x: town.x + 20, y: town.y}), free({x: town.x + 90, y: town.y + 20})]
    for (const at of homes) g.world.addBuilding({id: g.world.newId(), type: 'dom', ...at, town: null, owner: p.id, stock: {}, staff: 0})
    for (const at of homes) {
      g.put(p, at.x + 8, at.y + 3)
      const home = homeOf(g.game, p)
      expect(distance(home.x, home.y, at.x + 0.5, at.y + 0.5)).toBeLessThan(3)
      expect(g.game.canStand(home.x, home.y) && !g.world.blocked(Math.floor(home.x), Math.floor(home.y))).toBe(true)
      expect(g.world.rail(Math.floor(home.x), Math.floor(home.y))).toBe(0)
    }
  })

  it('po wypadku klient dowiaduje się, gdzie się obudził', () => {
    const far = meadow()
    g.put(p, far.x, far.y)
    g.sent.length = 0
    runOver(g.game, p, 0, 5)
    g.run(0.1)
    const me = g.events('ja').map(e => e[1])
    expect(me.some(patch => patch.x === p.x && patch.y === p.y)).toBe(true)
    expect(g.game.sessions.get(p.id)!.chunks.size).toBeGreaterThan(0)
  })
})

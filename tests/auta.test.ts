import {say} from '../src/shared/i18n/tlumacz.ts'
import {beforeAll, describe, expect, it} from 'vitest'
import {details} from '../src/server/do/budynki.ts'
import {accuse, chasesOf, drawFate, ESCAPE_ODDS, noticeOdds, stepPolice} from '../src/server/sim/policja.ts'
import {dispatchAuto, fleetOf, getIn, hitPeople, own, parkingNear, steerAuto} from '../src/server/sim/auta.ts'
import {clearWay, driveRoute, nearestRoad} from '../src/server/sim/trasa.ts'
import {runOver} from '../src/server/sim/wypadki.ts'
import {Store} from '../src/server/store.ts'
import type {Auto, Building, Player} from '../src/server/types.ts'
import {AUTO_LIST, autoType} from '../src/shared/catalog/auta.ts'
import {BUILDINGS, type BuildingType} from '../src/shared/catalog/buildings.ts'
import {BRIDGE_LIST} from '../src/shared/catalog/mosty.ts'
import {CAR_ROADS, OFF_ROAD, ROADS} from '../src/shared/drogi.ts'
import {clamp, hasDir, type Point, SIDES} from '../src/shared/geo.ts'
import {
  burn,
  CAN_FILLS,
  carsAt,
  type DriveView,
  fillCost,
  fineFor,
  footing,
  overLimit,
  paceAt,
  type Pedals,
  PICK_MS,
  plateOf,
  type Rig,
  roll,
  STOLEN_MS,
  marginFor,
  topAt
} from '../src/shared/jazda.ts'
import {sequence} from '../src/shared/random.ts'
import {Terrain} from '../src/shared/worldgen.ts'
import {TestGame} from './pomoc.ts'

const CAR = 'maluch'
const drogowy = BRIDGE_LIST.find(b => b.carries.includes('auto') && b.speed === 1)!.id

beforeAll(() => {
  // Salony i stacje dorabia inna część gry; reguły aut muszą działać z każdym budynkiem tego rodzaju
  const fake = (id: string, more: Partial<BuildingType>): void => {
    const all = BUILDINGS as Map<string, BuildingType>
    if (!all.has(id)) all.set(id, {id, name: id, group: 'sklep', size: 1, price: 100, level: 1, joke: '', ...more})
  }
  fake('komis', {})
  fake('proba-benzyna', {group: 'paliwo', fuel: 'benzyna'})
  fake('proba-prad', {group: 'paliwo', fuel: 'prad'})
})

interface Setup {
  g: TestGame
  p: Player
  /** Kawałek drogi przy starcie */
  road: Point
}

function start(seed = 1): Setup {
  const g = new TestGame(new Store(':memory:'), seed)
  const p = g.join('kierowca')
  p.money = 50_000
  p.level = 20
  const town = g.world.towns.get(g.world.spawnTown!)!
  const road = nearestRoad(g.world, town, 12)!
  g.put(p, road.x, road.y)
  return {g, p, road}
}

function put(g: TestGame, owner: number, at: Point, type = CAR): Auto {
  const spot = parkingNear(g.game, at.x, at.y, type)!
  const a: Auto = {
    id: g.world.newId(),
    type,
    color: '#fff',
    plate: 'KR OWA 11',
    owner,
    ...spot,
    v: 0,
    fuel: 1,
    driver: null,
    siren: false
  }
  g.world.addAuto(a)
  own(fleetOf(g.game), a)
  return a
}

/** Budynek na najbliższym wolnym polu przy punkcie */
function build(g: TestGame, type: string, at: Point, owner: number | null, margin?: number): Building {
  for (let r = 1; r < 6; r++) {
    for (let dx = -r; dx <= r; dx++) {
      for (let dy = -r; dy <= r; dy++) {
        const [x, y] = [Math.floor(at.x) + dx, Math.floor(at.y) + dy]
        if (g.world.road(x, y) || g.world.blocked(x, y) || footing(g.world, x, y) !== 'jedzie') continue
        const b: Building = {id: g.world.newId(), type, x, y, town: null, owner, stock: {}, staff: 0, ...(margin !== undefined && {margin})}
        g.world.addBuilding(b)
        return b
      }
    }
  }
  throw new Error('Nie ma gdzie postawić budynku')
}

const seat = (g: TestGame, p: Player, a: Auto): void => {
  g.put(p, Math.floor(a.x), Math.floor(a.y))
  g.do(p, {t: 'wsiadz-auto', auto: a.id})
}

/** Kierowca z przeglądarki: ten sam `roll`, wiadomość co takt */
function drive(g: TestGame, p: Player, a: Auto, seconds: number, pedals: (r: Rig) => Partial<Pedals>): Rig {
  const r: Rig = {x: a.x, y: a.y, angle: a.angle, v: 0, side: 0, wheel: 0}
  g.run(seconds, () => {
    for (let i = 0; i < 6; i++)
      roll(r, {gas: 0, brake: 0, wheel: 0, hand: false, ...pedals(r)}, autoType(a.type), g.world, 1 / 60, a.fuel === 0)
    g.game.steer(p.id, r.x, r.y, r.angle, r.v)
  })
  return r
}

/** Najdłuższy prosty kawałek drogi w okolicy */
function straight(g: TestGame, near: Point): {from: Point; angle: number; long: number} {
  let best = {from: near, angle: 0, long: 0}
  for (let x = near.x - 60; x < near.x + 60; x++) {
    for (let y = near.y - 60; y < near.y + 60; y++) {
      for (const [d, dx, dy] of [
        [2, 1, 0],
        [4, 0, 1]
      ] as const) {
        let n = 0
        while (hasDir(g.world.road(x + dx * n, y + dy * n), d) && footing(g.world, x + dx * n, y + dy * n) === 'jedzie') n++
        if (n > best.long) best = {from: {x, y}, angle: Math.atan2(dy, dx), long: n}
      }
    }
  }
  return best
}

describe('jazda', () => {
  const maluch = autoType(CAR)

  it('na każdej drodze jest szybciej niż biegiem, a w polu wyraźnie wolniej', () => {
    const field = topAt(maluch, {road: false, ...OFF_ROAD})
    for (const r of CAR_ROADS) {
      const top = topAt(maluch, {road: true, ...r})
      expect(top).toBeGreaterThan(3.6)
      expect(top).toBeGreaterThan(field * 1.5)
    }
    // Chód to 2.2 pola na sekundę: autem w polu jest niewiele szybciej
    expect(field).toBeGreaterThan(2.2)
  })

  it('od tablicy z nazwą miejscowości jest pięćdziesiąt, choćby droga była szybka', () => {
    const {g, road} = start()
    const town = [...g.world.towns.values()][0]!
    const kind = CAR_ROADS.toSorted((a, b) => a.limit - b.limit).at(-1)!
    const droga = {kind: () => Terrain.GRASS, road: () => 0b01000100, blocked: () => false, surface: () => kind.id}
    const view = (inside: boolean): DriveView => ({...droga, townAt: () => (inside ? town : null)}) as unknown as DriveView
    const znak = (v: number): number => Math.round((v * 110) / 7 / 10) * 10
    expect(znak(paceAt(view(true), 5.5, 5.5).limit)).toBe(50)
    expect(paceAt(view(false), 5.5, 5.5).limit).toBe(kind.limit)
    // Ta sama jazda poza miejscowością jest zwykłą jazdą, a w niej sprawą dla policji
    expect(overLimit(5, paceAt(view(false), 5.5, 5.5).limit)).toBe(0)
    expect(overLimit(5, paceAt(view(true), 5.5, 5.5).limit)).toBeGreaterThan(1)
    // Serwer pyta prawdziwy świat, a nie tylko podgląd z testu
    expect(g.world.townAt(road.x, road.y)).not.toBeNull()
    expect(znak(paceAt(g.world, road.x + 0.5, road.y + 0.5).limit)).toBeLessThanOrEqual(50)
  })

  it('lepsza nawierzchnia to większa prędkość', () => {
    const tops = [...ROADS].sort((a, b) => a.grip - b.grip).map(r => topAt(maluch, {road: true, ...r}))
    expect(tops).toEqual([...tops].sort((a, b) => a - b))
  })

  it('rozpędza się, hamuje, cofa i skręca w prawo', () => {
    const {g} = start()
    const open = {kind: () => 7, road: () => 0b1010101, blocked: () => false, bridgeInfo: () => undefined, surface: () => 6} as never
    void g
    const r: Rig = {x: 0.5, y: 0.5, angle: 0, v: 0, side: 0, wheel: 0}
    const go = (seconds: number, p: Partial<Pedals>): void => {
      for (let i = 0; i < seconds * 60; i++) roll(r, {gas: 0, brake: 0, wheel: 0, hand: false, ...p}, maluch, open, 1 / 60)
    }
    go(9, {gas: 1})
    expect(r.v).toBeCloseTo(6, 0)
    expect(r.x).toBeGreaterThan(20)
    go(1, {gas: 1, wheel: 1})
    // Oś y rośnie na południe, więc w prawo to kąt dodatni
    expect(r.angle).toBeGreaterThan(0.8)
    go(2, {brake: 1})
    expect(r.v).toBeLessThan(0)
    expect(r.v).toBeGreaterThan(-3)
  })

  it('most spowalnia auto tyle, ile obiecuje, a kładka dla pieszych go nie wpuszcza', () => {
    const river = (type: string, dir: 2 | 3): DriveView => ({
      kind: (x: number) => (x >= 100 && x < 110 ? Terrain.RIVER : Terrain.GRASS),
      road: (x, y) => (y === 100 + (dir === 3 ? clamp(x - 99, 0, 11) : 0) ? 0b1000100 : 0),
      blocked: () => false,
      bridgeInfo: (x, y) =>
        x >= 100 && x < 110 && y === (dir === 3 ? x + 1 : 100) ? {type, x: 100, y: dir === 3 ? 101 : 100, dir, n: 10} : undefined,
      surface: () => 4
    })
    for (const b of BRIDGE_LIST) {
      const view = river(b.id, 2)
      const drives = b.carries.includes('auto')
      expect(footing(view, 104.5, 100.5), b.id).toBe(drives ? 'jedzie' : 'stop')
      if (!drives) continue
      const shore = topAt(maluch, paceAt(view, 98.5, 100.5))
      expect(topAt(maluch, paceAt(view, 104.5, 100.5)), b.id).toBeCloseTo(shore * b.speed)
    }
    // Przed kładką auto staje na brzegu i zostaje suche
    const walk = river(BRIDGE_LIST.find(b => b.carries.join() === 'pieszo')!.id, 2)
    const r: Rig = {x: 97.5, y: 100.5, angle: 0, v: 2, side: 0, wheel: 0}
    let wet = false
    for (let i = 0; i < 180; i++) wet ||= roll(r, {gas: 1, brake: 0, wheel: 0, hand: false}, maluch, walk, 1 / 60).water
    expect(wet).toBe(false)
    expect(r.x).toBeLessThan(100)
    // Skośny zahacza o rogi pól, na których samego mostu nie ma
    const diagonal: Rig = {x: 99.5, y: 100.5, angle: Math.PI / 4, v: 2, side: 0, wheel: 0}
    for (let i = 0; i < 300; i++) wet ||= roll(diagonal, {gas: 1, brake: 0, wheel: 0, hand: false}, maluch, river(drogowy, 3), 1 / 60).water
    expect(wet).toBe(false)
    expect(diagonal.x).toBeGreaterThan(108)
  })

  it('z mostu nie spada się bokiem, ale z brzegu do wody wjechać można', () => {
    // Rzeka od x = 100, a przez nią most wzdłuż y = 100
    const view = {
      kind: (x: number) => (x >= 100 ? Terrain.RIVER : Terrain.GRASS),
      road: (_x: number, y: number) => (y === 100 ? 0b1000100 : 0),
      blocked: () => false,
      bridgeInfo: (x: number, y: number) => (x >= 100 && y === 100 ? {type: drogowy, x: 100, y: 100, dir: 2, n: 60} : undefined),
      surface: () => 4
    } as never
    const go = (r: Rig, wheel: number): boolean => {
      let wet = false
      for (let i = 0; i < 240; i++) wet ||= roll(r, {gas: 1, brake: 0, wheel, hand: false}, maluch, view, 1 / 60).water
      return wet
    }
    const onBridge: Rig = {x: 103.5, y: 100.5, angle: 0.7, v: 4, side: 0, wheel: 0}
    expect(go(onBridge, 0.2)).toBe(false)
    expect(Math.floor(onBridge.y)).toBe(100)
    expect(go({x: 98.5, y: 104.5, angle: 0, v: 2, side: 0, wheel: 0}, 0)).toBe(true)
  })

  it('o róg domu się ociera, a w ścianę uderza', () => {
    // Dom zajmuje pola od x = 105 na południe od ulicy y = 100
    const view = {
      kind: () => Terrain.GRASS,
      road: (_x: number, y: number) => (y === 100 ? 0b1000100 : 0),
      blocked: (x: number, y: number) => (x >= 105 && x < 108 && y === 101) || x === 120,
      bridgeInfo: () => undefined,
      surface: () => 4
    } as never
    const r: Rig = {x: 102, y: 100.88, angle: 0, v: 3, side: 0, wheel: 0}
    let hit = 0
    const go = (seconds: number): void => {
      for (let i = 0; i < seconds * 60; i++)
        hit = Math.max(hit, roll(r, {gas: 1, brake: 0, wheel: 0, hand: false}, maluch, view, 1 / 60).hit)
    }
    go(2)
    expect(hit).toBe(0)
    expect(r.x).toBeGreaterThan(106)
    go(6)
    expect(hit).toBeGreaterThan(3)
    expect(r.x).toBeLessThan(120)
  })

  it('spala tyle, ile obiecuje zasięg, a ostra jazda więcej', () => {
    const pace = {road: true, limit: 12, grip: 1}
    const calm = burn(maluch, maluch.range, maluch.speed * 0.4, pace)
    const wild = burn(maluch, maluch.range, maluch.speed, pace)
    expect(calm).toBeGreaterThan(0.9)
    expect(calm).toBeLessThan(1.1)
    expect(wild).toBeGreaterThan(calm * 1.5)
    expect(burn(maluch, 100, 2, {road: false, ...OFF_ROAD})).toBeGreaterThan(burn(maluch, 100, 2, pace))
  })

  it('uczciwy kierowca nigdy nie jest cofany i zużywa paliwo', () => {
    const {g, p, road} = start()
    const line = straight(g, road)
    expect(line.long).toBeGreaterThan(8)
    const a = put(g, p.id, line.from)
    Object.assign(a, {angle: line.angle})
    g.world.moveAuto(a, line.from.x + 0.5, line.from.y + 0.5)
    seat(g, p, a)
    const from = {x: a.x, y: a.y}
    const r = drive(g, p, a, 2.5, () => ({gas: 1}))
    expect(Math.hypot(a.x - from.x, a.y - from.y)).toBeGreaterThan(3)
    expect(Math.hypot(a.x - r.x, a.y - r.y)).toBeLessThan(0.01)
    expect([p.x, p.y]).toEqual([a.x, a.y])
    expect(a.fuel).toBeLessThan(1)
    expect(a.fuel).toBeGreaterThan(0.99)
  })
})

describe('oszustwa kierowcy', () => {
  it('skok przez pół mapy cofa auto na miejsce', () => {
    const {g, p, road} = start()
    const a = put(g, p.id, road)
    seat(g, p, a)
    const {x, y} = a
    g.run(1)
    g.sent.length = 0
    g.game.steer(p.id, x + 30, y, 0, 6)
    expect([a.x, a.y]).toEqual([x, y])
    g.run(0.1)
    const told = g.events('ja').at(-1)![1]
    expect([told.x, told.y]).toEqual([x, y])
  })

  it('stałe jechanie dwa razy szybciej, niż auto umie, też nie przechodzi', () => {
    const {g, p, road} = start()
    const line = straight(g, road)
    const a = put(g, p.id, line.from)
    g.world.moveAuto(a, line.from.x + 0.5, line.from.y + 0.5)
    seat(g, p, a)
    const top = topAt(autoType(CAR), paceAt(g.world, a.x, a.y))
    const from = a.x + a.y
    let sent = 0
    g.run(2, () => {
      sent += top * 0.2
      g.game.steer(p.id, line.from.x + 0.5 + Math.cos(line.angle) * sent, line.from.y + 0.5 + Math.sin(line.angle) * sent, line.angle, top)
    })
    expect(a.x + a.y - from).toBeLessThan(top * 2 * 1.5 + 0.5)
  })

  it('ściana zatrzymuje, liczby spoza świata też', () => {
    const {g, p, road} = start()
    const a = put(g, p.id, road)
    seat(g, p, a)
    const {x, y} = a
    const home = [...g.world.buildings.values()].sort((m, n) => Math.hypot(m.x - x, m.y - y) - Math.hypot(n.x - x, n.y - y))[0]!
    g.world.moveAuto(a, home.x - 0.3, home.y + 0.5)
    g.run(2)
    g.game.steer(p.id, home.x + 0.4, home.y + 0.5, 0, 2)
    expect(a.x).toBeCloseTo(home.x - 0.3)
    g.game.steer(p.id, Number.NaN, 0, 0, 0)
    g.game.steer(p.id, 1e9, 1e9, 0, 0)
    expect(a.x).toBeCloseTo(home.x - 0.3)
  })

  it('prowadzi tylko ten, kto siedzi za kierownicą', () => {
    const {g, p, road} = start()
    const a = put(g, p.id, road)
    seat(g, p, a)
    const pal = g.join('pasazer')
    g.put(pal, Math.floor(a.x), Math.floor(a.y))
    expect(g.refusal(pal, {t: 'wsiadz-auto', auto: a.id})).toMatch(/znajomych/)
    p.friends.push(pal.id)
    g.do(pal, {t: 'wsiadz-auto', auto: a.id})
    const {x, y} = a
    g.run(1)
    g.game.steer(pal.id, x + 0.2, y, 0, 1)
    expect([a.x, a.y]).toEqual([x, y])
    g.do(p, {t: 'wysiadz-auto'})
    expect(a.driver).toBeNull()
    expect(pal.auto).toBe(a.id)
  })

  it('woda: chlup, rachunek i auto z powrotem na lądzie', () => {
    const {g, p, road} = start()
    const a = put(g, p.id, road)
    seat(g, p, a)
    let shore: {x: number; y: number; wx: number; wy: number} | null = null
    for (let x = road.x - 90; x < road.x + 90 && !shore; x++)
      for (let y = road.y - 90; y < road.y + 90 && !shore; y++)
        if (footing(g.world, x, y) === 'jedzie' && footing(g.world, x + 1, y) === 'woda') shore = {x, y, wx: x + 1, wy: y}
    expect(shore).not.toBeNull()
    g.world.moveAuto(a, shore!.x + 0.8, shore!.y + 0.5)
    g.run(1)
    const {money} = p
    g.game.steer(p.id, shore!.wx + 0.1, shore!.wy + 0.5, 0, 1.5)
    expect(g.events('efekt').some(e => e[1].t === 'chlup')).toBe(true)
    expect(footing(g.world, a.x, a.y)).toBe('jedzie')
    expect(p.money).toBeLessThan(money)
  })
})

describe('salon i garaż', () => {
  it('każde auto na sprzedaż gdzieś stoi', () => {
    for (const a of AUTO_LIST) {
      if (a.price === null) continue
      expect(
        [...BUILDINGS.keys()].some(s => carsAt(s).some(c => c.id === a.id)),
        a.name
      ).toBe(true)
    }
  })

  it('kupione staje na drodze, ma tablicę, a właściciel salonu dostaje prowizję', () => {
    const {g, p, road} = start()
    const boss = g.join('handlarz')
    const shop = build(g, 'komis', road, boss.id, 0.2)
    const had = [p.money, boss.money] as const
    const id = g.do(p, {t: 'kup-auto', shop: shop.id, type: CAR, color: '#3f7fb5'}).id!
    const a = g.world.autos.get(id)!
    expect(g.world.road(Math.floor(a.x), Math.floor(a.y))).not.toBe(0)
    expect(a).toMatchObject({owner: p.id, color: '#3f7fb5'})
    expect(a.plate).toMatch(/^[A-Z]{2} [A-Z]+ \d\d$/)
    expect(p.money).toBe(had[0] - 1900 * 1.2)
    expect(boss.money).toBe(had[1] + 380)
    expect(g.do(p, {t: 'auta'}).autos).toHaveLength(1)
  })

  it('najwyżej sześć, a sprzedaż oddaje połowę', () => {
    const {g, p, road} = start()
    const shop = build(g, 'komis', road, null)
    const ids = Array.from({length: 6}, () => g.do(p, {t: 'kup-auto', shop: shop.id, type: CAR, color: ''}).id!)
    expect(g.refusal(p, {t: 'kup-auto', shop: shop.id, type: CAR, color: ''})).toMatch(/6 aut/)
    const {money} = p
    g.do(p, {t: 'sprzedaj-auto', auto: ids[0]!})
    expect(p.money).toBe(money + 950)
    expect(g.world.autos.has(ids[0]!)).toBe(false)
  })

  it('auta przeżywają restart i nadal należą do kogo trzeba', () => {
    const store = new Store(':memory:')
    const g = new TestGame(store)
    const p = g.join('kierowca')
    const a = put(g, p.id, {x: p.x, y: p.y})
    g.world.save()
    const again = new TestGame(store)
    const same = again.join('kierowca')
    expect(again.do(same, {t: 'auta'}).autos!.map(x => x.id)).toEqual([a.id])
  })

  it('tablice się różnią', () => {
    expect(new Set(Array.from({length: 200}, (_, i) => plateOf(i))).size).toBeGreaterThan(180)
  })
})

describe('paliwo', () => {
  it('pusty bak zatrzymuje auto, a kanister pozwala ruszyć', () => {
    const {g, p, road} = start()
    const a = put(g, p.id, road)
    seat(g, p, a)
    a.fuel = 0
    const {x, y} = a
    drive(g, p, a, 1, () => ({gas: 1}))
    expect(Math.hypot(a.x - x, a.y - y)).toBeLessThan(0.05)
    expect(g.refusal(p, {t: 'uzyj', item: 'kanister'})).toMatch(/Nie masz/)
    p.items.kanister = 1
    p.items.powerbank = 1
    expect(g.refusal(p, {t: 'uzyj', item: 'powerbank'})).toMatch(/innego auta/)
    g.do(p, {t: 'uzyj', item: 'kanister'})
    expect(a.fuel).toBeCloseTo(CAN_FILLS)
    expect(p.items.kanister).toBeUndefined()
  })

  it('kanister z plecaka trafia do własnego auta, a nie do bliższego sąsiada ani do elektryka', () => {
    const {g, p, road} = start()
    const mine = put(g, p.id, road)
    const other = put(g, g.join('sąsiad').id, road)
    const electric = put(g, p.id, road, 'teslunia-3')
    for (const a of [mine, other, electric]) a.fuel = 0
    ;[p.x, p.y] = [mine.x, mine.y]
    for (const [i, a] of [electric, other, mine].entries()) {
      g.world.moveAuto(a, p.x + 0.2 + i * 0.3, p.y)
    }
    p.items.kanister = 1
    g.do(p, {t: 'uzyj', item: 'kanister'})
    expect([mine.fuel, other.fuel, electric.fuel]).toEqual([CAN_FILLS, 0, 0])
    p.items.kanister = 1
    g.put(p, road.x + 9, road.y)
    expect(g.refusal(p, {t: 'uzyj', item: 'kanister'})).toMatch(/Nie ma tu auta/)
    expect(p.items.kanister).toBe(1)
  })

  it('tankowanie trwa, kosztuje za brakującą część i płaci właścicielowi stanowiska', () => {
    const {g, p, road} = start()
    const boss = g.join('nafciarz')
    const a = put(g, p.id, road)
    seat(g, p, a)
    a.fuel = 0.5
    const wrong = build(g, 'proba-prad', a, boss.id)
    expect(g.refusal(p, {t: 'tankuj', stand: wrong.id})).toMatch(/benzyna/)
    const b = build(g, 'proba-benzyna', a, boss.id, 0.3)
    const had = [p.money, boss.money] as const
    g.do(p, {t: 'tankuj', stand: b.id})
    g.run(1)
    expect(a.fuel).toBeGreaterThan(0.5)
    expect(a.fuel).toBeLessThan(0.7)
    g.run(8)
    expect(a.fuel).toBe(1)
    const cost = fillCost(autoType(CAR), 0.5, 0.3)
    expect(had[0] - p.money).toBeGreaterThan(cost - 2)
    expect(had[0] - p.money).toBeLessThan(cost + 1)
    expect(boss.money - had[1]).toBeCloseTo(fillCost(autoType(CAR), 0.5) * 0.3, -1)
  })

  it('sąsiedzi widzą, przy którym stanowisku auto tankuje i kiedy skończyło', () => {
    const {g, p, road} = start()
    const a = put(g, p.id, road)
    seat(g, p, a)
    a.fuel = 0.5
    const b = build(g, 'proba-benzyna', a, p.id)
    const tank = (): number | undefined => {
      g.run(0.1)
      return g
        .events('auta')
        .flatMap(e => e[1])
        .findLast(i => i.id === a.id)!.tank
    }
    g.do(p, {t: 'tankuj', stand: b.id})
    expect(tank()).toBe(b.id)
    g.do(p, {t: 'tankuj', stand: b.id})
    expect(tank()).toBeUndefined()
    g.do(p, {t: 'tankuj', stand: b.id})
    g.run(12)
    expect(a.fuel).toBe(1)
    expect(tank()).toBeUndefined()
    a.fuel = 0.5
    g.do(p, {t: 'tankuj', stand: b.id})
    g.do(p, {t: 'wysiadz-auto'})
    g.run(1)
    expect(tank()).toBeUndefined()
  })

  it('droższe stanowisko leje szybciej, a pełny bak kosztuje tyle samo', () => {
    const paid = ['dystrybutor-prl', 'szybki-slupek'].map(type => {
      const {g, p, road} = start()
      const a = put(g, p.id, road)
      seat(g, p, a)
      a.fuel = 0
      const b = build(g, type, a, p.id)
      const {money} = p
      g.do(p, {t: 'tankuj', stand: b.id})
      g.run(4)
      const early = a.fuel
      g.run(12)
      return {early, cost: money - p.money}
    })
    expect(paid[0]!.early).toBeLessThan(0.5)
    expect(paid[1]!.early).toBe(1)
    expect(Math.abs(paid[0]!.cost - paid[1]!.cost)).toBeLessThanOrEqual(2)
  })

  it('panel budynku pokazuje prowizję, którą naprawdę dolicza', () => {
    const {g, p, road} = start()
    const me = g.join('klient')
    for (const type of ['dystrybutor', 'komis']) {
      const b = build(g, type, road, p.id)
      expect(details(g.game, b.id).margin, type).toBe(marginFor(b, me.id))
    }
  })

  it('u siebie taniej, a bez pieniędzy wcale', () => {
    const {g, p, road} = start()
    const a = put(g, p.id, road)
    seat(g, p, a)
    a.fuel = 0
    const b = build(g, 'proba-benzyna', a, p.id, 0.5)
    const {money} = p
    g.do(p, {t: 'tankuj', stand: b.id})
    g.run(15)
    expect(a.fuel).toBe(1)
    expect(money - p.money).toBeLessThan(fillCost(autoType(CAR), 1) + 1)
    a.fuel = 0
    p.money = 3
    g.do(p, {t: 'tankuj', stand: b.id})
    g.run(15)
    expect(p.money).toBeGreaterThanOrEqual(0)
    expect(a.fuel).toBeLessThan(0.1)
  })

  it('laweta zawozi pod dom razem z kierowcą i zostawia coś w baku', () => {
    const {g, p, road} = start()
    const a = put(g, p.id, road)
    seat(g, p, a)
    a.fuel = 0
    const {money} = p
    g.do(p, {t: 'laweta', auto: a.id})
    expect(a.fuel).toBeCloseTo(0.1)
    expect(p.auto).toBe(a.id)
    expect([p.x, p.y]).toEqual([a.x, a.y])
    expect(p.money).toBeLessThan(money)
  })
})

describe('kradzież', () => {
  function rob(): Setup & {thief: Player; a: Auto; home: Point} {
    const s = start()
    const thief = s.g.join('zlodziej')
    thief.money = 10_000
    const a = put(s.g, s.p.id, s.road)
    const home = {x: a.x, y: a.y}
    s.g.put(s.p, s.road.x + 20, s.road.y)
    s.g.put(thief, Math.floor(a.x), Math.floor(a.y))
    s.g.do(thief, {t: 'ukradnij', auto: a.id})
    return {...s, thief, a, home}
  }

  it('trwa kilka sekund, budzi alarm i policję, a okradziony o tym wie', () => {
    const {g, p, thief, a} = rob()
    expect(a.alarm).toBe(true)
    expect(thief.auto).toBeNull()
    g.run(PICK_MS / 1000 + 0.6)
    expect(thief.auto).toBe(a.id)
    expect(a.driver).toEqual({kind: 'gracz', id: thief.id})
    expect(thief.wanted?.crime).toBe('kradziez')
    expect(g.sent.some(s => s.to === `gracz:${p.id}` && s.event[0] === 'dymek' && /Skradzione/.test(say(s.event[1].text)))).toBe(true)
  })

  it('złapanie oddaje auto z zadośćuczynieniem wypłaconym z mandatu', () => {
    const {g, p, thief, a, home} = rob()
    g.run(PICK_MS / 1000 + 0.6)
    chasesOf(g.game).get(thief.id)!.fate = {seconds: 30, escapes: false}
    const money = [p.money, thief.money] as const
    // Złodziej stoi, więc radiowóz go dogania
    expect(g.run(60, () => thief.wanted === null)).toBe(true)
    expect(a.stolen).toBeUndefined()
    expect(a.driver).toBeNull()
    expect(thief.auto).toBeNull()
    expect(Math.hypot(a.x - home.x, a.y - home.y)).toBeLessThan(0.01)
    const [got, paid] = [p.money - money[0], money[1] - thief.money]
    expect(got).toBeGreaterThan(0)
    expect(paid).toBeGreaterThanOrEqual(got)
    expect(thief.stats.mandaty).toBe(1)
  })

  it('nieodzyskane wraca samo po dziesięciu minutach', () => {
    const {g, a, thief, home} = rob()
    g.run(PICK_MS / 1000 + 0.6)
    chasesOf(g.game).clear()
    thief.wanted = null
    a.stolen!.at -= STOLEN_MS
    g.run(6)
    expect(a.stolen).toBeUndefined()
    expect(thief.auto).toBeNull()
    expect(Math.hypot(a.x - home.x, a.y - home.y)).toBeLessThan(0.01)
  })

  it('auta z pasażerem w środku nikt nie ukradnie, a kto wsiądzie w porę, ten spłoszy złodzieja', () => {
    const {g, p, thief, a} = rob()
    g.put(p, Math.floor(a.x), Math.floor(a.y))
    getIn(g.game, p, a)
    a.driver = null
    g.run(PICK_MS / 1000 + 0.6)
    expect(a.stolen).toBeUndefined()
    expect(a.alarm).toBeFalsy()
    expect(thief.auto).toBeNull()
    expect(g.refusal(thief, {t: 'ukradnij', auto: a.id})).toMatch(/siedzi/)
  })

  it('tej samej osoby nie da się okradać w kółko', () => {
    const {g, p, road} = rob()
    g.run(PICK_MS / 1000 + 0.6)
    const other = put(g, p.id, road)
    const second = g.join('drugi-zlodziej')
    g.put(second, Math.floor(other.x), Math.floor(other.y))
    expect(g.refusal(second, {t: 'ukradnij', auto: other.id})).toMatch(/dopiero co/)
  })

  it('kto wychodzi z gry w skradzionym aucie, ten je oddaje', () => {
    const {g, a, thief, home} = rob()
    g.run(PICK_MS / 1000 + 0.6)
    g.game.leave(thief.id)
    expect(thief.auto).toBeNull()
    expect(Math.hypot(a.x - home.x, a.y - home.y)).toBeLessThan(0.01)
    g.run(1.5)
    // Wylogowanie to nie ucieczka: mandat przychodzi pocztą
    expect(thief.stats.mandaty).toBe(1)
    expect(chasesOf(g.game).size).toBe(0)
  })
})

describe('policja', () => {
  it('ucieczka udaje się mniej więcej dwa razy na sto', () => {
    const random = sequence(5)
    let away = 0
    const n = 40_000
    for (let i = 0; i < n; i++) {
      const fate = drawFate(random)
      expect(fate.seconds).toBeGreaterThanOrEqual(30)
      expect(fate.seconds).toBeLessThanOrEqual(90)
      if (fate.escapes) away++
    }
    expect(ESCAPE_ODDS).toBe(0.02)
    expect(away / n).toBeGreaterThan(0.016)
    expect(away / n).toBeLessThan(0.024)
  })

  it('kto nie zwalnia, tego los spełnia się co do joty, w tysiącach pościgów', () => {
    const {g, p, road} = start()
    const a = put(g, p.id, road)
    seat(g, p, a)
    const wheel = fleetOf(g.game).wheels.get(a.id)!
    let away = 0
    const n = 1500
    for (let i = 0; i < n; i++) {
      p.money = 5000
      // Auto kręci się w kółko z pełną prędkością: radiowóz go nie zatrzyma, dopóki nie minie czas
      wheel.pace = 6
      wheel.at = g.game.time
      accuse(g.game, p, 'predkosc')
      const {fate} = chasesOf(g.game).get(p.id)!
      const before = p.stats.ucieczki ?? 0
      const from = g.now
      while (chasesOf(g.game).size) {
        g.now += 1000
        g.game.time = g.now
        // Pościg ma swój takt w każdej sekundzie
        for (let k = 0; k < 10; k++) {
          g.game.tick++
          stepPolice(g.game)
        }
      }
      const escaped = (p.stats.ucieczki ?? 0) > before
      expect(escaped).toBe(fate.escapes)
      expect(g.now - from).toBeGreaterThanOrEqual(29_000)
      expect(g.now - from).toBeLessThanOrEqual(107_000)
      if (escaped) away++
      g.sent.length = 0
      for (const id of fleetOf(g.game).trips.keys()) g.world.removeAuto(g.world.autos.get(id)!)
      fleetOf(g.game).trips.clear()
    }
    expect(away / n).toBeGreaterThan(0.008)
    expect(away / n).toBeLessThan(0.034)
  }, 60_000)

  it('mandat rośnie z majątkiem, ma sufit i nie schodzi poniżej zera', () => {
    expect(fineFor(['predkosc'], 0)).toBe(0)
    expect(fineFor(['predkosc'], -50)).toBe(0)
    expect(fineFor(['kradziez', 'ucieczka'], 80)).toBe(80)
    expect(fineFor(['predkosc'], 20_000)).toBeGreaterThan(fineFor(['predkosc'], 2000))
    expect(fineFor(['predkosc', 'kradziez', 'potracenie', 'ucieczka'], 1e9)).toBe(23_500)
    const {g, p} = start()
    p.money = 30
    accuse(g.game, p, 'potracenie')
    g.game.leave(p.id)
    g.run(1.5)
    expect(p.money).toBe(0)
  })

  it('odrobina ponad ograniczenie uchodzi, a pędzący przez miasto szybko zwraca uwagę', () => {
    expect(overLimit(4.2, 4)).toBe(0)
    expect(overLimit(7, 4)).toBeGreaterThan(2)
    expect(noticeOdds(1, true)).toBeGreaterThan(noticeOdds(0.2, true))
    expect(noticeOdds(0.5, true)).toBeGreaterThan(noticeOdds(0.5, false))
  })

  it('radiowóz nadjeżdża drogą i dogania stojącego', () => {
    const {g, p, road} = start()
    const a = put(g, p.id, road)
    seat(g, p, a)
    accuse(g.game, p, 'predkosc')
    expect(p.wanted).toMatchObject({crime: 'predkosc', cars: 1})
    const car = [...g.world.autos.values()].find(o => o.driver?.kind === 'policja')!
    expect(car.siren).toBe(true)
    expect(Math.hypot(car.x - p.x, car.y - p.y)).toBeGreaterThan(6)
    expect(g.run(25, () => p.wanted === null)).toBe(true)
    expect(Math.hypot(car.x - p.x, car.y - p.y)).toBeLessThan(2)
    expect(p.stats.mandaty).toBe(1)
    // Po robocie radiowóz odjeżdża i znika
    g.run(30)
    expect(g.world.autos.has(car.id)).toBe(false)
  })

  it('potrącony przechodzień z tła to potrącenie jak każde inne, a widzą je wszyscy w okolicy', () => {
    const {g, p, road} = start()
    const a = put(g, p.id, road)
    seat(g, p, a)
    const dom: [number, number, number] = [road.x, road.y, 0]
    g.do(p, {t: 'potracilem', dom, x: a.x, y: a.y})
    expect(p.wanted).toBeNull()
    fleetOf(g.game).wheels.get(a.id)!.pace = 5
    g.do(p, {t: 'potracilem', dom, x: a.x + 50, y: a.y})
    expect(p.wanted).toBeNull()
    g.do(p, {t: 'potracilem', dom, x: a.x, y: a.y})
    expect(p.wanted?.crime).toBe('potracenie')
    expect(g.events('efekt').map(e => e[1])).toContainEqual(expect.objectContaining({t: 'potracony', dom, player: p.id}))
  })

  it('radiowozy stają wokół ściganego, a nie jeden na drugim', () => {
    const {g, p, road} = start()
    const a = put(g, p.id, road)
    seat(g, p, a)
    accuse(g.game, p, 'kradziez')
    const chase = chasesOf(g.game).get(p.id)!
    chase.fate = {seconds: 90, escapes: false}
    // Zmierzona prędkość nie spada, więc nikt go nie zatrzyma
    g.run(45, () => {
      Object.assign(fleetOf(g.game).wheels.get(a.id)!, {pace: 3, at: g.game.time})
    })
    expect(chase.cars.length).toBeGreaterThan(2)
    for (const [i, one] of chase.cars.entries())
      for (const other of chase.cars.slice(i + 1)) expect(Math.hypot(one.x - other.x, one.y - other.y)).toBeGreaterThan(0.3)
  })

  it('po stłuczce jest chwila, żeby ruszyć, ale kto stoi, ten dostaje mandat', () => {
    const {g, p, road} = start()
    const a = put(g, p.id, road)
    seat(g, p, a)
    accuse(g.game, p, 'kradziez')
    const chase = chasesOf(g.game).get(p.id)!
    chase.fate = {seconds: 90, escapes: false}
    const wheel = fleetOf(g.game).wheels.get(a.id)!
    expect(g.run(60, () => chase.held >= 2)).toBe(true)
    // Rusza i pasek opada
    g.run(5, () => {
      wheel.pace = 4
      wheel.at = g.game.time
    })
    expect(chase.held).toBe(0)
    expect(p.wanted).not.toBeNull()
    // Staje i milknie, a serwer nie może dalej wierzyć w ostatnią prędkość
    expect(g.run(30, () => p.wanted === null)).toBe(true)
    expect(p.stats.mandaty).toBe(1)
  })

  it('zaparkowane auto nie dostaje mandatu za prędkość sprzed chwili', () => {
    const {g, p, road} = start()
    const a = put(g, p.id, road)
    seat(g, p, a)
    const wheel = fleetOf(g.game).wheels.get(a.id)!
    Object.assign(wheel, {over: 60, excess: 2, pace: 9})
    g.run(60)
    expect(p.wanted ?? null).toBeNull()
    expect(p.stats.mandaty ?? 0).toBe(0)
  })

  it('potrącenie: pieszy budzi się u siebie, a kierowca ma kłopot', () => {
    const {g, p, road} = start()
    const line = straight(g, road)
    const a = put(g, p.id, line.from)
    g.world.moveAuto(a, line.from.x + 0.5, line.from.y + 0.5)
    seat(g, p, a)
    const victim = g.join('pieszy')
    g.run(9)
    const at = {x: line.from.x + Math.cos(line.angle) * 0.5 + 0.5, y: line.from.y + Math.sin(line.angle) * 0.5 + 0.5}
    Object.assign(victim, at)
    const w = fleetOf(g.game).wheels.get(a.id)!
    w.stride = 5
    w.most = 6
    w.pace = 5
    steerAuto(g.game, p, at.x, at.y, line.angle, 5)
    expect(victim.stats.rozjechany).toBe(1)
    expect(p.wanted?.crime).toBe('potracenie')
  })

  it('za przejechanie kogoś pod ochroną nikt nie goni, bo nic się nie stało', () => {
    const {g, p, road} = start()
    const line = straight(g, road)
    const a = put(g, p.id, line.from)
    // Prosta zaczyna się na skrzyżowaniu, a na pasach nikt nie ginie
    g.world.moveAuto(a, line.from.x + Math.cos(line.angle) * 2 + 0.5, line.from.y + Math.sin(line.angle) * 2 + 0.5)
    const victim = g.join('pieszy')
    g.run(9)
    g.game.sessions.get(victim.id)!.safeUntil = g.game.time + 5000
    ;[victim.x, victim.y] = [a.x, a.y]
    hitPeople(g.game, a, a.x, a.y, 6, p)
    expect(victim.stats.rozjechany ?? 0).toBe(0)
    expect(p.wanted ?? null).toBeNull()
    g.game.sessions.get(victim.id)!.safeUntil = 0
    hitPeople(g.game, a, a.x, a.y, 6, p)
    expect(p.wanted?.crime).toBe('potracenie')
  })
})

describe('auta bez gracza', () => {
  it('trasa idzie po drogach, pole po polu', () => {
    const {g, road} = start()
    const other = [...g.world.towns.values()].find(t => {
      const path = Math.hypot(t.x - road.x, t.y - road.y) > 20 && driveRoute(g.world, road, t, 9000)
      return path && path.every(q => g.world.road(q.x, q.y))
    })
    expect(other).toBeDefined()
    const path = driveRoute(g.world, road, other!, 9000)!
    for (let i = 1; i < path.length; i++) {
      expect(Math.abs(path[i]!.x - path[i - 1]!.x) + Math.abs(path[i]!.y - path[i - 1]!.y)).toBe(1)
      expect(footing(g.world, path[i]!.x, path[i]!.y)).toBe('jedzie')
    }
  })

  it('gdy drogi nie ma, jedzie polem, ale nie przez wodę ani ściany', () => {
    const {g, road} = start()
    let checked = 0
    for (let i = 0; i < 12; i++) {
      const to = {x: road.x + Math.round(Math.cos(i) * 26), y: road.y + Math.round(Math.sin(i) * 26)}
      const path = driveRoute(g.world, road, to)
      if (!path) continue
      checked++
      for (const q of path) expect(footing(g.world, q.x, q.y)).toBe('jedzie')
    }
    expect(checked).toBeGreaterThan(5)
  })

  it('kurier dojeżdża, melduje się raz i znika', () => {
    const {g, road} = start()
    const ends = SIDES.length && [...g.world.towns.values()].filter(t => Math.hypot(t.x - road.x, t.y - road.y) < 9)[0]!
    const from = straight(g, road).from
    let done = 0
    const a = dispatchAuto(g.game, 'kurier', 'kurier', from, ends as Point, () => done++)!
    expect(a.driver).toEqual({kind: 'kurier'})
    expect(g.run(120, () => done > 0)).toBe(true)
    expect(clearWay(g.world, a, a)).toBe(true)
    g.run(40)
    expect(done).toBe(1)
    expect(g.world.autos.has(a.id)).toBe(false)
  })

  it('kurier objeżdża auto, które ktoś zostawił na jego pasie', () => {
    const {g, p, road} = start()
    const {from, angle, long} = straight(g, road)
    expect(long).toBeGreaterThan(9)
    const [c, n] = [Math.cos(angle), Math.sin(angle)]
    const at = (far: number): Point => ({x: from.x + Math.round(c * far), y: from.y + Math.round(n * far)})
    let done = 0
    const a = dispatchAuto(g.game, 'kurier', 'kurier', from, at(9), () => done++)!
    const spot = at(5)
    const stoi = put(g, p.id, spot)
    // Dokładnie na środku pasa kuriera, a nie tam, gdzie postawiłby je ktoś wychowany
    Object.assign(stoi, {x: spot.x + 0.5 - n * 0.138, y: spot.y + 0.5 + c * 0.138, angle})
    fleetOf(g.game).street.set(stoi.id, g.game.time + 1e9)
    let blisko = Infinity
    expect(
      g.run(60, () => {
        blisko = Math.min(blisko, Math.hypot(a.x - stoi.x, a.y - stoi.y))
        return done > 0
      })
    ).toBe(true)
    // Dwa auta obok siebie to jakieś 0.26 pola między środkami
    expect(blisko).toBeGreaterThan(0.26)
    expect(blisko).toBeLessThan(0.6)
  })

  it('zamówiona paczka przyjeżdża furgonetką, a nie pojawia się sama', () => {
    const {g, p, road} = start()
    const home = build(g, 'papowka', road, p.id)
    const shop = build(g, 'dyskont', {x: road.x + 6, y: road.y}, null)
    p.items.telefon = 1
    p.shops.push(shop.id)
    const id = g.do(p, {t: 'zamow', shop: shop.id, item: 'kawa', count: 1, to: home.id}).id!
    const d = g.world.deliveries.get(id)!
    const van = (): Auto | undefined => [...g.world.autos.values()].find(a => a.driver?.kind === 'kurier')
    expect(g.run(90, () => van() !== undefined)).toBe(true)
    expect(d.state).toBe('w-drodze')
    expect(Math.hypot(van()!.x - d.x, van()!.y - d.y)).toBeGreaterThan(8)
    // Dużo wcześniej niż minuta, po której paczka i tak trafiłaby pod drzwi
    expect(g.run(40, () => d.state === 'czeka')).toBe(true)
    expect(Math.hypot(van()!.x - d.x, van()!.y - d.y)).toBeLessThan(7)
    expect(g.run(40, () => van() === undefined)).toBe(true)
  })

  it('rozjechany w aucie nie jeździ potem w bagażniku następnego kierowcy', () => {
    const {g, p, road} = start()
    const a = put(g, p.id, road)
    seat(g, p, a)
    runOver(g.game, p, 0, 5)
    expect(p.auto).toBeNull()
    g.run(1)
    expect(fleetOf(g.game).crew.has(a.id)).toBe(false)
    expect(fleetOf(g.game).wheels.has(a.id)).toBe(false)
    const {x, y} = p
    const line = straight(g, road)
    g.world.moveAuto(a, line.from.x + 0.5, line.from.y + 0.5)
    a.angle = line.angle
    const next = g.join('następny')
    getIn(g.game, next, a)
    drive(g, next, a, 2, () => ({gas: 1}))
    expect(Math.hypot(next.x - line.from.x, next.y - line.from.y)).toBeGreaterThan(2)
    expect([p.x, p.y]).toEqual([x, y])
  })

  it('porzucone na środku ulicy ląduje na poboczu', () => {
    const {g, p, road} = start()
    const a = put(g, p.id, road)
    getIn(g.game, p, a)
    g.do(p, {t: 'wysiadz-auto'})
    expect(g.world.road(Math.floor(a.x), Math.floor(a.y))).not.toBe(0)
    fleetOf(g.game).street.set(a.id, 0)
    g.run(6)
    expect(g.world.road(Math.floor(a.x), Math.floor(a.y))).toBe(0)
    expect(footing(g.world, a.x, a.y)).toBe('jedzie')
  })
})

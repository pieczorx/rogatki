import {beforeEach, describe, expect, it} from 'vitest'
import {Store} from '../src/server/store.ts'
import type {Auto, Building, Player, Town} from '../src/server/types.ts'
import {fleetOf, own, parkingNear} from '../src/server/sim/auta.ts'
import {krokOf} from '../src/server/sim/pogoda.ts'
import {nearestRoad} from '../src/server/sim/trasa.ts'
import {GEAR_PRICE, RUN_SPEED} from '../src/shared/balance.ts'
import {AUTO_LIST, autoType} from '../src/shared/catalog/auta.ts'
import {BUILDING_LIST, BUILDINGS, type BuildingType, buildingType} from '../src/shared/catalog/buildings.ts'
import {SHELVES} from '../src/shared/catalog/rzeczy.ts'
import {type GearId, gearPace, GEARS} from '../src/shared/characters.ts'
import {distance, type Point, SIDES, DX, DY, tileKey} from '../src/shared/geo.ts'
import {carsAt, gearsAt, isDealer, marketDay, paceAt, resale, topAt, tradeIn, TRIAL_MS, TRIAL_REACH} from '../src/shared/jazda.ts'
import {OFF_ROAD, ROADS} from '../src/shared/drogi.ts'
import {plotAt} from '../src/shared/ziemia.ts'
import {DAY_MS} from '../src/shared/climate.ts'
import {cellsOf} from '../src/shared/obrys.ts'
import {PAINTS, SERVICES, VERDICTS} from '../src/shared/serwis.ts'
import {buyFirst, firstLine, TestGame} from './pomoc.ts'

const DEALERS = BUILDING_LIST.filter(b => isDealer(b.id))
const gearIds = Object.keys(GEARS) as GearId[]

let g: TestGame
let p: Player
let road: Point

beforeEach(() => {
  g = new TestGame()
  p = g.join('ala')
  p.money = 1e7
  p.level = 30
  const town = g.world.towns.get(g.world.spawnTown!)!
  road = nearestRoad(g.world, town, 12)!
  g.put(p, road.x, road.y)
})

/** Salon tuż przy graczu, na pierwszym wolnym polu */
function build(type: string, owner: number | null = null, margin?: number): Building {
  const {size} = buildingType(type)
  for (let r = 1; r < 9; r++) {
    for (let x = road.x - r; x <= road.x + r; x++) {
      for (let y = road.y - r; y <= road.y + r; y++) {
        const cells = Array.from({length: size * size}, (_, i) => [x + (i % size), y + Math.floor(i / size)] as const)
        if (!cells.every(([cx, cy]) => !g.world.road(cx, cy) && !g.world.blocked(cx, cy) && g.game.canStand(cx + 0.5, cy + 0.5))) continue
        const b: Building = {id: g.world.newId(), type, x, y, town: null, owner, stock: {}, staff: 0, ...(margin !== undefined && {margin})}
        g.world.addBuilding(b)
        const door = cells.flatMap(([cx, cy]) => SIDES.map(d => ({x: cx + DX[d], y: cy + DY[d]})))
        const at = door.find(q => !g.world.blocked(q.x, q.y) && g.game.canStand(q.x + 0.5, q.y + 0.5))!
        g.put(p, at.x, at.y)
        return b
      }
    }
  }
  throw new Error(`Nie ma gdzie postawić: ${type}`)
}

function park(type: string, owner = p.id): Auto {
  const spot = parkingNear(g.game, p.x, p.y, type)!
  const a: Auto = {id: g.world.newId(), type, color: '#fff', plate: 'TE ST 1', owner, ...spot, v: 0, fuel: 0.4, driver: null, siren: false}
  g.world.addAuto(a)
  own(fleetOf(g.game), a)
  return a
}

describe('co gdzie stoi', () => {
  it('każdy salon ma ofertę, a każdy pojazd ma salon', () => {
    for (const b of DEALERS) expect(carsAt(b.id).length + gearsAt(b.id).length, b.name).toBeGreaterThan(0)
    for (const id of gearIds) expect(DEALERS.filter(b => gearsAt(b.id).includes(id)).length, GEARS[id].name).toBeGreaterThan(0)
    expect(DEALERS.length).toBeGreaterThanOrEqual(18)
  })

  it('usługi mają swoje budynki, a farby się nie powtarzają', () => {
    for (const id of Object.keys(SERVICES)) expect(BUILDINGS.has(id), id).toBe(true)
    expect(new Set(PAINTS).size).toBe(PAINTS.length)
  })

  it('na kupowaniu i oddawaniu nikt nie zarobi', () => {
    for (const b of DEALERS)
      for (let day = 0; day < 40; day++)
        for (const a of carsAt(b.id, marketDay(7, day * DAY_MS))) {
          expect(a.price, `${b.name}: ${a.name}`).toBeGreaterThan(tradeIn(autoType(a.id)))
          expect(tradeIn(autoType(a.id))).toBeGreaterThan(resale(autoType(a.id)))
        }
  })

  it('giełda co dzień pokazuje co innego, ale przez cały dzień to samo', () => {
    const list = (time: number): string =>
      carsAt('gielda', marketDay(3, time))
        .map(a => `${a.id} ${a.price}`)
        .join()
    expect(list(DAY_MS * 100 + 5)).toBe(list(DAY_MS * 101 - 5))
    expect(new Set(Array.from({length: 10}, (_, i) => list(DAY_MS * i))).size).toBeGreaterThan(8)
  })

  it('na asfalcie auto za te same pieniądze jest szybsze niż jednoślad', () => {
    const asphalt = {road: true, ...ROADS[4]!}
    const best = (money: number): number =>
      Math.max(...AUTO_LIST.filter(a => a.price !== null && a.price <= money).map(a => topAt(a, asphalt)))
    for (const id of gearIds)
      if (!GEARS[id].snow) expect(RUN_SPEED * gearPace(id, asphalt), id).toBeLessThan(best(Math.max(1900, GEAR_PRICE[id])))
  })
})

describe('kupowanie', () => {
  it('na stacji pojazdów już nie ma, a w szopie są i od razu jadą', () => {
    const line = firstLine(g, p)
    const station = {...line.a}
    g.put(p, station.x, station.y)
    expect(g.refusal(p, {t: 'kup', shop: line.a.id, item: 'gear:rower', count: 1})).toBeTruthy()
    g.put(p, road.x, road.y)
    const shop = build('szopa')
    const {money} = p
    g.do(p, {t: 'kup', shop: shop.id, item: 'gear:rower', count: 1})
    expect(p.money).toBe(money - GEAR_PRICE.rower)
    expect([p.gears, p.gear]).toEqual([['rower'], 'rower'])
    expect(g.refusal(p, {t: 'kup', shop: shop.id, item: 'gear:rower', count: 1})).toMatch(/już masz/)
    expect(g.refusal(p, {t: 'kup', shop: shop.id, item: 'gear:motocykl', count: 1})).toMatch(/nie mają/)
  })

  it('poziom pilnuje drogich zabawek, a właściciel ma prowizję', () => {
    const boss = g.join('ola')
    const shop = build('jednoslady', boss.id, 0.1)
    p.level = 1
    expect(g.refusal(p, {t: 'kup', shop: shop.id, item: 'gear:motocykl', count: 1})).toMatch(/poziomu 9/)
    p.level = 9
    const [mine, theirs] = [p.money, boss.money]
    g.do(p, {t: 'kup', shop: shop.id, item: 'gear:motocykl', count: 1})
    expect(p.money).toBe(mine - GEAR_PRICE.motocykl * 1.1)
    expect(boss.money).toBe(theirs + GEAR_PRICE.motocykl * 0.1)
  })

  it('stare auto w rozliczeniu obniża cenę, a droższe od nowego oddaje resztę', () => {
    const shop = build('komis')
    const old = park('maluch')
    const car = carsAt('komis').at(-1)!
    const {money} = p
    const id = g.do(p, {t: 'kup-auto', shop: shop.id, type: car.id, color: '', trade: old.id}).id!
    expect(p.money).toBe(money - car.price + tradeIn(autoType('maluch')))
    expect(g.world.autos.has(old.id)).toBe(false)
    expect(g.world.autos.get(id)!.owner).toBe(p.id)

    const lux = park(AUTO_LIST.find(a => (a.price ?? 0) > 1e5)!.id)
    const before = p.money
    g.do(p, {t: 'kup-auto', shop: shop.id, type: 'maluch', color: '', trade: lux.id})
    expect(p.money).toBe(before + tradeIn(autoType(lux.type)) - 1900)
  })

  it('w rozliczeniu nie przejdzie cudze, dalekie ani kradzione', () => {
    const shop = build('komis')
    const ola = g.join('ola')
    const buy = (trade: number): string => g.refusal(p, {t: 'kup-auto', shop: shop.id, type: 'maluch', color: '', trade})
    expect(buy(park('maluch', ola.id).id)).toMatch(/nie twoje/)
    const far = park('maluch')
    g.world.moveAuto(far, far.x + 40, far.y)
    expect(buy(far.id)).toMatch(/przy salonie/)
    const hot = park('maluch')
    hot.stolen = {by: ola.id, at: g.now, x: hot.x, y: hot.y, angle: 0, fuel: 1}
    expect(buy(hot.id)).toMatch(/złodzieja/)
    expect(buy(123_456)).toMatch(/Nie ma takiego auta/)
  })
})

describe('jazda próbna', () => {
  it('auto wraca po minucie, a gracz stoi znowu pod salonem', () => {
    const shop = build('salon-sport')
    const door = {x: p.x, y: p.y}
    const type = carsAt('salon-sport').at(-1)!
    p.level = 1
    const {money} = p
    g.do(p, {t: 'probna', shop: shop.id, what: type.id})
    const a = g.world.autos.get(p.auto!)!
    expect(a).toMatchObject({owner: 0, type: type.id, driver: {kind: 'gracz', id: p.id}})
    expect(g.game.meOf(p).auto).toBe(a.id)
    g.run(TRIAL_MS / 1000 - 2)
    expect(p.auto).toBe(a.id)
    g.run(3)
    expect(p.auto).toBeNull()
    expect(g.world.autos.has(a.id)).toBe(false)
    expect([p.x, p.y, p.money]).toEqual([door.x, door.y, money])
    expect(g.do(p, {t: 'auta'}).autos).toEqual([])
  })

  it('za daleko od salonu próba się kończy, a wysiadka oddaje auto od razu', () => {
    const shop = build('komis')
    const door = {x: p.x, y: p.y}
    g.do(p, {t: 'probna', shop: shop.id, what: 'maluch'})
    const a = g.world.autos.get(p.auto!)!
    g.world.moveAuto(a, a.x + TRIAL_REACH + 5, a.y)
    g.game.carry(p, a.x, a.y)
    g.run(1)
    expect(distance(p.x, p.y, door.x, door.y)).toBeLessThan(0.01)
    g.run(5)
    g.do(p, {t: 'probna', shop: shop.id, what: 'maluch'})
    const b = p.auto!
    g.do(p, {t: 'wysiadz-auto'})
    g.run(1)
    expect(g.world.autos.has(b)).toBe(false)
    expect(g.refusal(p, {t: 'wsiadz-auto', auto: b})).toBeTruthy()
  })

  it('jednoślad z próby nie zostaje w garażu, choćby ktoś wyszedł z gry albo wszedł do wody', () => {
    const shop = build('jednoslady')
    g.do(p, {t: 'probna', shop: shop.id, what: 'gear:motocykl'})
    expect(p.gear).toBe('motocykl')
    g.game.leave(p.id)
    expect([p.gear, p.gears]).toEqual([null, []])
    g.game.enter(g.game.join('ala', {}))
    p.gears = ['rower']
    p.gear = 'rower'
    g.put(p, shop.x - 1, shop.y)
    g.run(5)
    g.do(p, {t: 'probna', shop: shop.id, what: 'gear:motocykl'})
    g.run(TRIAL_MS / 1000 + 1)
    // Po próbie wraca się na swoje
    expect([p.gear, p.gears]).toEqual(['rower', ['rower']])
  })

  it('dwie osoby próbują naraz, każda swoim, a pasażer nie zostaje z kluczykami', () => {
    const shop = build('salon-sport')
    const [type] = carsAt('salon-sport')
    const ola = g.join('ola')
    const [x, y] = [p.x, p.y]
    g.put(ola, Math.floor(x), Math.floor(y))
    g.do(p, {t: 'probna', shop: shop.id, what: type!.id})
    g.do(ola, {t: 'probna', shop: shop.id, what: type!.id})
    const [mine, hers] = [g.world.autos.get(p.auto!)!, g.world.autos.get(ola.auto!)!]
    expect(mine.id).not.toBe(hers.id)
    expect(distance(mine.x, mine.y, hers.x, hers.y)).toBeGreaterThan(0.3)
    // Koniec jednej próby nie rusza drugiej
    g.do(p, {t: 'wysiadz-auto'})
    g.run(1)
    expect([g.world.autos.has(mine.id), g.world.autos.has(hers.id), ola.auto]).toEqual([false, true, hers.id])

    p.friends = [ola.id]
    ola.friends = [p.id]
    g.game.carry(p, hers.x, hers.y)
    g.do(p, {t: 'wsiadz-auto', auto: hers.id})
    expect(p.auto).toBe(hers.id)
    g.do(ola, {t: 'wysiadz-auto'})
    g.run(1)
    expect([p.auto, ola.auto, g.world.autos.has(hers.id)]).toEqual([null, null, false])
    expect([p.stats.auta ?? 0, ola.stats.auta ?? 0]).toEqual([0, 0])
  })

  it('pociąg, zerwane łącze i restart serwera nie zostawiają pojazdu na stałe', () => {
    const store = new Store(':memory:')
    g = new TestGame(store)
    p = g.join('ala')
    p.money = 1e7
    p.level = 30
    const line = firstLine(g, p)
    const train = buyFirst(g, p, line)
    road = {x: line.a.x, y: line.a.y}
    const shop = build('jednoslady')
    g.do(p, {t: 'probna', shop: shop.id, what: 'gear:wespa'})
    g.put(p, line.a.x, line.a.y)
    g.do(p, {t: 'wsiadz', train: train.id})
    g.run(1)
    expect([p.gear, p.gears]).toEqual([null, []])
    g.do(p, {t: 'wysiadz'})
    expect(p.gear).toBeNull()

    // Drugi raz: serwer pada w trakcie próby, więc nikt nie zdążył niczego oddać
    g.put(p, shop.x - 1, shop.y)
    g.run(5)
    g.do(p, {t: 'probna', shop: shop.id, what: 'gear:wespa'})
    expect(p.gear).toBe('wespa')
    g.world.touch('gracz', p)
    g.world.save()
    const again = new TestGame(store).game.join('ala', {})
    expect([again.gear, again.gears]).toEqual([null, []])
    expect(again.auto).toBeNull()
  })

  it('start wyścigu kończy próbę, a na mecie nikt nie ląduje z powrotem pod salonem', () => {
    const line = firstLine(g, p)
    road = {x: line.a.x, y: line.a.y}
    const shop = build('jednoslady')
    for (const [tried, ...own] of [
      ['hulajnoga'],
      ['hulajnoga', 'rower'],
      ['hulajnoga-pro', 'rower'],
      ['hulajnoga-pro', 'hulajnoga']
    ] as GearId[][]) {
      p.gears = [...own]
      p.gear = own[0] ?? null
      g.put(p, shop.x - 1, shop.y)
      g.run(25)
      g.do(p, {t: 'probna', shop: shop.id, what: `gear:${tried}`})
      g.put(p, line.a.x, line.a.y + 1)
      g.do(p, {t: 'wyscig', to: line.b.id})
      g.run(1)
      // Na trasę jedzie się swoim albo biegnie; żadnej próby już nie ma
      expect(p.gear === null || own.includes(p.gear), `próba: ${tried}`).toBe(true)
      expect(p.gears).toEqual(own)
      const {x, y} = p
      g.run(TRIAL_MS / 1000 + 1)
      expect([p.x, p.y]).toEqual([x, y])
      g.do(p, {t: 'poddaj'})
    }
  })

  it('pociąg nie sadza z powrotem na własnym rowerze', () => {
    const line = firstLine(g, p)
    const train = buyFirst(g, p, line)
    road = {x: line.a.x, y: line.a.y}
    const shop = build('jednoslady')
    p.gears = ['rower']
    p.gear = 'rower'
    g.do(p, {t: 'probna', shop: shop.id, what: 'gear:wespa'})
    g.put(p, line.a.x, line.a.y)
    g.do(p, {t: 'wsiadz', train: train.id})
    g.run(1)
    expect([p.riding, p.gears]).toEqual([train.id, ['rower']])
    expect(p.gear).not.toBe('wespa')
  })

  it('salon nie da niczego, czego nie ma, ani komuś, kogo goni policja', () => {
    const shop = build('szopa')
    for (const what of ['maluch', 'gear:motocykl', 'gear:', 'gear:__proto__', '', 'constructor'])
      expect(g.refusal(p, {t: 'probna', shop: shop.id, what}), what).toMatch(/nie sprzedają/)
    p.wanted = {crime: 'predkosc', since: 0, cars: 1}
    expect(g.refusal(p, {t: 'probna', shop: shop.id, what: 'gear:rower'})).toMatch(/policją/)
  })
})

describe('usługi', () => {
  it('tuning maluje tylko swoimi farbami i tylko auto, które stoi obok', () => {
    const boss = g.join('ola')
    const shop = build('tuning', boss.id, 0.5)
    const a = park('maluch')
    expect(g.refusal(p, {t: 'serwis', shop: shop.id, auto: a.id, color: 'red'})).toMatch(/farby/)
    const [mine, theirs] = [p.money, boss.money]
    const price = SERVICES.tuning!.price(autoType('maluch'))
    g.do(p, {t: 'serwis', shop: shop.id, auto: a.id, color: PAINTS[3]!})
    expect(a.color).toBe(PAINTS[3])
    expect(p.money).toBe(mine - price - Math.round(price / 2))
    expect(boss.money).toBe(theirs + Math.round(price / 2))
    g.world.moveAuto(a, a.x + 30, a.y)
    expect(g.refusal(p, {t: 'serwis', shop: shop.id, auto: a.id, color: PAINTS[4]!})).toMatch(/obok/)
  })

  it('warsztat ściąga auto z daleka, diagnosta mówi, co myśli', () => {
    const a = park('maluch')
    g.world.moveAuto(a, a.x + 30, a.y)
    a.fuel = 0
    const shop = build('warsztat')
    g.do(p, {t: 'serwis', shop: shop.id, auto: a.id})
    expect(distance(a.x, a.y, shop.x, shop.y)).toBeLessThan(12)
    expect(a.fuel).toBeGreaterThan(0)
    const skp = build('skp')
    g.do(p, {t: 'serwis', shop: skp.id, auto: a.id})
    expect(g.events('dymek').some(e => VERDICTS.includes(e[1].text as string))).toBe(true)
    expect(g.refusal(p, {t: 'serwis', shop: build('szopa').id, auto: a.id})).toMatch(/nie naprawiają/)
  })
})

describe('gdzie najbliżej', () => {
  it('nowy gracz znajduje szopę w swojej wsi, a komis u sąsiadów, choć nikt tam jeszcze nie był', () => {
    const near = g.do(p, {t: 'najblizszy-salon'}).place!
    expect(near.type).toBe('szopa')
    expect(distance(near.x, near.y, p.x, p.y)).toBeLessThan(16)
    g.run(1)
    const car = g.do(p, {t: 'najblizszy-salon', what: 'maluch'}).place!
    expect(car.type).toBe('komis')
    expect(distance(car.x, car.y, p.x, p.y)).toBeLessThan(150)
    g.run(1)
    const phone = g.do(p, {t: 'najblizszy-salon', what: 'telefon'}).place!
    expect(SHELVES[phone.type]).toContain('telefon')
    expect(distance(phone.x, phone.y, p.x, p.y)).toBeLessThan(200)
    g.run(1)
    expect(g.refusal(p, {t: 'najblizszy-salon', what: 'nie-ma-takiego'})).toMatch(/nikt tego nie sprzedaje/)
  })
})

describe('gminne sklepy', () => {
  /** Dwa budynki na jednym polu */
  const clashes = (game: TestGame): string[] => {
    const seen = new Map<number, string>()
    const out: string[] = []
    for (const b of game.world.buildings.values())
      for (const c of cellsOf(buildingType(b.type), b.turn)) {
        const key = tileKey(b.x + c.x, b.y + c.y)
        if (seen.has(key)) out.push(`${seen.get(key)} i ${b.type}`)
        seen.set(key, b.type)
      }
    return out
  }

  it('w pierwszej wsi stoi kram i szopa, a rozmiary zgadzają się z katalogiem', () => {
    const home = g.world.towns.get(g.world.spawnTown!)!
    const types = [...g.world.townBuildings.get(home.id)!].map(id => g.world.buildings.get(id)!.type)
    expect(types).toContain('kram')
    expect(types).toContain('szopa')
    for (let dx = 0; dx < 2; dx++)
      for (let dy = 0; dy < 2; dy++)
        for (const [type, size] of g.world.gen.shopTypes({x: home.x + dx * 56, y: home.y + dy * 56}))
          if (BUILDINGS.has(type)) expect(buildingType(type).size, type).toBe(size)
    expect(clashes(g)).toEqual([])
  })

  /** Świat sprzed salonów: bez szopy i bez notatki, że gmina już coś dostawiła */
  function oldWorld(seed: number, prepare?: (old: TestGame) => void): {store: Store; home: number} {
    const store = new Store(':memory:')
    const old = new TestGame(store, seed)
    old.join('ala')
    for (const b of old.world.buildings.values()) if (b.type === 'szopa') old.world.removeBuilding(b)
    old.world.note('gminne', [])
    prepare?.(old)
    old.world.save()
    return {store, home: old.world.spawnTown!}
  }
  const sheds = (game: TestGame, town: number): Building[] =>
    [...game.world.townBuildings.get(town)!].map(id => game.world.buildings.get(id)!).filter(b => b.type === 'szopa')

  it('stary świat dostaje szopę raz, przy drodze, na niczyim i pustym', () => {
    for (const seed of [1, 2, 3, 4]) {
      const {store, home} = oldWorld(seed)
      const now = new TestGame(store, seed)
      const [shed, more] = sheds(now, home)
      expect(shed, `ziarno ${seed}`).toBeDefined()
      expect(more).toBeUndefined()
      expect(shed!.owner).toBeNull()
      expect(SIDES.some(d => now.world.road(shed!.x + DX[d], shed!.y + DY[d]) > 0)).toBe(true)
      expect(now.world.road(shed!.x, shed!.y)).toBe(0)
      expect(clashes(now)).toEqual([])
      now.world.save()
      const {size} = now.world.buildings

      // Drugi start niczego nie dokłada, nawet gdy szopa gdzieś zniknęła; wraca tylko tam, gdzie ktoś zaczyna
      expect(new TestGame(store, seed).world.buildings.size).toBe(size)
      const all = [...now.world.buildings.values()].filter(b => b.type === 'szopa')
      for (const b of all) now.world.removeBuilding(b)
      now.world.save()
      const again = new TestGame(store, seed)
      expect(sheds(again, home)).toHaveLength(1)
      expect(again.world.buildings.size).toBe(size - all.length + 1)
    }
  })

  const START: readonly string[] = ['kram', 'szopa', 'ciucholand']
  /** Czego brakuje najdalej 15 pól od rynku */
  const missing = (game: TestGame, t: Town): string[] =>
    START.filter(type => ![...game.world.buildings.values()].some(b => b.type === type && distance(b.x, b.y, t.x, t.y) <= 15))
  /** Zajmuje domami każde wolne pole przy drodze w granicach miejscowości, a potem resztę jej działek kupuje jedna osoba */
  function crowd(old: TestGame, owner: number, land: boolean): void {
    const w = old.world
    const t = w.towns.get(w.spawnTown!)!
    for (const b of w.buildings.values()) if (START.includes(b.type)) w.removeBuilding(b)
    for (let x = t.x - 20; x <= t.x + 20; x++)
      for (let y = t.y - 20; y <= t.y + 20; y++)
        if (w.townAt(x, y) === t && w.byRoad(x, y) && w.vacant(x, y))
          w.addBuilding({id: w.newId(), type: 'blaszak', x, y, town: t.id, owner: null, stock: {}, staff: 0, people: 0})
    if (land) for (const plot of t.plots) if (!w.parcel(plot)) w.setParcel({id: plot, owner, until: old.now + 1e9, price: null})
  }

  it('gdzie ktoś zaczyna, tam są kram, szopa i ciucholand, choćby wieś była zabudowana co do pola', () => {
    for (const seed of [1, 2, 3, 4, 5, 6]) {
      for (const land of [false, true]) {
        const {store, home} = oldWorld(seed, old => crowd(old, old.join('ala').id, land))
        const now = new TestGame(store, seed)
        const w = now.world
        const t = w.towns.get(home)!
        expect(missing(now, t), `ziarno ${seed}`).toEqual([])
        expect(clashes(now)).toEqual([])
        for (const b of w.buildings.values()) {
          if (!START.includes(b.type) || distance(b.x, b.y, t.x, t.y) > 15) continue
          expect(b.owner).toBeNull()
          expect(w.parcel(plotAt(b.x, b.y)), `ziarno ${seed}, ${b.type}`).toBeUndefined()
          expect(w.road(b.x, b.y) + w.rail(b.x, b.y)).toBe(0)
          expect(w.townAt(b.x, b.y)?.id).toBe(b.town)
        }
        w.save()
        expect(new TestGame(store, seed).world.buildings.size).toBe(w.buildings.size)

        // Bez wolnych działek następna osoba zaczyna w innej wsi, a tam gmina mogła mieć tylko komis
        const fresh = now.join('nowy')
        const start = w.towns.get(w.spawnTown!)!
        expect(start.id === home).toBe(!land)
        expect(distance(fresh.x, fresh.y, start.x, start.y)).toBeLessThan(15)
        expect(missing(now, start), `ziarno ${seed}, następna wieś`).toEqual([])
        expect(clashes(now)).toEqual([])
      }
    }
  })

  it('nie rusza niczego, co gracze mają: ani budynku, ani działki, ani auta', () => {
    const {store, home} = oldWorld(1)
    const free = sheds(new TestGame(store, 1), home)[0]!
    const row = (b: Building): string => `${b.id} ${b.type} ${b.x} ${b.y} ${b.owner}`
    // To samo miejsce zajęte działką, a potem autem: szopa idzie gdzie indziej
    for (const what of ['dzialka', 'auto', 'gracz'] as const) {
      const plot = plotAt(free.x, free.y)
      let before: string[] = []
      const {store: s} = oldWorld(1, old => {
        const boss = old.join('ola')
        const at = {x: free.x + 0.5, y: free.y + 0.5}
        if (what === 'dzialka') old.world.setParcel({id: plot, owner: boss.id, until: old.now + 1e9} as never)
        else if (what === 'gracz') Object.assign(boss, at)
        else {
          const id = old.world.newId()
          const rest = {color: '#fff', plate: 'A 1', angle: 0, v: 0, fuel: 1, driver: null, siren: false}
          old.world.addAuto({id, type: 'maluch', owner: boss.id, ...rest, ...at})
        }
        old.world.touch('gracz', boss)
        before = [...old.world.buildings.values()].map(row)
      })
      const now = new TestGame(s, 1)
      const [shed] = sheds(now, home)
      if (shed) expect([shed.x, shed.y], what).not.toEqual([free.x, free.y])
      if (shed && what === 'dzialka') expect(plotAt(shed.x, shed.y)).not.toBe(plot)
      const after = new Set([...now.world.buildings.values()].map(row))
      expect(before.filter(b => !after.has(b))).toEqual([])
    }
  })

  it('sklep, który gra pozna dopiero później, dostawia się przy pierwszym starcie z nim', () => {
    const store = new Store(':memory:')
    const first = new TestGame(store, 1)
    first.world.save()
    const home = first.world.spawnTown!
    const missing = g.world.gen.shopTypes(g.world.towns.get(home)!).find(([type]) => !BUILDINGS.has(type))
    if (!missing) return
    const all = BUILDINGS as Map<string, BuildingType>
    all.set(missing[0], {id: missing[0], name: missing[0], group: 'sklep', size: missing[1], price: 100, level: 1, joke: ''})
    try {
      const later = new TestGame(store, 1)
      const types = [...later.world.townBuildings.get(home)!].map(id => later.world.buildings.get(id)!.type)
      expect(types.filter(t => t === missing[0])).toHaveLength(1)
      expect(types.filter(t => t === 'szopa')).toHaveLength(1)
      expect(clashes(later)).toEqual([])
    } finally {
      all.delete(missing[0])
    }
  })
})

describe('prędkość', () => {
  it('serwer liczy ją osobno na drodze i na trawie', () => {
    p.gears = ['kolarka']
    p.gear = 'kolarka'
    const home = g.world.towns.get(g.world.spawnTown!)!
    /** Prosty kawałek: cały z drogą albo cały bez niej */
    const row = (paved: boolean): Point => {
      for (let y = home.y - 70; y < home.y + 70; y++) {
        let run = 0
        for (let x = home.x - 90; x < home.x + 90; x++) {
          const ok = g.game.canStand(x + 0.5, y + 0.5) && !g.game.canSwim(x + 0.5, y + 0.5) && g.world.road(x, y) > 0 === paved
          run = ok ? run + 1 : 0
          if (run >= 14) return {x: x - 13, y}
        }
      }
      throw new Error('Nie ma prostej')
    }
    const go = (paved: boolean, speed: number): number => {
      const from = row(paved)
      g.put(p, from.x, from.y)
      g.run(3)
      Object.assign(g.game.sessions.get(p.id)!, {stride: 0, strideAt: g.now})
      for (let i = 1; i <= 15; i++) {
        g.run(0.1)
        g.game.walk(p.id, from.x + 0.5 + (speed / 10) * i, p.y, true)
      }
      return p.x - from.x - 0.5
    }
    const at = row(true)
    // Śnieg zwalnia i serwer, i gracza, więc mierzymy razem z nim
    const tempo = (ride: number): number => RUN_SPEED * ride * krokOf(g.game, p, ride)
    const fast = tempo(gearPace('kolarka', paceAt(g.world, at.x + 0.5, at.y + 0.5)))
    expect(go(true, fast)).toBeCloseTo(fast * 1.5, 1)
    expect(go(false, fast)).toBeLessThan(fast * 1.35)
    const slow = tempo(gearPace('kolarka', {road: false, ...OFF_ROAD}))
    expect(go(false, slow)).toBeCloseTo(slow * 1.5, 1)
  })
})

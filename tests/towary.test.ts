import {describe, expect, it} from 'vitest'
import {ordersAt} from '../src/server/do/orders.ts'
import {exchangeCargo} from '../src/server/sim/ladunki.ts'
import {stationOf} from '../src/server/sim/passengers.ts'
import {sellFor, stocksUp} from '../src/server/sim/rynek.ts'
import {zasiegNaTragarzy} from '../src/server/sim/trasy.ts'
import type {Building, Player, Station, Train} from '../src/server/types.ts'
import {VEHICLE_LIST} from '../src/shared/catalog/vehicles.ts'
import {distance, type Point} from '../src/shared/geo.ts'
import {say} from '../src/shared/i18n/tlumacz.ts'
import {ORDER_SLOT_MS} from '../src/shared/orders.ts'
import {checkTrack, planTrack} from '../src/shared/rail.ts'
import type {Deposit} from '../src/shared/worldgen.ts'
import {buyFirst, firstLine, type Line, raise, TestGame} from './pomoc.ts'
import {ladunek} from './surowce-pomoc.ts'

const ALL = {tunnels: true}
const ring = (x: number, y: number, r: number): Point[] => {
  const out: Point[] = []
  for (let dx = -r; dx <= r; dx++)
    for (let dy = -r; dy <= r; dy++) if (Math.max(Math.abs(dx), Math.abs(dy)) >= r - 1) out.push({x: x + dx, y: y + dy})
  return out
}

describe('towary', () => {
  it('surowiec, którego nikt nie kupi, wpada do składu właściciela, jeśli ma w miejscowości choć jeden dom', () => {
    const g = new TestGame()
    const p = g.join('ala')
    const line = firstLine(g, p)
    const t = buyFirst(g, p, line)
    p.level = 5
    p.money = 50_000
    t.cars = [
      {type: 'drezyna'},
      {type: VEHICLE_LIST.find(v => v.class === 'towarowy')!.id, load: {goods: 'ruda', amount: 12}, from: line.a.id}
    ]
    g.do(p, {t: 'zatrudnij', train: t.id, stops: [line.a.id, line.b.id]})
    g.run(150)
    expect(p.depot.ruda).toBeUndefined()
    raise(g, p, 'papowka', line.to)
    expect(g.run(300, () => p.depot.ruda === 12)).toBe(true)
  })

  describe('opał i ziarno', () => {
    /** Tartak przy pierwszym przystanku i maszynista z wagonem, a w żadnej wsi ani jednego zakładu */
    function sawmill(): {g: TestGame; p: Player; line: Line; t: Train} {
      const g = new TestGame()
      const p = g.join('ala')
      const line = firstLine(g, p)
      const t = buyFirst(g, p, line)
      p.level = 9
      p.money = 50_000
      t.cars.push({type: VEHICLE_LIST.find(v => v.class === 'towarowy')!.id})
      put(g, 'wyrab', line.a)
      g.do(p, {t: 'zatrudnij', train: t.id, stops: [line.a.id, line.b.id]})
      return {g, p, line, t}
    }
    /** Budynek postawiony wprost przy przystanku, bez pytania o złoże i miejsce */
    const put = (g: TestGame, type: string, s: Station): Building => {
      const b: Building = {id: g.world.newId(), type, x: s.x + 2, y: s.y + 2, town: null, owner: null, stock: {}, staff: 1}
      g.world.addBuilding(b)
      zasiegNaTragarzy(g.game)
      return b
    }

    it('drewno z tartaku kupuje sąsiednia wieś, coraz taniej, a zlecenie na towar wisi co kilka minut', () => {
      const {g, p, line, t} = sawmill()
      const windows = new Map<number, boolean>()
      g.run(48 * 60, () => {
        if (g.game.tick % 300) return
        const slot = Math.floor(g.game.time / ORDER_SLOT_MS)
        const card = ordersAt(g.game, p, line.a).find(o => o.kind === 'towar')
        // Zaraz po odjeździe peron bywa pusty i wtedy tablica proponuje towar od okolicznych
        if (card) expect(say(card.task)).toContain(card.goods ? `kupi ${line.b.name}` : `Drewno kupi ${line.b.name}`)
        windows.set(slot, windows.get(slot) || card !== undefined)
      })
      expect([...windows.values()].filter(Boolean).length).toBeGreaterThanOrEqual(windows.size - 1)
      expect(p.stats.towary).toBeGreaterThan(100)
      expect(t.earned).toBeGreaterThan(100)
      expect(p.depot.drewno).toBeUndefined()

      const town = {town: line.b.town, x: line.b.x, y: line.b.y}
      const sell = (): number => sellFor(g.game, town, 'zboze', 40, 10)
      const [first, second] = [sell(), sell()]
      expect(first).toBeLessThan(400)
      expect(second).toBeLessThan(first)
      while (stocksUp(g.game, town, 'zboze')) sell()
      g.now += 10 * 60_000
      g.run(0.1)
      expect(stocksUp(g.game, town, 'zboze')).toBe(true)
      expect(stocksUp(g.game, town, 'ruda')).toBe(false)
    })

    it('zlecenie da się wziąć i zrobić od początku do końca', () => {
      const {g, p, line} = sawmill()
      g.run(120)
      g.put(p, line.a.x, line.a.y)
      const card = ordersAt(g.game, p, line.a).find(o => o.kind === 'towar')!
      g.do(p, {t: 'wez-zlecenie', station: line.a.id, id: card.id})
      const [order] = p.orders
      expect(g.run((order!.until - g.now) / 1000 - 1, () => !p.orders.length)).toBe(true)
      expect(p.stats.zlecenia).toBe(1)
    })

    it('gdy przy tych torach stoi zakład, wieś po drodze nie zabiera mu surowca, a wagon odwozi go do zakładu', () => {
      const {g, p, line, t} = sawmill()
      // Stolarnia przy pierwszym przystanku, więc jedyne, co mogłoby drewno kupić po drodze, to wieś przy drugim
      const plant = put(g, 'stolarnia', line.a)
      g.run(6)
      t.cars[1] = {type: t.cars[1]!.type, load: {goods: 'drewno', amount: 10}, from: line.a.id}
      expect(g.run(300, () => !ladunek(t).length)).toBe(true)
      expect(stationOf(g.game, t)).toBe(line.a)
      // Kto przywiózł drewno tam, skąd je wziął, ten niczego nie dostarczył
      expect(p.stats.towary).toBeUndefined()
      g.world.removeBuilding(plant)
      expect(g.run(400, () => t.earned > 0)).toBe(true)
    })

    it('kto prowadzi sam i ma we wsi dom, zwozi drewno do składu jak dotąd', () => {
      const {g, p, line, t} = sawmill()
      raise(g, p, 'papowka', line.to)
      const wagon = t.cars[1]!
      Object.assign(wagon, {load: {goods: 'drewno', amount: 10}, from: line.a.id})
      t.driver = null
      exchangeCargo(g.game, t, line.b, 10)
      expect(p.depot.drewno).toBe(10)
      Object.assign(wagon, {load: {goods: 'drewno', amount: 10}, from: line.a.id})
      t.driver = {kind: 'maszynista'} as Train['driver']
      const {money} = p
      exchangeCargo(g.game, t, line.b, 10)
      expect(p.depot.drewno).toBe(10)
      expect(p.money).toBeGreaterThan(money)
    })
  })

  it('materiał z dalekiej krainy pociąg sprzedaje, a gdy przy torach stanie magazyn, najpierw zbiera w nim zapas', () => {
    const g = new TestGame()
    const p = g.join('ala')
    const line = firstLine(g, p)
    const t = buyFirst(g, p, line)
    p.level = 5
    p.money = 50_000
    raise(g, p, 'papowka', line.to)
    const load = (): void => {
      t.cars = [
        {type: 'drezyna'},
        {type: VEHICLE_LIST.find(v => v.class === 'towarowy')!.id, load: {goods: 'marmur', amount: 12}, from: line.a.id}
      ]
    }
    load()
    g.do(p, {t: 'zatrudnij', train: t.id, stops: [line.a.id, line.b.id]})
    expect(g.run(300, () => !ladunek(t).length)).toBe(true)
    expect(p.depot.marmur).toBeUndefined()
    expect(p.stats.handel).toBe(12)
    const b: Building = {
      id: g.world.newId(),
      type: 'magazyn',
      x: line.b.x + 2,
      y: line.b.y + 2,
      town: null,
      owner: p.id,
      stock: {},
      staff: 0
    }
    g.world.addBuilding(b)
    g.do(p, {t: 'podlacz', id: b.id})
    load()
    expect(g.run(300, () => b.stock.marmur === 12)).toBe(true)
    expect(p.stats.handel).toBe(12)
  })

  it('drewno z tartaku jedzie do fabryki, a fabryka robi z niego meble', () => {
    const g = new TestGame()
    const p = g.join('ala')
    p.level = 30
    p.money = 10_000_000
    const town = g.world.towns.get(g.world.spawnTown!)!
    const wood = g.world.gen
      .depositsIn(town.x - 120, town.y - 120, town.x + 120, town.y + 120)
      .filter(d => d.resource === 'drewno' && distance(d.x, d.y, town.x, town.y) > 25)
      .sort((a, b) => distance(a.x, a.y, town.x, town.y) - distance(b.x, b.y, town.x, town.y))[0] as Deposit
    g.put(p, town.x, town.y)
    let factory: number | undefined
    for (const q of [...ring(town.x, town.y, 5), ...ring(town.x, town.y, 3), ...ring(town.x, town.y, 6)]) {
      const r = g.game.act(p.id, {t: 'budynek', type: 'stolarnia', x: q.x, y: q.y})
      if (r.ok) {
        factory = r.id
        break
      }
    }
    expect(factory).toBeDefined()
    g.put(p, wood.x, wood.y)
    const tartak = g.do(p, {t: 'budynek', type: 'wyrab', x: wood.x, y: wood.y}).id!

    const b = g.world.buildings.get(factory!)!
    let path: Point[] | null = null
    for (const from of ring(wood.x, wood.y, 4)) {
      for (const to of ring(b.x, b.y, 4).filter((_, i) => i % 5 === 0)) {
        const found = planTrack(g.world, 'rail', from, to, ALL)
        if (found && !checkTrack(g.world, 'rail', found, ALL).error) path = found
        if (path) break
      }
      if (path) break
    }
    expect(path).not.toBeNull()
    // Budować można tylko w pobliżu, więc długi tor powstaje z dwóch stron
    const half = path![Math.floor(path!.length / 2)]!
    g.put(p, half.x, half.y)
    g.do(p, {t: 'tor', layer: 'rail', path: path!.map(q => [q.x, q.y])})
    const place = (points: Point[]): number => {
      for (const q of points) {
        const r = g.game.act(p.id, {t: 'stacja', layer: 'rail', x: q.x, y: q.y})
        if (r.ok) return r.id!
      }
      throw new Error('brak miejsca na stację')
    }
    const mine = place(path!)
    const city = place([...path!].reverse())

    g.put(p, wood.x, wood.y)
    const lead = VEHICLE_LIST.find(v => v.class === 'lokomotywa' && v.traction !== 'elektryczny')!
    const wagon = VEHICLE_LIST.find(v => v.class === 'towarowy')!
    const id = g.do(p, {t: 'kup-pociag', vehicle: lead.id, station: mine}).id!
    g.do(p, {t: 'kup-wagon', train: id, vehicle: wagon.id})
    g.do(p, {t: 'zatrudnij', train: id, stops: [mine, city]})
    // Jeden klik w tartaku i jeden w stolarni, gdy tylko staną: tragarze znają już drogę na rampę i z rampy
    expect(g.run(600, () => [tartak, factory!].every(dom => !g.world.buildings.get(dom)!.budowa))).toBe(true)
    for (const dom of [tartak, factory!]) g.do(p, {t: 'podlacz', id: dom})
    expect(g.run(900, () => (p.stats.towary ?? 0) >= 10)).toBe(true)
    expect(g.world.trains.get(id)!.earned).toBeGreaterThan(0)
    // Obsada bierze się z mieszkańców, więc wystarczy poczekać na pierwszą meblościankę
    expect(g.run(300, () => (g.world.stations.get(city)!.cargo.meble ?? 0) >= 1)).toBe(true)
    expect(b.stock.drewno ?? 0).toBeLessThan(120)
  })
})

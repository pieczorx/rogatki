import {describe, expect, it} from 'vitest'
import {VEHICLE_LIST} from '../src/shared/catalog/vehicles.ts'
import {distance, type Point} from '../src/shared/geo.ts'
import {checkTrack, planTrack} from '../src/shared/rail.ts'
import type {Deposit} from '../src/shared/worldgen.ts'
import {buyFirst, firstLine, raise, TestGame} from './pomoc.ts'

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
      {type: VEHICLE_LIST.find(v => v.class === 'towarowy')!.id, load: {goods: 'wegiel', amount: 12}, from: line.a.id}
    ]
    g.do(p, {t: 'zatrudnij', train: t.id, stops: [line.a.id, line.b.id]})
    g.run(150)
    expect(p.depot.wegiel).toBeUndefined()
    raise(g, p, 'papowka', line.to)
    expect(g.run(300, () => p.depot.wegiel === 12)).toBe(true)
  })

  it('materiał z dalekiej krainy pociąg sprzedaje, a po przestawieniu zwozi do składu', () => {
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
    expect(g.run(300, () => !t.cars[1]!.load)).toBe(true)
    expect(p.depot.marmur).toBeUndefined()
    expect(p.stats.handel).toBe(12)
    g.do(p, {t: 'sklad-z-kolei', on: true})
    load()
    expect(g.run(300, () => p.depot.marmur === 12)).toBe(true)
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
    g.do(p, {t: 'budynek', type: 'wyrab', x: wood.x, y: wood.y})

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
    expect(g.run(900, () => (p.stats.towary ?? 0) >= 10)).toBe(true)
    expect(g.world.trains.get(id)!.earned).toBeGreaterThan(0)
    // Obsada bierze się z mieszkańców, więc wystarczy poczekać na pierwszą meblościankę
    expect(g.run(300, () => (g.world.stations.get(city)!.cargo.meble ?? 0) >= 1)).toBe(true)
    expect(b.stock.drewno ?? 0).toBeLessThan(120)
  })
})

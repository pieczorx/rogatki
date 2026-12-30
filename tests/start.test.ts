import {describe, expect, it} from 'vitest'
import {wolnePary} from '../src/server/do/start.ts'
import {shownLine} from '../src/server/do/pierwsza.ts'
import {Store} from '../src/server/store.ts'
import type {Player} from '../src/server/types.ts'
import {START_SHOPS} from '../src/shared/worldgen.ts'
import {distance, type Point} from '../src/shared/geo.ts'
import {GOALS} from '../src/shared/goals.ts'
import {plotAt} from '../src/shared/ziemia.ts'
import {TestGame} from './pomoc.ts'

const wies = (p: Player): Point => ({x: p.start!.a[0], y: p.start!.a[1]})
const obie = (p: Player): Point[] => [wies(p), {x: p.start!.b[0], y: p.start!.b[1]}]
const daleko = (a: Point, b: Point): number => distance(a.x, a.y, b.x, b.y)

/** Najmniejsza odległość między wsiami dwóch różnych osób */
function najblizej(people: readonly Player[]): number {
  let min = Infinity
  for (const [i, p] of people.entries())
    for (const q of people.slice(i + 1)) for (const a of obie(p)) for (const b of obie(q)) min = Math.min(min, daleko(a, b))
  return min
}

describe('każdy zaczyna u siebie', () => {
  it.each([1, 7, 2026])(
    'dziesięć osób naraz dostaje dwadzieścia różnych wsi i dziesięć osobnych planów, ziarno %i',
    seed => {
      const g = new TestGame(new Store(':memory:'), seed)
      const people = Array.from({length: 10}, (_, i) => g.join(`nowy ${i}`))
      expect(new Set(people.flatMap(p => obie(p).map(q => `${q.x},${q.y}`))).size).toBe(20)
      expect(najblizej(people)).toBeGreaterThanOrEqual(40)
      for (const p of people) {
        expect(daleko(p, wies(p)), 'stoi w swojej wsi').toBeLessThan(15)
        const [a, b] = obie(p) as [Point, Point]
        expect(daleko(a, b)).toBeGreaterThanOrEqual(48)
        expect(daleko(a, b)).toBeLessThanOrEqual(92)
        const shops = [...g.world.buildings.values()].filter(s => daleko(s, a) <= 15).map(s => s.type)
        expect(shops).toEqual(expect.arrayContaining([...START_SHOPS]))
        // Do najbliższego sąsiada idzie się minutę, a nie pół godziny
        const sasiad = Math.min(...people.filter(q => q !== p).map(q => daleko(wies(q), a)))
        expect(sasiad).toBeLessThan(230)
      }
      g.run(40)
      for (const p of people) g.game.bump(p, 'znaleziska', GOALS[0]!.count)
      g.run(5)
      const plans = people.map(p => shownLine(p)!)
      for (const [i, t] of plans.entries()) {
        expect(t, `plan ${i}`).toBeTruthy()
        const towns = obie(people[i]!).map(q => g.world.townAt(q.x, q.y)!.name)
        expect([t.a.town, t.b.town].toSorted(), `plan ${i}`).toEqual(towns.toSorted())
      }
      const tiles = plans.flatMap(t => t.path.map(([x, y]) => `${x},${y}`))
      expect(new Set(tiles).size, 'nikt nie wchodzi nikomu w tory').toBe(tiles.length)
    },
    60_000
  )

  it('sto osób naraz też, i żadna nie zatrzymuje gry', () => {
    const g = new TestGame(new Store(':memory:'), 2026)
    const czasy: number[] = []
    const people = Array.from({length: 100}, (_, i) => {
      const od = performance.now()
      const p = g.join(`nowy ${i}`)
      czasy.push(performance.now() - od)
      return p
    })
    if (process.env.GADAJ) console.log('CZASY', czasy.map(c => c.toFixed(0)).join(' '))
    expect(new Set(people.flatMap(p => obie(p).map(q => `${q.x},${q.y}`))).size).toBe(200)
    expect(najblizej(people)).toBeGreaterThanOrEqual(40)
    const srodek = wies(people[0]!)
    if (process.env.GADAJ) console.log('DALEKO', people.map(p => daleko(wies(p), srodek).toFixed(0)).join(' '))
    expect(Math.max(...people.map(p => daleko(wies(p), srodek)))).toBeLessThan(2000)
    expect(czasy.toSorted((a, b) => a - b)[50]).toBeLessThan(80)
  }, 60_000)

  it('na świecie, na którym ktoś już gospodaruje, nowa osoba zaczyna obok, a nie na jego ziemi', () => {
    const g = new TestGame(new Store(':memory:'), 7)
    const ala = g.join('ala')
    ala.money = 1e9
    ala.level = 30
    const {x, y} = wies(ala)
    // Wielkie miasto dookoła pierwszej wsi: działki co kilka pól na sto pól w każdą stronę
    const moje: Point[] = []
    for (let dx = -100; dx <= 100; dx += 12)
      for (let dy = -100; dy <= 100; dy += 12) {
        const id = plotAt(x + dx, y + dy)
        if (g.world.parcels.has(id)) continue
        g.world.setParcel({id, owner: ala.id, until: g.now + 1e9, price: 100})
        moje.push({x: x + dx, y: y + dy})
      }
    g.now += 5000
    g.run(1)
    const ola = g.join('ola')
    for (const q of obie(ola)) expect(Math.min(...moje.map(m => daleko(m, q)))).toBeGreaterThan(30)
    expect(daleko(wies(ola), wies(ala))).toBeLessThan(400)
  }, 30_000)

  it('kto przychodzi od znajomego, zaczyna blisko niego, ale na swoich dwóch wsiach', () => {
    const g = new TestGame(new Store(':memory:'), 2026)
    const ala = g.join('ala')
    const [far] = g.world.gen.villagesIn(1400, 1400, 1700, 1700)
    const para = wolnePary(g.game, far!).next().value!
    ala.start = {a: [para.a.x, para.a.y], b: [para.b.x, para.b.y], at: g.now}
    // Spis zajętych miejsc odświeża się co parę sekund
    g.now += 5000
    g.run(0.1)
    const spawn = g.world.spawnTown
    const ola = g.game.join('ola', {name: 'ola', look: null, od: ala.id} as never)
    expect(daleko(wies(ola), wies(ala))).toBeLessThan(260)
    expect(najblizej([ala, ola])).toBeGreaterThanOrEqual(40)
    // Obcy, którzy wejdą po niej, nie lecą za nią na drugi koniec świata
    expect(g.world.spawnTown).toBe(spawn)
    expect(daleko(wies(g.join('ela')), wies(ala))).toBeGreaterThan(1000)
    // Zły numer znajomego niczego nie psuje
    for (const od of [-5, 1e9, 'ala', null, {}]) expect(g.game.join(`x${String(od)}`, {od} as never).start).toBeTruthy()
  }, 30_000)

  it('miejsce zostaje po restarcie, a po dobie bez budowania wraca do puli', () => {
    const store = new Store(':memory:')
    const g = new TestGame(store, 2026)
    const ala = g.join('ala')
    const miejsce = wies(ala)
    g.game.leave(ala.id)
    g.world.save()
    const h = new TestGame(store, 2026)
    h.now = g.now
    expect(wies(h.join('ola'))).not.toEqual(miejsce)
    expect(wies(h.join('ala'))).toEqual(miejsce)
    const pozniej = new TestGame(store, 2026)
    pozniej.now = g.now + 2 * 86_400_000
    pozniej.run(1)
    expect(wies(pozniej.join('ela'))).toEqual(miejsce)
  }, 30_000)
})

import {say} from '../src/shared/i18n/tlumacz.ts'
import {describe, expect, it} from 'vitest'
import {COBBLES} from '../src/shared/drogi.ts'
import {VILLAGE_HOMES} from '../src/shared/catalog/budynki/chaty.ts'
import {details} from '../src/server/do/town.ts'
import {moveIn, paceOf, stepTowns, sumsOf, welcomeArrivals} from '../src/server/sim/towns.ts'
import type {Town} from '../src/server/types.ts'
import {SETTLE_SHARE, townRank, WALK_TOWN} from '../src/shared/balance.ts'
import {raise, TestGame} from './pomoc.ts'

function start(): {g: TestGame; t: Town} {
  const g = new TestGame()
  g.join('ala')
  return {g, t: g.world.towns.get(g.world.spawnTown!)!}
}

/** Tyle minut miejscowość żyje sama, a co sekundę przyjeżdża do niej tylu ludzi */
function live(g: TestGame, t: Town, minutes: number, arrivals: number): number {
  const before = t.population
  for (let i = 0; i < minutes * 60; i++) {
    if (arrivals) welcomeArrivals(g.game, t, arrivals)
    stepTowns(g.game, 1)
  }
  return t.population - before
}

const tenants = (g: TestGame, t: Town): number =>
  [...g.world.townBuildings.get(t.id)!].reduce((sum, id) => sum + (g.world.buildings.get(id)!.people ?? 0), 0)

describe('ludność', () => {
  it('nowy świat to same wsie i przysiółki z chat z papy', () => {
    const {g} = start()
    expect(g.world.towns.size).toBeGreaterThan(1)
    for (const t of g.world.towns.values()) {
      expect(townRank(t.population)).toBeLessThanOrEqual(1)
      expect(tenants(g, t)).toBe(t.population)
    }
    // Do tego gminne sklepy: bez nich nikt nie kupiłby pierwszego auta ani telefonu
    const shops = ['kram', 'szopa', 'ciucholand', 'komis', 'dystrybutor-prl', 'elektronika']
    for (const b of g.world.buildings.values()) expect([...VILLAGE_HOMES, ...shops]).toContain(b.type)
  })

  it('nic nie buduje się samo, choćby ludzie walili drzwiami i oknami', () => {
    const {g, t} = start()
    const roads = (): string => {
      let out = ''
      for (let x = t.x - 40; x <= t.x + 40; x++) for (let y = t.y - 40; y <= t.y + 40; y++) out += g.world.road(x, y) ? '1' : '0'
      return out
    }
    const [houses, plots, before] = [g.world.buildings.size, t.plots.length, roads()]
    live(g, t, 60, 3)
    expect(g.world.buildings.size).toBe(houses)
    expect(t.plots.length).toBe(plots)
    expect(roads()).toBe(before)
    expect(t.population).toBe(sumsOf(g.game, t).housing)
    expect(tenants(g, t)).toBe(t.population)
  })

  it('co czwarty przyjezdny zostaje, dopóki jest gdzie mieszkać, a potem już nikt', () => {
    const {g, t} = start()
    const p = g.join('ola')
    for (let i = 0; i < 4; i++) raise(g, p, 'blok', t)
    moveIn(g.game, t, WALK_TOWN)
    // Do tak dużej wsi nikt już nie przychodzi piechotą
    expect(live(g, t, 5, 0)).toBe(0)
    const stayed = live(g, t, 2, 1)
    expect(stayed).toBeGreaterThanOrEqual(Math.floor(120 * SETTLE_SHARE) - 1)
    expect(stayed).toBeLessThanOrEqual(120 * SETTLE_SHARE * 1.2)
    live(g, t, 60, 2)
    expect(t.population).toBe(sumsOf(g.game, t).housing)
    expect(paceOf(g.game, t)).toBe(0)
  })

  it('do małej wsi ludzie przychodzą też piechotą i najpierw zajmują domy graczy', () => {
    const {g, t} = start()
    const p = g.join('ola')
    const home = raise(g, p, 'papowka', t)
    expect(home.people).toBe(0)
    const before = t.population
    live(g, t, 1.5, 0)
    expect(home.people).toBeGreaterThan(1)
    const mine = [...g.world.estates.get(p.id)!].map(id => g.world.buildings.get(id)!)
    // Z ziemią mogła przyjść też chata gminy, w której mieszka już pięć osób, albo sklep, w którym nie mieszka nikt
    const homes = mine.filter(b => b.people !== undefined)
    expect(homes.reduce((sum, b) => sum + b.people! - (b === home ? 0 : 5), 0)).toBe(t.population - before)
  })

  it('po rozbiórce lokatorzy idą tam, gdzie jest miejsce, a reszta wyjeżdża', () => {
    const {g, t} = start()
    const p = g.join('ola')
    const [one, two] = [raise(g, p, 'blok', t), raise(g, p, 'papowka', t)]
    moveIn(g.game, t, sumsOf(g.game, t).housing)
    expect(one.people).toBe(120)
    g.put(p, one.x, one.y - 1)
    g.do(p, {t: 'zburz-budynek', id: one.id})
    expect(two.people).toBe(6)
    expect(t.population).toBe(sumsOf(g.game, t).housing)
    expect(tenants(g, t)).toBe(t.population)
  })

  it('o nowej randze słychać na miejscu tylko raz', () => {
    const {g, t} = start()
    const p = g.join('ola')
    raise(g, p, 'blok', t)
    raise(g, p, 'blok', t)
    moveIn(g.game, t, 149 - t.population)
    live(g, t, 3, 2)
    expect(townRank(t.population)).toBe(2)
    const heard = g.events('dymek').filter(([, toast]) => say(toast.text) === `${t.name}: to już miasteczko`)
    expect(heard.length).toBe(g.game.sessions.size)
  })

  it('usługi cieszą, ale nie w nieskończoność', () => {
    const {g, t} = start()
    for (let i = 0; i < 60; i++)
      g.world.addBuilding({id: g.world.newId(), type: 'park', x: 5000 + i * 3, y: 5000, town: t.id, owner: 1, stock: {}, staff: 0})
    const {mood} = details(g.game, t.id)
    expect(mood).toBeGreaterThan(1)
    expect(mood).toBeLessThanOrEqual(1.5)
  })

  it('panel liczy obsadzone miejsca pracy, a nie ułamek', () => {
    const {g, t} = start()
    g.world.addBuilding({id: g.world.newId(), type: 'huta', x: 5000, y: 5000, town: t.id, owner: 1, stock: {}, staff: 0})
    const {jobs} = sumsOf(g.game, t)
    t.commuters = jobs * 2
    expect(details(g.game, t.id).staff).toBe(jobs)
    t.commuters = 0
    t.population = 10
    expect(details(g.game, t.id).staff).toBe(5)
  })
})

describe('burmistrz', () => {
  it('rządzi ten, kto ma w miejscowości najwięcej, i tylko ta osoba zmienia nazwę', () => {
    const {g, t} = start()
    const [ola, olek] = [g.join('ola'), g.join('olek')]
    // Gminny sklep przechodzi razem z działką i sam wystarczyłby na urząd, a tu mają się liczyć tylko domy
    for (const b of [...g.world.townBuildings.get(t.id)!].map(id => g.world.buildings.get(id)!))
      if (!VILLAGE_HOMES.includes(b.type)) g.world.removeBuilding(b)
    expect(t.owner).toBeNull()
    raise(g, ola, 'papowka', t)
    // Jedna chata to jeszcze nie urząd
    expect(t.owner).toBeNull()
    raise(g, ola, 'kamienica', t)
    expect(t.owner).toBe(ola.id)
    expect(ola.stats.miasta).toBe(1)
    expect(g.refusal(olek, {t: 'nazwij-miasto', town: t.id, name: 'Olkowo', price: 1e6})).toMatch(/burmistrz/)
    raise(g, olek, 'blok', t)
    expect(t.owner).toBe(olek.id)
    olek.money = 1e6
    g.do(olek, {t: 'nazwij-miasto', town: t.id, name: 'Olkowo', price: 1e6})
    expect(t.name).toBe('Olkowo')
    expect(details(g.game, t.id).shares.map(s => s.id)).toEqual([olek.id, ola.id])
  })

  it('własną osadę zakłada się z dala od wsi, a domy stawia już samemu', () => {
    const {g} = start()
    const p = g.join('ola')
    p.level = 5
    p.money = 50_000
    const houses = g.world.buildings.size
    let id: number | undefined
    for (let i = 0; i < 4000 && id === undefined; i++) {
      const [x, y] = [(i % 80) * 4 - 160, Math.floor(i / 80) * 6 - 150]
      g.put(p, x, y)
      const r = g.game.act(p.id, {t: 'zaloz-miasto', x, y, name: 'Rogatkowo'})
      if (r.ok) id = r.id
    }
    const town = g.world.towns.get(id!)!
    expect(town).toMatchObject({name: 'Rogatkowo', owner: p.id, population: 0})
    // Rynek jest brukowany od środka po końce ramion, a nie polny
    expect([0, 1, 2].map(i => g.world.surface(town.x + i, town.y))).toEqual([COBBLES, COBBLES, COBBLES])
    expect([...g.world.buildings.values()].filter(b => b.town === town.id)).toHaveLength(0)
    expect(g.world.parcel(g.world.land.get(p.id)!.values().next().value!)?.owner).toBe(p.id)
    expect(g.world.buildings.size).toBeGreaterThanOrEqual(houses)
    const home = raise(g, p, 'papowka', town)
    expect(home.town).toBe(town.id)
    g.run(60)
    expect(home.people).toBeGreaterThan(0)
  })
})

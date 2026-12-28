import {describe, expect, it} from 'vitest'
import {buildingType} from '../src/shared/catalog/buildings.ts'
import {VILLAGE_HOMES} from '../src/shared/catalog/budynki/chaty.ts'
import {DX, DY, hasDir, opposite, SIDES, tileKey} from '../src/shared/geo.ts'
import {details} from '../src/server/do/town.ts'
import {growHouse, paceOf, stepTowns, sumsOf, welcomeArrivals} from '../src/server/sim/towns.ts'
import type {Building, Town} from '../src/server/types.ts'
import {World} from '../src/server/world.ts'
import {GROWTH, townRank} from '../src/shared/balance.ts'
import {TestGame} from './pomoc.ts'

/** Miasto, do którego ludzie walą drzwiami i oknami, aż dojdzie do podanej liczby mieszkańców */
function fill(g: TestGame, t: Town, people: number, each?: () => void): void {
  for (let i = 0; i < 3000 && t.population < people; i++) {
    t.population = Math.min(people, Math.max(t.population, sumsOf(g.game, t).housing * 0.95))
    if (!growHouse(g.game, t)) return
    each?.()
  }
}

const buildingsOf = (g: TestGame, t: Town): Building[] => [...g.world.townBuildings.get(t.id)!].map(id => g.world.buildings.get(id)!)
const count = (g: TestGame, t: Town, type: string): number => buildingsOf(g, t).filter(b => b.type === type).length

function start(): {g: TestGame; t: Town} {
  const g = new TestGame()
  const p = g.join('ala')
  g.put(p, 0, 0)
  return {g, t: [...g.world.towns.values()][0]!}
}

/** Tyle minut miasto żyje samo, a co sekundę dojeżdża do niego podany ułamek mieszkańców */
function live(g: TestGame, t: Town, minutes: number, arrivals: number): number {
  const before = t.population
  for (let i = 0; i < minutes * 60; i++) {
    if (arrivals) welcomeArrivals(g.game, t, t.population * arrivals)
    stepTowns(g.game, 1)
  }
  return t.population - before
}

describe('tempo wzrostu', () => {
  it('nowy świat to same wsie i przysiółki, bez jednego bloku', () => {
    const {g} = start()
    expect(g.world.towns.size).toBeGreaterThan(1)
    for (const t of g.world.towns.values()) expect(townRank(t.population)).toBeLessThanOrEqual(1)
    for (const b of g.world.buildings.values()) expect(VILLAGE_HOMES).toContain(b.type)
  })

  it('bez przyjezdnych nie przybywa nikt, choćby stały puste domy', () => {
    const {g, t} = start()
    for (const people of [t.population, 3000]) {
      fill(g, t, people)
      expect(live(g, t, 30, 0)).toBe(0)
    }
  })

  it('miasto rośnie równo, a nie lawiną: tempo nie zależy od wielkości', () => {
    const {g, t} = start()
    const gains = [100, 1000, 4000].map(people => {
      fill(g, t, people)
      t.commuters = people * 2
      return live(g, t, 10, 0.02)
    })
    for (const gain of gains) {
      expect(gain).toBeGreaterThan(GROWTH * 10 * 0.95)
      expect(gain).toBeLessThan(GROWTH * 10 * 2.5)
    }
    expect(Math.max(...gains) / Math.min(...gains)).toBeLessThan(1.8)
  })

  it('ten sam pociąg znaczy dla wsi dużo, a dla miasta mało', () => {
    const {g, t} = start()
    t.commuters = 20
    const village = paceOf(g.game, t)
    fill(g, t, 2000)
    t.commuters = 20
    expect(paceOf(g.game, t)).toBeLessThan(village / 10)
  })

  it('o nowej randze słychać na miejscu tylko raz', () => {
    const {g, t} = start()
    fill(g, t, 149.5)
    t.commuters = 1000
    live(g, t, 3, 0)
    expect(townRank(t.population)).toBe(2)
    expect(g.events('dymek').filter(([, toast]) => toast.text === `${t.name}: to już miasteczko`)).toHaveLength(1)
  })
})

describe('rozrost miasta', () => {
  it('od wsi do metropolii: najpierw domy, potem kamienice, bloki i wieżowce', () => {
    const {g, t} = start()
    fill(g, t, 60)
    expect(count(g, t, 'blok') + count(g, t, 'wiezowiec')).toBe(0)
    fill(g, t, 145)
    expect(t.population).toBe(145)
    expect(count(g, t, 'kamienica')).toBe(0)
    fill(g, t, 400)
    expect(count(g, t, 'kamienica')).toBeGreaterThan(2)
    expect(count(g, t, 'wiezowiec')).toBe(0)
    fill(g, t, 1500)
    expect(count(g, t, 'blok')).toBeGreaterThan(1)
    fill(g, t, 8000)
    expect(t.population).toBe(8000)
    expect(count(g, t, 'wiezowiec')).toBeGreaterThan(2)
    expect(count(g, t, 'skwer') + count(g, t, 'sklepik')).toBeGreaterThan(2)
    const far = (type: string): number => {
      const list = buildingsOf(g, t).filter(b => b.type === type)
      return list.reduce((sum, b) => sum + Math.hypot(b.x - t.x, b.y - t.y), 0) / list.length
    }
    expect(far('wiezowiec')).toBeLessThan(far('kamienica'))
  })

  it('nic na nic nie wchodzi, wszystko stoi na działkach miasta, a ulice są połączone w obie strony', () => {
    const {g, t} = start()
    const w = g.world
    /** Dwie jezdnie obok siebie; kilka takich miejsc zostawia już sam generator dróg */
    const wide = (): number => {
      let n = 0
      for (let x = t.x - 40; x <= t.x + 40; x++)
        for (let y = t.y - 40; y <= t.y + 40; y++) if (w.road(x, y) && w.road(x + 1, y) && w.road(x, y + 1) && w.road(x + 1, y + 1)) n++
      return n
    }
    const before = wide()
    fill(g, t, 5000)
    const taken = new Set<number>()
    for (const b of buildingsOf(g, t))
      for (const [x, y] of World.footprint(buildingType(b.type), b.x, b.y)) {
        expect(taken.has(tileKey(x, y))).toBe(false)
        taken.add(tileKey(x, y))
        expect(w.occupied.get(tileKey(x, y))).toBe(b.id)
        expect(w.rail(x, y)).toBe(0)
        expect(w.townAt(x, y)?.id).toBe(t.id)
      }
    for (let x = t.x - 40; x <= t.x + 40; x++)
      for (let y = t.y - 40; y <= t.y + 40; y++) {
        const road = w.road(x, y)
        for (const d of SIDES) if (hasDir(road, d)) expect(hasDir(w.road(x + DX[d], y + DY[d]), opposite(d))).toBe(true)
      }
    expect(wide()).toBe(before)
  })

  it('budynki kupione przez graczy nigdy nie znikają same', () => {
    const {g, t} = start()
    const p = g.join('ola')
    const mine: Building[] = []
    fill(g, t, 200)
    for (const b of buildingsOf(g, t).slice(0, 6)) {
      b.owner = p.id
      mine.push(b)
    }
    fill(g, t, 6000)
    for (const b of mine) expect(g.world.buildings.get(b.id)).toBe(b)
  })

  it('w mieście gracza granice przesuwa tylko gracz, a wieś bez właściciela rozrasta się sama', () => {
    const {g, t} = start()
    const p = g.join('ola')
    const before = t.plots.length
    t.owner = p.id
    fill(g, t, 6000)
    expect(t.plots.length).toBe(before)
    t.owner = null
    fill(g, t, 12_000)
    expect(t.plots.length).toBeGreaterThan(before)
    expect(g.events('dzialki').length).toBeGreaterThan(0)
  })

  it('za blok, który wyrósł sam, nie ma zwrotu', () => {
    const {g, t} = start()
    const p = g.join('ola')
    fill(g, t, 1500)
    t.owner = p.id
    const block = buildingsOf(g, t).find(b => b.type === 'blok')!
    g.put(p, block.x, block.y - 1)
    const money = p.money
    g.do(p, {t: 'zburz-budynek', id: block.id})
    expect(p.money).toBe(money)
  })

  it('usługi przyspieszają rozrost, ale nie w nieskończoność', () => {
    const {g, t} = start()
    for (let i = 0; i < 60; i++)
      g.world.addBuilding({id: g.world.newId(), type: 'park', x: 5000 + i * 3, y: 5000, town: t.id, owner: 1, stock: {}, staff: 0})
    const {mood} = details(g.game, t.id)
    expect(mood).toBeGreaterThan(1)
    expect(mood).toBeLessThanOrEqual(1.5)
  })

  it('panel miasta liczy obsadzone miejsca pracy, a nie ułamek', () => {
    const {g, t} = start()
    g.world.addBuilding({id: g.world.newId(), type: 'huta', x: 5000, y: 5000, town: t.id, owner: 1, stock: {}, staff: 0})
    const {jobs} = sumsOf(g.game, t)
    t.commuters = jobs * 2
    expect(details(g.game, t.id).staff).toBe(jobs)
    t.commuters = 0
    t.population = 10
    expect(details(g.game, t.id).staff).toBe(5)
  })

  it('jedna zmiana jest tania nawet w dużym mieście', () => {
    const {g, t} = start()
    let steps = 0
    const from = performance.now()
    fill(g, t, 9000, () => steps++)
    expect((performance.now() - from) / steps).toBeLessThan(8)
  })
})

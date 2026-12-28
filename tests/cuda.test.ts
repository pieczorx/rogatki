import {describe, expect, it} from 'vitest'
import type {Shape} from '../src/client/render/kit.ts'
import {MODELE_CUDA} from '../src/client/render/models/budynki/cuda.ts'
import {buildingModel, buildingShape, partsOf} from '../src/client/render/models/index.ts'
import {BUILDING_LIST, BUILDINGS, type BuildingType} from '../src/shared/catalog/buildings.ts'
import {CUDA} from '../src/shared/catalog/budynki/cuda.ts'
import {GOODS} from '../src/shared/catalog/types.ts'
import {cellsOf} from '../src/shared/obrys.ts'
import {TALLEST} from '../src/shared/skala.ts'
import {isBuildable, Terrain} from '../src/shared/worldgen.ts'
import {TestGame} from './pomoc.ts'

const triangles = (s: Shape): number => s.vertices / 3
/** Budowle, które naprawdę mają bramę albo nogi: tędy pociąg musi przejechać prosto na wylot */
const GATES = [
  'ajfel',
  'triumfalski',
  'bramaburger',
  'okolondynu',
  'stolhendz',
  'kulkomium',
  'zuraw',
  'sznycel',
  'kolosalneum',
  'krzyzowkowy',
  'manufaktura',
  'giewont'
]

/** Kolumny i wiersze planu, które są puste od brzegu do brzegu */
function ways(b: BuildingType): {cols: number[]; rows: number[]} {
  const plan = b.plan ?? []
  const all = [...plan.keys()]
  return {
    cols: all.filter(i => plan.every(row => row[i] === '.')),
    rows: all.filter(j => [...plan[j]!].every(mark => mark === '.'))
  }
}

/** Najniższy punkt trójkąta w obrębie prostokąta, licząc od wysokości bruku w górę */
function lowest(p: readonly number[], t: number, x0: number, x1: number, z0: number, z1: number, floor: number): number {
  let shape = [0, 3, 6].map(k => [p[t + k]!, p[t + k + 1]!, p[t + k + 2]!])
  for (const [axis, sign, at] of [
    [0, 1, x0],
    [0, -1, x1],
    [2, 1, z0],
    [2, -1, z1],
    [1, 1, floor]
  ] as const) {
    const cut: number[][] = []
    shape.forEach((a, i) => {
      const b = shape[(i + 1) % shape.length]!
      const [da, db] = [(a[axis]! - at) * sign, (b[axis]! - at) * sign]
      if (da >= 0) cut.push(a)
      if (da >= 0 !== db >= 0) cut.push(a.map((v, k) => v + ((b[k]! - v) * da) / (da - db)))
    })
    if (!cut.length) return Infinity
    shape = cut
  }
  return Math.min(...shape.map(v => v[1]!))
}

/** Najniższa rzecz nad polem `i`, `j` planu */
function clearance(s: Shape, size: number, i: number, j: number): number {
  const [x, z] = [i - size / 2, j - size / 2]
  let low = Infinity
  // Bruk, kwiaty i krawężnik kończą się na 0.07, a tyle samo ma podsypka toru
  for (let t = 0; t < s.position.length; t += 9) low = Math.min(low, lowest(s.position, t, x + 0.03, x + 0.97, z + 0.03, z + 0.97, 0.07))
  return low
}

describe('cuda Europy', () => {
  it('każdy wpis ma model, a każdy model ma wpis', () => {
    expect(CUDA.length).toBeGreaterThanOrEqual(32)
    expect(
      Object.keys(MODELE_CUDA)
        .filter(id => CUDA.some(b => b.id === id))
        .sort()
    ).toEqual(CUDA.map(b => b.id).sort())
    for (const id of Object.keys(MODELE_CUDA)) expect(BUILDINGS.get(id)?.group, id).toBe('cud')
  })

  it('nazwy są śmieszne, ale wiadomo, o co chodzi, i nic się nie powtarza', () => {
    for (const b of CUDA) {
      expect(b.group, b.id).toBe('cud')
      expect(b.real?.length, b.id).toBeGreaterThan(5)
      expect(b.name, b.id).not.toBe(b.real)
      expect(b.joke.length, b.id).toBeLessThanOrEqual(80)
      expect(BUILDING_LIST.filter(o => o.id === b.id || o.name === b.name)).toHaveLength(1)
    }
  })

  it('cena, poziom i materiały pasują do cudu, na który zbiera się tygodniami', () => {
    for (const b of CUDA) {
      expect(b.price, b.id).toBeGreaterThanOrEqual(60_000)
      expect(b.price, b.id).toBeLessThanOrEqual(5_000_000)
      expect(b.level, b.id).toBeGreaterThanOrEqual(8)
      expect(b.level, b.id).toBeLessThanOrEqual(30)
      expect(b.visitors, b.id).toBeGreaterThan(0)
      expect(b.mood, b.id).toBeGreaterThan(0)
      const needs = Object.entries(b.materials ?? {})
      expect(needs.length, b.id).toBeGreaterThanOrEqual(2)
      expect(needs.length, b.id).toBeLessThanOrEqual(4)
      for (const [good, amount] of needs) {
        expect(good in GOODS, `${b.id}: ${good}`).toBe(true)
        expect(amount, `${b.id}: ${good}`).toBeGreaterThanOrEqual(50)
        expect(amount, `${b.id}: ${good}`).toBeLessThanOrEqual(1500)
      }
    }
    // Droższy cud nie może być dostępny wcześniej niż tańszy
    const byPrice = [...CUDA].sort((a, b) => a.price! - b.price!)
    byPrice.forEach((b, i) => i && expect(b.level, b.id).toBeGreaterThanOrEqual(byPrice[i - 1]!.level - 1))
  })

  it.each(CUDA.map(b => [b.id, b] as const))('%s mieści się w budżecie, na działce i pod sufitem', (id, b) => {
    const s = buildingShape(id, 1)
    for (const list of [s.position, s.normal, s.color]) {
      expect(list.length).toBe(s.vertices * 3)
      expect(list.every(Number.isFinite)).toBe(true)
    }
    let flat = 0
    for (let i = 0; i < s.normal.length; i += 9) if (Math.hypot(s.normal[i]!, s.normal[i + 1]!, s.normal[i + 2]!) < 0.5) flat++
    expect(flat).toBe(0)
    expect(triangles(s)).toBeLessThanOrEqual(9000)
    let [out, low, high] = [0, Infinity, 0]
    for (let i = 0; i < s.position.length; i += 3) {
      out = Math.max(out, Math.abs(s.position[i]!), Math.abs(s.position[i + 2]!))
      low = Math.min(low, s.position[i + 1]!)
      high = Math.max(high, s.position[i + 1]!)
    }
    expect(out).toBeLessThanOrEqual(b.size / 2 + 0.1)
    expect(low).toBeGreaterThanOrEqual(-0.05)
    expect(high).toBeLessThanOrEqual(TALLEST)
  })

  it('wysokości trzymają się prawdziwej kolejności', () => {
    const tall = (id: string): number => {
      const {position} = buildingShape(id, 1)
      let top = 0
      for (let i = 1; i < position.length; i += 3) top = Math.max(top, position[i]!)
      return top
    }
    const order = ['telewizorna', 'ajfel', 'drzazga', 'pekin', 'korniszon', 'familiada', 'okolondynu', 'duzybenek', 'mariacki', 'piza']
    const tops = order.map(tall)
    expect(tops).toEqual([...tops].sort((a, b) => b - a))
  })

  it.each(CUDA.filter(b => b.plan).map(b => [b.id, b] as const))('%s ma pusto tam, gdzie plan obiecuje przejazd', (id, b) => {
    expect(b.plan).toHaveLength(b.size)
    for (const row of b.plan!) expect(row).toHaveLength(b.size)
    const s = buildingShape(id, 1)
    const {cols, rows} = ways(b)
    b.plan!.forEach((row, j) =>
      [...row].forEach((mark, i) => {
        if (mark !== '.') return
        // Na trasie na wylot zmieści się też drut trakcji
        const need = cols.includes(i) || rows.includes(j) ? 1.04 : 0.75
        expect(clearance(s, b.size, i, j), `pole ${i},${j}`).toBeGreaterThanOrEqual(need)
      })
    )
  })

  it('koła kręcą się nad torem, a nie w pociągu', () => {
    for (const id of ['okolondynu', 'sznycel']) {
      for (const p of partsOf(buildingModel(id, 1))) {
        if (p.axis !== 'z') continue
        let reach = 0
        for (let i = 0; i < p.shape.position.length; i += 3)
          reach = Math.max(reach, Math.hypot(p.shape.position[i]!, p.shape.position[i + 1]!))
        expect(p.y - reach, id).toBeGreaterThanOrEqual(1.1)
      }
    }
  })

  it.each(GATES)('przez %s prowadzi prosta droga na wylot', id => {
    const {cols, rows} = ways(BUILDINGS.get(id)!)
    expect(cols.length + rows.length).toBeGreaterThan(0)
  })

  it('pod Wieżą Ajfla da się położyć tory w obie strony i postawić przystanek, jakkolwiek by stała', () => {
    const type = BUILDINGS.get('ajfel')!
    for (const turn of [0, 1, 2, 3] as const) {
      const {g, p, x, y} = meadow(type.size)
      g.world.addBuilding({id: g.world.newId(), type: type.id, x, y, turn, town: null, owner: p.id, stock: {}, staff: 0})
      const line = (axis: 'x' | 'y', at: number): [number, number][] =>
        Array.from({length: type.size + 4}, (_, i) => (axis === 'x' ? [x - 2 + i, y + at] : [x + at, y - 2 + i]))
      g.do(p, {t: 'tor', layer: 'rail', path: line('x', 3)})
      const station = g.world.stations.get(g.do(p, {t: 'stacja', layer: 'rail', x: x + 2, y: y + 3}).id!)!
      expect([station.x, station.y]).toEqual([x + 2, y + 3])
      g.do(p, {t: 'tor', layer: 'rail', path: line('y', 4)})
      expect(g.world.rail(x + 4, y + 3)).toBeTruthy()
      // Noga nadal stoi na swoim miejscu
      expect(g.refusal(p, {t: 'tor', layer: 'rail', path: line('x', 0)})).toBeTruthy()
    }
  })

  it.each(GATES)('tor przechodzi przez %s w każdym ustawieniu', id => {
    const type = BUILDINGS.get(id)!
    for (const turn of [0, 1, 2, 3] as const) {
      const {g, p, x, y} = meadow(type.size)
      g.world.addBuilding({id: g.world.newId(), type: id, x, y, turn, town: null, owner: p.id, stock: {}, staff: 0})
      const solid = new Set(
        cellsOf(type, turn)
          .filter(c => c.solid)
          .map(c => `${c.x},${c.y}`)
      )
      const all = [...Array(type.size).keys()]
      const col = all.find(i => all.every(j => !solid.has(`${i},${j}`)))
      const row = all.find(j => all.every(i => !solid.has(`${i},${j}`)))
      expect(col ?? row).toBeDefined()
      const path = Array.from({length: type.size + 2}, (_, i): [number, number] =>
        col === undefined ? [x - 1 + i, y + row!] : [x + col, y - 1 + i]
      )
      g.do(p, {t: 'tor', layer: 'rail', path})
    }
  })
})

/** Równa łąka z zapasem na tor po obu stronach budowli i ktoś, kogo na nią stać */
function meadow(size: number): {g: TestGame; p: ReturnType<TestGame['join']>; x: number; y: number} {
  const g = new TestGame()
  const p = g.join('budowniczy')
  p.level = 30
  p.money = 1e9
  const home = g.world.towns.get(g.world.spawnTown!)!
  const wide = size + 4
  const empty = (x: number, y: number): boolean => {
    const kind = g.world.kind(x, y)
    return isBuildable(kind) && kind !== Terrain.HILL && !g.world.blocked(x, y) && !g.world.road(x, y)
  }
  for (let r = 10; r < 120; r += 3) {
    for (let a = 0; a < 24; a++) {
      const [x, y] = [Math.round(home.x + Math.cos((a / 12) * Math.PI) * r), Math.round(home.y + Math.sin((a / 12) * Math.PI) * r)]
      let fine = true
      for (let i = 0; i < wide * wide && fine; i++) fine = empty(x + (i % wide), y + Math.floor(i / wide))
      if (!fine) continue
      g.put(p, x + wide / 2, y + wide / 2)
      return {g, p, x: x + 2, y: y + 2}
    }
  }
  throw new Error('Nie ma łąki pod budowlę')
}

import {describe, expect, it} from 'vitest'
import type {Shape} from '../src/client/render/kit.ts'
import {MODELE_CUDASWIATA} from '../src/client/render/models/budynki/cudaswiata.ts'
import {buildingShape} from '../src/client/render/models/index.ts'
import {type BuildingType, BUILDING_LIST} from '../src/shared/catalog/buildings.ts'
import {CUDA_SWIATA} from '../src/shared/catalog/budynki/cuda-swiata.ts'
import {GOODS, type Goods} from '../src/shared/catalog/types.ts'
import {REGION_GOODS} from '../src/shared/handel.ts'
import {cellsOf} from '../src/shared/obrys.ts'
import {TALLEST} from '../src/shared/skala.ts'

type P = [number, number, number]

/** Wszystkie odmiany modelu, razem z częściami, które się kręcą */
const shapes = (id: string): Shape[] => [...new Set(Array.from({length: 40}, (_, i) => buildingShape(id, i * 7919 + 13)))]
const top = (s: Shape): number => {
  let y = 0
  for (let i = 1; i < s.position.length; i += 3) y = Math.max(y, s.position[i]!)
  return y
}

/** To, co zostaje z wielokąta po stronie, w której współrzędna `k` razy znak jest nie mniejsza niż `at` */
function clip(p: readonly P[], k: 0 | 1 | 2, sign: 1 | -1, at: number): P[] {
  const out: P[] = []
  for (let i = 0; i < p.length; i++) {
    const [a, b] = [p[i]!, p[(i + 1) % p.length]!]
    const [da, db] = [a[k] * sign - at, b[k] * sign - at]
    if (da >= 0) out.push(a)
    if (da >= 0 !== db >= 0) {
      const t = da / (da - db)
      out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t])
    }
  }
  return out
}

/** Pierwszy trójkąt, który wchodzi w prostopadłościan, albo null */
function inside(s: Shape, x: readonly [number, number], y: readonly [number, number], z: readonly [number, number]): P | null {
  const q = s.position
  for (let i = 0; i < q.length; i += 9) {
    let p: P[] = [
      [q[i]!, q[i + 1]!, q[i + 2]!],
      [q[i + 3]!, q[i + 4]!, q[i + 5]!],
      [q[i + 6]!, q[i + 7]!, q[i + 8]!]
    ]
    for (const [k, [low, high]] of [x, y, z].entries()) {
      p = clip(p, k as 0 | 1 | 2, 1, low)
      p = clip(p, k as 0 | 1 | 2, -1, -high)
      if (!p.length) break
    }
    if (p.length) return p[0]!
  }
  return null
}

/** Kolumny i wiersze, którymi tor biegnie prosto od brzegu do brzegu, w układzie obróconego budynku */
function lanes(type: BuildingType, turn: number): {axis: 'x' | 'y'; at: number}[] {
  const solid = new Set<string>()
  const roofed = new Set<string>()
  for (const c of cellsOf(type, turn)) (c.solid ? solid : roofed).add(`${c.x},${c.y}`)
  const all = Array.from({length: type.size}, (_, i) => i)
  return (['x', 'y'] as const).flatMap(axis =>
    all
      .filter(at => {
        const keys = all.map(i => (axis === 'x' ? `${i},${at}` : `${at},${i}`))
        return keys.some(k => roofed.has(k)) && !keys.some(k => solid.has(k))
      })
      .map(at => ({axis, at}))
  )
}

const GATES = CUDA_SWIATA.filter(b => b.plan?.some(r => r.includes('.')))

describe('cuda reszty świata', () => {
  it('każdy wpis ma model, a każdy model wpis', () => {
    expect(Object.keys(MODELE_CUDASWIATA).toSorted()).toEqual(CUDA_SWIATA.map(b => b.id).toSorted())
    expect(CUDA_SWIATA.length).toBeGreaterThanOrEqual(32)
  })

  it('katalog trzyma się zasad: cena i poziom rosną razem, towary są z daleka, żart jest krótki', () => {
    const ids = new Set<string>()
    const names = new Set<string>()
    for (const b of BUILDING_LIST) {
      expect(ids.has(b.id), b.id).toBe(false)
      ids.add(b.id)
    }
    const region = new Set<Goods>(Object.values(REGION_GOODS))
    let last = {price: 0, level: 0}
    for (const b of CUDA_SWIATA) {
      expect(names.has(b.name), b.name).toBe(false)
      names.add(b.name)
      expect(b.group).toBe('cud')
      expect(b.size).toBeGreaterThanOrEqual(2)
      expect(b.size).toBeLessThanOrEqual(9)
      expect(b.price, b.id).toBeGreaterThanOrEqual(Math.max(60_000, last.price))
      expect(b.price, b.id).toBeLessThanOrEqual(8_000_000)
      expect(b.level, b.id).toBeGreaterThanOrEqual(last.level)
      expect(b.level, b.id).toBeLessThanOrEqual(30)
      last = {price: b.price!, level: b.level}
      expect(b.visitors, b.id).toBeGreaterThan(0)
      expect(b.mood, b.id).toBeGreaterThan(0)
      expect(b.joke.length, b.id).toBeLessThanOrEqual(90)
      const goods = Object.entries(b.materials ?? {}) as [Goods, number][]
      expect(goods.length, b.id).toBeGreaterThanOrEqual(2)
      expect(goods.length, b.id).toBeLessThanOrEqual(4)
      expect(
        goods.some(([g]) => region.has(g)),
        b.id
      ).toBe(true)
      for (const [g, n] of goods) {
        expect(GOODS[g], g).toBeDefined()
        expect(n, `${b.id} ${g}`).toBeGreaterThanOrEqual(50)
        expect(n, `${b.id} ${g}`).toBeLessThanOrEqual(2000)
      }
    }
  })

  it.each(CUDA_SWIATA.map(b => [b.id, b] as const))('%s ma rzut zgodny z rozmiarem i mieści się w budżecie i na wysokość', (id, b) => {
    if (b.plan) {
      expect(b.plan).toHaveLength(b.size)
      for (const row of b.plan) expect(row).toMatch(new RegExp(`^[#. ]{${b.size}}$`))
    }
    const all = shapes(id)
    expect(all.length).toBeGreaterThan(1)
    for (const s of all) {
      expect(s.vertices / 3).toBeLessThanOrEqual(9000)
      expect(top(s)).toBeLessThanOrEqual(TALLEST)
      expect(top(s)).toBeGreaterThan(1.4)
      for (let i = 0; i < s.position.length; i += 3) {
        expect(Math.max(Math.abs(s.position[i]!), Math.abs(s.position[i + 2]!))).toBeLessThanOrEqual(b.size / 2 + 0.1)
      }
    }
  })

  it('wysokości mają kolejność jak naprawdę', () => {
    const tall = (id: string): number => Math.max(...shapes(id).map(top))
    const order = [
      'burdz-halina',
      'kanton',
      'cenowa',
      'tajpej',
      'perla',
      'petronas',
      'empir',
      'krajzler',
      'tokio',
      'szpilka',
      'wolnosc',
      'tadz'
    ]
    for (let i = 1; i < order.length; i++) expect(tall(order[i]!), order[i]).toBeLessThan(tall(order[i - 1]!))
    expect(tall('burdz-halina')).toBeGreaterThan(23.5)
  })

  it.each(GATES.map(b => [b.id, b] as const))('%s: pod spodem jest pusto od szyn po drut, a pola poza rzutem są wolne', (id, b) => {
    for (const s of shapes(id)) {
      for (const c of cellsOf(b)) {
        if (c.solid) continue
        const [x, z] = [c.x - b.size / 2, c.y - b.size / 2]
        expect(inside(s, [x + 0.05, x + 0.95], [0.03, 1.1], [z + 0.05, z + 0.95]), `${id} pole ${c.x},${c.y}`).toBeNull()
      }
      // Na cudzym polu może wisieć tylko okap, i to wysoko
      for (const [y, row] of b.plan!.entries())
        for (const [x, mark] of [...row].entries()) {
          if (mark !== ' ') continue
          const [px, pz] = [x - b.size / 2, y - b.size / 2]
          expect(inside(s, [px + 0.12, px + 0.88], [0, 1.1], [pz + 0.12, pz + 0.88]), `${id} obok ${x},${y}`).toBeNull()
        }
    }
  })

  it.each(GATES.map(b => [b.id, b] as const))('%s: tor da się poprowadzić prosto na wylot przy każdym obrocie', (_id, b) => {
    const count = lanes(b, 0).length
    expect(count).toBeGreaterThan(0)
    for (const turn of [1, 2, 3]) expect(lanes(b, turn)).toHaveLength(count)
  })

  it('mur dostawiony do muru biegnie dalej bez szpary', () => {
    for (const s of shapes('mur')) {
      let [low, high] = [Infinity, -Infinity]
      for (let i = 0; i < s.position.length; i += 3)
        if (s.position[i + 1]! < 1) [low, high] = [Math.min(low, s.position[i]!), Math.max(high, s.position[i]!)]
      expect(low).toBeCloseTo(-3.5, 1)
      expect(high).toBeCloseTo(3.5, 1)
    }
  })
})

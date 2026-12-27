import {describe, expect, it} from 'vitest'
import type {Shape} from '../src/client/render/kit.ts'
import {FAUNA, faunaShape} from '../src/client/render/models/fauna.ts'
import {
  boatShape,
  cragShape,
  CROPS,
  cropShape,
  lilyShape,
  midstreamShape,
  pierShape,
  Plant,
  reedShape,
  screeShape,
  seabedShape,
  type TreeKind,
  treeShape
} from '../src/client/render/models/nature.ts'
import {parcel} from '../src/client/render/parcels.ts'

const SEEDS = Array.from({length: 200}, (_, i) => i * 7919 + 13)
const TREES: TreeKind[] = [
  'dab',
  'lipa',
  'brzoza',
  'topola',
  'wierzba',
  'swierk',
  'sosna',
  'choinka',
  'jablon',
  'wisnia',
  'krzak',
  'kwitnacy',
  'suche',
  'pien',
  'kloda'
]
const distinct = (make: (seed: number) => Shape): Shape[] => [...new Set(SEEDS.map(make))]
const triangles = (s: Shape): number => s.vertices / 3
const lowest = (s: Shape): number => {
  let low = Infinity
  for (let i = 1; i < s.position.length; i += 3) low = Math.min(low, s.position[i]!)
  return low
}

function sound(s: Shape, budget: number): void {
  expect(s.vertices).toBeGreaterThan(0)
  expect(s.position.every(Number.isFinite)).toBe(true)
  expect(s.normal.every(Number.isFinite)).toBe(true)
  expect(s.fx.length).toBe(s.vertices * 4)
  expect(triangles(s)).toBeLessThanOrEqual(budget)
}

describe('przyroda', () => {
  it.each(TREES)('roślina %s stoi na ziemi i pamięta, dokąd zwijają się liście', kind => {
    const all = distinct(seed => treeShape(kind, seed))
    expect(all.length).toBeGreaterThanOrEqual(2)
    for (const s of all) {
      sound(s, 320)
      expect(lowest(s)).toBeGreaterThanOrEqual(-0.06)
      if (!(s instanceof Plant)) continue
      expect(s.core.length).toBe(s.position.length)
      expect(s.core.every(Number.isFinite)).toBe(true)
      // Gałązka latem jest zwinięta do punktu, więc nie wystaje z korony
      for (const [from, to] of s.twigs) {
        for (let i = from * 3 + 3; i < (from + 3) * 3; i++) expect(s.position[i]).toBe(s.position[i - 3])
        expect(to).toBeGreaterThan(from)
      }
    }
  })

  it.each(CROPS)('uprawa %s mieści się na polu i ma się dokąd skurczyć', crop => {
    for (const s of distinct(seed => cropShape(crop, seed))) {
      sound(s, 360)
      expect(s).toBeInstanceOf(Plant)
      expect((s as Plant).crop).toBe(true)
      for (let i = 0; i < s.position.length; i += 3) {
        expect(Math.max(Math.abs(s.position[i]!), Math.abs(s.position[i + 2]!))).toBeLessThanOrEqual(0.65)
      }
    }
  })

  it('skały i rzeczy z wody są tanie', () => {
    for (const make of [cragShape, screeShape, reedShape, lilyShape, seabedShape, midstreamShape, pierShape, boatShape]) {
      for (const s of distinct(make)) sound(s, 420)
    }
  })

  it.each(FAUNA)('część zwierzęcia %s jest cała i mała', part => {
    const s = faunaShape(part)
    sound(s, 480)
    expect(faunaShape(part)).toBe(s)
  })

  it('działki wynikają z samych współrzędnych, a między nimi biegną miedze', () => {
    const crops = new Set<string>()
    let balks = 0
    for (let y = -60; y < 60; y++) {
      for (let x = -60; x < 60; x++) {
        const p = parcel(x, y)
        expect(parcel(x, y)).toEqual(p)
        expect(p.u).toBeGreaterThanOrEqual(0)
        expect(p.v).toBeGreaterThanOrEqual(0)
        crops.add(p.crop)
        if (p.balk) balks++
      }
    }
    expect(crops.size).toBeGreaterThanOrEqual(6)
    expect(balks / 14_400).toBeGreaterThan(0.08)
    expect(balks / 14_400).toBeLessThan(0.35)
  })

  it('sąsiednie pola tej samej działki mają tę samą uprawę', () => {
    for (let y = -40; y < 40; y++) {
      for (let x = -40; x < 40; x++) {
        const [a, b] = [parcel(x, y), parcel(x + 1, y)]
        if (b.u > 0) expect(b.seed).toBe(a.seed)
      }
    }
  })
})

import {describe, expect, it} from 'vitest'
import type {Shape} from '../src/client/render/kit.ts'
import {bridgeModel, type Load} from '../src/client/render/models/mosty/index.ts'
import {roadPicture} from '../src/client/render/models/nawierzchnie.ts'
import {BRIDGE_LIST, type BridgeType, deckAt, isShared} from '../src/shared/catalog/mosty.ts'
import {ROADS} from '../src/shared/drogi.ts'

const LIMIT = 6000
/** Drut nad torem; pociąg z pantografem musi się pod nim zmieścić */
const WIRE = 1.02

type Tri = [number, number, number][]

function trianglesOf(s: Shape): Tri[] {
  const out: Tri[] = []
  for (let i = 0; i < s.position.length; i += 9)
    out.push([0, 3, 6].map(k => [s.position[i + k]!, s.position[i + k + 1]!, s.position[i + k + 2]!] as [number, number, number]))
  return out
}

/** Wysokości wszystkich ścianek nad punktem */
function heights(tris: Tri[], x: number, z: number): number[] {
  const out: number[] = []
  for (const [a, b, c] of tris as [number, number, number][][]) {
    const area = (b![0] - a![0]) * (c![2] - a![2]) - (c![0] - a![0]) * (b![2] - a![2])
    if (Math.abs(area) < 1e-9) continue
    const u = ((x - a![0]) * (c![2] - a![2]) - (c![0] - a![0]) * (z - a![2])) / area
    const v = ((b![0] - a![0]) * (z - a![2]) - (x - a![0]) * (b![2] - a![2])) / area
    if (u < 0 || v < 0 || u + v > 1) continue
    out.push(a![1] + u * (b![1] - a![1]) + v * (c![1] - a![1]))
  }
  return out
}

const loadsOf = (b: BridgeType): Load[] => [
  'goly',
  ...(b.carries.includes('auto') ? (['droga'] as const) : []),
  ...(b.carries.includes('pociag') ? (['tor'] as const) : []),
  ...(isShared(b) ? (['oba'] as const) : [])
]
const lengths = (b: BridgeType): number[] => [...new Set([b.min, Math.round((b.min + b.max) / 2), b.max])]

describe.each(BRIDGE_LIST.map(b => [b.id, b] as const))('model mostu %s', (id, b) => {
  it('mieści się w budżecie i nie ma dziur w liczbach', () => {
    for (const n of lengths(b))
      for (const diagonal of b.carries.includes('auto') ? [false] : [false, true])
        for (const load of loadsOf(b)) {
          const {shape} = bridgeModel(id, n, diagonal, load)
          expect(shape.vertices / 3, `${n} ${load}`).toBeLessThanOrEqual(LIMIT)
          expect(shape.vertices).toBeGreaterThan(30)
          expect(shape.position.every(Number.isFinite)).toBe(true)
        }
  })

  it('nad pomostem jest pusto tam, gdzie się jedzie', () => {
    if (!b.carries.includes('auto') && !b.carries.includes('pociag')) return
    for (const n of lengths(b)) {
      const load = b.carries.includes('pociag') ? 'tor' : 'droga'
      const tris = trianglesOf(bridgeModel(id, n, false, load).shape)
      const train = b.carries.includes('pociag')
      for (let x = -n / 2 + 0.06; x < n / 2; x += 0.11)
        for (const z of [-0.24, -0.16, 0, 0.16, 0.24]) {
          // Pudło wagonu jest szerokie, ale do drutu sięga tylko pantograf pośrodku
          const high = train ? (Math.abs(z) > 0.2 ? 0.8 : WIRE) : Math.abs(z) > 0.2 ? 0.35 : 0.5
          const deck = deckAt(b, n, x + (n - 1) / 2)
          const inside = heights(tris, x, z).filter(y => y > deck + 0.13 && y < deck + high)
          expect(inside, `${n} x=${x.toFixed(2)} z=${z}`).toEqual([])
        }
    }
  })

  it('deski są pod stopami, a nie pod wodą ani nad głową', () => {
    if (!b.carries.includes('pieszo')) return
    // Między deskami są szpary, a w kładce linowej i między kamieniami całkiem spore
    const gaps = id === 'kamienie' ? 0.5 : id === 'linowa' ? 0.4 : 0.2
    for (const n of lengths(b)) {
      const tris = trianglesOf(bridgeModel(id, n).shape)
      let [seen, hit] = [0, 0]
      for (let x = -n / 2 + 0.1; x < n / 2 - 0.05; x += 0.07) {
        seen++
        const foot = deckAt(b, n, x + (n - 1) / 2) + 0.03
        if (heights(tris, x, 0.03).some(y => Math.abs(y - foot) < 0.07)) hit++
      }
      expect(1 - hit / seen, `${n}: ${hit}/${seen}`).toBeLessThanOrEqual(gaps)
    }
  })
})

describe('nawierzchnie', () => {
  it('każda ma swój obrazek w rozsądnej cenie trójkątów', () => {
    const looks = ROADS.map(r => roadPicture(r.id))
    for (const s of looks) {
      expect(s.position.every(Number.isFinite)).toBe(true)
      expect(s.vertices / 3).toBeLessThan(1600)
    }
    expect(new Set(looks.map(s => s.position.join())).size).toBe(ROADS.length)
  })
})

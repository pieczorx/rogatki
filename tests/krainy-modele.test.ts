import {describe, expect, it} from 'vitest'
import type {Shape} from '../src/client/render/kit.ts'
import {sightShape} from '../src/client/render/models/cudanatury.ts'
import {FAUNA} from '../src/client/render/models/fauna.ts'
import {FLORA_KINDS, floraShape} from '../src/client/render/models/krainy.ts'
import {ZOO, type ZooPart} from '../src/client/render/models/zwierzeta.ts'
import {LOCALS, partShape} from '../src/client/render/wildlife.ts'
import {BIOME_IDS, type BiomeId} from '../src/shared/biomy.ts'
import {SEASON_MS} from '../src/shared/climate.ts'
import {SIGHT_KINDS, sightType} from '../src/shared/cudanatury.ts'
import {FIND_CELL, FIND_IDS, FIND_MS, findInCell, findOf} from '../src/shared/finds.ts'
import {TestGame} from './pomoc.ts'

const SEEDS = Array.from({length: 40}, (_, i) => i * 7919 + 13)
const distinct = (make: (seed: number) => Shape): Shape[] => [...new Set(SEEDS.map(make))]

/** Najdalej od środka i najwyżej, jak sięga bryła */
function reach(s: Shape): {side: number; top: number; low: number} {
  let [side, top, low] = [0, -Infinity, Infinity]
  for (let i = 0; i < s.position.length; i += 3) {
    side = Math.max(side, Math.abs(s.position[i]!), Math.abs(s.position[i + 2]!))
    top = Math.max(top, s.position[i + 1]!)
    low = Math.min(low, s.position[i + 1]!)
  }
  return {side, top, low}
}

function sound(s: Shape, budget: number): void {
  expect(s.vertices).toBeGreaterThan(0)
  expect(s.position.every(Number.isFinite)).toBe(true)
  expect(s.normal.every(Number.isFinite)).toBe(true)
  expect(s.fx.length).toBe(s.vertices * 4)
  expect(s.vertices / 3).toBeLessThanOrEqual(budget)
}

describe('modele krain', () => {
  it.each(FLORA_KINDS)('roślina albo skała %s jest cała i tania', kind => {
    for (const s of distinct(seed => floraShape(kind, seed))) {
      sound(s, 420)
      expect(reach(s).top).toBeLessThan(8)
    }
  })

  it.each(SIGHT_KINDS)('cud natury %s mieści się w swoim kwadracie i pod niebem', kind => {
    for (const s of distinct(seed => sightShape(kind, seed)).slice(0, 4)) {
      sound(s, 7000)
      const {side, top} = reach(s)
      expect(side).toBeLessThanOrEqual(sightType(kind).size / 2 + 0.6)
      expect(top).toBeLessThan(24)
    }
  })

  it.each(Object.keys(ZOO) as ZooPart[])('część zwierzęcia %s jest cała i mała', part => {
    sound(partShape(part), 480)
    expect(partShape(part)).toBe(partShape(part))
  })

  it('nowe zwierzęta nie podkradają nazw łąkowym', () => {
    expect(FAUNA.filter(part => part in ZOO)).toEqual([])
  })

  it('w każdej krainie mieszka coś innego i jest tego co najmniej trzy gatunki', () => {
    const casts = new Set<string>()
    for (const id of BIOME_IDS) {
      const kinds = LOCALS[id].map(([, s]) => s.kind).filter(k => k !== 'lawica' && k !== 'kaczka' && k !== 'motyl')
      expect(kinds.length, id).toBeGreaterThanOrEqual(3)
      casts.add(kinds.join())
    }
    expect(casts.size).toBeGreaterThanOrEqual(17)
  })
})

describe('znaleziska krain', () => {
  const g = new TestGame()
  const {gen} = g.world
  /** Znaleziska z wielu rozdań w komórkach danej krainy */
  const seen = new Set<string>()
  const cells = new Map<BiomeId, [number, number][]>()
  for (let x = -64; x < 64; x += 2) {
    for (let y = -64; y < 64; y += 2) {
      const id = gen.biome(x * FIND_CELL, y * FIND_CELL)
      const list = cells.get(id)
      if (list) list.push([x, y])
      else cells.set(id, [[x, y]])
    }
  }

  it('w każdej krainie zbieranie opłaca się podobnie', () => {
    for (const [id, list] of cells) {
      if (list.length < 50) continue
      let [money, n] = [0, 0]
      // Kawałek ze środka krainy: rozrzucone komórki kazałyby liczyć tysiące kawałków świata
      const near = list.slice(list.length >> 1, (list.length >> 1) + 25)
      for (let k = 0; k < 24; k++) {
        // Cały rok, bo na łąkach zima jest chuda, a jesień tłusta
        const epoch = Math.floor((g.now + (k / 24) * 4 * SEASON_MS) / FIND_MS)
        for (const [x, y] of near) {
          const f = findInCell(g.world, gen.seed, x, y, epoch)
          n++
          if (!f) continue
          seen.add(f.find)
          money += findOf(f.find).price
        }
      }
      expect(money / n, id).toBeGreaterThan(1.5)
      expect(money / n, id).toBeLessThan(8.5)
    }
    expect(seen.size).toBeGreaterThan(30)
    expect([...seen].every(f => (FIND_IDS as readonly string[]).includes(f))).toBe(true)
  })
})

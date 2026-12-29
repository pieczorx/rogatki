import {describe, expect, it} from 'vitest'
import {CHUNK, countDirs, dirsOf, DX, DY, hasDir, LIMIT, opposite, tileIndex, toChunk} from '../src/shared/geo.ts'
import {isBuildable, isRock, isWater, Terrain, WorldGen} from '../src/shared/worldgen.ts'

const SEEDS = [1, 7, 2026, -44]

describe.each(SEEDS)('generator mapy, ziarno %i', seed => {
  const gen = new WorldGen(seed)

  it('daje za każdym razem ten sam świat', () => {
    const again = new WorldGen(seed)
    // Druga kopia liczy w innej kolejności, żeby wykryć zależność od tego, co już policzono
    const far = again.chunk(9, -4)
    expect(again.chunk(0, 0)).toEqual(gen.chunk(0, 0))
    expect(gen.chunk(9, -4)).toEqual(far)
    expect(again.roads(2, 1)).toEqual(gen.roads(2, 1))
    expect(again.villagesIn(-200, -200, 200, 200)).toEqual(gen.villagesIn(-200, -200, 200, 200))
    expect(again.depositsIn(-200, -200, 200, 200)).toEqual(gen.depositsIn(-200, -200, 200, 200))
  })

  it('kawałek zgadza się z pytaniem o pojedyncze pole, a sąsiednie kawałki stykają się bez szwu', () => {
    const a = gen.chunk(-3, 2)
    const b = gen.chunk(-2, 2)
    expect(a.kind[tileIndex(-3 * CHUNK + 5, 2 * CHUNK + 9)]).toBe(gen.kind(-3 * CHUNK + 5, 2 * CHUNK + 9))
    for (let y = 0; y <= CHUNK; y++) expect(a.height[y * (CHUNK + 1) + CHUNK]).toBe(b.height[y * (CHUNK + 1)])
  })

  it('ma na środku ląd z co najmniej dwiema wsiami', () => {
    expect(gen.villagesIn(-56, -56, 111, 111).length).toBeGreaterThanOrEqual(2)
    expect(gen.nearestVillage(0, 0)).not.toBeNull()
  })

  it('ma wszystkie rodzaje terenu i ocean na krawędzi', () => {
    const seen = new Set<Terrain>()
    for (let x = -4000; x < 4000; x += 19) for (let y = -4000; y < 4000; y += 61) seen.add(gen.kind(x, y))
    expect([...seen].sort((a, b) => a - b)).toEqual(Object.values(Terrain))
    for (const v of [-LIMIT, LIMIT - 1]) {
      for (let along = -8000; along <= 8000; along += 500) {
        expect(gen.kind(v, along)).toBe(Terrain.OCEAN)
        expect(gen.kind(along, v)).toBe(Terrain.OCEAN)
      }
    }
  })

  it('woda leży poniżej lądu, a góry ponad wzgórzami', () => {
    for (let i = 0; i < 4000; i++) {
      const x = (i * 97) % 3000
      const y = (i * 61) % 2500
      const corners = [gen.height(x, y), gen.height(x + 1, y), gen.height(x, y + 1), gen.height(x + 1, y + 1)]
      const kind = gen.kind(x, y)
      if (isWater(kind)) expect(Math.min(...corners)).toBeLessThan(0)
      if (isRock(kind)) expect(Math.max(...corners)).toBeGreaterThan(0.6)
    }
  })

  it('domy stoją na suchym, nie na ulicy, a złoża nie wchodzą do wsi', () => {
    for (const v of gen.villagesIn(-300, -300, 300, 300)) {
      expect(gen.houses(v).length).toBeGreaterThan(2)
      for (const h of gen.houses(v)) {
        expect(isBuildable(gen.kind(h.x, h.y))).toBe(true)
      }
      expect(gen.depositsIn(v.x - 7, v.y - 7, v.x + 7, v.y + 7)).toEqual([])
    }
  })

  it('drogi są ciągłe także na granicach kawałków', () => {
    const cache = new Map<string, Uint8Array | null>()
    const road = (x: number, y: number): number => {
      const key = `${toChunk(x)},${toChunk(y)}`
      if (!cache.has(key)) cache.set(key, gen.roads(toChunk(x), toChunk(y)))
      return cache.get(key)?.[tileIndex(x, y)] ?? 0
    }
    let tiles = 0
    for (let x = -96; x < 96; x++) {
      for (let y = -96; y < 96; y++) {
        const mask = road(x, y)
        if (!mask) continue
        tiles++
        expect(countDirs(mask)).toBeLessThanOrEqual(4)
        for (const d of dirsOf(mask)) expect(hasDir(road(x + DX[d], y + DY[d]), opposite(d))).toBe(true)
      }
    }
    expect(tiles).toBeGreaterThan(80)
  })
})

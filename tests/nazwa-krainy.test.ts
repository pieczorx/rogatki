import {beforeAll, describe, expect, it, vi} from 'vitest'

vi.hoisted(() => vi.stubGlobal('matchMedia', () => ({matches: false, addEventListener: () => undefined})))

import {BIOME_IDS, type BiomeId, BIOMES} from '../src/shared/biomy.ts'
import {isWater, Terrain} from '../src/shared/worldgen.ts'
import {krainaNa} from '../src/client/ui/kraina.ts'
import {world} from '../src/client/world.ts'

describe('nazwa krainy pod mapką i na mapie', () => {
  const lad = new Map<BiomeId, {x: number; y: number}>()
  let morze: {x: number; y: number} | undefined
  let jezioro: {x: number; y: number} | undefined

  beforeAll(() => {
    world.reset(1)
    for (let x = -1400; x < 1400; x += 28)
      for (let y = -1400; y < 1400; y += 28) {
        const kind = world.kind(x, y)
        if (kind === Terrain.SEA || kind === Terrain.OCEAN) morze ??= {x, y}
        else if (kind === Terrain.LAKE) jezioro ??= {x, y}
        else if (!isWater(kind) && !lad.has(world.biome(x, y))) lad.set(world.biome(x, y), {x, y})
      }
  })

  it('na lądzie mówi, co to za kraina, a każda ma na mapie własny kolor', () => {
    expect(lad.size).toBeGreaterThan(BIOME_IDS.length / 2)
    const kolory = new Set<string>()
    for (const [id, {x, y}] of lad) {
      // Gracz stoi na ułamku pola, a kursor wskazuje dowolny punkt
      const {nazwa, kolor} = krainaNa(x + 0.7, y + 0.2)
      expect(nazwa).toBe(BIOMES[id])
      expect(kolor).toMatch(/^rgb\(\d+ \d+ \d+\)$/)
      kolory.add(kolor)
    }
    expect(kolory.size).toBe(lad.size)
  })

  it('na morzu jest morze, a jezioro należy do swojej krainy', () => {
    expect(krainaNa(morze!.x, morze!.y).nazwa).toBe('Morze')
    expect(krainaNa(jezioro!.x, jezioro!.y).nazwa).toBe(BIOMES[world.biome(jezioro!.x, jezioro!.y)])
  })
})

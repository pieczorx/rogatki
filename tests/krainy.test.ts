import {describe, expect, it} from 'vitest'
import {BIOME_IDS, type BiomeId, biomeIndex, weatherIn, yearIn} from '../src/shared/biomy.ts'
import {SEASON_MS, weatherOf, yearAt} from '../src/shared/climate.ts'
import {SIGHT_KINDS, SIGHTS_OF, sightType} from '../src/shared/cudanatury.ts'
import {tileIndex, toChunk} from '../src/shared/geo.ts'
import {isBridgeable} from '../src/shared/rail.ts'
import {frozenIn, snowyIn} from '../src/shared/seasons.ts'
import {isBuildable, isWater, Terrain, WorldGen} from '../src/shared/worldgen.ts'
import {TestGame} from './pomoc.ts'

const SEEDS = [1, 7, 2026, -44]
const WINTER = 1_800_000_000_000 - (1_800_000_000_000 % (4 * SEASON_MS)) + 3.5 * SEASON_MS

/** Ile pól wody trzeba przeskoczyć, idąc prosto w najlepszą stronę */
function crossing(gen: WorldGen, x: number, y: number): number {
  const run = (dx: number, dy: number): number => {
    let n = 1
    for (const s of [1, -1]) for (let i = 1; i < 20 && isWater(gen.kind(x + dx * i * s, y + dy * i * s)); i++) n++
    return n
  }
  return Math.min(run(1, 0), run(0, 1), run(1, 1), run(1, -1))
}

describe.each(SEEDS)('krainy, ziarno %i', seed => {
  const gen = new WorldGen(seed)

  it('są te same bez względu na kolejność pytań', () => {
    const again = new WorldGen(seed)
    const far = again.chunk(40, -23)
    again.sightsIn(-900, -900, 900, 900)
    expect(gen.chunk(40, -23)).toEqual(far)
    expect(again.chunk(-6, 5)).toEqual(gen.chunk(-6, 5))
    expect(gen.sightsIn(-900, -900, 900, 900)).toEqual(again.sightsIn(-900, -900, 900, 900))
    const [x, y] = [-6 * 32 + 11, 5 * 32 + 3]
    expect(BIOME_IDS[gen.chunk(toChunk(x), toChunk(y)).biome[tileIndex(x, y)]!]).toBe(gen.biome(x, y))
  })

  it('przy starcie są łąki, a w zasięgu 500 pól co najmniej osiem krain', () => {
    const seen = new Map<BiomeId, number>()
    for (let x = -500; x <= 500; x += 12) {
      for (let y = -500; y <= 500; y += 12) {
        const far = Math.hypot(x, y)
        if (far > 500 || !isBuildable(gen.kind(x, y))) continue
        const id = gen.biome(x, y)
        if (far <= 120) expect(id).toBe('laki')
        seen.set(id, (seen.get(id) ?? 0) + 1)
      }
    }
    // Skrawek na granicy się nie liczy: kraina ma mieć co najmniej 50 na 50 pól
    expect([...seen.values()].filter(n => n > 17).length).toBeGreaterThanOrEqual(8)
  })

  it('rzeki mają różną szerokość i zawsze da się nad nimi postawić filary', () => {
    const near: number[] = []
    const all = new Set<number>()
    for (let x = -1500; x < 1500; x += 13) {
      for (let y = -1500; y < 1500; y += 13) {
        const kind = gen.kind(x, y)
        if (kind !== Terrain.RIVER) continue
        expect(isBridgeable(kind)).toBe(true)
        expect(gen.height(x + 0.5, y + 0.5)).toBeGreaterThan(-2)
        const n = crossing(gen, x, y)
        all.add(n)
        if (Math.hypot(x, y) < 330) near.push(n)
      }
    }
    for (const n of [1, 2, 3, 5, 7]) expect(all).toContain(n)
    expect(near.filter(n => n <= 5).length / near.length).toBeGreaterThan(0.6)
  })

  it('żadna wieś nie stoi w wodzie ani pod cudem natury', () => {
    const villages = gen.villagesIn(-900, -900, 900, 900)
    expect(villages.length).toBeGreaterThan(100)
    for (const v of villages) {
      for (const p of [v, ...gen.houses(v)]) {
        expect(isWater(gen.kind(p.x, p.y))).toBe(false)
        expect(gen.sightAt(p.x, p.y)).toBeNull()
      }
    }
  })

  it('cuda natury są rzadkie, nie nakładają się i mają wokół miejsce na tor', () => {
    const sights = gen.sightsIn(-2000, -2000, 2000, 2000)
    expect(sights.length).toBeGreaterThan(110)
    expect(sights.length).toBeLessThan(260)
    expect(new Set(sights.map(s => s.id)).size).toBe(sights.length)
    for (const a of sights) {
      expect(Math.hypot(a.x, a.y)).toBeGreaterThan(90)
      const half = a.size >> 1
      for (const b of sights) {
        if (a === b) continue
        expect(Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y))).toBeGreaterThan(half + (b.size >> 1) + 2)
      }
      for (let i = -half - 1; i <= half + 1; i++) {
        for (const [x, y] of [
          [a.x + i, a.y - half - 1],
          [a.x + i, a.y + half + 1],
          [a.x - half - 1, a.y + i],
          [a.x + half + 1, a.y + i]
        ] as const) {
          expect(gen.sightAt(x, y)).toBeNull()
          const kind = gen.kind(x, y)
          expect(a.kind === 'rafa' ? isBridgeable(kind) : isBuildable(kind)).toBe(true)
        }
      }
    }
  })
})

describe('krainy i zasady gry', () => {
  it('każda kraina ma swój cud natury, a każdy cud swoje nazwy', () => {
    for (const id of BIOME_IDS) expect(SIGHTS_OF[biomeIndex(id)]!.length).toBeGreaterThan(0)
    for (const kind of SIGHT_KINDS) {
      expect(sightType(kind).size % 2).toBe(1)
      expect(new Set(sightType(kind).names).size).toBeGreaterThanOrEqual(5)
    }
  })

  it('na pustyni nie ma zimy, a na lodowcu lata', () => {
    expect(yearAt(WINTER).snow).toBe(1)
    expect(snowyIn('laki', WINTER)).toBe(true)
    expect(snowyIn('pustynia', WINTER)).toBe(false)
    expect(frozenIn('tropiki', WINTER)).toBe(false)
    const summer = WINTER - 2 * SEASON_MS
    expect(snowyIn('laki', summer)).toBe(false)
    expect(frozenIn('lodowiec', summer)).toBe(true)
    expect(yearIn('jesienny', yearAt(summer)).autumn).toBe(1)
  })

  it('z tej samej chmury nad pustynią leci piasek, a nad tajgą śnieg', () => {
    const storm = weatherOf('burza')
    expect(weatherIn('pustynia', storm)).toMatchObject({rain: 0, storm: 0})
    expect(weatherIn('pustynia', storm).fog).toBeGreaterThan(0.7)
    expect(weatherIn('tajga', weatherOf('deszcz')).snowfall).toBeGreaterThan(0.5)
    expect(weatherIn('dzungla', weatherOf('chmury')).rain).toBeGreaterThan(0.3)
    expect(weatherIn('laki', storm)).toBe(storm)
    for (const id of BIOME_IDS) {
      for (const kind of ['slonce', 'chmury', 'deszcz', 'burza', 'mgla', 'snieg', 'zamiec'] as const) {
        const {kind: _kind, ...rest} = weatherIn(id, weatherOf(kind))
        for (const v of Object.values(rest)) {
          expect(v).toBeGreaterThanOrEqual(0)
          expect(v).toBeLessThanOrEqual(1)
        }
      }
    }
  })

  it('pod cudem natury nic nie stanie, a przez skałę się nie przejdzie', () => {
    const g = new TestGame()
    const all = g.world.gen.sightsIn(-900, -900, 900, 900)
    const solid = all.find(s => !sightType(s.kind).open && s.kind !== 'rafa')!
    expect(g.world.blocked(solid.x, solid.y)).toBe(true)
    expect(g.world.blocked(solid.x + (solid.size >> 1) + 1, solid.y)).toBe(false)
    expect(g.game.canStand(solid.x + 0.5, solid.y + 0.5)).toBe(false)
    const open = all.find(s => sightType(s.kind).open)!
    expect(g.world.blocked(open.x, open.y)).toBe(true)
    expect(g.game.canStand(open.x + 0.5, open.y + 0.5)).toBe(true)
  })
})

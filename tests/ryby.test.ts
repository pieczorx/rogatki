import {beforeEach, describe, expect, it} from 'vitest'
import type {Player} from '../src/server/types.ts'
import {SEASON_MS} from '../src/shared/climate.ts'
import {CALM, FISH_IDS, type FishId, fishOf, pickFish, PULL_STEP, replayPull, startPull, stepPull, waterNear} from '../src/shared/fish.ts'
import {sequence} from '../src/shared/random.ts'
import {TestGame} from './pomoc.ts'

/** Ktoś, kto patrzy na żyłkę i stuka z opóźnieniem człowieka */
function play(seed: number, fight: number, delay = 200): number[] {
  const taps: number[] = []
  const p = startPull()
  let last = -Infinity
  while (!p.end) {
    const low = p.tension < (CALM[0] + CALM[1]) / 2 - 0.04
    const tap = low && p.time - last >= delay
    if (tap) {
      last = p.time
      taps.push(p.time)
    }
    stepPull(p, seed, fight, tap ? 1 : 0)
  }
  return taps
}

let g: TestGame
let p: Player

beforeEach(() => {
  g = new TestGame()
  p = g.join('ala')
  const spot = bank(g)
  g.put(p, spot.x, spot.y)
})

function bank(game: TestGame): {x: number; y: number} {
  for (let r = 1; r < 300; r++)
    for (let a = 0; a < 40; a++) {
      const x = Math.round(Math.cos(a) * r)
      const y = Math.round(Math.sin(a) * r)
      if (
        game.world.gen.kind(x, y) > 3 &&
        game.game.canStand(x + 0.5, y + 0.5) &&
        waterNear((tx, ty) => game.world.kind(tx, ty), x + 0.5, y + 0.5)
      )
        return {x, y}
    }
  throw new Error('Nie ma brzegu')
}

describe('siłowanie', () => {
  it('uważny gracz wyciąga prawie wszystko, a śpiący i nerwowy nic', () => {
    for (const fight of [0.15, 0.4, 0.7, 0.95]) {
      let won = 0
      let time = 0
      for (let seed = 1; seed <= 60; seed++) {
        const end = replayPull(seed * 7919, fight, play(seed * 7919, fight))
        if (end.end === 'zlowiona') won++
        time += end.time
        expect(replayPull(seed * 7919, fight, []).end).not.toBe('zlowiona')
        expect(
          replayPull(
            seed * 7919,
            fight,
            Array.from({length: 60}, (_, i) => i * 60)
          ).end
        ).toBe('zerwana')
      }
      expect(won, `walka ${fight}`).toBeGreaterThan(fight > 0.9 ? 36 : 48)
      // Hol ma być krótki: od kilku do kilkunastu sekund
      expect(time / 60).toBeGreaterThan(3500)
      expect(time / 60).toBeLessThan(16_000)
    }
    expect(PULL_STEP).toBe(50)
  })
})

describe('gatunki', () => {
  it('każdy da się gdzieś i kiedyś złowić', () => {
    const seen = new Set<FishId>()
    const random = sequence(5)
    for (let i = 0; i < 40_000; i++) {
      const water = (['rzeka', 'jezioro', 'morze'] as const)[i % 3]!
      const {fish, size} = pickFish(water, 1_800_000_000_000 + random() * SEASON_MS * 4, random(), random())
      seen.add(fish)
      const [small, big] = fishOf(fish).size
      expect(size).toBeGreaterThanOrEqual(small)
      expect(size).toBeLessThanOrEqual(big)
    }
    expect([...seen].sort()).toEqual([...FISH_IDS].sort())
    expect(FISH_IDS.length).toBeGreaterThanOrEqual(18)
  })
})

describe('wędka', () => {
  const hook = (): {seed: number; fight: number} => {
    g.do(p, {t: 'zarzuc'})
    const before = g.events('branie').length
    expect(g.run(12, () => g.events('branie').length > before)).toBe(true)
    return g.do(p, {t: 'zatnij'}).pull!
  }

  it('branie, zacięcie i hol dają rybę, pieniądze i rekord', () => {
    let caught = 0
    for (let i = 0; i < 6; i++) {
      const {seed, fight} = hook()
      const taps = play(seed, fight)
      g.run(replayPull(seed, fight, taps).time / 1000)
      const money = p.money
      const got = g.do(p, {t: 'holuj', taps}).catch
      if (!got) continue
      caught++
      expect(p.money).toBeGreaterThanOrEqual(money + got.price)
      expect(p.fish[got.fish]).toBeGreaterThanOrEqual(got.size)
    }
    expect(caught).toBeGreaterThan(3)
    expect((p.stats.ryby ?? 0) + (p.stats.smieci ?? 0)).toBe(caught)
  })

  it('oszukać się nie da: wynik przed czasem i zacięcie w ciemno nic nie dają', () => {
    const {seed, fight} = hook()
    expect(g.do(p, {t: 'holuj', taps: play(seed, fight)}).catch).toBeNull()
    expect(g.refusal(p, {t: 'holuj', taps: []})).toMatch(/haczyku/)
    g.do(p, {t: 'zarzuc'})
    expect(g.refusal(p, {t: 'zatnij'})).toMatch(/wcześnie/)
  })

  it('krok w bok zwija wędkę, a widać ją u sąsiadów', () => {
    g.do(p, {t: 'zarzuc'})
    expect(g.game.playerInfo(p).activity).toBe('lowi')
    g.run(1)
    const side = [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1]
    ].find(([dx, dy]) => g.game.canStand(p.x + dx!, p.y + dy!))!
    g.game.walk(p.id, p.x + side[0]!, p.y + side[1]!, false)
    expect(g.game.casts.size).toBe(0)
    expect(g.events('bez-wedki')).toHaveLength(1)
    expect(g.game.playerInfo(p).activity).toBeUndefined()
  })
})

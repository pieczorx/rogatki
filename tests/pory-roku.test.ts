import {say} from '../src/shared/i18n/tlumacz.ts'
import {describe, expect, it} from 'vitest'
import {DAY_MS, SEASON_MS, SEASONS, type Season} from '../src/shared/climate.ts'
import {BRAKE, consistOf} from '../src/shared/consist.ts'
import {planNow} from '../src/shared/events.ts'
import {brakingDistance} from '../src/shared/motion.ts'
import {brakeOf, frozenAt, railState, snowyIn, standable, troubleAt, WANDERLUST} from '../src/shared/seasons.ts'
import {Terrain} from '../src/shared/worldgen.ts'
import {buyFirst, firstLine, TestGame} from './pomoc.ts'

/** Zegar testów zaczyna się równo z pierwszym dniem wiosny */
const SPRING = 1_800_000_000_000
const when = (season: Season, progress: number): number => SPRING + (SEASONS.indexOf(season) + progress) * SEASON_MS

describe('pory roku', () => {
  it('lód trzyma tylko zimą i tylko na jeziorach i rzekach', () => {
    expect(frozenAt(when('zima', 0.6))).toBe(true)
    expect(frozenAt(when('lato', 0.5))).toBe(false)
    expect(standable(Terrain.LAKE, 0, 0, true)).toBe(true)
    expect(standable(Terrain.RIVER, 0, 0, false)).toBe(false)
    expect(standable(Terrain.SEA, 0, 0, true)).toBe(false)
    expect(standable(Terrain.RIVER, 0, 4, false)).toBe(true)
    // Tor albo droga w skale to tunel; na samo zbocze trzeba się wspiąć (gory.test.ts)
    expect(standable(Terrain.MOUNTAIN, 0, 0, false)).toBe(false)
    expect(standable(Terrain.MOUNTAIN, 0, 4, false)).toBe(true)
    expect(standable(Terrain.MOUNTAIN, 4, 0, false)).toBe(true)
    expect(snowyIn('laki', when('zima', 0.5))).toBe(true)
  })

  it('kłopoty na torach pasują do pory, a pług oddaje prędkość', () => {
    const seen = new Set<string>()
    for (let i = 0; i < 960; i++) seen.add(troubleAt(SPRING + (i / 960) * SEASON_MS * 4 * 12))
    expect([...seen].sort()).toEqual(['brak', 'liscie', 'mgla', 'mokre-liscie', 'snieg', 'stulecia', 'upal', 'zamiec'])
    expect(railState('snieg', false).speed).toBeLessThan(1)
    expect(railState('snieg', true).speed).toBe(1)
    expect(railState('liscie', true)).toEqual(railState('liscie', false))
    const autumn = when('jesien', 0.6)
    expect(brakeOf([{type: 'drezyna'}], autumn)).toBeLessThan(BRAKE * 0.8)
    expect(brakingDistance(8, brakeOf([{type: 'drezyna'}], autumn))).toBeGreaterThan(brakingDistance(8, BRAKE) * 1.25)
    expect(consistOf([{type: 'drezyna', upgrades: ['plug']}], 'rail').plow).toBe(true)
  })

  it('wiosną wycieczek jest najwięcej', () => {
    expect(Math.max(...Object.values(WANDERLUST))).toBe(WANDERLUST.wiosna)
  })

  it('w śniegu drezyna jedzie wolniej niż w lecie i nadal staje na końcu toru', () => {
    const top = (time: number): {speed: number; stopped: boolean} => {
      const g = new TestGame()
      const p = g.join('ala')
      p.money = 90_000
      const line = firstLine(g, p)
      const t = buyFirst(g, p, line)
      g.do(p, {t: 'wsiadz', train: t.id})
      g.now = time
      // Doba bez wydarzeń na torach, żeby mierzyć samą pogodę
      while (['golebie', 'stulecia'].includes(planNow(g.now + 20_000)?.kind ?? '')) g.now += 60_000
      g.game.drive(p.id, {throttle: 1, steer: 0})
      // Drezyna mogła stanąć czołem do ślepego końca toru
      if (!g.run(3, () => t.motion.v > 0.5)) {
        g.do(p, {t: 'zawroc'})
        g.game.drive(p.id, {throttle: 1, steer: 0})
      }
      let speed = 0
      const stopped = g.run(90, () => {
        speed = Math.max(speed, t.motion.v)
        return t.motion.v === 0 && speed > 0
      })
      return {speed, stopped}
    }
    const winter = top(when('zima', 0.3))
    const summer = top(when('lato', 0.02))
    expect(winter.stopped && summer.stopped).toBe(true)
    expect(winter.speed).toBeLessThan(summer.speed * 0.95)
    expect(winter.speed).toBeGreaterThan(summer.speed * 0.6)
  })

  it('odwilż nikogo nie topi, a megafon ogłasza porę roku', () => {
    const g = new TestGame()
    const p = g.join('ala')
    const water = findWater(g)
    g.now = when('zima', 0.9)
    g.run(1)
    g.put(p, water.x, water.y)
    expect(g.game.canStand(p.x, p.y)).toBe(true)
    const said = (): string[] => g.events('megafon').map(e => say(e[1]))
    g.now = when('zima', 0.999)
    g.run(3)
    expect(said().some(t => t.startsWith('Wiosna'))).toBe(true)
    g.now += DAY_MS / 2
    g.run(2)
    expect(g.game.canStand(p.x, p.y)).toBe(true)
    expect(Math.hypot(p.x - water.x, p.y - water.y)).toBeLessThan(60)
  })
})

function findWater(g: TestGame): {x: number; y: number} {
  for (let r = 1; r < 400; r++) {
    for (let a = 0; a < 24; a++) {
      const x = Math.round(Math.cos(a) * r)
      const y = Math.round(Math.sin(a) * r)
      const kind = g.world.gen.kind(x, y)
      if (kind === Terrain.LAKE || kind === Terrain.RIVER) return {x, y}
    }
  }
  throw new Error('Nie ma wody')
}

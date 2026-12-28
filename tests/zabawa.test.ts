import {say} from '../src/shared/i18n/tlumacz.ts'
import {beforeEach, describe, expect, it} from 'vitest'
import type {Player} from '../src/server/types.ts'
import {GIFTS_A_DAY, RUN_SPEED} from '../src/shared/balance.ts'
import {GEARS} from '../src/shared/characters.ts'
import {SEASON_MS, SEASONS, type Season} from '../src/shared/climate.ts'
import {FIND_IDS, FIND_MS, findAt, findOf, findsIn, type FindGroup, type FindSpot, pocketWorth} from '../src/shared/finds.ts'
import {RACE_NOTICE_MS} from '../src/shared/races.ts'
import {krokOf} from '../src/server/sim/pogoda.ts'
import {firstLine, TestGame} from './pomoc.ts'

const SPRING = 1_800_000_000_000
const when = (season: Season, progress: number): number => SPRING + (SEASONS.indexOf(season) + progress) * SEASON_MS

let g: TestGame
let p: Player

const at = (season: Season, progress: number): void => {
  g.now = when(season, progress)
  g.run(1.1)
}

beforeEach(() => {
  g = new TestGame()
  p = g.join('ala')
})

const around = (r = 90): FindSpot[] => findsIn(g.world, g.world.gen.seed, -r, -r, r, r, g.now)

describe('znaleziska', () => {
  it('każda pora ma swoje, a lista zgadza się z pytaniem o jedno pole', () => {
    const groups = new Map<Season, Set<FindGroup>>()
    for (const season of SEASONS) {
      at(season, 0.6)
      const spots = around()
      expect(spots.length).toBeGreaterThan(20)
      for (const s of spots) expect(findAt(g.world, g.world.gen.seed, s.x, s.y, g.now)).toBe(s.find)
      groups.set(season, new Set(spots.map(s => findOf(s.find).group)))
    }
    expect(groups.get('jesien')).toContain('grzyby')
    expect(groups.get('lato')).toContain('owoce')
    expect(groups.get('wiosna')).toContain('kwiaty')
    expect(groups.get('zima')).toContain('swieta')
    expect(groups.get('zima')).not.toContain('grzyby')
    expect(FIND_IDS.length).toBeGreaterThan(18)
  })

  it('zgubione rzeczy leżą przy torach', () => {
    const line = firstLine(g, p)
    let found = 0
    for (let i = 0; i < 12; i++) {
      g.now += FIND_MS
      for (const q of line.path) {
        for (const s of findsIn(g.world, g.world.gen.seed, q.x - 1, q.y - 1, q.x + 1, q.y + 1, g.now))
          if (findOf(s.find).group === 'zguby') found++
      }
    }
    expect(found).toBeGreaterThan(0)
  })

  it('podnosi się raz, z bliska i tylko to, co naprawdę leży', () => {
    at('jesien', 0.5)
    const spot = around()[0]!
    g.put(p, spot.x + 12, spot.y)
    expect(g.refusal(p, {t: 'zbierz', x: spot.x, y: spot.y})).toMatch(/daleko/)
    g.put(p, spot.x, spot.y)
    const money = p.money
    expect(g.do(p, {t: 'zbierz', x: spot.x, y: spot.y}).find).toBe(spot.find)
    // Pieniądze daje dopiero kram, i to za wszystko naraz
    expect(p.money).toBe(money)
    expect(p.pocket[spot.find]).toBe(1)
    expect(g.refusal(p, {t: 'zbierz', x: spot.x, y: spot.y})).toMatch(/masz/)
    expect(g.refusal(p, {t: 'zbierz', x: spot.x + 1, y: spot.y})).toMatch(/nic/)
    // Druga osoba ma swoje własne grzyby
    const ola = g.join('ola')
    g.put(ola, spot.x, spot.y)
    g.do(ola, {t: 'zbierz', x: spot.x, y: spot.y})
  })

  it('kram skupuje całą kieszeń, a pustej nie', () => {
    const kram = [...g.world.buildings.values()].find(b => b.type === 'kram')!
    p.pocket = {borowik: 2, szyszka: 1}
    p.goal = 999
    const worth = pocketWorth(p.pocket)
    expect(worth).toBe(2 * findOf('borowik').price + findOf('szyszka').price)
    g.put(p, kram.x + 30, kram.y)
    expect(() => g.do(p, {t: 'sprzedaj-znaleziska', shop: kram.id})).toThrow()
    g.put(p, kram.x, kram.y + 2)
    const {money} = p
    expect(g.do(p, {t: 'sprzedaj-znaleziska', shop: kram.id}).money).toBe(worth)
    expect(p.money).toBe(money + worth)
    expect(p.pocket).toEqual({})
    expect(p.stats.skup).toBe(1)
    expect(g.refusal(p, {t: 'sprzedaj-znaleziska', shop: kram.id})).toMatch(/puste/)
  })
})

describe('psikusy', () => {
  let ola: Player
  beforeEach(() => {
    ola = g.join('ola')
    ola.x = p.x + 4
    ola.y = p.y
  })

  it('trafienie zwalnia na chwilę, a potem jest spokój', () => {
    at('lato', 0.5)
    g.do(p, {t: 'rzuc', x: ola.x, y: ola.y})
    const hit = g
      .events('efekt')
      .map(e => e[1])
      .find(e => e.t === 'rzut')!
    expect(hit).toMatchObject({what: 'pomidor', player: p.id, hit: ola.id})
    expect(p.stats.trafienia).toBe(1)
    expect(ola.stats.trafiony).toBe(1)
    expect(g.game.sessions.get(ola.id)!.slowUntil).toBeGreaterThan(g.now)
    g.run(2)
    g.do(p, {t: 'rzuc', x: ola.x, y: ola.y})
    expect(ola.stats.trafiony).toBe(1)
    g.run(4)
    expect(g.game.sessions.get(ola.id)!.slowUntil).toBeLessThan(g.now)
  })

  it('jednej osoby nie da się dręczyć w kółko', () => {
    at('lato', 0.5)
    let refused = ''
    for (let i = 0; i < 40 && !refused; i++) {
      const result = g.game.act(p.id, {t: 'rzuc', x: ola.x, y: ola.y})
      if (!result.ok) refused = say(result.error)
      g.run(1.3)
    }
    expect(refused).toMatch(/dość/)
    expect(ola.stats.trafiony).toBe(3)
  })

  it('zimą lecą śnieżki, a późną wiosną nie ma czym rzucać', () => {
    at('zima', 0.6)
    g.do(p, {t: 'rzuc', x: ola.x, y: ola.y})
    expect(g.events('efekt').some(e => e[1].t === 'rzut' && e[1].what === 'sniezka')).toBe(true)
    at('wiosna', 0.7)
    expect(g.refusal(p, {t: 'rzuc', x: ola.x, y: ola.y})).toMatch(/Pomidory/)
  })

  it('gest widzą sąsiedzi, a prezent zmienia właściciela', () => {
    g.do(p, {t: 'gest', gesture: 'tanczy'})
    expect(g.events('efekt').some(e => e[1].t === 'gest' && e[1].gesture === 'tanczy')).toBe(true)
    const [mine, theirs] = [p.money, ola.money]
    ola.x = p.x + 2
    g.do(p, {t: 'daj', player: ola.id, money: 50})
    expect([p.money, ola.money]).toEqual([mine - 50, theirs + 50])
    g.run(1)
    expect(g.refusal(p, {t: 'daj', player: ola.id, money: 77})).toMatch(/suma/)
    p.pocket.szyszka = 1
    g.run(1)
    g.do(p, {t: 'daj', player: ola.id, find: 'szyszka'})
    expect(p.pocket.szyszka).toBeUndefined()
    expect(ola.pocket.szyszka).toBe(1)
    p.money = 10_000
    for (let i = 0; i < 9; i++) {
      g.run(1)
      g.game.act(p.id, {t: 'daj', player: ola.id, money: 100})
    }
    expect(p.gave.sum).toBeLessThanOrEqual(GIFTS_A_DAY)
  })
})

describe('pojazdy osobiste', () => {
  it('kupione w szopie wozi szybciej, a serwer pilnuje prędkości', () => {
    const shed = [...g.world.buildings.values()].find(b => b.type === 'szopa')!
    p.money = 5000
    g.put(p, shed.x, shed.y + 1)
    g.do(p, {t: 'kup', shop: shed.id, item: 'gear:rower', count: 1})
    expect(p.gear).toBe('rower')
    expect(g.refusal(p, {t: 'pojazd', gear: 'traktorek'})).toMatch(/nie masz/)

    const walk = (speed: number, seconds: number): number => {
      const row = freeRow(g)
      g.put(p, row.x, row.y)
      g.run(3)
      // Bez zaoszczędzonego zapasu drogi
      Object.assign(g.game.sessions.get(p.id)!, {stride: 0, strideAt: g.now})
      const from = p.x
      let x = p.x
      for (let i = 0; i < seconds * 10; i++) {
        g.run(0.1)
        x += speed / 10
        g.game.walk(p.id, x, p.y, true)
      }
      return p.x - from
    }
    // Latem, bo w zaspie przewaga roweru mieści się w zapasie, jaki serwer daje nogom. Serwer liczy krok razem z pogodą, więc uczciwy klient też.
    at('lato', 0.5)
    const ride = RUN_SPEED * GEARS.rower.field * krokOf(g.game, p)
    const bike = walk(ride, 2.5)
    expect(bike).toBeCloseTo(ride * 2.5, 1)
    g.do(p, {t: 'pojazd', gear: null})
    expect(walk(ride, 2.5)).toBeLessThan(bike)
  })

  it('sanki jeżdżą tylko po śniegu', () => {
    p.gears = ['sanki']
    at('lato', 0.5)
    expect(g.refusal(p, {t: 'pojazd', gear: 'sanki'})).toMatch(/ławka/)
    at('zima', 0.7)
    g.do(p, {t: 'pojazd', gear: 'sanki'})
    expect(g.game.playerInfo(p).gear).toBe('sanki')
    at('wiosna', 0.6)
    expect(p.gear).toBeNull()
  })
})

/** Długi prosty odcinek łąki */
function freeRow(game: TestGame): {x: number; y: number} {
  const home = game.world.towns.get(game.world.spawnTown!)!
  for (let y = home.y - 60; y < home.y + 60; y++) {
    let run = 0
    for (let x = home.x - 80; x < home.x + 80; x++) {
      run = game.game.canStand(x + 0.5, y + 0.5) ? run + 1 : 0
      if (run >= 36) return {x: x - 35, y}
    }
  }
  throw new Error('Nie ma gdzie biegać')
}

describe('wyścig', () => {
  it('wygrywa pierwszy na mecie, a pociąg dyskwalifikuje', () => {
    const line = firstLine(g, p)
    const ola = g.join('ola')
    g.put(p, line.a.x, line.a.y)
    g.put(ola, line.a.x, line.a.y)
    const race = g.do(p, {t: 'wyscig', to: line.b.id}).id!
    g.do(ola, {t: 'dolacz', race})
    expect(g.refusal(ola, {t: 'wyscig', to: line.b.id})).toMatch(/Jeden/)
    g.run(RACE_NOTICE_MS / 1000 + 1)
    const money = p.money
    p.x = line.b.x + 0.5
    p.y = line.b.y + 0.5
    g.game.walk(p.id, p.x, p.y, true)
    expect(p.stats.wygrane).toBe(1)
    expect(p.money).toBeGreaterThan(money + 100)
    g.do(ola, {t: 'poddaj'})
    g.run(2)
    expect(g.game.races.size).toBe(0)
    expect(g.world.noted<Record<string, {name: string}>>('wyscigi', {})).not.toEqual({})
  })

  it('kto nie stoi na starcie, ten odpada', () => {
    const line = firstLine(g, p)
    g.put(p, line.a.x, line.a.y)
    g.do(p, {t: 'wyscig', to: line.b.id})
    g.put(p, line.a.x + 25, line.a.y)
    g.run(RACE_NOTICE_MS / 1000 + 2)
    expect(g.game.races.size).toBe(0)
    expect(p.stats.wygrane).toBeUndefined()
  })
})

describe('tytuły', () => {
  it('przychodzą same, zostają po restarcie i widać je pod imieniem', () => {
    p.stats.grzyby = 24
    g.game.bump(p, 'grzyby')
    expect(p.titles).toEqual(['grzyby'])
    expect(g.game.playerInfo(p).title).toBe('grzyby')
    g.do(p, {t: 'tytul', title: null})
    expect(g.game.playerInfo(p).title).toBeUndefined()
    expect(g.refusal(p, {t: 'tytul', title: 'krety'})).toMatch(/jeszcze/)
  })
})

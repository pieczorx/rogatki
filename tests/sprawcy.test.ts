import {afterEach, describe, expect, it, vi} from 'vitest'
import {audio} from '../src/client/audio/audio.ts'
import {brzmi, Motorki, MOTORKI} from '../src/client/cechy/motorki.ts'
import {ui} from '../src/client/state.ts'
import {ZDANIA} from '../src/client/wypadek.ts'
import {world} from '../src/client/world.ts'
import {hitPeople} from '../src/server/sim/auta.ts'
import {runOver, sprawca} from '../src/server/sim/wypadki.ts'
import type {Auto} from '../src/server/types.ts'
import {GEARS, type GearId} from '../src/shared/characters.ts'
import {poseAt} from '../src/shared/motion.ts'
import type {Me, PlayerInfo} from '../src/shared/protocol.ts'
import {ulice} from './ulice.ts'

describe('napis nad wypadkiem', () => {
  const m = ulice(60)
  m.ulica({x: 2, y: 20}, {x: 50, y: 20})
  const [a, b] = [m.przystanek(8, 20, 2, 4), m.przystanek(44, 20, 2, 4)]
  const czym = (): string | undefined =>
    m.g
      .events('efekt')
      .flatMap(([, e]) => (e.t === 'rozjechany' ? [e.czym] : []))
      .at(-1)

  it('pod autobusem mówi o autobusie, a nie o torach', () => {
    const t = m.autobus('solaris-12', a)
    m.kurs(t, a, b)
    const pieszy = m.g.join('pieszy')
    m.g.put(pieszy, 30, 25)
    expect(m.g.run(40, () => t.motion.v > 4 && poseAt(t.motion).x > 15)).toBe(true)
    // Wchodzi prosto pod koła, bliżej, niż da się wyhamować
    m.g.run(2)
    const p = poseAt(t.motion)
    m.g.game.sessions.get(pieszy.id)!.safeUntil = 0
    m.g.game.carry(pieszy, p.x + 0.3, p.y)
    m.g.game.sessions.get(pieszy.id)!.was = {x: pieszy.x, y: pieszy.y, safe: 0}
    m.g.run(0.3)
    expect(pieszy.stats.rozjechany).toBe(1)
    expect(czym()).toBe('autobus')
    expect(sprawca(t)).toBe('autobus')
  })

  it('auto, ciężarówka i radiowóz to trzy różne sprawy', () => {
    for (const [type, driver, want] of [
      ['maluch', null, 'auto'],
      ['tirowicz', null, 'ciezarowka'],
      ['radiowoz', {kind: 'policja'}, 'radiowoz']
    ] as const) {
      const pieszy = m.g.join(`pieszy-${want}`)
      m.g.run(9)
      m.g.game.carry(pieszy, 30.5, 26.5)
      const auto = {id: 1, type, x: 30.5, y: 26.5, angle: 0, driver} as unknown as Auto
      m.g.run(0.1)
      hitPeople(m.g.game, auto, 30, 26.5, 6, null)
      expect(pieszy.stats.rozjechany, want).toBe(1)
      expect(czym()).toBe(want)
    }
  })

  it('każdy sprawca ma po kilka różnych zdań, a o torach mówią tylko te z szyn', () => {
    const wszystkie = Object.values(ZDANIA).flat()
    expect(new Set(wszystkie).size).toBe(wszystkie.length)
    for (const [kto, list] of Object.entries(ZDANIA)) {
      expect(list.length, kto).toBeGreaterThan(2)
      if (!['pociag', 'drezyna', 'tramwaj'].includes(kto)) expect(list.join(' ')).not.toMatch(/[Tt]or(y|ach|ów)|[Pp]ociąg/)
    }
    const gosc = m.g.join('gosc')
    runOver(m.g.game, gosc, 0, 5)
    expect(czym()).toBe('pociag')
  })
})

describe('motorki', () => {
  afterEach(() => {
    vi.restoreAllMocks()
    world.players.clear()
    ui.me = null
  })

  function nasluch(): {name: string; volume: number; rate: number; stop: boolean}[] {
    const all: {name: string; volume: number; rate: number; stop: boolean}[] = []
    vi.spyOn(audio, 'loop').mockImplementation((name, o) => {
      const one = {name, volume: o?.volume ?? 1, rate: o?.rate ?? 1, stop: false}
      all.push(one)
      return {set: (s: object) => void Object.assign(one, s), stop: () => void (one.stop = true)} as never
    })
    return all
  }
  const gracz = (id: number, gear: GearId | null, x: number): void => {
    const info = {id, name: 'x', x, y: 0, riding: null, gear} as unknown as PlayerInfo
    world.players.set(id, {info, x, y: 0, z: 0, tx: x, ty: 0, run: false, moving: true})
  }

  it('wszystko, co ma silnik, brzmi na postoju i w ruchu, a rower i rolki milczą', () => {
    const ciche: GearId[] = ['rolki', 'deskorolka', 'kon', 'monocykl', 'rower', 'miejski', 'tandem', 'riksza', 'kolarka']
    for (const id of Object.keys(GEARS) as GearId[]) {
      const b = MOTORKI[id]
      expect(!b, id).toBe(ciche.includes(id))
      if (!b) continue
      const [stoi, jedzie] = [brzmi(b, 0), brzmi(b, 1)]
      expect(stoi.volume, id).toBeGreaterThan(0.1)
      expect(jedzie.volume, id).toBeGreaterThan(stoi.volume)
      expect(jedzie.rate, id).toBeGreaterThan(stoi.rate)
      for (const {rate} of [stoi, jedzie]) expect(rate > 0.45 && rate < 2.3, `${id} ${rate}`).toBe(true)
    }
  })

  it('motocykl słyszy ten, kto jedzie, i ten, kto stoi obok, a po zejściu silnik gaśnie', () => {
    const slychac = nasluch()
    ui.me = {id: 1, gear: 'motocykl', riding: null, auto: null, statek: null} as unknown as Me
    gracz(2, 'komarek', 5)
    gracz(3, 'rower', 3)
    gracz(4, 'wespa', 90)
    const motorki = new Motorki()
    const self = {x: 0, y: 0}
    for (let i = 0; i < 60; i++) {
      self.x += 4 / 60
      world.players.get(2)!.x += 3 / 60
      motorki.update(1 / 60, 0, 0, self)
    }
    expect(slychac.map(s => s.name)).toEqual(['silnik-sportowy', 'silnik'])
    const [moj, cudzy] = slychac
    expect(moj!.volume).toBeGreaterThan(cudzy!.volume)
    expect(moj!.rate).toBeGreaterThan(MOTORKI.motocykl!.od)
    expect(cudzy!.volume).toBeGreaterThan(0.1)
    ui.me = {...ui.me, gear: null} as Me
    world.players.delete(2)
    motorki.update(1 / 60, 0, 0, self)
    expect(slychac.every(s => s.stop)).toBe(true)
  })
})

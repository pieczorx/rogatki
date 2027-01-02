import {describe, expect, it} from 'vitest'
import {podgladyOf, znany} from '../src/server/podglad.ts'
import type {Player} from '../src/server/types.ts'
import {CHUNK, chunkAt} from '../src/shared/geo.ts'
import {bezObcych, joinWire, readWire, WireWriter} from '../src/shared/wire.ts'
import {TestGame} from './pomoc.ts'
import {ulice} from './ulice.ts'

const DALEKO = CHUNK * 20
function daleko(): {g: TestGame; ala: Player; key: number; at: {x: number; y: number}} {
  const g = new TestGame()
  const ala = g.join('Ala')
  const at = {x: Math.floor(ala.x) + DALEKO, y: Math.floor(ala.y)}
  const key = chunkAt(at.x, at.y)
  return {g, ala, key, at}
}
const poznaj = (g: TestGame, p: Player, ...at: {x: number; y: number}[]): void => {
  for (const {x, y} of at) g.game.sessions.get(p.id)!.explored.add(chunkAt(x, y))
}
const kawalki = (g: TestGame, p: Player): {cx: number; cy: number; players: {id: number}[]}[] =>
  g.sent.filter(s => s.to === `gracz:${p.id}` && s.event[0] === 'kawalek').map(s => s.event[1] as never)

describe('podgląd dalekiego miejsca', () => {
  it('przysyła tylko to, co gracz zna z mapy, i sam się kończy', () => {
    const {g, ala, key, at} = daleko()
    expect(g.refusal(ala, {t: 'podejrzyj', at})).toContain('mapie')
    expect(podgladyOf(g.game).size).toBe(0)
    poznaj(g, ala, at, {x: at.x + CHUNK, y: at.y})
    g.sent.length = 0
    g.do(ala, {t: 'podejrzyj', at})
    expect(kawalki(g, ala)).toHaveLength(2)
    expect(g.game.watched.get(key)).toBe(1)
    g.run(45)
    expect(podgladyOf(g.game).size).toBe(0)
    expect(g.game.watched.has(key)).toBe(false)
  })

  it('nowe miejsce zastępuje stare, a wyjście z gry niczego po sobie nie zostawia', () => {
    const {g, ala, key, at} = daleko()
    const dalej = {x: at.x, y: at.y + DALEKO}
    poznaj(g, ala, at, dalej)
    g.do(ala, {t: 'podejrzyj', at})
    expect(g.refusal(ala, {t: 'podejrzyj', at: dalej})).toContain('Powoli')
    g.run(2)
    g.do(ala, {t: 'podejrzyj', at: dalej})
    expect(g.game.watched.has(key)).toBe(false)
    g.game.leave(ala.id)
    expect(g.game.watched.size).toBe(0)
  })

  it('kto patrzy na znajomego, prosi co chwilę od nowa: podgląd trwa, a tego samego nie dostaje drugi raz', () => {
    const {g, ala, key, at} = daleko()
    const obok = {x: at.x + CHUNK, y: at.y}
    poznaj(g, ala, at, obok)
    g.do(ala, {t: 'podejrzyj', at})
    for (let i = 0; i < 4; i++) {
      g.run(25)
      g.sent.length = 0
      // Raz stoi, a raz przechodzi do sąsiedniego kawałka i z powrotem
      g.do(ala, {t: 'podejrzyj', at: i % 2 ? at : obok})
      expect(kawalki(g, ala)).toEqual([])
      expect(g.game.watched.get(key)).toBe(1)
    }
    g.do(ala, {t: 'podejrzyj', at: null})
    expect(g.game.watched.has(key)).toBe(false)
  })

  it('nie zdradza, gdzie stoi ktoś obcy, a znajomego pokazuje', () => {
    const {g, ala, at} = daleko()
    const [ola, obcy] = [g.join('Ola'), g.join('Obcy')]
    ala.friends = [ola.id]
    ola.friends = [ala.id]
    for (const p of [ola, obcy]) g.put(p, at.x, at.y)
    poznaj(g, ala, at)
    g.sent.length = 0
    g.do(ala, {t: 'podejrzyj', at})
    expect(kawalki(g, ala).flatMap(k => k.players.map(p => p.id))).toEqual([ola.id])

    const w = new WireWriter()
    w.player({id: obcy.id, x: 1, y: 2, run: false})
    w.train(7, {x: 1, y: 2, seg: 0, d: 0, v: 1, target: 1, acc: 1, brake: 1, dirs: [1, 2, 3]} as never)
    w.player({id: ola.id, x: 3, y: 4, run: true})
    w.auto({id: 9, x: 1, y: 1, angle: 0, v: 0})
    const steps = readWire(joinWire(0, [bezObcych(w.take(), id => znany(g.game, ala, id))]))
    expect(steps.players.map(p => p.id)).toEqual([ola.id])
    expect([steps.trains.map(t => t.id), steps.autos.map(a => a.id)]).toEqual([[7], [9]])
  })

  it('autobus w dalekim miejscu nie psuje reszty paczki', () => {
    const m = ulice(50)
    m.ulica({x: 2, y: 10}, {x: 44, y: 10})
    const [a, b] = [m.przystanek(6, 10, 2, 4), m.przystanek(40, 10, 2, 4)]
    const t = m.autobus('solaris-12', a)
    m.kurs(t, a, b)
    m.g.run(20, () => t.motion.v > 2)
    expect(t.motion.szlak).toBeTruthy()

    const w = new WireWriter()
    w.player({id: 50, x: 1, y: 2, run: false})
    w.train(t.id, t.motion)
    w.auto({id: 9, x: 3, y: 1, angle: 0, v: 0})
    w.statek({id: 12, x: 5, y: 1, angle: 1, v: 2})
    w.train(t.id + 1, t.motion)
    w.player({id: 51, x: 3, y: 4, run: true})
    const steps = readWire(joinWire(0, [bezObcych(w.take(), id => id === 51)]), m.g.world.mapa)
    expect(steps.players.map(p => p.id)).toEqual([51])
    expect(steps.trains.map(s => s.id)).toEqual([t.id, t.id + 1])
    expect([steps.autos.map(s => s.id), steps.statki.map(s => s.id)]).toEqual([[9], [12]])
    expect(steps.trains[0]!.motion.target).toBeCloseTo(t.motion.target, 2)
  })
})

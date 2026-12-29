import {describe, expect, it} from 'vitest'
import type {Player} from '../src/server/types.ts'
import {TestGame} from './pomoc.ts'

function troje(): {g: TestGame; ala: Player; ola: Player; obcy: Player} {
  const g = new TestGame()
  const [ala, ola, obcy] = [g.join('Ala'), g.join('Ola'), g.join('Obcy')]
  ala.friends = [ola.id]
  ola.friends = [ala.id]
  return {g, ala, ola, obcy}
}
const znaki = (g: TestGame, komu: Player): unknown[] =>
  g.sent.filter(s => s.to === `gracz:${komu.id}` && s.event[0] === 'znak').map(s => s.event.slice(1))

describe('znacznik dla znajomych', () => {
  it('dostają go tylko znajomi, a po zdjęciu znika', () => {
    const {g, ala, ola, obcy} = troje()
    g.do(ala, {t: 'znak', at: {x: 12, y: -7}})
    expect(znaki(g, ola)).toEqual([[ala.id, {x: 12, y: -7}]])
    expect(znaki(g, obcy)).toEqual([])
    expect(g.do(ola, {t: 'telefon'}).phone!.friends[0]!.znak).toEqual({x: 12, y: -7})
    g.run(1)
    g.do(ala, {t: 'znak', at: null})
    expect(znaki(g, ola).at(-1)).toEqual([ala.id, null])
    expect(g.do(ola, {t: 'telefon'}).phone!.friends[0]!.znak).toBeUndefined()
  })

  it('znika razem z tym, kto wychodzi z gry', () => {
    const {g, ala, ola} = troje()
    g.do(ala, {t: 'znak', at: {x: 1, y: 2}})
    g.game.leave(ala.id)
    expect(znaki(g, ola).at(-1)).toEqual([ala.id, null])
  })

  it('zablokowana osoba nic nie widzi, a jednostronna znajomość nie wystarcza', () => {
    const {g, ala, ola} = troje()
    ala.blocked = [ola.id]
    g.do(ala, {t: 'znak', at: {x: 1, y: 2}})
    expect(znaki(g, ola)).toEqual([])
    ala.blocked = []
    ola.friends = []
    g.run(1)
    g.do(ala, {t: 'znak', at: {x: 3, y: 2}})
    expect(znaki(g, ola)).toEqual([])
  })

  it('nie da się nim zasypać znajomych ani wysłać byle czego', () => {
    const {g, ala, ola} = troje()
    g.do(ala, {t: 'znak', at: {x: 1, y: 2}})
    expect(g.refusal(ala, {t: 'znak', at: {x: 2, y: 2}})).toContain('leci')
    for (let i = 0; i < 5; i++) {
      g.run(1)
      g.do(ala, {t: 'znak', at: {x: 10 + i, y: 2}})
    }
    expect(g.sent.filter(s => s.to === `gracz:${ola.id}` && JSON.stringify(s.event).includes('pokazuje ci miejsce'))).toHaveLength(1)
    g.run(1)
    expect(() => g.refusal(ala, {t: 'znak', at: {x: 1e9, y: 0}})).not.toThrow()
    expect(() => g.refusal(ala, {t: 'znak', at: 'tam'} as never)).not.toThrow()
    expect(() => g.refusal(ala, {t: 'znak'} as never)).not.toThrow()
  })
})

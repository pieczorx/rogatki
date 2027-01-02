import {describe, expect, it} from 'vitest'
import {stepSekretyRuchu} from '../src/server/sim/sekrety-ruch.ts'
import {wszystkiePlany} from '../src/server/sim/sekrety/rezyser.ts'
import {TestGame} from './pomoc.ts'

const SAME_Z_SIEBIE = new Set<string>(wszystkiePlany().map(({co}) => co))

/** Ile scenek zobaczy ktoś przez tyle minut; `chodzi` robi krok co kilkanaście sekund */
function graj(minut: number, chodzi: boolean): number {
  const g = new TestGame()
  const p = g.join('ala')
  const start = g.game.time
  for (let s = 0; s < minut * 60; s++) {
    g.game.time = start + s * 1000
    if (chodzi && s % 15 === 0) p.x += s % 30 ? 0.5 : -0.5
    for (let i = 0; i < 10; i++) {
      g.game.tick++
      stepSekretyRuchu(g.game)
    }
  }
  return (p.sekrety ?? []).filter(id => SAME_Z_SIEBIE.has(id)).length
}

describe('tempo sekretów', () => {
  it('kto odszedł od komputera, zdąży zobaczyć najwyżej jedną scenkę', () => {
    expect(graj(180, false)).toBeLessThanOrEqual(1)
  })

  it('kto gra, widzi coś nowego kilka razy na kilka godzin, a nie wszystko w jeden wieczór', () => {
    const ile = graj(180, true)
    expect(ile).toBeGreaterThan(0)
    expect(ile).toBeLessThan(SAME_Z_SIEBIE.size * 0.7)
  })
})

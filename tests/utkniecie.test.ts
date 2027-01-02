import {describe, expect, it} from 'vitest'
import {wyjscie} from '../src/server/do/utkniecie.ts'
import type {Player} from '../src/server/types.ts'
import {distance} from '../src/shared/geo.ts'
import {NAJDALEJ, PRZERWA_MS, UTKNIECIE_MS} from '../src/shared/utkniecie.ts'
import {TestGame} from './pomoc.ts'

/** Zaułek na jedno pole: wszystko dookoła zastawione */
function zaulek(): {g: TestGame; p: Player; x: number; y: number} {
  const g = new TestGame()
  const p = g.join('Ala')
  const t = g.world.towns.get(g.world.spawnTown!)!
  g.put(p, t.x, t.y)
  const [x, y] = [Math.floor(p.x), Math.floor(p.y)]
  const prawdziwe = g.world.blocked.bind(g.world)
  g.world.blocked = (bx, by) => (Math.max(Math.abs(bx - x), Math.abs(by - y)) === 1 ? true : prawdziwe(bx, by))
  return {g, p, x, y}
}

describe('nie mogę się ruszyć', () => {
  it('po odliczaniu stawia w najbliższym miejscu, z którego da się dokądś pójść', () => {
    const {g, p} = zaulek()
    const [x, y] = [p.x, p.y]
    g.do(p, {t: 'utkniecie'})
    g.run(UTKNIECIE_MS / 1000 - 1.5)
    expect([p.x, p.y]).toEqual([x, y])
    g.run(3)
    const daleko = distance(p.x, p.y, x, y)
    expect(daleko).toBeGreaterThan(1.4)
    expect(daleko).toBeLessThanOrEqual(NAJDALEJ)
    expect(g.game.canStand(p.x, p.y)).toBe(true)
  })

  it('krok odwołuje prośbę, a druga musi poczekać', () => {
    const {g, p} = zaulek()
    g.do(p, {t: 'utkniecie'})
    p.x += 1
    const x = p.x
    g.run(8)
    expect(p.x).toBe(x)
    // Skoro nikogo nie przeniosło, przerwa się nie zaczęła
    g.do(p, {t: 'utkniecie'})
    g.run(8)
    expect(g.refusal(p, {t: 'utkniecie'})).toContain('min')
    g.run(1)
    g.now += PRZERWA_MS
    g.run(1)
    g.do(p, {t: 'utkniecie'})
  })

  it('nie zdejmuje z podnoszonego mostu', () => {
    const {g, p} = zaulek()
    Object.assign(p, {wisi: {most: 1, m: 0.5}})
    expect(g.refusal(p, {t: 'utkniecie'})).toContain('Most odda')
  })

  it('nie pomaga uciec przed policją ani wysiąść w biegu', () => {
    const {g, p} = zaulek()
    p.wanted = {} as never
    expect(g.refusal(p, {t: 'utkniecie'})).toContain('mandat')
    p.wanted = null
    p.auto = 5
    expect(g.refusal(p, {t: 'utkniecie'})).toContain('wysiąść')
    p.auto = null
  })

  it('miejsce z gry gracza liczy się tylko blisko i tylko wolne', () => {
    const {g, p, x, y} = zaulek()
    const samo = wyjscie(g.game, p, null)!
    expect(wyjscie(g.game, p, {x: x + 400, y})).toEqual(samo)
    // To pole jest zastawione, więc podpowiedź przepada
    expect(wyjscie(g.game, p, {x: x + 1, y: y + 1})).toEqual(samo)
    const dalej = {x: samo.x + Math.sign(samo.x - x) * 2, y: samo.y + Math.sign(samo.y - y) * 2}
    if (g.game.canStand(dalej.x + 0.5, dalej.y + 0.5) && !g.world.blocked(dalej.x, dalej.y)) expect(wyjscie(g.game, p, dalej)).toEqual(dalej)
  })
})

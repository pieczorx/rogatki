import {beforeEach, describe, expect, it} from 'vitest'
import type {Player} from '../src/server/types.ts'
import {PAGE_IDS, PAGES, pageStamps, STAMP_IDS} from '../src/shared/album.ts'
import {DAY_MS} from '../src/shared/climate.ts'
import {ghostAt, planFor} from '../src/shared/events.ts'
import {buyFirst, firstLine, TestGame} from './pomoc.ts'

let g: TestGame
let p: Player

beforeEach(() => {
  g = new TestGame()
  p = g.join('ala')
})

describe('album', () => {
  it('ma sześć stron po kilka stempli i każdy należy do jednej', () => {
    expect(PAGE_IDS.map(id => pageStamps(id).length).reduce((a, b) => a + b, 0)).toBe(STAMP_IDS.length)
    for (const id of PAGE_IDS) expect(pageStamps(id).length).toBeGreaterThanOrEqual(7)
  })

  it('stempel dostaje się raz i tylko za to, co naprawdę jest obok', () => {
    expect(g.refusal(p, {t: 'zdjecie', stamp: 'drezyna'})).toMatch(/załapać/)
    const line = firstLine(g, p)
    buyFirst(g, p, line)
    g.run(1)
    const money = p.money
    g.do(p, {t: 'zdjecie', stamp: 'drezyna'})
    expect(p.album).toEqual(['drezyna'])
    expect(p.money).toBeGreaterThan(money)
    g.run(1)
    expect(g.refusal(p, {t: 'zdjecie', stamp: 'drezyna'})).toMatch(/już/)
    expect(g.refusal(p, {t: 'zdjecie', stamp: 'tramwaj'})).toMatch(/załapać/)
    expect(g.refusal(p, {t: 'zdjecie', stamp: 'constructor' as 'tramwaj'})).toMatch(/nie ma/)
  })

  it('pełna strona płaci osobno', () => {
    p.album = pageStamps('pociagi').filter(id => id !== 'drezyna')
    buyFirst(g, p, firstLine(g, p))
    g.run(1)
    const money = p.money
    expect(g.do(p, {t: 'zdjecie', stamp: 'drezyna'}).page).toBe('pociagi')
    expect(p.money).toBeGreaterThanOrEqual(money + PAGES.pociagi.reward)
    expect(p.pages).toEqual(['pociagi'])
  })

  it('widmo da się złapać tylko wtedy, gdy przejeżdża obok', () => {
    let day = Math.floor(g.now / DAY_MS)
    while (planFor(day).kind !== 'widmo') day++
    g.now = planFor(day).from - 30_000
    g.run(1.1)
    expect(g.game.event?.kind).toBe('widmo')
    expect(g.refusal(p, {t: 'zdjecie', stamp: 'widmo'})).toMatch(/załapać/)
    g.run(31)
    const ghost = ghostAt(g.game.event!, g.now)
    p.x = ghost.x
    p.y = ghost.y
    g.do(p, {t: 'zdjecie', stamp: 'widmo'})
    expect(p.stats.sensacje).toBe(1)
  })
})

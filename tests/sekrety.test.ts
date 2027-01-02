import {describe, expect, it} from 'vitest'
import {DZIALY_SEKRETOW, PUNKTY_ZA_SEKRET, SEKRET_IDS, sekretOf} from '../src/shared/sekrety/index.ts'
import {act} from '../src/server/actions.ts'
import {sekret, sekretObok} from '../src/server/do/sekrety.ts'
import {TestGame} from './pomoc.ts'

describe('sekrety', () => {
  it('każdy ma dział, nazwę, opis i trop, a nazwy się nie powtarzają', () => {
    for (const id of SEKRET_IDS) {
      const s = sekretOf(id)
      expect(DZIALY_SEKRETOW, id).toHaveProperty(s.dzial)
      for (const t of [s.nazwa, s.opis, s.trop]) expect(t.trim(), id).not.toBe('')
      expect(s.trop, id).not.toContain(s.nazwa)
    }
    expect(new Set(SEKRET_IDS.map(id => sekretOf(id).nazwa)).size).toBe(SEKRET_IDS.length)
  })

  it('liczy się tylko pierwszy raz', () => {
    const g = new TestGame()
    const p = g.join('ala')
    const xp = p.xp
    expect(sekret(g.game, p, 'teslunia')).toBe(true)
    expect(sekret(g.game, p, 'teslunia')).toBe(false)
    expect(p.sekrety).toEqual(['teslunia'])
    expect(p.stats.sekrety).toBe(1)
    expect(p.xp - xp).toBe(PUNKTY_ZA_SEKRET)
    expect(p.punkty?.sekrety).toBe(PUNKTY_ZA_SEKRET)
  })

  it('widzą go tylko ci, którzy stoją blisko', () => {
    const g = new TestGame()
    const [ala, olek] = [g.join('ala'), g.join('olek')]
    olek.x = ala.x + 60
    sekretObok(g.game, 'teslunia', ala.x, ala.y)
    expect(ala.sekrety).toEqual(['teslunia'])
    expect(olek.sekrety ?? []).toEqual([])
  })

  it('przeglądarka zgłasza tylko to, co dzieje się na ekranie', () => {
    const g = new TestGame()
    const p = g.join('ala')
    expect(() => act(g.game, p, {t: 'sekret', id: 'teslunia'})).toThrow()
    act(g.game, p, {t: 'sekret', id: 'zawroty'})
    expect(p.sekrety).toEqual(['zawroty'])
  })
})

import {describe, expect, it} from 'vitest'
import {statekSeats} from '../src/client/render/statki/index.ts'
import {miejscaTlumu, NAJWIECEJ} from '../src/client/render/statki/tlum.ts'
import {liniowy, ludziNa, STATEK_LIST, statekType} from '../src/shared/catalog/statki.ts'

const promy = STATEK_LIST.filter(t => liniowy(t) && t.ludzi)

describe('pasażerowie na pokładach', () => {
  it.each(promy.map(t => t.id))('%s: każdy stoi na swoim miejscu, w obrysie statku i nie na pasie dla aut', id => {
    const {length, width, auta, poklad} = statekType(id)
    const tlum = miejscaTlumu(id)
    expect(tlum.length).toBeLessThanOrEqual(NAJWIECEJ)
    // Drugie pytanie oddaje te same miejsca, więc nikt nie przeskakuje co klatkę
    expect(miejscaTlumu(id)).toBe(tlum)
    const wszyscy = [...statekSeats(id), ...tlum]
    for (const [i, m] of tlum.entries()) {
      expect(Math.abs(m.x)).toBeLessThanOrEqual(length / 2)
      expect(Math.abs(m.z)).toBeLessThanOrEqual(width / 2)
      expect(m.y).toBeGreaterThan(0)
      const obok = wszyscy.filter((o, k) => k !== statekSeats(id).length + i && Math.abs(o.y - m.y) < 0.2)
      expect(obok.every(o => Math.hypot(o.x - m.x, o.z - m.z) > 0.14)).toBe(true)
      if (auta && poklad && Math.abs(m.y - poklad.h) < 0.2) expect(Math.abs(m.z) > poklad.pol || m.x < poklad.od || m.x > poklad.do).toBe(true)
    }
  })

  it('na dużym promie widać tłum, a nie kilkanaście osób', () => {
    for (const t of promy) {
      const widac = statekSeats(t.id).length + miejscaTlumu(t.id).length
      if (ludziNa(t) >= 40) expect(widac, t.id).toBeGreaterThanOrEqual(t.id === 'wodolot' ? 12 : 32)
    }
  })
})

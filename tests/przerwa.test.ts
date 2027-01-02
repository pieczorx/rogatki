import {describe, expect, it} from 'vitest'
import {say} from '../src/shared/i18n/tlumacz.ts'
import {Plac} from './plac.ts'

// Przerwany tor pokazuje miejsce, w którym brakuje szyn, a nie przystanek na jego końcu

const DIESEL = 'sa133'

describe('miejsce przerwy w torze', () => {
  it('pojedyncze zabrane pole widać co do pola, z obu stron tak samo', () => {
    for (const x of [30, 100]) {
      const g = new Plac()
      g.tor([
        [0, 0],
        [140, 0]
      ])
      const [a, b] = [g.stop('A', 10), g.stop('B', 130)]
      const t = g.pociag(DIESEL, x)
      g.put(g.p, a.x + 52, a.y + 2)
      g.do(g.p, {t: 'zburz-tor', layer: 'rail', tiles: [[a.x + 52, a.y]]})
      const reach = g.do(g.p, {t: 'zasieg', train: t.id, stops: [a.id, b.id], tryb: 'wahadlo'}).reach!
      expect(reach.why).toMatchObject({x: a.x + 52, y: a.y, rada: 'tor'})
      expect(say(reach.why!.text)).toBe(`Tor do przystanku ${x === 30 ? 'B' : 'A'} jest przerwany: brakuje 1 pola.`)
    }
  })

  it('długa przerwa pokazuje koniec toru, od którego trzeba budować', () => {
    const g = new Plac()
    g.tor([
      [0, 0],
      [40, 0]
    ])
    g.tor([
      [70, 0],
      [120, 0]
    ])
    const [a, b] = [g.stop('A', 10), g.stop('B', 110)]
    const t = g.pociag(DIESEL, 20)
    const reach = g.do(g.p, {t: 'zasieg', train: t.id, stops: [a.id, b.id], tryb: 'wahadlo'}).reach!
    expect(reach.why).toMatchObject({x: a.x + 30, y: a.y})
    expect(say(reach.why!.text)).toContain('brakuje 29 pól')
  })

  it('tory obok siebie, ale bez rozjazdu: pokazuje, gdzie się nie zrosły', () => {
    const g = new Plac()
    g.tor([
      [0, 0],
      [60, 0]
    ])
    g.tor([
      [61, 1],
      [120, 1]
    ])
    const [a, b] = [g.stop('A', 10), g.stop('B', 110, 1)]
    const t = g.pociag(DIESEL, 20)
    const reach = g.do(g.p, {t: 'zasieg', train: t.id, stops: [a.id, b.id], tryb: 'wahadlo'}).reach!
    expect(say(reach.why!.text)).toBe('Tor do przystanku B leży tuż obok, ale nie jest połączony.')
    expect(Math.abs(reach.why!.x - (a.x + 50))).toBeLessThan(2)
  })

  it('po naprawie i nowej przerwie pokazuje nowe miejsce', () => {
    const g = new Plac()
    g.tor([
      [0, 0],
      [140, 0]
    ])
    const [a, b] = [g.stop('A', 10), g.stop('B', 130)]
    const t = g.pociag(DIESEL, 20)
    const gdzie = (x: number): number | undefined => {
      g.put(g.p, a.x + x, a.y + 2)
      g.do(g.p, {t: 'zburz-tor', layer: 'rail', tiles: [[a.x + x, a.y]]})
      const at = g.do(g.p, {t: 'zasieg', train: t.id, stops: [a.id, b.id], tryb: 'wahadlo'}).reach!.why?.x
      g.tor([
        [10 + x - 1, 0],
        [10 + x + 1, 0]
      ])
      return at
    }
    expect(gdzie(40)).toBe(a.x + 40)
    expect(g.do(g.p, {t: 'zasieg', train: t.id, stops: [a.id, b.id], tryb: 'wahadlo'}).reach!.why).toBeNull()
    expect(gdzie(70)).toBe(a.x + 70)
  })
})

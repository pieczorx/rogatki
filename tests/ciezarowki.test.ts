import {beforeAll, describe, expect, it} from 'vitest'
import type {Building, Station, Train} from '../src/server/types.ts'
import {paliwoNaPole} from '../src/shared/surowce.ts'
import {dodajProbna, PROBNA} from './surowce-pomoc.ts'
import {type Ulice, ulice} from './ulice.ts'

beforeAll(dodajProbna)

function miasto(): Ulice & {a: Station; b: Station; wiata: Station; postaw: (type: string, x: number, y: number) => Building} {
  const m = ulice(120)
  m.ulica({x: 0, y: 10}, {x: 110, y: 10})
  return {
    ...m,
    a: m.przystanek(10, 10, 2, 4, 'bus-rampa'),
    b: m.przystanek(100, 10, 2, 4, 'bus-rampa'),
    wiata: m.przystanek(50, 10, 2, 4),
    postaw: (type, x, y) => {
      const b: Building = {id: m.g.world.newId(), type, x, y, town: null, owner: m.p.id, stock: {}, staff: 1}
      m.g.world.addBuilding(b)
      return b
    }
  }
}
const ladunek = (t: Train): number => t.cars[0]!.load?.amount ?? 0

describe('ciężarówka', () => {
  it('kupuje się ją przy rampie, a nie przy zwykłym przystanku, i autobus też wie, gdzie jego miejsce', () => {
    const m = miasto()
    const {g, p, a, wiata} = m
    g.put(p, wiata.x, wiata.y + 1)
    expect(g.refusal(p, {t: 'kup-pociag', vehicle: PROBNA.id, station: wiata.id})).toBe('Ciężarówka potrzebuje rampy przy ulicy')
    const t = m.autobus(PROBNA.id, a)
    expect(t.layer).toBe('bus')
    expect(g.refusal(p, {t: 'kup-pociag', vehicle: 'jelcz-m11', station: a.id})).toMatch(/czeka sam towar|Nie ma takiego/)
    expect(g.refusal(p, {t: 'zatrudnij', train: t.id, stops: [a.id, wiata.id]})).toBe('Ciężarówka potrzebuje rampy przy ulicy')
    expect(g.refusal(p, {t: 'kup-wagon', train: t.id, vehicle: 'towarowy-eaos'})).toMatch(/Do ciężarówki niczego/)
  })

  it('wozi towar między rampami, nie zabiera ludzi, nie staje po drodze i płaci za paliwo', () => {
    const m = miasto()
    const {g, p, a, b, wiata} = m
    m.postaw('odkrywka', 10, 13)
    const huta = m.postaw('huta', 100, 13)
    wiata.waiting = {[b.id]: 20}
    const t = m.autobus(PROBNA.id, a)
    m.kurs(t, a, b)
    let [przyWiacie, ktosJechal] = [false, false]
    const jechal = g.run(400, () => {
      ktosJechal ||= t.groups.length > 0
      if (t.status === 'stacja' && Math.abs(g.game.trainSpot(t).x - wiata.x) < 5) przyWiacie = true
      return (huta.stock.ruda ?? 0) >= 40
    })
    expect(jechal).toBe(true)
    expect(przyWiacie).toBe(false)
    expect(ktosJechal).toBe(false)
    expect(p.stats.autobusy ?? 0).toBe(0)
    const paliwo = p.ksiega?.razem.minus.pojazdy ?? 0
    // Dwa kursy tam i z powrotem to jakieś 360 pól
    expect(paliwo - PROBNA.price).toBeGreaterThan(paliwoNaPole(PROBNA) * 150)
  })

  it('laweta stawia ją przy rampie, a kurs, który ułożyła gra, omija zwykłe przystanki', () => {
    const m = miasto()
    const {g, p, a, b, wiata} = m
    m.postaw('odkrywka', 10, 13)
    m.postaw('huta', 100, 13)
    const t = m.autobus(PROBNA.id, a)
    g.put(p, b.x, b.y + 1)
    expect(g.refusal(p, {t: 'przywolaj', train: t.id, station: wiata.id})).toBe('Ciężarówka potrzebuje rampy przy ulicy')
    g.do(p, {t: 'przywolaj', train: t.id, station: b.id})
    expect(Math.abs(g.game.trainSpot(t).x - b.x)).toBeLessThan(4)
    g.do(p, {t: 'przywolaj', train: t.id, station: a.id})
    let uklad = g.do(p, {t: 'uloz-kurs', train: t.id})
    for (let i = 0; i < 300 && uklad.pending; i++) {
      g.run(0.1)
      uklad = g.do(p, {t: 'uloz-kurs', train: t.id})
    }
    expect(uklad.uklad!.stops.map(s => s.id).sort()).toEqual([a.id, b.id].sort())
    m.kurs(t, a, b)
    expect(g.run(200, () => ladunek(t) > 0)).toBe(true)
  })

  it('sprzedana z towarem niczego nie gubi', () => {
    const m = miasto()
    const {g, p, a} = m
    const t = m.autobus(PROBNA.id, a)
    t.cars[0]!.load = {goods: 'ruda', amount: 22}
    g.do(p, {t: 'sprzedaj-pociag', train: t.id})
    expect(a.cargo.ruda).toBe(22)
  })
})

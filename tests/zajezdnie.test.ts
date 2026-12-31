import {describe, expect, it} from 'vitest'
import type {Building, Train} from '../src/server/types.ts'
import {World} from '../src/server/world.ts'
import {osPojazdu} from '../src/server/sim/autobusy.ts'
import {VEHICLE_LIST, vehicle} from '../src/shared/catalog/vehicles.ts'
import {buildingType} from '../src/shared/catalog/buildings.ts'
import {poseAt} from '../src/shared/motion.ts'
import {cenaPojazdu, dowoz, stanowiska, ZAJEZDNIE, zajezdnia, zZajezdni} from '../src/shared/zajezdnie.ts'
import {dajMaterialy, dokoncz} from './pomoc.ts'
import {przenikaja, ulice, type Ulice} from './ulice.ts'

/** Zajezdnia na północ od ulicy, frontem do niej, i dwa przystanki po bokach */
function baza(
  type = 'zajezdnia-autobusowa',
  przekroj = 0
): Ulice & {b: Building; a: ReturnType<Ulice['przystanek']>; c: ReturnType<Ulice['przystanek']>} {
  const m = ulice(60)
  m.ulica({x: 2, y: 20}, {x: 50, y: 20}, przekroj)
  const {size} = buildingType(type)
  m.g.put(m.p, 20, 20)
  dajMaterialy(m.g, m.p, type)
  const {id} = m.g.do(m.p, {t: 'budynek', type, x: 18, y: 20 - size, turn: 0})
  dokoncz(m.g)
  return {...m, b: m.g.world.buildings.get(id!)!, a: m.przystanek(8, 20, 2, 4), c: m.przystanek(44, 20, 2, 4)}
}
const kup = (m: ReturnType<typeof baza>, type: string): Train => {
  m.g.put(m.p, m.b.x + 1, 20)
  return m.g.world.trains.get(m.g.do(m.p, {t: 'kup-pociag', vehicle: type, depot: m.b.id}).id!)!
}

describe('zajezdnia', () => {
  it('sprzedaje taniej niż przystanek, bo nie trzeba niczego dowozić', () => {
    const m = baza()
    const v = vehicle('ikarus-260')
    m.g.put(m.p, m.a.x, m.a.y)
    let money = m.p.money
    m.g.do(m.p, {t: 'kup-pociag', vehicle: v.id, station: m.a.id})
    const drozej = money - m.p.money
    money = m.p.money
    kup(m, v.id)
    expect(money - m.p.money).toBe(v.price)
    expect(drozej).toBe(cenaPojazdu(v, false))
    expect(drozej).toBeGreaterThan(v.price)
  })

  it('stawia autobusy na placu, każdy na swoim miejscu, a gdy brak miejsca, odmawia', () => {
    for (const type of ['zajezdnia-autobusowa', 'zajezdnia-autobusowa-duza']) {
      const m = baza(type)
      const all = zajezdnia(type)!.stanowiska.map(() => kup(m, 'ikarus-280'))
      for (const t of all) for (const q of osPojazdu(t)) expect(m.g.world.mapa.ziemia(Math.floor(q.x), Math.floor(q.y))).toBeNull()
      expect(przenikaja(m)).toEqual([])
      const money = m.p.money
      expect(m.g.refusal(m.p, {t: 'kup-pociag', vehicle: 'gimbus', depot: m.b.id})).toContain('nie ma wolnego miejsca')
      expect(m.p.money).toBe(money)
    }
  })

  for (const przekroj of [0, 4])
    it(`z placu wyjeżdża się na prawy pas i jedzie w kurs, także po restarcie (przekrój ${przekroj})`, () => {
      const m = baza('zajezdnia-autobusowa', przekroj)
      const all = ['ikarus-280', 'gimbus', 'solaris-12', 'ogorek'].map(type => kup(m, type))
      const bylo = all.map(t => poseAt(t.motion))
      m.g.run(5)
      m.g.world.save()
      const back = new World(m.g.world.store, 1)
      for (const [i, t] of all.entries()) {
        const p = poseAt(back.trains.get(t.id)!.motion)
        expect(Math.hypot(p.x - bylo[i]!.x, p.y - bylo[i]!.y)).toBeLessThan(0.05)
        expect(back.trains.get(t.id)!.motion.szlak!.odc.length).toBe(t.motion.szlak!.odc.length)
      }
      for (const t of all) m.kurs(t, m.a, m.c)
      const kursy = new Map(all.map(t => [t, new Set<number>()]))
      m.g.run(150, () => {
        for (const t of all) if (t.status === 'stacja') kursy.get(t)!.add(t.next)
      })
      for (const t of all) expect(kursy.get(t)!.size, t.name).toBe(2)
      expect(przenikaja(m)).toEqual([])
    })

  it('sprzedaje tylko swoje pojazdy, tylko właścicielowi i tylko z bliska', () => {
    const m = baza()
    m.g.put(m.p, 20, 20)
    expect(m.g.refusal(m.p, {t: 'kup-pociag', vehicle: 'ziu-9', depot: m.b.id})).toContain('takich nie mają')
    expect(m.g.refusal(m.p, {t: 'kup-pociag', vehicle: 'drezyna', depot: m.b.id})).toContain('takich nie mają')
    m.g.put(m.p, 50, 20)
    expect(m.g.refusal(m.p, {t: 'kup-pociag', vehicle: 'gimbus', depot: m.b.id})).toContain('podejść')
    const obcy = m.g.join('obcy')
    Object.assign(obcy, {money: 1e6, level: 30})
    m.g.put(obcy, 20, 20)
    expect(m.g.refusal(obcy, {t: 'kup-pociag', vehicle: 'gimbus', depot: m.b.id})).toContain('cudza')
  })

  it('w zajezdni można też sprzedać i ulepszyć, a zburzyć da się dopiero pustą', () => {
    const m = baza()
    const t = kup(m, 'gimbus')
    m.g.put(m.p, 20, 20)
    expect(m.g.refusal(m.p, {t: 'zburz-budynek', id: m.b.id})).toContain('autobus')
    m.g.do(m.p, {t: 'sprzedaj-pociag', train: t.id})
    m.g.do(m.p, {t: 'zburz-budynek', id: m.b.id})
    expect(m.g.world.buildings.has(m.b.id)).toBe(false)
  })

  it('stanowiska obracają się razem z budynkiem i zawsze patrzą na zewnątrz', () => {
    for (const [type, z] of Object.entries(ZAJEZDNIE)) {
      const {size} = buildingType(type)
      for (let turn = 0; turn < 4; turn++) {
        const all = stanowiska({type, x: 100, y: 100, turn}, size)
        expect(all).toHaveLength(z.stanowiska.length)
        for (const s of all) {
          expect(s.d).toBe((4 + turn * 2) % 8)
          const [mx, my] = [100 + size / 2, 100 + size / 2]
          expect(Math.max(Math.abs(s.x - mx), Math.abs(s.y - my))).toBeCloseTo(size / 2)
        }
      }
    }
  })
})

describe('ceny', () => {
  it('dopłata za dowóz jest zauważalna, ale nikogo nie blokuje, a pociągi jej nie mają', () => {
    for (const v of VEHICLE_LIST) {
      if (!zZajezdni(v)) expect(dowoz(v)).toBe(0)
      else if (v.price) {
        expect(dowoz(v) / v.price).toBeGreaterThan(0.08)
        expect(dowoz(v) / v.price).toBeLessThan(0.25)
      }
    }
  })
})

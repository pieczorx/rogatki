import {describe, expect, it} from 'vitest'
import {fleetOf, own} from '../src/server/sim/auta.ts'
import {zasiegNaTragarzy} from '../src/server/sim/trasy.ts'
import {sprawca} from '../src/server/sim/wypadki.ts'
import type {Auto, Building, Station, Train} from '../src/server/types.ts'
import {buildingType} from '../src/shared/catalog/buildings.ts'
import {say} from '../src/shared/i18n/tlumacz.ts'
import {paliwoNaPole} from '../src/shared/surowce.ts'
import {dokoncz} from './pomoc.ts'
import {CIEZAROWKA} from './surowce-pomoc.ts'
import {type Ulice, ulice} from './ulice.ts'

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
      zasiegNaTragarzy(m.g.game)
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
    expect(g.refusal(p, {t: 'kup-pociag', vehicle: CIEZAROWKA.id, station: wiata.id})).toBe('Ciężarówka potrzebuje rampy przy ulicy')
    const t = m.autobus(CIEZAROWKA.id, a)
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
    const t = m.autobus(CIEZAROWKA.id, a)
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
    expect(paliwo - CIEZAROWKA.price).toBeGreaterThan(paliwoNaPole(CIEZAROWKA) * 150)
  })

  it('ma jedną skrzynię, więc garść z rampy po drodze nie zabiera miejsca, na które dalej czeka coś ważniejszego', () => {
    const m = ulice(120)
    m.ulica({x: 0, y: 10}, {x: 110, y: 10})
    const [srodek, las, sklady] = [30, 60, 100].map(x => m.przystanek(x, 10, 2, 4, 'bus-rampa')) as [Station, Station, Station]
    for (const [type, y] of [
      ['plac-skladowy', 13],
      ['halda', 4]
    ] as const)
      m.g.world.addBuilding({id: m.g.world.newId(), type, x: 100, y, town: null, owner: m.p.id, stock: {}, staff: 1})
    zasiegNaTragarzy(m.g.game)
    srodek.cargo.ruda = 4
    las.cargo.drewno = 60
    const t = m.autobus(CIEZAROWKA.id, srodek)
    m.kurs(t, srodek, las, sklady)
    expect(m.g.run(400, () => ladunek(t) > 0)).toBe(true)
    expect(t.cars[0]!.load!.goods).toBe('drewno')
    expect(t.cars[0]!.przegrody).toBeUndefined()
  })

  it('auto zostawione na pasie szofer odstawia raz i na dobre, a pod kołami jest ciężarówka, a nie autobus', () => {
    for (const [przekroj, x, y] of [
      [3, 40.09, 10.78],
      [4, 44.8, 10.68],
      [7, 43.09, 10.15],
      [9, 40.07, 11.38]
    ] as const) {
      const m = ulice(50)
      m.ulica({x: 2, y: 10}, {x: 44, y: 10}, przekroj)
      const [a, b] = [m.przystanek(6, 10, 2, 4, 'bus-rampa'), m.przystanek(40, 10, 2, 4, 'bus-rampa')]
      const t = m.autobus(CIEZAROWKA.id, a)
      expect(sprawca(t)).toBe('ciezarowka')
      m.kurs(t, a, b)
      const auto = {id: m.g.world.newId(), type: 'maluch', color: '#c33', plate: 'ZA WADA', owner: m.p.id, x, y} as Auto
      m.g.world.addAuto(Object.assign(auto, {angle: 0, v: 0, fuel: 1, driver: null, siren: false}))
      own(fleetOf(m.g.game), auto)
      let [kursy, next] = [0, t.next]
      m.g.run(150, () => {
        if (t.next !== next) kursy++
        next = t.next
      })
      expect(kursy, `przekrój ${przekroj}`).toBeGreaterThan(3)
      const zdania = m.g.events('dymek').map(([, e]) => say(e.text))
      const razy = zdania.filter(z => /szofer przepchnął twoje auto/.test(z)).length
      expect(razy, `przekrój ${przekroj}`).toBe(1)
      expect(zdania.join(' ')).not.toMatch(/pasażerowie/)
    }
  })

  it('laweta stawia ją przy rampie, a kurs, który ułożyła gra, omija zwykłe przystanki', () => {
    const m = miasto()
    const {g, p, a, b, wiata} = m
    m.postaw('odkrywka', 10, 13)
    m.postaw('huta', 100, 13)
    const t = m.autobus(CIEZAROWKA.id, a)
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

  it('w zajezdni autobusowej kosztuje bez dowozu, stoi na placu i stamtąd rusza po towar', () => {
    const m = miasto()
    const {g, p, a, b} = m
    const {size} = buildingType('zajezdnia-autobusowa')
    m.postaw('odkrywka', 10, 13)
    const huta = m.postaw('huta', 100, 13)
    g.put(p, 30, 10)
    const depot = g.do(p, {t: 'budynek', type: 'zajezdnia-autobusowa', x: 28, y: 10 - size, turn: 0}).id!
    dokoncz(g)
    g.put(p, 29, 10)
    const money = p.money
    const t = g.world.trains.get(g.do(p, {t: 'kup-pociag', vehicle: CIEZAROWKA.id, depot}).id!)!
    expect(money - p.money).toBe(CIEZAROWKA.price)
    m.kurs(t, a, b)
    expect(g.run(400, () => (huta.stock.ruda ?? 0) >= 20)).toBe(true)
  })

  it('kursu nie da się ułożyć tam, gdzie nie ma drugiej rampy, i widać dlaczego', () => {
    const m = ulice(80)
    m.ulica({x: 0, y: 10}, {x: 70, y: 10})
    const a = m.przystanek(10, 10, 2, 4, 'bus-rampa')
    m.przystanek(60, 10, 2, 4)
    const t = m.autobus(CIEZAROWKA.id, a)
    let uklad = m.g.do(m.p, {t: 'uloz-kurs', train: t.id})
    for (let i = 0; i < 300 && uklad.pending; i++) {
      m.g.run(0.1)
      uklad = m.g.do(m.p, {t: 'uloz-kurs', train: t.id})
    }
    expect(uklad.uklad).toBeUndefined()
    expect(say(uklad.powod!.text)).toMatch(/ramp/)
  })

  it('sprzedana z towarem niczego nie gubi', () => {
    const m = miasto()
    const {g, p, a} = m
    const t = m.autobus(CIEZAROWKA.id, a)
    t.cars[0]!.load = {goods: 'ruda', amount: 22}
    g.do(p, {t: 'sprzedaj-pociag', train: t.id})
    expect(a.cargo.ruda).toBe(22)
  })
})

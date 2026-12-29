import {describe, expect, it} from 'vitest'
import {ruchOf} from '../src/server/sim/ruchwodny.ts'
import {Store} from '../src/server/store.ts'
import type {Station} from '../src/server/types.ts'
import {statekType} from '../src/shared/catalog/statki.ts'
import {distance, DX, DY} from '../src/shared/geo.ts'
import {gdzie, torOf} from '../src/shared/rejs.ts'
import {farFromHull, needsLift, touches} from '../src/shared/zegluga.ts'
import {raised} from '../src/shared/zwodzone.ts'
import {TestGame} from './pomoc.ts'
import {linia, statek, zapytaj, zatrudnij} from './promy-pomoc.ts'
import {przegrodz} from './woda.ts'

describe('kursy statków', () => {
  it('kapitan wozi ludzi między przystaniami i zarabia', () => {
    const {g, p, stacje} = linia(new TestGame(new Store(':memory:'), 5), 2, {seed: 5})
    const s = statek(g, p, 'tramwaj-wodny', stacje[0]!)
    const id = zatrudnij(g, p, s, stacje)
    const t = g.world.pojazd(id)!
    expect(s.kurs).toBe(t)
    expect(g.world.trains.has(id)).toBe(false)
    const [a, b] = stacje as [Station, Station]
    a.waiting[b.id] = 30
    b.waiting[a.id] = 30
    const byl = new Set<number>()
    g.run(400, () => {
      expect(touches(ruchOf(g.game).view, statekType(s.type), s).n).toBe(0)
      const {przy} = ruchOf(g.game).kursy.get(s.id)!
      if (przy !== null) byl.add(przy)
    })
    expect(byl).toEqual(new Set([a.id, b.id]))
    expect(t.earned).toBeGreaterThan(0)
    expect(b.waiting[a.id] ?? 0).toBeLessThan(30)
    // Klient dostaje kurs razem ze statkiem
    const info = g.game.statekInfo(s)
    expect(info.kurs).toMatchObject({id, layer: 'woda', stops: [a.id, b.id], tryb: 'wahadlo'})
    expect(g.do(p, {t: 'pociagi'}).trains!.find(one => one.id === id)).toMatchObject({layer: 'woda', statek: s.id})
  })

  it('zwodzony most podnosi się przed promem i opada, gdy prom przepłynie', () => {
    const {g, p, stacje} = linia(new TestGame(new Store(':memory:'), 5), 2, {seed: 5, typ: 'prom'}, 'woda-rampa')
    const [a, b] = stacje as [Station, Station]
    const most = przegrodz(g, a, b, 'zwodzony')
    const type = statekType('prom')
    expect(needsLift(type, most)).toBe(true)

    const s = statek(g, p, 'prom', a)
    zatrudnij(g, p, s, stacje)
    let podMostem = 0
    let zamkniety = 0
    const byl = new Set<number>()
    g.run(400, () => {
      const blisko = [0, 1, 2].some(i => farFromHull(type, s, most.x + 0.5 + DX[most.dir] * i, most.y + 0.5 + DY[most.dir] * i) < 0.3)
      if (blisko) {
        podMostem++
        expect(raised(most, g.game.time)).toBeGreaterThan(0.95)
      } else if (podMostem && !most.lift) zamkniety++
      const {przy} = ruchOf(g.game).kursy.get(s.id)!
      if (przy !== null) byl.add(przy)
      return byl.size === 2 && zamkniety > 0
    })
    expect(podMostem).toBeGreaterThan(0)
    expect(zamkniety).toBeGreaterThan(0)
    expect(byl).toEqual(new Set([a.id, b.id]))
  })

  it('kurs układa się sam i podpowiada przystanie, do których statek dopłynie', () => {
    const {g, p, stacje} = linia(new TestGame(new Store(':memory:'), 7), 3, {seed: 7})
    const s = statek(g, p, 'tramwaj-wodny', stacje[0]!)
    const {id} = g.do(p, {t: 'kapitan', statek: s.id})
    const {reach} = zapytaj(g, () => {
      const {reach} = g.do(p, {t: 'zasieg', train: id!, stops: [], tryb: 'petla'})
      return {reach: reach!, ...(reach!.pending && {pending: true as const})}
    })
    expect(new Set(reach.stops.map(o => o.id))).toEqual(new Set(stacje.map(o => o.id)))
    const wynik = zapytaj(g, () => g.do(p, {t: 'uloz-kurs', train: id!}) as {uklad?: {stops: {id: number}[]; tryb: string}; pending?: true})
    expect(wynik.uklad!.stops.length).toBeGreaterThanOrEqual(2)
    for (const one of wynik.uklad!.stops) expect(stacje.map(o => o.id)).toContain(one.id)
  })

  it('po restarcie statek płynie dalej tam, gdzie płynął, a stary zapis bez kursów wczytuje się bez zmian', () => {
    const store = new Store(':memory:')
    const {g, p, stacje} = linia(new TestGame(store, 5), 2, {seed: 5})
    const s = statek(g, p, 'tramwaj-wodny', stacje[0]!)
    const stary = statek(g, p, 'kajak', stacje[1]!)
    const id = zatrudnij(g, p, s, stacje)
    // Restart w połowie jeziora
    g.run(300, () => {
      const {rejs, type} = ruchOf(g.game).kursy.get(s.id)!
      return !!rejs && gdzie(rejs, type, g.game.time).s > torOf(rejs.tor).dlugosc / 2
    })
    g.world.save()
    const znowu = new TestGame(store, 5)
    znowu.now = g.now
    const q = znowu.join('ala')
    const po = znowu.world.statki.get(s.id)!
    expect(znowu.world.statki.get(stary.id)).toMatchObject({type: 'kajak'})
    expect(znowu.world.statki.get(stary.id)!.kurs).toBeUndefined()
    expect(znowu.world.pojazd(id)).toBe(po.kurs)
    expect(distance(po.x, po.y, s.x, s.y)).toBeLessThan(1)
    const dobite = new Set<number>()
    znowu.run(400, () => {
      const przy = ruchOf(znowu.game).kursy.get(s.id)?.przy
      if (przy != null) dobite.add(przy)
      return dobite.size === 2
    })
    expect(dobite.size).toBe(2)
    expect(q.id).toBe(p.id)
  })
})

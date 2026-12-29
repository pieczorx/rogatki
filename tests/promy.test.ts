import {describe, expect, it} from 'vitest'
import {armadaOf} from '../src/server/sim/statki.ts'
import {ruchOf} from '../src/server/sim/ruchwodny.ts'
import {Store} from '../src/server/store.ts'
import type {Player, Statek, Station} from '../src/server/types.ts'
import {statekType} from '../src/shared/catalog/statki.ts'
import {distance} from '../src/shared/geo.ts'
import {gdzie, torOf} from '../src/shared/rejs.ts'
import {touches} from '../src/shared/zegluga.ts'
import {say} from '../src/shared/i18n/tlumacz.ts'
import {TestGame} from './pomoc.ts'
import {brzegi} from './woda.ts'

interface Linia {
  g: TestGame
  p: Player
  stacje: Station[]
}

/** Przystanie na prawdziwych brzegach jednej wody, postawione zwykłą czynnością */
function linia(g: TestGame, ile: number, opcje: Parameters<typeof brzegi>[2] = {}, rodzaj = 'woda-pomost'): Linia {
  const p = g.join('ala')
  p.level = 40
  p.money = 1e9
  // Nie na każdym brzegu zmieści się pomost, więc kandydatów jest więcej, niż potrzeba
  const stacje: Station[] = []
  const odmowy: string[] = []
  for (const b of brzegi(g, ile + 2, opcje)) {
    if (stacje.length === ile) break
    g.put(p, b.x + b.lx, b.y + b.ly)
    const result = g.game.act(p.id, {t: 'stacja', layer: 'woda', x: b.x, y: b.y, type: rodzaj})
    if (result.ok) stacje.push(g.world.stations.get(result.id!)!)
    else odmowy.push(say(result.error))
  }
  expect(stacje.length, odmowy.join()).toBe(ile)
  return {g, p, stacje}
}

function statek(g: TestGame, p: Player, type: string, przy: Station): Statek {
  const s: Statek = {
    id: g.world.newId(),
    type,
    name: 'Próba',
    color: statekType(type).colors[0]!,
    owner: p.id,
    x: przy.x + 0.5,
    y: przy.y + 0.5,
    angle: 0,
    v: 0,
    fuel: 1,
    sail: 0,
    helm: null
  }
  g.world.addStatek(s)
  const set = armadaOf(g.game).owned.get(p.id)
  if (set) set.add(s)
  else armadaOf(g.game).owned.set(p.id, new Set([s]))
  return s
}

/** Pyta o kurs tak jak panel: co chwilę, dopóki serwer liczy */
function zapytaj<T extends {pending?: true}>(g: TestGame, pytanie: () => T): T {
  for (let i = 0; i < 600; i++) {
    const odp = pytanie()
    if (!odp.pending) return odp
    g.run(0.1)
  }
  throw new Error('Serwer liczy bez końca')
}

const zatrudnij = (g: TestGame, p: Player, s: Statek, stacje: readonly Station[]): number => {
  const {id} = g.do(p, {t: 'kapitan', statek: s.id})
  g.do(p, {t: 'zatrudnij', train: id!, stops: stacje.map(o => o.id), tryb: 'wahadlo'})
  return id!
}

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

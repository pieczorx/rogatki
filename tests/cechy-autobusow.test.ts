import {describe, expect, it} from 'vitest'
import type {Station, Train} from '../src/server/types.ts'
import {CECHY, type Cecha, DALEKO, PRZY_KOLEI} from '../src/shared/cechy.ts'
import {fare} from '../src/shared/balance.ts'
import {VEHICLE_LIST, vehicle} from '../src/shared/catalog/vehicles.ts'
import {DAY_MS, hourAt} from '../src/shared/climate.ts'
import {placeAuto} from '../src/server/sim/auta.ts'
import {poseAt} from '../src/shared/motion.ts'
import {ulice, type Ulice} from './ulice.ts'

type Miasto = Ulice & {a: Station; b: Station}
const LUDZI = 10

function ulica(long = 50, kind = 'asfalt'): Miasto {
  const m = ulice(long + 10)
  m.ulica({x: 2, y: 20}, {x: long, y: 20}, 0, kind)
  return {...m, a: m.przystanek(6, 20, 2, 4), b: m.przystanek(long - 4, 20, 2, 4)}
}
/** Przestawia zegar świata na najbliższą taką godzinę */
function ustaw(m: Miasto, hour: number): void {
  for (let i = 0; i < 400 && Math.abs(hourAt(m.g.now) - hour) > 0.1; i++) m.g.now += DAY_MS / 400
}
/** Ile płacą ci, którzy właśnie dojechali z `b` do `a`; ujemne `to` to turyści */
function kurs(m: Miasto, t: Train, turysci = false): number {
  t.driver = {kind: 'maszynista', name: 'Test'}
  t.stops = [m.a.id, m.b.id]
  t.status = 'stacja'
  t.waitUntil = m.g.now + 60_000
  t.groups = [{from: m.b.id, to: turysci ? -m.a.id : m.a.id, count: LUDZI}]
  m.a.waiting = {}
  const {earned} = t
  m.g.run(8, () => !t.groups.some(g => g.from === m.b.id))
  m.g.run(1)
  return t.earned - earned
}
const z = (cecha: Cecha, klasa = 'autobus'): string => VEHICLE_LIST.find(v => v.class === klasa && v.cechy?.includes(cecha))!.id

describe('dodatki autobusów', () => {
  it('każdy ma go ktoś w katalogu', () => {
    for (const c of Object.keys(CECHY))
      expect(
        VEHICLE_LIST.some(v => v.cechy?.includes(c as Cecha)),
        c
      ).toBe(true)
  })

  it('nocny zarabia po zmroku, a szkolny rano', () => {
    const m = ulica()
    for (const [cecha, dobra, zla, razy] of [
      ['nocny', 23, 12, 1.6 / 0.9],
      ['szkolny', 7, 14, 1.8 / 0.9]
    ] as const) {
      const v = VEHICLE_LIST.find(one => one.class === 'autobus' && one.cechy?.includes(cecha))!
      const t = m.autobus(v.id, m.a)
      ustaw(m, dobra)
      const wtedy = kurs(m, t)
      ustaw(m, zla)
      expect(wtedy / kurs(m, t)).toBeCloseTo(razy, 0)
      m.g.do(m.p, {t: 'sprzedaj-pociag', train: t.id})
    }
  })

  it('piętrowy bierze od turystów więcej niż zwykły', () => {
    const m = ulica()
    const stosunek = (type: string): number => {
      const t = m.autobus(type, m.a)
      const out = kurs(m, t, true) / kurs(m, t)
      m.g.do(m.p, {t: 'sprzedaj-pociag', train: t.id})
      return out
    }
    expect(stosunek(z('pietrowy')) / stosunek('ikarus-260')).toBeCloseTo(1.5, 1)
  })

  it('dalekobieżny zarabia na trasach dłuższych niż próg ze sklepu', () => {
    const v = vehicle(z('daleki'))
    const zysk = (long: number): number => {
      const m = ulica(long)
      return kurs(m, m.autobus(v.id, m.a)) / fare(m.b.x - m.a.x, v.comfort)
    }
    expect(zysk(DALEKO + 30) / zysk(DALEKO - 20)).toBeCloseTo(1.25, 1)
  })

  it('zastępczy zarabia przy stacji kolejowej', () => {
    const m = ulica()
    const t = m.autobus(z('zastepczy'), m.a)
    const bez = kurs(m, t)
    m.g.world.addStation({...m.a, id: m.g.world.newId(), layer: 'rail', y: m.a.y + PRZY_KOLEI - 2, waiting: {}, cargo: {}})
    expect(kurs(m, t) / bez).toBeCloseTo(1.4, 1)
  })

  it('na tłok i z niską podłogą wsiada się szybciej', () => {
    const czas = (type: string): number => {
      const m = ulica()
      const t = m.autobus(type, m.a)
      Object.assign(t, {driver: {kind: 'maszynista', name: 'Test'}, stops: [m.a.id, m.b.id], status: 'stacja', waitUntil: m.g.now + 60_000})
      t.groups = [{from: m.b.id, to: m.a.id, count: 40}]
      const start = m.g.now
      m.g.run(60, () => !t.groups.some(g => g.from === m.b.id))
      return m.g.now - start
    }
    const zwykly = czas('ikarus-260')
    expect(czas('dyskobus') < zwykly || czas('man-ng') < zwykly).toBe(true)
    expect(czas('jelcz-120m')).toBeLessThanOrEqual(zwykly)
  })

  /** Najszybciej, jak pojedzie po tej drodze */
  const pedzi = (type: string, kind: string): number => {
    const m = ulica(50, kind)
    const t = m.autobus(type, m.a)
    m.kurs(t, m.a, m.b)
    let v = 0
    m.g.run(20, () => void (v = Math.max(v, t.motion.v)))
    return v
  }

  it('mały nie zwalnia na polnej drodze', () => {
    const maly = 'solaris-9'
    expect(pedzi(maly, 'polna') / pedzi('ikarus-260', 'polna')).toBeCloseTo(1.4, 1)
    expect(pedzi(maly, 'asfalt')).toBeGreaterThan(pedzi(maly, 'polna'))
  })

  it('wesoły rusza z przystanku wcześniej', () => {
    const postoj = (type: string): number => {
      const m = ulica()
      const t = m.autobus(type, m.a)
      m.kurs(t, m.a, m.b)
      m.g.run(60, () => t.next === 0)
      const start = m.g.now
      m.g.run(20, () => t.motion.v > 0)
      return m.g.now - start
    }
    expect(postoj(z('wesoly'))).toBeLessThan(postoj('ikarus-260'))
  })

  it('pod autobusem na szczudłach mieści się zaparkowane auto', () => {
    const m = ulica()
    const t = m.autobus(z('szczudla'), m.a)
    const a = {
      ...{id: m.g.world.newId(), type: 'maluch', color: '#c33', plate: 'X', owner: m.p.id, x: 26.5, y: 20.64, angle: 0, v: 0, fuel: 1},
      ...{driver: null, siren: false}
    }
    m.g.world.addAuto(a)
    placeAuto(m.g.game, a, a.x, a.y)
    m.kurs(t, m.a, m.b)
    let nad = false
    let bok = 0
    const done = m.g.run(60, () => {
      const p = poseAt(t.motion)
      if (Math.abs(p.x - a.x) < 1) {
        nad = true
        bok = Math.max(bok, Math.abs(p.y - a.y))
      }
      return t.next === 0
    })
    expect([done, nad]).toEqual([true, true])
    // Nie wymijał, tylko przejechał górą, a auto stoi tam, gdzie stało
    expect(bok).toBeLessThan(0.1)
    expect(a.x).toBe(26.5)
  })
})

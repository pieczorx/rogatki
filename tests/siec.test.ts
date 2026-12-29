import {describe, expect, it} from 'vitest'
import {Store} from '../src/server/store.ts'
import {World} from '../src/server/world.ts'
import {stationOf} from '../src/server/sim/passengers.ts'
import {REFUND} from '../src/shared/balance.ts'
import {VEHICLE_LIST} from '../src/shared/catalog/vehicles.ts'
import {BRIDGES, WIDEST} from '../src/shared/catalog/mosty.ts'
import {poseAt} from '../src/shared/motion.ts'
import {SIEC_COST} from '../src/shared/siec.ts'
import {SPOD} from '../src/shared/wiadukty.ts'
import {wiaduktType} from '../src/shared/catalog/wiadukty.ts'
import {SIEC} from '../src/client/render/vehicles/autobusy.ts'
import {say} from '../src/shared/i18n/tlumacz.ts'
import {Terrain} from '../src/shared/worldgen.ts'
import {ulice, type Ulice} from './ulice.ts'

type Pola = [number, number][]
const pasek = (y: number, od: number, dokad: number): Pola => Array.from({length: dokad - od + 1}, (_, i) => [od + i, y])

/** Ulica z dwoma przystankami; druty wiesza się osobno */
function ulica(long = 50): Ulice & {a: ReturnType<Ulice['przystanek']>; b: ReturnType<Ulice['przystanek']>} {
  const m = ulice(long + 10)
  m.ulica({x: 2, y: 20}, {x: long, y: 20})
  return {...m, a: m.przystanek(6, 20, 2, 4), b: m.przystanek(long - 4, 20, 2, 4)}
}
const wieszaj = (m: Ulice, tiles: Pola): void => {
  for (let i = 0; i < tiles.length; i += 40) {
    const part = tiles.slice(i, i + 40)
    m.g.put(m.p, ...part[0]!)
    m.g.do(m.p, {t: 'siec', tiles: part})
  }
}

describe('sieć trolejbusowa', () => {
  it('kosztuje tyle, co w podglądzie, a po zdjęciu oddaje połowę temu, kto zapłacił', () => {
    const m = ulica()
    const tiles = pasek(20, 10, 19)
    m.g.put(m.p, 10, 20)
    const {money} = m.p
    wieszaj(m, tiles)
    expect(money - m.p.money).toBe(10 * SIEC_COST)
    expect(tiles.every(([x, y]) => m.g.world.siec(x, y))).toBe(true)
    // Drugi raz nad tym samym miejscem nie ma czego wieszać
    expect(m.g.refusal(m.p, {t: 'siec', tiles})).not.toBe('')
    const obcy = m.g.join('obcy')
    Object.assign(obcy, {level: 60, money: 1000})
    m.g.put(obcy, 10, 21)
    expect(m.g.refusal(obcy, {t: 'zdejmij-siec', tiles})).toBe('To nie twoje druty')
    const before = m.p.money
    m.g.do(m.p, {t: 'zdejmij-siec', tiles})
    expect(m.p.money - before).toBe(10 * SIEC_COST * REFUND)
    expect(tiles.some(([x, y]) => m.g.world.siec(x, y))).toBe(false)
  })

  it('biegnie i po skosie, a trolejbus przejeżdża nim bez opuszczania pałąków', () => {
    const m = ulice(60)
    m.ulica({x: 2, y: 20}, {x: 12, y: 20})
    m.ulica({x: 12, y: 20}, {x: 24, y: 32})
    m.ulica({x: 24, y: 32}, {x: 44, y: 32})
    const skos = Array.from({length: 13}, (_, i): [number, number] => [12 + i, 20 + i])
    wieszaj(m, [...pasek(20, 2, 12), ...skos.slice(1, 12), ...pasek(32, 24, 44)])
    expect(skos.every(([x, y]) => m.g.world.siec(x, y))).toBe(true)
    const [a, b] = [m.przystanek(5, 20, 2, 4), m.przystanek(40, 32, 2, 4)]
    const t = m.autobus('skoda-9tr', a)
    m.kurs(t, a, b)
    expect(m.g.run(60, () => stationOf(m.g.game, t) === b && t.motion.v === 0)).toBe(true)
  })

  it('przechodzi pod wiaduktem kolejowym, a drut kolei wisi, znika i wraca, nic o niej nie wiedząc', () => {
    const m = ulica()
    const tor: Pola = Array.from({length: 40}, (_, i) => [24, i + 1])
    m.g.put(m.p, 24, 18)
    m.g.do(m.p, {t: 'tor', layer: 'rail', path: tor, drut: true})
    wieszaj(m, pasek(20, 2, 50))
    // Tor z przejazdu idzie w górę razem ze swoim drutem, a sieć trolejbusowa zostaje pod przęsłem
    const {rampa} = wiaduktType('krata')
    m.g.put(m.p, 24, 18)
    m.g.do(m.p, {t: 'tor', layer: 'rail', path: tor, wiadukty: [{type: 'krata', at: 19 - rampa, n: rampa * 2 + 1}]})
    const w = m.g.world
    expect([w.siec(24, 20), w.siecOwner(24, 20), w.wire(24, 20), w.wire(24, 5)]).toEqual([true, m.p.id, 2, 1])
    const t = m.autobus('skoda-9tr', m.a)
    m.kurs(t, m.a, m.b)
    expect(m.g.run(60, () => stationOf(m.g.game, t) === m.b)).toBe(true)
    m.g.put(m.p, 24, 18)
    m.g.do(m.p, {t: 'zburz-tor', layer: 'rail', tiles: [[24, 20]]})
    expect([w.siec(24, 20), w.wire(24, 20)]).toEqual([true, 0])
    m.g.do(m.p, {t: 'zdejmij-siec', tiles: [[24, 20]]})
    expect([w.siec(24, 20), w.wire(24, 5)]).toEqual([false, 1])
    // Pod przęsłem mieści się lina ze słupem
    expect(SIEC + 0.2).toBeLessThan(SPOD)
  })

  it('nie wisi nad łąką', () => {
    const m = ulica()
    m.g.put(m.p, 10, 30)
    expect(m.g.refusal(m.p, {t: 'siec', tiles: [[10, 30]]})).toContain('nad jezdnią')
  })

  it('druty i ich właściciel przeżywają restart, a drut kolejowy obok nic o nich nie wie', () => {
    const store = new Store(':memory:')
    const w = new World(store, 1)
    w.setTile('road', 5, 5, 0b100010)
    w.setTile('rail', 6, 5, 0b100010)
    w.setTile('wire', 6, 5, 1)
    w.setSiec(5, 5, 7)
    w.save()
    const again = new World(store, 1)
    expect([again.siec(5, 5), again.siecOwner(5, 5), again.siec(6, 5), again.wire(6, 5) & 1]).toEqual([true, 7, false, 1])
  })

  it('zwykły trolejbus bez drutów nie pojedzie i mówi, gdzie ich brakuje', () => {
    const m = ulica()
    wieszaj(m, pasek(20, 2, 24))
    const t = m.autobus('skoda-9tr', m.a)
    m.g.put(m.p, m.a.x, m.a.y)
    expect(m.g.refusal(m.p, {t: 'zatrudnij', train: t.id, stops: [m.a.id, m.b.id]})).toContain('kończą się druty')
    wieszaj(m, pasek(20, 25, 50))
    m.kurs(t, m.a, m.b)
    expect(m.g.run(60, () => t.next === 0)).toBe(true)
    // Ktoś zdjął kawałek sieci w połowie drogi
    m.g.put(m.p, 26, 20)
    m.g.do(m.p, {t: 'zdejmij-siec', tiles: pasek(20, 25, 29)})
    m.g.run(40)
    expect(t.motion.v).toBe(0)
    const {powod} = m.g.game.track.trip(t)
    expect(powod?.rada).toBe('siec')
    expect(say(powod!.text)).toContain('druty')
    expect(powod!.x).toBeGreaterThan(22)
    expect(powod!.x).toBeLessThan(32)
    // Druty wróciły, więc jedzie dalej bez proszenia
    m.g.put(m.p, 26, 20)
    m.g.do(m.p, {t: 'siec', tiles: pasek(20, 25, 29)})
    const {next} = t
    expect(m.g.run(60, () => t.next !== next)).toBe(true)
  })

  it('bateria starcza dokładnie na tyle pól, ile obiecuje sklep', () => {
    const v = VEHICLE_LIST.find(one => one.id === 'ursus-lublin')!
    for (const [dziura, jedzie] of [
      [v.bateria! - 2, true],
      [v.bateria! + 3, false]
    ] as const) {
      const m = ulica()
      wieszaj(m, pasek(20, 2, 15))
      wieszaj(m, pasek(20, 16 + dziura, 50))
      const t = m.autobus(v.id, m.a)
      m.g.put(m.p, m.a.x, m.a.y)
      const out = m.g.game.act(m.p.id, {t: 'zatrudnij', train: t.id, stops: [m.a.id, m.b.id]})
      expect(out.ok).toBe(jedzie)
      if (jedzie) expect(m.g.run(90, () => t.next === 0)).toBe(true)
      else if (!out.ok) expect(say(out.error)).toContain('bateria starcza na 14 pól')
    }
  })

  it('wisi w tunelu i na najdłuższym moście, a trolejbus przejeżdża jedno i drugie', () => {
    const m = ulice(110)
    const w = m.g.world
    const most = 45 + WIDEST
    w.kind = (x: number) => (x >= 20 && x < 30 ? Terrain.MOUNTAIN : x >= 45 && x < most ? Terrain.LAKE : Terrain.GRASS)
    m.ulica({x: 2, y: 20}, {x: 40, y: 20})
    m.g.put(m.p, 60, 20)
    const {id} = [...BRIDGES.values()].find(b => b.max === WIDEST && b.carries.includes('auto'))!
    m.g.do(m.p, {t: 'most', type: id, x: 45, y: 20, dir: 2, n: WIDEST})
    m.g.do(m.p, {t: 'droga', path: pasek(20, 40, most + 4), kind: 0})
    m.ulica({x: most + 4, y: 20}, {x: 100, y: 20})
    const [a, b] = [m.przystanek(6, 20, 2, 4), m.przystanek(96, 20, 2, 4)]
    wieszaj(m, pasek(20, 2, 100))
    expect(pasek(20, 2, 100).every(([x, y]) => w.siec(x, y))).toBe(true)
    const [t, u] = [m.autobus('skoda-9tr', a), m.autobus('routemaster', b)]
    m.kurs(t, a, b)
    m.kurs(u, b, a)
    const byly = new Set<string>()
    const done = m.g.run(120, () => {
      for (const one of [t, u]) {
        const {x} = poseAt(one.motion)
        if (x > 21 && x < 29) byly.add(`tunel ${one.id}`)
        if (x > 50 && x < most - 5) byly.add(`most ${one.id}`)
      }
      return t.next === 0 && u.next === 0
    })
    expect(done).toBe(true)
    expect(byly.size).toBe(4)
  })
})

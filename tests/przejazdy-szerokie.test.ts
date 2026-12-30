import {beforeEach, describe, expect, it} from 'vitest'
import {lookAhead} from '../src/server/sim/crossings.ts'
import type {Train} from '../src/server/types.ts'
import {type Point, SKOSY, tileKey} from '../src/shared/geo.ts'
import {naLinii, PRZEKROJE} from '../src/shared/pasy.ts'
import {polaPrzejazdu, toryPrzez, wPoprzek} from '../src/shared/przejazdy.ts'
import {TRACK_ERRORS} from '../src/shared/rail.ts'
import {nawierzchnia, type Ulice, ulice} from './ulice.ts'

// Tor przecina szeroką drogę prosto albo na ukos, a wszystkie jej pola na torze są dla gracza jednym przejazdem

let m: Ulice
beforeEach(() => void (m = ulice(60)))

const SZEROKIE = PRZEKROJE.filter(p => p.wide > 1)
const kind = (id: number): string => {
  const {roads} = PRZEKROJE[id - 1]!
  return roads.includes('asfalt') ? 'asfalt' : roads.at(-1)!
}
const sciezka = (a: Point, b: Point): [number, number][] => {
  const out: [number, number][] = [[a.x, a.y]]
  for (let {x, y} = a; x !== b.x || y !== b.y;) out.push([(x += Math.sign(b.x - x)), (y += Math.sign(b.y - y))])
  return out
}
const tor = (layer: 'rail' | 'tram', a: Point, b: Point): void => {
  const path = sciezka(a, b)
  m.g.put(m.p, path[path.length >> 1]![0], path[path.length >> 1]![1])
  m.g.do(m.p, {t: 'tor', layer, path})
}
const odmowa = (layer: 'rail' | 'tram', path: [number, number][]): string => {
  m.g.put(m.p, path[path.length >> 1]![0], path[path.length >> 1]![1])
  return m.g.refusal(m.p, {t: 'tor', layer, path})
}
const przejazdy = (): Point[] => [...m.g.world.crossings.values()].map(({x, y}) => ({x, y}))

describe('przejazd przez szeroką drogę', () => {
  it.each(SZEROKIE.map(p => [p.key, p] as const))('%s: kolej i tramwaj przechodzą prosto i na ukos w obie strony', (_, p) => {
    m.ulica({x: 0, y: 20}, {x: 56, y: 20}, p.id, kind(p.id))
    for (const [layer, x] of [
      ['rail', 4],
      ['tram', 30]
    ] as const) {
      tor(layer, {x, y: 12}, {x, y: 29})
      tor(layer, {x: x + 1, y: 12}, {x: x + 18, y: 29})
    }
    const all = przejazdy()
    expect(all).toHaveLength(p.wide * 2)
    for (const q of all) expect(polaPrzejazdu(m.g.world, q.x, q.y), `${q.x},${q.y}`).toHaveLength(p.wide)
    const naUkos = all.find(q => m.g.world.rail(q.x, q.y) & SKOSY)!
    const list = toryPrzez(m.g.world, naUkos.x, naUkos.y)
    expect(list.map(t => Math.abs(t.skos))).toEqual([1])
    // Na skrajnych polach stoją rogatki, a na środkowych nic
    expect(polaPrzejazdu(m.g.world, naUkos.x, naUkos.y).filter(q => wPoprzek(m.g.world, q.x, q.y)!.skraj)).toHaveLength(2)
  })

  it('auta stają przed ukośnym torem na każdym pasie osobno i żadne nie dotyka pociągu', () => {
    for (const p of SZEROKIE) {
      m = ulice(60)
      m.ulica({x: 0, y: 20}, {x: 40, y: 20}, p.id, kind(p.id))
      tor('rail', {x: 10, y: 10}, {x: 30, y: 30})
      let ile = 0
      for (let x = 0; x < 40; x++)
        for (const o of m.g.world.mapa.ziemia(x, 20)?.odcinki ?? []) {
          if (o.stop === undefined) continue
          ile++
          const q = naLinii(o.linia, o.stop, {x: 0, y: 0, z: 0, angle: 0})
          // Tor biegnie po prostej y = x
          const far = Math.abs(q.x - q.y) / Math.SQRT2
          expect(far, `${p.key} pas ${o.nr}`).toBeGreaterThan(0.55)
          expect(far, `${p.key} pas ${o.nr}`).toBeLessThan(1.4)
        }
      expect(ile, p.key).toBe(p.pasy.length)
    }
  })

  it('na przejeździe tor nie skręca, a wzdłuż pasów nie biegnie', () => {
    m.ulica({x: 0, y: 20}, {x: 40, y: 20}, 7)
    const skret = [...sciezka({x: 10, y: 15}, {x: 14, y: 19}), [14, 20], [14, 21], [14, 22]] as [number, number][]
    expect(odmowa('rail', skret)).toBe(TRACK_ERRORS['wzdluz-drogi'])
    expect(odmowa('tram', skret)).toBe(TRACK_ERRORS['wzdluz-drogi'])
    expect(odmowa('tram', sciezka({x: 10, y: 20}, {x: 16, y: 20}))).toBe(TRACK_ERRORS.pasy)
    // Skrzyżowanie dwóch alei omija się bokiem
    m.ulica({x: 30, y: 8}, {x: 30, y: 34}, 7)
    expect(odmowa('rail', sciezka({x: 30, y: 13}, {x: 30, y: 27}))).toBe(TRACK_ERRORS.skrzyzowanie)
    expect(odmowa('rail', sciezka({x: 24, y: 14}, {x: 36, y: 26}))).toBe(TRACK_ERRORS.skrzyzowanie)
  })

  it('jedna przebudowa zmienia cały przejazd, a szerokiej drogi nie podnosi się nad tor', () => {
    m.ulica({x: 0, y: 20}, {x: 40, y: 20}, 10)
    tor('rail', {x: 10, y: 10}, {x: 30, y: 30})
    const {crossings} = m.g.world
    const [first] = przejazdy()
    m.g.put(m.p, first!.x, first!.y)
    const kasa = m.p.money
    m.g.do(m.p, {t: 'ulepsz-przejazd', ...first!})
    expect(kasa - m.p.money).toBe(300)
    expect([...crossings.values()].map(c => c.category)).toEqual(['C', 'C', 'C', 'C'])
    m.g.do(m.p, {t: 'tabliczka', ...first!})
    expect([...crossings.values()].every(c => c.sign)).toBe(true)
    m.g.do(m.p, {t: 'ulepsz-przejazd', ...first!})
    m.g.do(m.p, {t: 'ulepsz-przejazd', ...first!})
    expect([...crossings.values()].every(c => c.category === 'A')).toBe(true)
    expect(m.g.refusal(m.p, {t: 'ulepsz-przejazd', ...first!})).toContain('wiadukt')
  })

  it('poszerzona droga nie traci rogatek', () => {
    m.ulica({x: 0, y: 20}, {x: 40, y: 20})
    tor('rail', {x: 20, y: 10}, {x: 20, y: 30})
    m.g.put(m.p, 20, 20)
    m.g.do(m.p, {t: 'ulepsz-przejazd', x: 20, y: 20})
    m.g.do(m.p, {t: 'ulepsz-przejazd', x: 20, y: 20})
    m.ulica({x: 0, y: 20}, {x: 40, y: 20}, 7)
    const all = [...m.g.world.crossings.values()]
    expect(all).toHaveLength(3)
    expect(all.map(c => c.category)).toEqual(['B', 'B', 'B'])
  })

  it('na całym przejeździe pecha ma najwyżej jeden kierowca', () => {
    m.ulica({x: 0, y: 20}, {x: 40, y: 20}, 14)
    tor('rail', {x: 10, y: 10}, {x: 30, y: 30})
    const pola = przejazdy()
    const t = {id: 900, name: 'Pech', owner: m.p.id, cars: [], groups: [], driver: {kind: 'maszynista'}, layer: 'rail'} as unknown as Train
    Object.assign(m.g.game, {random: () => 0})
    for (const q of pola) lookAhead(m.g.game, t, q, 12, 20, 6)
    expect(m.g.world.obstacles.size).toBe(1)
    expect(pola.some(q => m.g.world.obstacles.has(tileKey(q.x, q.y)))).toBe(true)
  })
})

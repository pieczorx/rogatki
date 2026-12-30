import {beforeEach, describe, expect, it} from 'vitest'
import {stationOf} from '../src/server/sim/passengers.ts'
import {Store} from '../src/server/store.ts'
import type {Player, Station, Train} from '../src/server/types.ts'
import {distance, type Dir, tileKey} from '../src/shared/geo.ts'
import {DRZWI_MS, naPasie} from '../src/shared/wsiadanie.ts'
import {Terrain} from '../src/shared/worldgen.ts'
import {linia, statek, zatrudnij} from './promy-pomoc.ts'
import {TestGame} from './pomoc.ts'

// Gracz jako pasażer: drzwi czekają na tego, kto stoi na peronie, a wysiada się na wybranym przystanku prosto na peron

const O = {x: 120, y: 80}
let g: TestGame
let p: Player

beforeEach(() => {
  g = new TestGame()
  const w = g.world
  w.kind = () => Terrain.GRASS
  w.blocked = (x, y) => w.occupied.has(tileKey(x, y))
  for (let x = O.x - 5; x < O.x + 90; x++)
    for (let y = O.y - 12; y < O.y + 12; y++) {
      if (w.road(x, y)) w.setTile('road', x, y, 0)
      w.occupied.delete(tileKey(x, y))
    }
  p = g.join('ala')
  Object.assign(p, {level: 40, money: 1e9})
  g.put(p, O.x + 10, O.y + 4)
})

function tor(y = 0): void {
  for (let x = 0; x < 80; x++) g.world.link('rail', O.x + x, O.y + y, 2)
  const tiles = Array.from({length: 81}, (_, i) => ({x: O.x + i, y: O.y + y}))
  for (const q of tiles) g.world.setTrackOwner(q.x, q.y, p.id)
  g.game.network.joined('rail', tiles)
}
const stacja = (x: number, type?: string): Station =>
  g.world.stations.get(g.do(p, {t: 'stacja', layer: 'rail', x: O.x + x, y: O.y, ...(type && {type})}).id!)!

function pociag(stops: Station[], vehicle = 'sa105'): Train {
  g.put(p, stops[0]!.x, stops[0]!.y)
  const t = g.world.trains.get(g.do(p, {t: 'kup-pociag', vehicle, station: stops[0]!.id}).id!)!
  g.do(p, {t: 'zatrudnij', train: t.id, stops: stops.map(s => s.id)})
  return t
}
const stoiNa = (t: Train, s: Station): boolean => t.status === 'stacja' && stationOf(g.game, t) === s
const naPeronie = (s: Station): void => {
  const at = naPasie(g.world, s, 0, 0)!
  p.x = at.x
  p.y = at.y
  g.game.carry(p, p.x, p.y)
}

describe('gracz na peronie', () => {
  it('maszynista przytrzymuje drzwi raz, a nie w kółko', () => {
    tor()
    const [a, b] = [stacja(10), stacja(60)]
    const t = pociag([a, b])
    naPeronie(b)
    expect(g.run(90, () => stoiNa(t, b))).toBe(true)
    g.do(p, {t: 'przytrzymaj', train: t.id})
    expect(t.waitUntil).toBeGreaterThanOrEqual(g.now + DRZWI_MS - 100)
    expect(g.run(DRZWI_MS / 1000 - 0.5, () => t.motion.v > 0)).toBe(false)
    const od = t.waitUntil
    g.do(p, {t: 'przytrzymaj', train: t.id})
    expect(t.waitUntil).toBe(od)
    expect(g.run(20, () => t.motion.v > 0)).toBe(true)
  })

  it('z drugiego końca mapy nikt drzwi nie trzyma', () => {
    tor()
    const [a, b] = [stacja(10), stacja(60)]
    const t = pociag([a, b])
    g.put(p, O.x + 30, O.y + 9)
    expect(g.run(90, () => stoiNa(t, b))).toBe(true)
    const od = t.waitUntil
    g.do(p, {t: 'przytrzymaj', train: t.id})
    expect(t.waitUntil).toBe(od)
  })

  it('wysiada sam tam, gdzie chciał, i staje na peronie, a nie na torach', () => {
    tor()
    const [a, b, c] = [stacja(8), stacja(36, 'rail-dlugi'), stacja(66)]
    const t = pociag([a, b, c])
    naPeronie(a)
    g.do(p, {t: 'wsiadz', train: t.id})
    expect(p.riding).toBe(t.id)
    g.do(p, {t: 'wysiade', station: c.id})
    expect(g.run(120, () => p.riding === null)).toBe(true)
    expect(stationOf(g.game, t)).toBe(c)
    const pas = naPasie(g.world, c, 0, 0)!
    expect(distance(p.x, p.y, pas.x, pas.y)).toBeLessThan(0.6)
    // Na długim peronie wychodzi się przy swoich drzwiach
    g.do(p, {t: 'wsiadz', train: t.id})
    g.do(p, {t: 'wysiade', station: b.id})
    expect(g.run(120, () => p.riding === null)).toBe(true)
    expect(Math.abs(p.y - (b.y + 0.5))).toBeCloseTo(0.56, 1)
  })

  it('kto się rozmyślił albo wyskoczył wcześniej, ten nie wysiada drugi raz', () => {
    tor()
    const [a, b, c] = [stacja(8), stacja(36), stacja(66)]
    const t = pociag([a, b, c])
    naPeronie(a)
    expect(g.refusal(p, {t: 'wysiade', station: b.id})).toBe('Nigdzie teraz nie jedziesz')
    g.do(p, {t: 'wsiadz', train: t.id})
    g.do(p, {t: 'wysiade', station: b.id})
    g.do(p, {t: 'wysiade', station: null})
    expect(g.run(90, () => stoiNa(t, c))).toBe(true)
    expect(p.riding).toBe(t.id)
  })

  it('przystanek na żądanie widzi też gracza', () => {
    tor()
    const [a, z, b] = [stacja(8), stacja(36, 'rail-zadanie'), stacja(66)]
    const t = pociag([a, z, b])
    z.waiting = {}
    naPeronie(z)
    expect(g.run(90, () => t.status === 'stacja' && stationOf(g.game, t) !== a)).toBe(true)
    expect(stationOf(g.game, t)).toBe(z)
  })

  it('na krawędzi peronu rozpędzony pociąg nikomu nic nie robi, także przy drugim torze wyspy', () => {
    tor()
    tor(-2)
    const [a, s, c] = [stacja(8), stacja(40, 'rail-wyspa'), stacja(72)]
    for (const strona of [0, 1] as const) {
      const q = naPasie(g.world, s, strona, 0)
      if (!q) continue
      const y = s.y + (strona ? -2 : 0)
      const t = pociag([strona ? c : a, s])
      t.motion = {x: O.x + 20, y, dirs: Array.from({length: 50}, (): Dir => 2), seg: 6, d: 0.5, v: 12, target: 12, acc: 1, brake: 3}
      t.driver = null
      p.x = q.x
      // Czubkami butów na samej krawędzi
      p.y = s.y + 0.5 + (q.y - s.y - 0.5) * 0.68
      const [x0, y0] = [p.x, p.y]
      g.run(6)
      expect([p.x, p.y]).toEqual([x0, y0])
    }
  })
})

describe('gracz na promie', () => {
  it.each([
    ['tramwaj-wodny', 'woda-pomost'],
    ['prom', 'woda-rampa']
  ])('%s: wchodzi z pomostu i schodzi na wybranej przystani', (typ, przystan) => {
    const m = linia(new TestGame(new Store(':memory:'), 5), 2, {seed: 5, ...(typ === 'prom' && {typ: 'prom'})}, przystan)
    const [a, b] = m.stacje as [Station, Station]
    const s = statek(m.g, m.p, typ, a)
    const id = zatrudnij(m.g, m.p, s, m.stacje)
    const kurs = m.g.world.pojazd(id)!
    const na = (o: Station): boolean => kurs.status === 'stacja' && stationOf(m.g.game, kurs) === o
    expect(m.g.run(5, () => na(a))).toBe(true)
    const pomost = naPasie(m.g.world, a, 0, 0)!
    m.p.x = pomost.x
    m.p.y = pomost.y
    m.g.game.carry(m.p, m.p.x, m.p.y)
    m.g.do(m.p, {t: 'przytrzymaj', train: id})
    m.g.do(m.p, {t: 'wsiadz-statek', statek: s.id})
    expect(m.g.run(200, () => m.p.statek === s.id && kurs.status === 'jazda')).toBe(true)
    m.g.do(m.p, {t: 'wysiade', station: b.id})
    expect(m.g.run(400, () => na(b) && m.p.statek === null)).toBe(true)
    m.g.run(1)
    const cel = naPasie(m.g.world, b, 0, 0)!
    expect(distance(m.p.x, m.p.y, cel.x, cel.y)).toBeLessThan(0.1)
  })
})

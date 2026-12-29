import {describe, expect, it} from 'vitest'
import {areaOf} from '../src/server/sim/okolica.ts'
import {spawnPassengers} from '../src/server/sim/passengers.ts'
import type {Player, Station, Town, Train} from '../src/server/types.ts'
import {stopTypeOf} from '../src/shared/catalog/przystanki.ts'
import type {Layer} from '../src/shared/rail.ts'
import {isBuildable} from '../src/shared/worldgen.ts'
import {TestGame} from './pomoc.ts'

/** Kolej między dwiema wsiami, a w jednej z nich tramwaj. Pod dworcem mieszkają ludzie, którzy mają blisko i tu, i tu. */
interface Swiat {
  g: TestGame
  p: Player
  x: number
  y: number
  lewo: Town
  prawo: Town
  /** Dworce w obu wsiach */
  a: Station
  b: Station
}

const SIZE = 44

function meadow(g: TestGame): [number, number] {
  const w = g.world
  const empty = (x0: number, y0: number): boolean => {
    for (let x = x0; x < x0 + SIZE; x++)
      for (let y = y0; y < y0 + SIZE; y++) if (!isBuildable(w.kind(x, y)) || w.blocked(x, y) || w.road(x, y) || w.townAt(x, y)) return false
    return true
  }
  for (let r = 0; r < 80; r++)
    for (let i = -r; i <= r; i++)
      for (const [a, b] of [
        [i, -r],
        [i, r],
        [-r, i],
        [r, i]
      ] as const)
        if (empty(a * 10, b * 10)) return [a * 10, b * 10]
  throw new Error('Nie ma łąki')
}

function swiat(): Swiat {
  const g = new TestGame()
  const p = g.join('ala')
  p.level = 30
  p.money = 1e9
  const [x, y] = meadow(g)
  const settle = (dx: number, dy: number, name: string): Town => {
    g.put(p, x + dx, y + dy - 1)
    const id = g.do(p, {t: 'budynek', type: 'papowka', x: x + dx, y: y + dy, name}).id!
    return g.world.towns.get(g.world.buildings.get(id)!.town!)!
  }
  const lewo = settle(3, 2, 'Lewkowo')
  const prawo = settle(39, 2, 'Prawkowo')
  const w: Omit<Swiat, 'a' | 'b'> = {g, p, x, y, lewo, prawo}
  lay(w, 'rail', [1, 8], [42, 8])
  const [a, b] = [stop(w, 'rail', 4, 8), stop(w, 'rail', 39, 8)]
  a.town = lewo.id
  b.town = prawo.id
  homes(w, prawo, 37, 12, 150)
  return {...w, a, b}
}

type Miejsce = Pick<Swiat, 'g' | 'p' | 'x' | 'y'>

function lay({g, p, x, y}: Miejsce, layer: Layer, from: [number, number], to: [number, number]): void {
  const [dx, dy] = [Math.sign(to[0] - from[0]), Math.sign(to[1] - from[1])]
  const n = Math.max(Math.abs(to[0] - from[0]), Math.abs(to[1] - from[1]))
  g.put(p, x + (from[0] + to[0]) / 2, y + (from[1] + to[1]) / 2)
  g.do(p, {t: 'tor', layer, path: Array.from({length: n + 1}, (_, i) => [x + from[0] + dx * i, y + from[1] + dy * i])})
}

function stop({g, p, x, y}: Miejsce, layer: Layer, dx: number, dy: number): Station {
  g.put(p, x + dx, y + dy + 2)
  return g.world.stations.get(g.do(p, {t: 'stacja', layer, x: x + dx, y: y + dy}).id!)!
}

function homes({g, p, x, y}: Miejsce, town: Town, dx: number, dy: number, people: number): void {
  g.world.addBuilding({
    id: g.world.newId(),
    type: 'blok',
    x: x + dx,
    y: y + dy,
    turn: 0,
    town: town.id,
    owner: p.id,
    stock: {},
    staff: 1,
    people
  })
}

/** Tramwaj z dworca na południe, na osiedle na drugim końcu tej samej wsi */
function tramwaj(s: Swiat): [Station, Station] {
  lay(s, 'tram', [9, 10], [9, 40])
  homes(s, s.lewo, 11, 34, 150)
  const out: [Station, Station] = [stop(s, 'tram', 9, 13), stop(s, 'tram', 9, 34)]
  for (const one of out) one.town = s.lewo.id
  return out
}

const crowd = (s: Station): number => Object.values(s.waiting).reduce((a, b) => a + b, 0)

/** Ilu ludzi wychodzi na każdy z przystanków, gdy co sekundę ktoś ich stamtąd zabiera */
function wychodzi(g: TestGame, stops: readonly Station[], seconds = 600): number[] {
  const out = stops.map(() => 0)
  for (let i = 0; i < seconds; i++) {
    g.now += 1000
    g.game.step()
    spawnPassengers(g.game, 0)
    stops.forEach((s, k) => {
      out[k]! += crowd(s)
      s.waiting = {}
    })
  }
  return out
}

describe('dworzec i przystanek tramwajowy pod tym samym domem', () => {
  it('dom liczy się raz: każdy wybiera pociąg albo tramwaj', () => {
    const s = swiat()
    homes(s, s.lewo, 5, 11, 200)
    const [alone] = wychodzi(s.g, [s.a]) as [number]
    const [t1] = tramwaj(s)
    const shared = areaOf(s.g.game, t1).shared.get(s.a.id)!
    expect(shared).toBeGreaterThan(100)
    expect(s.g.do(s.p, {t: 'rozeznanie', layer: 'tram', x: t1.x, y: t1.y}).rozeznanie!.wybor).toBe(Math.round(shared))
    const [train, tram] = wychodzi(s.g, [s.a, t1]) as [number, number]
    expect(train).toBeGreaterThan(alone * 0.15)
    expect(tram).toBeGreaterThan(alone * 0.15)
    expect(train).toBeLessThan(alone * 0.9)
    expect(train + tram).toBeLessThan(alone * 1.35)
  })

  it('przystanek, z którego nie ma dokąd jechać, nikogo pociągowi nie zabiera', () => {
    const s = swiat()
    homes(s, s.lewo, 5, 11, 200)
    const [before] = wychodzi(s.g, [s.a]) as [number]
    lay(s, 'tram', [9, 10], [9, 20])
    const lone = stop(s, 'tram', 9, 13)
    const [after, idle] = wychodzi(s.g, [s.a, lone]) as [number, number]
    expect(idle).toBe(0)
    expect(after).toBeGreaterThan(before * 0.85)
  })

  it('gdy na dworcu nie ma już gdzie stanąć, ludzie idą na tramwaj', () => {
    const s = swiat()
    homes(s, s.lewo, 5, 11, 200)
    const [t1] = tramwaj(s)
    const [, both] = wychodzi(s.g, [s.a, t1]) as [number, number]
    s.a.waiting = {[s.b.id]: stopTypeOf(s.a).room}
    s.g.now += 60_000
    const [rest] = wychodzi(s.g, [t1]) as [number]
    expect(rest).toBeGreaterThan(both * 1.2)
  })

  it('kolej między wsiami i tramwaj w mieście jeżdżą i zarabiają naraz, każde wozi swoich', () => {
    const s = swiat()
    homes(s, s.lewo, 5, 11, 200)
    const [t1, t2] = tramwaj(s)
    const buy = (at: Station, vehicle: string, stops: Station[]): Train => {
      s.g.put(s.p, at.x, at.y + 2)
      const t = s.g.world.trains.get(s.g.do(s.p, {t: 'kup-pociag', vehicle, station: at.id}).id!)!
      s.g.do(s.p, {t: 'zatrudnij', train: t.id, stops: stops.map(one => one.id)})
      return t
    }
    const train = buy(s.a, 'kosiarka', [s.a, s.b])
    const tram = buy(t1, 'lodz-5n', [t1, t2])
    const seen = {pociag: new Set<number>(), tramwaj: new Set<number>()}
    s.g.run(240, () => {
      for (const one of train.groups) seen.pociag.add(one.to)
      for (const one of tram.groups) seen.tramwaj.add(one.to)
    })
    expect(train.earned).toBeGreaterThan(0)
    expect(tram.earned).toBeGreaterThan(0)
    expect([...seen.pociag].toSorted()).toEqual([s.a.id, s.b.id].toSorted())
    expect([...seen.tramwaj].toSorted()).toEqual([t1.id, t2.id].toSorted())
  })

  it('stary zapis: kto jechał do miejscowości, a nie na przystanek, dojeżdża i płaci, a czekający donikąd idą do domu', () => {
    const s = swiat()
    const [t1, t2] = tramwaj(s)
    const buy = (at: Station, vehicle: string, stops: Station[]): number => {
      s.g.put(s.p, at.x, at.y + 2)
      const id = s.g.do(s.p, {t: 'kup-pociag', vehicle, station: at.id}).id!
      s.g.do(s.p, {t: 'zatrudnij', train: id, stops: stops.map(one => one.id)})
      return id
    }
    const ids = [buy(s.a, 'kosiarka', [s.a, s.b]), buy(t2, 'lodz-5n', [t2, t1])]
    const [train, tram] = ids.map(id => s.g.world.trains.get(id)!) as [Train, Train]
    train.groups = [{from: s.a.id, to: s.prawo.id, count: 6}]
    tram.groups = [{from: t2.id, to: s.lewo.id, count: 5}]
    // Miejscowość o tym numerze dawno znikła z mapy
    s.a.waiting = {[s.prawo.id]: 4, 999_999: 7}
    for (const t of [train, tram]) s.g.world.touch('pociag', t)
    s.g.world.touch('stacja', s.a)
    s.g.world.save()

    const again = new TestGame(s.g.world.store)
    again.now = s.g.now
    again.join('ala')
    const old = ids.map(id => again.world.trains.get(id)!)
    // Przy wczytaniu każdy dostaje przystanek w swojej miejscowości, na trasie swojego kursu
    expect(old.map(t => t.groups.map(one => one.to))).toEqual([[s.b.id], [t1.id]])
    const platform = again.world.stations.get(s.a.id)!
    expect(platform.waiting).toEqual({[s.b.id]: 4})
    expect(again.run(120, () => old.every(t => t.earned > 0))).toBe(true)
    // Ci z peronu też nie zostają na zawsze: zabiera ich następny kurs
    expect(again.run(240, () => !platform.waiting[s.b.id])).toBe(true)
  })
})

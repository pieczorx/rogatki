import {afterEach, beforeEach, describe, expect, it} from 'vitest'
import {phone, ui} from '../src/client/state.ts'
import {bezOgonkow, pasuje, typyO, wyniki} from '../src/client/ui/szukaj.ts'
import {world} from '../src/client/world.ts'
import {chunkAt, distance} from '../src/shared/geo.ts'
import type {Me, TownInfo} from '../src/shared/protocol.ts'
import {NAJWIECEJ_MIEJSC} from '../src/shared/szukanie.ts'
import {TestGame} from './pomoc.ts'

describe('wyszukiwarka na mapie', () => {
  it('rozumie pisanie bez polskich liter i w dowolnej kolejności', () => {
    expect(bezOgonkow('Żółta Łódź, część 2')).toBe('zolta lodz czesc 2')
    expect(pasuje('lodz', 'Nowa Łódź')).toBe(true)
    expect(pasuje('łódz nowa', 'Nowa Łódź')).toBe(true)
    expect(pasuje('odz', 'Nowa Łódź')).toBe(false)
  })

  it('zna budynki po nazwie, choć żaden nie stoi w okolicy', () => {
    expect(typyO('TARTAK')).toContain('wyrab')
    expect(typyO('xyzzy')).toEqual([])
  })

  it('serwer pokazuje tylko to, co gracz ma na mapie, od najbliższego', () => {
    const g = new TestGame()
    const p = g.join('Ala')
    const t = g.world.towns.get(g.world.spawnTown!)!
    g.put(p, t.x, t.y)
    const {explored} = g.game.sessions.get(p.id)!
    const typy = [...new Set([...g.world.buildings.values()].map(b => b.type))].slice(0, 20)
    const jest = g.do(p, {t: 'szukaj', types: typy}).znalezione!
    expect(jest.length).toBeGreaterThan(0)
    expect(jest.length).toBeLessThanOrEqual(NAJWIECEJ_MIEJSC)
    expect(jest.every(b => explored.has(chunkAt(b.x, b.y)))).toBe(true)
    const daleko = jest.map(b => distance(b.x, b.y, p.x, p.y))
    expect(daleko).toEqual([...daleko].sort((a, b) => a - b))
    // Ten sam budynek znika z wyników, gdy zniknie z mapy gracza
    explored.clear()
    g.game.time += 1000
    expect(g.do(p, {t: 'szukaj', types: typy}).znalezione).toEqual([])
    g.game.time += 1000
    expect(g.do(p, {t: 'szukaj', types: 'tartak' as never}).znalezione).toEqual([])
  })
})

describe('lista wyników', () => {
  beforeEach(() => {
    ui.me = {id: 1, x: 0, y: 0, riding: null, auto: null, statek: null} as unknown as Me
    world.explored.clear()
    world.explored.add(chunkAt(40, 0))
    world.explored.add(chunkAt(90, 0))
    for (const [id, name, x] of [
      [1, 'Rybno Dalekie', 90],
      [2, 'Rybno', 40],
      [3, 'Rybno Nieznane', 4000]
    ] as const)
      world.towns.set(id, {id, name, x, y: 0, population: 10} as unknown as TownInfo)
    phone.state = {friends: [{id: 9, name: 'Rybka', online: true, at: {x: 3000, y: 0}}, {id: 8, name: 'Ryba', online: false}]} as never
  })
  afterEach(() => {
    ui.me = null
    phone.state = null
    world.towns.clear()
    world.explored.clear()
  })

  it('miasta od najbliższego, bez nieodkrytych, a znajomy tylko wtedy, gdy jest w grze', () => {
    expect(wyniki('ryb', []).map(w => w.nazwa)).toEqual(['Rybno', 'Rybno Dalekie', 'Rybka'])
    expect(wyniki('ryb', [])[2]).toMatchObject({znajomy: 9})
    expect(wyniki('  ', [])).toEqual([])
  })
})

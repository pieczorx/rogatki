import {beforeEach, describe, expect, it} from 'vitest'
import type {Player} from '../src/server/types.ts'
import {distance} from '../src/shared/geo.ts'
import type {IleMam} from '../src/shared/protocol.ts'
import {raise, rozpocznij, TestGame} from './pomoc.ts'

// Ile tego mam: licznik w sklepie z budynkami i lista miejsc

let g: TestGame
let p: Player

beforeEach(() => {
  g = new TestGame()
  p = g.join('ala')
})

const budynki = (type?: string): IleMam => g.do(p, {t: 'ile-mam', co: 'budynki', ...(type && {type})}).mam!
const wsie = (): {x: number; y: number}[] => [...g.world.towns.values()].slice(0, 2).map(({x, y}) => ({x, y}))

describe('ile mam budynków', () => {
  it('na początku nie ma nic, a cudze domy się nie liczą', () => {
    const inny = g.join('olek')
    raise(g, inny, 'dom', wsie()[0]!)
    expect(budynki().ile).toEqual({})
    expect(budynki('dom')).toEqual({ile: {}, lista: []})
  })

  it('liczy każdy rodzaj osobno, a budowy w toku obok gotowych', () => {
    const [a, b] = wsie()
    raise(g, p, 'dom', a!)
    raise(g, p, 'dom', a!)
    raise(g, p, 'dom', b!)
    rozpocznij(g, p, 'dom', b!)
    raise(g, p, 'magazyn', a!)
    const {ile} = budynki()
    expect(ile.dom).toEqual([3, 1])
    expect(ile.magazyn).toEqual([1, 0])
    expect(budynki().lista).toBeUndefined()
  })

  it('lista zaczyna się od najbliższych, zna środek i miejscowość', () => {
    const [a, b] = wsie()
    const daleki = raise(g, p, 'dom', b!)
    const bliski = raise(g, p, 'dom', a!)
    const plac = rozpocznij(g, p, 'dom', a!)
    g.put(p, a!.x, a!.y)
    const {lista} = budynki('dom')
    expect(lista!.map(s => s.id).at(-1)).toBe(daleki.id)
    expect(lista!.find(s => s.id === plac.id)?.budowa).toBe(true)
    const jeden = lista!.find(s => s.id === bliski.id)!
    expect(jeden.budowa).toBeUndefined()
    expect(jeden.miasto).toBe(g.world.towns.get(bliski.town ?? -1)?.name ?? jeden.miasto)
    expect(jeden.x).toBeGreaterThan(bliski.x)
    const daleko = lista!.map(s => distance(s.x, s.y, p.x, p.y))
    expect(daleko).toEqual(daleko.toSorted((x, y) => x - y))
  })

  it('zburzony i sprzedany znika z licznika', () => {
    const dom = raise(g, p, 'dom', wsie()[0]!)
    expect(budynki().ile.dom).toEqual([1, 0])
    g.world.removeBuilding(dom)
    expect(budynki().ile.dom).toBeUndefined()
  })

  it('przy setkach sztuk lista ma koniec i mówi, ilu brakuje', () => {
    const wzor = raise(g, p, 'dom', wsie()[0]!)
    for (let i = 0; i < 700; i++) {
      const id = g.world.newId()
      g.world.buildings.set(id, {...wzor, id, x: wzor.x + i})
      g.world.estates.get(p.id)!.add(id)
    }
    const od = performance.now()
    const mam = budynki('dom')
    expect(mam.ile.dom).toEqual([701, 0])
    expect(mam.lista).toHaveLength(600)
    expect(mam.dalej).toBe(101)
    expect(performance.now() - od).toBeLessThan(100)
  })

  it('przystanki mają swoje nazwy i swój licznik', () => {
    const {x, y} = wsie()[0]!
    const s = {
      id: g.world.newId(),
      name: 'Rynek',
      layer: 'bus' as const,
      x,
      y,
      axis: 2 as const,
      side: 0 as const,
      level: 1,
      owner: p.id,
      town: null
    }
    g.world.addStation({...s, waiting: {}, cargo: {}})
    const {ile} = g.do(p, {t: 'ile-mam', co: 'przystanki'}).mam!
    const [type] = Object.keys(ile)
    expect(Object.values(ile)).toEqual([[1, 0]])
    expect(g.do(p, {t: 'ile-mam', co: 'przystanki', type: type!}).mam!.lista).toMatchObject([{id: s.id, name: 'Rynek'}])
  })
})

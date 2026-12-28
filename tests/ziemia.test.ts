import {describe, expect, it} from 'vitest'
import {BUILDINGS, type BuildingType} from '../src/shared/catalog/buildings.ts'
import {Shape} from '../src/client/render/kit.ts'
import {angleOf, cellsOf} from '../src/shared/obrys.ts'
import {landPrice, plotAt, plotCorner} from '../src/shared/ziemia.ts'
import {WorldGen} from '../src/shared/worldgen.ts'

describe('ziemia', () => {
  it('ma cenę z ziarna: tę samą u każdego, inną na innym polu, a przy rynku wyższą', () => {
    const [a, b] = [new WorldGen(5), new WorldGen(5)]
    const v = a.nearestVillage(0, 0)!
    const prices = new Set<number>()
    for (let i = 0; i < 40; i++) {
      const plot = plotAt(v.x + 200 + i * 4, v.y + 160)
      expect(landPrice(a, plot)).toBe(landPrice(b, plot))
      prices.add(landPrice(a, plot))
    }
    expect(prices.size).toBeGreaterThan(8)
    expect(landPrice(a, plotAt(v.x, v.y))).toBeGreaterThan(Math.max(...prices))
  })

  it('oddaje lewy górny róg działki', () => {
    expect(plotCorner(plotAt(-3, 9))).toEqual({x: -4, y: 8})
  })
})

describe('obrys budynku', () => {
  it('obraca plan razem z budynkiem', () => {
    const type: BuildingType = {...BUILDINGS.get('papowka')!, id: 'proba-obrysu', size: 2, plan: ['#.', '..']}
    const solid = (turn: number): string[] =>
      cellsOf(type, turn)
        .filter(c => c.solid)
        .map(c => `${c.x},${c.y}`)
    expect(solid(0)).toEqual(['0,0'])
    expect(solid(1)).toEqual(['1,0'])
    expect(solid(2)).toEqual(['1,1'])
    expect(solid(3)).toEqual(['0,1'])
    expect(cellsOf(type, 0)).toHaveLength(4)
  })
  it('obraca pola dokładnie tak, jak rysuje się model, dla każdego budynku z przejazdem', () => {
    const crooked: BuildingType = {...BUILDINGS.get('papowka')!, id: 'proba-modelu', size: 3, plan: ['#..', '#..', '##.']}
    for (const type of [crooked, ...[...BUILDINGS.values()].filter(b => b.plan)]) {
      const mid = type.size / 2
      // Zamiast modelu słupek na każdej ścianie, obrócony tym samym kodem, którym świat obraca budynki
      const model = new Shape()
      for (const c of cellsOf(type, 0)) if (c.solid) model.box(c.x + 0.5 - mid, 0, c.y + 0.5 - mid, 0.4, 1, 0.4, '#ffffff')
      for (let turn = 0; turn < 4; turn++) {
        const {position} = new Shape().add(model, mid, 0, mid, angleOf(turn))
        const walls = new Set<string>()
        for (let i = 0; i < position.length; i += 3) walls.add(`${Math.floor(position[i]!)},${Math.floor(position[i + 2]!)}`)
        const cells = cellsOf(type, turn).filter(c => c.solid)
        expect([...walls].sort(), `${type.id}, obrót ${turn}`).toEqual(cells.map(c => `${c.x},${c.y}`).sort())
      }
    }
  })
})

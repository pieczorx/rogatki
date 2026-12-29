import {describe, expect, it} from 'vitest'
import {BUILDING_LIST, buildingType} from '../src/shared/catalog/buildings.ts'
import {chunkAt, distance} from '../src/shared/geo.ts'
import {rodzajeSklepu, RODZAJE_SKLEPOW} from '../src/shared/sklepy-obok.ts'
import {TestGame} from './pomoc.ts'

describe('sklepy w okolicy', () => {
  it('każdy rodzaj ma swoje budynki, a wiejskie sklepy mają swój rodzaj', () => {
    for (const co of RODZAJE_SKLEPOW)
      expect(
        BUILDING_LIST.some(b => rodzajeSklepu(b).includes(co)),
        co
      ).toBe(true)
    const jeden = (id: string) => rodzajeSklepu(buildingType(id))
    expect(jeden('kram')).toEqual(['kram'])
    expect(jeden('ciucholand')).toEqual(['ubrania'])
    expect(jeden('elektronika')).toEqual(['telefon'])
    expect(jeden('komis')).toEqual(['komis'])
    expect(jeden('salon')).toEqual(['salon'])
    expect(jeden('stocznia-mala')).toEqual(['stocznia'])
    expect(jeden('papowka')).toEqual([])
  })

  it('znane sklepy mają adres od najbliższego, a o nieodkrytych wiadomo tylko, w którą to stronę', () => {
    const g = new TestGame()
    const p = g.join('ala')
    const {explored} = g.game.sessions.get(p.id)!
    const obok = g.do(p, {t: 'sklepy-obok'}).sklepy!
    expect(obok.map(s => s.co)).toEqual([...RODZAJE_SKLEPOW])
    expect(obok.some(s => s.wiatr !== undefined)).toBe(true)
    for (const {co, znane} of obok) {
      const drogi = znane.map(q => distance(q.x, q.y, p.x, p.y))
      expect(znane.every(q => rodzajeSklepu(buildingType(q.type)).includes(co) && explored.has(chunkAt(q.x, q.y)))).toBe(true)
      expect(drogi.every((d, i) => i === 0 || d >= drogi[i - 1]! - 3)).toBe(true)
    }

    // Kto dojdzie na miejsce, ten dostaje adres
    const szukany = obok.find(s => s.wiatr !== undefined && !s.znane.length)!.co
    const cel = [...g.world.buildings.values()]
      .filter(b => rodzajeSklepu(buildingType(b.type)).includes(szukany))
      .sort((a, b) => distance(a.x, a.y, p.x, p.y) - distance(b.x, b.y, p.x, p.y))[0]!
    g.put(p, cel.x - 2, cel.y - 2)
    g.run(3)
    const teraz = g.do(p, {t: 'sklepy-obok'}).sklepy!.find(s => s.co === szukany)!
    expect(teraz.znane[0]).toMatchObject({id: cel.id, type: cel.type})
  })

  it('pytanie co chwilę dostaje odmowę', () => {
    const g = new TestGame()
    const p = g.join('ala')
    g.do(p, {t: 'sklepy-obok'})
    expect(g.refusal(p, {t: 'sklepy-obok'})).toBe('Chwila, mapa się rozkłada')
  })
})

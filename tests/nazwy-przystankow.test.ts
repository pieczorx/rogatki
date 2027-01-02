import {describe, expect, it} from 'vitest'
import type {Station} from '../src/server/types.ts'
import {NAME_FREE_MS, NAME_LIMIT, zNumerem} from '../src/shared/nazwy.ts'
import {fold} from '../src/shared/slownictwo.ts'
import {ulice} from './ulice.ts'

describe('nazwy przystanków', () => {
  it('numer rośnie, a nie dokleja się drugi, i mieści się na tablicy', () => {
    const zajete = new Set(['Rynek', 'Rynek 2', 'Rynek 4'])
    const z = (name: string): string => zNumerem(name, NAME_LIMIT.stacja, one => zajete.has(one))
    expect(z('Młyn')).toBe('Młyn')
    expect(z('Rynek')).toBe('Rynek 3')
    expect(z('Rynek 2')).toBe('Rynek 3')
    const dluga = 'Wola Pierogowa Dolna Zdrój 1'
    zajete.add(dluga)
    expect(z(dluga).length).toBeLessThanOrEqual(NAME_LIMIT.stacja)
  })

  it('nowy przystanek nigdy nie dostaje nazwy, którą ma już inny w okolicy', () => {
    const m = ulice(160)
    m.ulica({x: 2, y: 20}, {x: 150, y: 20})
    const stoi: Station[] = []
    for (let i = 0; i < 10; i++) {
      m.g.put(m.p, 6 + i * 15, 20)
      const {id} = m.g.do(m.p, {t: 'stacja', layer: 'bus', x: 6 + i * 15, y: 20, axis: 2})
      stoi.push(m.g.world.stations.get(id!)!)
      // Po zburzeniu jednego z numerowanych jest ich mniej, ale ostatni numer nadal ktoś ma
      if (i === 8) m.g.do(m.p, {t: 'zburz-stacje', id: stoi.splice(5, 1)[0]!.id})
    }
    const nazwy = stoi.map(s => fold(s.name))
    expect(new Set(nazwy).size).toBe(nazwy.length)
  })

  it('zajętą nazwę gra odmawia i podaje wolną, a cudzy przystanek liczy się także z innej warstwy', () => {
    const m = ulice(160)
    m.ulica({x: 2, y: 20}, {x: 150, y: 20})
    const [a, b, obcy] = [m.przystanek(10, 20, 2, 1), m.przystanek(40, 20, 2, 1), m.przystanek(70, 20, 2, 1)]
    const gosc = m.g.join('gosc')
    Object.assign(a, {name: 'Rynek'})
    Object.assign(obcy, {name: 'Młyn', owner: gosc.id, layer: 'tram'})
    m.g.now += NAME_FREE_MS
    m.g.game.step()
    m.g.put(m.p, b.x, b.y)
    for (const [name, wolna] of [
      ['rynek', 'rynek 2'],
      ['Młyn', 'Młyn 2']
    ]) {
      const odmowa = m.g.game.act(m.p.id, {t: 'nazwij-stacje', id: b.id, name: name!, price: 1e9})
      expect(odmowa).toMatchObject({ok: false, error: {t: 'Ta nazwa jest już zajęta', p: {wolna}}})
    }
    Object.assign(obcy, {owner: m.p.id})
    m.g.do(m.p, {t: 'nazwij-stacje', id: b.id, name: 'Młyn', price: 1e9})
    expect(b.name).toBe('Młyn')
  })
})

import {describe, expect, test} from 'vitest'
import type {Shape} from '../src/client/render/kit.ts'
import {buildingModel, partsOf} from '../src/client/render/models/index.ts'
import {propShape} from '../src/client/render/models/props.ts'
import {OBRAZKI} from '../src/client/ui/sekrety/obrazki.ts'
import {SEKRET_IDS} from '../src/shared/sekrety/index.ts'

/** Ile miejsca zajmuje bryła w każdą stronę; NaN w wierzchołku psuje cały kadr, więc wychodzi tu od razu */
function rozmiar(s: Shape): number[] {
  const [od, do_] = [
    [Infinity, Infinity, Infinity],
    [-Infinity, -Infinity, -Infinity]
  ]
  for (const [i, v] of s.position.entries()) {
    od[i % 3] = Math.min(od[i % 3]!, v)
    do_[i % 3] = Math.max(do_[i % 3]!, v)
  }
  return od.map((v, i) => do_[i]! - v)
}

describe('obrazki w dzienniku sekretów', () => {
  test.each(SEKRET_IDS)('%s ma obrazek, a w nim coś widać', id => {
    const s = OBRAZKI[id]!()
    expect(s.vertices).toBeGreaterThan(200)
    for (const wymiar of rozmiar(s)) {
      expect(wymiar).toBeGreaterThan(0.05)
      expect(wymiar).toBeLessThan(6)
    }
    expect(s.build().getAttribute('position').count).toBe(s.vertices)
  })

  // Krowa i budynki są wspólne dla całej gry: dołożona do nich czapka zostałaby na każdej krowie
  test('obrazek nie dokleja niczego do wspólnych modeli', () => {
    const wspolne = (): number[] => [
      propShape('krowa', 0).vertices,
      ...['merlion', 'syrenka'].map(id => buildingModel(id, 1).vertices),
      ...['piza', 'pierog'].map(id => partsOf(buildingModel(id, 1)).find(p => p.chwieje)!.shape.vertices)
    ]
    const przed = wspolne()
    const raz = SEKRET_IDS.map(id => OBRAZKI[id]!().vertices)
    expect(SEKRET_IDS.map(id => OBRAZKI[id]!().vertices)).toEqual(raz)
    expect(wspolne()).toEqual(przed)
  })
})

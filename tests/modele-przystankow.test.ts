import {describe, expect, it} from 'vitest'
import {STOPS} from '../src/shared/catalog/przystanki.ts'
import type {Shape} from '../src/client/render/kit.ts'
import {type Czesc, stationModel} from '../src/client/render/models/stations.ts'

/**
 * Przystanek nie wchodzi w sąsiedni budynek: bryła mieści się w polach, które zajmuje według katalogu.
 * Tor leży wzdłuż X na polu z = 0, a peron po stronie +Z.
 */

/** Farba, okap i zaokrąglenia: mniej niż szpara między budynkami */
const LUZ = 0.02
const ODMIANY = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]

function ramka(s: Shape): {x: number; near: number; far: number; low: number} {
  const out = {x: 0, near: Infinity, far: -Infinity, low: Infinity}
  for (let i = 0; i < s.position.length; i += 3) {
    out.x = Math.max(out.x, Math.abs(s.position[i]!))
    out.low = Math.min(out.low, s.position[i + 1]!)
    out.near = Math.min(out.near, s.position[i + 2]!)
    out.far = Math.max(out.far, s.position[i + 2]!)
  }
  return out
}

describe('modele przystanków', () => {
  for (const kind of STOPS.values()) {
    const [layer] = kind.layers
    const waski = layer === 'tram' && (kind.dawny || !kind.deep)
    const czesci: (Czesc | undefined)[] = [
      ...(layer !== 'tram' || kind.deep ? [undefined] : []),
      ...(waski ? (['jeden', 'para', 'drugi', 'wyspa'] as const) : []),
      ...(layer === 'bus' || kind.uklad === 'wyspa' ? (['naprzeciw'] as const) : []),
      ...(kind.uklad === 'dwa' ? (['skos'] as const) : [])
    ]
    it(`${kind.id} mieści się w swoim obrysie`, () => {
      for (const part of czesci)
        for (const seed of ODMIANY) {
          const {shape, boards, high} = stationModel(kind.id, seed, part)
          expect(shape.position.length, `${part}`).toBeGreaterThan(300)
          expect(shape.position.every(Number.isFinite)).toBe(true)
          const {x, near, far} = ramka(shape)
          expect(x, `długość ${part}`).toBeLessThanOrEqual(kind.long / 2 + LUZ)
          const naChodniku = (part && part !== 'naprzeciw' && part !== 'skos') || (part === 'naprzeciw' && layer === 'bus') || !kind.deep
          // Krawędź wyspy leży już na polu drugiego toru, tak samo jak zwykły peron na polu swojego
          const back = part === 'naprzeciw' && kind.uklad ? 1.64 : naChodniku ? 0.5 : kind.deep + 0.5
          expect(far, `głębokość ${part}`).toBeLessThanOrEqual(back + LUZ)
          const zaTorem = part === 'skos' ? -1.5 - Math.SQRT1_2 : kind.uklad === 'dwa' ? -2.5 : part === 'para' ? -1.5 : -0.5
          expect(near, `strona toru ${part}`).toBeGreaterThanOrEqual(zaTorem - LUZ)
          expect(high).toBeLessThan(6)
          for (const b of boards) expect(Math.abs(b.x) + b.w / 2, 'tablica').toBeLessThanOrEqual(kind.long / 2 + LUZ)
        }
    })
    it(`${kind.id} nie zjada całej karty graficznej`, () => {
      const most = 2600 + 2600 * kind.long * Math.max(1, Math.min(2, kind.deep))
      for (const seed of [0, 1, 2, 3])
        expect(stationModel(kind.id, seed, layer === 'tram' && !kind.deep ? 'jeden' : undefined).shape.position.length / 9).toBeLessThan(
          most
        )
    })
  }

  // Pas 0.44-0.74 od osi toru należy do podróżnych, od peronu po czapkę; na samej rampie nikt nie czeka
  const zPeronem = [...STOPS.values()].filter(k => k.layers[0] !== 'bus' && k.deep && !k.rampa?.tylko).map(k => k.id)
  it.each(zPeronem)('%s zostawia miejsce podróżnym', id => {
    for (const seed of [0, 1, 2, 3]) {
      const {position: p} = stationModel(id, seed).shape
      let wchodzi = 0
      for (let i = 0; i < p.length; i += 9) {
        const at = (k: number): number => (p[i + k]! + p[i + 3 + k]! + p[i + 6 + k]!) / 3
        if (at(2) > 0.46 && at(2) < 0.72 && at(1) > 0.26 && at(1) < 0.8) wchodzi++
      }
      expect(wchodzi).toBe(0)
    }
  })

  it('odmiany naprawdę się różnią', () => {
    const sumy = new Set(
      ODMIANY.map(seed =>
        stationModel('rail-stacyjka', seed)
          .shape.color.reduce((a, b) => a + b, 0)
          .toFixed(2)
      )
    )
    expect(sumy.size).toBeGreaterThan(2)
  })
})

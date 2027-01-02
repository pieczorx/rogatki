import {describe, expect, it} from 'vitest'
import {odsunieta, ulozLinie} from '../src/client/ui/linieNaMapie.ts'
import {jedenZLinii} from '../src/client/ui/trasyLinii.ts'
import type {TrainSummary} from '../src/shared/protocol.ts'

const KADR = {x: 0, y: 0, skala: 4, w: 0, h: 0, px: 1}
const szlak = [0, 0, 40, 0, 60, 20, 60, 60]
const tylem = (xy: readonly number[]): number[] =>
  Array.from({length: xy.length / 2}, (_, i) => xy.slice(xy.length - 2 * i - 2, xy.length - 2 * i)).flat()

describe('linie na mapie', () => {
  it('na wspólnym torze leżą obok siebie i różnią się kolorem, a skrzyżowanie nikogo nie przesuwa', () => {
    const linie = ulozLinie([
      {numer: 'R1', trasy: [{xy: szlak}]},
      {numer: 'R2', trasy: [{xy: tylem(szlak)}]},
      {numer: 'R3', trasy: [{xy: [0, 1, 40, 1, 60, 21]}]},
      {numer: 'R4', trasy: [{xy: [20, -50, 20, 50]}]}
    ])
    expect(linie.map(l => l.numer)).toEqual(['R1', 'R2', 'R3', 'R4'])
    const [r1, r2, r3, r4] = linie
    expect(new Set([r1!.bok, r2!.bok, r3!.bok])).toEqual(new Set([0, 1, -1]))
    expect(new Set(linie.map(l => l.barwa)).size).toBe(4)
    expect(r4!.bok).toBe(0)
  })

  it('kto jedzie z powrotem, ten na mapie zostaje po tej samej stronie toru', () => {
    const tam = odsunieta(szlak, KADR, 6)
    const nazad = tylem(odsunieta(tylem(szlak), KADR, 6))
    expect(nazad).toHaveLength(tam.length)
    for (const [i, v] of tam.entries()) expect(nazad[i]).toBeCloseTo(v, 6)
    // Na prostym odcinku dokładnie o tyle, o ile prosi, i nigdzie daleko od drogi
    expect(tam[1]! - 2).toBeCloseTo(6)
    const srodek = odsunieta(szlak, KADR, 0)
    for (let i = 0; i < tam.length; i += 2) expect(Math.hypot(tam[i]! - srodek[i]!, tam[i + 1]! - srodek[i + 1]!)).toBeLessThan(6 * 2.7)
  })

  it('o drogę pyta się raz na linię, a nie raz na pojazd', () => {
    const bus = (id: number, stops: number[], reszta: Partial<TrainSummary> = {}): TrainSummary => ({
      id,
      name: '',
      type: 'ogorek',
      layer: 'bus',
      cars: 1,
      status: 'jazda',
      driver: 'Halina',
      earned: 0,
      x: 0,
      y: 0,
      people: 0,
      seats: 40,
      stops,
      next: 0,
      siec: 1,
      najem: 0,
      ...reszta
    })
    const flota = [...Array.from({length: 10}, (_, i) => bus(i, i % 2 ? [1, 2] : [2, 1])), bus(20, [1, 3]), bus(21, [4, 5], {driver: null})]
    expect([...jedenZLinii(flota).values()].map(t => t.id)).toEqual([0, 20])
  })
})

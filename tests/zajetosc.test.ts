import {describe, expect, it} from 'vitest'
import {Occupancy} from '../src/server/sim/zajetosc.ts'
import type {Train} from '../src/server/types.ts'
import {Znaki} from '../src/server/znaki.ts'

const pojazd = (v: number): Train => ({motion: {v}}) as unknown as Train

describe('kto ma pole przed sobą', () => {
  it('kto stanął i stracił pole, liczy drogę od nowa, zamiast ruszyć po zapamiętanej', () => {
    // Tak zderzały się pociąg i tramwaj na krzyżowaniu szyn: oba stanęły, jeden zabrał pole, a drugi ruszył, jakby dalej było jego
    const tor = new Occupancy(new Znaki())
    const [pociag, tramwaj] = [pojazd(4), pojazd(0)]
    tor.zastrzez(pociag, [10, 11, 12], 9, 3)
    expect(tor.hamujeZ(pociag, 9, 1)).toBe(true)
    pociag.motion.v = 0
    expect(tor.free(11, tramwaj)).toBe(true)
    tor.zastrzez(tramwaj, [30, 11, 31], 29, 3)
    expect(tor.hamujeZ(pociag, 9, 1)).toBe(false)
    expect(tor.hamujeZ(tramwaj, 29, 1)).toBe(true)
    // Teraz to tramwaj jedzie, więc pociąg widzi pole jako zajęte
    tramwaj.motion.v = 1
    expect(tor.free(11, pociag)).toBe(false)
  })

  it('własna, dłuższa droga niczego nie unieważnia', () => {
    const tor = new Occupancy(new Znaki())
    const t = pojazd(2)
    tor.zastrzez(t, [1, 2], 0, 2)
    tor.zastrzez(t, [1, 2, 3], 0, 3)
    expect(tor.hamujeZ(t, 0, 3)).toBe(true)
  })
})

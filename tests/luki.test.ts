import {describe, expect, it} from 'vitest'
import type {Dir} from '../src/shared/geo.ts'
import {headTile} from '../src/shared/motion.ts'
import {TEMPO_LUKU, tempoLuku} from '../src/shared/luki.ts'
import {Terrain} from '../src/shared/worldgen.ts'
import {Plac} from './plac.ts'

// Szybki pociąg zwalnia na łuku tym mocniej, im ostrzejszy łuk, a zwykły jedzie jak dotąd

function plac(): Plac {
  const g = new Plac()
  g.world.kind = () => Terrain.GRASS
  g.world.gen.height = () => 0
  return g
}
/** Jedzie z A do B; oddaje największą prędkość w pobliżu pola toru */
function przejazd(
  type: string,
  punkty: readonly (readonly [number, number])[],
  koniec: [number, number]
): (x: number, y: number) => number {
  const g = plac()
  g.tor(punkty, {drut: true})
  const a = g.stop('A', 6)
  const b = g.stop('B', koniec[0], koniec[1])
  const t = g.pociag(type, 7)
  g.zatrudnij(t, [b, a], 'wahadlo')
  const bylo: {x: number; y: number; v: number}[] = []
  const dojechal = g.run(200, () => {
    const {x, y} = headTile(t.motion)
    bylo.push({x: x - 3000, y: y - 3000, v: t.motion.v})
    return t.status === 'stacja' && t.motion.v === 0 && x > 3060
  })
  expect(dojechal).toBe(true)
  return (x, y) => Math.max(...bylo.filter(q => Math.hypot(q.x - x, q.y - y) < 1.6).map(q => q.v))
}
describe('tempo w łuku', () => {
  const E = 2 as Dir
  const SE = 3 as Dir
  const S = 4 as Dir
  it('zależy od tego, ile skrętów w jedną stronę leży obok siebie', () => {
    expect(tempoLuku([E, E, E], 1)).toBe(Infinity)
    expect(tempoLuku([E, E, E, SE, SE, SE, SE], 3)).toBe(TEMPO_LUKU[1])
    expect(tempoLuku([E, E, E, SE, S, S, S, S], 3)).toBe(TEMPO_LUKU[2])
    expect(tempoLuku([E, E, E, SE, S, S, S, S], 4)).toBe(TEMPO_LUKU[2])
    // Skręty daleko od siebie to dwa łagodne łuki
    expect(tempoLuku([E, E, SE, SE, SE, SE, SE, S, S], 2)).toBe(TEMPO_LUKU[1])
    // Przejazd z toru na tor skręca tam i z powrotem, więc to nie róg
    expect(tempoLuku([E, E, SE, E, E, E], 2)).toBe(TEMPO_LUKU[1])
    // Pętla
    expect(tempoLuku([0, 1, 2, 3, 4, 5, 6, 7], 4)).toBe(TEMPO_LUKU[4])
    for (let i = 1; i < 4; i++) expect(TEMPO_LUKU[i + 1]).toBeLessThan(TEMPO_LUKU[i]!)
  })
})

describe('pociąg w łuku', () => {
  const ROG = [
    [0, 0],
    [110, 0],
    [111, 1],
    [111, 60]
  ] as const
  const LAGODNY = [
    [0, 0],
    [60, 0],
    [90, 30],
    [130, 30]
  ] as const

  it('najszybszy zwalnia przed rogiem i rozpędza się za nim', () => {
    const v = przejazd('ed250', ROG, [111, 54])
    expect(v(90, 0)).toBeGreaterThan(15)
    expect(v(111, 1)).toBeLessThanOrEqual(TEMPO_LUKU[2] + 0.3)
    expect(v(111, 1)).toBeGreaterThan(TEMPO_LUKU[2] - 2)
    expect(v(111, 35)).toBeGreaterThan(TEMPO_LUKU[2] + 2)
  })

  it('na łagodnym łuku zwalnia mniej', () => {
    const v = przejazd('ed250', LAGODNY, [124, 30])
    expect(v(60, 0)).toBeLessThanOrEqual(TEMPO_LUKU[1] + 0.3)
    expect(v(60, 0)).toBeGreaterThan(TEMPO_LUKU[2])
  })

  it('zwykłego łuk nie spowalnia, także przy samym rogu', () => {
    const v = przejazd('sa133', ROG, [111, 54])
    expect(v(111, 1)).toBe(v(30, 0))
  })
})

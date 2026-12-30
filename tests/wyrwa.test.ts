import {describe, expect, it} from 'vitest'
import type {Player, Station, Train} from '../src/server/types.ts'
import type {Point} from '../src/shared/geo.ts'
import {say} from '../src/shared/i18n/tlumacz.ts'
import {Plac} from './plac.ts'

const DIESEL = 'sa133'
const powod = (g: Plac, t: Train): string => say(g.game.trainInfo(t).powod?.text ?? '')

/** Prosta linia 0..200 i objazd, który odchodzi w polu 40 i wraca w polu 160, `daleko` pól w bok, najwyżej trzydzieści */
function zObjazdem(daleko: number): {g: Plac; a: Station; b: Station; tor: Point[]; t: Train} {
  const g = new Plac()
  const tor = g.tor([
    [0, 0],
    [200, 0]
  ])
  g.tor([
    [40, 0],
    [40 + daleko, daleko],
    [160 - daleko, daleko],
    [160, 0]
  ])
  const [a, b] = [g.stop('A', 5), g.stop('B', 195)]
  const t = g.pociag(DIESEL, 12)
  g.zatrudnij(t, [b, a])
  return {g, a, b, tor, t}
}

const zburz = (g: Plac, {x, y}: Point, p: Player = g.p): void => {
  g.put(p, x, y + 2)
  g.do(p, {t: 'zburz-tor', layer: 'rail', tiles: [[x, y]]})
}

describe('rozebrany tor na trasie', () => {
  it('krótkim objazdem pociąg jedzie dalej bez słowa', () => {
    const {g, tor, t} = zObjazdem(10)
    g.run(90)
    // Stoi przy peronie, więc obie drogi ma przed sobą
    expect(g.run(60, () => t.status === 'stacja')).toBe(true)
    zburz(g, tor[100]!)
    expect(g.run(200, () => t.status === 'brak-trasy')).toBe(false)
    expect(t.przerwa).toBeUndefined()
  })

  it('zamiast wycieczki przez całą mapę staje, pokazuje brakujące pole i rusza, gdy tor wróci', () => {
    const g = new Plac()
    const tor = g.tor([
      [0, 0],
      [100, 0]
    ])
    // Naokoło jest prawie pięć razy dalej
    g.tor([
      [20, 0],
      [22, 2],
      [22, 180],
      [24, 182],
      [76, 182],
      [78, 180],
      [78, 2],
      [80, 0]
    ])
    const [a, b] = [g.stop('A', 5), g.stop('B', 95)]
    const t = g.pociag(DIESEL, 12)
    g.zatrudnij(t, [b, a])
    // Pełne okrążenie, żeby znał obie drogi
    g.run(90)
    expect(t.motion.y).toBe(a.y)
    zburz(g, tor[50]!)
    expect(g.run(120, () => t.status === 'brak-trasy')).toBe(true)
    expect(powod(g, t)).toMatch(/^W tym miejscu brakuje toru na trasie do przystanku [AB]\. Połóż go albo ułóż kurs od nowa\.$/)
    expect(g.game.trainInfo(t).powod).toMatchObject({x: tor[50]!.x, y: tor[50]!.y, rada: 'tor'})
    // Nie wymyśla niczego także po dłuższej chwili
    expect(g.run(60, () => Math.abs(t.motion.y - a.y) > 3)).toBe(false)
    g.put(g.p, tor[50]!.x, tor[50]!.y + 2)
    g.do(g.p, {t: 'tor', layer: 'rail', path: [49, 50, 51].map(i => [tor[i]!.x, tor[i]!.y])})
    expect(g.run(30, () => t.status === 'jazda')).toBe(true)
    expect(t.przerwa).toBeUndefined()
    expect(g.run(120, () => Math.abs(t.motion.y - a.y) > 3)).toBe(false)
  })

  it('kurs ułożony od nowa zgadza się na długą drogę', () => {
    const g = new Plac()
    const tor = g.tor([
      [0, 0],
      [100, 0]
    ])
    g.tor([
      [20, 0],
      [22, 2],
      [22, 180],
      [24, 182],
      [76, 182],
      [78, 180],
      [78, 2],
      [80, 0]
    ])
    const [a, b] = [g.stop('A', 5), g.stop('B', 95)]
    const t = g.pociag(DIESEL, 12)
    g.zatrudnij(t, [b, a])
    g.run(90)
    zburz(g, tor[50]!)
    expect(g.run(120, () => t.status === 'brak-trasy')).toBe(true)
    g.zatrudnij(t, [b, a])
    expect(g.run(120, () => t.motion.y > a.y + 20)).toBe(true)
  })
})

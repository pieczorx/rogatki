import {describe, expect, it} from 'vitest'
import type {Station, Train} from '../src/server/types.ts'
import type {Dir} from '../src/shared/geo.ts'
import {say} from '../src/shared/i18n/tlumacz.ts'
import type {Tryb} from '../src/shared/kursy.ts'
import type {Powod} from '../src/shared/protocol.ts'
import {Terrain} from '../src/shared/worldgen.ts'
import {Plac} from './plac.ts'

// Panel kursu mówi o kłopocie, zanim pociąg ruszy: dwa składy na jednym torze, za krótka mijanka, koniec bez powrotu

function plac(): Plac {
  const g = new Plac()
  g.world.kind = () => Terrain.GRASS
  g.world.gen.height = () => 0
  return g
}
function pytaj(g: Plac, t: Train, stops: readonly Station[], tryb: Tryb = 'wahadlo'): {why: Powod | null; ostrzezenie?: Powod} {
  for (let i = 0; i < 400; i++) {
    const {reach} = g.do(g.p, {t: 'zasieg', train: t.id, stops: stops.map(s => s.id), tryb})
    if (!reach!.pending) return reach!
  }
  throw new Error('Pytanie o zasięg nie ma końca')
}
const mijanka = (g: Plac, od: number, ile: number): void => {
  g.tor([
    [od, 0],
    [od + 1, 1],
    [od + ile, 1],
    [od + ile + 1, 0]
  ])
}
/** Linia z dwoma przystankami; po niej jeździ już jeden pociąg */
function linia(g: Plac, type = 'sa133'): {a: Station; b: Station; jezdzi: Train} {
  g.tor([
    [0, 0],
    [100, 0]
  ])
  const [a, b] = [g.stop('A', 5), g.stop('B', 95)]
  const jezdzi = g.pociag(type, 20, 0, {name: 'Pierwszy'})
  g.zatrudnij(jezdzi, [b, a], 'wahadlo')
  return {a, b, jezdzi}
}

describe('ostrzeżenie przy układaniu kursu', () => {
  it('sam na linii nie ma się czego bać, a drugi na jednym torze dostaje miejsce na mijankę', () => {
    const g = plac()
    const {a, b, jezdzi} = linia(g)
    expect(pytaj(g, jezdzi, [a, b]).ostrzezenie).toBeUndefined()
    const t = g.pociag('sa133', 40)
    const {why, ostrzezenie} = pytaj(g, t, [a, b])
    expect(why).toBeNull()
    expect(say(ostrzezenie!.text)).toContain('Pierwszy jedzie tędy z przeciwka i nie miną się na jednym torze')
    expect(ostrzezenie).toMatchObject({rada: 'mijanka', drugi: {id: jezdzi.id}})
    expect(ostrzezenie!.y).toBe(3000)
    expect(ostrzezenie!.x).toBeGreaterThan(3030)
    expect(ostrzezenie!.x).toBeLessThan(3070)
    // Kto postawi tam mijankę, dostanie od razu taką, na której zmieści się i nowy
    expect(g.do(g.p, {t: 'jaka-mijanka', layer: 'rail', x: ostrzezenie!.x, y: 3000}).pol).toBeGreaterThanOrEqual(5)
    // Mimo ostrzeżenia zatrudnić wolno
    g.zatrudnij(t, [a, b], 'wahadlo')
  })

  it('mijanka dość długa dla jednego z nich wystarcza, a za krótka dla obu dostaje liczbę pól', () => {
    const g = plac()
    const {a, b} = linia(g)
    mijanka(g, 48, 3)
    const t = g.pociag('sa133', 40)
    const {ostrzezenie} = pytaj(g, t, [a, b])
    expect(say(ostrzezenie!.text)).toContain('za krótka: ma 3 pola, trzeba 5')
    expect(ostrzezenie!.rada).toBe('tor')
    expect(Math.abs(ostrzezenie!.x - 3050)).toBeLessThan(4)

    const dobra = plac()
    const nowa = linia(dobra)
    mijanka(dobra, 48, 6)
    expect(pytaj(dobra, dobra.pociag('sa133', 40), [nowa.a, nowa.b]).ostrzezenie).toBeUndefined()
  })

  it('boczny tor na stacji, własna odnoga i dwa tory też wystarczą', () => {
    const boczny = plac()
    const l = linia(boczny)
    boczny.tor([
      [86, 0],
      [87, 1],
      [97, 1]
    ])
    expect(pytaj(boczny, boczny.pociag('sa133', 40), [l.a, l.b]).ostrzezenie).toBeUndefined()

    const odnoga = plac()
    const k = linia(odnoga)
    odnoga.tor([
      [60, 0],
      [70, 10],
      [90, 10]
    ])
    const c = odnoga.stop('C', 86, 10)
    expect(pytaj(odnoga, odnoga.pociag('sa133', 40), [k.a, c]).ostrzezenie).toBeUndefined()

    const para = plac()
    const p = linia(para)
    mijanka(para, 12, 76)
    expect(pytaj(para, para.pociag('sa133', 40), [p.a, p.b]).ostrzezenie).toBeUndefined()
  })

  it('kto nie jeździ tą linią, ten nie przeszkadza', () => {
    const g = plac()
    const {a, b, jezdzi} = linia(g)
    g.tor([
      [100, 0],
      [200, 0]
    ])
    const [c, d] = [g.stop('C', 110), g.stop('D', 195)]
    expect(pytaj(g, g.pociag('sa133', 150), [c, d]).ostrzezenie).toBeUndefined()
    g.do(g.p, {t: 'zwolnij', train: jezdzi.id})
    expect(pytaj(g, g.pociag('sa133', 40), [a, b]).ostrzezenie).toBeUndefined()
  })

  it('to, przed czym ostrzega, naprawdę się dzieje, a mijanka w tym miejscu pomaga', () => {
    for (const zMijanka of [false, true]) {
      const g = plac()
      const {a, b, jezdzi} = linia(g)
      if (zMijanka) mijanka(g, 46, 8)
      const t = g.pociag('sa133', 70)
      g.zatrudnij(t, [a, b], 'wahadlo')
      let noswnos = false
      g.run(240, () => void (noswnos ||= [t, jezdzi].some(o => say(g.game.track.trip(o).powod?.text ?? '').includes('nos w nos'))))
      expect(noswnos).toBe(!zMijanka)
    }
  })

  it('koniec dwóch torów bez rozjazdu: mówi, że nie ma jak wrócić, i pokazuje tę stację', () => {
    const g = plac()
    g.tor([
      [0, 0],
      [100, 0]
    ])
    g.tor([
      [10, 0],
      [11, -1],
      [100, -1]
    ])
    const znak = (x: number, y: number, dir: Dir): void => {
      g.put(g.p, 3000 + x, 3000 + y + 2)
      g.do(g.p, {t: 'semafor', x: 3000 + x, y: 3000 + y, dir, strzalka: true})
    }
    const przed = [g.world.rail(3086, 3000), g.world.rail(3085, 2999)] as const
    g.tor([
      [86, 0],
      [85, -1]
    ])
    znak(50, 0, 2)
    znak(50, -1, 6)
    const [a, b] = [g.stop('A', 5), g.stop('B', 90)]
    const t = g.pociag('sa133', 20)
    expect(pytaj(g, t, [a, b]).why).toBeNull()
    // Ktoś rozebrał rozjazd, a znaki zostały
    g.world.setTile('rail', 3086, 3000, przed[0])
    g.world.setTile('rail', 3085, 2999, przed[1])
    g.game.network.joined('rail', [
      {x: 3086, y: 3000},
      {x: 3085, y: 2999}
    ])
    const {why} = pytaj(g, t, [a, b])
    expect(say(why!.text)).toContain('Z przystanku B nie ma jak wrócić')
    expect(why).toMatchObject({x: 3090, y: 3000, rada: 'tor'})
  })
})

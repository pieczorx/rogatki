import {describe, expect, it} from 'vitest'
import type {Station, Train} from '../src/server/types.ts'
import {say} from '../src/shared/i18n/tlumacz.ts'
import type {Tryb} from '../src/shared/kursy.ts'
import type {Reach, Szkic} from '../src/shared/protocol.ts'
import {Plac} from './plac.ts'
import {ulice} from './ulice.ts'

const DIESEL = 'sa133'
const EMU = 'en57'

const pytaj = (g: Plac, t: Train, stops: readonly Station[], tryb: Tryb = 'wahadlo'): Reach => {
  for (let i = 0; i < 50; i++) {
    const r = g.do(g.p, {t: 'zasieg', train: t.id, stops: stops.map(s => s.id), tryb}).reach!
    if (!r.pending && r.trasy) return r
  }
  throw new Error('Zasięg nie ma końca')
}
const nazwy = (r: Reach): string[] => r.stops.map(s => s.name)

describe('kurs z jednym złym przystankiem', () => {
  it('reszta listy zostaje, a zły przystanek jest wskazany razem z powodem', () => {
    const g = new Plac()
    g.tor([
      [0, 0],
      [100, 0]
    ])
    g.tor([
      [0, 40],
      [60, 40]
    ])
    const [a, b, c] = [g.stop('A', 5), g.stop('B', 40), g.stop('C', 90)]
    const wyspa = g.stop('Wyspa', 20, 40)
    const t = g.pociag(DIESEL, 12)
    const r = pytaj(g, t, [a, wyspa, b])
    expect(nazwy(r)).toEqual(['A', 'C'])
    expect(r.zle!.map(z => [z.id, say(z.why.text)])).toEqual([[wyspa.id, 'Tor do przystanku Wyspa jest przerwany: brakuje 39 pól.']])
    expect(r.why).toEqual(r.zle![0]!.why)
    // Panel zna wszystkie przystanki kursu, także te, których gracz nigdy nie widział
    expect(r.kurs!.map(s => [s.name, s.ownerName])).toEqual([
      ['A', 'ala'],
      ['Wyspa', 'ala'],
      ['B', 'ala']
    ])
    expect(nazwy(pytaj(g, t, [a, b]))).toEqual(nazwy(r))
    expect(pytaj(g, t, [a, b, c]).zle).toBeUndefined()
  })

  it('kilka złych naraz: każdy ma swój powód i miejsce', () => {
    const g = new Plac()
    g.tor(
      [
        [0, 0],
        [70, 0]
      ],
      {drut: true}
    )
    g.tor([
      [70, 0],
      [140, 0]
    ])
    g.tor([
      [0, 40],
      [60, 40]
    ])
    const [a, b] = [g.stop('A', 5), g.stop('B', 60)]
    const [ciemny, wyspa] = [g.stop('Bez drutu', 130), g.stop('Wyspa', 20, 40)]
    const r = pytaj(g, g.pociag(EMU, 12), [a, ciemny, wyspa])
    expect(new Set(r.zle!.map(z => z.id))).toEqual(new Set([ciemny.id, wyspa.id]))
    expect(r.zle!.map(z => say(z.why.text)).join()).toMatch(/drutu/)
    expect(nazwy(r)).toEqual([b.name])
  })
})

describe('droga kursu na mapę', () => {
  it('pociąg: załamania toru, a powrót tą samą drogą to jedna kreska', () => {
    const g = new Plac()
    g.tor([
      [0, 0],
      [40, 0],
      [60, 20],
      [110, 20]
    ])
    const [a, b] = [g.stop('A', 5), g.stop('B', 100, 20)]
    const {trasy} = pytaj(g, g.pociag(DIESEL, 12), [a, b])
    expect(trasy).toHaveLength(1)
    const [{xy, wraca}] = trasy as [Szkic]
    expect(wraca).toBe(true)
    // Dwa zakręty i dwa końce
    expect(xy).toHaveLength(8)
    expect([xy.slice(2, 4), xy.slice(4, 6)].map(p => p.map(v => v - 3000)).sort((p, q) => p[0]! - q[0]!)).toEqual([
      [40, 0],
      [60, 20]
    ])
  })

  it('w kółko każdy odcinek ma swój kierunek, a tam, gdzie drogi nie ma, zostaje prosta kreska', () => {
    const g = new Plac()
    g.tor([
      [0, 0],
      [60, 0],
      [66, 6],
      [66, 30],
      [60, 36],
      [0, 36],
      [-6, 30],
      [-6, 6],
      [0, 0]
    ])
    const stops = [g.stop('A', 30), g.stop('B', 66, 18, {axis: 4}), g.stop('C', 30, 36)]
    const t = g.pociag(DIESEL, 12)
    const {trasy} = pytaj(g, t, stops, 'petla')
    expect(trasy!.map(s => [s.wraca, s.brak])).toEqual([
      [undefined, undefined],
      [undefined, undefined],
      [undefined, undefined]
    ])
    const daleka = g.stop('Wyspa', 200, 80)
    const zla = pytaj(g, t, [...stops, daleka], 'petla')
    expect(zla.trasy!.filter(s => s.brak)).toHaveLength(2)
  })

  it('autobus: ulicami, a nie na skos przez kwartał', () => {
    const m = ulice()
    for (const [a, b] of [
      [
        {x: 5, y: 10},
        {x: 40, y: 10}
      ],
      [
        {x: 40, y: 10},
        {x: 40, y: 40}
      ]
    ] as const)
      m.ulica(a, b)
    const [a, b] = [m.przystanek(10, 10, 2, 4), m.przystanek(40, 30, 4, 6)]
    const t = m.autobus('ikarus-280', a)
    m.kurs(t, a, b)
    const {trasy} = m.g.do(m.p, {t: 'trasy', trains: [t.id, 999_999]})
    expect(trasy!.map(o => o.id)).toEqual([t.id])
    // Każda kreska idzie przez róg ulic, a żadna nie jest prostą od przystanku do przystanku
    for (const {xy, brak} of trasy![0]!.trasy) {
      expect(brak).toBeUndefined()
      const rog = Array.from({length: xy.length / 2}, (_, i) => Math.hypot(xy[i * 2]! - 40, xy[i * 2 + 1]! - 10))
      expect(Math.min(...rog)).toBeLessThan(2.5)
    }
    expect(m.g.refusal(m.g.join('olek'), {t: 'zasieg', train: t.id, stops: []})).toBe('To nie twój pojazd')
  })
})

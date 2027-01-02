import {beforeEach, describe, expect, it} from 'vitest'
import type {Player} from '../src/server/types.ts'
import {CATEGORIES, cenaKategorii} from '../src/shared/balance.ts'
import type {Point} from '../src/shared/geo.ts'
import type {CrossingCategory} from '../src/shared/protocol.ts'
import {type Ulice, ulice} from './ulice.ts'

// Przejazd da się przebudować na dowolny, lepszy albo gorszy, sam albo razem z innymi na linii, i nikt na tym nie zarobi

let m: Ulice
beforeEach(() => void (m = ulice(60)))

const AT = {x: 20, y: 20}
const tor = (x: number, od = 2, dokad = 40, layer: 'rail' | 'tram' = 'rail'): void => {
  m.g.put(m.p, x, 20)
  m.g.do(m.p, {t: 'tor', layer, path: Array.from({length: dokad - od + 1}, (_, i) => [x, od + i] as [number, number])})
}
const kategorie = (): string => [...m.g.world.crossings.values()].map(c => c.category).join('')
/** Ile pieniędzy ubyło od tego */
const wydane = (co: () => void, kto = m.p): number => {
  const kasa = kto.money
  co()
  return Math.round(kasa - kto.money)
}
const na = (category: CrossingCategory, at: Point = AT, kto = m.p): number =>
  wydane(() => {
    m.g.put(kto, at.x, at.y)
    m.g.do(kto, {t: 'ulepsz-przejazd', x: at.x, y: at.y, category})
  }, kto)
const linia = () => m.g.do(m.p, {t: 'przejazd', ...AT}).przejazd!.linia
function sasiad(): Player {
  const p = m.g.join('sąsiad')
  Object.assign(p, {money: 1e6, level: 60})
  m.g.put(p, AT.x, AT.y)
  return p
}

describe('dowolna kategoria', () => {
  beforeEach(() => {
    m.ulica({x: 0, y: 20}, {x: 40, y: 20})
    tor(AT.x)
  })

  it('skok o kilka stopni kosztuje tyle, co po jednym', () => {
    expect(na('A')).toBe(300 + 900 + 2500)
    expect(na('W')).toBe(9000)
    expect(cenaKategorii('D', 'W')).toBe(12_700)
  })

  it('z wiaduktu wraca się do zwykłego przejazdu, a wraca połowa zapłaconego', () => {
    na('W')
    const {przejazd} = m.g.do(m.p, {t: 'przejazd', ...AT})
    expect(przejazd!.zwrot).toEqual({D: 6350, C: 6200, B: 5750, A: 4500})
    expect(na('A')).toBe(-4500)
    expect(kategorie()).toBe('A')
    expect(na('D')).toBe(-1850)
    expect(m.g.do(m.p, {t: 'przejazd', ...AT}).przejazd!.zwrot).toEqual({})
  })

  it('na żadnej przeplatance zmian nie da się zarobić', () => {
    const kasa = m.p.money
    let zaplacone = 0
    for (let i = 0; i < 60; i++) {
      const jest = kategorie() as CrossingCategory
      const inne = CATEGORIES.filter(k => k !== jest)
      zaplacone += Math.max(0, na(inne[(i * 7 + 3) % inne.length]!))
    }
    if (kategorie() !== 'D') na('D')
    expect(Math.abs(kasa - m.p.money - zaplacone / 2)).toBeLessThan(60)
  })

  it('punkty za ten sam stopień nie lecą przy każdej zmianie w kółko', () => {
    na('C')
    const xp = m.p.xp
    for (let i = 0; i < 5; i++) {
      na('D')
      na('C')
    }
    expect(m.p.xp).toBe(xp)
  })

  it('kto zapłacił za cudzy przejazd, ten dostaje zwrot, a bez jego zgody nikt go nie obniży', () => {
    const gosc = sasiad()
    expect(na('C')).toBe(300)
    expect(na('B', AT, gosc)).toBe(900)
    expect(m.g.refusal(gosc, {t: 'ulepsz-przejazd', ...AT, category: 'D'})).toContain('należy do')
    expect(m.g.refusal(m.p, {t: 'ulepsz-przejazd', ...AT, category: 'D'})).toContain('płaci też')
    expect(m.g.do(m.p, {t: 'przejazd', ...AT}).przejazd!.nizejNie).toBeDefined()
    for (const [a, b] of [
      [gosc, m.p],
      [m.p, gosc]
    ] as const) {
      a.friends.push(b.id)
      m.g.do(a, {t: 'zgoda', player: b.id, on: true})
    }
    expect(wydane(() => expect(na('D')).toBe(-150), gosc)).toBe(-450)
  })

  it('dawny przejazd bez zapisanej zapłaty liczy się po cenie stopni, a poszerzenie ani rozcięcie drogi niczego nie dokłada', () => {
    na('A')
    const c = [...m.g.world.crossings.values()][0]!
    delete c.wklad
    m.ulica({x: 0, y: 20}, {x: 40, y: 20}, 7)
    expect(kategorie()).toBe('AAA')
    expect(m.g.do(m.p, {t: 'przejazd', ...AT}).przejazd!.zwrot.D).toBe(1850)
    expect(na('D')).toBe(-1850)
    expect(na('A')).toBe(3700)
    expect(na('D')).toBe(-1850)
  })

  it('nie wysyła graczom, kto ile zapłacił', () => {
    na('C')
    const info = m.g.game.crossingInfo([...m.g.world.crossings.values()][0]!)
    expect(Object.keys(info).toSorted()).toEqual(['accidents', 'category', 'owner', 'sign', 'x', 'y'])
  })
})

describe('tramwaj', () => {
  it('bez rogatek zostaje bez wpisu, a wiaduktu nie dostanie', () => {
    m.ulica({x: 0, y: 20}, {x: 40, y: 20})
    tor(AT.x, 2, 40, 'tram')
    expect(na('A')).toBe(3700)
    expect(m.g.refusal(m.p, {t: 'ulepsz-przejazd', ...AT, category: 'W'})).toContain('Lepszego')
    expect(na('D')).toBe(-1850)
    expect(m.g.world.crossings.size).toBe(0)
  })
})

describe('wszystkie na linii naraz', () => {
  beforeEach(() => {
    for (const y of [10, 20, 30]) m.ulica({x: 0, y}, {x: 40, y}, y === 30 ? 7 : 0)
    tor(AT.x)
    // Osobny tor obok: jego przejazdy to inna linia
    tor(AT.x + 6)
  })


  it('lista idzie po torze po kolei, szeroką drogę liczy raz, a cudzych nie ma', () => {
    expect(linia().map(c => c.y)).toEqual([10, 20, expect.any(Number)])
    expect(linia().every(c => c.x === AT.x)).toBe(true)
    expect(linia()[2]!.szeroki).toBe(true)
    m.g.world.crossings.get([...m.g.world.crossings].find(([, c]) => c.x === AT.x && c.y === 10)![0])!.owner = 999
    expect(linia()).toHaveLength(2)
  })

  it('płaci się raz, dokładnie tyle, ile było widać, a lepsze zostają, jakie były', () => {
    na('A', {x: AT.x, y: 10})
    m.g.put(m.p, AT.x, AT.y)
    const gdzie = linia().map(c => [c.x, c.y] as [number, number])
    const zlecenie = {t: 'ulepsz-przejazdy', ...AT, category: 'B', gdzie} as const
    const kasa = m.p.money
    expect(m.g.refusal(m.p, {...zlecenie, cena: 1200})).toContain('Sprawdź cenę')
    expect(m.p.money).toBe(kasa)
    expect(wydane(() => void m.g.do(m.p, {...zlecenie, cena: 2400}))).toBe(2400)
    expect(linia().map(c => c.category)).toEqual(['A', 'B', 'B'])
    expect(m.g.refusal(m.p, {...zlecenie, cena: 0})).toContain('już czego')
  })

  it('bez pieniędzy na całość nie zmienia się żaden', () => {
    m.p.money = 1000
    const gdzie = linia().map(c => [c.x, c.y] as [number, number])
    expect(m.g.refusal(m.p, {t: 'ulepsz-przejazdy', ...AT, category: 'B', gdzie, cena: 3600})).toContain('Brakuje')
    expect(linia().map(c => c.category)).toEqual(['D', 'D', 'D'])
  })

  it('wiadukt omija szeroką drogę', () => {
    const gdzie = linia().map(c => [c.x, c.y] as [number, number])
    m.g.do(m.p, {t: 'ulepsz-przejazdy', ...AT, category: 'W', gdzie, cena: 25_400})
    expect(linia().map(c => c.category)).toEqual(['W', 'W', 'D'])
  })
})

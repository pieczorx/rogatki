import {describe, expect, it} from 'vitest'
import {say} from '../src/shared/i18n/tlumacz.ts'
import {deliveryLimit, friendLimit, garageLimit, levelForMore, stopLimit, taskLimit, vehicleLimit} from '../src/shared/limity.ts'
import {trinketLimit} from '../src/shared/ozdoby.ts'
import {plotLimit} from '../src/shared/ziemia.ts'
import type {Train} from '../src/server/types.ts'
import {buyFirst, firstLine, TestGame} from './pomoc.ts'

const WSZYSTKIE = {vehicleLimit, stopLimit, garageLimit, taskLimit, deliveryLimit, friendLimit, plotLimit, trinketLimit}

describe('limity rosną z poziomem', () => {
  it.each(Object.entries(WSZYSTKIE))('%s nigdy nie spada i nigdy się nie kończy', (_, limit) => {
    for (let level = 1; level < 300; level++) expect(limit(level + 1)).toBeGreaterThanOrEqual(limit(level))
    for (let level = 1; level < 3000; level *= 2) expect(limit(level + 10)).toBeGreaterThan(limit(level))
  })

  it('pięćdziesiąt pojazdów jest na 33. poziomie, a już następny daje więcej', () => {
    expect(vehicleLimit(1)).toBe(15)
    expect(vehicleLimit(33)).toBe(50)
    expect(vehicleLimit(34)).toBe(52)
    expect(stopLimit(33)).toBe(100)
    // Im dalej, tym więcej daje dziesięć poziomów
    expect(vehicleLimit(50) - vehicleLimit(40)).toBeGreaterThan(vehicleLimit(20) - vehicleLimit(10))
  })

  it('podaje poziom, od którego będzie miejsce, także komuś ponad limit', () => {
    expect(levelForMore(vehicleLimit, 33, 49)).toBeNull()
    expect(levelForMore(vehicleLimit, 33, 50)).toBe(34)
    expect(levelForMore(vehicleLimit, 8, 50)).toBe(34)
    expect(levelForMore(garageLimit, 1, 5)).toBe(6)
  })
})

/** Gracz z pierwszą linią i tyloma pojazdami, ile wolno na jego poziomie; stoją w garażu, bo tam też się liczą */
function pelnyTabor(): {g: TestGame; p: ReturnType<TestGame['join']>; station: number} {
  const g = new TestGame()
  const p = g.join('ala')
  const line = firstLine(g, p)
  const first = buyFirst(g, p, line)
  const ma = [...g.world.taborOf(p.id)].length
  for (let i = ma; i < vehicleLimit(p.level); i++) {
    const t: Train = {
      ...first,
      id: g.world.newId(),
      cars: [...first.cars],
      groups: [],
      stops: [],
      route: [],
      garaz: {od: g.game.time, powod: 'Stoi tu na twoje życzenie.'}
    }
    g.world.addTrain(t)
  }
  p.money = 1e6
  return {g, p, station: line.b.id}
}

describe('pojazdy', () => {
  it('ponad limit nie da się kupić, a po awansie już tak', () => {
    const {g, p, station} = pelnyTabor()
    const b = g.world.stations.get(station)!
    g.put(p, b.x, b.y)
    const typ = {t: 'kup-pociag', vehicle: 'drezyna-rowerowa', station} as const
    const {money} = p
    expect(g.refusal(p, typ)).toMatch(/^Masz już 15 pojazdów\. Na więcej trzeba \d+\. poziomu/)
    expect(p.money).toBe(money)
    const uwagi = g.do(p, {t: 'przymierz', vehicle: typ.vehicle, station}).uwagi!
    expect(say(uwagi[0]!.text)).toMatch(/Masz już 15 pojazdów/)

    p.level = levelForMore(vehicleLimit, p.level, 15)!
    expect(g.do(p, typ).id).toBeDefined()
    expect([...g.world.taborOf(p.id)]).toHaveLength(16)
  })
})

describe('przystanki', () => {
  it('ponad limit nie da się postawić, a gra wie, ile ich jest', () => {
    const g = new TestGame()
    const p = g.join('ala')
    const line = firstLine(g, p)
    expect(g.game.meOf(p).przystanki).toBe(2)
    const moje = g.world.stops.get(p.id)!
    const zmyslone = Array.from({length: stopLimit(p.level) - 2}, (_, i) => -1000 - i)
    for (const id of zmyslone) moje.add(id)
    p.money = 1e6
    const srodek = line.path[Math.floor(line.path.length / 2)]!
    g.put(p, srodek.x, srodek.y)
    const pola = line.path.slice(4, -4).map(q => ({t: 'stacja', layer: 'rail', x: q.x, y: q.y}) as const)
    const powody = pola.map(a => {
      const wynik = g.game.act(p.id, a)
      return wynik.ok ? 'udało się' : say(wynik.error)
    })
    expect(powody).not.toContain('udało się')
    expect(powody.some(t => /^Masz już 30 przystanków\. Na więcej trzeba \d+\. poziomu/.test(t))).toBe(true)

    for (const id of zmyslone) moje.delete(id)
    g.put(p, line.b.x, line.b.y)
    g.do(p, {t: 'zburz-stacje', id: line.b.id})
    expect(g.game.meOf(p).przystanki).toBe(1)
    // Ekran dowiaduje się od razu, a nie dopiero po wejściu do gry od nowa
    g.run(1)
    expect(g.events('ja').some(([, zmiana]) => zmiana.przystanki === 1)).toBe(true)
  })
})

import {describe, expect, it} from 'vitest'
import type {Station, Train} from '../src/server/types.ts'
import {buildingType} from '../src/shared/catalog/buildings.ts'
import {vehicle} from '../src/shared/catalog/vehicles.ts'
import {say} from '../src/shared/i18n/tlumacz.ts'
import {vehicleLimit} from '../src/shared/limity.ts'
import type {Kupno} from '../src/shared/protocol.ts'
import {cenaPojazdu} from '../src/shared/zajezdnie.ts'
import {Plac} from './plac.ts'
import {dokoncz} from './pomoc.ts'
import {type Ulice, ulice} from './ulice.ts'

const AUTOBUS = 'solaris-12'

interface Linia extends Ulice {
  stops: Station[]
  pierwszy: Train
}

/** Ulica przez całe miasto i jeden autobus, który już po niej jeździ z własnym numerem */
function linia(): Linia {
  const m = ulice(140)
  m.ulica({x: 2, y: 20}, {x: 130, y: 20})
  const stops = [8, 60, 120].map(x => m.przystanek(x, 20, 2, 4))
  const pierwszy = m.autobus(AUTOBUS, stops[1]!)
  m.kurs(pierwszy, ...stops)
  m.g.do(m.p, {t: 'nazwij-linie', train: pierwszy.id, linia: 'N7'})
  m.g.put(m.p, stops[0]!.x, stops[0]!.y)
  return {...m, stops, pierwszy}
}

const zapytaj = (g: Plac | Ulice['g'], p: Ulice['p'], a: {vehicle: string; station?: number; depot?: number; linia?: number}): Kupno => {
  for (let i = 0; i < 50; i++) {
    const wynik = g.do(p, {t: 'kupno', ...a})
    if (!wynik.pending) return wynik.kupno!
  }
  throw new Error('kupno liczy się bez końca')
}

describe('kilka pojazdów naraz na linię', () => {
  it('sklep wie, ile się zmieści, jakie są linie i co ile wyjadą', () => {
    const {g, p, stops, pierwszy} = linia()
    const k = zapytaj(g, p, {vehicle: AUTOBUS, station: stops[0]!.id})
    expect(k).toMatchObject({ma: 1, limit: vehicleLimit(p.level)})
    expect(k.linie).toEqual([
      {train: pierwszy.id, linia: 'N7', skad: stops[0]!.name, dokad: stops[2]!.name, przystankow: 3, pojazdow: 1}
    ])
    const z = zapytaj(g, p, {vehicle: AUTOBUS, station: stops[0]!.id, linia: pierwszy.id})
    expect(z.zle).toBeUndefined()
    expect(z.odstep).toBeGreaterThanOrEqual(12_000)
    // Ciężarówka nie staje tam, gdzie czekają ludzie, więc tej linii nie widzi
    expect(zapytaj(g, p, {vehicle: 'zuk-a11', station: stops[0]!.id}).linie).toEqual([])
  })

  it('wszystkie dostają kurs, maszynistę i numer, a wyjeżdżają kolejno, nie naraz', () => {
    const {g, p, stops, pierwszy} = linia()
    const byly = new Set(g.world.trains.keys())
    const kasa = p.money
    const {najem} = zapytaj(g, p, {vehicle: AUTOBUS, station: stops[0]!.id})
    g.do(p, {t: 'kup-pociag', vehicle: AUTOBUS, station: stops[0]!.id, ile: 4, linia: pierwszy.id})
    expect(kasa - p.money).toBe(4 * (cenaPojazdu(vehicle(AUTOBUS), false) + najem))
    const nowe = [...g.world.taborOf(p.id)].filter(t => !byly.has(t.id))
    expect(nowe).toHaveLength(4)
    for (const t of nowe) {
      expect(t.stops).toEqual(stops.map(s => s.id))
      expect(t).toMatchObject({linia: 'N7', wlasna: true, driver: {kind: 'maszynista'}})
    }
    expect(g.world.garaz.size).toBe(3)

    const wyjazdy: number[] = []
    let naMapie = 1
    expect(
      g.run(400, () => {
        const teraz = nowe.filter(t => g.world.trains.has(t.id)).length
        if (teraz > naMapie) wyjazdy.push(g.game.time)
        naMapie = teraz
        return teraz === 4
      })
    ).toBe(true)
    expect(wyjazdy).toHaveLength(3)
    for (const [i, t] of wyjazdy.slice(1).entries()) expect(t - wyjazdy[i]!).toBeGreaterThan(10_000)
    // Nikt nie stoi w miejscu, w którym się pojawił
    g.run(60)
    for (const t of nowe) expect(t.earned + Math.abs(t.motion.v) + t.motion.seg).toBeGreaterThan(0)
  })

  it('kupuje wszystkie albo żadnego', () => {
    const {g, p, stops, pierwszy} = linia()
    const sztuka = cenaPojazdu(vehicle(AUTOBUS), false)
    const nicSieNieStalo = (jak: () => string): string => {
      const [kasa, ile] = [p.money, [...g.world.taborOf(p.id)].length]
      const odmowa = jak()
      expect(p.money).toBe(kasa)
      expect([...g.world.taborOf(p.id)]).toHaveLength(ile)
      return odmowa
    }
    const kup = (ile: number, linia: number | undefined = pierwszy.id) => () =>
      g.refusal(p, {t: 'kup-pociag', vehicle: AUTOBUS, station: stops[0]!.id, ile, ...(linia !== undefined && {linia})})
    p.money = Math.round(sztuka * 2.5)
    expect(nicSieNieStalo(kup(3))).toMatch(/Brakuje/)
    p.money = 1e9
    expect(nicSieNieStalo(kup(11))).toMatch(/najwyżej 10/)
    expect(nicSieNieStalo(kup(0))).toMatch(/najwyżej 10/)
    p.level = 1
    for (let i = 1; i < vehicleLimit(1) - 2; i++)
      g.world.addTrain({...structuredClone(pierwszy), id: 900_000 + i, garaz: {od: 0, powod: ''}})
    expect(nicSieNieStalo(kup(3))).toMatch(/poziomie|poziomu/)
  })

  it('bez linii jeden staje przy przystanku, a reszta czeka w garażu za darmo i nikogo nie zatyka', () => {
    const {g, p, stops} = linia()
    g.do(p, {t: 'kup-pociag', vehicle: AUTOBUS, station: stops[0]!.id, ile: 3})
    const wGarazu = [...g.world.garaz.values()]
    expect(wGarazu).toHaveLength(2)
    for (const t of wGarazu) expect(t).toMatchObject({driver: null, stops: [], garaz: {gratis: true}})
    g.run(90)
    expect(g.world.garaz.size).toBe(2)
  })

  it('kupione w zajezdni wyjeżdżają z jej placu', () => {
    const {g, p, stops, pierwszy} = linia()
    const {size} = buildingType('zajezdnia-autobusowa')
    g.put(p, 30, 19)
    const depot = g.do(p, {t: 'budynek', type: 'zajezdnia-autobusowa', x: 28, y: 20 - size, turn: 0}).id!
    dokoncz(g)
    const k = zapytaj(g, p, {vehicle: AUTOBUS, depot, linia: pierwszy.id})
    expect(k.linie).toHaveLength(1)
    expect(k.zle).toBeUndefined()
    const kasa = p.money
    g.do(p, {t: 'kup-pociag', vehicle: AUTOBUS, depot, ile: 3, linia: pierwszy.id})
    expect(kasa - p.money).toBe(3 * (vehicle(AUTOBUS).price + k.najem))
    const nowe = [...g.world.garaz.values()]
    expect(nowe).toHaveLength(2)
    const skad: number[] = []
    g.run(200, () => {
      for (const t of nowe) if (g.world.trains.has(t.id) && !skad[nowe.indexOf(t)]) skad[nowe.indexOf(t)] = g.game.trainSpot(t).x
      return g.world.garaz.size === 0 && skad.length === 2
    })
    for (const x of skad) expect(Math.abs(x - 28 - size / 2)).toBeLessThan(size)
    expect(stops).toHaveLength(3)
  })

  it('pociąg na prąd nie kupi się na linię bez drutu, a sklep mówi to, zanim ktoś zapłaci', () => {
    const g = new Plac()
    g.tor([
      [0, 0],
      [90, 0]
    ])
    const [a, b] = [g.stop('A', 10), g.stop('B', 70)]
    const jezdzi = g.pociag('sa133', 72)
    g.do(g.p, {t: 'zatrudnij', train: jezdzi.id, stops: [a.id, b.id], tryb: 'wahadlo'})
    g.put(g.p, a.x, a.y + 1)
    const k = zapytaj(g, g.p, {vehicle: 'en57', station: a.id, linia: jezdzi.id})
    expect(say(k.zle!.text)).toMatch(/drut/)
    const kasa = g.p.money
    expect(g.refusal(g.p, {t: 'kup-pociag', vehicle: 'en57', station: a.id, ile: 2, linia: jezdzi.id})).toMatch(/drut/)
    expect(g.p.money).toBe(kasa)
    expect(zapytaj(g, g.p, {vehicle: 'sa133', station: a.id, linia: jezdzi.id}).zle).toBeUndefined()
  })
})

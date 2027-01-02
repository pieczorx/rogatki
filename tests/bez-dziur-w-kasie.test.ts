import {describe, expect, it} from 'vitest'
import {kolejNa, wartoscKolei} from '../src/server/do/przejecie.ts'
import {przezBramki, stepMyto} from '../src/server/sim/myto.ts'
import {taxiOf} from '../src/server/sim/taksowka.ts'
import {nearestRoad, roadAway} from '../src/server/sim/trasa.ts'
import {spiszWklady} from '../src/server/sim/wklady.ts'
import {eraseEverything} from '../src/server/usuwanie.ts'
import type {Player} from '../src/server/types.ts'
import {cenaKategorii, REFUND} from '../src/shared/balance.ts'
import {chunkAt, type Point} from '../src/shared/geo.ts'
import {osPasa, srodekPlacu, zPlacu} from '../src/shared/myto.ts'
import {cenaTaxi} from '../src/shared/taksowka.ts'
import {cenaWezla, placNa, type Wezel} from '../src/shared/wezly.ts'
import {plotAt} from '../src/shared/ziemia.ts'
import {TestGame} from './pomoc.ts'
import {nawierzchnia, ulice, type Ulice} from './ulice.ts'

/** Miejsca, w których dało się zarobić na odmowie, rozbiórce albo cudzym pechu */

const gosc = (m: Ulice, imie: string, x: number, y: number): Player => {
  const q = m.g.join(imie)
  Object.assign(q, {money: 1e6, level: 60})
  m.g.put(q, x, y)
  return q
}
/** Tor z północy na południe w poprzek ulicy na y = 20 */
function torPrzez(m: Ulice, x = 20): void {
  m.g.put(m.p, x, 20)
  m.g.do(m.p, {t: 'tor', layer: 'rail', path: Array.from({length: 39}, (_, i): [number, number] => [x, 2 + i])})
}
const wygas = (m: Ulice): void => {
  for (const plot of Array.from(m.g.world.land.get(m.p.id) ?? [])) m.g.world.setParcel({...m.g.world.parcel(plot)!, until: m.g.now})
  m.g.run(2)
}

describe('odmowa niczego nie wypłaca', () => {
  it('cofnięcie drogi spod własnego autobusu nie oddaje pieniędzy', () => {
    const m = ulice(60)
    m.ulica({x: 0, y: 20}, {x: 20, y: 20})
    m.g.put(m.p, 30, 20)
    m.g.do(m.p, {t: 'droga', path: Array.from({length: 21}, (_, i): [number, number] => [20 + i, 20]), kind: nawierzchnia('asfalt')})
    const {id} = m.g.do(m.p, {t: 'stacja', layer: 'bus', x: 30, y: 20})
    m.g.do(m.p, {t: 'kup-pociag', vehicle: 'ogorek', station: id!})
    m.g.run(1)
    m.g.do(m.p, {t: 'zburz-stacje', id: id!})
    const kasa = m.p.money
    for (let i = 0; i < 3; i++) expect(m.g.refusal(m.p, {t: 'cofnij-droge'})).toBe('Stoi tu autobus')
    expect(m.p.money).toBe(kasa)
    expect(m.g.world.road(30, 20)).not.toBe(0)
  })
})

describe('przejazd sprzed wersji 0.14', () => {
  const dawny = (kategoria: 'A' | 'W', przekroj = 0): Ulice => {
    const m = ulice(60)
    m.ulica({x: 0, y: 20}, {x: 40, y: 20}, przekroj)
    torPrzez(m)
    const c = [...m.g.world.crossings.values()][0]!
    m.g.do(m.p, {t: 'ulepsz-przejazd', x: 20, y: c.y, category: kategoria})
    for (const one of m.g.world.crossings.values()) delete one.wklad
    // To samo robi serwer przy starcie
    spiszWklady(m.g.world)
    return m
  }

  it('rozcięty w środku oddaje za siebie najwyżej raz', () => {
    const m = dawny('A', 12)
    const ys = [...m.g.world.crossings.values()].map(c => c.y).sort((a, b) => a - b)
    expect(ys.length).toBeGreaterThan(3)
    const kasa = m.p.money
    m.g.do(m.p, {t: 'zburz-tor', layer: 'rail', tiles: [[20, ys[2]!]]})
    const zaTor = m.p.money - kasa
    for (const y of [ys[0]!, ys.at(-1)!]) m.g.do(m.p, {t: 'ulepsz-przejazd', x: 20, y, category: 'D'})
    expect(m.p.money - kasa - zaTor).toBe(Math.floor(cenaKategorii('D', 'A') * REFUND))
  })

  it.each(['A', 'W'] as const)('kupiony razem z wygasłą działką (%s) nie oddaje kupcowi cudzych pieniędzy', kategoria => {
    const m = dawny(kategoria)
    wygas(m)
    const nowy = gosc(m, 'nowy', 20, 20)
    m.g.do(nowy, {t: 'kup-dzialke', plot: plotAt(20, 20), price: 1e6})
    const kasa = nowy.money
    m.g.do(nowy, {t: 'ulepsz-przejazd', x: 20, y: 20, category: 'D'})
    expect(nowy.money).toBe(kasa)
  })

  it('da się obniżyć, choć ktoś, kto się dołożył, skasował konto', () => {
    const m = ulice(60)
    m.ulica({x: 0, y: 20}, {x: 40, y: 20})
    torPrzez(m)
    m.g.do(m.p, {t: 'ulepsz-przejazd', x: 20, y: 20, category: 'C'})
    const drugi = gosc(m, 'gość', 20, 20)
    m.g.do(drugi, {t: 'ulepsz-przejazd', x: 20, y: 20, category: 'B'})
    expect(m.g.refusal(m.p, {t: 'ulepsz-przejazd', x: 20, y: 20, category: 'D'})).toContain('Bez zgody tej osoby')
    m.g.game.leave(drugi.id)
    eraseEverything(m.g.game, drugi)
    m.g.do(m.p, {t: 'ulepsz-przejazd', x: 20, y: 20, category: 'D'})
  })

  it('przebudowa całej linii nie pogarsza przejazdu, który na części pól jest lepszy', () => {
    const m = ulice(60)
    m.ulica({x: 0, y: 20}, {x: 40, y: 20}, 12)
    torPrzez(m)
    const wpisy = [...m.g.world.crossings.values()].sort((a, b) => a.y - b.y)
    for (const [i, c] of wpisy.entries()) c.category = i < 2 ? 'A' : 'D'
    m.g.put(m.p, 20, wpisy.at(-1)!.y)
    const {przejazd} = m.g.do(m.p, {t: 'przejazd', x: 20, y: wpisy.at(-1)!.y})
    expect(przejazd!.linia?.map(c => c.category)).toEqual(['A'])
  })
})

describe('bramki', () => {
  const zBramkami = (): {m: Ulice; w: Wezel} => {
    const m = ulice(80)
    m.ulica({x: 0, y: 20}, {x: 60, y: 20}, 8, 'autostrada')
    m.g.put(m.p, 30, 20)
    const {id} = m.g.do(m.p, {t: 'myto', x: 30, y: 20})
    return {m, w: m.g.world.spis.all.get(id!)!}
  }

  it('na wygasłej działce wchodzą w jej cenę, więc na rozbiórce nikt nie zarobi', () => {
    const {m, w} = zBramkami()
    const c = srodekPlacu(placNa(w), w)
    const [x, y] = [Math.floor(c.x), Math.floor(c.y)]
    expect(wartoscKolei(m.g.world, kolejNa(m.g.world, plotAt(x, y), m.p.id))).toBeGreaterThanOrEqual(cenaWezla(w))
    wygas(m)
    const nowy = gosc(m, 'nowy', 30, 20)
    const kasa = nowy.money
    m.g.do(nowy, {t: 'kup-dzialke', plot: plotAt(x, y), price: 1e6})
    stepMyto(m.g.game)
    expect(w.owner).toBe(nowy.id)
    m.g.do(nowy, {t: 'zburz-wezel', id: w.id})
    expect(nowy.money).toBeLessThan(kasa)
  })

  it('po skasowanej postaci przepuszczają wszystkich za darmo', () => {
    const {m, w} = zBramkami()
    const kierowca = gosc(m, 'kierowca', 30, 24)
    m.g.do(kierowca, {t: 'myto-zgoda', id: w.id, zl: w.myto!.zl})
    m.g.game.leave(m.p.id)
    eraseEverything(m.g.game, m.p)
    const pl = placNa(w)
    const pas = pl.pasy.find(k => k.way === 1)!
    const [a, b] = [-1, 1].map(s => zPlacu(pl, w, s, osPasa(pl, pas, 1))) as [Point, Point]
    const kasa = kierowca.money
    expect(przezBramki(m.g.game, kierowca, a, b.x, b.y)).toBe(true)
    expect(kierowca.money).toBe(kasa)
  })
})

describe('taksówka', () => {
  const zamowiona = () => {
    const g = new TestGame()
    const [ala, bolek] = [g.join('Ala'), g.join('Bolek')]
    ala.money = 5000
    ala.friends.push(bolek.id)
    bolek.friends.push(ala.id)
    const road = nearestRoad(g.world, g.world.towns.get(g.world.spawnTown!)!, 12)!
    const cel = roadAway(g.world, {x: road.x + 0.5, y: road.y + 0.5}, 90, () => 0.5)!
    for (const p of [ala, bolek]) {
      g.put(p, road.x, road.y)
      const {explored} = g.game.sessions.get(p.id)!
      for (let x = -220; x <= 220; x += 32) for (let y = -220; y <= 220; y += 32) explored.add(chunkAt(road.x + x, road.y + y))
    }
    let cena = 0
    for (let i = 0; i < 400 && !cena; i++) {
      cena = g.do(ala, {t: 'taxi', x: cel.x, y: cel.y}).taxi?.cena ?? 0
      g.run(0.1)
    }
    g.do(ala, {t: 'taxi-zamow', cena})
    const taxi = [...taxiOf(g.game).entries()][0]!
    g.run(40, () => taxi[1].stan === 'czeka')
    const auto = g.world.autos.get(taxi[0])!
    for (const p of [ala, bolek]) g.put(p, Math.floor(auto.x), Math.floor(auto.y))
    return {g, ala, bolek, taxi: taxi[1], auto, cena}
  }

  it('zerwane połączenie oddaje za drogę, której nie przejechała', () => {
    const {g, ala, bolek, taxi, auto, cena} = zamowiona()
    // Na znajomego przy drzwiach kierowca czeka dłużej
    g.put(bolek, Math.floor(auto.x) + 12, Math.floor(auto.y))
    g.do(ala, {t: 'wsiadz-auto', auto: auto.id})
    g.run(10, () => taxi.stan === 'wiezie' && taxi.s > 8)
    expect(ala.ksiega!.razem.minus.pojazdy).toBe(cena)
    const za = cenaTaxi(taxi.s)
    const kasa = ala.money
    g.game.leave(ala.id)
    g.run(3)
    expect(taxiOf(g.game).size).toBe(0)
    expect(za).toBeLessThan(cena)
    expect(ala.money).toBe(kasa + cena - za)
  })

  it('staje, gdy ktoś rozbierze przed nią ulicę, i oddaje za resztę drogi', () => {
    const {g, ala, bolek, taxi, auto, cena} = zamowiona()
    g.put(bolek, Math.floor(auto.x) + 12, Math.floor(auto.y))
    g.do(ala, {t: 'wsiadz-auto', auto: auto.id})
    g.run(10, () => taxi.stan === 'wiezie' && taxi.s > 8)
    const {x, y} = taxi.linia
    for (let i = taxi.i + 20; i < x.length; i++) g.world.setTile('road', Math.floor(x[i]!), Math.floor(y[i]!), 0)
    g.run(15)
    expect(taxiOf(g.game).size).toBe(0)
    expect(ala.auto).toBeNull()
    expect(ala.ksiega!.razem.plus.pojazdy).toBe(cena - cenaTaxi(taxi.s))
  })

  it('znajomy, który wysiądzie przed ruszeniem, nie kończy kursu płacącemu', () => {
    const {g, ala, bolek, taxi, auto, cena} = zamowiona()
    g.do(ala, {t: 'wsiadz-auto', auto: auto.id})
    g.do(bolek, {t: 'wsiadz-auto', auto: auto.id})
    g.do(bolek, {t: 'wysiadz-auto'})
    expect(taxi.stan).toBe('pasy')
    g.run(4)
    expect(taxi.stan).toBe('wiezie')
    expect(ala.auto).toBe(auto.id)
    expect(ala.ksiega!.razem.minus.pojazdy).toBe(cena)
  })
})

it('skasowana postać znika z zarobków innych, a suma zostaje', () => {
  const g = new TestGame()
  const [ala, olek] = [g.join('ala'), g.join('olek')]
  const puste = {plus: {}, minus: {}}
  ala.ksiega = {minuty: [], razem: {plus: {oplaty: 44}, minus: {}}, zKim: {[olek.id]: {...puste, plus: {oplaty: 44}}}}
  g.game.leave(olek.id)
  eraseEverything(g.game, olek)
  expect(ala.ksiega.zKim).toEqual({})
  expect(ala.ksiega.razem.plus.oplaty).toBe(44)
})

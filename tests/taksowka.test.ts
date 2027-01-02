import {beforeAll, describe, expect, it} from 'vitest'
import {crewOf, getIn} from '../src/server/sim/auta.ts'
import {zamknijRogatki} from '../src/server/sim/autobusy.ts'
import {taxiOf} from '../src/server/sim/taksowka.ts'
import {nearestRoad, roadAway} from '../src/server/sim/trasa.ts'
import type {Auto, Player} from '../src/server/types.ts'
import {AUTO_LIST, autoType} from '../src/shared/catalog/auta.ts'
import {chunkAt, distance, type Point, tileKey} from '../src/shared/geo.ts'
import {say} from '../src/shared/i18n/tlumacz.ts'
import {burn, fillCost} from '../src/shared/jazda.ts'
import {cenaTaxi, CZEKA_MS, TAXI_TYP, type Wycena, zwrotTaxi} from '../src/shared/taksowka.ts'
import {TestGame} from './pomoc.ts'

interface Setup {
  g: TestGame
  p: Player
  /** Koniec szosy, do którego da się dojechać */
  cel: Point
}

/** Gracz przy szosie i miejsce kilkadziesiąt pól dalej, do którego ta szosa prowadzi */
function start(far = 90): Setup {
  const g = new TestGame()
  const p = g.join('Ala')
  p.money = 5000
  const t = g.world.towns.get(g.world.spawnTown!)!
  const road = nearestRoad(g.world, t, 12)!
  g.put(p, road.x, road.y)
  const cel = roadAway(g.world, {x: road.x + 0.5, y: road.y + 0.5}, far, () => 0.5)!
  odkryj(g, p)
  return {g, p, cel}
}
/** Cała okolica na mapie, jak po długim spacerze */
function odkryj(g: TestGame, p: Player, reach = 220): void {
  const {explored} = g.game.sessions.get(p.id)!
  for (let x = p.x - reach; x <= p.x + reach; x += 32) for (let y = p.y - reach; y <= p.y + reach; y += 32) explored.add(chunkAt(x, y))
}

function wycena(g: TestGame, p: Player, cel: Point): Wycena | string {
  for (let i = 0; i < 400; i++) {
    const r = g.game.act(p.id, {t: 'taxi', x: cel.x, y: cel.y})
    if (!r.ok) return say(r.error)
    if (r.taxi) return r.taxi
    g.run(0.1)
  }
  throw new Error('dyspozytorka nie odpowiada')
}
const kurs = (g: TestGame, p: Player, cel: Point): Wycena => {
  const w = wycena(g, p, cel)
  if (typeof w === 'string') throw new Error(w)
  return w
}
const taksowka = (g: TestGame): Auto => g.world.autos.get([...taxiOf(g.game).keys()][0]!)!
const stan = (g: TestGame): string | undefined => [...taxiOf(g.game).values()][0]?.stan

/** Od telefonu do zamkniętych drzwi */
function wsiadz(g: TestGame, p: Player, cel: Point): {w: Wycena; a: Auto} {
  const w = kurs(g, p, cel)
  g.do(p, {t: 'taxi-zamow', cena: w.cena})
  g.run(40, () => stan(g) === 'czeka')
  const a = taksowka(g)
  g.put(p, Math.floor(a.x), Math.floor(a.y))
  g.do(p, {t: 'wsiadz-auto', auto: a.id})
  return {w, a}
}

beforeAll(() => {
  expect(autoType(TAXI_TYP).price).toBeNull()
})

describe('cena', () => {
  it('rośnie z odległością, a na pole kosztuje wiele razy więcej niż własne auto', () => {
    const pola = [20, 100, 300, 900]
    const ceny = pola.map(cenaTaxi)
    expect([...ceny].sort((a, b) => a - b)).toEqual(ceny)
    const maluch = autoType('maluch')
    for (const [i, ile] of pola.entries()) {
      const bak = fillCost(maluch, burn(maluch, ile, maluch.speed, {road: true, limit: 7, grip: 1}))
      expect(ceny[i]).toBeGreaterThan(bak * 8)
    }
    // Maluch zwraca się po kilkunastu zwykłych kursach
    expect(maluch.price! / cenaTaxi(100)).toBeLessThan(20)
  })

  it('za skrócony kurs wraca reszta, ale nigdy więcej, niż ktoś zapłacił', () => {
    expect(zwrotTaxi(cenaTaxi(300), 300)).toBe(0)
    expect(zwrotTaxi(cenaTaxi(300), 0)).toBe(cenaTaxi(300) - cenaTaxi(0))
    expect(zwrotTaxi(cenaTaxi(300), 900)).toBe(0)
  })

  it('jedzie szybciej niż każde auto z salonu', () => {
    for (const a of AUTO_LIST) if (a.price !== null) expect(a.speed).toBeLessThan(autoType(TAXI_TYP).speed)
  })
})

describe('kurs', () => {
  it('cena i czas są znane przed zamówieniem, a potem licznik pokazuje dokładnie tyle', () => {
    const {g, p, cel} = start()
    const {w, a} = wsiadz(g, p, cel)
    expect(w.pola).toBeGreaterThan(50)
    expect(w.cena).toBe(cenaTaxi(w.pola))
    expect(w.reszta).toBe(0)
    expect(p.money).toBe(5000)
    g.run(3)
    expect(p.money).toBe(5000 - w.cena)
    expect(a.driver).toEqual({kind: 'taksowkarz', dla: p.id})
    const od = g.now
    let najszybciej = 0
    expect(
      g.run(w.s + 20, () => {
        najszybciej = Math.max(najszybciej, a.v)
        return p.auto === null
      })
    ).toBe(true)
    expect(najszybciej).toBeGreaterThan(7)
    expect(Math.abs((g.now - od) / 1000 - w.s)).toBeLessThan(w.s * 0.25 + 3)
    expect(distance(p.x, p.y, cel.x + 0.5, cel.y + 0.5)).toBeLessThan(2.5)
    expect(p.money).toBe(5000 - w.cena)
    // Pusta odjeżdża i znika, a nie zostaje na ulicy
    g.run(25)
    expect(g.world.autos.has(a.id)).toBe(false)
  })

  it('innej ceny niż pokazana nie weźmie', () => {
    const {g, p, cel} = start()
    const w = kurs(g, p, cel)
    expect(g.refusal(p, {t: 'taxi-zamow', cena: w.cena - 1})).toContain('nieaktualna')
    p.money = w.cena - 1
    expect(g.refusal(p, {t: 'taxi-zamow', cena: w.cena})).toContain('kreskę')
    expect(taxiOf(g.game).size).toBe(0)
  })

  it('kto wysiada wcześniej, płaci za przejechane, a wysiada dopiero po zatrzymaniu', () => {
    const {g, p, cel} = start()
    const {w, a} = wsiadz(g, p, cel)
    g.run(6)
    expect(a.v).toBeGreaterThan(2)
    g.do(p, {t: 'wysiadz-auto'})
    expect(p.auto).toBe(a.id)
    g.run(3, () => p.auto === null)
    expect(p.auto).toBeNull()
    expect(p.money).toBeGreaterThan(5000 - w.cena)
    expect(p.money).toBeLessThan(5000)
  })

  it('czeka tylko chwilę, a odwołana niczego nie kosztuje', () => {
    const {g, p, cel} = start()
    const w = kurs(g, p, cel)
    g.do(p, {t: 'taxi-zamow', cena: w.cena})
    g.run(40, () => stan(g) === 'czeka')
    g.run(CZEKA_MS / 1000 + 1)
    expect(taxiOf(g.game).size).toBe(0)
    g.do(p, {t: 'taxi-zamow', cena: kurs(g, p, cel).cena})
    g.do(p, {t: 'taxi-odwolaj'})
    expect(taxiOf(g.game).size).toBe(0)
    expect(p.money).toBe(5000)
  })
})

describe('czego taksówka nie robi', () => {
  it('nie wozi towaru, nie ucieka przed policją i nie zna nieodkrytych miejsc', () => {
    const {g, p, cel} = start()
    p.bag = {wegiel: 3}
    expect(wycena(g, p, cel)).toContain('towaru')
    p.bag = {}
    p.wanted = {} as never
    expect(wycena(g, p, cel)).toContain('policją')
    p.wanted = null
    expect(wycena(g, p, {x: Math.floor(p.x) + 1500, y: Math.floor(p.y)})).toContain('nikogo nie było')
    expect(wycena(g, p, {x: Math.floor(p.x) + 3, y: Math.floor(p.y)})).toContain('piechotę')
  })

  it('kto narozrabia, czekając, ten zostaje na chodniku', () => {
    const {g, p, cel} = start()
    wsiadz(g, p, cel)
    p.wanted = {} as never
    g.run(3)
    expect(p.auto).toBeNull()
    expect(p.money).toBe(5000)
  })

  it('nikogo nie rozjeżdża i sama nie wpada pod pociąg', () => {
    const {g, p, cel} = start()
    const {w, a} = wsiadz(g, p, cel)
    const q = g.join('Przechodzień')
    g.run(3)
    const przed = w.trasa
    g.put(q, Math.floor(przed[2]!), Math.floor(przed[3]!))
    g.game.sessions.get(q.id)!.since = 0
    const money = q.money
    g.run(w.s + 20, () => p.auto === null)
    expect(p.auto).toBeNull()
    expect(q.money).toBe(money)
    expect(q.stats.rozjechany ?? 0).toBe(0)
    expect(a.v).toBe(0)
  })

  it('przed zamkniętymi rogatkami staje i czeka, a przyjazd przesuwa się na liczniku', () => {
    const {g, p, cel} = start()
    const {a} = wsiadz(g, p, cel)
    g.run(3)
    const taxi = taxiOf(g.game).get(a.id)!
    const i = Math.floor(taxi.linia.x.length * 0.6)
    const pole = tileKey(Math.floor(taxi.linia.x[i]!), Math.floor(taxi.linia.y[i]!))
    taxi.linia.stop = [{od: taxi.linia.s[i]!, do: taxi.linia.s[i]! + 1, klucze: [pole], most: null}]
    const mial = taxi.do
    g.run(20, () => void zamknijRogatki(g.game, pole))
    expect(a.v).toBeLessThan(0.3)
    expect(taxi.s).toBeLessThan(taxi.linia.s[i]!)
    expect(taxi.linia.s[i]! - taxi.s).toBeLessThan(2.5)
    expect(taxi.do).toBeGreaterThan(mial + 2000)
    g.run(30, () => p.auto === null)
    expect(p.auto).toBeNull()
  })
})

describe('we dwoje', () => {
  it('znajomy wsiada po tym, kto płaci, i jedzie za darmo, a obcy zostaje', () => {
    const {g, p, cel} = start()
    const q = g.join('Bolek')
    const obcy = g.join('Obcy')
    p.friends.push(q.id)
    q.friends.push(p.id)
    const w = kurs(g, p, cel)
    g.do(p, {t: 'taxi-zamow', cena: w.cena})
    g.run(40, () => stan(g) === 'czeka')
    const a = taksowka(g)
    for (const one of [p, q, obcy]) g.put(one, Math.floor(a.x), Math.floor(a.y))
    odkryj(g, q)
    expect(g.refusal(q, {t: 'wsiadz-auto', auto: a.id})).toContain('płaci')
    g.do(p, {t: 'wsiadz-auto', auto: a.id})
    expect(g.refusal(obcy, {t: 'wsiadz-auto', auto: a.id})).toContain('kogoś innego')
    // Bez znajomego obok ruszyłaby po dwóch sekundach
    g.run(5)
    expect(stan(g)).toBe('pasy')
    const money = q.money
    g.do(q, {t: 'wsiadz-auto', auto: a.id})
    g.run(6)
    expect(stan(g)).toBe('wiezie')
    expect(crewOf(g.game, a).size).toBe(2)
    // Znajomy wysiada po drodze, a kurs trwa dalej
    g.do(q, {t: 'wysiadz-auto'})
    g.run(4, () => q.auto === null)
    expect(q.auto).toBeNull()
    expect(q.money).toBe(money)
    expect(p.auto).toBe(a.id)
    g.run(w.s + 20, () => p.auto === null)
    expect(distance(p.x, p.y, cel.x + 0.5, cel.y + 0.5)).toBeLessThan(2.5)

  })

  it('gdy zamawiający zniknie z gry, taksówka nie jeździ dalej sama', () => {
    const {g, p, cel} = start()
    const {a} = wsiadz(g, p, cel)
    g.run(4)
    g.game.leave(p.id)
    g.run(20)
    expect(taxiOf(g.game).size).toBe(0)
    expect(g.world.autos.has(a.id)).toBe(false)
  })
})

describe('nawigacja za kierownicą', () => {
  it('prowadzi ulicami, a nie na przełaj', () => {
    const {g, p, cel} = start()
    const a: Auto = {
      id: g.world.newId(),
      type: 'maluch',
      color: '#fff',
      plate: 'KR 1',
      owner: p.id,
      x: p.x,
      y: p.y,
      angle: 0,
      v: 0,
      fuel: 1,
      driver: null,
      siren: false
    }
    g.world.addAuto(a)
    getIn(g.game, p, a)
    let podroz
    for (let i = 0; i < 200 && !podroz; i++) {
      podroz = g.do(p, {t: 'podroz', ...cel}).podroz
      g.run(0.1)
    }
    const {autem} = podroz!
    expect(autem!.reszta).toBe(0)
    expect(autem!.pola).toBeGreaterThanOrEqual(Math.floor(distance(p.x, p.y, cel.x, cel.y)) - 2)
    for (let i = 0; i < autem!.trasa.length; i += 2)
      expect(g.world.road(Math.floor(autem!.trasa[i]!), Math.floor(autem!.trasa[i + 1]!))).not.toBe(0)
  })
})

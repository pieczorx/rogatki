import {beforeAll, describe, expect, it} from 'vitest'
import {pirsyPrzy} from '../src/server/sim/pirsy.ts'
import {jakoPrzystan} from '../src/server/sim/promy.ts'
import {dziobem, miejsceDla, ruchOf} from '../src/server/sim/ruchwodny.ts'
import {armadaOf, getOn, ownStatek} from '../src/server/sim/statki.ts'
import {Store} from '../src/server/store.ts'
import type {Building, Player, Statek} from '../src/server/types.ts'
import {morzeTrouble, pirsPrzy, przedZlozem} from '../src/shared/brzeg.ts'
import {BUILDING_LIST, buildingType} from '../src/shared/catalog/buildings.ts'
import {PIRS, STOPS} from '../src/shared/catalog/przystanki.ts'
import {statekType} from '../src/shared/catalog/statki.ts'
import {tileKey} from '../src/shared/geo.ts'
import {zakladaOsade} from '../src/shared/miasta.ts'
import {dojazdDo, polaToru} from '../src/shared/przystanki.ts'
import {windAt, zWiatru} from '../src/shared/wiatr.ts'
import {type Deposit, isMorze, ROPA_OD_BRZEGU, WorldGen} from '../src/shared/worldgen.ts'
import {seaAt, wSwietle} from '../src/shared/zegluga.ts'
import {plotAt} from '../src/shared/ziemia.ts'
import {dajMaterialy, dokoncz, TestGame} from './pomoc.ts'
import {drogaMiedzy} from './woda.ts'

const NA_MORZU = BUILDING_LIST.filter(b => b.naMorzu)

interface Morze {
  g: TestGame
  p: Player
  zloze: Deposit
}
let pole: Deposit
beforeAll(() => {
  const gen = new WorldGen(1)
  const pola = gen.ropaIn(-1000, -1000, 1600, 1600)
  expect(pola.length).toBeGreaterThan(40)
  pole = pola.toSorted((a, b) => Math.hypot(a.x, a.y) - Math.hypot(b.x, b.y) || a.x - b.x)[0]!
})

function start(): Morze {
  const g = new TestGame(new Store(':memory:'), 1)
  const p = g.join('wilk-morski')
  Object.assign(p, {level: 30, money: 1e7})
  // Na środku morza stawia się z pokładu, więc każdy tu przypływa
  const lodz: Statek = {
    id: g.world.newId(),
    type: 'soltysek',
    name: 'Dziurawy Kubek',
    color: '#fff',
    owner: p.id,
    x: pole.x + 30,
    y: pole.y + 30,
    angle: 0,
    v: 0,
    fuel: 1,
    sail: 0,
    helm: null
  }
  g.world.addStatek(lodz)
  ownStatek(armadaOf(g.game), lodz)
  getOn(g.game, p, lodz)
  return {g, p, zloze: pole}
}
/** Stawia budynek na morzu najbliżej złoża, ale nie na nim; platformę dokładnie na złożu */
function postaw({g, p, zloze}: Morze, id: string, turn = 0, gotowy = true): Building {
  const type = buildingType(id)
  dajMaterialy(g, p, id)
  const d = przedZlozem(type)
  const gdzie = type.deposit
    ? [{x: zloze.x - d, y: zloze.y - d}]
    : Array.from({length: 900}, (_, i) => ({x: zloze.x - 30 + (i % 30) * 2, y: zloze.y - 30 + Math.floor(i / 30) * 2})).toSorted(
        (a, b) => Math.hypot(a.x - zloze.x, a.y - zloze.y) - Math.hypot(b.x - zloze.x, b.y - zloze.y)
      )
  let ostatni: unknown
  for (const {x, y} of gdzie) {
    g.put(p, x, y)
    const result = g.game.act(p.id, {t: 'budynek', type: id, x, y, turn})
    if (result.ok) {
      if (gotowy) dokoncz(g)
      return g.world.buildings.get(result.id!)!
    }
    ostatni = result.error
  }
  throw new Error(`${id}: ${JSON.stringify(ostatni)}`)
}

describe('ropa', () => {
  it('leży na otwartym morzu, daleko od brzegu, i zawsze w tym samym miejscu', () => {
    const gen = new WorldGen(1)
    const pola = gen.ropaIn(-900, -900, 900, 900)
    for (const {x, y, resource} of pola.slice(0, 40)) {
      expect(resource).toBe('ropa')
      for (const r of [-ROPA_OD_BRZEGU, 0, ROPA_OD_BRZEGU])
        for (const [dx, dy] of [
          [r, 0],
          [0, r]
        ] as const)
          expect(isMorze(gen.kind(x + dx, y + dy)), `${x} ${y}`).toBe(true)
    }
    const kawalek = gen.ropaIn(pole.x - 3, pole.y - 3, pole.x + 3, pole.y + 3)
    expect(kawalek).toEqual([pole])
  })

  it('nie zagradza drogi statkom ani nie myli się ze złożami na lądzie', () => {
    const {g, zloze} = start()
    g.world.kind(zloze.x, zloze.y)
    expect(g.world.ropa.size).toBeGreaterThan(0)
    expect(g.world.deposits.has([...g.world.ropa.keys()][0]!)).toBe(false)
    expect(g.world.blocked(zloze.x, zloze.y)).toBe(false)
  })

  it('platforma staje tylko na polu ropy, a co innego właśnie nie na nim', () => {
    const m = start()
    const {g, p, zloze} = m
    dajMaterialy(g, p, 'platforma')
    g.put(p, zloze.x, zloze.y)
    expect(g.refusal(p, {t: 'budynek', type: 'platforma', x: zloze.x + 5, y: zloze.y, turn: 0})).toContain('złożu')
    expect(g.refusal(p, {t: 'budynek', type: 'hodowla-ryb', x: zloze.x - 1, y: zloze.y - 1, turn: 0})).toContain('ropa')
    const b = postaw(m, 'platforma')
    g.run(40)
    const [s] = pirsyPrzy(g.game, b)
    expect((b.stock.ropa ?? 0) + (s!.cargo.ropa ?? 0)).toBeGreaterThan(3)
  })
})

describe('budynki na morzu', () => {
  it.each(NA_MORZU.map(b => b.id))('%s da się postawić z każdej strony świata i nigdzie indziej', id => {
    const type = buildingType(id)
    for (const turn of type.deposit ? [0, 1, 2, 3] : [0, 3]) {
      const m = start()
      const b = postaw(m, id, turn)
      expect(m.g.world.buildings.has(b.id)).toBe(true)
      expect(pirsyPrzy(m.g.game, b)).toHaveLength(type.pirs ? 1 : 0)
      // Na lądzie i tuż przy brzegu odpowiedź brzmi zawsze nie
      const home = m.g.world.towns.get(m.g.world.spawnTown!)!
      expect(morzeTrouble(type, home.x + 9, home.y + 9, turn, (x, y) => m.g.world.kind(x, y))).toBeTruthy()
    }
  })

  it('pirs przylega do frontu, a od drugiej strony ma wodę dla statku', () => {
    for (const turn of [0, 1, 2, 3]) {
      const m = start()
      const b = postaw(m, 'platforma', turn)
      const [s] = pirsyPrzy(m.g.game, b)
      expect(s).toMatchObject({type: PIRS, owner: m.p.id, ...pirsPrzy({type: buildingType('platforma'), x: b.x, y: b.y, turn})})
      const {x, y} = dojazdDo(s!)
      expect(m.g.world.occupied.get(tileKey(x, y))).toBe(b.id)
      for (const q of polaToru(s!)) expect(m.g.world.stationAt.get(tileKey(q.x, q.y))).toBe(s!.id)
    }
  })

  it('pirs kosztuje swoje i liczy się do przystanków', () => {
    const m = start()
    const {g, p} = m
    const [money, stops] = [p.money, g.world.stops.get(p.id)?.size ?? 0]
    const b = postaw(m, 'hodowla-ryb', 0, false)
    expect(money - p.money).toBeGreaterThanOrEqual(buildingType('hodowla-ryb').price! + STOPS.get(PIRS)!.price)
    expect(g.world.stops.get(p.id)!.size).toBe(stops + 1)
    // Przerwana budowa oddaje wszystko, także pirs
    const przed = p.money
    g.put(p, b.x, b.y)
    g.do(p, {t: 'zburz-budynek', id: b.id})
    expect(g.world.stops.get(p.id)?.size ?? 0).toBe(stops)
    expect(p.money - przed).toBeGreaterThanOrEqual(buildingType('hodowla-ryb').price! + STOPS.get(PIRS)!.price - 1)
  })

  it('po budowie przy pirsie stają tragarze i wynoszą ropę na rampę', () => {
    const m = start()
    const b = postaw(m, 'platforma')
    const [s] = pirsyPrzy(m.g.game, b)
    expect([...m.g.world.tragarze.values()].filter(t => t.z === b.id && t.do === s!.id)).toHaveLength(1)
  })

  it('hotel, akwarium i księstwo zakładają miejscowość na środku morza, a platforma nie', () => {
    expect(
      NA_MORZU.filter(zakladaOsade)
        .map(b => b.id)
        .toSorted()
    ).toEqual(['akwarium-morskie', 'fort-morski', 'hotel-pale'])
    const m = start()
    expect(postaw(m, 'platforma').town).toBeNull()
    const fort = postaw(start(), 'fort-morski')
    expect(fort.town).not.toBeNull()
  })

  it('nie da się go postawić na zakotwiczonym statku', () => {
    const m = start()
    const {g, p, zloze} = m
    dajMaterialy(g, p, 'platforma')
    g.world.addStatek({
      id: g.world.newId(),
      type: 'motorowka',
      name: 'Kotwica',
      color: '#fff',
      owner: p.id,
      x: zloze.x + 1,
      y: zloze.y + 1,
      angle: 0,
      v: 0,
      fuel: 1,
      sail: 0,
      helm: null
    })
    g.put(p, zloze.x, zloze.y)
    const d = przedZlozem(buildingType('platforma'))
    expect(g.refusal(p, {t: 'budynek', type: 'platforma', x: zloze.x - d, y: zloze.y - d, turn: 0})).toContain('statek')
  })
})

describe('kto przejmuje morze, ten bierze też pirs', () => {
  it('pirs przechodzi razem z budynkiem', () => {
    const m = start()
    const {g, p} = m
    const b = postaw(m, 'platforma')
    const [s] = pirsyPrzy(g.game, b)
    const q = g.join('kupiec')
    Object.assign(q, {level: 30, money: 1e9})
    const plot = plotAt(b.x, b.y)
    g.put(p, b.x, b.y)
    g.do(p, {t: 'wystaw', plot, price: 500})
    g.put(q, b.x, b.y)
    g.do(q, {t: 'kup-dzialke', plot, price: 500})
    expect(b.owner).toBe(q.id)
    expect(s!.owner).toBe(q.id)
    expect([...(g.world.stops.get(q.id) ?? [])]).toEqual([s!.id])
    expect(g.world.stops.get(p.id)?.size ?? 0).toBe(0)
    // Tragarze przechodzą razem z budynkiem i pirsem, więc ropa nie przestaje płynąć
    expect([...g.world.tragarze.values()].every(t => t.owner === q.id)).toBe(true)
    g.run(40)
    expect(s!.cargo.ropa ?? 0).toBeGreaterThan(0)
  })
})

describe('światło i wiatr', () => {
  it('w świetle latarni sztorm nie spowalnia statku', () => {
    const m = start()
    const b = postaw(m, 'latarnia-skala')
    const {g} = m
    expect(g.world.wSwietle(b.x + 40, b.y)).toBe(true)
    expect(g.world.wSwietle(b.x + 140, b.y)).toBe(false)
    expect(wSwietle([b], b.x, b.y - 60)).toBe(true)
    const {view} = armadaOf(g.game)
    const type = statekType('kajak')
    // Szukamy pogody, która poza światłem naprawdę przeszkadza
    let gorsze = 0
    for (let h = 0; h < 24 * 30; h += 3) {
      const time = 1_800_000_000_000 + h * 3_600_000
      const jasno = seaAt(view, type, b.x + 6, b.y + 6, time).pace
      const ciemno = seaAt({...view, swiatlo: () => false}, type, b.x + 6, b.y + 6, time).pace
      expect(jasno).toBeGreaterThanOrEqual(ciemno - 1e-9)
      if (jasno > ciemno + 0.01) gorsze++
    }
    expect(gorsze).toBeGreaterThan(5)
  })

  it('wiatraki zarabiają średnio tyle, ile obiecują', () => {
    let suma = 0
    const n = 4000
    for (let i = 0; i < n; i++) suma += zWiatru(windAt(1_800_000_000_000 + i * 430_000).force)
    expect(suma / n).toBeGreaterThan(0.93)
    expect(suma / n).toBeLessThan(1.07)
  })

  it('między wiatrakami zostaje woda na statek', () => {
    const m = start()
    const b = postaw(m, 'farma-wiatrowa')
    expect(m.g.world.blocked(b.x, b.y)).toBe(true)
    expect(m.g.world.blocked(b.x + 2, b.y)).toBe(false)
    expect(m.g.world.blocked(b.x + 2, b.y + 2)).toBe(true)
  })
})

it('statek towarowy staje przy pirsie i zna drogę między platformą a drugim budynkiem', () => {
  const m = start()
  const {view} = ruchOf(m.g.game)
  const [a, b] = [postaw(m, 'platforma'), postaw(m, 'stacja-plywajaca', 2)].map(d => jakoPrzystan(pirsyPrzy(m.g.game, d)[0]!))
  for (const typ of ['barka', 'tramwaj-wodny']) {
    const type = statekType(typ)
    for (const przystan of [a!, b!]) expect(miejsceDla(view, type, przystan, dziobem(type)), typ).not.toBeNull()
    expect(drogaMiedzy(m.g, typ, a!, b!), typ).not.toBeNull()
  }
})

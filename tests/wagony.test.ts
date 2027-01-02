import {describe, expect, it} from 'vitest'
import {exchangeCargo, ocal} from '../src/server/sim/ladunki.ts'
import {stanSurowcow} from '../src/server/sim/klopoty.ts'
import {Store} from '../src/server/store.ts'
import type {Station, Train} from '../src/server/types.ts'
import {GOODS, type Goods, type Vehicle} from '../src/shared/catalog/types.ts'
import {VEHICLE_LIST, vehicle} from '../src/shared/catalog/vehicles.ts'
import {WAGONY_NA_TOWAR} from '../src/shared/catalog/wagony-na-towar.ts'
import {say} from '../src/shared/i18n/tlumacz.ts'
import {miejscePrzegrody, przegrodyOf, przyjmuje} from '../src/shared/wagony.ts'
import {cargoOf, towaryNaKolach} from '../src/shared/zapelnienie.ts'
import {Kraina, ladunek, sztuk} from './surowce-pomoc.ts'

const TOWARY = Object.keys(GOODS) as Goods[]
const mieszane = VEHICLE_LIST.filter(v => v.class === 'towarowy' && v.wozi === undefined)
const pod = (goods: Goods): Vehicle[] => WAGONY_NA_TOWAR.filter(v => v.wozi === goods)
/** Cztery przegrody po dziesięć sztuk i wagon tylko na węgiel */
const MIESZANY = 'towarowy-kompot'
const WEGLARKA = pod('wegiel')[0]!

/** Cztery przystanki na jednym torze; na końcu są hałda, która bierze rudę i węgiel, i plac na drewno */
function trasa(store?: Store): {g: Kraina; stacje: Station[]} {
  const g = new Kraina(1, store)
  g.tor([
    [0, 0],
    [174, 0]
  ])
  return {g, stacje: [g.stop('Węgiel', 6), g.stop('Ruda', 60), g.stop('Las', 114), g.stop('Składy', 168)]}
}
const naKoncu = (g: Kraina): void => {
  g.budynek('halda', 168, 3)
  g.budynek('plac-skladowy', 168, -4)
}
/** Gracz sam podstawia skład pod rampę i czeka */
function recznie(g: Kraina, t: Train, s: Station, sekund = 30): void {
  for (let i = 0; i < sekund; i++) {
    g.run(1)
    exchangeCargo(g.game, t, s, 1)
  }
}
const ile = (t: Train, goods: Goods): number =>
  t.cars.flatMap(przegrodyOf).reduce((sum, {load}) => sum + (load?.goods === goods ? load.amount : 0), 0)

describe('katalog wagonów na towar', () => {
  it('każdy towar ma co najmniej dwa swoje wagony, a te z okolicy po trzy', () => {
    for (const goods of TOWARY) expect(pod(goods).length, goods).toBeGreaterThanOrEqual(2)
    for (const goods of ['wegiel', 'drewno', 'ruda', 'zboze', 'stal', 'deski', 'cegly', 'maszyny'] as const)
      expect(pod(goods), goods).toHaveLength(3)
  })

  it('wagon pod towar mieści dużo więcej niż każdy mieszany, który nie jest od niego droższy i nie jest na wyższym poziomie', () => {
    for (const v of WAGONY_NA_TOWAR)
      for (const m of mieszane)
        if (m.price <= v.price && m.level <= v.level) expect(v.cargo! / m.cargo!, `${v.id} i ${m.id}`).toBeGreaterThan(1.25)
  })

  it('każdy mieszany ma od dwóch do pięciu przegród, a ich miejsca sumują się do ładowności', () => {
    for (const v of mieszane) {
      expect(v.przegrody, v.id).toBeGreaterThanOrEqual(2)
      expect(v.przegrody, v.id).toBeLessThanOrEqual(5)
      const miejsca = Array.from({length: v.przegrody!}, (_, i) => miejscePrzegrody(v, i))
      expect(miejsca.reduce((a, b) => a + b)).toBe(v.cargo)
      expect(Math.min(...miejsca), v.id).toBeGreaterThanOrEqual(3)
    }
    for (const v of WAGONY_NA_TOWAR) expect(v.przegrody, v.id).toBeUndefined()
  })

  it('wagon pod towar nie przyjmuje niczego innego, a lokomotywa i wagon osobowy w ogóle niczego', () => {
    for (const goods of TOWARY) {
      expect(przyjmuje(WEGLARKA, goods)).toBe(goods === 'wegiel')
      expect(przyjmuje(vehicle(MIESZANY), goods)).toBe(true)
      expect(przyjmuje(vehicle('sm42'), goods)).toBe(false)
    }
  })
})

describe('wagony mieszane', () => {
  it('pociąg, który mija trzy kopalnie, zabiera po trochu z każdej, choć pierwsza sama by go zapełniła', () => {
    const {g, stacje} = trasa()
    const [a, b, c, d] = stacje
    naKoncu(g)
    Object.assign(a!.cargo, {wegiel: 300})
    Object.assign(b!.cargo, {ruda: 300})
    Object.assign(c!.cargo, {drewno: 300})
    const t = g.towarowy(8, 0, 3, MIESZANY)
    g.zatrudnij(t, stacje)
    const {room} = cargoOf(t.cars)
    expect(g.run(600, () => sztuk(t) === room)).toBe(true)
    // Trzy towary dzielą się dwunastoma przegrodami po równo
    for (const goods of ['wegiel', 'ruda', 'drewno'] as const) expect(ile(t, goods), goods).toBe(room / 3)
    expect(g.run(600, () => Object.values(d!.cargo).length > 0 || sztuk(t) < room)).toBe(true)
  })

  it('gdy dalej nic nie czeka, zapełnia się cały na pierwszym przystanku', () => {
    const {g, stacje} = trasa()
    naKoncu(g)
    stacje[0]!.cargo.wegiel = 300
    const t = g.towarowy(8, 0, 2, MIESZANY)
    g.zatrudnij(t, stacje)
    expect(g.run(100, () => ile(t, 'wegiel') === cargoOf(t.cars).room)).toBe(true)
  })

  it('komu wystarczy jedna przegroda, ten nie trzyma więcej, a resztę bierze ten, kto ma dużo', () => {
    const {g, stacje} = trasa()
    naKoncu(g)
    stacje[0]!.cargo.wegiel = 300
    stacje[1]!.cargo.ruda = 8
    const t = g.towarowy(8, 0, 2, MIESZANY)
    g.zatrudnij(t, stacje)
    expect(g.run(400, () => ile(t, 'ruda') === 8)).toBe(true)
    expect(ile(t, 'wegiel')).toBe(70)
  })

  it('gdzie każą czekać na pełny skład, tam nikt nie zostawia miejsca na później', () => {
    const {g, stacje} = trasa()
    naKoncu(g)
    stacje[0]!.cargo.wegiel = 300
    stacje[1]!.cargo.ruda = 300
    const t = g.towarowy(8, 0, 2, MIESZANY)
    g.zatrudnij(t, stacje)
    g.do(g.p, {t: 'ustaw-postoj', train: t.id, station: stacje[0]!.id, postoj: {pelny: true}})
    expect(g.run(100, () => ile(t, 'wegiel') === cargoOf(t.cars).room)).toBe(true)
  })

  it('kto prowadzi sam, też nie zapełnia się cały na jednym przystanku, a swoje po trochu zbierze', () => {
    const {g, stacje} = trasa()
    const [a, b, c] = stacje
    naKoncu(g)
    a!.cargo.wegiel = 300
    b!.cargo.ruda = 300
    c!.cargo.drewno = 300
    const t = g.towarowy(8, 0, 2, MIESZANY)
    recznie(g, t, a!)
    // Osiem przegród: po jednej zostaje dla rudy i drewna
    expect(ladunek(t).every(l => l.startsWith('wegiel'))).toBe(true)
    expect(ile(t, 'wegiel')).toBe(60)
    recznie(g, t, b!)
    expect([ile(t, 'wegiel'), ile(t, 'ruda')]).toEqual([60, 10])
    recznie(g, t, c!)
    expect([ile(t, 'wegiel'), ile(t, 'ruda'), ile(t, 'drewno')]).toEqual([60, 10, 10])
  })

  it('stary wagon z jednym ładunkiem na całość dzieli się na przegrody i nic po drodze nie ginie', () => {
    const {g, stacje} = trasa()
    const halda = g.budynek('halda', 168, 3)
    const t = g.towarowy(150, 0, 1, MIESZANY)
    Object.assign(t.cars[1]!, {load: {goods: 'ruda', amount: 33}, from: stacje[1]!.id, droga: 50, zaliczone: 15})
    expect(przegrodyOf(t.cars[1]!).map(p => p.load?.amount)).toEqual([10, 10, 10, 3])
    expect(ladunek(t)).toEqual(['ruda 33'])
    // Przystanek po drodze dzieli ładunek, ale go nie rusza
    exchangeCargo(g.game, t, stacje[2]!, 0.1)
    expect(t.cars[1]!.load).toBeUndefined()
    expect(t.cars[1]!.przegrody!.map(p => p.load?.amount)).toEqual([10, 10, 10, 3])
    expect(t.cars[1]!.przegrody!.reduce((sum, p) => sum + (p.zaliczone ?? 0), 0)).toBe(15)
    expect(t.cars[1]!.przegrody!.every(p => p.droga === 50 && p.from === stacje[1]!.id)).toBe(true)
    recznie(g, t, stacje[3]!)
    expect(halda.stock.ruda).toBe(33)
    expect(t.cars[1]).toEqual({type: MIESZANY})
  })

  it('przegrody przeżywają restart serwera', () => {
    const store = new Store(':memory:')
    const {g, stacje} = trasa(store)
    naKoncu(g)
    stacje[0]!.cargo.wegiel = 300
    stacje[1]!.cargo.ruda = 300
    const t = g.towarowy(8, 0, 1, MIESZANY)
    g.zatrudnij(t, stacje)
    expect(g.run(400, () => ile(t, 'ruda') === 20)).toBe(true)
    g.world.touch('pociag', t)
    g.world.save()
    const po = new Kraina(1, store).world.trains.get(t.id)!
    expect(po.cars).toEqual(t.cars)
    expect(ladunek(po)).toEqual(['wegiel 20', 'ruda 20'])
  })

  it('sprzedany wagon oddaje ładunek ze wszystkich przegród', () => {
    const {g, stacje} = trasa()
    const halda = g.budynek('halda', 168, 3)
    const plac = g.budynek('plac-skladowy', 168, -4)
    const t = g.towarowy(40, 0, 1, MIESZANY)
    t.cars[1]!.przegrody = [
      {load: {goods: 'ruda', amount: 7}, from: stacje[1]!.id},
      {},
      {load: {goods: 'drewno', amount: 9}, from: stacje[2]!.id},
      {load: {goods: 'ruda', amount: 4}, from: stacje[1]!.id}
    ]
    ocal(g.game, g.p, t, t.cars)
    expect([halda.stock.ruda, plac.stock.drewno]).toEqual([11, 9])
    expect(t.cars[1]).toEqual({type: MIESZANY})
  })

  it('napis nad pociągiem liczy miejsce przegrodami, a przy jednym towarze także puste', () => {
    const car = {
      type: MIESZANY,
      przegrody: [{load: {goods: 'ruda' as const, amount: 7}}, {load: {goods: 'wegiel' as const, amount: 10}}, {}, {}]
    }
    expect(towaryNaKolach([car])).toEqual([
      {goods: 'wegiel', n: 10, room: 10},
      {goods: 'ruda', n: 7, room: 10}
    ])
    const [jeden] = towaryNaKolach([
      {type: MIESZANY, przegrody: [{load: {goods: 'wegiel', amount: 10}}, {}, {}, {}]},
      {type: pod('ruda')[0]!.id}
    ])
    expect(jeden).toEqual({goods: 'wegiel', n: 10, room: 40})
  })
})

describe('wagony pod jeden towar', () => {
  it('biorą tylko swoje, zapełniają się pierwsze, a mieszane dostają resztę', () => {
    const {g, stacje} = trasa()
    naKoncu(g)
    stacje[0]!.cargo.wegiel = WEGLARKA.cargo! + 10
    stacje[1]!.cargo.ruda = 300
    const t = g.towarowy(8, 0, 1, MIESZANY)
    t.cars.push({type: WEGLARKA.id})
    g.zatrudnij(t, stacje)
    expect(g.run(400, () => ile(t, 'ruda') === 30)).toBe(true)
    expect(t.cars[2]!.load).toEqual({goods: 'wegiel', amount: WEGLARKA.cargo})
    expect(ladunek({cars: [t.cars[1]!]})).toEqual(['wegiel 10', 'ruda 30'])
  })

  it('ładują się dwa razy szybciej niż mieszany', () => {
    const czas = (wagon: string): number => {
      const {g, stacje} = trasa()
      naKoncu(g)
      stacje[0]!.cargo.wegiel = 500
      const t = g.towarowy(8, 0, 1, wagon)
      let taktow = 0
      while (ile(t, 'wegiel') < 24 && taktow < 500) {
        exchangeCargo(g.game, t, stacje[0]!, 0.1)
        taktow++
      }
      return taktow
    }
    expect(czas(MIESZANY) / czas(WEGLARKA.id)).toBe(2)
  })

  it('na drugiej kopalni tego samego dosypuje się do pełna, a zapłata liczy średnią drogę', () => {
    const {g, stacje} = trasa()
    const [a, b, , d] = stacje
    const halda = g.budynek('halda', 168, 3)
    a!.cargo.wegiel = 10
    b!.cargo.wegiel = 300
    const t = g.towarowy(8, 0, 1, WEGLARKA.id)
    g.zatrudnij(t, [a!, b!, d!])
    expect(g.run(400, () => ile(t, 'wegiel') === WEGLARKA.cargo)).toBe(true)
    expect(t.cars[1]!.from).toBe(b!.id)
    expect(t.cars[1]!.droga).toBeCloseTo((54 * 10) / WEGLARKA.cargo!, 0)
    expect(g.run(600, () => halda.stock.wegiel === WEGLARKA.cargo)).toBe(true)
  })

  it('pociąg z samych węglarek nie jest drogą dla rudy, a gra mówi, czego mu brakuje', () => {
    const {g, stacje} = trasa()
    naKoncu(g)
    const [, b, , d] = stacje
    b!.cargo.ruda = 100
    b!.cargo.wegiel = 100
    const t = g.towarowy(62, 0, 1, WEGLARKA.id)
    g.zatrudnij(t, [b!, d!])
    g.run(200)
    expect(b!.cargo.ruda).toBe(100)
    expect(b!.cargo.wegiel ?? 0).toBeLessThan(100)
    const z = stanSurowcow(g.game, g.p).zastoje!.find(one => one.goods === 'ruda')!
    expect(say(z.powod)).toMatch(/^Ruda: staje tu Próbny, ale żaden jego wagon tego nie wozi\./)
    // Jeden wagon mieszany wystarczy, żeby ruda ruszyła
    t.cars.push({type: MIESZANY})
    expect(g.run(400, () => (b!.cargo.ruda ?? 0) < 100)).toBe(true)
  })

  it('nikt nie czeka na pełny skład przez wagon, którego ta kopalnia nigdy nie zapełni', () => {
    const {g, stacje} = trasa()
    naKoncu(g)
    stacje[0]!.cargo.wegiel = 300
    const t = g.towarowy(8, 0, 1, WEGLARKA.id)
    t.cars.push({type: pod('ruda')[0]!.id})
    g.zatrudnij(t, stacje)
    g.do(g.p, {t: 'ustaw-postoj', train: t.id, station: stacje[0]!.id, postoj: {pelny: true}})
    expect(g.run(40, () => t.motion.v > 0)).toBe(true)
    expect(ladunek(t)).toEqual([`wegiel ${WEGLARKA.cargo}`])
  })

  it('kto prowadzi sam, dostaje do nich towar z rampy i z magazynu za nią', () => {
    const {g, stacje} = trasa()
    naKoncu(g)
    const halda = g.budynek('halda', 6, 3, {stock: {wegiel: 200, ruda: 200}})
    const t = g.towarowy(8, 0, 1, WEGLARKA.id)
    recznie(g, t, stacje[0]!, 60)
    expect(ladunek(t)).toEqual([`wegiel ${WEGLARKA.cargo}`])
    expect(halda.stock.ruda).toBe(200)
  })
})

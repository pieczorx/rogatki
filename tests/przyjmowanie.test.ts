import {describe, expect, it} from 'vitest'
import {ordersAt} from '../src/server/do/orders.ts'
import {stanSurowcow} from '../src/server/sim/klopoty.ts'
import {exchangeCargo, ocal, wyladujTeraz} from '../src/server/sim/ladunki.ts'
import {zasiegNaTragarzy, zatrudnij as tragarze} from '../src/server/sim/trasy.ts'
import {rzad, siecOf} from '../src/server/sim/wezel.ts'
import {Store} from '../src/server/store.ts'
import type {Building, Player, Station, Train} from '../src/server/types.ts'
import {GOODS, type Goods} from '../src/shared/catalog/types.ts'
import {say} from '../src/shared/i18n/tlumacz.ts'
import {PLAC} from '../src/shared/surowce.ts'
import {Terrain} from '../src/shared/worldgen.ts'
import type {TestGame} from './pomoc.ts'
import {statek, zatrudnij} from './promy-pomoc.ts'
import {CIEZAROWKA, Kraina, WAGON, X, Y} from './surowce-pomoc.ts'
import {ulice} from './ulice.ts'

const ladunek = (t: Train): string[] => t.cars.flatMap(c => (c.load ? [`${c.load.goods} ${c.load.amount}`] : []))

/** Właściciel odklikuje te towary w panelu przystanku */
function odklikaj(g: TestGame, p: Player, s: Station, ...towary: Goods[]): void {
  for (const goods of towary) g.do(p, {t: 'przyjmuj-towar', id: s.id, goods, tak: false})
}

/** Gracz sam podstawia skład pod rampę i czeka: bez maszynisty wymiana idzie tą samą funkcją, a tragarze chodzą obok */
function recznie(g: TestGame, t: Train, s: Station): void {
  for (let i = 0; i < 30; i++) {
    g.run(1)
    exchangeCargo(g.game, t, s, 1)
  }
}

interface Linia {
  g: Kraina
  a: Station
  m: Station
  b: Station
}

/** Trzy przystanki na jednym torze: na zachodzie leży towar, na wschodzie ktoś na niego czeka */
function linia(store?: Store): Linia {
  const g = new Kraina(1, store)
  g.tor([
    [0, 0],
    [120, 0]
  ])
  return {g, a: g.stop('Kopalnia', 6), m: g.stop('Środek', 60), b: g.stop('Huta', 114)}
}

/** Woda szeroka na 60 pól, z lądem po obu stronach */
const teren = (x: number): Terrain => (x < X || x > X + 60 ? Terrain.GRASS : Terrain.LAKE)

describe('ustawienie przystanku', () => {
  it('domyślnie nic nie jest zapisane, a odkliknięty towar trafia na listę i do wszystkich, którzy przystanek widzą', () => {
    const {g, a} = linia()
    expect('nieBierze' in a).toBe(false)
    expect('nieBierze' in g.game.stationInfo(a)).toBe(false)
    odklikaj(g, g.p, a, 'ruda', 'wegiel', 'ruda')
    expect(a.nieBierze).toEqual(['ruda', 'wegiel'])
    expect(g.events('stacja').at(-1)![1]).toMatchObject({id: a.id, nieBierze: ['ruda', 'wegiel']})
    g.do(g.p, {t: 'przyjmuj-towar', id: a.id, goods: 'ruda', tak: true})
    expect(a.nieBierze).toEqual(['wegiel'])
    g.do(g.p, {t: 'przyjmuj-towar', id: a.id, goods: 'wegiel', tak: true})
    // Kto wrócił do początku, ten nie zostawia po sobie śladu w zapisie
    expect('nieBierze' in a).toBe(false)
  })

  it('jednym przyciskiem wraca się do przyjmowania wszystkiego', () => {
    const {g, a} = linia()
    odklikaj(g, g.p, a, ...(Object.keys(GOODS) as Goods[]))
    expect(a.nieBierze).toHaveLength(Object.keys(GOODS).length)
    g.do(g.p, {t: 'przyjmuj-wszystko', id: a.id})
    expect('nieBierze' in a).toBe(false)
  })

  it('ustawia tylko właściciel, tylko przystanek z rampą i tylko prawdziwy towar', () => {
    const {g, a} = linia()
    const ola = g.join('ola')
    g.p.zgody = [ola.id]
    g.p.friends.push(ola.id)
    ola.friends.push(g.p.id)
    expect(g.refusal(ola, {t: 'przyjmuj-towar', id: a.id, goods: 'ruda', tak: false})).toBe('To nie twój przystanek')
    expect(g.refusal(ola, {t: 'przyjmuj-wszystko', id: a.id})).toBe('To nie twój przystanek')
    const slupek = g.stop('Słupek', 200, 0, {layer: 'bus' as never})
    expect(g.refusal(g.p, {t: 'przyjmuj-towar', id: slupek.id, goods: 'ruda', tak: false})).toMatch(/nie ma rampy/)
    expect(g.refusal(g.p, {t: 'przyjmuj-towar', id: a.id, goods: 'toString' as Goods, tak: false})).toBe('Nie ma takiego towaru')
    expect(g.refusal(g.p, {t: 'przyjmuj-towar', id: 123456, goods: 'ruda', tak: false})).toBe('Nie ma takiego przystanku')
    expect('nieBierze' in a).toBe(false)
  })

  it('przeżywa restart serwera, a stary zapis przyjmuje wszystko', () => {
    const store = new Store(':memory:')
    const {g, a, b} = linia(store)
    g.world.save()
    odklikaj(g, g.p, a, 'ruda')
    g.world.save()
    const po = new Kraina(1, store).world
    expect(po.stations.get(a.id)!.nieBierze).toEqual(['ruda'])
    expect('nieBierze' in po.stations.get(b.id)!).toBe(false)
  })

  it('przeżywa przebudowę i przesunięcie, a na nowym przystanku gdzie indziej go nie ma', () => {
    const {g, a, b} = linia()
    odklikaj(g, g.p, a, 'ruda')
    g.put(g.p, a.x, a.y)
    g.world.kind = () => Terrain.GRASS
    g.world.gen.height = () => 0
    g.do(g.p, {t: 'ulepsz-stacje', id: a.id, to: 'rail-wiata'})
    expect(a.type).toBe('rail-wiata')
    expect(a.nieBierze).toEqual(['ruda'])
    g.do(g.p, {t: 'zburz-stacje', id: a.id})
    g.put(g.p, X + 9, Y)
    const nowy = g.world.stations.get(g.do(g.p, {t: 'stacja', layer: 'rail', x: X + 9, y: Y}).id!)!
    expect(nowy.name).toBe('Kopalnia')
    expect(nowy.nieBierze).toEqual(['ruda'])
    g.put(g.p, X + 40, Y)
    const obcy = g.world.stations.get(g.do(g.p, {t: 'stacja', layer: 'rail', x: X + 40, y: Y}).id!)!
    expect('nieBierze' in obcy).toBe(false)
    expect('nieBierze' in b).toBe(false)
  })
})

describe('pojazdy', () => {
  it('pociąg nie ładuje towaru z myślą o przystanku, który go nie przyjmuje, tylko dla następnego odbiorcy', () => {
    const {g, a, m, b} = linia()
    a.cargo.ruda = 60
    const huta = g.budynek('huta', 114, 3)
    const t = g.towarowy(8, 0, 1)
    odklikaj(g, g.p, b, 'ruda')
    g.zatrudnij(t, [a, m, b])
    g.run(200)
    expect(ladunek(t)).toEqual([])
    expect(a.cargo.ruda).toBe(60)
    // Na środku staje hałda: teraz jest dokąd wieźć, chociaż huta dalej by wolała
    const halda = g.budynek('halda', 60, 3)
    expect(g.run(900, () => halda.stock.ruda === 60)).toBe(true)
    expect(huta.stock.ruda).toBeUndefined()
    expect(b.cargo.ruda).toBeUndefined()
    // Po ponownym włączeniu ruda jedzie do huty jak zawsze
    g.do(g.p, {t: 'przyjmuj-wszystko', id: b.id})
    expect(g.run(900, () => (huta.stock.ruda ?? 0) >= 30)).toBe(true)
    expect(g.razem('ruda')).toBe(60)
  })

  it('odkliknięcie dotyczy jednego towaru, a reszta jeździ jak dotąd', () => {
    const {g, a, b} = linia()
    a.cargo.ruda = 25
    a.cargo.wegiel = 25
    const huta = g.budynek('huta', 114, 3, {stock: {}})
    huta.staff = 0
    odklikaj(g, g.p, b, 'ruda')
    g.zatrudnij(g.towarowy(8, 0, 2), [a, b])
    expect(g.run(400, () => huta.stock.wegiel === 25)).toBe(true)
    expect(huta.stock.ruda).toBeUndefined()
    expect(a.cargo.ruda).toBe(25)
  })

  it('towar, który już jedzie, mija przystanek i trafia do następnego, a gdy nikt go nie weźmie, pojazd mówi czemu', () => {
    const {g, a, m, b} = linia()
    a.cargo.ruda = 25
    const huta = g.budynek('huta', 60, 3)
    huta.staff = 0
    const halda = g.budynek('halda', 114, 3)
    const t = g.towarowy(8, 0, 1)
    g.zatrudnij(t, [a, m, b], 'wahadlo')
    expect(g.run(200, () => ladunek(t)[0] === 'ruda 25')).toBe(true)
    odklikaj(g, g.p, m, 'ruda')
    odklikaj(g, g.p, b, 'ruda')
    expect(g.run(300, () => g.game.trainInfo(t).zastoj !== undefined)).toBe(true)
    const {powod, goods, gdzie} = g.game.trainInfo(t).zastoj!
    expect(goods).toBe('ruda')
    expect(say(powod)).toMatch(/^Ruda: .*(Środek|Huta).* nie przyjmuje/)
    expect(say(powod)).toMatch(/panelu/)
    expect([m.x, b.x]).toContain(gdzie!.x)
    expect([m.cargo.ruda, b.cargo.ruda, huta.stock.ruda, halda.stock.ruda]).toEqual([undefined, undefined, undefined, undefined])
    g.do(g.p, {t: 'przyjmuj-wszystko', id: b.id})
    expect(g.run(400, () => halda.stock.ruda === 25)).toBe(true)
    expect(g.game.trainInfo(t).zastoj).toBeUndefined()
    expect(g.razem('ruda')).toBe(25)
  })

  it('wyładunek na siłę omija taki przystanek, a gdy żaden na trasie nie przyjmuje, gra odmawia od razu', () => {
    const {g, a, m, b} = linia()
    const t = g.towarowy(8, 0, 1)
    Object.assign(t.cars[1]!, {load: {goods: 'ruda', amount: 20}, from: 123456})
    g.zatrudnij(t, [a, m, b])
    odklikaj(g, g.p, a, 'ruda')
    odklikaj(g, g.p, m, 'ruda')
    g.do(g.p, {t: 'wyladuj', train: t.id})
    expect(g.run(400, () => !ladunek(t).length)).toBe(true)
    expect(b.cargo.ruda).toBe(20)
    expect(t.zrzut).toBeUndefined()

    Object.assign(t.cars[1]!, {load: {goods: 'ruda', amount: 20}, from: 123456})
    odklikaj(g, g.p, b, 'ruda')
    expect(g.refusal(g.p, {t: 'wyladuj', train: t.id})).toMatch(/Żaden przystanek na tej trasie nie przyjmuje: Ruda/)
    expect(t.zrzut).toBeUndefined()
  })

  it('polecenie wyładunku nie wisi w nieskończoność, gdy ktoś odkliknie towar po fakcie', () => {
    const {g, a, b} = linia()
    const t = g.towarowy(8, 0, 1)
    Object.assign(t.cars[1]!, {load: {goods: 'ruda', amount: 20}, from: 123456})
    g.zatrudnij(t, [a, b])
    g.do(g.p, {t: 'wyladuj', train: t.id})
    odklikaj(g, g.p, a, 'ruda')
    odklikaj(g, g.p, b, 'ruda')
    expect(g.run(400, () => !t.zrzut)).toBe(true)
    expect(ladunek(t)).toEqual(['ruda 20'])
  })

  it('kto prowadzi sam, też niczego tu nie zostawi: ani samo, ani przyciskiem', () => {
    const {g, a, b} = linia()
    const huta = g.budynek('huta', 114, 3)
    huta.staff = 0
    const halda = g.budynek('halda', 114, -4)
    const t = g.towarowy(116, 0, 1)
    Object.assign(t.cars[1]!, {load: {goods: 'ruda', amount: 20}, from: a.id})
    odklikaj(g, g.p, b, 'ruda')
    recznie(g, t, b)
    expect(ladunek(t)).toEqual(['ruda 20'])
    expect(() => wyladujTeraz(g.game, t)).toThrow()
    expect(g.refusal(g.p, {t: 'wyladuj', train: t.id})).toMatch(/nie przyjmuje.*Ruda/)
    expect([huta.stock.ruda, halda.stock.ruda, b.cargo.ruda]).toEqual([undefined, undefined, undefined])
    g.do(g.p, {t: 'przyjmuj-wszystko', id: b.id})
    recznie(g, t, b)
    expect(ladunek(t)).toEqual([])
    expect(huta.stock.ruda).toBe(20)
  })

  it('kto prowadzi sam, dostaje towar z magazynu za rampą, ale tylko tam, gdzie przystanek go przyjmuje', () => {
    const {g, a, b} = linia()
    g.budynek('halda', 6, 3, {stock: {ruda: 100}})
    g.budynek('huta', 114, 3)
    const t = g.towarowy(8, 0, 1)
    odklikaj(g, g.p, a, 'ruda')
    recznie(g, t, a)
    expect(ladunek(t)).toEqual([])
    g.do(g.p, {t: 'przyjmuj-wszystko', id: a.id})
    g.run(0.1)
    recznie(g, t, a)
    expect(ladunek(t)[0]).toMatch(/^ruda/)
    // Nie ładuje też z myślą o końcu trasy, który rudy nie chce
    g.do(g.p, {t: 'przyjmuj-towar', id: b.id, goods: 'ruda', tak: false})
    const drugi = g.towarowy(8, 0, 1)
    recznie(g, drugi, a)
    expect(ladunek(drugi)).toEqual([])
  })

  it('cudzy pojazd też respektuje ustawienie', () => {
    const {g, a, b} = linia()
    const ola = g.join('ola')
    ola.level = 30
    ola.money = 1e8
    a.cargo.ruda = 25
    const huta = g.budynek('huta', 114, 3)
    odklikaj(g, g.p, b, 'ruda')
    const t = g.towarowy(8, 0, 1, undefined, undefined, ola)
    g.zatrudnij(t, [a, b], 'petla', ola)
    g.run(300)
    expect(huta.stock.ruda).toBeUndefined()
    expect(a.cargo.ruda).toBe(25)
    g.do(g.p, {t: 'przyjmuj-wszystko', id: b.id})
    expect(g.run(400, () => (huta.stock.ruda ?? 0) > 0)).toBe(true)
  })

  it('wagon sprzedany przy takim przystanku nie zostawia towaru na rampie, ale nic nie ginie', () => {
    const {g, b} = linia()
    const halda = g.budynek('halda', 300, 3)
    const t = g.towarowy(116, 0, 1)
    Object.assign(t.cars[1]!, {load: {goods: 'ruda', amount: 20}, from: 123456})
    odklikaj(g, g.p, b, 'ruda')
    ocal(g.game, g.p, t, t.cars)
    expect(b.cargo.ruda).toBeUndefined()
    expect(halda.stock.ruda).toBe(20)
  })

  it('ustawienia postoju działają obok: zakaz wyładunku w kursie i odkliknięty towar się nie znoszą', () => {
    const {g, a, m, b} = linia()
    a.cargo.ruda = 25
    a.cargo.wegiel = 25
    const srodek = g.budynek('halda', 60, 3)
    const koniec = g.budynek('halda', 114, 3)
    const t = g.towarowy(8, 0, 2)
    odklikaj(g, g.p, b, 'ruda')
    g.zatrudnij(t, [a, m, b])
    g.do(g.p, {t: 'ustaw-postoj', train: t.id, station: m.id, postoj: {nieWyladowuj: true}})
    expect(g.run(500, () => koniec.stock.wegiel === 25)).toBe(true)
    // Rudy nie wolno zostawić ani tu, ani tu, więc nikt jej nie rusza
    expect(a.cargo.ruda).toBe(25)
    g.do(g.p, {t: 'ustaw-postoj', train: t.id, station: m.id, postoj: null})
    expect(g.run(500, () => srodek.stock.ruda === 25)).toBe(true)
    expect(koniec.stock.ruda).toBeUndefined()
  })
})

describe('ciężarówka i statek', () => {
  it('ciężarówka omija rampę, która nie przyjmuje rudy', () => {
    const m = ulice(120)
    m.ulica({x: 0, y: 10}, {x: 100, y: 10})
    const [a, b] = [m.przystanek(8, 10, 2, 4, 'bus-rampa'), m.przystanek(88, 10, 2, 4, 'bus-rampa')]
    const huta: Building = {id: m.g.world.newId(), type: 'huta', x: 88, y: 13, town: null, owner: m.p.id, stock: {}, staff: 0}
    m.g.world.addBuilding(huta)
    zasiegNaTragarzy(m.g.game)
    a.cargo.ruda = 60
    const t = m.autobus(CIEZAROWKA.id, a)
    odklikaj(m.g, m.p, b, 'ruda')
    m.kurs(t, a, b)
    m.g.run(200)
    expect(huta.stock.ruda).toBeUndefined()
    expect(a.cargo.ruda).toBe(60)
    m.g.do(m.p, {t: 'przyjmuj-wszystko', id: b.id})
    expect(m.g.run(400, () => (huta.stock.ruda ?? 0) > 0)).toBe(true)
  })

  it('statek z ładownią nie zostawia rudy na nabrzeżu, które jej nie przyjmuje', () => {
    const g = new Kraina()
    Object.assign(g.world.gen, {
      kind: teren,
      height: (x: number) => (teren(Math.floor(x)) === Terrain.LAKE ? -1.5 : 0),
      sightAt: () => null
    })
    g.world.kind = teren
    const nabrzeze = (x: number, lad: number): Station => {
      g.put(g.p, lad, Y)
      return g.world.stations.get(g.do(g.p, {t: 'stacja', layer: 'woda', x, y: Y, type: 'woda-pomost'}).id!)!
    }
    const [a, b] = [nabrzeze(X, X - 1), nabrzeze(X + 60, X + 61)]
    const huta = g.budynek('huta', 63, 0)
    huta.staff = 0
    a.cargo.ruda = 60
    odklikaj(g, g.p, b, 'ruda')
    zatrudnij(g, g.p, statek(g, g.p, 'kuter', a), [a, b])
    g.run(200)
    expect(huta.stock.ruda).toBeUndefined()
    expect(a.cargo.ruda).toBe(60)
    g.do(g.p, {t: 'przyjmuj-wszystko', id: b.id})
    expect(g.run(600, () => (huta.stock.ruda ?? 0) > 0)).toBe(true)
  })
})

describe('przesiadki', () => {
  it('towar nie wysiada tam, skąd zabrałby go dalej inny pojazd, jeśli ten przystanek go nie przyjmuje', () => {
    const {g, a, m, b} = linia()
    a.cargo.ruda = 25
    const huta = g.budynek('huta', 114, 3)
    huta.staff = 0
    const [x, y] = [g.towarowy(8, 0, 1), g.towarowy(104, 0, 1)]
    odklikaj(g, g.p, m, 'ruda')
    g.zatrudnij(x, [a, m])
    g.zatrudnij(y, [m, b])
    g.run(300)
    expect([ladunek(x), a.cargo.ruda, m.cargo.ruda]).toEqual([[], 25, undefined])
    g.do(g.p, {t: 'przyjmuj-wszystko', id: m.id})
    expect(g.run(900, () => huta.stock.ruda === 25)).toBe(true)
  })

  it('nikt nie niesie towaru na sąsiednią rampę, która go nie przyjmuje', () => {
    const g = new Kraina()
    const kolej = g.stop('Tory', 0)
    const ulica = g.typ(g.stop('Ulica', 6, 0, {layer: 'bus' as never}), 'bus-rampa')
    const huta = g.budynek('huta', 13, 0)
    huta.staff = 0
    kolej.cargo.ruda = 60
    odklikaj(g, g.p, ulica, 'ruda')
    g.run(30)
    expect([kolej.cargo.ruda, ulica.cargo.ruda, huta.stock.ruda]).toEqual([60, undefined, undefined])
    g.do(g.p, {t: 'przyjmuj-wszystko', id: ulica.id})
    g.run(45)
    expect((huta.stock.ruda ?? 0) + (ulica.cargo.ruda ?? 0)).toBe(60)
  })
})

describe('węzeł', () => {
  it('z kopalni noszą na inną podłączoną rampę, a gdy żadna nie przyjmuje, plac się zapełnia i wiadomo, przez kogo', () => {
    const g = new Kraina()
    const kolej = g.stop('Tory', 0)
    const ulica = g.typ(g.stop('Ulica', 0, 8, {layer: 'bus' as never}), 'bus-rampa')
    const kopalnia = g.budynek('odkrywka', 0, 3)
    tragarze(g.game, g.p.id, kopalnia.id, kolej.id, 3)
    tragarze(g.game, g.p.id, kopalnia.id, ulica.id, 3)
    odklikaj(g, g.p, kolej, 'ruda', 'wegiel')
    g.run(60)
    const co = (Object.keys(ulica.cargo) as Goods[])[0]!
    expect(ulica.cargo[co]).toBeGreaterThan(10)
    expect(kolej.cargo).toEqual({})
    odklikaj(g, g.p, ulica, 'ruda', 'wegiel')
    // Kto był już w drodze, zawraca z towarem
    g.run(10)
    const lezalo = ulica.cargo[co]
    kopalnia.stock[co] = PLAC
    g.run(5)
    expect(ulica.cargo[co]).toBe(lezalo)
    const {klopot} = g.do(g.p, {t: 'budynek-info', id: kopalnia.id}).building!
    expect(klopot!.rodzaj).toBe('pelno')
    expect(say(klopot!.powod!)).toMatch(/Przystanek Tory nie przyjmuje/)
    expect(say(klopot!.powod!)).not.toMatch(/ani przystanku|Postaw/)
    expect(klopot!.stacja).toBe(kolej.id)
    expect(klopot!.gdzie).toEqual({x: kolej.x, y: kolej.y})
    // To samo mówi panel surowców
    expect(stanSurowcow(g.game, g.p).zaklady[0]!.klopot).toEqual(klopot)
  })

  it('kopalnia z pełnym placem wskazuje dalszy przystanek, który zatrzymuje jej towar, także za przesiadką', () => {
    const {g, a, m, b} = linia()
    const kopalnia = g.budynek('odkrywka', 6, 3, {stock: {ruda: PLAC}})
    g.budynek('huta', 114, 3)
    g.zatrudnij(g.towarowy(8, 0, 1), [a, m])
    g.zatrudnij(g.towarowy(104, 0, 1), [m, b])
    a.cargo.ruda = 1000
    const powod = (): string => {
      const {klopot} = stanSurowcow(g.game, g.p).zaklady.find(z => z.id === kopalnia.id)!
      return say(klopot!.powod!)
    }
    expect(powod()).toMatch(/Pojazdy tu zaglądają/)
    odklikaj(g, g.p, b, 'ruda')
    expect(powod()).toMatch(/^Plac jest pełny\. Przystanek Huta nie przyjmuje: Ruda\./)
    g.do(g.p, {t: 'przyjmuj-wszystko', id: b.id})
    odklikaj(g, g.p, m, 'ruda')
    expect(powod()).toMatch(/^Plac jest pełny\. Przystanek Środek nie przyjmuje: Ruda\./)
  })

  it('najbliższy odbiorca to ten, do którego towar naprawdę dojedzie', () => {
    const g = new Kraina()
    const [blisko, dalej] = [g.stop('Bliski', 60), g.stop('Daleki', 200)]
    const kopalnia = g.budynek('odkrywka', 0, 3, {stock: {ruda: PLAC}})
    g.stop('Kopalnia', 0)
    g.budynek('huta', 60, 3)
    g.budynek('huta', 200, 3)
    const klopot = () => stanSurowcow(g.game, g.p).zaklady.find(z => z.id === kopalnia.id)!.klopot!
    g.dopnij()
    expect(klopot().gdzie!.x).toBe(X + 60)
    odklikaj(g, g.p, blisko, 'ruda')
    expect(klopot().gdzie!.x).toBe(X + 200)
    // Gdy nie bierze już nikt, prawdą jest tylko to, że przystanek nie przyjmuje
    odklikaj(g, g.p, dalej, 'ruda')
    expect(say(klopot().powod!)).toMatch(/Przystanek Bliski nie przyjmuje: Ruda/)
  })

  it('pełny magazyn nie każe puszczać kursu z przystanku, który towaru nie wypuści', () => {
    const {g, a} = linia()
    const halda = g.budynek('halda', 6, 3)
    halda.ustaw = {ruda: {limit: 50}}
    halda.stock.ruda = 50
    const powod = (): string => say(stanSurowcow(g.game, g.p).magazyny[0]!.klopot!.powod)
    expect(powod()).toMatch(/puść stąd kurs/)
    odklikaj(g, g.p, a, 'ruda')
    expect(powod()).toMatch(/Przystanek Kopalnia nie przyjmuje: Ruda/)
  })

  it('zakład, któremu przystanek nie przyjmuje surowca, mówi o tym, a nie o kursie, którego nie ma', () => {
    const {g, b} = linia()
    const huta = g.budynek('huta', 114, 3, {stock: {wegiel: 50}})
    g.budynek('odkrywka', 60, 3)
    odklikaj(g, g.p, b, 'ruda')
    const {klopot} = stanSurowcow(g.game, g.p).zaklady.find(z => z.id === huta.id)!
    expect(klopot).toMatchObject({rodzaj: 'brak-surowca', goods: 'ruda', stacja: b.id})
    expect(say(klopot!.powod!)).toMatch(/^Brakuje: Ruda\. Przystanek Huta nie przyjmuje/)
  })

  it('zakład wie też, że towaru nie wypuszcza przystanek przy kopalni', () => {
    const {g, a, b} = linia()
    const huta = g.budynek('huta', 114, 3, {stock: {wegiel: 50}})
    g.budynek('odkrywka', 6, 3)
    odklikaj(g, g.p, a, 'ruda')
    g.zatrudnij(g.towarowy(8, 0, 1), [a, b])
    const {klopot} = stanSurowcow(g.game, g.p).zaklady.find(z => z.id === huta.id)!
    expect(say(klopot!.powod!)).toMatch(/Przystanek Kopalnia nie przyjmuje/)
    expect(klopot!.stacja).toBe(a.id)
  })

  it('kto nie jest właścicielem przystanku, dowiaduje się, kogo ma prosić', () => {
    const g = new Kraina()
    const ola = g.join('ola')
    const s = g.stop('Rampa', 0)
    const huta = g.budynek('huta', 0, 3, {owner: ola, stock: {wegiel: 50}})
    odklikaj(g, g.p, s, 'ruda')
    const {klopot} = stanSurowcow(g.game, ola).zaklady.find(z => z.id === huta.id)!
    expect(say(klopot!.powod!)).toMatch(/Może to zmienić tylko ala\./)
    expect(klopot!.stacja).toBeUndefined()
  })

  it('magazyn za rampą nic przez nią nie wydaje ani nie dostaje, a pociąg nie czeka, aż coś dosypie', () => {
    const {g, a, b} = linia()
    const halda = g.budynek('halda', 6, 3, {stock: {ruda: 300}})
    const huta = g.budynek('huta', 114, 3)
    huta.staff = 0
    odklikaj(g, g.p, a, 'ruda')
    const t = g.towarowy(8, 0, 1)
    g.zatrudnij(t, [a, b])
    let najdluzej = 0
    let stoi = 0
    g.run(200, () => {
      stoi = Math.abs(t.motion.x - X - 6) < 6 && t.motion.v === 0 ? stoi + 0.1 : 0
      najdluzej = Math.max(najdluzej, stoi)
    })
    expect(halda.stock.ruda).toBe(300)
    expect(a.cargo.ruda).toBeUndefined()
    expect(najdluzej).toBeLessThan(30)
    g.do(g.p, {t: 'przyjmuj-wszystko', id: a.id})
    expect(g.run(400, () => (huta.stock.ruda ?? 0) > 20)).toBe(true)
  })

  it('to, co leżało przed odkliknięciem, odjeżdża albo schodzi do magazynu', () => {
    const {g, a, b} = linia()
    a.cargo.ruda = 40
    const huta = g.budynek('huta', 114, 3)
    huta.staff = 0
    odklikaj(g, g.p, a, 'ruda')
    g.zatrudnij(g.towarowy(8, 0, 1), [a, b])
    expect(g.run(600, () => huta.stock.ruda === 40)).toBe(true)
    expect(a.cargo.ruda).toBeUndefined()

    b.cargo.wegiel = 30
    const halda = g.budynek('halda', 114, -4)
    huta.stock.wegiel = PLAC
    odklikaj(g, g.p, b, 'wegiel')
    expect(g.run(60, () => halda.stock.wegiel === 30)).toBe(true)
    expect(b.cargo.wegiel).toBeUndefined()
  })

  it('miejscowość nie kupi towaru przez przystanek, który go nie przyjmuje', () => {
    const {g, a, b} = linia()
    b.town = g.world.spawnTown!
    a.cargo.meble = 20
    odklikaj(g, g.p, b, 'meble')
    const t = g.towarowy(8, 0, 1)
    g.zatrudnij(t, [a, b])
    g.run(200)
    expect([a.cargo.meble, t.earned]).toEqual([20, 0])
    g.do(g.p, {t: 'przyjmuj-wszystko', id: b.id})
    expect(g.run(400, () => t.earned > 0)).toBe(true)
  })

  it('zlecenie z tablicy nie sypie na rampę towaru, którego przystanek nie przyjmuje', () => {
    const {g, a, b} = linia()
    const [jedna, druga] = [...g.world.towns.values()]
    a.town = jedna!.id
    b.town = druga!.id
    g.towarowy(8, 0, 1)
    const kartka = (): Goods | undefined => ordersAt(g.game, g.p, a).find(o => o.kind === 'towar')?.goods
    const proponuje = kartka()
    expect(proponuje).toBeDefined()
    const wszystkie = Object.keys(GOODS) as Goods[]
    odklikaj(g, g.p, a, ...wszystkie.filter(o => o !== proponuje))
    expect(kartka()).toBe(proponuje)
    odklikaj(g, g.p, a, proponuje!)
    expect(kartka()).toBeUndefined()
  })
})

describe('układanie i panel surowców', () => {
  it('gra układa kurs tam, gdzie towar przyjmą, a nie do przystanku, który go nie chce', () => {
    const g = new Kraina()
    g.tor([
      [0, 0],
      [240, 0]
    ])
    // Rozjazd w połowie: w prawo huta, w dół hałda
    g.tor([
      [120, 0],
      [130, 10],
      [130, 100]
    ])
    const a = g.stop('Kopalnia', 6)
    const huta = g.stop('Huta', 234)
    const halda = g.stop('Hałda', 130, 90, {axis: 4})
    a.cargo.ruda = 100
    g.budynek('huta', 234, 3).staff = 0
    g.budynek('halda', 133, 90)
    const t = g.towarowy(8, 0, 2)
    expect(g.nazwy(t)).toContain('Huta')
    odklikaj(g, g.p, huta, 'ruda')
    expect(g.nazwy(t)).toContain('Hałda')
    odklikaj(g, g.p, halda, 'ruda')
    g.do(g.p, {t: 'przyjmuj-wszystko', id: huta.id})
    expect(g.nazwy(t)).toContain('Huta')
  })

  it('kurs, który pilnuje się sam, układa się od nowa po zmianie, a osobowemu nic do tego', () => {
    const {g, a, m, b} = linia()
    a.cargo.ruda = 5000
    for (const s of [m, b]) g.budynek('halda', s === m ? 60 : 114, 3)
    const t = g.towarowy(8, 0, 2)
    g.sam(t)
    expect(t.stops).toEqual([a.id, m.id, b.id])
    const uklad = (): string | null => g.game.track.trip(t).uklad
    g.run(60)
    const przed = uklad()
    expect(przed).not.toBeNull()
    odklikaj(g, g.p, m, 'ruda')
    expect(g.run(300, () => uklad() !== przed)).toBe(true)
  })

  it('gdy przez ustawienie nie ma czego wozić, opis kursu mówi, który przystanek i czego nie przyjmuje', () => {
    const {g, b, a} = linia()
    a.cargo.ruda = 100
    g.budynek('huta', 114, 3)
    const t = g.towarowy(8, 0, 2)
    const opis = (): string => {
      const u = g.uloz(t)
      return typeof u === 'string' ? u : say(u.opis!)
    }
    expect(opis()).not.toMatch(/nie przyjmuje/)
    odklikaj(g, g.p, b, 'ruda')
    expect(opis()).toMatch(/Huta.*nie przyjmuje.*Ruda/)
  })

  it('sterta, po którą nikt nie przyjedzie przez ustawienie, mówi, który przystanek jej nie bierze', () => {
    const {g, a, b} = linia()
    a.cargo.ruda = 40
    g.budynek('huta', 114, 3)
    g.zatrudnij(g.towarowy(8, 0, 1), [a, b])
    odklikaj(g, g.p, b, 'ruda')
    const [z] = stanSurowcow(g.game, g.p).zastoje!
    expect(z).toMatchObject({id: a.id, co: 'przystanek', goods: 'ruda', gdzie: {x: b.x, y: b.y}})
    expect(say(z!.powod)).toMatch(/^Ruda: przystanek Huta nie przyjmuje/)
  })

  it('panel dostaje listę przystanków, które czegoś nie przyjmują, bo dalekich nie widzi', () => {
    const {g, a, b} = linia()
    expect(stanSurowcow(g.game, g.p).odmowy).toBeUndefined()
    odklikaj(g, g.p, b, 'ruda')
    expect(stanSurowcow(g.game, g.p).odmowy).toEqual({[b.id]: ['ruda']})
    const ola = g.join('ola')
    ola.level = 30
    ola.money = 1e8
    expect(stanSurowcow(g.game, ola).odmowy).toBeUndefined()
    g.zatrudnij(g.towarowy(8, 0, 1, undefined, undefined, ola), [a, b], 'petla', ola)
    g.run(1)
    expect(stanSurowcow(g.game, ola).odmowy).toEqual({[b.id]: ['ruda']})
  })
})

describe('koszt', () => {
  it('ustawienie jednego towaru nie mnoży obliczeń dla pozostałych, a mapa kursów odświeża się od razu', () => {
    const {g, a, m, b} = linia()
    const t = g.towarowy(8, 0, 1, WAGON)
    g.zatrudnij(t, [a, m, b])
    g.run(1)
    const przed = siecOf(g.game, g.p.id)!
    expect(rzad(przed, 'ruda', 0)).toBe(rzad(przed, 'wegiel', 0))
    odklikaj(g, g.p, b, 'ruda')
    const S = siecOf(g.game, g.p.id)!
    expect(S).not.toBe(przed)
    // Ruda ma własną mapę, a wszystko inne dalej wspólną
    expect(rzad(S, 'ruda', 0)).not.toBe(rzad(S, 'wegiel', 0))
    expect(rzad(S, 'wegiel', 0)).toBe(rzad(S, 'stal', 0))
    g.run(20)
    expect(siecOf(g.game, g.p.id)).toBe(S)
  })
})

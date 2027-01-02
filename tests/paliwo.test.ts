import {describe, expect, it} from 'vitest'
import {nalej, naRezerwie, stacjaOf, zalejStacje, zasob} from '../src/server/sim/paliwo.ts'
import {stanSurowcow} from '../src/server/sim/klopoty.ts'
import {hurtDla} from '../src/server/sim/transporty.ts'
import {Store} from '../src/server/store.ts'
import type {Building, Player} from '../src/server/types.ts'
import {autoType} from '../src/shared/catalog/auta.ts'
import {BUILDING_LIST, buildingType} from '../src/shared/catalog/buildings.ts'
import {GOODS} from '../src/shared/catalog/types.ts'
import {fillCost} from '../src/shared/jazda.ts'
import {cenaPaliwa, chec, DLA_GRACZY, klientow, maZbiornik, NA_START, sztukZa, WSPOLNY_ZBIORNIK, Z_GMINY} from '../src/shared/paliwo.ts'
import {NIE_Z_HURTOWNI, placOf} from '../src/shared/surowce.ts'
import {dokoncz, raise, rozpocznij, TestGame} from './pomoc.ts'

interface Ustawienie {
  g: TestGame
  p: Player
  rynek: {x: number; y: number}
}
function start(): Ustawienie {
  const g = new TestGame(new Store(':memory:'), 1)
  const p = g.join('nafciarz')
  p.level = 30
  return {g, p, rynek: g.world.towns.get(g.world.spawnTown!)!}
}
/** Stanowisko postawione wprost na mapie, bez pytania o teren */
function slupek(g: TestGame, owner: number | null, x: number, y: number, type = 'dystrybutor'): Building {
  const b: Building = {id: g.world.newId(), type, x, y, town: null, owner, stock: {}, staff: 0}
  g.world.addBuilding(b)
  return b
}
const MALUCH = autoType('maluch')
const leje = (g: TestGame, b: Building, kto: number, bak = 0, part = 1): ReturnType<typeof nalej> =>
  nalej(
    g.game,
    b,
    kto,
    bak,
    part,
    ile => fillCost(MALUCH, ile),
    0.15,
    () => true
  )

describe('zbiorniki', () => {
  it('ma je każde stanowisko z benzyną, a prąd i wodór nie', () => {
    for (const b of BUILDING_LIST) {
      if (b.group !== 'paliwo') continue
      expect(maZbiornik(b), b.id).toBe(b.fuel === 'benzyna')
      if (maZbiornik(b)) expect(placOf(b), b.id).toBeGreaterThanOrEqual(NA_START + DLA_GRACZY)
    }
  })

  it('nowa stacja ma tylko odrobinę na początek, a gminna pełny zbiornik', () => {
    const {g, p, rynek} = start()
    const gminne = [...g.world.buildings.values()].filter(b => b.owner === null && maZbiornik(buildingType(b.type)))
    for (const b of gminne) expect(b.stock.paliwo).toBe(placOf(buildingType(b.type)))
    const b = rozpocznij(g, p, 'dystrybutor', rynek)
    expect(b.stock.paliwo ?? 0).toBe(0)
    dokoncz(g)
    expect(b.stock.paliwo).toBe(NA_START)
    // Choć trochę starcza na pierwszy bak malucha
    expect(NA_START).toBeGreaterThan(sztukZa(fillCost(MALUCH, 0.5)))
  })

  it('stacje sprzed zmiany dostają pełny zbiornik dokładnie raz', () => {
    const {g, p, rynek} = start()
    const b = slupek(g, p.id, rynek.x + 3, rynek.y + 3)
    zalejStacje(g.game)
    // Świat testowy zaczął się już po zmianie, więc nikt nic nie dolewa
    expect(b.stock.paliwo).toBeUndefined()
    g.world.note('paliwo-w-zbiornikach', false)
    zalejStacje(g.game)
    expect(b.stock.paliwo).toBe(placOf(buildingType('dystrybutor')))
    b.stock.paliwo = 3
    zalejStacje(g.game)
    expect(b.stock.paliwo).toBe(3)
  })

  it('stanowiska stojące razem mają wspólny zbiornik, a cudze i dalekie nie', () => {
    const {g, p} = start()
    const q = g.join('sasiad')
    const a = slupek(g, p.id, 900, 900)
    const b = slupek(g, p.id, 904, 900)
    const c = slupek(g, p.id, 908, 900)
    const daleko = slupek(g, p.id, 908 + WSPOLNY_ZBIORNIK + 3, 900)
    const cudze = slupek(g, q.id, 902, 900)
    a.stock.paliwo = 30
    cudze.stock.paliwo = 11
    expect(stacjaOf(g.game, a)!.stanowiska.map(s => s.id)).toEqual([a.id, b.id, c.id])
    expect(zasob(g.game, c)).toBe(30)
    expect(zasob(g.game, daleko)).toBe(0)
    expect(zasob(g.game, cudze)).toBe(11)
    const n = leje(g, c, q.id)
    expect(n).not.toBe('brak-pieniedzy')
    expect(zasob(g.game, a)).toBeCloseTo(30 - sztukZa(fillCost(MALUCH, 1)), 5)
  })
})

describe('tankowanie', () => {
  it('z własnego zbiornika jest za darmo, a na cudzej stacji właściciel dostaje całą cenę', () => {
    const {g, p} = start()
    const q = g.join('gosc')
    const b = slupek(g, p.id, 900, 900)
    b.stock.paliwo = 60
    expect(leje(g, b, p.id)).toMatchObject({part: 1, cena: 0, koniec: false})
    const n = leje(g, b, q.id)
    const cena = fillCost(MALUCH, 1) * 1.15
    expect(n).toMatchObject({part: 1, koniec: false})
    if (n === 'brak-pieniedzy') throw new Error(n)
    expect(n.cena).toBeCloseTo(cena, 5)
    expect(n.zysk).toBeCloseTo(cena, 5)
  })

  it('pusty zbiornik nie leje, a gminny dolewa do ćwiartki', () => {
    const {g, p} = start()
    const b = slupek(g, p.id, 900, 900)
    b.stock.paliwo = 0
    expect(leje(g, b, p.id)).toMatchObject({part: 0, koniec: true})
    const gmina = slupek(g, null, 950, 900)
    const n = leje(g, gmina, p.id, 0.1, 0.5)
    if (n === 'brak-pieniedzy') throw new Error(n)
    expect(n.part).toBeCloseTo(Z_GMINY - 0.1, 5)
    expect(n.koniec).toBe(true)
    expect(leje(g, gmina, p.id, Z_GMINY, 0.5)).toMatchObject({part: 0, koniec: true})
  })

  it('kto nie ma pieniędzy, temu nic nie ubywa ze zbiornika', () => {
    const {g, p} = start()
    const b = slupek(g, null, 900, 900)
    b.stock.paliwo = 40
    expect(
      nalej(
        g.game,
        b,
        p.id,
        0,
        1,
        ile => fillCost(MALUCH, ile),
        0.15,
        () => false
      )
    ).toBe('brak-pieniedzy')
    expect(b.stock.paliwo).toBe(40)
  })

  it('prąd leje się jak dawniej i właściciel zarabia samą prowizję', () => {
    const {g, p} = start()
    const q = g.join('gosc')
    const b = slupek(g, p.id, 900, 900, 'gniazdko')
    const n = leje(g, b, q.id)
    if (n === 'brak-pieniedzy') throw new Error(n)
    expect(n.zysk).toBeCloseTo(fillCost(MALUCH, 1) * 0.15, 5)
  })
})

describe('mieszkańcy', () => {
  it('tankują sami, płacą właścicielowi i zostawiają zapas dla graczy', () => {
    const {g, p, rynek} = start()
    const b = raise(g, p, 'stacjapaliw', rynek)
    const pelno = placOf(buildingType(b.type))
    b.stock.paliwo = pelno
    const town = g.world.towns.get(b.town!)!
    town.population = 800
    const przed = p.money
    g.run(60 * 12)
    expect(b.stock.paliwo!).toBeLessThan(pelno)
    expect(p.money).toBeGreaterThan(przed)
    b.stock.paliwo = DLA_GRACZY + 5
    g.run(60 * 12)
    expect(b.stock.paliwo!).toBeGreaterThanOrEqual(DLA_GRACZY - 0.01)
    expect(naRezerwie(g.game, b)).toBe(true)
  })

  it('płacą z tą samą prowizją co gracze, także gdy właściciel nigdy jej nie ruszał', () => {
    for (const [margin, ile] of [
      [undefined, 1.15],
      [0, 1],
      [0.1, 1.1]
    ] as const) {
      const {g, p} = start()
      const b = slupek(g, p.id, 900, 900)
      b.stock.paliwo = 100
      if (margin !== undefined) b.margin = margin
      const przed = p.money
      for (let i = 0; i < 60 && b.stock.paliwo > 60; i++) g.run(60)
      const sztuk = 100 - b.stock.paliwo
      expect(sztuk).toBeGreaterThan(10)
      // Każdy klient płaci w pełnych złotych
      expect(Math.abs(p.money - przed - cenaPaliwa(sztuk) * ile)).toBeLessThan(sztuk / 2)
    }
  })

  it('na gminnej stacji nie ubywa, bo za darmo nikomu nie nalewa', () => {
    const {g} = start()
    const gmina = slupek(g, null, 900, 900)
    gmina.stock.paliwo = 60
    g.run(60 * 10)
    expect(gmina.stock.paliwo).toBe(60)
  })

  it('wyższa prowizja odstrasza, a większe miasto przysyła więcej aut', () => {
    expect(chec(0.6)).toBeLessThan(chec(0.1))
    expect(klientow(2000)).toBeGreaterThan(klientow(100) * 3)
    expect(cenaPaliwa(10, 0.5)).toBe(GOODS.paliwo.price * 15)
  })
})

describe('dowóz', () => {
  it('hurtownia nie wozi ani ropy, ani paliwa', () => {
    const {g, p, rynek} = start()
    const sklad = raise(g, p, 'zbiorniki-paliw', rynek)
    expect([...NIE_Z_HURTOWNI].toSorted()).toEqual(['paliwo', 'ropa'])
    expect([...hurtDla(g.game, sklad)].filter(goods => NIE_Z_HURTOWNI.has(goods))).toEqual([])
    // Z drugiego własnego magazynu też nie: cysterna na zamówienie zastąpiłaby całą trasę
    const drugi = raise(g, p, 'zbiorniki-paliw', {x: rynek.x + 8, y: rynek.y})
    drugi.stock.paliwo = drugi.stock.ropa = 100
    for (const goods of NIE_Z_HURTOWNI)
      for (const z of [null, drugi.id])
        expect(g.refusal(p, {t: 'zamow-towar', do: sklad.id, z, goods, n: 10, price: 1e6})).toContain('kursy')
  })

  it('panel surowców pokazuje stację jako jedną pozycję i mówi, czego jej brakuje', () => {
    const {g, p} = start()
    const a = slupek(g, p.id, 900, 900)
    const b = slupek(g, p.id, 903, 900)
    b.stock.paliwo = 4
    const {zaklady} = stanSurowcow(g.game, p)
    const stacje = zaklady.filter(z => z.type === 'dystrybutor')
    expect(stacje).toHaveLength(1)
    expect(stacje[0]).toMatchObject({id: a.id, stan: {paliwo: 4}, stanowisk: 2, zbiornik: 2 * placOf(buildingType('dystrybutor'))})
    expect(stacje[0]!.klopot).toMatchObject({rodzaj: 'bez-przystanku', goods: 'paliwo'})
    b.stock.paliwo = 60
    expect(stanSurowcow(g.game, p).zaklady.find(z => z.id === a.id)!.klopot).toBeUndefined()
  })
})

import {describe, expect, it} from 'vitest'
import {zasiegNaTragarzy} from '../src/server/sim/trasy.ts'
import type {Building, Station, Train} from '../src/server/types.ts'
import {statekType} from '../src/shared/catalog/statki.ts'
import {vehicle} from '../src/shared/catalog/vehicles.ts'
import {Terrain} from '../src/shared/worldgen.ts'
import type {TestGame} from './pomoc.ts'
import {statek, zatrudnij} from './promy-pomoc.ts'
import {CIEZAROWKA, Kraina, LOK, WAGON, X, Y} from './surowce-pomoc.ts'
import {ulice} from './ulice.ts'

/** Tyle minut jeździ każdy, licząc od pierwszej dostawy */
const MINUT = 12

interface Wynik {
  /** Złotych na minutę po odjęciu paliwa */
  naMinute: number
  naSztuke: number
}

/** Kopalnia, która zawsze ma towar, i huta, która zawsze ma miejsce: liczy się sam przewóz */
function mierz(g: TestGame, t: Train, a: Station, huta: Building): Wynik {
  let dowiozl = 0
  const minuta = (): void => {
    a.cargo.ruda = 200
    dowiozl += huta.stock.ruda ?? 0
    delete huta.stock.ruda
  }
  expect(g.run(900, () => (minuta(), dowiozl > 0))).toBe(true)
  const od = {earned: t.earned, dowiozl}
  g.run(MINUT * 60, minuta)
  return {naMinute: (t.earned - od.earned) / MINUT, naSztuke: (t.earned - od.earned) / (dowiozl - od.dowiozl)}
}

function pociag(far: number): Wynik {
  const g = new Kraina()
  g.tor([
    [0, 0],
    [far + 20, 0]
  ])
  const [a, b] = [g.stop('Kopalnia', 8), g.stop('Huta', far + 8)]
  const huta = g.budynek('huta', far + 8, 3)
  const t = g.towarowy(10, 0, 4)
  g.zatrudnij(t, [a, b])
  return mierz(g, t, a, huta)
}

function ciezarowka(far: number): Wynik {
  const m = ulice(far + 40)
  m.ulica({x: 0, y: 10}, {x: far + 20, y: 10})
  const [a, b] = [m.przystanek(8, 10, 2, 4, 'bus-rampa'), m.przystanek(far + 8, 10, 2, 4, 'bus-rampa')]
  const huta: Building = {id: m.g.world.newId(), type: 'huta', x: far + 8, y: 13, town: null, owner: m.p.id, stock: {}, staff: 1}
  m.g.world.addBuilding(huta)
  zasiegNaTragarzy(m.g.game)
  const t = m.autobus(CIEZAROWKA.id, a)
  m.kurs(t, a, b)
  return mierz(m.g, t, a, huta)
}

/** Jezioro z prostą wodą od brzegu do brzegu */
function kuter(far: number): Wynik {
  const g = new Kraina()
  const teren = (x: number): Terrain => (x < X || x > X + far ? Terrain.GRASS : Terrain.LAKE)
  Object.assign(g.world.gen, {kind: teren, height: (x: number) => (teren(Math.floor(x)) === Terrain.LAKE ? -1.5 : 0), sightAt: () => null})
  g.world.kind = teren
  const nabrzeze = (x: number, lad: number): Station => {
    g.put(g.p, lad, Y)
    return g.world.stations.get(g.do(g.p, {t: 'stacja', layer: 'woda', x, y: Y, type: 'woda-pomost'}).id!)!
  }
  const [a, b] = [nabrzeze(X, X - 1), nabrzeze(X + far, X + far + 1)]
  const huta = g.budynek('huta', far + 3, 0)
  const s = statek(g, g.p, 'kuter', a)
  zatrudnij(g, g.p, s, [a, b])
  return mierz(g, s.kurs!, a, huta)
}

describe('opłacalność przewozu', () => {
  it.each([60, 200, 600])('na %i polach pociąg zarabia wyraźnie więcej niż ciężarówka, a statek jest pośrodku', far => {
    const [kolej, droga, woda] = [pociag(far), ciezarowka(far), kuter(far)]
    console.log(
      `${far} pól: pociąg ${kolej.naMinute.toFixed(0)} zł/min i ${kolej.naSztuke.toFixed(1)} zł/szt., ` +
        `ciężarówka ${droga.naMinute.toFixed(0)} i ${droga.naSztuke.toFixed(1)}, statek ${woda.naMinute.toFixed(0)} i ${woda.naSztuke.toFixed(1)}`
    )
    // Na tej samej sztuce ciężarówka zostawia najwyżej trzy czwarte tego, co pociąg, a w minutę ułamek
    expect(droga.naSztuke).toBeLessThan(kolej.naSztuke * 0.78)
    expect(droga.naMinute).toBeLessThan(kolej.naMinute / 3)
    // Ale nadal zarabia, nawet z drugiego końca krainy
    expect(droga.naMinute).toBeGreaterThan(0)
    expect(woda.naSztuke).toBeGreaterThan(droga.naSztuke)
    expect(woda.naMinute).toBeLessThan(kolej.naMinute)
    // Za te same pieniądze pociąg też jest lepszy
    const cena = vehicle(LOK).price + 4 * vehicle(WAGON).price
    expect(kolej.naMinute / cena).toBeGreaterThan(droga.naMinute / CIEZAROWKA.price)
    expect(statekType('kuter').price).toBeLessThan(cena)
  })
})

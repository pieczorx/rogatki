import {describe, expect, it} from 'vitest'
import {zasiegNaTragarzy} from '../src/server/sim/trasy.ts'
import {rampyZ} from '../src/server/sim/wezel.ts'
import {BOARD_RATE, cenaWozu, DRIVER_SHARE, fare} from '../src/shared/balance.ts'
import {ludziNa, NA_PRZYSTANI, type StatekType, statekType} from '../src/shared/catalog/statki.ts'
import {jakoPojazd, vehicle, VEHICLE_LIST} from '../src/shared/catalog/vehicles.ts'
import {consistOf} from '../src/shared/consist.ts'
import {DX, DY} from '../src/shared/geo.ts'
import type {Szkic} from '../src/shared/protocol.ts'
import {isWater} from '../src/shared/worldgen.ts'
import {cenaPojazdu} from '../src/shared/zajezdnie.ts'
import {Store} from '../src/server/store.ts'
import {raise, TestGame} from './pomoc.ts'
import {linia, statek, zapytaj, zatrudnij} from './promy-pomoc.ts'

const DALEKO = 100

interface Linia {
  price: number
  /** Minut pełnych kursów, zanim odda swoją cenę */
  zwrot: number
}

const zwrot = (price: number, utarg: number, sekund: number): Linia => ({
  price,
  zwrot: (price * sekund) / 60 / (utarg * (1 - DRIVER_SHARE))
})

function sklad(cars: readonly string[], layer: 'rail' | 'tram'): Linia {
  const c = consistOf(
    cars.map(type => ({type})),
    layer
  )
  const price = cars.reduce((suma, id) => suma + vehicle(id).price, 0)
  const sekund = DALEKO / c.speed + c.speed / 1.5 + 1.8 + (2 * c.seats) / (c.doors * BOARD_RATE)
  return zwrot(price, c.seats * fare(DALEKO, c.comfort), sekund)
}

function prom(t: StatekType): Linia {
  const c = consistOf([{type: jakoPojazd(t.id)}], 'woda')
  const aut = Math.max(0, (t.auta ?? 0) - 1)
  const postoj = Math.max((2 * c.seats) / (c.doors * BOARD_RATE), aut ? (2 * aut) / Math.max(1.6, t.auta! / 7) : 0)
  // Woda nie idzie prosto, a dobijanie i odbijanie trwa dłużej niż hamowanie pociągu
  const sekund = (DALEKO * 1.12) / t.speed + 10 + (t.auta ? 3.2 : 1.8) + postoj
  return zwrot(t.price, c.seats * fare(DALEKO, t.komfort ?? 1.3) + aut * cenaWozu(DALEKO), sekund)
}

const wagony = VEHICLE_LIST.filter(v => v.class === 'wagon')
const pociagi = VEHICLE_LIST.flatMap(v =>
  v.class === 'zespol'
    ? [sklad([v.id], 'rail')]
    : v.class === 'lokomotywa'
      ? wagony.filter(w => w.level <= v.level).map(w => sklad([v.id, ...Array.from({length: v.pull}, () => w.id)], 'rail'))
      : []
)
const podobne = (price: number): Linia[] => pociagi.filter(p => p.price > price * 0.6 && p.price < price * 1.6)

describe('zarobek promów', () => {
  it('żaden nie zwraca się szybciej niż najlepszy pociąg za podobne pieniądze', () => {
    let porownane = 0
    for (const t of NA_PRZYSTANI) {
      const kolej = podobne(t.price)
      if (!kolej.length) continue
      porownane++
      expect(prom(t).zwrot, t.id).toBeGreaterThan(Math.min(...kolej.map(p => p.zwrot)))
    }
    expect(porownane).toBeGreaterThan(12)
  })

  it('każdy oddaje swoją cenę w rozsądnym czasie, a tańszy szybciej niż drogi', () => {
    for (const t of NA_PRZYSTANI) {
      const {zwrot} = prom(t)
      expect(zwrot, t.id).toBeGreaterThan(8)
      expect(zwrot, t.id).toBeLessThan(t.price < 50_000 ? 50 : t.price < 500_000 ? 90 : 180)
    }
  })

  it('na promie samochodowym więcej zostawiają auta niż piesi', () => {
    const t = statekType('prom')
    expect((t.auta! - 1) * cenaWozu(DALEKO)).toBeGreaterThan(ludziNa(t) * fare(DALEKO, t.komfort ?? 1.3))
  })
})

describe('prom kupiony na przystani', () => {
  it('kosztuje więcej o dowóz i staje przy pomoście gotowy do kursu', () => {
    const {g, p, stacje} = linia(new TestGame(new Store(':memory:'), 5), 2, {seed: 5})
    const [a, b] = stacje as [(typeof stacje)[0], (typeof stacje)[0]]
    const {price} = statekType('tramwaj-wodny')
    const kup = {t: 'kup-statek', type: 'tramwaj-wodny', color: '', name: 'Fala', station: a.id} as const
    g.put(p, a.x + DX[a.side] * 40, a.y + DY[a.side] * 40)
    expect(g.refusal(p, kup)).toBe('Podejdź do przystani')
    g.put(p, a.x + DX[a.side], a.y + DY[a.side])
    expect(g.refusal(p, {...kup, type: 'tratwa'})).toBe('Tego tu nie budują')
    expect(g.refusal(p, {...kup, station: 999_999})).toBe('Tej przystani już nie ma')
    const kasa = p.money
    const {id} = g.do(p, kup)
    expect(kasa - p.money).toBe(cenaPojazdu({class: 'statek', price}, false))
    expect(kasa - p.money).toBeGreaterThan(price)
    const s = g.world.statki.get(id!)!
    const linie = zatrudnij(g, p, s, [a, b])
    // Trasa na mapę nie przecina lądu
    const spis = zapytaj(g, () => {
      const [t] = g.do(p, {t: 'trasy', trains: [linie]}).trasy!
      return {t, ...(t ? {} : {pending: true as const})}
    })
    expect(spis.t!.trasy).toHaveLength(1)
    const [{xy: trasa}] = spis.t!.trasy as [Szkic]
    expect(trasa.length).toBeGreaterThanOrEqual(4)
    for (let i = 0; i < trasa.length; i += 2) expect(isWater(g.world.kind(trasa[i]!, trasa[i + 1]!))).toBe(true)
    expect(g.run(300, () => s.kurs!.motion.v > 0)).toBe(true)
  })
})

describe('towar na przystani', () => {
  it('fabryka bez torów w pobliżu wystawia go na nabrzeże, a barka go zabiera', () => {
    const {g, p, stacje} = linia(new TestGame(new Store(':memory:'), 5), 2, {seed: 5})
    const [a, b] = stacje as [(typeof stacje)[0], (typeof stacje)[0]]
    g.put(p, a.x + DX[a.side], a.y + DY[a.side])
    const pierogarnia = raise(g, p, 'pierogarnia', a)
    zasiegNaTragarzy(g.game)
    expect(rampyZ(g.game, pierogarnia).map(w => w.s)).toEqual([a])
    a.cargo.pierogi = 60
    b.town ??= [...g.world.towns.keys()][0]!
    const kuter = statek(g, p, 'kuter', a)
    zatrudnij(g, p, kuter, [a, b])
    expect(g.run(300, () => (kuter.kurs!.cars[0]!.load?.amount ?? 0) > 20)).toBe(true)
    expect(g.run(600, () => kuter.kurs!.earned > 0)).toBe(true)
  })
})

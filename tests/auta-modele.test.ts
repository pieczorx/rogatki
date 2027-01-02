import {describe, expect, it} from 'vitest'
import {
  autoModel,
  autoModelFar,
  autoModelMid,
  autoOff,
  lampyStop,
  maSkrzydla,
  PROJEKTY,
  seatSpot,
  wheelModel,
  wheelSpots
} from '../src/client/render/auta/index.ts'
import {sizeOf, tylne} from '../src/client/render/auta/flota.ts'
import type {Shape} from '../src/client/render/kit.ts'
import {AUTO_LIST, type AutoBody, autoType} from '../src/shared/catalog/auta.ts'
import {ROADS} from '../src/shared/drogi.ts'
import {AUTO_LONG, PERSON_TALL} from '../src/shared/skala.ts'

const triangles = (s: Shape): number => s.vertices / 3
function size(s: Shape): {long: number; wide: number; tall: number; low: number} {
  const [low, high] = [
    [Infinity, Infinity, Infinity],
    [-Infinity, -Infinity, -Infinity]
  ] as [number[], number[]]
  s.position.forEach((v, i) => {
    low[i % 3] = Math.min(low[i % 3]!, v)
    high[i % 3] = Math.max(high[i % 3]!, v)
  })
  return {long: high[0]! - low[0]!, wide: high[2]! - low[2]!, tall: high[1]!, low: low[1]!}
}

/** Długość i wysokość każdej klasy, razem ze zderzakami i tym, co stoi na dachu */
const CLASS: Record<AutoBody, readonly [long: readonly [number, number], tall: readonly [number, number]]> = {
  maluch: [
    [0.36, 0.46],
    [0.2, 0.33]
  ],
  kompakt: [
    [0.5, 0.64],
    [0.2, 0.31]
  ],
  sedan: [
    [0.54, 0.8],
    [0.2, 0.3]
  ],
  kombi: [
    [0.6, 0.72],
    [0.22, 0.3]
  ],
  suv: [
    [0.55, 0.74],
    [0.24, 0.39]
  ],
  pickup: [
    [0.55, 0.8],
    [0.26, 0.32]
  ],
  // Lodziarka wozi na dachu loda większego od siebie
  van: [
    [0.53, 0.76],
    [0.26, 0.64]
  ],
  sportowe: [
    [0.57, 0.68],
    [0.18, 0.23]
  ],
  hiper: [
    [0.56, 0.66],
    [0.17, 0.21]
  ],
  kabriolet: [
    [0.3, 0.6],
    [0.18, 0.3]
  ],
  klasyk: [
    [0.52, 0.76],
    [0.2, 0.32]
  ],
  ciezarowka: [
    [0.95, 1.55],
    [0.42, 0.56]
  ],
  kanciak: [
    [0.55, 0.78],
    [0.19, 0.3]
  ],
  maszyna: [
    [0.36, 0.68],
    [0.28, 0.46]
  ],
  limuzyna: [
    [0.95, 1.25],
    [0.2, 0.32]
  ]
}

describe('auta', () => {
  it('katalog jest długi, a nazwy, żarty i numery się nie powtarzają', () => {
    expect(AUTO_LIST.length).toBeGreaterThanOrEqual(45)
    for (const pick of ['id', 'name', 'joke'] as const) expect(new Set(AUTO_LIST.map(a => a[pick])).size).toBe(AUTO_LIST.length)
    for (const id of ['maluch', 'radiowoz', 'kurier']) expect(AUTO_LIST.some(a => a.id === id)).toBe(true)
    for (const fuel of ['benzyna', 'prad', 'wodor']) expect(AUTO_LIST.filter(a => a.fuel === fuel).length).toBeGreaterThanOrEqual(3)
  })

  it('ceny rosną długo i bez przepaści, a poziom razem z nimi', () => {
    const shop = AUTO_LIST.filter(a => a.price !== null).sort((a, b) => a.price! - b.price!)
    expect(shop[0]!.id).toBe('maluch')
    shop.forEach((a, i) => {
      if (!i) return
      const before = shop[i - 1]!
      expect(a.price! / before.price!, a.name).toBeLessThan(2)
      expect(a.level, a.name).toBeGreaterThanOrEqual(before.level)
    })
    expect(shop.at(-1)!.level).toBeLessThanOrEqual(30)
  })

  it('auto jedzie wolniej niż szybki pociąg, a najlepsze ledwo przekracza limit autostrady', () => {
    const fastest = Math.max(...ROADS.map(r => r.limit))
    for (const a of AUTO_LIST) {
      if (a.price === null) continue
      expect(a.speed, a.name).toBeGreaterThanOrEqual(5)
      expect(a.speed, a.name).toBeLessThanOrEqual(fastest + 1)
      expect(a.range, a.name).toBeGreaterThanOrEqual(2000)
      expect(a.range, a.name).toBeLessThanOrEqual(6000)
      expect(a.colors.length, a.name).toBeGreaterThanOrEqual(3)
      expect(a.colors.length, a.name).toBeLessThanOrEqual(6)
      expect(a.seats * a.trunk, a.name).toBeGreaterThan(0)
    }
  })

  it.each(AUTO_LIST.map(a => [a.id, a] as const))('%s ma porządny model w swojej klasie wielkości', (id, a) => {
    for (const color of a.colors) {
      for (const [make, budget] of [
        [autoModel, 2200],
        [autoModelMid, 1700],
        [autoModelFar, 220]
      ] as const) {
        const s = make(id, color)
        expect(triangles(s)).toBeLessThanOrEqual(budget)
        for (const list of [s.position, s.normal, s.color]) {
          expect(list.length).toBe(s.vertices * 3)
          expect(list.every(Number.isFinite)).toBe(true)
        }
        expect(s.fx.length).toBe(s.vertices * 4)
        for (let i = 0; i < s.normal.length; i += 9)
          expect(Math.hypot(s.normal[i]!, s.normal[i + 1]!, s.normal[i + 2]!)).toBeGreaterThan(0.5)
        expect(make(id, color)).toBe(s)
      }
    }
    const s = autoModel(id, a.colors[0]!)
    expect(triangles(s)).toBeGreaterThanOrEqual(850)
    const {long, wide, tall, low} = size(s)
    const [l, t] = CLASS[a.body]
    expect(long).toBeGreaterThanOrEqual(l[0])
    expect(long).toBeLessThanOrEqual(l[1])
    expect(tall).toBeGreaterThanOrEqual(t[0])
    expect(tall).toBeLessThanOrEqual(t[1])
    // Koła dotykają jezdni i nic pod nią nie schodzi
    expect(low).toBeGreaterThanOrEqual(-0.001)
    expect(low).toBeLessThan(0.006)
    // Pas ma 0.29, z lusterkami wolno wystawać; drzwi otwarte do góry są szersze
    expect(wide).toBeLessThanOrEqual(maSkrzydla(id) ? 0.56 : 0.4)
    // W jeździe drzwi są zamknięte i od tej szerokości zależy, gdzie auto się zmieści
    expect(size(autoModel(id, a.colors[0]!, true, false)).wide, 'zamknięte').toBeLessThanOrEqual(0.4)
    expect(sizeOf(id).half, 'zderzak').toBeLessThanOrEqual(0.2)
    // Światła stop świecą na lampach, a nie obok auta
    for (const l of lampyStop(id)) {
      expect(l.z + l.w / 2, 'lampa').toBeLessThanOrEqual(sizeOf(id).half + 0.01)
      expect(Math.abs(l.x - sizeOf(id).back)).toBeLessThan(0.12)
    }
  })

  it.each(AUTO_LIST.map(a => a.id))('%s stoi na kołach, które da się kręcić osobno', id => {
    const color = AUTO_LIST.find(a => a.id === id)!.colors[0]!
    const spots = wheelSpots(id)
    expect(spots.length).toBeGreaterThanOrEqual(4)
    expect(spots.filter(s => s.z > 0).length).toBe(spots.length / 2)
    const wheel = wheelModel(id)
    for (const s of spots) {
      expect(s.y).toBeCloseTo(s.r, 5)
      expect(s.r).toBeGreaterThan(0.025)
      // Traktor, walec i monster stoją na kołach wyższych niż przechodzień do pasa
      expect(s.r).toBeLessThan(['maszyna', 'ciezarowka'].includes(autoType(id).body) ? 0.125 : 0.075)
    }
    // Nadwozie bez kół i koła osobno dają razem to samo auto
    expect(autoModel(id, color, false).vertices + wheel.vertices * spots.length).toBe(autoModel(id, color).vertices)
    const [x, y, z] = seatSpot(id)
    const {long, tall} = size(autoModel(id, color))
    expect(Math.abs(x)).toBeLessThan(long / 2)
    expect(y).toBeGreaterThan(0.13)
    expect(y).toBeLessThan(tall)
    // W Londynie po prawej, w bolidzie pośrodku
    expect(Math.sign(z)).toBe(id === 'londyn' ? 1 : id === 'bolid' ? 0 : -1)
  })

  it('światło stop świeci tylko przy hamowaniu, a przy cofaniu białe', () => {
    expect(tylne(4, 8)).toBe('stop')
    // Auto toczy się bez gazu, jedzie równo albo rusza
    for (const zwalnia of [1.4, 0, -5]) expect(tylne(4, zwalnia)).toBeNull()
    expect(tylne(0, 0)).toBeNull()
    expect(tylne(-1.5, 2)).toBe('cofa')
    expect(tylne(-1.5, -8)).toBe('stop')
  })

  it('zaparkowane auto ma zgaszone światła', () => {
    const lit = autoModel('maluch', '#d8322a')
    const off = autoOff(lit)
    expect(lit.fx.some((v, i) => i % 4 === 0 && v > 127)).toBe(true)
    expect(off.fx.some((v, i) => i % 4 === 0 && v > 127)).toBe(false)
    expect(autoOff(lit)).toBe(off)
  })

  it('zwykłe auto jest dłuższe niż człowiek wysoki, ale sięga mu najwyżej do ramion', () => {
    const {long, tall} = size(autoModel('duzyfiat', '#d3a03a'))
    expect(long).toBeCloseTo(AUTO_LONG, 1)
    expect(tall).toBeLessThan(PERSON_TALL * 0.8)
  })

  it('każdy projekt da się gdzieś kupić albo spotkać', () => {
    const ids = new Set(AUTO_LIST.map(a => a.id))
    expect(Object.keys(PROJEKTY).filter(id => !ids.has(id))).toEqual([])
  })
})

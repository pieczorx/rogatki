import {describe, expect, it} from 'vitest'
import {fare} from '../src/shared/balance.ts'
import type {Vehicle, VehicleClass} from '../src/shared/catalog/types.ts'
import {VEHICLE_LIST} from '../src/shared/catalog/vehicles.ts'
import {cenaPojazdu} from '../src/shared/zajezdnie.ts'

const naSprzedaz = (c: VehicleClass): Vehicle[] => VEHICLE_LIST.filter(v => v.class === c && v.price > 0 && v.seats > 0)
const pociagi = naSprzedaz('zespol')
/** Tyle pól ma zwykła linia, a tyle sekund trwa jeden postój */
const LINIA = 40
const POSTOJ = 14
/** Złotych na minutę z pełnym pojazdem. Na ulicy nikt nie jedzie szybciej, niż pozwala asfalt. */
const zarobek = (v: Vehicle, most = Infinity): number =>
  (v.seats * fare(LINIA, v.comfort) * 60) / (LINIA / Math.min(v.speed, most) + POSTOJ)
const zwrot = (v: Vehicle, most?: number): number => v.price / zarobek(v, most)
const srodek = (list: number[]): number => list.toSorted((a, b) => a - b)[list.length >> 1]!
/** Zwrot typowego pociągu, który ma się na tym samym etapie gry */
const zwrotKolei = (level: number): number => srodek(pociagi.filter(p => Math.abs(p.level - level) <= 2).map(p => zwrot(p)))

describe('ceny taboru', () => {
  it('żaden tramwaj nie kosztuje więcej niż pociąg, który jest pod każdym względem co najmniej tak samo dobry', () => {
    const drogie = naSprzedaz('tramwaj').flatMap(t => {
      const lepszy = pociagi.find(p => p.seats >= t.seats && p.speed >= t.speed && p.comfort >= t.comfort - 1e-9 && p.price <= t.price)
      return lepszy ? [`${t.id} ${t.price} > ${lepszy.id} ${lepszy.price}`] : []
    })
    expect(drogie).toEqual([])
  })

  it('tramwaj zwraca się nie później niż pociąg z tego samego etapu gry', () => {
    const wolne = naSprzedaz('tramwaj').filter(t => t.level <= 19 && zwrot(t) > zwrotKolei(t.level) * 1.05)
    expect(wolne.map(t => `${t.id} ${zwrot(t).toFixed(1)} > ${zwrotKolei(t.level).toFixed(1)}`)).toEqual([])
  })

  it('autobus nie przebija kolei: na każdym etapie najlepszy zarabia mniej niż najlepszy pociąg', () => {
    for (let level = 2; level <= 25; level++) {
      const naj = (c: VehicleClass, most?: number): number =>
        Math.max(
          ...naSprzedaz(c)
            .filter(v => v.level <= level)
            .map(v => zarobek(v, most))
        )
      expect(Math.max(naj('autobus', 7), naj('trolejbus', 7)) / naj('zespol'), `poziom ${level}`).toBeLessThan(0.9)
    }
  })

  it('na pierwszy autobus stać po kilku minutach gry, a w zajezdni kosztuje mniej niż na przystanku', () => {
    const pierwszy = naSprzedaz('autobus').toSorted((a, b) => a.price - b.price)[0]!
    expect(pierwszy.level).toBe(1)
    expect(cenaPojazdu(pierwszy, false)).toBeLessThan(500)
    for (const v of [...naSprzedaz('autobus'), ...naSprzedaz('trolejbus'), ...naSprzedaz('tramwaj')])
      expect(cenaPojazdu(v, true)).toBeLessThan(cenaPojazdu(v, false))
  })
})

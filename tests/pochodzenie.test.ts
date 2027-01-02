import {describe, expect, it} from 'vitest'
import {BIOME, BIOME_IDS, BIOMES} from '../src/shared/biomy.ts'
import {BUILDING_LIST} from '../src/shared/catalog/buildings.ts'
import {GOODS, type Goods} from '../src/shared/catalog/types.ts'
import {homeOf, isRegional} from '../src/shared/handel.ts'
import {say} from '../src/shared/i18n/tlumacz.ts'
import {pochodzenie, POZNASZ} from '../src/shared/pochodzenie.ts'
import {NIE_Z_HURTOWNI} from '../src/shared/surowce.ts'
import {VILLAGE_SHOP_TYPES} from '../src/shared/worldgen.ts'

const WSZYSTKIE = Object.keys(GOODS) as Goods[]

describe('skąd jest towar', () => {
  it('o każdym towarze mówi, skąd się bierze, czy da się go kupić i czy da się go zamówić', () => {
    for (const g of WSZYSTKIE) {
      const p = pochodzenie(g)
      for (const zdanie of [p.skad, p.kupisz, p.zamowisz]) expect(say(zdanie), g).toMatch(/^\p{Lu}.+\.$/u)
      // Każdy towar skądś jest: z krainy albo z budynku, który da się postawić
      expect(!!p.kraina || !!p.budynek, g).toBe(true)
    }
  })

  it('towar krainy prowadzi do właściwej krainy i mówi, po czym ją poznać', () => {
    for (const g of WSZYSTKIE.filter(isRegional)) {
      const p = pochodzenie(g)
      expect(p.kraina).toBe(homeOf(g))
      expect(say(p.skad)).toContain(BIOMES[homeOf(g)])
      expect(p.poznasz).toBe(POZNASZ[homeOf(g)])
      // Kram stoi w tamtejszych wsiach od początku świata, więc rada nie wysyła po nic
      expect(VILLAGE_SHOP_TYPES).toContain('kram')
    }
    expect(new Set(BIOME_IDS.map(id => say(POZNASZ[id]))).size).toBe(BIOME_IDS.length)
  })

  it('łańcuch zakładów kończy się na złożu, na morzu albo w krainie', () => {
    const koniec = (g: Goods, glebia = 0): boolean => {
      expect(glebia, g).toBeLessThan(6)
      const {potrzeba} = pochodzenie(g)
      return potrzeba.every(z => koniec(z, glebia + 1))
    }
    for (const g of WSZYSTKIE) expect(koniec(g)).toBe(true)
    expect(pochodzenie('deski').potrzeba).toEqual(['drewno'])
    expect(pochodzenie('stal').potrzeba).toEqual(['wegiel', 'ruda'])
  })

  it('ropy i paliwa nie każe zamawiać, a reszty tylko wtedy, gdy zużywa ją jakiś zakład', () => {
    const zuzywane = new Set(BUILDING_LIST.flatMap(b => b.needs ?? []))
    for (const g of WSZYSTKIE)
      expect(say(pochodzenie(g).zamowisz).startsWith('Da się zamówić'), g).toBe(
        zuzywane.has(g) && !NIE_Z_HURTOWNI.has(g) && !isRegional(g)
      )
  })

  it('zboża każe szukać tam, gdzie świat naprawdę sieje pola', () => {
    const rada = say(pochodzenie('zboze').poznasz!)
    for (const id of BIOME_IDS) expect(rada.includes(BIOMES[id]), id).toBe(BIOME[id].relief.field < 1)
  })
})

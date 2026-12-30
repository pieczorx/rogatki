import {afterEach, describe, expect, it} from 'vitest'
import {ui} from '../src/client/state.ts'
import {kursy, rada, stanDostawy, sztuk, zegarem} from '../src/client/ui/dostawy.ts'
import {zl} from '../src/client/ui/slowa.ts'
import {GOODS, type Goods} from '../src/shared/catalog/types.ts'
import type {PozycjaWyceny, WycenaBudowy} from '../src/shared/surowce.ts'

const zwykle = (t: string): string => t.replaceAll('\u00a0', ' ')
const wycena = (...pozycje: PozycjaWyceny[]): WycenaBudowy => ({
  pozycje,
  koszt: pozycje.reduce((sum, p) => sum + p.towar + p.dostawa, 0),
  czas: 60_000
})
const zPlacu: PozycjaWyceny = {
  goods: 'cegly',
  n: 60,
  skad: {magazyn: 7},
  towar: 0,
  dostawa: 96,
  czas: 24_000,
  nazwa: 'Kozia Wólka',
  typ: 'plac-skladowy'
}
const hurt = (goods: Goods, n: number, towar: number): PozycjaWyceny => ({
  goods,
  n,
  skad: {hurtownia: true},
  towar,
  dostawa: 100,
  czas: 70_000
})

afterEach(() => {
  ui.me = null
})

describe('dostawa w słowach', () => {
  it('mówi, co, skąd, za ile i na kiedy', () => {
    const [plac] = kursy(wycena(zPlacu))
    expect(zwykle(plac!.zdanie)).toBe('60 cegieł z placu za płotem (Kozia Wólka), 96 zł, 24 s')
    expect(plac!.hurt).toBe(false)
  })

  it('to, co jedzie z jednego miejsca, jest jednym zdaniem', () => {
    const wszystko = kursy(wycena(zPlacu, hurt('cegly', 20, 1000), hurt('stal', 1, 400)))
    expect(wszystko).toHaveLength(2)
    expect(zwykle(wszystko[1]!.zdanie)).toBe(zwykle(`20 cegieł i 1 belka stali z hurtowni, ${zl(1600)}, 1 min 10 s`))
    expect(wszystko[1]!.hurt).toBe(true)
  })

  it('to, co leży pod ręką, nie ma ani ceny, ani czasu', () => {
    const [k] = kursy(wycena({...zPlacu, skad: {podreczny: true}, dostawa: 0, czas: 0}))
    expect(k!.zdanie).toBe('60 cegieł z podręcznego składu, od ręki')
  })

  it('radzi postawić magazyn tylko wtedy, gdy coś jedzie z hurtowni', () => {
    expect(rada(wycena(zPlacu))).toBeNull()
    expect(rada(wycena(hurt('cegly', 10, 400)))).toMatch(/^Hurtownia liczy sobie/)
  })

  it('każdy towar ma swoje słowo, a nie samą liczbę', () => {
    for (const goods of Object.keys(GOODS) as Goods[]) expect(sztuk(goods, 5), goods).toMatch(/^5 \p{L}{2,}/u)
    expect(sztuk('cegly', 1)).toBe('1 cegła')
    expect(sztuk('cegly', 22)).toBe('22 cegły')
  })

  it('zegar nie schodzi poniżej zera i nie łamie się w pół', () => {
    expect(zegarem(-5000)).toBe('0\u00a0s')
    expect(zegarem(59_001)).toBe('1\u00a0min')
    expect(zegarem(70_000)).toBe('1\u00a0min\u00a010\u00a0s')
  })

  it('o ciężarówce w drodze mówi, ile jej zostało', () => {
    const d = {goods: 'stal', n: 40, skad: {hurtownia: true}, x: 0, y: 0, wyjazd: 0, przyjazd: 30_000, koszt: 9} as const
    expect(zwykle(stanDostawy(d, 18_000))).toBe('40 belek stali: jedzie, jeszcze 12 s')
    expect(stanDostawy(d, 30_000)).toBe('40 belek stali: na miejscu')
  })
})

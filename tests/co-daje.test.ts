import {describe, expect, it} from 'vitest'
import {BUILDING_LIST, buildingType} from '../src/shared/catalog/buildings.ts'
import {coDaje, podnosiCzynsz, zasiegOf} from '../src/shared/co-daje.ts'
import {APPEAL_REACH, appealOf, fullIncome, wOkolicy} from '../src/shared/czynsz.ts'
import {tileOf} from '../src/shared/geo.ts'
import {say} from '../src/shared/i18n/tlumacz.ts'
import {gdzieIndziej} from '../src/shared/miasta.ts'
import {plotsUnder} from '../src/shared/ziemia.ts'
import {OCHRONA} from '../src/shared/zywioly.ts'

describe('co daje budynek', () => {
  it('o każdym budynku z katalogu mówi, czy zarabia i kto płaci', () => {
    for (const b of BUILDING_LIST) {
      const c = coDaje(b.id)
      expect(say(c.placi), b.id).toMatch(/^\p{Lu}.+\.$/u)
      // Pieniądze same przychodzą tylko z czynszu i z dystrybutora
      expect(c.plakietka === 'zarabia', b.id).toBe(fullIncome(b) > 0 || !!b.fuel)
      if (b.makes && !fullIncome(b)) expect(c.plakietka, b.id).toBe('towar')
    }
  })

  it('tylko te budynki stoją dla ozdoby: nowy bez żadnego działania ma tu trafić świadomie', () => {
    expect(
      BUILDING_LIST.filter(b => coDaje(b.id).ozdoba)
        .map(b => b.id)
        .toSorted()
    ).toEqual(['kompresor', 'myjnia-zetony', 'pylon', 'wiata-1', 'wiata-2', 'wiata-3', 'wiata-chmura', 'wiata-solarna'])
  })

  it('zna każdy skutek z katalogu i podaje ten sam zasięg, którego pilnuje serwer', () => {
    for (const b of BUILDING_LIST) {
      const {skutki} = coDaje(b.id)
      if (b.effect) expect(skutki[0]!.id, b.id).toBe(b.effect.kind)
      if (b.effect && skutki[0]!.zasieg) expect(skutki[0]!.zasieg.r, b.id).toBe(b.effect.reach)
      expect(
        skutki.some(s => s.id === 'czynsz'),
        b.id
      ).toBe(!!b.mood || b.group === 'sklep' || b.shelf === 'handel' || b.group === 'cud')
    }
    for (const [id, o] of Object.entries(OCHRONA)) if (o.co === 'budynek') expect(coDaje(id).skutki.find(s => s.id === 'pogoda')?.zasieg?.r).toBe(o.r)
    expect(zasiegOf('park')).toEqual({r: APPEAL_REACH, na: 'domy'})
    expect(zasiegOf('pylon')).toBeUndefined()
  })

  it('liczy podwyżkę czynszu tak jak serwer: park przy ścianie daje tyle, ile obiecuje', () => {
    const dom = {mood: 0, park: false, sklep: false, stacja: false, cud: false}
    wOkolicy(dom, buildingType('park'), 0)
    expect(Math.round((appealOf(dom) - 1) * 100)).toBe(podnosiCzynsz(buildingType('park')))
    wOkolicy(dom, buildingType('sklepik'), APPEAL_REACH + 1)
    expect(dom.sklep).toBe(false)
    wOkolicy(dom, buildingType('sklepik'), APPEAL_REACH)
    expect(dom.sklep).toBe(true)
  })
})

describe('ile się odsunąć, żeby budynek należał gdzie indziej', () => {
  // Miejscowość 3 na 3 działki, czyli pola od 0 do 11
  const miasto = (plot: number): number | undefined => {
    const {x, y} = tileOf(plot)
    return x >= 0 && x < 3 && y >= 0 && y < 3 ? 7 : undefined
  }
  const dom =
    (x: number, y: number) =>
    (dx: number, dy: number): number[] =>
      plotsUnder({type: 'dom', x: x + dx, y: y + dy, turn: 0})

  it('z rynku mówi, gdzie zaczyna się pustkowie, w najbliższą stronę', () => {
    // Dwie działki za granicą dom jeszcze należy do miejscowości, a trzecia zaczyna się na polu 20
    expect(gdzieIndziej(miasto, dom(10, 5))).toEqual({pol: 10, wiatr: 2, town: null})
  })

  it('z pustkowia mówi, do której miejscowości dołączy i jak daleko', () => {
    expect(gdzieIndziej(miasto, dom(25, 5))).toEqual({pol: 6, wiatr: 6, town: 7})
    expect(gdzieIndziej(miasto, dom(200, 5))).toBeNull()
  })

  it('nie radzi wejść do wody', () => {
    const woda = (dx: number): boolean => dx <= 0
    expect(gdzieIndziej(miasto, dom(10, 5), woda)).toMatchObject({wiatr: 0, town: null})
  })
})

import {describe, expect, it} from 'vitest'
import {BILET_OD, DLA_WSZYSTKICH, naBilet, type Polka, Z_BILETEM} from '../src/shared/bilet.ts'
import {AUTO_LIST} from '../src/shared/catalog/auta.ts'
import {BUILDING_LIST} from '../src/shared/catalog/buildings.ts'
import {BRIDGE_LIST} from '../src/shared/catalog/mosty.ts'
import {STATEK_LIST} from '../src/shared/catalog/statki.ts'
import {VEHICLE_LIST} from '../src/shared/catalog/vehicles.ts'
import {WERSJE} from '../src/shared/nowosci/index.ts'

const KATALOG: Record<Polka, readonly {id: string; level: number}[]> = {
  budynek: BUILDING_LIST,
  pojazd: VEHICLE_LIST.filter(v => v.class !== 'statek'),
  auto: AUTO_LIST,
  statek: STATEK_LIST,
  most: BRIDGE_LIST
}
const POLKI = Object.keys(KATALOG) as Polka[]

const numer = (id: string): number[] => id.split('.').map(Number)

describe('bilet miesięczny', () => {
  it.each(POLKI)('każda rzecz od progu ma decyzję: na bilet albo dla wszystkich (%s)', polka => {
    const bez = KATALOG[polka].filter(r => r.level >= BILET_OD && !Z_BILETEM[polka].has(r.id) && !DLA_WSZYSTKICH[polka].has(r.id))
    expect(
      bez.map(r => r.id),
      'Zdecyduj i dopisz w src/shared/bilet.ts, zasady są w docs/BILET.md'
    ).toEqual([])
  })

  it.each(POLKI)('listy nie mają literówek ani rzeczy poniżej progu (%s)', polka => {
    const poziom = new Map(KATALOG[polka].map(r => [r.id, r.level]))
    for (const id of [...Z_BILETEM[polka], ...DLA_WSZYSTKICH[polka]]) expect(poziom.get(id), id).toBeGreaterThanOrEqual(BILET_OD)
    expect([...Z_BILETEM[polka]].filter(id => DLA_WSZYSTKICH[polka].has(id))).toEqual([])
  })

  it('bilet obejmuje najwyżej co dziesiątą rzecz, a wysokie poziomy dają coś też bez niego', () => {
    const wszystkie = POLKI.flatMap(polka => KATALOG[polka].map(r => ({level: r.level, platne: naBilet(polka, r.id)})))
    expect(wszystkie.filter(r => r.platne).length / wszystkie.length).toBeLessThan(0.1)
    for (let n = BILET_OD; n <= 30; n++) expect(wszystkie.filter(r => r.level === n && !r.platne).length, `poziom ${n}`).toBeGreaterThan(0)
  })

  it('statek na linii to ta sama rzecz co w stoczni', () => {
    expect(naBilet('pojazd', 'statek:wycieczkowiec')).toBe(true)
    expect(naBilet('pojazd', 'statek:prom-morski')).toBe(false)
  })

  it('każda nowa rzecz od wersji 0.11 mówi, czy jest na bilet', () => {
    const od011 = WERSJE.filter(w => numer(w.id)[0]! > 0 || numer(w.id)[1]! >= 11)
    const bez = od011.flatMap(w => w.nowosci.filter(n => n.rodzaj === 'nowe' && !n.bilet).map(n => `${w.id}: ${n.id}`))
    expect(bez, 'Dopisz `bilet` we wpisie, zasady są w docs/BILET.md').toEqual([])
  })
})

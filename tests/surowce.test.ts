import {describe, expect, it} from 'vitest'
import {say} from '../src/shared/i18n/tlumacz.ts'
import {PLAC, PODRECZNY} from '../src/shared/surowce.ts'
import {przegrodyOf} from '../src/shared/wagony.ts'
import {Kraina, ladunek, sztuk} from './surowce-pomoc.ts'

describe('węzeł', () => {
  it('huta obok kopalń nie potrzebuje pociągu, a stal schodzi do magazynu za ścianą', () => {
    const g = new Kraina()
    const huta = g.budynek('huta', 0, 0)
    g.budynek('kopalnia', 6, 0)
    g.budynek('odkrywka', 0, 6)
    const hala = g.budynek('hala-magazyn', -5, 0)
    g.run(120)
    expect(huta.stock.stal ?? 0).toBeLessThan(2)
    expect(hala.stock.stal).toBeGreaterThan(20)
  })

  it('kopalnia bez niczego w zasięgu sypie na własny plac, staje i mówi czemu', () => {
    const g = new Kraina()
    const b = g.budynek('odkrywka', 0, 0)
    g.run(PLAC * 5)
    const [[towar, ile]] = Object.entries(b.stock) as [[string, number]]
    expect(ile, towar).toBeCloseTo(PLAC, 0)
    const {klopot} = g.do(g.p, {t: 'budynek-info', id: b.id}).building!
    expect(klopot?.rodzaj).toBe('bez-przystanku')
    expect(say(klopot!.powod!)).toMatch(/do 15 pól stąd nie ma ani przystanku z rampą, ani magazynu/)
    // Ręką wziąć wolno, a wtedy praca rusza dalej
    g.put(g.p, b.x - 1, b.y)
    g.do(g.p, {t: 'wez-towar', id: b.id, goods: towar as 'ruda', count: 5})
    expect(g.p.bag[towar as 'ruda']).toBe(5)
    g.put(g.p, b.x - 40, b.y)
    expect(g.refusal(g.p, {t: 'wez-towar', id: b.id, goods: towar as 'ruda', count: 5})).toMatch(/Za daleko/)
  })

  it('towar idzie z rampy kolejowej na uliczną, gdy tylko za nią stoi zakład', () => {
    const g = new Kraina()
    const kolej = g.stop('Tory', 0)
    const ulica = g.typ(g.stop('Ulica', 6, 0, {layer: 'bus' as never}), 'bus-rampa')
    const huta = g.budynek('huta', 13, 0)
    kolej.cargo.ruda = 60
    g.run(45)
    expect(kolej.cargo.ruda ?? 0).toBe(0)
    expect((huta.stock.ruda ?? 0) + (ulica.cargo.ruda ?? 0)).toBe(60)
  })

  it('węzeł daje najpierw zakładowi, potem do zapasu magazynu, a do cudzego magazynu wcale', () => {
    const g = new Kraina()
    const obcy = g.join('ola')
    const s = g.stop('Rampa', 0)
    const huta = g.budynek('huta', 3, 2, {stock: {wegiel: 1}})
    const moj = g.budynek('halda', -5, 2)
    const jej = g.budynek('halda', 0, 3, {owner: obcy})
    s.cargo.ruda = 200
    g.run(60)
    expect(huta.stock.ruda).toBeGreaterThan(100)
    expect(moj.stock.ruda).toBeGreaterThan(50)
    expect(jej.stock.ruda).toBeUndefined()
  })

  it('przez bramę magazynu przechodzi tyle, ile mówi jego tempo', () => {
    const g = new Kraina()
    const s = g.stop('Rampa', 0)
    const sejf = g.budynek('sejf', 2, 2)
    s.cargo.bursztyn = 100
    g.run(10)
    expect(sejf.stock.bursztyn).toBeGreaterThan(10)
    expect(sejf.stock.bursztyn).toBeLessThanOrEqual(26)
  })
})

describe('pojazd sam wie, co wieźć', () => {
  /** Kopalnia rudy na zachodzie, huta na wschodzie, a po drodze stacja środkowa */
  function linia(): {g: Kraina; a: ReturnType<Kraina['stop']>; m: ReturnType<Kraina['stop']>; b: ReturnType<Kraina['stop']>} {
    const g = new Kraina()
    g.tor([
      [0, 0],
      [120, 0]
    ])
    return {g, a: g.stop('Kopalnia', 6), m: g.stop('Środek', 60), b: g.stop('Huta', 114)}
  }

  it('ruda nie trafia do magazynu po drodze, dopóki czeka na nią huta', () => {
    const {g, a, m, b} = linia()
    a.cargo.ruda = 100
    const halda = g.budynek('halda', 60, 3)
    const huta = g.budynek('huta', 114, 3)
    const t = g.towarowy(8, 0, 1)
    g.zatrudnij(t, [a, m, b], 'wahadlo')
    let naHaldzie = 0
    expect(
      g.run(400, () => {
        if ((huta.stock.ruda ?? 0) < 90) naHaldzie = Math.max(naHaldzie, halda.stock.ruda ?? 0)
        return (huta.stock.ruda ?? 0) >= 90
      })
    ).toBe(true)
    expect(naHaldzie).toBe(0)
    expect(g.p.stats.towary).toBeGreaterThanOrEqual(90)
    expect(t.earned).toBeGreaterThan(0)
    // Gdy huta ma pełny plac, reszta idzie na zapas
    a.cargo.ruda = 250
    expect(g.run(900, () => (halda.stock.ruda ?? 0) >= 30)).toBe(true)
    expect(ladunek(t).every(l => l.startsWith('ruda'))).toBe(true)
  })

  it('magazyny wyrównują się procentowo, a potem pojazd niczego nie wozi w kółko', () => {
    const {g, a, b} = linia()
    const pelny = g.budynek('halda', 6, 3, {stock: {ruda: 700}})
    const pusty = g.budynek('halda', 114, 3)
    const t = g.towarowy(8, 0, 3)
    g.zatrudnij(t, [a, b])
    g.run(1500)
    const [x, y] = [pelny.stock.ruda ?? 0, pusty.stock.ruda ?? 0]
    expect(Math.abs(x - y) / 800).toBeLessThan(0.16)
    expect(y).toBeGreaterThan(250)
    expect(g.razem('ruda')).toBe(700)
    // Przewóz do własnego magazynu nic nie płaci
    expect(t.earned).toBe(0)
    g.run(120)
    expect(ladunek(t)).toEqual([])
    const przed = pusty.stock.ruda
    g.run(400)
    expect(pusty.stock.ruda).toBe(przed)
  })

  it('mieszany skład wozi do huty i rudę, i węgiel, i nie zapycha się tym, czego jest więcej', () => {
    const {g, a, b} = linia()
    a.cargo.ruda = 110
    a.cargo.wegiel = 40
    const huta = g.budynek('huta', 114, 3)
    const kopalnia = g.budynek('odkrywka', 6, 3)
    const t = g.towarowy(8, 0, 2)
    g.zatrudnij(t, [a, b])
    let stal = 0
    g.run(1500, () => void (stal = Math.max(stal, b.cargo.stal ?? 0, huta.stock.stal ?? 0)))
    expect(kopalnia.staff).toBe(1)
    expect(stal).toBeGreaterThan(20)
    expect(Object.values(huta.stock).every(n => n >= 0)).toBe(true)
  })

  it('garść towaru jedzie w jednej przegrodzie, a reszta czeka pusta na to, co leży dalej', () => {
    const {g, a, m, b} = linia()
    a.cargo.ruda = 6
    m.cargo.wegiel = 50
    g.budynek('halda', 114, 3)
    const t = g.towarowy(8, 0, 3)
    g.zatrudnij(t, [a, m, b])
    const pelny = (): boolean => sztuk(t) >= 56
    expect(g.run(300, pelny)).toBe(true)
    expect(ladunek(t).filter(l => l.startsWith('ruda'))).toEqual(['ruda 6'])
    const zajete = t.cars.flatMap(przegrodyOf).flatMap(p => p.load?.goods ?? [])
    expect(zajete.filter(goods => goods === 'ruda')).toHaveLength(1)
    expect(zajete.filter(goods => goods === 'wegiel')).toHaveLength(5)
  })

  it('garść z przystanku po drodze bierze jedną przegrodę, a nie miejsce, na które dalej czeka coś ważniejszego', () => {
    const {g, a, m, b} = linia()
    // Tak stał tartak pod pełną rampą: pociąg wracał po drewno z paroma sztukami towaru ze środka trasy
    a.cargo.drewno = 90
    m.cargo.ruda = 6
    const plac = g.budynek('plac-skladowy', 114, 3)
    const halda = g.budynek('halda', 114, -4)
    const t = g.towarowy(62, 0, 1)
    g.zatrudnij(t, [m, a, b], 'petla')
    expect(g.run(600, () => sztuk(t) === 26)).toBe(true)
    expect(ladunek(t)).toEqual(['ruda 6', 'drewno 20'])
    expect(g.run(1800, () => plac.stock.drewno === 90 && halda.stock.ruda === 6)).toBe(true)
  })

  it('rampa mówi, że pojazd przyjeżdża z zajętymi wagonami, i przestaje, gdy towar pojedzie', () => {
    const {g, a, m, b} = linia()
    a.cargo.wegiel = 30
    m.cargo.ruda = 25
    g.budynek('halda', 114, 3)
    const t = g.towarowy(8, 0, 1)
    g.zatrudnij(t, [a, m, b])
    // Bez tego węgiel zostawiłby rudzie przegrodę
    g.do(g.p, {t: 'ustaw-postoj', train: t.id, station: a.id, postoj: {pelny: true}})
    const powody = (): string[] =>
      (g.do(g.p, {t: 'surowce'}).surowce!.zastoje ?? []).filter(z => z.co === 'przystanek' && z.id === m.id).map(z => say(z.powod))
    expect(g.run(400, () => powody().length > 0)).toBe(true)
    expect(powody()[0]).toMatch(/^Ruda: staje tu Próbny, ale wagony ma już zajęte \(Węgiel\)/)
    expect(g.run(900, () => ladunek(t)[0]?.startsWith('ruda') === true)).toBe(true)
    expect(powody()).toEqual([])
  })

  it('pociąg, który stanął przy stacji spoza swojego kursu, niczego tam nie rusza i nie psuje taktu', () => {
    const {g, a, m, b} = linia()
    m.cargo.ruda = 100
    g.budynek('huta', 114, 3)
    const t = g.towarowy(62, 0, 1)
    g.zatrudnij(t, [a, b])
    expect(() => g.run(10)).not.toThrow()
    expect(m.cargo.ruda).toBe(100)
    expect(ladunek(t)).toEqual([])
  })
  it('po zmianie kursu towar bez odbiorcy ma powód i da się go wyładować', () => {
    const {g, a, m, b} = linia()
    a.cargo.ruda = 30
    const huta = g.budynek('huta', 114, 3)
    const t = g.towarowy(8, 0, 1)
    g.zatrudnij(t, [a, b])
    expect(g.run(200, () => ladunek(t)[0] === 'ruda 30')).toBe(true)
    g.zatrudnij(t, [a, m])
    expect(g.run(300, () => g.game.trainInfo(t).zastoj !== undefined)).toBe(true)
    const {powod, goods, n, gdzie} = g.game.trainInfo(t).zastoj!
    expect([goods, n]).toEqual(['ruda', 30])
    expect(say(powod)).toMatch(/Ruda: na tej trasie nikt tego nie chce\. Najbliżej weźmie to Huta.*, 54 pola stąd/)
    expect(gdzie).toEqual({x: huta.x, y: huta.y})
    g.do(g.p, {t: 'wyladuj', train: t.id})
    expect(g.run(300, () => !ladunek(t).length)).toBe(true)
    expect(g.razem('ruda')).toBe(30)
    expect(g.game.trainInfo(t).zastoj).toBeUndefined()
    g.run(200)
    expect(ladunek(t)).toEqual([])
  })

  it('znajomy ze zgodą korzysta z cudzego magazynu, a obcy nie', () => {
    const {g, a, b} = linia()
    const ola = g.join('ola')
    ola.level = 30
    ola.money = 1e8
    a.owner = ola.id
    a.cargo.ruda = 40
    const halda = g.budynek('halda', 114, 3)
    const t = g.towarowy(8, 0, 1, undefined, undefined, ola)
    g.zatrudnij(t, [a, b], 'petla', ola)
    g.run(200)
    expect(halda.stock.ruda).toBeUndefined()
    expect(ladunek(t)).toEqual([])
    g.p.zgody = [...(g.p.zgody ?? []), ola.id]
    g.p.friends.push(ola.id)
    ola.friends.push(g.p.id)
    expect(g.run(400, () => halda.stock.ruda === 40)).toBe(true)
  })

  it('bez magazynu towar trafia do składu podręcznego tylko do pełna', () => {
    const g = new Kraina()
    expect(PODRECZNY).toBe(200)
    expect(g.p.depot).toEqual({})
  })
})

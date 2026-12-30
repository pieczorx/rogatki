import {describe, expect, it} from 'vitest'
import {Store} from '../src/server/store.ts'
import {say} from '../src/shared/i18n/tlumacz.ts'
import {HURTOWNIA_DALEKO, PODRECZNY} from '../src/shared/surowce.ts'
import {zHurtowni, zMagazynu} from '../src/shared/zamawianie.ts'
import {Kraina} from './surowce-pomoc.ts'

describe('zamówiona dostawa', () => {
  it('z własnego magazynu kosztuje tyle, co na ekranie, jedzie swoje i rozładowuje się na miejscu', () => {
    const g = new Kraina()
    const {p} = g
    const [a, b] = [g.budynek('hala-magazyn', 0, 0, {stock: {stal: 100}}), g.budynek('hala-magazyn', 60, 0)]
    const {koszt, czas} = zMagazynu(40, 60)
    const kasa = p.money
    expect(g.refusal(p, {t: 'zamow-towar', do: b.id, z: a.id, goods: 'stal', n: 40, price: koszt - 1})).toMatch(/kosztuje teraz/)
    expect(g.refusal(p, {t: 'zamow-towar', do: b.id, z: a.id, goods: 'stal', n: 101, price: 1e6})).toBe('Tyle tam nie leży')
    g.do(p, {t: 'zamow-towar', do: b.id, z: a.id, goods: 'stal', n: 40, price: koszt})
    expect(p.money).toBe(kasa - koszt)
    expect(a.stock.stal).toBe(60)
    const {dostawy, magazyny} = g.do(p, {t: 'surowce'}).surowce!
    expect(dostawy).toMatchObject([{do: b.id, goods: 'stal', n: 40, koszt, skad: {magazyn: a.id}}])
    expect(magazyny.map(m => m.id)).toEqual([a.id, b.id])
    g.run(czas / 1000 - 2)
    expect(b.stock.stal).toBeUndefined()
    g.run(4)
    expect(b.stock.stal).toBe(40)
    expect(g.world.transporty.size).toBe(0)
  })

  it('z hurtowni przeżywa restart, a gdy magazyn w tym czasie zniknie, towar trafia gdzie indziej', () => {
    const store = new Store(':memory:')
    let g = new Kraina(1, store)
    const b = g.budynek('plac-skladowy', 0, 0)
    const inny = g.budynek('plac-skladowy', 40, 0)
    const zamow = {t: 'zamow-towar', do: b.id, z: null, goods: 'deski', n: 80, price: zHurtowni('deski', 80, HURTOWNIA_DALEKO).koszt} as const
    expect(g.refusal(g.p, {...zamow, goods: 'ruda'})).toMatch(/nie przyjmuje/)
    expect(g.refusal(g.p, {...zamow, n: 301, price: 1e9})).toMatch(/jeszcze tylko 300 sztuk/)
    g.do(g.p, zamow)
    expect(g.refusal(g.p, {...zamow, n: 230, price: 1e9})).toMatch(/jeszcze tylko 220 sztuk/)
    g.world.save()
    const {now} = g
    g = new Kraina(1, store)
    g.now = now
    expect(g.world.transporty.size).toBe(1)
    g.world.removeBuilding(g.world.buildings.get(b.id)!)
    g.run(80)
    expect(g.world.transporty.size).toBe(0)
    expect(g.world.buildings.get(inny.id)!.stock.deski).toBe(80)
    expect(g.events('dymek').some(e => say(e[1].text).startsWith('Dostawa nie zastała magazynu'))).toBe(true)
  })

  it('czego nie przyjmie pełny magazyn, to ląduje w składzie podręcznym, a resztę kupuje skup', () => {
    const g = new Kraina()
    const {p} = g
    const b = g.budynek('plac-skladowy', 0, 0)
    g.do(p, {t: 'zamow-towar', do: b.id, z: null, goods: 'cegly', n: 300, price: 1e9})
    b.stock.cegly = 250
    const kasa = p.money
    g.run(80)
    expect(b.stock.cegly).toBe(300)
    expect(p.depot.cegly).toBe(PODRECZNY)
    expect(p.money).toBeGreaterThan(kasa)
  })
})

describe('magazyn', () => {
  it('trzyma limit i zapas, które ustawił właściciel, a cudzych ustawień nie rusza nikt', () => {
    const g = new Kraina()
    const s = g.stop('Rampa', 0)
    const b = g.budynek('halda', 2, 2)
    g.do(g.p, {t: 'ustaw-towar', id: b.id, goods: 'ruda', ustaw: {limit: 50, zapas: 9999}})
    expect(b.ustaw).toEqual({ruda: {limit: 50, zapas: 800}})
    s.cargo.ruda = 100
    g.run(40)
    expect(b.stock.ruda).toBe(50)
    const ola = g.join('ola')
    expect(g.refusal(ola, {t: 'ustaw-towar', id: b.id, goods: 'ruda', ustaw: null})).toBe('To nie twój magazyn')
    expect(g.refusal(g.p, {t: 'ustaw-towar', id: b.id, goods: 'drewno', ustaw: {limit: 1}})).toMatch(/nie przyjmuje/)
    g.do(g.p, {t: 'ustaw-towar', id: b.id, goods: 'ruda', ustaw: null})
    expect(b.ustaw).toBeUndefined()
    g.run(40)
    expect(b.stock.ruda).toBe(100)
  })

  it('zburzony oddaje wszystko, co w nim leżało', () => {
    const g = new Kraina()
    const {p} = g
    const [b, drugi] = [g.budynek('halda', 0, 0, {stock: {ruda: 300, wegiel: 700}}), g.budynek('halda', 30, 0, {stock: {wegiel: 700}})]
    g.put(p, b.x, b.y - 1)
    g.do(p, {t: 'zburz-budynek', id: b.id})
    expect(drugi.stock).toEqual({ruda: 300, wegiel: 800})
    expect(p.depot.wegiel).toBe(PODRECZNY)
    expect(g.events('dymek').some(e => /Towar z rozbiórki: na 400 szt\. nie ma już miejsca/.test(say(e[1].text)))).toBe(true)
  })

  it('z plecaka odkłada się do magazynu, przy którym się stoi, i tak samo się z niego bierze', () => {
    const g = new Kraina()
    const {p} = g
    const b = g.budynek('halda', 0, 0)
    g.put(p, b.x, b.y - 1)
    p.bag = {ruda: 3, drewno: 2}
    g.do(p, {t: 'do-skladu', id: b.id})
    expect([b.stock, p.bag, p.depot]).toEqual([{ruda: 3}, {drewno: 2}, {}])
    g.do(p, {t: 'wez-towar', id: b.id, goods: 'ruda', count: 2})
    expect([b.stock.ruda, p.bag.ruda]).toEqual([1, 2])
    const ola = g.join('ola')
    g.put(ola, b.x, b.y - 1)
    expect(g.refusal(ola, {t: 'wez-towar', id: b.id, goods: 'ruda', count: 1})).toMatch(/cudzy towar/)
  })
})

describe('stare światy', () => {
  it('nadwyżka ze składu przenosi się do Meblościanu, a bez magazynu zostaje, gdzie była', () => {
    const g = new Kraina()
    const {p} = g
    p.depot = {marmur: 900, deski: 150}
    g.run(45)
    expect(p.depot).toEqual({marmur: 900, deski: 150})
    const halda = g.budynek('hala-magazyn', 0, 0)
    const meb = g.budynek('magazyn', 30, 0)
    g.run(45)
    expect(p.depot).toEqual({marmur: PODRECZNY, deski: 150})
    expect((meb.stock.marmur ?? 0) + (halda.stock.marmur ?? 0)).toBe(700)
    expect(meb.stock.marmur).toBeGreaterThanOrEqual(halda.stock.marmur ?? 0)
  })
})

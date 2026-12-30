import {describe, expect, it} from 'vitest'
import {Store} from '../src/server/store.ts'
import type {Player} from '../src/server/types.ts'
import {razem, srednia, zsumuj} from '../src/shared/finanse.ts'
import {say} from '../src/shared/i18n/tlumacz.ts'
import {type Finanse, KATEGORIE, type Kategoria, PAMIEC_KSIEGI} from '../src/shared/surowce.ts'
import {raise, TestGame} from './pomoc.ts'

const ksiega = (g: TestGame, p: Player): Finanse => g.do(p, {t: 'finanse'}).finanse!
const saldo = (f: Finanse): number => razem(f.razem.plus) - razem(f.razem.minus)
const napisy = (g: TestGame, p: Player): string[] =>
  g.sent.flatMap(({to, event}) => (to === `gracz:${p.id}` && event[0] === 'dymek' ? [say(event[1].text)] : []))

/** Wszystko, co ekran wie teraz o pieniądzach i zapasach */
const oSobie = (g: TestGame, p: Player): Record<string, unknown> =>
  Object.assign({}, ...g.sent.flatMap(({to, event}) => (to === `gracz:${p.id}` && event[0] === 'ja' ? [event[1]] : [])))

describe('księga pieniędzy', () => {
  it('każda złotówka, która przybyła albo ubyła, ma swoją kategorię i minutę', () => {
    const g = new TestGame()
    const p = g.join('ala')
    const start = p.money
    g.game.earn(p, 120.4, 'bilety')
    g.game.earn(p, -30, 'kary')
    g.game.charge(p, 55, 'budowa')
    g.game.earn(p, 5)
    const f = ksiega(g, p)
    expect(f.razem).toEqual({plus: {bilety: 120, inne: 5}, minus: {kary: 30, budowa: 55}})
    expect(saldo(f)).toBe(p.money - start)
    expect(f.minuty.at(-1)).toMatchObject({plus: {bilety: 120, inne: 5}, minus: {kary: 30, budowa: 55}})
    // Odmowa niczego nie kosztuje, więc niczego też nie zapisuje
    expect(() => g.game.charge(p, 1e9, 'budowa')).toThrow()
    expect(ksiega(g, p).razem.minus.budowa).toBe(55)
  })

  it('prawdziwe zakupy trafiają do właściwych kategorii', () => {
    const g = new TestGame()
    const p = g.join('ala')
    p.money = 1e6
    p.level = 30
    const home = g.world.towns.get(g.world.spawnTown!)!
    const b = raise(g, p, 'blok', home)
    expect(ksiega(g, p).minuty.length).toBeLessThanOrEqual(1)
    g.do(p, {t: 'zburz-budynek', id: b.id})
    expect(Object.keys(ksiega(g, p).razem.plus)).toContain('budowa')
    expect(ksiega(g, p).razem.plus.inne ?? 0).toBe(0)
  })

  it('pamięta trzy godziny gry, a puste minuty też się liczą', () => {
    const g = new TestGame()
    const p = g.join('ala')
    for (let i = 0; i < PAMIEC_KSIEGI + 20; i++) {
      if (i % 2) g.game.earn(p, 10, 'czynsz')
      g.now += 57_000
      g.run(3)
    }
    const {minuty, razem: suma} = ksiega(g, p)
    expect(minuty).toHaveLength(PAMIEC_KSIEGI)
    expect(minuty.every((m, i) => !i || m.t === minuty[i - 1]!.t + 1)).toBe(true)
    expect(minuty.some(m => !m.plus.czynsz)).toBe(true)
    expect(suma.plus.czynsz).toBeGreaterThan(razem(zsumuj(minuty, 'plus')))
    // Cały gracz zapisuje się co parę sekund, więc trzy godziny nie mogą ważyć więcej niż mapa odkrytego świata
    expect(JSON.stringify(ksiega(g, p)).length).toBeLessThan(12_000)
  })

  it('zarobek pod nieobecność dolicza się do całości, ale nie udaje minuty gry', () => {
    const g = new TestGame()
    const p = g.join('ala')
    g.run(4)
    const minut = p.ksiega!.minuty.length
    g.game.leave(p.id)
    g.now += 600_000
    g.game.earn(p, 500, 'bilety')
    expect(p.ksiega!.razem.plus.bilety).toBe(500)
    expect(p.ksiega!.minuty).toHaveLength(minut)
  })

  it('średnia liczy zwykły zarobek z pełnych minut, bez nagród', () => {
    const minuta = (t: number, plus: Partial<Record<Kategoria, number>>) => ({t, plus, minus: {}})
    const f: Finanse = {
      minuty: [minuta(1, {bilety: 100}), minuta(2, {czynsz: 50, misje: 9000}), minuta(3, {bilety: 1})],
      razem: {plus: {}, minus: {}}
    }
    expect(srednia(f)).toBe(75)
    expect(srednia(undefined)).toBe(0)
    expect(srednia({...f, minuty: f.minuty.slice(2)})).toBe(1)
  })

  it('ekran dostaje średnią i zapasy z magazynów sam, a stara postać zaczyna z pustą księgą', () => {
    const g = new TestGame()
    const p = g.join('ala')
    delete p.ksiega
    expect(ksiega(g, p)).toEqual({minuty: [], razem: {plus: {}, minus: {}}})
    p.level = 30
    const b = raise(g, p, 'plac-skladowy', g.world.towns.get(g.world.spawnTown!)!)
    b.stock = {wegiel: 40, drewno: 7}
    g.game.earn(p, 300, 'bilety')
    g.run(4)
    // Sekunda wypłaty czynszu zależy od numeru gracza, więc czasem i on zdąży wpaść
    const czynsz = ksiega(g, p).razem.plus.czynsz ?? 0
    expect(oSobie(g, p)).toMatchObject({zapasy: {wegiel: 40, drewno: 7}, naMinute: 300 + czynsz})
    const ile = g.sent.length
    g.run(12)
    // Dopóki nic się nie zmienia, nie ma o czym mówić
    expect(g.sent.slice(ile).filter(({event}) => event[0] === 'ja' && 'zapasy' in (event[1] as object)).length).toBeLessThan(2)
  })

  it('przetrwa zapis i wczytanie świata', () => {
    const store = new Store(':memory:')
    const g = new TestGame(store)
    const p = g.join('ala')
    g.game.earn(p, 42, 'sklepy')
    g.world.save()
    const again = new TestGame(store)
    again.now = g.now
    expect(ksiega(again, again.join('ala')).razem.plus.sklepy).toBe(42)
  })

  it('kategorie z umowy wystarczają na wszystko', () => {
    expect(new Set(KATEGORIE).size).toBe(KATEGORIE.length)
  })
})

describe('opłaty za cudze tory', () => {
  it('płacący widzi jeden zbiorczy napis z pociągiem i właścicielem torów', async () => {
    const {zaTory} = await import('../src/server/sim/ksiega.ts')
    const g = new TestGame()
    const [ala, olek] = [g.join('ala'), g.join('olek')]
    const pociag = (id: number, name: string) => ({id, name}) as never
    const za = (): string[] => napisy(g, olek).filter(s => s.includes('za cudze tory'))
    for (let i = 0; i < 20; i++) {
      zaTory(g.game, pociag(1, 'Bursztyn'), olek, ala, 1)
      g.run(1)
    }
    expect(za()).toEqual([])
    g.run(15)
    expect(za()).toHaveLength(1)
    expect(za()[0]).toContain('ala')
    expect(za()[0]).toContain('Bursztyn')
    expect(za()[0]).toMatch(/20/)
    // Drugi napis dopiero po kilku minutach, już z obydwoma pociągami
    zaTory(g.game, pociag(1, 'Bursztyn'), olek, ala, 3)
    zaTory(g.game, pociag(2, 'Mazur'), olek, ala, 4)
    g.run(60)
    expect(za()).toHaveLength(1)
    g.run(190)
    expect(za()).toHaveLength(2)
    expect(za()[1]).toMatch(/7.*Bursztyn i jeszcze 1/)
    expect(napisy(g, ala).some(s => s.includes('cudze tory'))).toBe(false)
  })
})

import {describe, expect, it} from 'vitest'
import type {Station, Train} from '../src/server/types.ts'
import {say} from '../src/shared/i18n/tlumacz.ts'
import {CZEKA_NA_PELNY_MS} from '../src/shared/surowce.ts'
import {Kraina, ladunek as wagony, sztuk} from './surowce-pomoc.ts'

function trasa(wagonow = 1): {g: Kraina; a: Station; m: Station; b: Station; t: Train} {
  const g = new Kraina()
  g.tor([
    [0, 0],
    [120, 0]
  ])
  const [a, m, b] = [g.stop('A', 6), g.stop('M', 60), g.stop('B', 114)]
  return {g, a, m, b, t: g.towarowy(8, 0, wagonow)}
}

describe('ustawienia przystanku w kursie', () => {
  it('wozi tylko wybrane towary i nie zostawia nic tam, gdzie zabroniono', () => {
    const {g, a, m, b, t} = trasa()
    a.cargo.ruda = 90
    a.cargo.wegiel = 30
    const [srodek, koniec] = [g.budynek('halda', 60, 3), g.budynek('halda', 114, 3)]
    g.zatrudnij(t, [a, m, b])
    g.do(g.p, {t: 'ustaw-postoj', train: t.id, station: a.id, postoj: {laduj: ['wegiel']}})
    g.do(g.p, {t: 'ustaw-postoj', train: t.id, station: m.id, postoj: {nieWyladowuj: true}})
    expect(g.run(500, () => (koniec.stock.wegiel ?? 0) === 30)).toBe(true)
    expect(a.cargo.ruda).toBe(90)
    expect(srodek.stock.wegiel).toBeUndefined()
    expect(g.game.trainInfo(t).postoje).toEqual({[a.id]: {laduj: ['wegiel']}, [m.id]: {nieWyladowuj: true}})
    // Brak ustawienia = sam wie
    g.do(g.p, {t: 'ustaw-postoj', train: t.id, station: a.id, postoj: null})
    g.do(g.p, {t: 'ustaw-postoj', train: t.id, station: m.id, postoj: null})
    expect(t.postoje).toBeUndefined()
    expect(g.run(500, () => (a.cargo.ruda ?? 0) < 90)).toBe(true)
    expect(g.refusal(g.p, {t: 'ustaw-postoj', train: t.id, station: 5, postoj: null})).toMatch(/nie ma w kursie/)
  })

  it('zabiera wszystko oprócz tego, co gracz zabronił', () => {
    const {g, a, b, t} = trasa(2)
    Object.assign(a.cargo, {ruda: 60, wegiel: 30})
    const halda = g.budynek('halda', 114, 3)
    g.zatrudnij(t, [a, b])
    g.do(g.p, {t: 'ustaw-postoj', train: t.id, station: a.id, postoj: {oprocz: ['ruda', 'ruda']}})
    expect(t.postoje).toEqual({[a.id]: {oprocz: ['ruda']}})
    expect(g.run(500, () => (halda.stock.wegiel ?? 0) === 30)).toBe(true)
    g.run(120)
    expect(a.cargo.ruda).toBe(60)
    // „Tylko te” mówi więcej niż „oprócz”, a pusta lista „oprócz” to żadne ustawienie
    g.do(g.p, {t: 'ustaw-postoj', train: t.id, station: a.id, postoj: {laduj: [], oprocz: ['ruda']}})
    expect(t.postoje).toEqual({[a.id]: {laduj: []}})
    g.do(g.p, {t: 'ustaw-postoj', train: t.id, station: a.id, postoj: {oprocz: []}})
    expect(t.postoje).toBeUndefined()
    expect(g.run(500, () => a.cargo.ruda! < 60)).toBe(true)
  })

  it('na pełny skład czeka najwyżej tyle, ile wolno, i mówi, na co czeka', () => {
    const {g, a, b, t} = trasa(2)
    a.cargo.ruda = 40
    g.budynek('huta', 114, 3)
    g.zatrudnij(t, [a, b])
    g.do(g.p, {t: 'ustaw-postoj', train: t.id, station: a.id, postoj: {pelny: true}})
    const od = g.now
    g.run(60)
    expect(sztuk(t)).toBe(40)
    expect(t.motion.v).toBe(0)
    expect(say(g.game.trainInfo(t).powod!.text)).toMatch(/Czeka na pełny skład, najdłużej jeszcze \d minut/)
    expect(g.run(300, () => t.motion.v > 0)).toBe(true)
    expect(g.now - od).toBeGreaterThan(CZEKA_NA_PELNY_MS - 1000)
    expect(g.now - od).toBeLessThan(CZEKA_NA_PELNY_MS + 15_000)
  })

  it('rusza od razu, gdy skład jest pełny', () => {
    const {g, a, b, t} = trasa(2)
    a.cargo.ruda = 100
    g.budynek('huta', 114, 3)
    g.zatrudnij(t, [a, b])
    g.do(g.p, {t: 'ustaw-postoj', train: t.id, station: a.id, postoj: {pelny: true}})
    expect(g.run(40, () => t.motion.v > 0)).toBe(true)
    expect(wagony(t)).toEqual(['ruda 30', 'ruda 30'])
  })

  it('nie zagradza drogi drugiemu pociągowi na jednym torze', () => {
    const {g, a, b, t} = trasa(1)
    a.cargo.ruda = 5
    g.budynek('huta', 114, 3)
    g.tor([
      [0, 1],
      [30, 1]
    ])
    g.zatrudnij(t, [a, b])
    g.do(g.p, {t: 'ustaw-postoj', train: t.id, station: a.id, postoj: {pelny: true}})
    // Drugi stoi za nim i też chce na wschód
    const drugi = g.pociag('sm42', 60, 0, {name: 'Drugi'})
    g.zatrudnij(drugi, [a, b])
    const od = g.now
    expect(g.run(170, () => t.motion.v > 0)).toBe(true)
    expect(g.now - od).toBeLessThan(CZEKA_NA_PELNY_MS - 20_000)
  })
})

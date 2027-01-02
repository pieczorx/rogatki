import {describe, expect, it} from 'vitest'
import {Game} from '../src/server/game.ts'
import {merge} from '../src/server/laczenie.ts'
import {oznaczenie, wolnyNumer} from '../src/shared/linia.ts'
import {Plac} from './plac.ts'

const DIESEL = 'sa133'

function linia(ile = 3) {
  const g = new Plac()
  g.tor([
    [0, 0],
    [60, 0]
  ])
  const stops = [g.stop('A', 6), g.stop('B', 28), g.stop('C', 54)]
  const pociagi = Array.from({length: ile}, (_, i) => g.pociag(DIESEL, 8 + i * 18))
  const kurs = (i: number, ...z: number[]) =>
    g.do(g.p, {t: 'zatrudnij', train: pociagi[i]!.id, stops: z.map(n => stops[n]!.id), tryb: 'wahadlo'})
  const numery = () => pociagi.map(t => t.linia)
  return {g, stops, pociagi, kurs, numery}
}

describe('numer linii', () => {
  it('przyjmuje tylko to, co zmieści się na tablicy', () => {
    expect(['12', ' r1 ', 'n-4', 'ŻÓŁW'].map(oznaczenie)).toEqual(['12', 'R1', 'N-4', 'ŻÓŁW'])
    expect(['', '-', '12345', 'a b', '1-', '<b>', 7, null].map(oznaczenie)).toEqual(Array(8).fill(null))
    expect(wolnyNumer('bus', new Set(['51', '52', 'R1']))).toBe('53')
    expect(wolnyNumer('rail', new Set(['1', 'R1']))).toBe('R2')
  })

  it('jest wspólny dla pojazdów z tym samym kursem i zmienia się razem z kursem', () => {
    const {g, pociagi, kurs, numery} = linia()
    expect(numery()).toEqual([undefined, undefined, undefined])
    kurs(0, 0, 1)
    // Kolejność przystanków nie robi z tego innej linii
    kurs(1, 1, 0)
    kurs(2, 0, 2)
    expect(numery()).toEqual(['R1', 'R1', 'R2'])
    kurs(1, 2, 0)
    expect(numery()).toEqual(['R1', 'R2', 'R2'])
    // Ten sam pociąg z dłuższym kursem dostaje nowy numer, bo stary dalej jeździ po swojemu
    kurs(1, 0, 1, 2)
    expect(numery()).toEqual(['R1', 'R3', 'R2'])
    g.do(g.p, {t: 'zwolnij', train: pociagi[0]!.id})
    expect(numery()[0]).toBeUndefined()
    expect(g.game.trainInfo(pociagi[1]!)).toMatchObject({linia: 'R3'})
    expect(g.game.trainInfo(pociagi[1]!).wlasna).toBeUndefined()
  })

  it('idzie za skopiowanym kursem, także wpisany ręcznie i także do kogoś z własnym, chyba że gracz chce inaczej', () => {
    const {g, pociagi, kurs, numery} = linia()
    const [a, b, c] = pociagi.map(t => t.id)
    kurs(0, 0, 1)
    kurs(1, 0, 2)
    kurs(2, 0, 2)
    g.do(g.p, {t: 'nazwij-linie', train: a!, linia: 'SKM'})
    g.do(g.p, {t: 'nazwij-linie', train: b!, linia: 'N1'})
    g.do(g.p, {t: 'kopiuj-kurs', train: a!, to: [b!]})
    expect(numery()).toEqual(['SKM', 'SKM', 'R2'])
    expect(pociagi[1]!.wlasna).toBe(true)
    // Bez numeru każdy zostaje przy swoim
    g.do(g.p, {t: 'kopiuj-kurs', train: a!, to: [c!], numer: false})
    expect(pociagi[2]!.stops).toEqual(pociagi[0]!.stops)
    expect(numery()).toEqual(['SKM', 'SKM', 'R2'])
    // Kurs wzięty od innego pojazdu i zatwierdzony w panelu
    kurs(1, 0, 2)
    g.do(g.p, {t: 'nazwij-linie', train: b!, linia: 'N1'})
    g.do(g.p, {t: 'zatrudnij', train: b!, stops: [...pociagi[0]!.stops], tryb: 'wahadlo', wzor: a!})
    expect(numery()[1]).toBe('SKM')
  })
  it('wpisany przez gracza zostaje po zmianie kursu, a skasowany wraca do numeru z kursu', () => {
    const {g, pociagi, kurs, numery} = linia()
    kurs(0, 0, 1)
    kurs(1, 0, 1)
    kurs(2, 0, 2)
    g.do(g.p, {t: 'nazwij-linie', train: pociagi[0]!.id, linia: 'skm', wszystkie: true})
    expect(numery()).toEqual(['SKM', 'SKM', 'R2'])
    g.do(g.p, {t: 'nazwij-linie', train: pociagi[1]!.id, linia: 'N1'})
    expect(numery()).toEqual(['SKM', 'N1', 'R2'])
    kurs(1, 0, 2)
    expect(numery()[1]).toBe('N1')
    g.do(g.p, {t: 'nazwij-linie', train: pociagi[1]!.id, linia: ' '})
    expect(numery()).toEqual(['SKM', 'R2', 'R2'])
    expect(g.refusal(g.p, {t: 'nazwij-linie', train: pociagi[0]!.id, linia: '12345'})).toContain('najwyżej 4 znaki')
    expect(g.refusal(g.join('olek'), {t: 'nazwij-linie', train: pociagi[0]!.id, linia: '7'})).toBe('To nie twój pojazd')
  })

  it('po połączeniu postaci dwie różne linie nie mają tego samego numeru, a wpisany zostaje', () => {
    const {g, stops, pociagi, kurs} = linia()
    const olek = g.join('olek')
    Object.assign(olek, {level: 30, grane: 1e6})
    kurs(0, 0, 1)
    kurs(1, 0, 1)
    const jego = [70, 88, 106].map(x => g.pociag(DIESEL, x, 0, {owner: olek}))
    for (const [i, t] of jego.entries()) Object.assign(t, {stops: [stops[0]!.id, stops[i < 2 ? 2 : 1]!.id], linia: 'R1'})
    Object.assign(jego[2]!, {linia: 'NOC', wlasna: true})
    merge(g.game, g.p, olek, g.p)
    expect(pociagi.slice(0, 2).map(t => t.linia)).toEqual(['R1', 'R1'])
    expect(jego.map(t => t.linia)).toEqual(['R2', 'R2', 'NOC'])
  })

  it('kursy z dawnych zapisów dostają numer przy starcie serwera', () => {
    const {g, pociagi, kurs, numery} = linia()
    for (const i of [0, 1, 2]) kurs(i, 0, i === 2 ? 2 : 1)
    for (const t of pociagi) delete t.linia
    void new Game(g.game.world, g.game.out)
    expect(numery()).toEqual(['R1', 'R1', 'R2'])
  })
})

import {describe, expect, it} from 'vitest'
import type {Station} from '../src/server/types.ts'
import {say} from '../src/shared/i18n/tlumacz.ts'
import type {Powod} from '../src/shared/protocol.ts'
import type {TestGame} from './pomoc.ts'
import {Plac} from './plac.ts'
import {ulice} from './ulice.ts'

const DIESEL = 'sa133'
const PRAD = 'en57'

/** Pyta tak jak sklep: przy ulicach liczy się na raty, więc do skutku */
function przymierz(g: TestGame, s: Station, vehicle: string, p = [...g.world.players.values()][0]!): Powod[] {
  for (let i = 0; i < 500; i++) {
    const wynik = g.do(p, {t: 'przymierz', vehicle, station: s.id})
    if (!wynik.pending) return wynik.uwagi!
  }
  throw new Error('Przymiarka nie ma końca')
}
const teksty = (all: readonly Powod[]): string[] => all.map(one => say(one.text))

describe('zakup, który nie zawodzi', () => {
  it('elektryczny bez drutu dostaje ostrzeżenie z radą, a na ropę jedzie bez uwag', () => {
    const g = new Plac()
    g.tor([
      [0, 0],
      [40, 0]
    ])
    const a = g.stop('A', 6)
    g.stop('B', 34)
    expect(przymierz(g, a, DIESEL)).toEqual([])
    const [brak, ...reszta] = przymierz(g, a, PRAD)
    expect(reszta).toEqual([])
    expect(brak!.rada).toBe('drut')
    expect(say(brak!.text)).toMatch(/^Brakuje drutu na \d+ pol/)
    // Drut nad samym przystankiem niczego nie załatwia, a nad całą linią już tak
    for (let x = 0; x <= 12; x++) g.world.setTile('wire', a.x - 6 + x, a.y, 1)
    expect(przymierz(g, a, PRAD)[0]!.rada).toBe('drut')
    for (let x = 0; x <= 40; x++) g.world.setTile('wire', a.x - 6 + x, a.y, 1)
    expect(przymierz(g, a, PRAD)).toEqual([])
    // Na niby znaczy na niby
    expect(g.world.trains.size).toBe(0)
  })

  it('mówi o braku miejsca, za krótkim torze, jedynym przystanku i cudzym zamkniętym torze', () => {
    const g = new Plac()
    g.tor([
      [0, 0],
      [40, 0]
    ])
    const a = g.stop('A', 6)
    expect(teksty(przymierz(g, a, DIESEL))[0]).toContain('jest tylko przystanek A')
    g.stop('B', 34)
    g.tor([
      [0, 20],
      [1, 20]
    ])
    expect(teksty(przymierz(g, g.stop('Kikut', 0, 20), DIESEL))[0]).toContain('krótszy niż ten pojazd')
    for (let x = 4; x < 40; x += 3) g.pociag(DIESEL, x)
    g.run(0.3)
    expect(teksty(przymierz(g, a, DIESEL))).toEqual([expect.stringContaining('nie ma wolnego toru')])
    const olek = g.join('olek')
    g.tor(
      [
        [0, 40],
        [40, 40]
      ],
      {owner: olek}
    )
    const obcy = g.stop('Obcy', 6, 40, {owner: olek})
    g.do(olek, {t: 'tylko-moje', on: true})
    expect(teksty(przymierz(g, obcy, DIESEL, g.p))).toEqual([expect.stringContaining('prywatny tor')])
  })

  it('pojazd na prąd kupiony mimo to mówi nad sobą i na liście, czego mu brakuje, aż ktoś powiesi drut', () => {
    const g = new Plac()
    const pola = g.tor([
      [0, 0],
      [40, 0]
    ])
    const a = g.stop('A', 6)
    g.stop('B', 34)
    g.put(g.p, a.x, a.y + 1)
    const {id} = g.do(g.p, {t: 'kup-pociag', vehicle: PRAD, station: a.id})
    const t = g.world.trains.get(id!)!
    g.run(3)
    const naLiscie = () => g.do(g.p, {t: 'pociagi'}).trains!.find(one => one.id === id)!
    expect(naLiscie().powod).toMatchObject({rada: 'drut'})
    expect(say(g.game.trainInfo(t).powod!.text)).toBe('Nad tym torem nie ma drutu, a ten pojazd jeździ tylko na prąd.')
    for (const q of pola) g.world.setTile('wire', q.x, q.y, 1)
    g.run(3)
    expect(naLiscie().powod).toBeUndefined()
  })

  it('trolejbus bez sieci i bez baterii mówi to samo, a autobus obok nie', () => {
    const {g, p, ulica, przystanek, autobus} = ulice()
    ulica({x: 0, y: 10}, {x: 40, y: 10})
    const a = przystanek(6, 10, 2, 4)
    const b = przystanek(30, 10, 2, 4)
    expect(przymierz(g, a, 'ikarus-280', p)).toEqual([])
    expect(przymierz(g, a, 'jelcz-pr110e', p)[0]).toMatchObject({rada: 'siec'})
    const suchy = autobus('jelcz-pr110e', a)
    const mokry = autobus('ikarus-280', b)
    g.run(3)
    expect(g.game.trainInfo(suchy).powod).toMatchObject({rada: 'siec'})
    expect(g.game.trainInfo(mokry).powod).toBeUndefined()
  })
})

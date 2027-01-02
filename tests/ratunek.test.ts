import {beforeEach, describe, expect, it} from 'vitest'
import {forget, lookAhead, shout} from '../src/server/sim/crossings.ts'
import type {Player, Train} from '../src/server/types.ts'
import {tileKey} from '../src/shared/geo.ts'
import type {CrossingCategory} from '../src/shared/protocol.ts'
import {type Ulice, ulice} from './ulice.ts'

// Cel „Uratuj kierowcę na przejeździe” uda się każdemu, a nie tylko temu, kto ma szczęście

let m: Ulice
let p: Player
const AT = {x: 20, y: 20}

beforeEach(() => {
  m = ulice(60)
  p = m.p
  m.ulica({x: 0, y: 20}, {x: 40, y: 20})
  m.g.put(p, 20, 20)
  m.g.do(p, {t: 'tor', layer: 'rail', path: Array.from({length: 21}, (_, i) => [20, 10 + i])})
  // Los nigdy nie sprzyja, więc kierowca stanie tylko tam, gdzie ma stanąć na pewno
  Object.assign(m.g.game, {random: () => 0.999})
})

const pociag = (driver: unknown): Train =>
  ({id: 900, name: 'Próba', owner: p.id, cars: [], groups: [], driver, layer: 'rail'}) as unknown as Train
const kategoria = (c: CrossingCategory): void => void (m.g.world.crossings.get(tileKey(AT.x, AT.y))!.category = c)
/** Jeden kurs przez przejazd: czy ktoś utknął */
function kurs(t: Train): boolean {
  m.g.now += 60_000
  m.g.game.time = m.g.now
  m.g.world.obstacles.clear()
  forget(t)
  lookAhead(m.g.game, t, AT, 30, 20, 6)
  return m.g.world.obstacles.size > 0
}

describe('pierwszy uratowany kierowca', () => {
  it.each(['D', 'C', 'B', 'A'] as const)('kategoria %s: ktoś utknie na każdym kursie gracza, aż ten kogoś uratuje', category => {
    kategoria(category)
    const t = pociag({kind: 'gracz', id: p.id})
    for (let i = 0; i < 5; i++) expect(kurs(t), `kurs ${i}`).toBe(true)
    m.g.put(p, 20, 21)
    for (let i = 0; i < 3 && m.g.world.obstacles.size; i++) shout(m.g.game, p)
    expect(p.stats.uratowani).toBe(1)
    // Dalej decyduje już tylko los
    for (let i = 0; i < 5; i++) expect(kurs(t), `po ratunku ${i}`).toBe(false)
  })

  it('pod wiaduktem nie utknie nikt', () => {
    kategoria('W')
    expect(kurs(pociag({kind: 'gracz', id: p.id}))).toBe(false)
  })

  it('kto czeka przy przejeździe, doczeka się przy pociągu z maszynistą, a bez niego nic się nie dzieje', () => {
    const t = pociag({kind: 'maszynista', name: 'Zdzisław'})
    expect(kurs(t)).toBe(true)
    m.g.put(p, 20, 50)
    expect(kurs(t)).toBe(false)
  })

  it('przy cudzym pociągu gra pomaga tylko kilka razy, bo rachunek płaci jego właściciel', () => {
    const obcy = {...pociag({kind: 'maszynista', name: 'Zdzisław'}), owner: p.id + 1}
    expect(Array.from({length: 6}, () => kurs(obcy))).toEqual([true, true, true, false, false, false])
    // Własny pociąg dalej uczy do skutku
    expect(kurs(pociag({kind: 'maszynista', name: 'Zdzisław'}))).toBe(true)
  })

  it('kilka przejazdów pod rząd to nadal jeden pewny kierowca', () => {
    m.ulica({x: 0, y: 26}, {x: 40, y: 26})
    const t = pociag({kind: 'gracz', id: p.id})
    expect(kurs(t)).toBe(true)
    lookAhead(m.g.game, t, {x: 20, y: 26}, 36, 24, 6)
    expect(m.g.world.obstacles.size).toBe(1)
  })
})

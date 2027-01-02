import {beforeEach, describe, expect, it} from 'vitest'
import {type Point} from '../src/shared/geo.ts'
import {say} from '../src/shared/i18n/tlumacz.ts'
import {planujWiadukt, dopasujWiadukt, wPoprzek} from '../src/shared/naWiadukcie.ts'
import {wiaduktType} from '../src/shared/catalog/wiadukty.ts'
import {type Ulice, ulice} from './ulice.ts'

// Odmowa przy krzyżowaniu drogi z torem mówi, co naprawdę przeszkadza

let m: Ulice
const sciezka = (...p: Point[]): [number, number][] => {
  const out: [number, number][] = [[p[0]!.x, p[0]!.y]]
  for (const to of p.slice(1))
    for (let [x, y] = out.at(-1)!; x !== to.x || y !== to.y; ) out.push([(x += Math.sign(to.x - x)), (y += Math.sign(to.y - y))])
  return out
}
const at = (x: number, y: number): Point => ({x, y})
function tor(...p: Point[]): void {
  m.g.put(m.p, 20, 20)
  m.g.do(m.p, {t: 'tor', layer: 'rail', path: sciezka(...p)})
}
function droga(...p: Point[]): string | null {
  m.g.put(m.p, 20, 20)
  const r = m.g.game.act(m.p.id, {t: 'droga', path: sciezka(...p), kind: 2})
  return r.ok ? null : say(r.error)
}
function torem(...p: Point[]): string | null {
  m.g.put(m.p, 20, 20)
  const r = m.g.game.act(m.p.id, {t: 'tor', layer: 'rail', path: sciezka(...p)})
  return r.ok ? null : say(r.error)
}

beforeEach(() => void (m = ulice(50)))

describe('droga przez tor', () => {
  it('prosto i na skos przechodzi bez słowa', () => {
    tor(at(10, 10), at(30, 30))
    expect(droga(at(14, 20), at(26, 20))).toBeNull()
    expect(droga(at(15, 12), at(15, 18))).toBeNull()
  })

  it('łuk toru: winny jest tor, a wiadukt nad nim stanie', () => {
    tor(at(10, 20), at(20, 20), at(30, 30))
    expect(droga(at(20, 14), at(20, 26))).toContain('Tor tu skręca')
    const nad = {x: 20, y: 20}
    const w = planujWiadukt(m.g.world, dopasujWiadukt(m.g.world, wiaduktType('krata'), nad, wPoprzek(m.g.world, nad)), m.p.id)
    expect(w.error).toBeNull()
  })

  it('rozjazd i koniec toru mają swoje zdania', () => {
    tor(at(10, 20), at(30, 20))
    tor(at(20, 20), at(28, 28))
    expect(droga(at(20, 14), at(20, 26))).toContain('Tu jest rozjazd')
    expect(droga(at(30, 14), at(30, 26))).toContain('Tor się tu urywa')
  })

  it('droga, która skręca na torach, słyszy o sobie, a nie o torze', () => {
    tor(at(10, 20), at(30, 20))
    expect(droga(at(20, 14), at(20, 20), at(26, 26))).toContain('Na torach droga nie skręca')
    expect(droga(at(20, 14), at(20, 20))).toContain('nie może się skończyć na torach')
  })
})

describe('tor przez drogę', () => {
  it('na skrzyżowaniu dróg winna jest droga, a tor urwany na jezdni trzeba pociągnąć dalej', () => {
    expect(droga(at(10, 20), at(30, 20))).toBeNull()
    expect(droga(at(20, 10), at(20, 30))).toBeNull()
    expect(torem(at(15, 15), at(25, 25))).toContain('Droga tu skręca albo się rozwidla')
    expect(torem(at(26, 14), at(26, 20))).toContain('nie może się skończyć na drodze')
    expect(torem(at(26, 14), at(26, 26))).toBeNull()
  })
})

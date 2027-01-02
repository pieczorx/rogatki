import {describe, expect, it} from 'vitest'
import {ruchOf} from '../src/server/sim/ruchwodny.ts'
import {Store} from '../src/server/store.ts'
import type {Player, Statek} from '../src/server/types.ts'
import {TestGame} from './pomoc.ts'
import {linia, statek, zatrudnij} from './promy-pomoc.ts'

/** Prom w przystani z długą kolejką na brzegu, więc kapitan jeszcze długo czekałby na wszystkich */
function wPrzystani(): {g: TestGame; p: Player; q: Player; s: Statek; stoi: () => boolean} {
  const {g, p, stacje} = linia(new TestGame(new Store(':memory:'), 5), 2, {seed: 5, typ: 'prom'}, 'woda-rampa')
  const s = statek(g, p, 'prom', stacje[0]!)
  zatrudnij(g, p, s, stacje)
  const stoi = (): boolean => !ruchOf(g.game).kursy.get(s.id)!.rejs
  g.game.step()
  const q = g.join('pasażer')
  g.put(q, s.x, s.y)
  q.statek = s.id
  return {g, p, q, s, stoi}
}
const PROSBA = (s: Statek): {t: 'odplywaj'; statek: number} => ({t: 'odplywaj', statek: s.id})

describe('„Odpływaj”', () => {
  it('pasażer na pokładzie skraca postój, ale rampa i tak zdąży opaść', () => {
    const {g, q, s, stoi} = wPrzystani()
    const od = g.game.time
    // Bez prośby kapitan czekałby jeszcze dziesięć sekund
    s.kurs!.waitUntil = od + 10_000
    g.do(q, PROSBA(s))
    let ruszyl = 0
    g.run(9, () => {
      if (!ruszyl && !stoi()) ruszyl = g.game.time
      return !!ruszyl
    })
    expect(ruszyl - od).toBeGreaterThanOrEqual(3000)
    expect(ruszyl - od).toBeLessThan(5500)
    expect(g.refusal(q, PROSBA(s))).toContain('Już płyniemy')
  })

  it('obcy pasażer nie pogania cudzej linii raz za razem, a armator może', () => {
    const {g, p, q, s, stoi} = wPrzystani()
    g.do(q, PROSBA(s))
    expect(g.refusal(q, PROSBA(s))).toContain('dopiero co')
    expect(g.do(p, PROSBA(s)).ok).toBe(true)
    expect(g.do(p, PROSBA(s)).ok).toBe(true)
    // Prośba działa na jeden postój: w następnej przystani kapitan znowu czeka jak zawsze
    g.run(20, () => !stoi())
    g.run(300, stoi)
    const od = g.game.time
    s.kurs!.waitUntil = od + 8000
    g.run(7)
    expect(stoi()).toBe(true)
    g.run(3, () => !stoi())
    expect(stoi()).toBe(false)
  })

  it('z brzegu i bez kapitana nic z tego', () => {
    const {g, p, s} = wPrzystani()
    const obcy = g.join('gap')
    expect(g.refusal(obcy, PROSBA(s))).toContain('na pokładzie')
    g.do(p, {t: 'zwolnij', train: s.kurs!.id})
    expect(g.refusal(p, PROSBA(s))).toContain('kapitana')
  })
})

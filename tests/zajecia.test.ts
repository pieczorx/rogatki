import {beforeAll, beforeEach, describe, expect, it, vi} from 'vitest'
import {ruchOf} from '../src/server/sim/ruchwodny.ts'
import {crewOn} from '../src/server/sim/statki.ts'
import type {Player, Statek} from '../src/server/types.ts'
import {statekType} from '../src/shared/catalog/statki.ts'
import {distance} from '../src/shared/geo.ts'
import {zeSwiata} from '../src/shared/poklady.ts'
import {BAR, ESKORTA, ktoreNurkowanie, NURKUJE_MS, okno, stado, zlapie} from '../src/shared/zajecia.ts'
import {TestGame} from './pomoc.ts'
import {linia, statek, zatrudnij} from './promy-pomoc.ts'

// Trasy liczą się na raty według prawdziwego zegara, a wynik ma być za każdym razem ten sam
beforeAll(() => void vi.spyOn(performance, 'now').mockReturnValue(0))

let g: TestGame
let ala: Player
let ola: Player
let s: Statek

const przy = (): number | null => ruchOf(g.game).kursy.get(s.id)?.przy ?? null
/** Czeka, aż prom z pasażerami odbije od brzegu */
const odbija = (): void => void expect(g.run(180, () => przy() === null && Math.abs(s.v) > 0.3)).toBe(true)
const dobija = (): void => void expect(g.run(400, () => przy() !== null)).toBe(true)

function rejs(type: string, rodzaj: string): void {
  const l = linia(new TestGame(undefined, 5), 2, {seed: 5, typ: type}, rodzaj)
  g = l.g
  ala = l.p
  ola = g.join('ola')
  ola.money = 500
  s = statek(g, ala, type, l.stacje[0]!)
  zatrudnij(g, ala, s, l.stacje)
  dobija()
  for (const p of [ala, ola]) {
    g.put(p, Math.floor(s.x), Math.floor(s.y))
    g.do(p, {t: 'wsiadz-statek', statek: s.id})
  }
}

/** Najbliższa chwila, w której następna mewa jest przy relingu */
function dobryMoment(seria: number): number {
  const teraz = ktoreNurkowanie(s.id, g.now)
  for (;;) {
    g.run(0.1)
    if (ktoreNurkowanie(s.id, g.now) > teraz && zlapie(s.id, g.now, seria)) return g.now
  }
}

describe('mewy', () => {
  it('okno zwęża się z każdym trafieniem, a stado rośnie', () => {
    expect(okno(0)).toBeGreaterThan(okno(3))
    expect(okno(50)).toBeGreaterThan(0.05)
    expect(stado(0)).toBeLessThan(stado(ESKORTA))
    expect(ktoreNurkowanie(7, 5 * NURKUJE_MS) + 1).toBe(ktoreNurkowanie(7, 6 * NURKUJE_MS))
  })
})

describe('zajęcia w czasie rejsu', () => {
  beforeEach(() => rejs('tramwaj-wodny', 'woda-pomost'))

  it('dwoje graczy karmi te same mewy, każdy liczy swoje, a eskorta przychodzi do obojga', () => {
    expect(g.refusal(ala, {t: 'nakarm-mewe', czas: g.now})).toMatch(/odbije/)
    odbija()
    const xp = [ala.xp, ola.xp]
    // Eskorta ma się zmieścić w jednym krótkim rejsie
    for (let i = 1; i <= ESKORTA / 2; i++) {
      const czas = dobryMoment(i - 1)
      for (const [j, kto] of [ala, ola].entries()) {
        expect(g.do(kto, {t: 'nakarm-mewe', czas}).mewa).toEqual({trafiona: true, seria: i, zlapane: i, razem: i * 2 - 1 + j})
        expect(g.refusal(kto, {t: 'nakarm-mewe', czas})).toMatch(/Jedna bułka/)
      }
    }
    expect(przy()).toBeNull()
    expect(g.events('efekt').some(([, e]) => e.t === 'brawo')).toBe(true)
    expect(ala.xp).toBeGreaterThan(xp[0]!)
    expect(ola.xp).toBeGreaterThan(xp[1]!)
  })

  it('pudło zeruje serię, a rzut z innego czasu nie przechodzi', () => {
    odbija()
    expect(g.do(ala, {t: 'nakarm-mewe', czas: dobryMoment(0)}).mewa).toMatchObject({trafiona: true, seria: 1})
    while (zlapie(s.id, g.now, 0) || ktoreNurkowanie(s.id, g.now) === ktoreNurkowanie(s.id, g.now - 1500)) g.run(0.1)
    g.run(0.1)
    const r = g.game.act(ala.id, {t: 'nakarm-mewe', czas: g.now})
    if (r.ok) expect(r.mewa).toMatchObject({trafiona: false, seria: 0})
    expect(g.refusal(ala, {t: 'nakarm-mewe', czas: g.now - 60_000})).toMatch(/odleciała/)
  })

  it('z burty łowi się za reling, spławik płynie z promem, a po dobiciu wędka zwija się sama', () => {
    odbija()
    const spot = g.do(ola, {t: 'zarzuc'}).float!
    const {u, v} = zeSwiata(s, spot.x, spot.y)
    const {length, width} = statekType(s.type)
    expect(Math.abs(v)).toBeGreaterThan(width / 2)
    expect(Math.abs(u)).toBeLessThan(length / 2 + 0.6)
    expect(g.game.playerInfo(ola).activity).toBe('lowi')
    const [x, y] = [ola.x, ola.y]
    const bylo = g.events('branie').length
    expect(g.run(12, () => g.events('branie').length > bylo)).toBe(true)
    expect(distance(x, y, ola.x, ola.y)).toBeGreaterThan(1)
    expect(g.game.casts.has(ola.id)).toBe(true)
    dobija()
    g.run(0.2)
    expect(g.game.casts.size).toBe(0)
    expect(g.events('bez-wedki').at(-1)![1]).toMatch(/Dobijamy/)
    // Nic nie trzyma na pokładzie
    g.do(ola, {t: 'wysiadz-statek'})
    expect(ola.statek).toBeNull()
    expect(g.refusal(ola, {t: 'nakarm-mewe', czas: g.now})).toMatch(/na rejs/)
  })

  it('w barze płaci zamawiający, dostają wszyscy na pokładzie, a armator bierze połowę', () => {
    expect(g.refusal(ola, {t: 'bar', co: 'gofr'})).toMatch(/odbije/)
    odbija()
    expect(crewOn(g.game, s)).toHaveLength(2)
    const [a, o] = [ala.money, ola.money]
    g.do(ola, {t: 'bar', co: 'herbata', wszystkim: true})
    expect(ola.money).toBe(o - 2 * BAR.herbata.price)
    expect(ala.money).toBeGreaterThanOrEqual(a + BAR.herbata.price)
    for (const p of [ala, ola])
      expect(g.game.sessions.get(p.id)!.buffs[BAR.herbata.buff.trait]).toEqual({
        k: BAR.herbata.buff.k,
        until: g.now + BAR.herbata.buff.s * 1000
      })
    expect(g.refusal(ola, {t: 'bar', co: 'gofr'})).toMatch(/nalewa/)
    expect(g.refusal(ala, {t: 'bar', co: 'zupa' as 'gofr'})).toMatch(/nie ma/)
  })
})

describe('na promie z pokładem', () => {
  it('w porcie wędka się zwija, a po opuszczeniu rampy schodzi się bez przeszkód', () => {
    rejs('prom', 'woda-rampa')
    odbija()
    expect(ola.na).not.toBeNull()
    g.do(ola, {t: 'zarzuc'})
    expect(g.game.casts.has(ola.id)).toBe(true)
    dobija()
    expect(g.run(5, () => g.world.rampy.all.has(s.id))).toBe(true)
    expect(g.game.casts.size).toBe(0)
    // Rampa leży, więc pokład jest przedłużeniem drogi
    expect(ola.statek).toBeNull()
  })
})

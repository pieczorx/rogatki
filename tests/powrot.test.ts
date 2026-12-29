import {describe, expect, it} from 'vitest'
import {tellLater} from '../src/server/do/ziemia.ts'
import {payOut} from '../src/server/sim/passengers.ts'
import type {Player} from '../src/server/types.ts'
import {OFFLINE_MINUTES, offlineMinutes, offlineShare, STATION_SHARE} from '../src/shared/balance.ts'
import {msg} from '../src/shared/i18n/tlumacz.ts'
import type {Powrot} from '../src/shared/protocol.ts'
import {buyFirst, firstLine, raise, TestGame} from './pomoc.ts'

const H = 3_600_000

/** Mała firma: linia z maszynistą i kilka domów, które już trochę pochodziły */
function firma() {
  const g = new TestGame()
  const p = g.join('szef')
  Object.assign(p, {money: 1e6, level: 8, goal: 200})
  const line = firstLine(g, p)
  for (const t of [line.from, line.to]) t.population = 400
  for (let i = 0; i < 4; i++) raise(g, p, 'dom', line.from).people = 6
  const t = buyFirst(g, p, line, 'sa134')
  g.do(p, {t: 'zatrudnij', train: t.id, stops: [line.a.id, line.b.id]})
  g.run(600)
  return {g, p, t, line}
}
const powroty = (g: TestGame): Powrot[] => g.events('powrot').map(e => e[1])

describe('zarobki pod nieobecność', () => {
  it('rosną coraz wolniej i cała przerwa jest warta najwyżej pół godziny gry', () => {
    expect(offlineMinutes(0)).toBe(0)
    expect(offlineMinutes(H)).toBeGreaterThan(8)
    expect(offlineMinutes(8 * H)).toBeLessThan(OFFLINE_MINUTES)
    expect(offlineMinutes(24 * H) - offlineMinutes(8 * H)).toBeLessThan(1)
    // Pociągi biorą chwilową stawkę, a czynsz całą sumę naraz, więc jedno musi być całką z drugiego
    let sum = 0
    for (let min = 0; min < 8 * 60; min++) sum += offlineShare((min + 0.5) * 60_000)
    expect(sum).toBeCloseTo(offlineMinutes(8 * H), 1)
  })

  it('czynsz i pociągi razem dają po nocy mniej niż pół godziny gry, a po dobie prawie tyle samo', {timeout: 120_000}, () => {
    const {g, p} = firma()
    const przed = p.money
    g.run(3600)
    const godzina = p.money - przed
    g.game.leave(p.id)
    const kasa = p.money
    g.run(4 * 3600)
    g.now += 4 * H
    g.run(0.1)
    g.join('szef')
    const noc = p.money - kasa
    expect((noc / godzina) * 60).toBeGreaterThan(12)
    expect((noc / godzina) * 60).toBeLessThan(30)
    g.game.leave(p.id)
    g.now += 24 * H
    g.run(0.1)
    const przedDoba = p.money
    g.join('szef')
    expect(p.money - przedDoba).toBeLessThan(godzina / 2)
  })

  it('przystanek nieobecnej osoby też zarabia dla niej wolniej, a grającej nic nie ubywa', () => {
    const {g, p, t, line} = firma()
    const gosc = g.join('gosc')
    t.owner = gosc.id
    const wplata = (kto: Player): number => {
      const ile = kto.money
      payOut(g.game, t, line.a, 10_000)
      return kto.money - ile
    }
    const obecna = wplata(p)
    const kurs = wplata(gosc)
    g.game.leave(p.id)
    g.now += 2 * H
    g.run(0.1)
    expect(wplata(p) / obecna).toBeCloseTo(offlineShare(2 * H), 2)
    expect(wplata(gosc)).toBe(kurs)
    expect(obecna).toBeCloseTo((kurs / (1 - STATION_SHARE)) * STATION_SHARE, -1)
  })
})

describe('podsumowanie po powrocie', () => {
  it('mówi, skąd wzięły się pieniądze, i co do złotówki zgadza się z kasą', {timeout: 60_000}, () => {
    const {g, p} = firma()
    g.game.leave(p.id)
    const kasa = p.money
    g.run(1800)
    g.game.earn(p, 700)
    tellLater(g.game, p, msg('{miasto}: urząd burmistrza jest twój', {miasto: 'Olowo'}))
    g.sent.length = 0
    g.join('szef')
    const [co, ...wiecej] = powroty(g)
    expect(wiecej).toEqual([])
    expect(co!.czynsz).toBeGreaterThan(0)
    expect(co!.pociagi).toBeGreaterThan(0)
    expect(co!.ludzie).toBeGreaterThan(0)
    // Szef jest tu też burmistrzem, więc parę złotych dokłada urząd
    expect(co!.reszta).toBeGreaterThanOrEqual(700)
    expect(co!.reszta).toBeLessThan(800)
    expect(co!.czynsz + co!.pociagi + co!.reszta).toBe(p.money - kasa)
    expect(co!.wiesci).toHaveLength(1)
    expect(co!.away).toBeGreaterThan(1_700_000)
    expect(p.wyjscie).toBeUndefined()
    // Nowości z majątku są już w podsumowaniu, więc nie wyskakują drugi raz jako dymki
    expect(p.news).toEqual([])
    expect(g.events('dymek')).toHaveLength(0)
  })

  it('po zerwanym internecie nie ma karty, tylko zwykły dymek z czynszem', () => {
    const {g, p} = firma()
    g.game.leave(p.id)
    g.now += 4 * 60_000
    g.run(0.1)
    g.sent.length = 0
    g.join('szef')
    expect(powroty(g)).toEqual([])
    expect(g.events('dymek').some(e => JSON.stringify(e[1].text).includes('Czynsz pod nieobecność'))).toBe(true)
  })

  it('kto nic nie ma i do kogo nikt nie napisał, tego nikt nie zatrzymuje', () => {
    const g = new TestGame()
    const p = g.join('nowa')
    g.game.leave(p.id)
    g.now += 30 * H
    g.run(0.1)
    g.join('nowa')
    expect(powroty(g)).toEqual([])
  })

  it('zapis sprzed tej wersji pokazuje sam czynsz, bez zmyślonych liczb', () => {
    const {g, p} = firma()
    g.game.leave(p.id)
    delete p.wyjscie
    g.now += 9 * H
    g.run(0.1)
    g.join('szef')
    expect(powroty(g)[0]).toMatchObject({pociagi: 0, reszta: 0, ludzie: 0, cele: 0, poziom: null})
  })
})

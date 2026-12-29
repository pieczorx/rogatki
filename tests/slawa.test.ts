import {expect, it} from 'vitest'
import {slawaOf, stepSlawa} from '../src/server/sim/slawa.ts'
import type {Msg} from '../src/shared/i18n/tlumacz.ts'
import {say} from '../src/shared/i18n/tlumacz.ts'
import {TestGame} from './pomoc.ts'

const mowi = (m: Msg | undefined): string | undefined => m && say(m)

it('pod imieniem stoi to, z czego ktoś słynie: podium przed urzędem, urząd przed resztą dziesiątki', () => {
  const g = new TestGame()
  const ludzie = Array.from({length: 14}, (_, i) => g.join(`Osoba ${i}`))
  ludzie.forEach((p, i) => (p.stats.pasazerowie = 1000 - i * 50))
  const [pierwsza, , , czwarta, piata] = ludzie
  const [a, b] = [...g.world.towns.values()]
  Object.assign(a!, {owner: pierwsza!.id})
  Object.assign(b!, {owner: piata!.id})
  g.now += 61_000
  g.run(1)
  expect(mowi(slawaOf(g.game, pierwsza!.id))).toBe('Pasażerowie: 1. miejsce w kraju')
  expect(mowi(slawaOf(g.game, czwarta!.id))).toBe('Pasażerowie: 4. miejsce w kraju')
  expect(mowi(slawaOf(g.game, piata!.id))).toBe(`Burmistrz: ${b!.name}`)
  expect(slawaOf(g.game, ludzie[12]!.id)).toBeUndefined()
  expect(g.game.playerInfo(pierwsza!).slawa).toBeDefined()
})

it('sława liczy się raz na minutę, a sąsiedzi dostają tylko tych, u których się zmieniła', () => {
  const g = new TestGame()
  const [ala, ola] = [g.join('Ala'), g.join('Ola')]
  g.now += 61_000
  g.run(1)
  ala.stats.pasazerowie = 500
  stepSlawa(g.game)
  expect(slawaOf(g.game, ala.id)).toBeUndefined()
  g.sent.length = 0
  g.now += 61_000
  g.run(1)
  expect(slawaOf(g.game, ala.id)).toBeDefined()
  const pokazani = g.events('gracze').flatMap(([, lista]) => lista.map(p => p.id))
  expect(pokazani).toContain(ala.id)
  expect(pokazani).not.toContain(ola.id)
})

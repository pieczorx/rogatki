import {afterEach, expect, it, vi} from 'vitest'
import {layLine, TestGame} from './pomoc.ts'

/** Jeden wyjątek w środku długiego liczenia nie może zatrzymać świata wszystkim */

afterEach(() => void vi.restoreAllMocks())

it('po wyjątku w układaniu kursu następne pytanie dostaje odpowiedź, a nie wisi', () => {
  const g = new TestGame()
  const p = g.join('ala')
  const home = g.world.towns.get(g.world.spawnTown!)!
  layLine(g, p.id, home.id, home.x + 40, home.y + 60, ['sa134'])
  const t = [...g.world.trains.values()].find(one => one.name === 'Pomiar')!
  const bledy = vi.spyOn(console, 'error').mockImplementation(() => undefined)
  const {network} = g.game
  const component = network.component.bind(network)
  let raz = true
  vi.spyOn(network, 'component').mockImplementation((...a) => {
    if (raz && new Error().stack!.includes('wezlyDla')) {
      raz = false
      throw new Error('jednorazowy')
    }
    return component(...a)
  })
  const pytaj = () => {
    for (let i = 0; i < 200; i++) {
      const r = g.do(p, {t: 'uloz-kurs', train: t.id})
      if (!r.pending) return r
      g.run(0.1)
    }
    throw new Error('Liczy się bez końca')
  }
  pytaj()
  expect(raz).toBe(false)
  expect(bledy).toHaveBeenCalledOnce()
  // Po chwili liczy się od nowa i tym razem wychodzi
  g.run(30)
  expect(JSON.stringify(pytaj())).toContain('"stops"')
})

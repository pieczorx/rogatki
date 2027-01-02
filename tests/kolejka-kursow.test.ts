import {afterEach, describe, expect, it, vi} from 'vitest'
import {dopilnuj} from '../src/server/sim/kurs.ts'
import type {Station, Train} from '../src/server/types.ts'
import {Plac} from './plac.ts'

const DIESEL = 'sa133'

/** Zegar, który idzie tylko wtedy, gdy ktoś na niego patrzy: długość liczenia zależy od roboty, a nie od komputera */
function powolnyZegar(krok: number): void {
  let teraz = 0
  vi.spyOn(performance, 'now').mockImplementation(() => (teraz += krok))
}
afterEach(() => void vi.restoreAllMocks())

/** Drabina z wieloma przystankami: kurs dla niej układa się setki kroków. Obok krótka linia, na której liczy się tyle co nic. */
function dwieSieci(): {g: Plac; dlugi: Train; krotki: Train} {
  const g = new Plac()
  const N = 30
  for (const y of [0, 12])
    g.tor([
      [0, y],
      [N * 16, y]
    ])
  for (let i = 1; i < N; i++)
    g.tor([
      [i * 16, 0],
      [i * 16 + 2, 2],
      [i * 16 + 2, 10],
      [i * 16 + 4, 12]
    ])
  for (const y of [0, 12]) for (let i = 0; i < N; i++) g.stop(`D${y}-${i}`, i * 16 + 9, y)
  g.tor([
    [0, 60],
    [90, 60]
  ])
  g.stop('A', 5, 60)
  g.stop('B', 80, 60)
  const [dlugi, krotki] = [g.pociag(DIESEL, 12, 0, {name: 'Długi'}), g.pociag(DIESEL, 12, 60, {name: 'Krótki'})]
  return {g, dlugi, krotki}
}

const automat = (t: Train, stops: readonly Station[]): void => {
  const driver = {kind: 'maszynista', name: 'Zdzisław'}
  Object.assign(t, {stops: stops.map(s => s.id), next: 1, tryb: 'wahadlo', auto: true, driver, throttle: 1})
}

describe('kolejka układania kursów', () => {
  it('długi kurs kończy się liczyć, choćby trwało to minuty, a krótki nie czeka za nim', () => {
    const {g, dlugi, krotki} = dwieSieci()
    const stacje = [...g.world.stations.values()]
    automat(dlugi, stacje.slice(0, 2))
    automat(krotki, stacje.slice(-2))
    const nowy = g.stop('Środek', 40, 60)
    for (const t of [dlugi, krotki]) dopilnuj(g.game, t)
    powolnyZegar(3)
    const od = g.now
    expect(g.run(25, () => krotki.stops.includes(nowy.id))).toBe(true)
    // Długi w tym czasie nadal się liczy i doliczy się do końca, choć trwa to dłużej, niż wynik jest świeży
    expect(dlugi.stops).toHaveLength(2)
    expect(g.run(400, () => dlugi.stops.length > 2)).toBe(true)
    expect(g.now - od).toBeGreaterThan(20_000)
  })

  it('ciągłe budowanie w okolicy nie zaczyna długiego liczenia od nowa', () => {
    const {g, dlugi} = dwieSieci()
    automat(dlugi, [...g.world.stations.values()].slice(0, 2))
    dopilnuj(g.game, dlugi)
    powolnyZegar(3)
    for (let i = 0; i < 40 && dlugi.stops.length < 3; i++) {
      g.stop(`Nowy ${i}`, 400 + i * 4, 90)
      g.run(5)
    }
    expect(dlugi.stops.length).toBeGreaterThan(2)
  })

  it('kto stoi bez drogi, wchodzi przed tych, którzy i tak jeżdżą', () => {
    const {g, dlugi, krotki} = dwieSieci()
    const stacje = [...g.world.stations.values()]
    automat(dlugi, stacje.slice(0, 2))
    automat(krotki, stacje.slice(-2))
    const nowy = g.stop('Środek', 40, 60)
    dopilnuj(g.game, dlugi)
    dopilnuj(g.game, krotki, true)
    g.run(1)
    expect(krotki.stops).toContain(nowy.id)
  })
})

import {describe, expect, it} from 'vitest'
import type {Building, Player} from '../src/server/types.ts'
import {VEHICLE_LIST} from '../src/shared/catalog/vehicles.ts'
import {chunkAt, type Point} from '../src/shared/geo.ts'
import {TICK_MS} from '../src/shared/protocol.ts'
import {joinWire} from '../src/shared/wire.ts'
import {layLine, LINE, TestGame} from './pomoc.ts'
import {steps} from './sklepy-pomoc.ts'

/** ILU=1000 npx vitest run tests/pomiar.test.ts; bez zmiennej to szybki test, że duży świat w ogóle chodzi */
const PLAYERS = Number(process.env.ILU ?? 150)

const observatory = (g: TestGame, p: Player, near?: Point): Building =>
  Object.assign(steps.addShop(g, 'obserwatorium', p.id, near), {staff: 1})
const longest = (times: number[]): string =>
  `${times.length} taktów, średnio ${(times.reduce((a, b) => a + b, 0) / times.length).toFixed(1)} ms, najdłuższe ${times
    .toSorted((a, b) => b - a)
    .slice(0, 5)
    .map(n => n.toFixed(1))
    .join(' ')} ms`

describe('duży świat', () => {
  it(`${PLAYERS} chodzących graczy i ${PLAYERS * 2} pociągów na liniach z semaforami mieści się w takcie`, () => {
    const g = new TestGame()
    const ala = g.join('ala')
    const home = g.world.towns.get(g.world.spawnTown!)!
    const towns = [...g.world.towns.values()]
    const people = Array.from({length: PLAYERS}, (_, i) => {
      const one = g.join(`gracz ${i}`)
      // Połowa siedzi w pierwszym mieście, reszta jest rozrzucona po okolicy
      const town = i % 2 ? home : towns[i % towns.length]!
      g.put(one, town.x, town.y)
      return one
    })
    const fast = VEHICLE_LIST.filter(v => v.class === 'zespol' && v.traction !== 'elektryczny' && v.traction !== 'reczny')
    people.forEach((one, i) => {
      const [col, row] = [(i % 5) - 2, Math.floor(i / 5) - PLAYERS / 10]
      const types = [fast[i % fast.length]!.id, fast[(i * 7 + 1) % fast.length]!.id]
      layLine(g, one.id, home.id, home.x + col * (LINE + 4), Math.round(home.y + row * 3), types)
    })
    let bytes = 0
    const step = (tick: number): number => {
      g.now += TICK_MS
      const from = performance.now()
      for (const one of people)
        g.game.walk(one.id, one.x + Math.sin(tick / 9 + one.id) * 0.3, one.y + Math.cos(tick / 9 + one.id) * 0.3, false)
      g.game.step()
      const motion = g.game.takeMotion()
      for (const s of g.game.sessions.values()) {
        const parts: Uint8Array[] = []
        for (const key of s.chunks) {
          const part = motion.get(key)
          if (part) parts.push(part)
        }
        if (parts.length) bytes += joinWire(g.now, parts).length
      }
      return performance.now() - from
    }
    const times = Array.from({length: 300}, (_, tick) => {
      g.sent.length = 0
      return step(tick)
    })
    const running = [...g.world.trains.values()].filter(t => t.motion.v > 0).length
    // Pierwszy takt zakłada mapę torów i semaforów, a potem liczy się już tylko to, co się rusza
    const [first] = times.splice(0, 1)
    times.sort((a, b) => a - b)
    const mean = times.reduce((a, b) => a + b, 0) / times.length
    const p99 = times[Math.floor(times.length * 0.99)]!
    const perPlayer = (bytes / people.length / (times.length * TICK_MS)) * 1000
    // Ktoś otwiera obserwatorium tam, gdzie jeszcze nikogo nie było, a reszta gra dalej
    const b = observatory(g, ala, g.world.gen.nearestVillage(home.x + 1500, home.y)!)
    const survey: number[] = []
    while (!b.surveyed) survey.push(step(300 + survey.length))
    const reveal = `przy odkrywaniu mapy ${longest(survey)}`
    const summary = `takt średnio ${mean.toFixed(1)} ms, p99 ${p99.toFixed(1)} ms, pierwszy ${first!.toFixed(0)} ms, ${(perPlayer / 1024).toFixed(1)} KB/s na gracza, jedzie ${running}, ${reveal}`
    if (process.env.ILU)
      throw new Error(`POMIAR ${PLAYERS}: ${summary}, kawałek startowy ogląda ${g.game.watched.get(chunkAt(home.x, home.y))}`)
    expect(p99, summary).toBeLessThan(TICK_MS)
    expect(running).toBeGreaterThan(PLAYERS / 2)
  })

  it('obserwatorium odkrywa mapę po trochu, a nie w jednym takcie', () => {
    // Te same takty kilka razy: w najspokojniejszym przebiegu widać, ile trwają, gdy nikt inny nie zajmuje procesora
    const runs = Array.from({length: process.env.ILU ? 12 : 1}, () => {
      const g = new TestGame()
      const b = observatory(g, g.join('ala'))
      const times: number[] = []
      while (!b.surveyed) {
        g.now += TICK_MS
        const from = performance.now()
        g.game.step()
        times.push(performance.now() - from)
      }
      return times
    })
    const calm = runs.toSorted((a, b) => Math.max(...a) - Math.max(...b))[0]!
    if (process.env.ILU) throw new Error(`POMIAR obserwatorium: ${longest(calm)}`)
    expect(calm.length).toBeGreaterThan(10)
  })
})

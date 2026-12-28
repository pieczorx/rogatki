import {describe, expect, it} from 'vitest'
import {VEHICLE_LIST} from '../src/shared/catalog/vehicles.ts'
import {chunkAt} from '../src/shared/geo.ts'
import {TICK_MS} from '../src/shared/protocol.ts'
import {joinWire} from '../src/shared/wire.ts'
import {layLine, LINE, TestGame} from './pomoc.ts'

/** ILU=1000 npx vitest run tests/pomiar.test.ts; bez zmiennej to szybki test, że duży świat w ogóle chodzi */
const PLAYERS = Number(process.env.ILU ?? 150)
describe('duży świat', () => {
  it(`${PLAYERS} chodzących graczy i ${PLAYERS * 2} pociągów na liniach z semaforami mieści się w takcie`, () => {
    const g = new TestGame()
    g.join('ala')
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
    const times: number[] = []
    let bytes = 0
    for (let tick = 0; tick < 300; tick++) {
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
      times.push(performance.now() - from)
      g.sent.length = 0
    }
    const running = [...g.world.trains.values()].filter(t => t.motion.v > 0).length
    // Pierwszy takt zakłada mapę torów i semaforów, a potem liczy się już tylko to, co się rusza
    const [first] = times.splice(0, 1)
    times.sort((a, b) => a - b)
    const mean = times.reduce((a, b) => a + b, 0) / times.length
    const p99 = times[Math.floor(times.length * 0.99)]!
    const perPlayer = (bytes / people.length / (times.length * TICK_MS)) * 1000
    const summary = `takt średnio ${mean.toFixed(1)} ms, p99 ${p99.toFixed(1)} ms, pierwszy ${first!.toFixed(0)} ms, ${(perPlayer / 1024).toFixed(1)} KB/s na gracza, jedzie ${running}`
    if (process.env.ILU)
      throw new Error(`POMIAR ${PLAYERS}: ${summary}, kawałek startowy ogląda ${g.game.watched.get(chunkAt(home.x, home.y))}`)
    expect(p99, summary).toBeLessThan(TICK_MS)
    expect(running).toBeGreaterThan(PLAYERS / 2)
  })
})

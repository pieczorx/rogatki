import {describe, expect, it} from 'vitest'
import {specOf} from '../src/server/sim/trains.ts'
import {VEHICLE_LIST} from '../src/shared/catalog/vehicles.ts'
import {chunkAt} from '../src/shared/geo.ts'
import {TICK_MS} from '../src/shared/protocol.ts'
import {joinWire} from '../src/shared/wire.ts'
import {buyFirst, firstLine, TestGame} from './pomoc.ts'

/** ILU=1000 npx vitest run tests/pomiar.test.ts; bez zmiennej to szybki test, że duży świat w ogóle chodzi */
const PLAYERS = Number(process.env.ILU ?? 150)

describe('duży świat', () => {
  it(`${PLAYERS} chodzących graczy i ${PLAYERS * 2} pociągów mieści się w takcie`, () => {
    const g = new TestGame()
    const p = g.join('ala')
    const line = firstLine(g, p)
    const t = buyFirst(g, p, line)
    p.level = 30
    p.money = 1e9
    g.do(p, {t: 'zatrudnij', train: t.id, stops: [line.a.id, line.b.id]})
    const towns = [...g.world.towns.values()]
    const people = Array.from({length: PLAYERS}, (_, i) => {
      const one = g.join(`gracz ${i}`)
      // Połowa siedzi w pierwszym mieście, reszta jest rozrzucona po okolicy
      const town = i % 2 ? line.from : towns[i % towns.length]!
      g.put(one, town.x, town.y)
      return one
    })
    // Pociągi to kopie pierwszego, każdy w swoim miejscu kursu
    const fast = VEHICLE_LIST.filter(v => v.class === 'zespol' && v.traction !== 'elektryczny')
    for (let i = 0; i < PLAYERS * 2; i++) {
      const copy = structuredClone(t)
      copy.id = g.world.newId()
      copy.owner = people[i % PLAYERS]!.id
      copy.cars = [{type: fast[i % fast.length]!.id}]
      g.world.addTrain(copy)
      specOf(copy)
    }
    const times: number[] = []
    let bytes = 0
    for (let tick = 0; tick < 200; tick++) {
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
    times.sort((a, b) => a - b)
    const mean = times.reduce((a, b) => a + b, 0) / times.length
    const p99 = times[Math.floor(times.length * 0.99)]!
    const perPlayer = (bytes / people.length / (times.length * TICK_MS)) * 1000
    const summary = `takt średnio ${mean.toFixed(1)} ms, p99 ${p99.toFixed(1)} ms, ${(perPlayer / 1024).toFixed(1)} KB/s na gracza`
    if (process.env.ILU)
      throw new Error(`POMIAR ${PLAYERS}: ${summary}, kawałek startowy ogląda ${g.game.watched.get(chunkAt(line.from.x, line.from.y))}`)
    expect(p99, summary).toBeLessThan(TICK_MS)
  })
})

import {describe, expect, it} from 'vitest'
import type {Station, Train} from '../src/server/types.ts'
import {signalId} from '../src/server/world.ts'
import {VEHICLE_LIST} from '../src/shared/catalog/vehicles.ts'
import {chunkAt, type Dir} from '../src/shared/geo.ts'
import {TICK_MS} from '../src/shared/protocol.ts'
import {joinWire} from '../src/shared/wire.ts'
import {TestGame} from './pomoc.ts'

/** ILU=1000 npx vitest run tests/pomiar.test.ts; bez zmiennej to szybki test, że duży świat w ogóle chodzi */
const PLAYERS = Number(process.env.ILU ?? 150)
/** Tyle pól ma linia każdego gracza */
const LINE = 56

/** Linia z mijanką, czterema semaforami i dwoma pociągami, położona wprost na mapie, bez pytania o teren */
function layLine(g: TestGame, owner: number, town: number, x: number, y: number, types: readonly string[]): void {
  const w = g.world
  for (let i = 0; i < LINE; i++) w.link('rail', x + i, y, 2)
  w.link('rail', x + 20, y, 3)
  for (let i = 21; i < 33; i++) w.link('rail', x + i, y + 1, 2)
  w.link('rail', x + 33, y + 1, 1)
  const tiles = Array.from({length: LINE + 1}, (_, i) => ({x: x + i, y}))
  for (const q of tiles) w.setTrackOwner(q.x, q.y, owner)
  g.game.network.joined('rail', tiles)
  for (const [sx, sy, dir] of [
    [19, 0, 2],
    [33, 1, 1],
    [35, 0, 6],
    [21, 0, 6]
  ] as const)
    w.addSignal({id: signalId(x + sx, y + sy, dir), x: x + sx, y: y + sy, dir, owner, red: false})
  const stations = [0, LINE].map((i): Station => {
    const s = {id: w.newId(), name: 'Linia', layer: 'rail' as const, x: x + i, y, axis: 2 as Dir, side: 0 as Dir, level: 1, owner, town}
    const full = {...s, waiting: {}, cargo: {}}
    w.addStation(full)
    return full
  })
  types.forEach((type, i) => {
    const out: Dir = i ? 2 : 6
    const t: Train = {
      id: w.newId(),
      name: 'Pomiar',
      owner,
      layer: 'rail',
      cars: [{type}],
      motion: {x: x + (i ? LINE - 6 : 6), y, dirs: Array(6).fill(out), seg: 6, d: 0.5, v: 0, target: 0, acc: 1, brake: 3},
      groups: [],
      driver: {kind: 'maszynista', name: 'Zdzisław'},
      throttle: 1,
      steer: 0,
      stops: stations.map(s => s.id),
      next: i ? 0 : 1,
      route: [],
      status: 'stacja',
      waitUntil: 0,
      earned: 0
    }
    w.addTrain(t)
  })
}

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

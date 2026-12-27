import {describe, expect, it} from 'vitest'
import type {Dir} from '../src/shared/geo.ts'
import type {Motion} from '../src/shared/motion.ts'
import {joinWire, readWire, WireWriter} from '../src/shared/wire.ts'

const motion = (dirs: Dir[]): Motion => ({x: -8192, y: 8191, dirs, seg: 1, d: 0.707, v: 6.5, target: 14, acc: 1.9, brake: 3})

describe('zapis ruchu w bajtach', () => {
  it('oddaje graczy i pociągi po sklejeniu kilku kawałków', () => {
    const a = new WireWriter()
    const b = new WireWriter()
    a.player({id: 7, x: -120.25, y: 33.5, run: true})
    a.train(9, motion([2, 3, 4, 5, 7]))
    b.train(4_000_000_000, motion([0, 1]))
    b.player({id: 8, x: 8191.5, y: -8191.5, run: false})
    const steps = readWire(joinWire(1_800_000_000_123, [a.take(), b.take()]))
    expect(steps.time).toBe(1_800_000_000_123)
    expect(steps.players).toEqual([
      {id: 7, x: -120.25, y: 33.5, run: true},
      {id: 8, x: 8191.5, y: -8191.5, run: false}
    ])
    expect(steps.trains.map(t => t.id)).toEqual([9, 4_000_000_000])
    expect(steps.trains[0]!.motion).toMatchObject({x: -8192, y: 8191, dirs: [2, 3, 4, 5, 7], seg: 1, target: 14})
    expect(steps.trains[0]!.motion.d).toBeCloseTo(0.707, 3)
    expect(steps.trains[1]!.motion.dirs).toEqual([0, 1])
  })

  it('mieści długi skład i czyta go z wycinka większego bufora', () => {
    const dirs = Array.from({length: 301}, (_, i) => (i % 8) as Dir)
    const w = new WireWriter()
    w.train(1, motion(dirs))
    const joined = joinWire(5, [w.take()])
    expect(joined.length).toBeLessThan(200)
    // Socket.IO potrafi oddać bajty jako widok w środku cudzego bufora
    const shifted = new Uint8Array(joined.length + 11)
    shifted.set(joined, 11)
    expect(readWire(shifted.subarray(11)).trains[0]!.motion.dirs).toEqual(dirs)
    expect(w.size).toBe(0)
  })
})

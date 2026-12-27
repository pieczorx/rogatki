import {beforeEach, describe, expect, test} from 'vitest'
import {EYE_LEVEL, facing, FirstPerson, type Seat, shortest} from '../src/client/eyes.ts'
import {world} from '../src/client/world.ts'

const DT = 1 / 60
/** Kierunek patrzenia na mapie: x na wschód, y na południe */
const ahead = (yaw: number): [number, number] => [-Math.sin(yaw), -Math.cos(yaw)]
const walker = (o: Partial<{x: number; y: number; moving: boolean; run: boolean}> = {}) => ({
  x: 10.5,
  y: 10.5,
  moving: false,
  run: false,
  ...o
})
const seat = (o: Partial<Seat> = {}): Seat => ({x: 3, y: 4, z: 0.7, angle: 0, pitch: 0, roll: 0, ...o})

beforeEach(() => world.reset(7))

describe('kierunki', () => {
  test('maszynista patrzy tam, gdzie jedzie pociąg', () => {
    for (const angle of [0, 0.7, Math.PI / 2, Math.PI, -2.4]) {
      const [x, y] = ahead(facing(angle))
      expect(x).toBeCloseTo(Math.cos(angle))
      expect(y).toBeCloseTo(Math.sin(angle))
    }
  })

  test('obrót idzie krótszą stroną', () => {
    expect(shortest(0.1, -0.1)).toBeCloseTo(-0.2)
    expect(shortest(3, -3)).toBeCloseTo(Math.PI * 2 - 6)
    expect(shortest(0, Math.PI * 9.5)).toBeCloseTo(-Math.PI / 2)
  })
})

describe('widok z oczu', () => {
  test('stojąca postać patrzy z wysokości oczu i nie kołysze się', () => {
    const view = new FirstPerson()
    view.enter(0.4, false, false)
    for (let i = 0; i < 60; i++) view.look(DT, walker(), null, false)
    const e = view.look(DT, walker(), null, false)
    expect(e.x).toBeCloseTo(10.5)
    expect(e.z).toBeCloseTo(10.5)
    expect(e.y).toBeCloseTo(world.ground(10.5, 10.5) + EYE_LEVEL)
    expect(e.yaw).toBeCloseTo(0.4)
  })

  test('w marszu głowa chodzi góra-dół, a przy ograniczonym ruchu nie', () => {
    const swing = (reduced: boolean): number => {
      const view = new FirstPerson()
      view.enter(0, false, false)
      const heights = Array.from({length: 120}, () => view.look(DT, walker({moving: true, run: true}), null, reduced).y)
      return Math.max(...heights.slice(40)) - Math.min(...heights.slice(40))
    }
    expect(swing(false)).toBeGreaterThan(0.01)
    expect(swing(false)).toBeLessThan(0.05)
    expect(swing(true)).toBeCloseTo(0)
  })

  test('nie da się przekręcić głowy przez plecy ani wywinąć w górę', () => {
    const view = new FirstPerson()
    view.enter(0, true, false)
    view.turn(50, 50)
    const e = view.look(DT, walker(), seat(), false)
    expect(Math.abs(shortest(facing(0), e.yaw))).toBeLessThan(Math.PI)
    expect(e.pitch).toBeLessThan(Math.PI / 2)
  })

  test('po wejściu do pociągu patrzy się przed siebie, a po wyjściu tam, gdzie przez okno', () => {
    const view = new FirstPerson()
    view.enter(2, false, false)
    expect(view.look(DT, walker(), seat({angle: 1}), false).yaw).toBeCloseTo(facing(1))
    view.turn(0.5)
    const inside = view.look(DT, walker(), seat({angle: 1}), false).yaw
    expect(view.look(DT, walker(), null, false).yaw).toBeCloseTo(inside)
  })
})

describe('widok zza pleców', () => {
  test('kamera odsuwa się za postać i trzyma się nad ziemią', () => {
    const view = new FirstPerson()
    view.enter(0, false, true)
    let e = view.look(DT, walker(), null, false)
    for (let i = 0; i < 240; i++) e = view.look(DT, walker(), null, false)
    // Patrzymy na północ, więc kamera jest na południe od postaci
    expect(e.z - 10.5).toBeGreaterThan(1.3)
    expect(e.x).toBeCloseTo(10.5)
    expect(e.y).toBeGreaterThan(world.ground(e.x, e.z) + 0.15)
  })

  test('dom za plecami przysuwa kamerę, zamiast ją wpuścić do środka', () => {
    const view = new FirstPerson()
    view.enter(0, false, true)
    const occupied = world.occupied.bind(world)
    world.occupied = (x, y) => (x === 10 && y === 11) || occupied(x, y)
    try {
      let e = view.look(DT, walker(), null, false)
      for (let i = 0; i < 240; i++) e = view.look(DT, walker(), null, false)
      expect(e.z).toBeLessThan(11)
    } finally {
      world.occupied = occupied
    }
  })
})

import {beforeEach, describe, expect, test} from 'vitest'
import {EYE_LEVEL, facing, FirstPerson, oczyNa, type Seat, shortest} from '../src/client/eyes.ts'
import {odRazu} from '../src/client/render/batch.ts'
import {terrainMeshes} from '../src/client/render/terrain.ts'
import {WATER_LEVEL} from '../src/client/render/water.ts'
import {world} from '../src/client/world.ts'
import {CHUNK, chunkAt} from '../src/shared/geo.ts'
import {PERSON_TALL} from '../src/shared/skala.ts'
import {isWater} from '../src/shared/worldgen.ts'
import {TestGame} from './pomoc.ts'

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

describe('skala i brzeg', () => {
  test('oczy są na wysokości głowy człowieka, a nie głowy figurki, i trochę zależą od postaci', () => {
    expect(EYE_LEVEL).toBeGreaterThan(PERSON_TALL * 0.92)
    expect(EYE_LEVEL).toBeLessThan(PERSON_TALL * 1.02)
    // Bocian patrzy wyżej, a żaba niżej, ale nikt nie ma oczu przy ziemi ani nad autobusem
    const [zaba, ktos, bocian] = [oczyNa(0.12), oczyNa(0), oczyNa(0.5)]
    expect(zaba).toBeLessThan(ktos)
    expect(ktos).toBe(EYE_LEVEL)
    expect(bocian).toBeGreaterThan(ktos)
    expect(zaba / bocian).toBeGreaterThan(0.75)
  })

  test('przejście zza pleców do oczu prostuje wzrok', () => {
    const view = new FirstPerson()
    view.enter(0, false, true)
    const zza = view.look(DT, walker(), null, true).pitch
    view.przestaw(false)
    const oczy = view.look(DT, walker(), null, true).pitch
    expect(zza).toBeLessThan(oczy)
    expect(oczy).toBeGreaterThan(-0.1)
  })

  test('nad rzeką kamera nie zagląda pod ziemię ani pod taflę', () => {
    const g = new TestGame(undefined, 7)
    world.reset(7)
    // Kawałek z największą liczbą pól wody, które stykają się z lądem
    const brzegow = (cx: number, cy: number): number => {
      let n = 0
      for (let i = 1; i < CHUNK - 1; i += 2)
        for (let j = 1; j < CHUNK - 1; j += 2) {
          const [px, py] = [cx * CHUNK + i, cy * CHUNK + j]
          if (isWater(g.world.gen.kind(px, py)) && !isWater(g.world.gen.kind(px + 1, py))) n++
        }
      return n
    }
    let best = {cx: 0, cy: 0, n: -1}
    for (let cx = -8; cx <= 8; cx++)
      for (let cy = -8; cy <= 8; cy++) {
        const n = brzegow(cx, cy)
        if (n > best.n) best = {cx, cy, n}
      }
    expect(best.n).toBeGreaterThan(5)
    const [x0, y0] = [best.cx * CHUNK, best.cy * CHUNK]
    for (let dx = -CHUNK; dx <= CHUNK; dx += CHUNK)
      for (let dy = -CHUNK; dy <= CHUNK; dy += CHUNK) world.addChunk(g.game.chunkInfo(chunkAt(x0 + dx, y0 + dy)))
    const [ziemia] = odRazu(terrainMeshes(world.chunks.get(chunkAt(x0, y0))!)) as unknown as {
      geometry: {getAttribute(n: string): {array: Float32Array}}
    }[]
    // Trójkąty prosto z siatki, a nie z `world.relief`, z której korzysta kamera
    const tab = ziemia!.geometry.getAttribute('position').array
    const pola = new Map<number, number[]>()
    for (let i = 0; i < tab.length; i += 9) {
      const xs = [tab[i]!, tab[i + 3]!, tab[i + 6]!]
      const zs = [tab[i + 2]!, tab[i + 5]!, tab[i + 8]!]
      for (let a = Math.floor(Math.min(...xs)); a <= Math.floor(Math.max(...xs)); a++)
        for (let b = Math.floor(Math.min(...zs)); b <= Math.floor(Math.max(...zs)); b++) {
          const key = b * 100 + a
          const lista = pola.get(key)
          if (lista) lista.push(i)
          else pola.set(key, [i])
        }
    }
    const narysowana = (px: number, py: number): number => {
      const [a, b] = [px - x0, py - y0]
      let high = -Infinity
      for (const i of pola.get(Math.floor(b) * 100 + Math.floor(a)) ?? []) {
        const [ax, az, bx, bz, cx, cz] = [tab[i]!, tab[i + 2]!, tab[i + 3]!, tab[i + 5]!, tab[i + 6]!, tab[i + 8]!]
        const all = (bx - ax) * (cz - az) - (bz - az) * (cx - ax)
        if (Math.abs(all) < 1e-9) continue
        const p = ((a - ax) * (cz - az) - (b - az) * (cx - ax)) / all
        const q = ((bx - ax) * (b - az) - (bz - az) * (a - ax)) / all
        if (p >= 0 && q >= 0 && p + q <= 1) high = Math.max(high, tab[i + 1]! * (1 - p - q) + tab[i + 4]! * p + tab[i + 7]! * q)
      }
      return high
    }
    const view = new FirstPerson()
    let [woda, lad] = [0, 0]
    const zle: string[] = []
    for (let i = 3; i < CHUNK - 3; i += 0.37)
      for (let j = 3; j < CHUNK - 3; j += 0.37) {
        const at = {x: x0 + i, y: y0 + j}
        const mokro = isWater(world.kind(Math.floor(at.x), Math.floor(at.y)))
        if (mokro) woda++
        else lad++
        for (const behind of [false, true]) {
          view.enter(i, false, behind)
          let e = view.look(DT, walker(at), null, true)
          for (let k = 0; k < (behind ? 40 : 0); k++) e = view.look(DT, walker(at), null, true)
          const nad = e.y - Math.max(narysowana(e.x, e.z), isWater(world.kind(Math.floor(e.x), Math.floor(e.z))) ? WATER_LEVEL : -Infinity)
          if (nad < 0.04) zle.push(`${behind ? 'plecy' : 'oczy'} ${at.x.toFixed(2)},${at.y.toFixed(2)}: ${nad.toFixed(3)}`)
        }
      }
    expect(woda).toBeGreaterThan(200)
    expect(lad).toBeGreaterThan(200)
    expect(zle).toEqual([])
  })
})

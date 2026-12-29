import {afterEach, beforeEach, describe, expect, it} from 'vitest'
import {Scene} from 'three'
import {odRazu} from '../src/client/render/batch.ts'
import {Crossings} from '../src/client/render/crossings.ts'
import {berth, berthAt} from '../src/client/render/pobocze.ts'
import {signalSpot} from '../src/client/render/signals.ts'
import {stoi, tracksLayer} from '../src/client/render/tracks.ts'
import {world} from '../src/client/world.ts'
import {signalId} from '../src/server/world.ts'
import {OZDOBA_LIST} from '../src/shared/catalog/ozdoby.ts'
import {CHUNK, chunkAt, type Dir, DX, DY, type Point, tileKey} from '../src/shared/geo.ts'
import {isBuildable} from '../src/shared/worldgen.ts'
import {TestGame} from './pomoc.ts'

const {abs, atan2, cos, floor, hypot, max, sin} = Math
/** Tyle pól ma tor w teście */
const LONG = 40
/** Pół szerokości desek */
const DECK = 0.2

let g: TestGame
beforeEach(() => {
  g = new TestGame()
  world.reset(g.world.gen.seed)
  stoi.clear()
})
afterEach(() => {
  world.ozdoby.clear()
  world.signals.clear()
})

/** Szczere pole, na którym od `x, y` w stronę `d` zmieści się tor razem z poboczem */
function meadow(d: Dir): Point {
  const free = (x: number, y: number): boolean =>
    isBuildable(g.world.kind(x, y)) && !g.world.blocked(x, y) && !g.world.road(x, y) && !g.world.rail(x, y)
  for (let r = 0; r < 400; r++)
    for (const [x, y] of [
      [r * 3, 60],
      [-r * 3, -60],
      [60, r * 3],
      [-60, -r * 3]
    ] as const) {
      const all = Array.from({length: LONG}, (_, i) => i).every(i =>
        [-2, -1, 0, 1, 2].every(a => [-2, -1, 0, 1, 2].every(b => free(x + DX[d] * i + a, y + DY[d] * i + b)))
      )
      if (all) return {x, y}
    }
  throw new Error('Nie ma tak długiej łąki')
}

/** Kładzie tor i rysuje go tak jak gra, żeby słupy i znaki stanęły tam, gdzie naprawdę stają */
function lay(d: Dir, wire: boolean): Point {
  const at = meadow(d)
  for (let i = 0; i < LONG; i++) g.world.link('rail', at.x + DX[d] * i, at.y + DY[d] * i, d)
  const dir = ((d + 4) % 8) as Dir
  const [sx, sy] = [at.x + DX[d] * 20, at.y + DY[d] * 20]
  g.world.addSignal({id: signalId(sx, sy, dir), x: sx, y: sy, dir, owner: 1, red: false})
  const middle = {x: at.x + DX[d] * 20, y: at.y + DY[d] * 20}
  for (const dx of [-CHUNK, 0, CHUNK])
    for (const dy of [-CHUNK, 0, CHUNK]) world.addChunk(g.game.chunkInfo(chunkAt(middle.x + dx, middle.y + dy)))
  if (wire) for (const c of world.chunks.values()) c.rail.forEach((mask, i) => mask && (c.wire[i] = 1))
  for (const c of world.chunks.values()) odRazu(tracksLayer(c))
  return at
}

/** Ile miejsca zostaje między deskami a najbliższą rzeczą, gdy drezyna schodzi z szyn */
function room(x: number, z: number, angle: number, half: number, things: readonly number[], along0 = false): number {
  const place = berth(x, z, angle, half)!
  let least = Infinity
  for (let aside = 0; aside <= 1; aside += 0.02) {
    const [along, off] = berthAt(along0 ? {...place, along: 0} : place, aside)
    for (let i = 0; i < things.length; i += 3) {
      const [dx, dz] = [things[i]! - x, things[i + 1]! - z]
      const a = abs(dx * cos(angle) + dz * sin(angle) - along) - half
      const b = abs(dz * cos(angle) - dx * sin(angle) - off) - DECK
      least = Math.min(least, (a > 0 && b > 0 ? hypot(a, b) : max(a, b)) - things[i + 2]!)
    }
  }
  return least
}

describe('drezyna zdjęta z szyn', () => {
  const ways: [string, Dir][] = [
    ['na wschód', 2],
    ['na południe', 4],
    ['na ukos', 3]
  ]
  for (const [name, d] of ways)
    for (const wire of [false, true])
      it(`omija słupy, znaki, semafory i lampy przy torze ${name}${wire ? ' z trakcją' : ''}`, () => {
        const at = lay(d, wire)
        const lamp = OZDOBA_LIST.find(o => o.group === 'latarnie' && !o.mount)!
        const n = hypot(DX[d], DY[d])
        // Lampa po stronie znaków, żeby żadna strona nie była całkiem wolna
        const [lx, ly] = [at.x + DX[d] * 12 + 0.5, at.y + DY[d] * 12 + 0.5]
        for (const side of [1, -1])
          world.ozdoby.set(side + 5, {
            id: side + 5,
            type: lamp.id,
            x: lx - (DY[d] / n) * 0.7 * side,
            y: ly + (DX[d] / n) * 0.7 * side,
            turn: 0,
            owner: 1
          })
        const things = [...stoi.values()].flat()
        expect(things.length / 3).toBeGreaterThan(15)
        for (const s of world.signals.values()) {
          const spot = signalSpot(s.x, s.y, s.dir)
          things.push(spot.x, spot.z, 0.05)
        }
        for (const o of world.ozdoby.values()) things.push(o.x, o.y, lamp.solid ?? 0.06)
        let hits = 0
        for (let t = 4; t < LONG - 5; t += 0.13)
          for (const back of [0, Math.PI]) {
            const [x, z] = [at.x + 0.5 + DX[d] * t, at.y + 0.5 + DY[d] * t]
            const angle = atan2(DY[d], DX[d]) + back
            expect(room(x, z, angle, 0.45, things), `${t.toFixed(2)} pola od początku, zwrot ${back}`).toBeGreaterThan(0)
            if (room(x, z, angle, 0.45, things, true) <= 0) hits++
          }
        // Bez podjeżdżania po szynach czasem by w coś weszła, więc jest co sprawdzać
        expect(hits).toBeGreaterThan(0)
      })

  it('nie schodzi na sąsiedni tor ani na drogę', () => {
    const at = meadow(2)
    for (let i = 0; i < LONG; i++) {
      g.world.link('rail', at.x + i, at.y, 2)
      g.world.link('rail', at.x + i, at.y + 1, 2)
    }
    for (const dx of [-CHUNK, 0, CHUNK])
      for (const dy of [-CHUNK, 0, CHUNK]) world.addChunk(g.game.chunkInfo(chunkAt(at.x + 20 + dx, at.y + dy)))
    for (const c of world.chunks.values()) odRazu(tracksLayer(c))
    for (let t = 4; t < LONG - 5; t += 0.3) {
      const place = berth(at.x + t, at.y + 0.5, 0, 0.45)!
      expect(floor(at.y + 0.5 + berthAt(place, 1)[1])).toBe(at.y - 1)
    }
  })

  it('odjeżdża od rogatek, świateł i znaków przy przejeździe', () => {
    const at = meadow(2)
    const cross = {x: at.x + 20, y: at.y}
    for (let i = 0; i < LONG; i++) g.world.link('rail', at.x + i, at.y, 2)
    for (let i = -2; i < 2; i++) g.world.link('road', cross.x, at.y + i, 4)
    for (const dx of [-CHUNK, 0, CHUNK])
      for (const dy of [-CHUNK, 0, CHUNK]) world.addChunk(g.game.chunkInfo(chunkAt(cross.x + dx, at.y + dy)))
    for (const c of world.chunks.values()) odRazu(tracksLayer(c))
    // Do postawienia rogatek wystarczy scena; reszta potrzebna jest dopiero, gdy coś się dzieje
    new Crossings(new Scene(), {} as never, {} as never, () => {})
    for (const category of ['D', 'C', 'B', 'A'] as const) {
      world.emit('crossing', {...cross, category, sign: false, owner: 1, accidents: 0})
      const things = [...stoi.values()].flat()
      expect(stoi.get(`przejazd${tileKey(cross.x, cross.y)}`)!.length / 3, category).toBeGreaterThanOrEqual(2)
      for (let t = 17; t < 24; t += 0.11)
        for (const back of [0, Math.PI])
          expect(room(at.x + 0.5 + t, at.y + 0.5, back, 0.45, things), `${category}, ${t.toFixed(2)}`).toBeGreaterThan(0)
    }
  })

  it('czeka z wyborem miejsca, aż tor się narysuje', () => {
    expect(berth(0.5, 0.5, 0, 0.45)).toBeNull()
  })
})

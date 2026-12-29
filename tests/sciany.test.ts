import {describe, expect, it} from 'vitest'
import {sizeOf} from '../src/client/render/auta/flota.ts'
import {parkingNear} from '../src/server/sim/auta.ts'
import {autoType} from '../src/shared/catalog/auta.ts'
import {type Body, type DriveView, type Rig, roll} from '../src/shared/jazda.ts'
import {sequence} from '../src/shared/random.ts'
import {Terrain} from '../src/shared/worldgen.ts'
import {TestGame} from './pomoc.ts'

/** Osiedle: ulice co cztery pola, a między nimi domy z przerwami, zaułkami i dziedzińcami */
const osiedle = {
  kind: () => Terrain.GRASS,
  road: (x: number, y: number) => (x % 4 === 0 || y % 4 === 0 ? 0b1010101 : 0),
  blocked: (x: number, y: number) => x % 4 !== 0 && y % 4 !== 0 && (x * 7 + y * 13) % 5 !== 0,
  bridgeInfo: () => undefined,
  surface: () => 4
} as unknown as DriveView

/** Jak głęboko w ścianie siedzi najgorszy róg auta */
function wSciance(r: Rig, b: Body): number {
  let worst = 0
  for (const along of [b.front, b.back])
    for (const side of [-b.half, b.half]) {
      const [c, s] = [Math.cos(r.angle), Math.sin(r.angle)]
      const [x, y] = [r.x + c * along - s * side, r.y + s * along + c * side]
      const [tx, ty] = [Math.floor(x), Math.floor(y)]
      if (!osiedle.blocked(tx, ty)) continue
      const open = [
        [x - tx, tx - 1, ty],
        [tx + 1 - x, tx + 1, ty],
        [y - ty, tx, ty - 1],
        [ty + 1 - y, tx, ty + 1]
      ].flatMap(([far, nx, ny]) => (osiedle.blocked(nx!, ny!) ? [] : [far!]))
      worst = Math.max(worst, open.length ? Math.min(...open) : 1)
    }
  return worst
}

/** Kierowca bez prawa jazdy: gaz do dechy, a kierownica gdzie popadnie */
function szalej(id: string, seed: number, body?: Body): {worst: number; often: number; stuck: number; far: number} {
  const random = sequence(seed)
  const type = autoType(id)
  const size = sizeOf(id)
  const r: Rig = {x: 40.5, y: 42.5, angle: Math.PI / 2, v: 0, side: 0, wheel: 0}
  let [worst, deep, still, stuck, far] = [0, 0, 0, 0, 0]
  let p = {gas: 1, brake: 0, wheel: 0, hand: false}
  const n = 60 * 60
  for (let i = 0; i < n; i++) {
    if (i % 40 === 0) {
      const back = random() < 0.3
      p = {gas: back ? 0 : 1, brake: back ? 1 : 0, wheel: Math.round(random() * 2 - 1), hand: random() < 0.1}
    }
    const {moved} = roll(r, p, type, osiedle, 1 / 60, false, body)
    far += moved
    still = moved > 0.002 ? 0 : still + 1
    stuck = Math.max(stuck, still / 60)
    const w = wSciance(r, size)
    worst = Math.max(worst, w)
    if (w > 0.05) deep++
  }
  return {worst, often: deep / n, stuck, far}
}

/** Zwykły kierowca: jedzie ulicami od skrzyżowania do skrzyżowania i zwalnia przed zakrętem. Ile pól dalej był po minucie. */
function jedz(id: string, seed: number, body?: Body): {pola: number; worst: number} {
  const random = sequence(seed)
  const type = autoType(id)
  const r: Rig = {x: 40.5, y: 40.5, angle: 0, v: 0, side: 0, wheel: 0}
  let [cx, cy, dir] = [44, 40, 0]
  let [pola, worst] = [0, 0]
  for (let i = 0; i < 60 * 60; i++) {
    const [tx, ty] = [cx + 0.5, cy + 0.5]
    if (Math.hypot(tx - r.x, ty - r.y) < 0.55) {
      pola += 4
      dir = (dir + [0, 0, 1, 3][Math.floor(random() * 4)]!) % 4
      cx += [4, 0, -4, 0][dir]!
      cy += [0, 4, 0, -4][dir]!
    }
    const way = Math.atan2(ty - r.y, tx - r.x)
    const off = Math.atan2(Math.sin(way - r.angle), Math.cos(way - r.angle))
    const near = Math.hypot(tx - r.x, ty - r.y) < 1.6
    const most = Math.abs(off) > 0.5 ? 1.2 : near ? 2 : 5
    const p = {gas: r.v < most ? 1 : 0, brake: r.v > most + 0.5 ? 0.7 : 0, wheel: Math.max(-1, Math.min(1, off * 2.5)), hand: false}
    roll(r, p, type, osiedle, 1 / 60, false, body)
    worst = Math.max(worst, wSciance(r, sizeOf(id)))
  }
  return {pola, worst}
}

describe('auta i ściany', () => {
  const AUTA = ['maluch', 'polonez', 'teslunia-x', 'autobus', 'autokar', 'tirowicz', 'radiowoz']

  it('zderzak nie wjeżdża w dom, choćby kierowca bardzo się starał', () => {
    for (const id of AUTA) {
      const long = sizeOf(id).front > 0.45
      for (const seed of [1, 2, 3]) {
        const bez = szalej(id, seed)
        const {worst, often, stuck, far} = szalej(id, seed, sizeOf(id))
        // Bez nadwozia ta sama jazda kończy się w cudzym salonie, więc test naprawdę coś mierzy
        expect(bez.often, id).toBeGreaterThan(0.02)
        // Ciężarówka w zaułku nie ma się dokąd odsunąć i wtedy woli zostać w ścianie, niż utknąć
        expect(often, id).toBeLessThan(long ? 0.08 : 0.005)
        if (!long) expect(worst, id).toBeLessThan(0.12)
        expect(stuck, id).toBeLessThan(5)
        expect(far, id).toBeGreaterThan(15)
      }
    }
  })

  it('zwykła jazda ulicami jest tak samo szybka jak bez ścian w zderzaku', () => {
    for (const id of AUTA) {
      const [bez, z] = [undefined, sizeOf(id)].map(b => [1, 2, 3].map(seed => jedz(id, seed, b)))
      const pola = (q: typeof bez): number => q!.reduce((n, j) => n + j.pola, 0)
      expect(pola(z), id).toBeGreaterThan(pola(bez) * 0.88)
      for (const j of z!) expect(j.worst, id).toBeLessThan(0.06)
    }
  })

  it('zaparkowane auto stoi całe na wolnym polu, także ciężarówka w środku wsi', () => {
    const g = new TestGame()
    const town = g.world.towns.get(g.world.spawnTown!)!
    let ile = 0
    for (const id of ['maluch', 'tirowicz', 'autokar']) {
      const {front} = sizeOf(id)
      for (let i = 0; i < 40; i++) {
        const spot = parkingNear(g.game, town.x + ((i * 5) % 17) - 8, town.y + ((i * 3) % 17) - 8, id)
        if (!spot) continue
        ile++
        for (const l of [front, -front]) {
          const [x, y] = [Math.floor(spot.x + Math.cos(spot.angle) * l), Math.floor(spot.y + Math.sin(spot.angle) * l)]
          expect(g.world.blocked(x, y), `${id} ${x},${y}`).toBe(false)
        }
      }
    }
    expect(ile).toBeGreaterThan(80)
  })
})

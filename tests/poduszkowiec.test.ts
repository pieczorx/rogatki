import {describe, expect, it} from 'vitest'
import {kursStatku, obejmij} from '../src/server/sim/promy.ts'
import {armadaOf, getOff, getOn, steerStatek} from '../src/server/sim/statki.ts'
import type {Player, Statek} from '../src/server/types.ts'
import {statekType} from '../src/shared/catalog/statki.ts'
import {type Dir, DX, DY, type Point, SIDES, tileKey} from '../src/shared/geo.ts'
import {sequence} from '../src/shared/random.ts'
import {naLadzie, PLAZA, reefAt} from '../src/shared/zegluga.ts'
import {isWater, Terrain} from '../src/shared/worldgen.ts'
import {TestGame} from './pomoc.ts'
import {statek} from './promy-pomoc.ts'

interface Brzeg extends Point {
  /** W którą stronę jest ląd */
  d: Dir
}

/** Prosty, goły brzeg jeziora: `x, y` to ostatnie pole wody */
function plaza(g: TestGame): Brzeg {
  const {view} = armadaOf(g.game)
  const los = sequence(4)
  const goly = (x: number, y: number): boolean => {
    const k = view.kind(x, y)
    return (k === Terrain.BEACH || k === Terrain.GRASS || k === Terrain.FIELD) && !view.blocked(x, y) && !view.road(x, y) && !view.rail(x, y)
  }
  for (let i = 0; i < 400_000; i++) {
    const [x, y] = [Math.floor((los() - 0.5) * 2000), Math.floor((los() - 0.5) * 2000)]
    if (g.world.gen.kind(x, y) !== Terrain.LAKE) continue
    for (const d of SIDES) {
      const at = (wzdluz: number, bok: number): [number, number] => [x + DX[d] * wzdluz - DY[d] * bok, y + DY[d] * wzdluz + DX[d] * bok]
      const pas = [-2, -1, 0, 1, 2]
      const lad = pas.every(b => [1, 2, 3, 4, 5, 6].every(k => goly(...at(k, b))))
      if (lad && pas.every(b => [0, -1, -2, -3, -4, -5].every(k => isWater(view.kind(...at(k, b)))))) return {x, y, d}
    }
  }
  throw new Error('Nie ma takiego brzegu')
}

/** Płynie prosto na ląd, aż coś go zatrzyma; oddaje, ile pól od wody stanął środek kadłuba */
function naLad(g: TestGame, p: Player, s: Statek, {x, y, d}: Brzeg, ile = 12): number {
  const angle = Math.atan2(DY[d], DX[d])
  Object.assign(s, {angle})
  g.world.moveStatek(s, x + 0.5 - DX[d] * 3, y + 0.5 - DY[d] * 3)
  getOn(g.game, p, s)
  const far = (): number => (s.x - x - 0.5) * DX[d] + (s.y - y - 0.5) * DY[d] - 0.5
  for (let i = 0; i < ile * 10; i++) {
    g.run(0.1)
    steerStatek(g.game, p, s.x + DX[d] * 0.1, s.y + DY[d] * 0.1, angle, 1)
  }
  return far()
}

function gra(): {g: TestGame; p: Player; brzeg: Brzeg; lodz: (type: string) => Statek} {
  const g = new TestGame(undefined, 5)
  const p = g.join('ala')
  p.level = 40
  p.money = 1e9
  const brzeg = plaza(g)
  g.put(p, brzeg.x + DX[brzeg.d] * 2, brzeg.y + DY[brzeg.d] * 2)
  return {g, p, brzeg, lodz: type => statek(g, p, type, {x: brzeg.x - DX[brzeg.d] * 3, y: brzeg.y - DY[brzeg.d] * 3} as never)}
}

describe('poduszkowiec', () => {
  it('wyjeżdża na plażę, a zwykła łódka staje na brzegu', () => {
    const {g, p, brzeg, lodz} = gra()
    const s = lodz('poduszkowiec')
    const far = naLad(g, p, s, brzeg)
    expect(naLadzie(g.world, statekType('poduszkowiec'), s)).toBe(true)
    // Cały kadłub zostaje przy wodzie: dalej niż na trzy pola nie wyjedzie
    expect(far + statekType('poduszkowiec').length / 2).toBeGreaterThan(PLAZA - 0.5)
    expect(far + statekType('poduszkowiec').length / 2).toBeLessThanOrEqual(PLAZA + 0.1)
    // Schodzi się suchą nogą
    getOff(g.game, p)
    expect(g.game.canStand(p.x, p.y)).toBe(true)

    const k = lodz('kajak')
    expect(naLad(g, p, k, brzeg)).toBeLessThan(0)
    getOff(g.game, p)
  })

  it('przystanie i trasy kapitana liczą się dalej tylko po wodzie', () => {
    const {g, brzeg} = gra()
    const {view} = armadaOf(g.game)
    const type = statekType('poduszkowiec')
    const [px, py] = [brzeg.x + DX[brzeg.d] + 0.5, brzeg.y + DY[brzeg.d] + 0.5]
    expect(reefAt(view, type, px, py)).toBe('brzeg')
    expect(reefAt(view, type, px, py, g.game.time)).toBeNull()
    // Dalej od wody, na drodze i na czyimś podwórku nie ma czego szukać
    expect(reefAt(view, type, brzeg.x + DX[brzeg.d] * 5 + 0.5, brzeg.y + DY[brzeg.d] * 5 + 0.5, g.game.time)).toBe('brzeg')
    g.world.occupied.set(tileKey(brzeg.x + DX[brzeg.d], brzeg.y + DY[brzeg.d]), -5)
    expect(reefAt(view, type, px, py, g.game.time)).not.toBeNull()
  })

  it('gdy ktoś zabuduje plażę, holownik spycha go na wodę, a kapitan zaczyna też od wody', () => {
    const {g, p, brzeg, lodz} = gra()
    const s = lodz('poduszkowiec')
    naLad(g, p, s, brzeg)
    getOff(g.game, p)
    g.run(12)
    const wody = (): boolean => isWater(g.world.kind(Math.floor(s.x), Math.floor(s.y)))
    expect(wody()).toBe(false)
    g.world.occupied.set(tileKey(Math.floor(s.x), Math.floor(s.y)), -5)
    g.run(6)
    expect(wody()).toBe(true)

    const q = lodz('poduszkowiec')
    g.world.moveStatek(q, brzeg.x + DX[brzeg.d] + 0.5, brzeg.y + DY[brzeg.d] + 0.5)
    kursStatku(g.game, q)
    obejmij(g.game, q)
    expect(isWater(g.world.kind(Math.floor(q.x), Math.floor(q.y)))).toBe(true)
  })
})

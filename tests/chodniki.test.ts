import {beforeEach, describe, expect, it} from 'vitest'
import {type Corner, exits, same} from '../src/client/render/chars/pavement.ts'
import {Shape} from '../src/client/render/kit.ts'
import {pave} from '../src/client/render/models/nawierzchnie.ts'
import {driveRoute} from '../src/server/sim/trasa.ts'
import type {Player} from '../src/server/types.ts'
import {RUN_SPEED} from '../src/shared/balance.ts'
import {autoType} from '../src/shared/catalog/auta.ts'
import {type GearId, gearPace, GEARS} from '../src/shared/characters.ts'
import {CAR_ROADS, carMask, footAt, footMask, OFF_ROAD, plazaAt, ROADS, roadType, strideAt, WALKWAYS} from '../src/shared/drogi.ts'
import {bit, DX, DY, type Point, SIDES} from '../src/shared/geo.ts'
import {onZebra, paceAt, topAt} from '../src/shared/jazda.ts'
import {onLane} from '../src/shared/ozdoby.ts'
import {Terrain} from '../src/shared/worldgen.ts'
import {TestGame} from './pomoc.ts'

const idOf = (key: string): number => ROADS.find(r => r.key === key)!.id
const [ASFALT, PLYTKI, ROWEROWA, DEPTAK] = [idOf('asfalt'), idOf('plytki'), idOf('rowerowa'), idOf('deptak')]

let g: TestGame
let p: Player
let at: Point

const line = (dx: number, dy: number, n: number, x = 0, y = 0): [number, number][] =>
  Array.from({length: n}, (_, i) => [at.x + x + dx * i, at.y + y + dy * i])

beforeEach(() => {
  g = new TestGame()
  g.run(0.1)
  p = g.join('ala')
  p.level = 30
  p.money = 1e7
  // Goła łąka bez dróg, żeby wynik nie zależał od generatora
  const free = (q: Point): boolean => {
    for (let x = -14; x <= 14; x++) for (let y = -14; y <= 14; y++) if (g.world.road(q.x + x, q.y + y)) return false
    return true
  }
  at = [40, 80, 120, 160, 200, 240].flatMap(x => [0, 60, 120, 180].map(y => ({x, y}))).find(free)!
  g.world.kind = () => Terrain.GRASS
  g.world.blocked = () => false
  g.put(p, at.x, at.y)
})

describe('chodnik', () => {
  it('jest z czego wybierać, a auto po żadnym nie poszaleje', () => {
    expect(WALKWAYS.length).toBeGreaterThanOrEqual(7)
    const worst = Math.min(...CAR_ROADS.map(r => r.grip))
    for (const type of ['maluch'].map(autoType))
      for (const w of WALKWAYS) {
        expect(w.grip, w.key).toBeLessThan(worst)
        expect(w.limit, w.key).toBeLessThan(OFF_ROAD.limit)
        expect(w.krok, w.key).toBeGreaterThan(1)
        expect(topAt(type, {road: true, ...w}), w.key).toBeLessThan(RUN_SPEED)
      }
  })

  it('przez ulicę maluje pasy, a nie zamyka jej', () => {
    g.do(p, {t: 'droga', path: line(1, 0, 9, -4), kind: ASFALT})
    g.do(p, {t: 'droga', path: line(0, 1, 7, 0, -3), kind: PLYTKI})
    const w = g.world
    expect(w.surface(at.x, at.y)).toBe(ASFALT)
    expect(footAt(w, at.x, at.y - 1)).toBe(true)
    expect(carMask(w, at.x, at.y)).toBe(bit(2) | bit(6))
    expect(carMask(w, at.x, at.y - 1)).toBe(0)
    expect(onZebra(w, at.x + 0.5, at.y + 0.5)).toBe(true)
    expect(onLane(w, at.x + 0.5, at.y - 0.5)).toBe(false)
    expect(g.refusal(p, {t: 'droga', path: line(1, 0, 4, -3), kind: DEPTAK})).toContain('Chodnik idzie obok')
    // Droga po chodniku to już droga
    g.do(p, {t: 'droga', path: line(1, 0, 5, -2, -2), kind: 0})
    expect(w.surface(at.x, at.y - 2)).toBe(0)
    expect(w.surface(at.x, at.y - 1)).toBe(PLYTKI)
  })

  it('kurier, radiowóz i taksówka jadą ulicą dookoła, a nie deptakiem na skróty', () => {
    // Ulica w podkowę, a między jej końcami deptak
    g.do(p, {t: 'droga', path: [...line(0, 1, 6, -4), ...line(1, 0, 8, -3, 5), ...line(0, -1, 5, 4, 4)], kind: ASFALT})
    g.do(p, {t: 'droga', path: line(1, 0, 9, -4), kind: DEPTAK})
    const route = driveRoute(g.world, {x: at.x - 3.5, y: at.y + 0.5}, {x: at.x + 4.5, y: at.y + 0.5})!
    expect(route.length).toBeGreaterThan(15)
    expect(route.some(q => footAt(g.world, q.x, q.y))).toBe(false)
  })

  it('po chodniku wolno iść szybciej, a obok niego nie', () => {
    g.do(p, {t: 'droga', path: line(1, 0, 13, -6), kind: DEPTAK})
    const {krok} = roadType(DEPTAK)
    const dash = (y: number, pace: number, steps: number): number => {
      g.put(p, at.x - 6, at.y + y)
      g.run(3)
      const from = p.x
      for (let i = 0; i < steps; i++) {
        g.run(0.1)
        g.game.walk(p.id, p.x + pace * 0.1, p.y, true)
      }
      return p.x - from
    }
    expect(dash(0, RUN_SPEED * krok!, 25)).toBeCloseTo(RUN_SPEED * krok! * 2.5, 1)
    // Serwer ma zapas na spóźnione wieści, więc oszustwo wychodzi dopiero po chwili
    expect(dash(3, RUN_SPEED * 1.6, 80)).toBeLessThan(RUN_SPEED * 1.6 * 8 - 3)
  })

  it('rower lubi ścieżkę rowerową, a sankom wszystko jedno', () => {
    g.do(p, {t: 'droga', path: line(1, 0, 3), kind: ROWEROWA})
    const pace = (gear: GearId, y = at.y): number => gearPace(gear, paceAt(g.world, at.x + 0.5, y + 0.5)) * strideAt(g.world, at.x, y, gear)
    for (const id of ['rower', 'hulajnoga', 'kolarka', 'rolki'] as const) {
      expect(pace(id), id).toBeCloseTo(GEARS[id].speed * 1.25)
      expect(pace(id, at.y + 4), id).toBe(GEARS[id].field)
    }
    for (const id of ['sanki', 'motocykl', 'quad'] as const) expect(pace(id), id).toBe(GEARS[id].field)
    // Nikt nie zsiada z roweru, żeby iść szybciej
    for (const w of WALKWAYS) {
      g.do(p, {t: 'droga', path: line(1, 0, 3, 0, 8 + w.id * 2), kind: w.id})
      const y = at.y + 8 + w.id * 2
      expect(footAt(g.world, at.x, y), w.key).toBe(true)
      for (const id of Object.keys(GEARS) as GearId[]) expect(pace(id, y), `${w.key} ${id}`).toBeGreaterThan(w.krok!)
    }
    expect(strideAt(g.world, at.x, at.y, null)).toBe(1.1)
    expect(strideAt(g.world, at.x, at.y + 4, null)).toBe(1)
  })

  it('żaden chodnik nie jest dla kółek gorszy od trawy', () => {
    for (const w of WALKWAYS)
      for (const id of Object.keys(GEARS) as GearId[])
        expect(gearPace(id, {road: true, ...w}), `${w.key} ${id}`).toBe(Math.max(1.05, GEARS[id].field))
  })

  it('dwa pasy obok siebie robią plac, a dwie ścieżki rowerowe zostają dwiema ścieżkami', () => {
    for (const y of [0, 1]) g.do(p, {t: 'droga', path: line(1, 0, 3, 0, y), kind: DEPTAK})
    for (const y of [5, 6]) g.do(p, {t: 'droga', path: line(1, 0, 3, 0, y), kind: ROWEROWA})
    const w = g.world
    expect(w.road(at.x + 1, at.y) & bit(4)).toBe(0)
    expect(footMask(w, at.x + 1, at.y)).toBe(bit(2) | bit(4) | bit(6))
    expect(plazaAt(w, at.x + 1, at.y, 3)).toBe(true)
    expect(plazaAt(w, at.x + 1, at.y, 1)).toBe(false)
    expect(footMask(w, at.x + 1, at.y + 5)).toBe(bit(2) | bit(6))
  })

  it('po placu przechodzień idzie w każdą stronę, a przez jezdnię tylko po pasach', () => {
    const c: Corner = {x: 0, y: 0, cx: -1, cy: -1}
    const mask = (): number => bit(2) | bit(6)
    const over: Corner = {...c, cy: 1}
    expect(exits(c, mask).some(q => same(q, over))).toBe(false)
    expect(exits(c, mask, true).some(q => same(q, over))).toBe(true)
  })
})

describe('model chodnika', () => {
  const FLAT = [0, 0, 0, 0, 0, 0, 0, 0]
  it.each(WALKWAYS.map(w => [w.key, w] as const))('%s mieści się na swoim polu i w budżecie, jakkolwiek się skręci', (_, w) => {
    for (let m = 0; m < 16; m++)
      for (const plaza of [false, true]) {
        const mask = SIDES.reduce<number>((sum, d, i) => sum | (m & (1 << i) ? bit(d) : 0), 0)
        const s = new Shape()
        pave({s, x: 5, y: 9, mask, level: 0, rise: FLAT}, w, {high: true, around: {plaza: () => plaza, reach: d => (d === 2 ? 0.2 : 0)}})
        expect(s.vertices / 3, `${m} ${plaza}`).toBeLessThan(800)
        expect(s.vertices, `${m} ${plaza}`).toBeGreaterThan(30)
        expect(s.position.every(Number.isFinite), `${m} ${plaza}`).toBe(true)
        for (let i = 0; i < s.position.length; i += 3) {
          const [u, y, v] = [s.position[i]! - 5.5, s.position[i + 1]!, s.position[i + 2]! - 9.5]
          expect(Math.abs(v), `${m} ${plaza}`).toBeLessThanOrEqual(0.53)
          expect(u, `${m} ${plaza}`).toBeLessThanOrEqual(mask & bit(2) ? 0.73 : 0.53)
          expect(u, `${m} ${plaza}`).toBeGreaterThanOrEqual(-0.53)
          expect(y, `${m} ${plaza}`).toBeLessThan(0.1)
        }
      }
  })

  it('plac nie ma dziur: środek każdego kawałka pola jest przykryty', () => {
    for (const w of WALKWAYS.filter(q => !q.kolka)) {
      const s = new Shape()
      const mask = SIDES.reduce<number>((sum, d) => sum | bit(d), 0)
      pave({s, x: 0, y: 0, mask, level: 0, rise: FLAT}, w, {high: true, around: {plaza: () => true}})
      for (let i = 0; i < 10; i++)
        for (let j = 0; j < 10; j++) {
          const [x, z] = [(i + 0.5) / 10, (j + 0.5) / 10]
          let top = -1
          for (let k = 0; k < s.position.length; k += 9) {
            const [ax, ay, az, bx, , bz, cx, , cz] = s.position.slice(k, k + 9) as [
              number,
              number,
              number,
              number,
              number,
              number,
              number,
              number,
              number
            ]
            const area = (bx - ax) * (cz - az) - (cx - ax) * (bz - az)
            if (Math.abs(area) < 1e-9) continue
            const a = ((x - ax) * (cz - az) - (cx - ax) * (z - az)) / area
            const b = ((bx - ax) * (z - az) - (x - ax) * (bz - az)) / area
            if (a >= 0 && b >= 0 && a + b <= 1) top = Math.max(top, ay)
          }
          expect(top, `${w.key} ${x} ${z}`).toBeGreaterThan(0.015)
        }
    }
  })

  it('kierunki sąsiadów zgadzają się z obu stron', () => {
    const on = new Set(['0,0', '1,0', '0,1', '1,1', '2,1'])
    const view = {road: (x: number, y: number) => (on.has(`${x},${y}`) ? 256 : 0), surface: () => DEPTAK}
    for (const key of on) {
      const [x, y] = key.split(',').map(Number) as [number, number]
      for (const d of SIDES) expect((footMask(view, x, y) & bit(d)) !== 0).toBe(on.has(`${x + DX[d]},${y + DY[d]}`))
    }
    expect(plazaAt(view, 0, 0, 3)).toBe(true)
    expect(plazaAt(view, 1, 1, 1)).toBe(false)
  })
})

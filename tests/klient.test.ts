import {beforeEach, describe, expect, it} from 'vitest'
import {facesDeadEnd, lookAhead, naStacji} from '../src/client/ahead.ts'
import {serverNow, ui} from '../src/client/state.ts'
import {findPath, stepBy} from '../src/client/walk.ts'
import {world} from '../src/client/world.ts'
import {specOf} from '../src/server/sim/trains.ts'
import {RUN_SPEED, SWIM_SPEED} from '../src/shared/balance.ts'
import {SEASON_MS} from '../src/shared/climate.ts'
import {CHUNK, chunkAt, distance, type Point} from '../src/shared/geo.ts'
import {reverse} from '../src/shared/motion.ts'
import {frozenAt} from '../src/shared/seasons.ts'
import {rozwin, Szlak, zwin} from '../src/shared/szlak.ts'
import {buyFirst, firstLine, type Line, TestGame} from './pomoc.ts'
import {ulice} from './ulice.ts'

/** Klient dostaje to samo, co wysłałby mu serwer */
function show(g: TestGame, around: Point[]): void {
  world.reset(g.world.gen.seed)
  const keys = new Set<number>()
  for (const p of around)
    for (let dx = -32; dx <= 32; dx += 32) for (let dy = -32; dy <= 32; dy += 32) keys.add(chunkAt(p.x + dx, p.y + dy))
  for (const key of keys) world.addChunk(g.game.chunkInfo(key))
}

let g: TestGame
let line: Line

beforeEach(() => {
  g = new TestGame()
  // Środek lata: zimą po jeziorze da się chodzić, więc bez tego wynik zależałby od godziny uruchomienia testu
  ui.clockShift = g.now + SEASON_MS * 1.5 - Date.now()
  const p = g.join('ala')
  line = firstLine(g, p)
  show(
    g,
    line.path.filter((_, i) => i % 20 === 0)
  )
})

describe('świat u klienta', () => {
  it('zgadza się z serwerem: tory, drogi, stacje i teren', () => {
    for (const p of line.path) {
      expect(world.rail(p.x, p.y)).toBe(g.world.rail(p.x, p.y))
      expect(world.kind(p.x, p.y)).toBe(g.world.kind(p.x, p.y))
      expect(world.road(p.x, p.y)).toBe(g.world.road(p.x, p.y))
    }
    expect(world.stations.get(line.a.id)?.name).toBe(line.a.name)
    expect(world.stations.get(line.b.id)?.name).toBe(line.b.name)
  })

  it('sprząta okolicę dookoła środka z serwera, więc teren przysłany przed postacią nie znika', () => {
    const [near, far] = [chunkAt(line.a.x, line.a.y), chunkAt(line.a.x + 40 * CHUNK, line.a.y)]
    world.addChunk(g.game.chunkInfo(far))
    // Zanim serwer poda środek, nie ma czego sprzątać
    world.forgetFar()
    expect(world.chunks.has(near)).toBe(true)
    world.center = far
    world.forgetFar()
    expect(world.chunks.has(far)).toBe(true)
    expect(world.chunks.has(near)).toBe(false)
  })
})

describe('podpowiedzi w kabinie', () => {
  it('widać następną stację, a za ślepym końcem trzeba zawrócić', () => {
    const t = buyFirst(g, [...g.world.players.values()][0]!, line)
    const {length} = specOf(t)
    // Kabina po dobrej stronie, bez względu na to, jak pociąg postawiono
    if (facesDeadEnd(t.motion, 'rail', length, line.a.id)) reverse(t.motion, length)
    expect(facesDeadEnd(t.motion, 'rail', length, line.a.id)).toBe(false)
    const ahead = lookAhead(t.motion, 'rail', 0, 200, line.a.id)
    expect(ahead.station?.info.id).toBe(line.b.id)
    expect(ahead.station!.far).toBeGreaterThan(distance(line.a.x, line.a.y, line.b.x, line.b.y) - 2)
    reverse(t.motion, length)
    expect(facesDeadEnd(t.motion, 'rail', length, line.a.id)).toBe(true)
  })

  it('kto stanął kawałek przed ostatnim przystankiem, ma jechać dalej, a nie zawracać', () => {
    const p = [...g.world.players.values()][0]!
    const t = buyFirst(g, p, line)
    const {length} = specOf(t)
    if (facesDeadEnd(t.motion, 'rail', length, line.a.id)) reverse(t.motion, length)
    g.do(p, {t: 'wsiadz', train: t.id})
    const far = (): number => lookAhead(t.motion, 'rail', 0, 200, line.a.id).station?.far ?? Infinity
    g.game.drive(p.id, {throttle: 1, steer: 0})
    expect(g.run(120, () => far() < 7)).toBe(true)
    g.game.drive(p.id, {throttle: -1, steer: 0})
    expect(g.run(10, () => !t.motion.v)).toBe(true)
    show(g, [t.motion])
    world.moving.set(t.id, {id: t.id, motion: t.motion} as never)
    const info = world.trains.get(t.id)!
    expect(naStacji(info)).toBeNull()
    expect(facesDeadEnd(t.motion, 'rail', length, null)).toBe(false)
  })

  it('autobus w zatoce widzi następny przystanek, choć stoi obok pasa', () => {
    const m = ulice(80)
    m.ulica({x: 2, y: 10}, {x: 74, y: 10})
    const [a, b] = [m.przystanek(40, 10, 2, 4, 'bus-zatoka'), m.przystanek(60, 10, 2, 4)]
    const {motion} = m.autobus('solaris-12', a)
    show(m.g, [motion])
    // Siecią idą same styki, a pas klient odnajduje na swojej mapie
    const szlak = new Szlak(rozwin(zwin(motion.szlak!.odc), world.mapa))
    const ahead = lookAhead({...motion, szlak}, 'bus', 0, 200, a.id)
    expect(ahead.end).toBeNull()
    expect(ahead.station?.info.id).toBe(b.id)
  })
})

describe('chodzenie', () => {
  it('kliknięcie za domem daje drogę, którą da się przejść krok po kroku', () => {
    const {from} = line
    const goals = [
      {x: from.x - 9.5, y: from.y - 6.5},
      {x: from.x + 11.5, y: from.y + 7.5},
      {x: from.x - 4.5, y: from.y + 10.5}
    ].filter(p => world.walkable(p.x, p.y))
    expect(goals.length).toBeGreaterThan(0)
    for (const goal of goals) {
      const start = g.game.spawnSpot()
      const path = findPath(start, goal)
      expect(path).not.toBeNull()
      expect(path!.at(-1)).toEqual(goal)
      for (const p of path!) expect(world.walkable(p.x, p.y) || world.swims(p.x, p.y)).toBe(true)
    }
  })

  /** Lato, bo zimą po tej samej wodzie się chodzi */
  const summer = (run: () => void): void => {
    const before = ui.clockShift
    for (let i = 0; i < 400 && frozenAt(serverNow()); i++) ui.clockShift += 10 * 60_000
    expect(frozenAt(serverNow())).toBe(false)
    run()
    ui.clockShift = before
  }
  /** Brzeg, z którego widać drugi brzeg: `n` pól wody na wschód */
  const banks = (): {x: number; y: number; n: number}[] => {
    const out: {x: number; y: number; n: number}[] = []
    for (let x = -90; x < 80; x++)
      for (let y = -90; y < 90; y++) {
        if (!world.walkable(x + 0.5, y + 0.5) || !world.swims(x + 1.5, y + 0.5)) continue
        let n = 1
        while (n < 7 && world.swims(x + 1.5 + n, y + 0.5)) n++
        if (n < 7 && world.walkable(x + 1.5 + n, y + 0.5)) out.push({x: x + 0.5, y: y + 0.5, n})
      }
    return out
  }

  it('z brzegu wchodzi się do wody i płynie, ale nigdy przez dom ani skałę', () =>
    summer(() => {
      const [shore] = banks()
      expect(shore).toBeDefined()
      const at = {...shore!}
      let wet = 0
      for (let i = 0; i < 300; i++) {
        stepBy(at, 0.03, Math.sin(i / 9) * 0.02)
        expect(world.walkable(at.x, at.y) || world.swims(at.x, at.y)).toBe(true)
        if (world.swims(at.x, at.y)) wet++
      }
      expect(wet).toBeGreaterThan(20)
    }))

  it('kliknięcie za rzeką prowadzi wpław, gdy obejście trwa dłużej', () =>
    summer(() => {
      const all = banks()
      expect(all.length).toBeGreaterThan(0)
      let swam = 0
      for (const b of all.slice(0, 40)) {
        const path = findPath(b, {x: b.x + b.n + 1, y: b.y})!
        expect(path).not.toBeNull()
        let time = 0
        let from: Point = b
        for (const p of path) {
          time += Math.hypot(p.x - from.x, p.y - from.y) / (world.swims(p.x, p.y) ? SWIM_SPEED : RUN_SPEED)
          from = p
        }
        expect(time).toBeLessThanOrEqual(b.n / SWIM_SPEED + 1 / RUN_SPEED + 0.01)
        if (path.some(p => world.swims(p.x, p.y))) swam++
      }
      expect(swam).toBeGreaterThan(0)
    }))
})

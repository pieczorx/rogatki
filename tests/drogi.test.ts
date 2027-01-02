import {beforeEach, describe, expect, it} from 'vitest'
import {levelAt, levelOf} from '../src/client/render/line.ts'
import {ui} from '../src/client/state.ts'
import {findPath} from '../src/client/walk.ts'
import {world} from '../src/client/world.ts'
import type {Player} from '../src/server/types.ts'
import {BRIDGE_LIST, bridgeCost, bridgeType, DECK, deckLevel, isWalkable, WIDEST} from '../src/shared/catalog/mosty.ts'
import {SEASON_MS} from '../src/shared/climate.ts'
import {cutOff, paveCost, ROADS, roadType} from '../src/shared/drogi.ts'
import {bit, chunkAt, type Dir, DX, DY, type Point} from '../src/shared/geo.ts'
import {checkTrack, planTrack} from '../src/shared/rail.ts'
import {quoteLand} from '../src/shared/ziemia.ts'
import {isWater, Terrain, trackHeight} from '../src/shared/worldgen.ts'
import {TestGame} from './pomoc.ts'

/** Tyle pól na wschód od brzegu jest czyste: najszersza woda i kawałek lądu za nią */
const EAST = WIDEST + 8

let g: TestGame
let p: Player
/** Lewy brzeg rzeki: woda zaczyna się pole dalej na wschód */
let bank: Point

/** Prosta rzeka na `n` pól w szczerym polu, żeby wynik nie zależał od generatora */
function river(n: number): void {
  const wet = (x: number, y: number): boolean => x > bank.x && x <= bank.x + n && Math.abs(y - bank.y) < 17
  const land = (x: number, y: number): boolean => x > bank.x - 26 && x < bank.x + EAST && Math.abs(y - bank.y) < 20
  for (const w of [g.world, world]) {
    const {kind, blocked} = Object.getPrototypeOf(w) as typeof world
    w.kind = (x, y) => (wet(x, y) ? Terrain.RIVER : land(x, y) ? Terrain.GRASS : kind.call(w as never, x, y))
    w.blocked = (x, y) => !land(x, y) && blocked.call(w as never, x, y)
  }
}
const show = (): void => {
  world.corner = () => 0
  world.reset(g.world.gen.seed)
  for (const dx of [-32, 0, 32]) for (const dy of [-32, 0, 32]) world.addChunk(g.game.chunkInfo(chunkAt(bank.x + dx, bank.y + dy)))
}
const row = (from: number, to: number, y = 0): [number, number][] =>
  Array.from({length: to - from + 1}, (_, i) => [bank.x + from + i, bank.y + y])
const points = (list: [number, number][]): Point[] => list.map(([x, y]) => ({x, y}))
const bridge = (type: string, n: number, dir: Dir = 2, y = 0): number =>
  g.do(p, {t: 'most', type, x: bank.x + 1, y: bank.y + y, dir, n}).id!

beforeEach(() => {
  g = new TestGame()
  ui.clockShift = g.now + SEASON_MS * 1.5 - Date.now()
  g.now += SEASON_MS * 1.5
  g.run(0.1)
  p = g.join('ala')
  p.level = 30
  p.money = 1e7
  // Kawałek świata bez dróg
  const free = (at: Point): boolean => {
    for (let x = -25; x < EAST; x++) for (let y = -19; y < 20; y++) if (g.world.road(at.x + x, at.y + y)) return false
    return true
  }
  bank = [40, 80, 120, 160, 200, 240].flatMap(x => [0, 60, 120, 180].map(y => ({x, y}))).find(free)!
  river(4)
  g.put(p, bank.x, bank.y)
})

describe('nawierzchnie', () => {
  it('numer jest miejscem na liście, a im lepsza jazda, tym wyższy limit', () => {
    ROADS.forEach((r, i) => expect(r.id).toBe(i))
    const sorted = ROADS.toSorted((a, b) => a.grip - b.grip)
    for (let i = 1; i < sorted.length; i++) expect(sorted[i]!.limit).toBeGreaterThanOrEqual(sorted[i - 1]!.limit)
  })

  it('ulepszenie kosztuje dopłatę, gorsza droga niczego nie psuje', () => {
    const path = row(-6, -2)
    const land = quoteLand(g.world, p.id, points(path)).cost
    let money = p.money
    g.do(p, {t: 'droga', path, kind: 0})
    expect(money - p.money).toBe(land + 5 * roadType(0).cost)
    money = p.money
    g.do(p, {t: 'droga', path, kind: 4})
    expect(money - p.money).toBe(5 * (roadType(4).cost - roadType(0).cost))
    expect(g.refusal(p, {t: 'droga', path, kind: 4})).toContain('już tu jest')
    expect(g.refusal(p, {t: 'droga', path, kind: 0})).toContain('już tu jest')
    // Boczna polna dochodzi do asfaltu, a skrzyżowanie zostaje asfaltowe
    g.do(p, {
      t: 'droga',
      path: [
        [bank.x - 4, bank.y],
        [bank.x - 4, bank.y + 1],
        [bank.x - 4, bank.y + 2]
      ],
      kind: 0
    })
    expect(g.world.surface(bank.x - 4, bank.y)).toBe(4)
    expect(g.world.surface(bank.x - 4, bank.y + 1)).toBe(0)
    expect(paveCost(g.world, bank.x - 4, bank.y + 1, 2)).toBe(roadType(2).cost - roadType(0).cost)
  })

  it('zrywa się tylko swoją drogę i dostaje połowę ceny', () => {
    const path = row(-6, -2)
    g.do(p, {t: 'droga', path, kind: 4})
    const other = g.join('ola')
    other.level = 30
    other.money = 1e6
    g.put(other, bank.x, bank.y)
    expect(g.refusal(other, {t: 'zburz-droge', tiles: path})).toContain('cudzej')
    g.do(other, {t: 'droga', path, kind: 5})
    expect(g.world.surface(bank.x - 4, bank.y)).toBe(5)
    const money = p.money
    g.do(p, {t: 'zburz-droge', tiles: [path[2]!, path[2]!]})
    expect(p.money - money).toBe(Math.round(roadType(5).cost / 2))
    expect(g.world.road(bank.x - 4, bank.y)).toBe(0)
    expect(g.world.road(bank.x - 5, bank.y) & bit(2)).toBe(0)
  })

  it('drogi gminnej nie da się zerwać, a ulepszyć można', () => {
    const town = g.world.towns.get(g.world.spawnTown!)!
    let at: Point | null = null
    for (let r = 0; r < 20 && !at; r++)
      for (let x = town.x - r; x <= town.x + r && !at; x++)
        for (let y = town.y - r; y <= town.y + r && !at; y++)
          if (g.world.road(x, y) & bit(2) && !isWater(g.world.kind(x, y)) && g.world.road(x + 1, y)) at = {x, y}
    g.put(p, at!.x, at!.y)
    expect(g.refusal(p, {t: 'zburz-droge', tiles: [[at!.x, at!.y]]})).toContain('gminna')
    g.do(p, {
      t: 'droga',
      path: [
        [at!.x, at!.y],
        [at!.x + 1, at!.y]
      ],
      kind: 4
    })
    expect(g.world.surface(at!.x, at!.y)).toBe(4)
  })

  it('zerwana droga zabiera ze sobą przejazd', () => {
    g.do(p, {t: 'tor', layer: 'rail', path: row(-6, -1, 5)})
    const path = [4, 5, 6].map((y): [number, number] => [bank.x - 3, bank.y + y])
    g.do(p, {t: 'droga', path, kind: 0})
    expect(g.world.crossings.size).toBe(1)
    g.do(p, {t: 'zburz-droge', tiles: [path[1]!]})
    expect(g.world.crossings.size).toBe(0)
    expect(g.world.rail(bank.x - 3, bank.y + 5)).not.toBe(0)
  })

  it('ostrzega o domu, do którego nie zostanie żaden dojazd', () => {
    const path = row(-6, -2)
    g.do(p, {t: 'droga', path, kind: 0})
    const house = {x: bank.x - 4, y: bank.y - 1}
    const footprint = (x: number, y: number): Point[] | null => (x === house.x && y === house.y ? [house] : null)
    expect(cutOff(g.world, footprint, points([path[2]!]))).toBe(1)
    expect(cutOff(g.world, footprint, points([path[0]!]))).toBe(0)
  })
})

describe('katalog mostów', () => {
  it('jest z czego wybierać na każdą rzekę, na jezioro i dla każdego', () => {
    expect(BRIDGE_LIST.length).toBeGreaterThanOrEqual(24)
    expect(new Set(BRIDGE_LIST.map(b => b.id)).size).toBe(BRIDGE_LIST.length)
    for (let n = 1; n <= WIDEST; n++)
      for (const who of ['pieszo', 'auto', 'pociag'] as const)
        expect(BRIDGE_LIST.filter(b => b.carries.includes(who) && n >= b.min && n <= b.max).length, `${who} ${n}`).toBeGreaterThan(1)
    expect(BRIDGE_LIST.filter(b => b.carries.includes('auto') && b.carries.includes('pociag')).length).toBeGreaterThanOrEqual(5)
  })

  it.each(BRIDGE_LIST.map(b => [b.id, b] as const))('%s stoi tylko na rzece swojej szerokości i kosztuje, ile mówi', (id, type) => {
    expect(type.min).toBeGreaterThanOrEqual(1)
    for (const n of [type.min - 1, type.max + 1]) {
      if (n < 1) continue
      river(n)
      expect(g.refusal(p, {t: 'most', type: id, x: bank.x + 1, y: bank.y, dir: 2, n})).toMatch(/Za (wąsko|szeroko)/)
    }
    river(type.max)
    const money = p.money
    const at = bridge(id, type.max)
    expect(money - p.money).toBe(bridgeCost(type, type.max))
    g.do(p, {t: 'zburz-most', id: at})
    expect(money - p.money).toBe(bridgeCost(type, type.max) - Math.floor(bridgeCost(type, type.max) / 2))
  })

  it('najdłuższy most przechodzi przez kilka kawałków, a tor i droga idą po nim od brzegu do brzegu', () => {
    river(WIDEST)
    bridge('grobla', WIDEST)
    g.do(p, {t: 'droga', path: row(-1, WIDEST + 2), kind: 4})
    bridge('fordon', WIDEST, 2, 3)
    g.do(p, {t: 'tor', layer: 'rail', path: row(-1, WIDEST + 2, 3)})
    const keys = new Set(row(1, WIDEST).map(([x, y]) => chunkAt(x, y)))
    expect(keys.size).toBeGreaterThan(1)
    for (const key of keys) expect(g.game.chunkInfo(key).bridges.map(b => b.type)).toEqual(expect.arrayContaining(['grobla', 'fordon']))
    show()
    expect(findPath({x: bank.x + 0.5, y: bank.y + 0.5}, {x: bank.x + WIDEST + 1.5, y: bank.y + 0.5})).not.toBeNull()
  })
  it('pomost nie zapada się w wodę i nie robi schodów, których nie podjedzie auto', () => {
    expect(trackHeight(Terrain.RIVER, 0)).toBe(DECK)
    for (const type of BRIDGE_LIST)
      for (let n = type.min; n <= type.max; n++)
        for (let i = 0; i < n; i++) {
          expect(deckLevel(type, i, n)).toBeGreaterThan(-0.15)
          const up = Math.abs(deckLevel(type, Math.min(i + 1, n - 1), n) - deckLevel(type, i, n))
          expect(up).toBeLessThan(type.carries.length > 1 ? 0.2 : 0.4)
        }
  })
})

describe('kto przejdzie po moście', () => {
  it('pociąg nie wjedzie na drogowy, a auto na kolejowy', () => {
    bridge('drewniany', 4)
    expect(g.refusal(p, {t: 'tor', layer: 'rail', path: row(-1, 6)})).toContain('pociąg')
    g.do(p, {t: 'droga', path: row(-1, 6), kind: 0})
    bridge('kozlowy', 4, 2, 3)
    expect(g.refusal(p, {t: 'droga', path: row(-1, 6, 3), kind: 0})).toContain('auto')
    g.do(p, {t: 'tor', layer: 'rail', path: row(-1, 6, 3)})
    expect(g.refusal(p, {t: 'zburz-most', id: g.world.bridgeInfo(bank.x + 1, bank.y)!.id})).toContain('zdejmij')
  })

  it('po żelbecie droga i tor idą razem i nie robią z mostu przejazdu', () => {
    bridge('zelbet', 4)
    g.do(p, {t: 'tor', layer: 'rail', path: row(-3, 7)})
    const {x, y} = bank
    // Droga skręca na most tuż przy brzegu
    const path: [number, number][] = [[x, y + 2], [x, y + 1], ...row(0, 5), [x + 5, y + 1], [x + 5, y + 2]]
    g.do(p, {t: 'droga', path, kind: 4})
    expect(g.world.road(x + 2, y)).toBe(g.world.rail(x + 2, y))
    expect(g.world.crossings.size).toBe(0)
    // Kawałek dalej na lądzie tor i droga nadal nie mogą biec razem
    expect(g.refusal(p, {t: 'droga', path: row(-3, -1), kind: 4})).toContain('Droga nie pójdzie po torze')
  })

  it('tor znajduje drogę na most, na którym już jest ulica', () => {
    bridge('zelbet', 4)
    g.do(p, {t: 'droga', path: row(-3, 8), kind: 4})
    const path = planTrack(g.world, 'rail', {x: bank.x - 4, y: bank.y - 4}, {x: bank.x + 9, y: bank.y - 4}, {tunnels: true})
    expect(path).not.toBeNull()
    expect(path!.some(q => q.x === bank.x + 2 && q.y === bank.y)).toBe(true)
    expect(checkTrack(g.world, 'rail', path!, {tunnels: true}).error).toBeNull()
  })

  it('suchą nogą przechodzi się po gołym moście, ale nie obok niego', () => {
    for (const type of BRIDGE_LIST) {
      river(type.min)
      const id = bridge(type.id, type.min)
      show()
      const [px, py] = [bank.x + 1.5, bank.y + 0.5]
      expect(g.game.canStand(px, py), type.id).toBe(isWalkable(type))
      expect(world.walkable(px, py), type.id).toBe(isWalkable(type))
      expect(g.game.canStand(px, py + 1)).toBe(false)
      g.do(p, {t: 'zburz-most', id})
    }
  })

  it('po skośnym moście dojdzie się na drugi brzeg', () => {
    g.do(p, {t: 'most', type: 'kladka', x: bank.x + 1, y: bank.y + 1, dir: 3, n: 4})
    show()
    const path = findPath({x: bank.x - 1.5, y: bank.y + 0.5}, {x: bank.x + 7.5, y: bank.y + 5.5})
    expect(path).not.toBeNull()
    for (const q of path!) expect(world.walkable(q.x, q.y)).toBe(true)
    // Dokładnie na rogu między polami też są deski
    expect(g.game.canStand(bank.x + 2.02, bank.y + 1.9)).toBe(true)
  })

  it('dwa skośne mosty nie przetną się między polami', () => {
    g.do(p, {t: 'most', type: 'kladka', x: bank.x + 1, y: bank.y, dir: 3, n: 4})
    expect(g.refusal(p, {t: 'most', type: 'kladka', x: bank.x + 1, y: bank.y + 3, dir: 1, n: 4})).toContain('przeciąć')
  })

  it('kładka z patyków trzaska pod pierwszą osobą', () => {
    river(2)
    bridge('patyki', 2)
    g.put(p, bank.x, bank.y)
    g.sent.length = 0
    for (let i = 1; i <= 8 && g.world.bridges.size; i++) {
      g.now += 200
      g.game.walk(p.id, bank.x + 0.5 + i * 0.25, bank.y + 0.5, false)
    }
    expect(g.world.bridges.size).toBe(0)
    expect(g.events('bez-mostu').length).toBeGreaterThan(0)
    expect(g.events('efekt').map(([, e]) => e.t)).toEqual(expect.arrayContaining(['trzask', 'chlup']))
    expect(g.game.canStand(p.x, p.y)).toBe(true)
  })
})

describe('wysokość pomostu', () => {
  it.each(BRIDGE_LIST.filter(isWalkable).map(b => b.id))('%s: tor, droga i postać są na tym samym poziomie', id => {
    const type = bridgeType(id)
    river(type.max)
    bridge(id, type.max)
    show()
    for (let i = 0; i < type.max; i++) {
      const x = bank.x + 1 + i
      expect(levelOf(x, bank.y)).toBeCloseTo(deckLevel(type, i, type.max))
      for (const f of [0.1, 0.5, 0.9]) {
        const rail = levelAt(x + f, bank.y + 0.5, 0)
        expect(world.ground(x + f, bank.y + 0.5) - rail).toBeCloseTo(0.03)
      }
    }
    // Zejście na brzeg bez progu
    const edge = [bank.x + 0.9, bank.x + 1.1].map(x => world.ground(x, bank.y + 0.5))
    expect(Math.abs(edge[0]! - edge[1]!)).toBeLessThan(0.08)
  })

  it('kierunek mostu nie zmienia wysokości', () => {
    const type = bridgeType('kamienny')
    g.do(p, {t: 'most', type: 'kamienny', x: bank.x + 1, y: bank.y, dir: 3, n: 4})
    show()
    for (let i = 0; i < 4; i++) expect(levelOf(bank.x + 1 + i * DX[3], bank.y + i * DY[3])).toBeCloseTo(deckLevel(type, i, 4))
  })
})

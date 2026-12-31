import {say} from '../src/shared/i18n/tlumacz.ts'
import {Game} from '../src/server/game.ts'
import {otworz} from '../src/server/sim/budowy.ts'
import {razemMa} from '../src/server/sim/magazyny.ts'
import {Store} from '../src/server/store.ts'
import type {Building, Emit, Outbox, Player, Station, Town, Train} from '../src/server/types.ts'
import {signalId, World} from '../src/server/world.ts'
import {trackLimits} from '../src/shared/balance.ts'
import {buildingType} from '../src/shared/catalog/buildings.ts'
import type {Goods} from '../src/shared/catalog/types.ts'
import {type Dir, distance, type Point} from '../src/shared/geo.ts'
import type {Action, ActionResult} from '../src/shared/protocol.ts'
import {checkTrack, planTrack} from '../src/shared/rail.ts'
import {sequence} from '../src/shared/random.ts'
import {quoteLand} from '../src/shared/ziemia.ts'

export interface Sent {
  to: string
  event: Emit
}

export class TestGame {
  readonly game: Game
  readonly world: World
  readonly sent: Sent[] = []
  now = 1_800_000_000_000

  constructor(store = new Store(':memory:'), seed = 1) {
    this.world = new World(store, seed)
    const out: Outbox = {
      chunk: (key, ...event) => void this.sent.push({to: `kawalek:${key}`, event}),
      player: (id, ...event) => void this.sent.push({to: `gracz:${id}`, event}),
      all: (...event) => void this.sent.push({to: 'wszyscy', event})
    }
    this.game = new Game(this.world, out, () => this.now, sequence(seed + 99))
  }

  join(key: string): Player {
    const p = this.game.join(key, {name: key, look: null})
    // Gra zaczyna się od zera, a testy nie mają kiedy zbierać grzybów
    if (!p.xp && !p.money) p.money = 800
    this.game.enter(p)
    return p
  }

  /** Czynność, która ma się udać */
  do(p: Player, action: Action): Extract<ActionResult, {ok: true}> {
    const result = this.game.act(p.id, action)
    if (!result.ok) throw new Error(`${action.t}: ${say(result.error)}`)
    return result
  }

  refusal(p: Player, action: Action): string {
    const result = this.game.act(p.id, action)
    if (result.ok) throw new Error(`${action.t}: miało się nie udać`)
    return say(result.error)
  }

  run(seconds: number, each?: () => boolean | void): boolean {
    for (let i = 0; i < seconds * 10; i++) {
      this.now += 100
      this.game.step()
      this.game.takeMotion()
      if (each?.()) return true
    }
    return false
  }

  events<K extends Emit[0]>(name: K): Extract<Emit, [K, ...unknown[]]>[] {
    return this.sent.filter(s => s.event[0] === name).map(s => s.event as Extract<Emit, [K, ...unknown[]]>)
  }

  put(p: Player, x: number, y: number): void {
    p.x = x + 0.5
    p.y = y + 0.5
    this.game.carry(p, p.x, p.y)
    this.game.explore(p, true)
  }
}

export interface Line {
  from: Town
  to: Town
  path: Point[]
  a: Station
  b: Station
  cost: number
}

/** Pola przy rynku, od których można zacząć tor */
const starts = (g: TestGame, t: Town, toward: Town): Point[] => {
  const out: Point[] = []
  for (let dx = -8; dx <= 8; dx++) {
    for (let dy = -8; dy <= 8; dy++) {
      const x = t.x + dx
      const y = t.y + dy
      if (Math.max(Math.abs(dx), Math.abs(dy)) >= 5 && !g.world.blocked(x, y) && !g.world.road(x, y)) out.push({x, y})
    }
  }
  return out.sort((a, b) => distance(a.x, a.y, toward.x, toward.y) - distance(b.x, b.y, toward.x, toward.y)).filter((_, i) => i % 9 === 0)
}

/** Najtańszy tor, na jaki stać nowego gracza, razem z dwiema stacjami. Ziemię dostaje w prezencie. */
export function firstLine(g: TestGame, p: Player): Line {
  const home = g.world.towns.get(g.world.spawnTown!)!
  g.put(p, home.x, home.y)
  const near = [...g.world.towns.values()]
    .filter(t => t !== home)
    .sort((a, b) => distance(a.x, a.y, home.x, home.y) - distance(b.x, b.y, home.x, home.y))
    .slice(0, 5)
  let best: {to: Town; path: Point[]; cost: number} | null = null
  for (const to of near) {
    for (const from of starts(g, home, to).slice(0, 4)) {
      for (const end of starts(g, to, home).slice(0, 4)) {
        const path = planTrack(g.world, 'rail', from, end, trackLimits(p.level))
        if (!path) continue
        const check = checkTrack(g.world, 'rail', path, trackLimits(p.level))
        if (!check.error && (!best || check.cost < best.cost)) best = {to, path, cost: check.cost}
      }
    }
  }
  if (!best) throw new Error('Nie ma dokąd położyć pierwszego toru')
  const middle = best.path[Math.floor(best.path.length / 2)]!
  g.put(p, middle.x, middle.y)
  p.money += quoteLand(g.world, p.id, best.path).cost
  g.do(p, {t: 'tor', layer: 'rail', path: best.path.map(q => [q.x, q.y])})
  const station = (points: Point[]): Station => {
    for (const q of points) {
      const side = [-1, 0, 1].flatMap(dx => [-1, 0, 1].map(dy => ({x: q.x + dx, y: q.y + dy})))
      p.money += Math.max(...side.map(s => quoteLand(g.world, p.id, [s]).cost))
      const result = g.game.act(p.id, {t: 'stacja', layer: 'rail', x: q.x, y: q.y})
      if (result.ok) return g.world.stations.get(result.id!)!
    }
    throw new Error('Nie ma gdzie postawić stacji')
  }
  const a = station(best.path)
  const b = station([...best.path].reverse())
  return {from: home, to: best.to, path: best.path, a, b, cost: best.cost}
}

/** Kończy wszystkie budowy od ręki: kto sprawdza co innego, nie czeka na robotników */
export function dokoncz(g: TestGame): void {
  for (const b of g.world.buildings.values()) if (b.budowa) otworz(g.game, b)
}

/** Dokłada do składu podręcznego to, czego brakuje na taki budynek: buduje się tylko ze swojego */
export function dajMaterialy(g: TestGame, p: Player, type: string): void {
  for (const [goods, n] of Object.entries(buildingType(type).materials ?? {}) as [Goods, number][])
    p.depot[goods] = (p.depot[goods] ?? 0) + Math.max(0, n - razemMa(g.game, p, goods))
}

/** Stawia budynek najbliżej podanego miejsca, gdzie się zmieści, i od razu gotowy; pieniądze, poziom i materiały daje w prezencie */
export function raise(g: TestGame, p: Player, type: string, at: Point, turn?: number): Building {
  const b = rozpocznij(g, p, type, at, turn)
  otworz(g.game, b)
  return b
}

/** To samo, ale zostawia rusztowania */
export function rozpocznij(g: TestGame, p: Player, type: string, at: Point, turn?: number): Building {
  const money = p.money
  const level = p.level
  p.money = 1e9
  p.level = 30
  dajMaterialy(g, p, type)
  const spots = Array.from({length: 61 * 61}, (_, i) => ({x: at.x + (i % 61) - 30, y: at.y + Math.floor(i / 61) - 30})).sort(
    (a, b) => distance(a.x, a.y, at.x, at.y) - distance(b.x, b.y, at.x, at.y)
  )
  for (const {x, y} of spots) {
    g.put(p, x, y - 1)
    const result = g.game.act(p.id, {t: 'budynek', type, x, y, ...(turn !== undefined && {turn})})
    if (!result.ok) continue
    p.money = money
    p.level = level
    return g.world.buildings.get(result.id!)!
  }
  throw new Error(`Nie ma gdzie postawić: ${type}`)
}

export function buyFirst(g: TestGame, p: Player, line: Line, vehicle = 'drezyna'): Train {
  g.put(p, line.a.x, line.a.y)
  // Drezyna przyjechała w prezencie na drugą stację, a testy zaczynają z pierwszej
  const gift = [...g.world.trains.values()].find(t => t.owner === p.id && t.cars[0]!.type === vehicle)
  if (gift) g.do(p, {t: 'przywolaj', train: gift.id, station: line.a.id})
  return gift ?? g.world.trains.get(g.do(p, {t: 'kup-pociag', vehicle, station: line.a.id}).id!)!
}

/** Tyle pól ma linia z `layLine` */
export const LINE = 56

/** Linia z mijanką, czterema semaforami i dwoma pociągami, położona wprost na mapie, bez pytania o teren */
export function layLine(g: TestGame, owner: number, town: number, x: number, y: number, types: readonly string[]): void {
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

const segment = (marker: number, body: number[]): number[] => [0xff, marker, (body.length + 2) >> 8, (body.length + 2) & 255, ...body]

/** Najmniejszy obrazek, w którym jest wszystko, na co patrzy serwer */
export function jpeg(o: {w?: number; h?: number; dopisek?: boolean; ogon?: number[]; dlugi?: number} = {}): Uint8Array {
  const {w = 320, h = 240} = o
  return new Uint8Array([
    0xff,
    0xd8,
    ...segment(0xe0, [...Buffer.from('JFIF\0'), 1, 1, 0, 0, 1, 0, 1, 0, 0]),
    ...(o.dopisek ? segment(0xe1, [...Buffer.from('Exif\0\0Jan Kowalski, ul. Kolejowa 5')]) : []),
    ...segment(0xdb, [0, ...Array(64).fill(1)]),
    ...segment(0xc0, [8, h >> 8, h & 255, w >> 8, w & 255, 1, 1, 0x11, 0]),
    ...segment(0xc4, [0, ...Array(16).fill(0), 1]),
    ...segment(0xda, [1, 1, 0, 0, 63, 0]),
    ...Array(o.dlugi ?? 200).fill(0x55),
    0xff,
    0xd9,
    ...(o.ogon ?? [])
  ])
}

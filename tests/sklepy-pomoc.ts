import type {Building, Player} from '../src/server/types.ts'
import {BUILDINGS, type BuildingType} from '../src/shared/catalog/buildings.ts'
import type {Vehicle} from '../src/shared/catalog/types.ts'
import {type Point, tileKey} from '../src/shared/geo.ts'
import type {ShopDetails} from '../src/shared/protocol.ts'
import {quoteLand} from '../src/shared/ziemia.ts'
import {isBuildable} from '../src/shared/worldgen.ts'
import type {TestGame} from './pomoc.ts'

/** Sklepy krain rysuje inna część gry, a zasady handlu mają działać i bez nich */
for (const [id, size] of [
  ['kram', 1],
  ['targ-krainy', 2],
  ['magazyn', 2]
] as const) {
  const stub: BuildingType = {id, name: id, group: 'sklep', size, price: 100, level: 1, joke: ''}
  if (!BUILDINGS.has(id)) (BUILDINGS as Map<string, BuildingType>).set(id, stub)
}

const clear = (g: TestGame, x: number, y: number, n: number): boolean => {
  for (let dx = -2; dx < n + 2; dx++)
    for (let dy = -1; dy < n + 1; dy++)
      if (!isBuildable(g.world.kind(x + dx, y + dy)) || g.world.blocked(x + dx, y + dy) || g.world.road(x + dx, y + dy)) return false
  return true
}

/** Najbliższe puste miejsce na budynek razem z polem wokół */
function flatSpot(g: TestGame, size: number, near: Point = g.world.towns.get(g.world.spawnTown!)!): Point {
  for (let r = 0; r < 60; r++)
    for (let dx = -r; dx <= r; dx++)
      for (let dy = -r; dy <= r; dy++)
        if (Math.max(Math.abs(dx), Math.abs(dy)) === r && clear(g, near.x + dx, near.y + dy, size)) return {x: near.x + dx, y: near.y + dy}
  throw new Error('Nie ma miejsca na sklep')
}

function addShop(g: TestGame, type: string, owner: number | null, near?: Point): Building {
  const q = flatSpot(g, BUILDINGS.get(type)!.size, near)
  const b: Building = {id: g.world.newId(), type, x: q.x, y: q.y, town: null, owner, stock: {}, staff: 0}
  g.world.addBuilding(b)
  return b
}

const visit = (g: TestGame, p: Player, b: Building): ShopDetails => g.do(p, {t: 'sklep', id: b.id}).shop!

/** Na zachód od tej linii są łąki, a na wschód pustynia */
function desertEast(g: TestGame, line: number): void {
  g.world.gen.biome = x => (x > line ? 'pustynia' : 'laki')
}

function befriend(g: TestGame, a: Player, b: Player): void {
  g.do(a, {t: 'zapros', player: b.id})
  g.do(b, {t: 'przyjmij', player: a.id, ok: true})
}

/** Prosty tor od targu w bok, dwie stacje i skład z wagonem towarowym */
function railway(g: TestGame, p: Player, from: Building, vehicles: readonly Vehicle[]): {a: number; b: number; train: number} {
  p.level = 30
  p.money = 1e8
  const free = (x: number, y: number): boolean =>
    isBuildable(g.world.kind(x, y)) && !g.world.blocked(x, y) && !g.world.road(x, y) && !g.world.rail(x, y)
  let best: Point[] = []
  // Tor musi przejść blisko targu, a drugi koniec trafić koło jakiejś wsi albo dostać własną
  for (let y = from.y - 5; y <= from.y + 6; y++) {
    for (const step of [1, -1]) {
      const line: Point[] = []
      for (let x = from.x - 3 * step; line.length < 60 && free(x, y); x += step) line.push({x, y})
      if (line.length > best.length) best = line
    }
  }
  if (best.length < 24) throw new Error('Nie ma gdzie położyć toru')
  const mid = best[Math.floor(best.length / 2)]!
  g.put(p, mid.x, mid.y)
  g.do(p, {t: 'tor', layer: 'rail', path: best.map(q => [q.x, q.y])})
  const station = (list: Point[]): number => {
    for (const q of list) {
      quoteLand(g.world, p.id, [q])
      const r = g.game.act(p.id, {t: 'stacja', layer: 'rail', x: q.x, y: q.y})
      if (r.ok) return r.id!
    }
    throw new Error('Nie ma gdzie postawić stacji')
  }
  const a = station(best.slice(2))
  const b = station(best.toReversed().slice(1))
  // Kupuje miejscowość, więc koniec linii musi do jakiejś należeć
  const end = g.world.stations.get(b)!
  end.town ??= g.world.spawnTown
  g.put(p, g.world.stations.get(a)!.x, g.world.stations.get(a)!.y)
  const lead = vehicles.find(v => v.class === 'lokomotywa' && v.traction !== 'elektryczny')!
  const wagon = vehicles.find(v => v.class === 'towarowy')!
  const train = g.do(p, {t: 'kup-pociag', vehicle: lead.id, station: a}).id!
  g.do(p, {t: 'kup-wagon', train, vehicle: wagon.id})
  if (g.world.occupied.get(tileKey(from.x, from.y)) !== from.id) throw new Error('Targ zniknął')
  return {a, b, train}
}

export const steps = {addShop, flatSpot, desertEast, visit, befriend, railway}

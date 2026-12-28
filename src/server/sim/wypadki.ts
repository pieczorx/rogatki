import {chunkAt, distance} from '../../shared/geo.ts'
import {buildingType} from '../../shared/catalog/buildings.ts'
import {hospitalBill, SAFE_MS, SCENE_MS} from '../../shared/wypadek.ts'
import {cutLine} from '../do/fishing.ts'
import {mount} from '../do/fun.ts'
import {quitRace} from '../do/race.ts'
import type {Game} from '../game.ts'
import type {Building, Player} from '../types.ts'

/** Własny budynek najbliżej miejsca, w którym gracz jest teraz */
function nearestOwn(g: Game, p: Player): Building | null {
  let best: Building | null = null
  let near = Infinity
  const look = (b: Building): void => {
    if (b.owner !== p.id) return
    const far = distance(b.x, b.y, p.x, p.y)
    if (far >= near) return
    near = far
    best = b
  }
  for (const r of [32, 128, 512]) {
    for (const id of g.world.buildingGrid.near(p.x, p.y, r)) look(g.world.buildings.get(id)!)
    // Coś spoza przejrzanego kwadratu może być bliżej tylko wtedy, gdy znaleziony leży dalej niż on sięga
    if (near <= r) return best
  }
  // Dom na drugim końcu świata zdarza się rzadko, więc wszystkie przegląda się dopiero teraz
  for (const b of g.world.buildings.values()) look(b)
  return best
}

/** Wolne pole przy ścianie; na drodze budzi się tylko ten, kto nie ma innego wyjścia */
function doorstep(g: Game, b: Building): {x: number; y: number} | null {
  const {size} = buildingType(b.type)
  for (const onRoad of [false, true]) {
    for (let r = 1; r <= 4; r++) {
      const far = size - 1 + r
      for (let i = -r; i <= far; i++) {
        for (const [dx, dy] of [
          [i, far],
          [i, -r],
          [-r, i],
          [far, i]
        ] as const) {
          const [x, y] = [b.x + dx, b.y + dy]
          if (!g.canStand(x, y) || g.world.blocked(x, y) || g.world.rail(x, y) || g.world.tram(x, y)) continue
          if (onRoad || !g.world.road(x, y)) return {x: x + 0.5, y: y + 0.5}
        }
      }
    }
  }
  return null
}

/** Miejsce, w którym gracz wraca do życia: przy najbliższym własnym budynku, a bez niego tam, gdzie zaczyna każdy */
export function homeOf(g: Game, p: Player): {x: number; y: number} {
  const own = nearestOwn(g, p)
  return (own && doorstep(g, own)) ?? g.spawnSpot()
}

/** Ktoś wpadł pod pociąg albo auto: kawałki lecą z pędem `v` w stronę `angle`, a postać budzi się u siebie, biedniejsza */
export function runOver(g: Game, p: Player, angle: number, v: number): void {
  const s = g.sessions.get(p.id)
  // Drugi wagon nie rozjeżdża kogoś, kogo rozjechał już pierwszy
  if (!s || p.riding !== null || s.safeUntil > g.time) return
  s.safeUntil = g.time + SCENE_MS + SAFE_MS

  if (g.casts.has(p.id)) cutLine(g, p, 'Wędka pojechała dalej')
  quitRace(g, p)
  s.stowed = null
  if (p.gear !== null) mount(g, p, null)
  const auto = p.auto === null ? undefined : g.world.autos.get(p.auto)
  if (auto) {
    auto.driver = null
    auto.v = 0
    g.autosChanged.add(auto)
  }
  if (p.auto !== null) g.tell(p, {auto: (p.auto = null)})

  const bill = hospitalBill(p.money)
  if (bill) g.earn(p, -bill)
  const dropped = Object.values(p.bag).reduce((sum, n) => sum + n, 0)
  if (dropped) g.tell(p, {bag: (p.bag = {})})

  const key = chunkAt(p.x, p.y)
  const effect = {t: 'rozjechany', x: p.x, y: p.y, angle, v, player: p.id, look: p.look, bill, dropped} as const
  g.out.chunk(key, 'efekt', effect)
  g.bump(p, 'rozjechany')
  const home = homeOf(g, p)
  g.teleport(p, home.x, home.y)
  // Z domu nie widać już miejsca wypadku, a własny koniec chce się zobaczyć
  if (!s.chunks.has(key)) g.out.player(p.id, 'efekt', effect)
}

/** Co takt: kto stoi na torze przed jadącym pociągiem, ten właśnie przestaje */
export function stepAccidents(_g: Game): void {}

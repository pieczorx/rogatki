import {czynny} from '../../shared/budowy.ts'
import {buildingType} from '../../shared/catalog/buildings.ts'
import {PIRS} from '../../shared/catalog/przystanki.ts'
import {tileKey} from '../../shared/geo.ts'
import {levelForMore, transportLimit} from '../../shared/limity.ts'
import {dojazdDo} from '../../shared/przystanki.ts'
import {maTransport} from '../../shared/transport.ts'
import type {Game} from '../game.ts'
import type {Building, Station} from '../types.ts'
import type {World} from '../world.ts'
import {odprawiony} from './odprawieni.ts'
import {numerOf, radyDla, zatrudnij} from './trasy.ts'

/**
 * Pirsy przy budynkach na morzu. Pirs to zwykły przystanek: ma kursy, rampę i kolejkę ludzi. Budynek tylko go ze sobą przynosi,
 * zabiera, gdy znika, i oddaje razem ze sobą nowemu właścicielowi.
 */

/** Budynek na palach, który stoi na tym polu, także deskami */
export function naMorzuW(w: World, x: number, y: number): Building | undefined {
  const key = tileKey(x, y)
  const id = w.occupied.get(key) ?? w.roofed.get(key)
  const b = id === undefined || id < 0 ? undefined : w.buildings.get(id)
  return b && buildingType(b.type).naMorzu ? b : undefined
}

/** Pirsy, które przystają do tego budynku */
export function pirsyPrzy(g: Game, b: Building): Station[] {
  const type = buildingType(b.type)
  if (!type.naMorzu) return []
  const out: Station[] = []
  for (const id of g.world.stationGrid.near(b.x + type.size / 2, b.y + type.size / 2, type.size + 4)) {
    const s = g.world.stations.get(id)!
    if (s.type !== PIRS) continue
    const {x, y} = dojazdDo(s)
    if (naMorzuW(g.world, x, y) === b) out.push(s)
  }
  return out
}

/** Budynek na morzu jest gotowy: załoga sama staje przy pirsie, bo nikt inny nie nosiłby tu towaru */
export function obsluzPirs(g: Game, b: Building): void {
  const owner = b.owner === null ? undefined : g.world.players.get(b.owner)
  if (!owner || !maTransport(czynny(b))) return
  const pirsy = new Set(pirsyPrzy(g, b).map(s => s.id))
  if (!pirsy.size) return
  let ma = 0
  for (const t of g.world.tragarze.values()) if (t.owner === owner.id) ma++
  for (const {z, cel, ile} of radyDla(g, owner.id, {b})) {
    if (!pirsy.has(numerOf(z)) && !pirsy.has(numerOf(cel))) continue
    if (odprawiony(owner, numerOf(z), numerOf(cel))) continue
    // Kto ma komplet tras, ten zatrudni ich sam, gdy zwolni miejsce: panel mu o tym powie
    if (levelForMore(transportLimit, owner.level, ma++)) return
    zatrudnij(g, owner.id, numerOf(z), numerOf(cel), ile)
  }
}

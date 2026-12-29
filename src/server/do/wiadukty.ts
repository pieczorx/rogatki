import {REFUND} from '../../shared/balance.ts'
import {cenaWiaduktu, wiaduktType} from '../../shared/catalog/wiadukty.ts'
import {bit, chunkAt, DX, DY, hasDir, opposite, PIETRO_TORU, type Point, tileKey} from '../../shared/geo.ts'
import {isCrossing, type Szyny} from '../../shared/rail.ts'
import {os, polaWiaduktu, type Wiadukt} from '../../shared/wiadukty.ts'
import {type Game, refuse} from '../game.ts'
import {keysUnder} from '../sim/trains.ts'
import type {Train} from '../types.ts'
import {closeCrossing} from './build.ts'
import {sweepOzdoby} from './ozdoby.ts'

const kawalki = (w: Wiadukt): Set<number> => new Set(polaWiaduktu(w).map(q => chunkAt(q.x, q.y)))

/** Pociągi warstwy, które stoją na torach o tych kluczach */
export const naTorach = (g: Game, layer: Szyny, keys: ReadonlySet<number>): Train[] =>
  [...g.world.trains.values()].filter(t => t.layer === layer && keysUnder(g, t).some(key => keys.has(key)))

/** Czy na polach pod nowym wiaduktem leży już tor, który trzeba podnieść */
export const doPodniesienia = (g: Game, w: Wiadukt): Point[] =>
  polaWiaduktu(w).filter(q => (g.world.mask(w.layer, q.x, q.y) & os(w.dir)) !== 0)

/**
 * Stawia wiadukt na polach, za które już zapłacono, jeszcze bez nowych szyn. Tor, który biegł tędy po ziemi, od tej chwili
 * biegnie górą razem ze swoim drutem, a to, co go przecinało, zostaje na dole.
 */
export function postawWiadukt(g: Game, w: Wiadukt): void {
  const world = g.world
  const raised = doPodniesienia(g, w)
  if (raised.length) {
    if (naTorach(g, w.layer, new Set(raised.map(q => tileKey(q.x, q.y)))).length) refuse('Stoi tu pociąg')
    g.network.cut(w.layer, raised)
  }
  w.id = world.newId()
  world.addWiadukt(w)
  for (const {x, y} of raised) {
    const wire = world.wire(x, y)
    if (w.layer === 'rail' && wire & 1) world.setTile('wire', x, y, 2 | (world.naZiemi('rail', x, y) ? 1 : 0))
  }
  for (const {x, y} of polaWiaduktu(w)) {
    if (!isCrossing(world.naZiemi('rail', x, y), world.road(x, y))) closeCrossing(g, x, y)
    if (!world.naZiemi('rail', x, y) && !world.naZiemi('tram', x, y)) world.setTrackOwner(x, y, w.owner)
  }
  if (raised.length) replan(g, w.layer, raised)
  for (const key of kawalki(w)) g.out.chunk(key, 'wiadukt', w)
  sweepOzdoby(g, polaWiaduktu(w))
}

/** Kto miał te pola w planie, ten szuka drogi od nowa: skręt, który był tu dotąd możliwy, właśnie zniknął */
function replan(g: Game, layer: Szyny, tiles: readonly Point[]): void {
  const keys = new Set(tiles.map(q => tileKey(q.x, q.y)))
  for (const t of g.world.trains.values()) {
    if (t.layer !== layer) continue
    let {x, y} = t.motion
    const passes = [...t.motion.dirs, ...t.route].some(d => keys.has(tileKey((x += DX[d]), (y += DY[d]))))
    if (!passes) continue
    g.trimPlan(t)
    g.track.letGo(t)
  }
}

/** Zdejmuje wiadukt razem z jego szynami i zwraca pola, które się przez to zmieniły */
export function zburzWiadukt(g: Game, w: Wiadukt): Point[] {
  const world = g.world
  const tiles = polaWiaduktu(w)
  if (naTorach(g, w.layer, new Set(tiles.map(q => tileKey(q.x, q.y) + PIETRO_TORU))).length) refuse('Stoi tu pociąg')
  const before = {x: w.x - DX[w.dir], y: w.y - DY[w.dir], d: w.dir}
  const after = {x: w.x + DX[w.dir] * w.n, y: w.y + DY[w.dir] * w.n, d: opposite(w.dir)}
  g.network.cut(w.layer, [before, ...tiles, after])
  world.removeWiadukt(w)
  for (const {x, y} of tiles) {
    world.setTile(w.layer, x, y, world.mask(w.layer, x, y) & ~os(w.dir))
    world.setTile('wire', x, y, world.wire(x, y) & ~2)
    if (!world.rail(x, y) && !world.tram(x, y)) world.setTrackOwner(x, y, 0)
  }
  for (const {x, y, d} of [before, after]) {
    const mask = world.mask(w.layer, x, y)
    if (hasDir(mask, d)) world.setTile(w.layer, x, y, mask & ~bit(d))
  }
  for (const key of kawalki(w)) g.out.chunk(key, 'bez-wiaduktu', w.id)
  return [before, ...tiles, after]
}

export const zwrotZaWiadukt = (w: Wiadukt): number => cenaWiaduktu(wiaduktType(w.type), w.n) * REFUND

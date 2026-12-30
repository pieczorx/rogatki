import {REFUND} from '../../shared/balance.ts'
import {cenaWiaduktu, wiaduktType} from '../../shared/catalog/wiadukty.ts'
import {bit, chunkAt, type Dir, DX, DY, hasDir, opposite, PIETRO_TORU, type Point, tileKey, tileOf} from '../../shared/geo.ts'
import {headTile} from '../../shared/motion.ts'
import {isCrossing, type Szyny} from '../../shared/rail.ts'
import {os, polaWiaduktu, type Wiadukt} from '../../shared/wiadukty.ts'
import {type Game, refuse} from '../game.ts'
import {keysUnder, specOf} from '../sim/trains.ts'
import {urwana} from '../sim/wyrwa.ts'
import type {Train} from '../types.ts'
import {closeCrossing} from './build.ts'
import {sweepOzdoby} from './ozdoby.ts'

const kawalki = (w: Wiadukt): Set<number> => new Set(polaWiaduktu(w).map(q => chunkAt(q.x, q.y)))

/** Pociągi warstwy, które stoją na torach o tych kluczach */
export function naTorach(g: Game, layer: Szyny, keys: ReadonlySet<number>): Train[] {
  const tu = ramka([...keys].map(tileOf))
  // Większość pociągów świata jest daleko, a o dalekich wystarczy wiedzieć, że nie sięgną tu ogonem
  return [...g.world.trains.values()].filter(
    t => t.layer === layer && blisko(tu, headTile(t.motion), specOf(t).length + 2) && keysUnder(g, t).some(key => keys.has(key))
  )
}

interface Ramka {
  x0: number
  y0: number
  x1: number
  y1: number
}
function ramka(tiles: readonly Point[]): Ramka {
  const out = {x0: Infinity, y0: Infinity, x1: -Infinity, y1: -Infinity}
  for (const {x, y} of tiles) {
    out.x0 = Math.min(out.x0, x)
    out.y0 = Math.min(out.y0, y)
    out.x1 = Math.max(out.x1, x)
    out.y1 = Math.max(out.y1, y)
  }
  return out
}
const blisko = ({x0, y0, x1, y1}: Ramka, {x, y}: Point, reach: number): boolean =>
  x >= x0 - reach && x <= x1 + reach && y >= y0 - reach && y <= y1 + reach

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
    if (w.layer !== 'rail' || !(world.wire(x, y) & 1)) continue
    world.setDrut(x, y, 2, true)
    world.setDrut(x, y, 1, world.naZiemi('rail', x, y) !== 0)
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
export function replan(g: Game, layer: Szyny, tiles: readonly Point[]): void {
  const keys = new Set(tiles.map(q => tileKey(q.x, q.y)))
  const tu = ramka(tiles)
  for (const t of g.world.trains.values()) {
    if (t.layer !== layer || !blisko(tu, t.motion, t.motion.dirs.length + t.route.length)) continue
    let {x, y} = t.motion
    const passes = (d: Dir): boolean => {
      x += DX[d]
      y += DY[d]
      return x >= tu.x0 && x <= tu.x1 && y >= tu.y0 && y <= tu.y1 && keys.has(tileKey(x, y))
    }
    const wPlanie = t.motion.dirs.some(passes)
    if (!wPlanie && !t.route.some(passes)) continue
    if (!g.world.mask(layer, x, y)) urwana(t, {x, y}, g.network.costOf([...t.motion.dirs.slice(t.motion.seg), ...t.route]))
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
    world.setDrut(x, y, 2, false)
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

import {REFUND} from '../../shared/balance.ts'
import {cenaWiaduktu, WIADUKTY, wiaduktType} from '../../shared/catalog/wiadukty.ts'
import {bit, chunkAt, type Dir, DX, DY, hasDir, opposite, PIETRO_TORU, type Point, tileKey, tileOf} from '../../shared/geo.ts'
import {headTile} from '../../shared/motion.ts'
import {nazwaZawady, planujWiadukt} from '../../shared/naWiadukcie.ts'
import {coPrzecina} from '../../shared/przejazdy.ts'
import type {Szyny} from '../../shared/rail.ts'
import {os, polaWiaduktu, type Wiadukt} from '../../shared/wiadukty.ts'
import {gruntPodTor, plotAt} from '../../shared/ziemia.ts'
import {type Game, refuse} from '../game.ts'
import {autobusyNa} from '../sim/autobusy.ts'
import {keysUnder, specOf} from '../sim/trains.ts'
import {urwana} from '../sim/wyrwa.ts'
import type {Player, Train} from '../types.ts'
import {wolno, zwroc} from '../zgody.ts'
import {closeCrossing, pytajOTor} from './build.ts'
import {wpisz} from './drogi.ts'
import {sweepOzdoby} from './ozdoby.ts'
import {pilnujPrzystankow} from './przystanki.ts'
import {dir, type Doer, int, needLevel, needNear, text, tile} from './wejscie.ts'
import {dodajWezel} from './wezly.ts'
import {needLand, takeLand} from './ziemia.ts'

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

const szyny = ({layer}: Pick<Wiadukt, 'layer'>): Szyny | null => (layer === 'rail' || layer === 'tram' ? layer : null)
export const pokazWiadukt = (g: Game, w: Wiadukt): void => {
  for (const key of kawalki(w)) g.out.chunk(key, 'wiadukt', w)
}

/** Pola, na których pod nowym wiaduktem leży już tor: to on się podniesie */
export function doPodniesienia(g: Game, w: Wiadukt): Point[] {
  const layer = szyny(w)
  return layer ? polaWiaduktu(w).filter(q => (g.world.mask(layer, q.x, q.y) & os(w.dir)) !== 0) : []
}

/** Na pusty wiadukt wjechał pierwszy tor albo jezdnia, albo zdjęto z niego ostatni */
export function zajmij(g: Game, w: Wiadukt, layer: Wiadukt['layer']): void {
  if (w.layer === layer) return
  g.world.zmienWiadukt(w, layer)
  pokazWiadukt(g, w)
}

/**
 * Stawia wiadukt na polach, za które już zapłacono, jeszcze bez niczego nowego na górze. Tor, który biegł tędy po ziemi, od tej chwili
 * biegnie górą razem ze swoim drutem, a to, co go przecinało, zostaje na dole.
 */
export function postawWiadukt(g: Game, w: Wiadukt): void {
  const world = g.world
  const layer = szyny(w)
  const raised = doPodniesienia(g, w)
  if (layer && raised.length) {
    if (naTorach(g, layer, new Set(raised.map(q => tileKey(q.x, q.y)))).length) refuse('Stoi tu pociąg')
    g.network.cut(layer, raised)
  }
  w.id = world.newId()
  world.addWiadukt(w)
  for (const {x, y} of raised) {
    if (layer !== 'rail' || !(world.wire(x, y) & 1)) continue
    world.setDrut(x, y, 2, true)
    world.setDrut(x, y, 1, world.naZiemi('rail', x, y) !== 0)
  }
  for (const {x, y} of polaWiaduktu(w)) {
    if (!coPrzecina(world, x, y)) closeCrossing(g, x, y)
    if (!world.naZiemi('rail', x, y) && !world.naZiemi('tram', x, y)) world.setTrackOwner(x, y, w.owner)
  }
  if (layer && raised.length) replan(g, layer, raised)
  pokazWiadukt(g, w)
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

/** Zdejmuje z wiaduktu szyny i zwraca pola, które się przez to zmieniły. Sam wiadukt stoi dalej i czeka na coś nowego. */
export function zdejmijSzyny(g: Game, w: Wiadukt): Point[] {
  const world = g.world
  const tiles = polaWiaduktu(w)
  const layer = szyny(w)
  if (!layer) return []
  if (naTorach(g, layer, new Set(tiles.map(q => tileKey(q.x, q.y) + PIETRO_TORU))).length) refuse('Stoi tu pociąg')
  const before = {x: w.x - DX[w.dir], y: w.y - DY[w.dir], d: w.dir}
  const after = {x: w.x + DX[w.dir] * w.n, y: w.y + DY[w.dir] * w.n, d: opposite(w.dir)}
  g.network.cut(layer, [before, ...tiles, after])
  for (const {x, y} of tiles) {
    world.setTile(layer, x, y, world.mask(layer, x, y) & ~os(w.dir))
    world.setDrut(x, y, 2, false)
  }
  for (const {x, y, d} of [before, after]) {
    const mask = world.mask(layer, x, y)
    if (hasDir(mask, d)) world.setTile(layer, x, y, mask & ~bit(d))
  }
  zajmij(g, w, null)
  return [before, ...tiles, after]
}

// --- Kupno i burzenie ---

/** Wiadukt z menu mostów. Staje pusty, chyba że wzdłuż niego leżał już tor albo droga: te od razu wjeżdżają na górę. */
export function kupWiadukt(g: Game, p: Player, id: string, {x, y}: Point, d: Dir, n: number): number {
  const w = g.world
  const type = WIADUKTY.get(id) ?? refuse('Nie ma takiego wiaduktu')
  needLevel(p, type)
  const plan = planujWiadukt(w, {type: id, x, y, dir: d, n}, p.id, q =>
    nazwaZawady(
      w.buildingsOn(plotAt(q.x, q.y)),
      [...w.stations.values()].filter(s => Math.hypot(s.x - q.x, s.y - q.y) < 12),
      q
    )
  )
  if (plan.error) refuse(plan.error)
  const pola = polaWiaduktu(plan.w)
  for (const end of [pola[0]!, pola.at(-1)!]) needNear(p, end.x, end.y)
  const nowy: Wiadukt = {...plan.w, id: 0, owner: p.id}
  const layer = szyny(nowy)
  const raised = doPodniesienia(g, nowy)
  if (layer && raised.length) {
    const czyj = w.trackOwner(raised[0]!.x, raised[0]!.y)
    pytajOTor(g, p, czyj, raised[0]!)
    // Podniesiony tor zostaje przy tym, kto go położył
    if (czyj) nowy.owner = czyj
    if (naTorach(g, layer, new Set(raised.map(q => tileKey(q.x, q.y)))).length) refuse('Stoi tu pociąg')
  }
  // Podnieść da się tylko pustą drogę, a to trzeba wiedzieć, zanim ktoś zapłaci
  if (plan.zmiany.some(z => autobusyNa(g, z.x, z.y).length)) refuse('Stoi tu autobus')
  pilnujPrzystankow(g, plan.zmiany)
  const land = needLand(g, p, gruntPodTor(w, pola, [nowy]))
  g.charge(p, plan.cost + land.cost, 'tory')
  takeLand(g, p, land)
  postawWiadukt(g, nowy)
  if (plan.poklad) {
    dodajWezel(g, {...plan.poklad, id: w.newId()})
    wpisz(g, p, plan.zmiany)
  }
  g.bump(p, 'mosty')
  g.experience(p, 5 + n * 2, 'budowa')
  return nowy.id
}

/** Burzy pusty wiadukt. Z zajętego trzeba najpierw zdjąć to, co po nim biegnie, tak samo jak z mostu. */
export function zburzWiadukt(g: Game, p: Player, id: number): void {
  const world = g.world
  const w = world.wiadukty.all.get(id) ?? refuse('Nie ma takiego wiaduktu')
  if (!wolno(g, p, w.owner)) refuse('To cudzy wiadukt')
  const tiles = polaWiaduktu(w)
  const [a, b] = [tiles[0]!, tiles.at(-1)!]
  const near = Math.hypot(a.x - p.x, a.y - p.y) < Math.hypot(b.x - p.x, b.y - p.y) ? a : b
  needNear(p, near.x, near.y)
  if (w.layer !== null) refuse('Najpierw zdejmij z wiaduktu tor albo drogę')
  world.removeWiadukt(w)
  for (const {x, y} of tiles) if (!world.rail(x, y) && !world.tram(x, y)) world.setTrackOwner(x, y, 0)
  for (const key of kawalki(w)) g.out.chunk(key, 'bez-wiaduktu', w.id)
  sweepOzdoby(g, tiles)
  zwroc(g, p, w.owner, cenaWiaduktu(wiaduktType(w.type), w.n) * REFUND, 'tory')
}

export const doWiadukty: Doer = (g, p, a) => {
  if (a.t === 'wiadukt') return {ok: true, id: kupWiadukt(g, p, text(a.type), tile(a.x, a.y), dir(a.dir), int(a.n))}
  if (a.t === 'zburz-wiadukt') {
    zburzWiadukt(g, p, int(a.id))
    return {ok: true}
  }
  return undefined
}

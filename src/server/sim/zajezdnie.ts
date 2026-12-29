import {buildingType} from '../../shared/catalog/buildings.ts'
import {type Dir, DX, DY, opposite, tileKey, turn} from '../../shared/geo.ts'
import {cellsOf} from '../../shared/obrys.ts'
import type {Layer} from '../../shared/rail.ts'
import {headTile, type Motion} from '../../shared/motion.ts'
import type {Odcinek} from '../../shared/pasy.ts'
import {type Kawalek, lacznik, poSzlaku, prosty, wylot} from '../../shared/szlak.ts'
import {type Stanowisko, stanowiska, zajezdnia} from '../../shared/zajezdnie.ts'
import type {Game} from '../game.ts'
import type {Building, Train} from '../types.ts'
import {autobusyNa, miejsceNaDrodze, wolne} from './autobusy.ts'
import {freeSpot} from './trains.ts'

/** Miejsca postojowe w zajezdniach. Autobus wyjeżdża z placu na prawy pas ulicy, a gdy ta jest jednokierunkowa, na jedyny. */

/** Pas, na który skręca się z placu */
function wyjazd(g: Game, s: Stanowisko): Odcinek | null {
  const [x, y] = [Math.floor(s.x + DX[s.d] * 0.5), Math.floor(s.y + DY[s.d] * 0.5)]
  const p = g.world.mapa.ziemia(x, y)
  if (!p || p.rodzaj === 'skrzyzowanie' || p.rodzaj === 'wezel') return null
  const jest = (d: Dir): Odcinek | undefined =>
    p.odcinki
      .filter(o => o.rodzaj !== 'tramwaj' && o.wjazd === d && prosty(o))
      // Od strony placu, żeby nie ciąć w poprzek całej alei
      .toSorted((a, b) => odPlacu(s, a) - odPlacu(s, b))[0]
  return jest(turn(s.d, 2)) ?? jest(turn(s.d, -2)) ?? null
}
const odPlacu = (s: Stanowisko, o: Odcinek): number => Math.abs((o.linia.p[0]! - s.x) * DX[s.d] + (o.linia.p[1]! - s.y) * DY[s.d])

/** Czoło stoi tyle przed krawędzią placu */
const COFNIETY = 0.14

/** Autobus na stanowisku, z wyjazdem na ulicę już w szlaku. Null, gdy przed bramą nie ma ulicy. */
export function naStanowisku(g: Game, s: Stanowisko, length: number): Motion | null {
  const pas = wyjazd(g, s)
  if (!pas) return null
  const back = opposite(s.d)
  const long = Math.ceil(length + COFNIETY + 0.1)
  const brama = {x: s.x, y: s.y, d: s.d}
  const plac = lacznik({x: s.x + DX[back] * long, y: s.y + DY[back] * long, d: s.d}, brama)
  const luk = {...lacznik(brama, wylot(pas)), pas, bok: 0} as Kawalek
  return poSzlaku([plac, luk], 0, plac.linia.long - COFNIETY)
}

/** Wolne miejsce w zajezdni dla pojazdu tej długości */
export function miejsceWZajezdni(g: Game, b: Building, layer: Layer, length: number): Motion | null {
  const type = buildingType(b.type)
  if (layer === 'tram') {
    for (const c of cellsOf(type, b.turn)) {
      const at = {x: b.x + c.x, y: b.y + c.y}
      const mask = g.world.tram(at.x, at.y)
      if (!mask) continue
      const axis = (31 - Math.clz32(mask & -mask)) as Dir
      const m = freeSpot(g, 'tram', at, axis, length, 1, {t: null})
      if (m) return m
    }
    return null
  }
  const plac = type.plan!.filter(row => row.startsWith('.')).length
  if (length > plac + 0.2) return null
  let brama = false
  for (const s of stanowiska(b, type.size)) {
    const m = naStanowisku(g, s, length)
    if (!m) continue
    brama = true
    if (wolne(g, m, length, null)) return m
  }
  // Zajezdnia bez ulicy od frontu też sprzedaje, tylko autobus czeka na najbliższej jezdni
  return brama ? null : miejsceNaDrodze(g, {x: b.x + (type.size >> 1), y: b.y + (type.size >> 1)}, length, null, type.size + 4)
}

/** Zajezdnia, w której stoi pojazd: tak jak na przystanku, można go tam ulepszyć i sprzedać */
export function wZajezdni(g: Game, t: Train): Building | null {
  const {x, y} = headTile(t.motion)
  const b = g.world.buildings.get(g.world.roofed.get(tileKey(x, y)) ?? -1)
  return b && zajezdnia(b.type) ? b : null
}

/** Czy na placu stoi jeszcze czyjś autobus; dopóki stoi, zajezdni się nie burzy */
export const zajetyPlac = (g: Game, b: Building): boolean =>
  zajezdnia(b.type) !== undefined &&
  cellsOf(buildingType(b.type), b.turn).some(c => !c.solid && autobusyNa(g, b.x + c.x, b.y + c.y).length > 0)

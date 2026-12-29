import {dziobem, liczTrasy, miejsceDla, type Przystan, ruchOf, trasaWodna} from '../src/server/sim/ruchwodny.ts'
import type {Droga, Wynik} from '../src/server/sim/torwodny.ts'
import type {Bridge} from '../src/server/types.ts'
import {statekType} from '../src/shared/catalog/statki.ts'
import {distance, DX, DY, type Point, SIDES, tileKey} from '../src/shared/geo.ts'
import {sequence} from '../src/shared/random.ts'
import {isBuildable, isWater, Terrain} from '../src/shared/worldgen.ts'
import type {TestGame} from './pomoc.ts'

/** Brzegi jednej wody, między którymi da się pływać małym statkiem; przystani jeszcze na nich nie ma */
export function brzegi(g: TestGame, ile: number, {seed = 1, jezioro = true, daleko = 80, typ = 'tramwaj-wodny'} = {}): Przystan[] {
  const {view} = ruchOf(g.game)
  const los = sequence(seed)
  const type = statekType(typ)
  const szeroko = (x: number, y: number): boolean =>
    SIDES.some(d => [6, 12, 18, 24].every(k => isWater(view.kind(x + DX[d] * k, y + DY[d] * k))))
  let id = 9_000_001
  for (let proba = 0; proba < 200; proba++) {
    const out: Przystan[] = []
    const [cx, cy] = [(los() - 0.5) * 5000, (los() - 0.5) * 5000]
    for (let i = 0; i < 4000 && out.length < ile; i++) {
      const x = Math.floor(cx + (los() - 0.5) * daleko * 2)
      const y = Math.floor(cy + (los() - 0.5) * daleko * 2)
      const kind = view.kind(x, y)
      if (!isWater(kind) || (kind === Terrain.RIVER) === jezioro || (jezioro && !szeroko(x, y))) continue
      if (out.some(p => distance(p.x, p.y, x, y) < 16)) continue
      const d = SIDES.find(one => isBuildable(view.kind(x + DX[one], y + DY[one])))
      if (d === undefined) continue
      const p = {id: id++, x, y, lx: DX[d], ly: DY[d]}
      if (!miejsceDla(view, type, p, dziobem(type)) || (out[0] && !drogaMiedzy(g, typ, out[0], p))) continue
      out.push(p)
    }
    if (out.length === ile) return out
  }
  throw new Error('Nie ma takiej wody')
}

/** Trasa policzona od razu albo powód, dla którego jej nie ma */
export function wynikMiedzy(g: TestGame, typ: string, a: Przystan, b: Przystan): Wynik {
  for (;;) {
    const wynik = trasaWodna(g.game, statekType(typ), a, b)
    if (wynik) return wynik
    liczTrasy(g.game, Infinity)
  }
}
export const drogaMiedzy = (g: TestGame, typ: string, a: Przystan, b: Przystan): Droga | null => wynikMiedzy(g, typ, a, b).droga

/** Przegradza wodę w połowie drogi; jedyna przerwa jest pod mostem, który sięga na trzy pola */
export function przegrodz(g: TestGame, a: Point, b: Point, type: string): Bridge {
  const w = g.world
  const x = Math.round((a.x + b.x) / 2)
  const woda = (y: number): boolean => [-5, 0, 5].every(dx => [-5, 0, 5].every(dy => isWater(w.kind(x + dx, y + dy))))
  const y = Array.from({length: 120}, (_, i) => a.y + (i % 2 ? -1 : 1) * Math.ceil(i / 2)).find(woda)!
  for (let i = -900; i <= 900; i++) {
    if (Math.abs(i) < 2) continue
    w.occupied.set(tileKey(x, y + i), -5)
    w.zmianyWody.push({x, y: y + i})
  }
  const most: Bridge = {id: w.newId(), type, owner: 0, x, y: y - 1, dir: 4, n: 3}
  w.addBridge(most)
  return most
}

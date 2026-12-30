import {buildingType} from '../../shared/catalog/buildings.ts'
import type {Goods} from '../../shared/catalog/types.ts'
import {limitOf} from '../../shared/surowce.ts'
import type {Game} from '../game.ts'
import type {Building, Player} from '../types.ts'

/** Magazyny: jedyne miejsce, które zmienia ich zawartość. Zasady w docs/SUROWCE.md. */

export const czyMagazyn = (b: Building): boolean => !!buildingType(b.type).magazyn && !b.budowa

export const magazynyGracza = (g: Game, owner: number): Building[] =>
  [...(g.world.estates.get(owner) ?? [])].map(id => g.world.buildings.get(id)!).filter(czyMagazyn)

/** Ile jeszcze przyjmie, razem z limitem właściciela */
export const wolne = (b: Building, goods: Goods): number =>
  Math.max(0, limitOf(buildingType(b.type), goods, b.ustaw?.[goods]) - (b.stock[goods] ?? 0))

/** Dokłada, ile się zmieści, i oddaje, ile przyjął */
export function doloz(g: Game, b: Building, goods: Goods, n: number): number {
  const moved = Math.min(n, wolne(b, goods))
  if (moved <= 0) return 0
  b.stock[goods] = (b.stock[goods] ?? 0) + moved
  g.world.touch('budynek', b)
  return moved
}

/** Zabiera, ile jest, i oddaje, ile zabrał */
export function zabierz(g: Game, b: Building, goods: Goods, n: number): number {
  const moved = Math.min(n, b.stock[goods] ?? 0)
  if (moved <= 0) return 0
  b.stock[goods]! -= moved
  if (b.stock[goods]! <= 0) delete b.stock[goods]
  g.world.touch('budynek', b)
  return moved
}

/** Wszystko, z czego gracz może budować: skład podręczny i magazyny */
export const razemMa = (g: Game, p: Player, goods: Goods): number =>
  (p.depot[goods] ?? 0) + magazynyGracza(g, p.id).reduce((sum, b) => sum + (b.stock[goods] ?? 0), 0)
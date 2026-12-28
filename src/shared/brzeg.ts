import type {BuildingType} from './catalog/buildings.ts'
import {type Dir, DX, DY} from './geo.ts'
import {cellsOf} from './obrys.ts'
import {isBuildable, isWater, Terrain} from './worldgen.ts'

type Kind = (x: number, y: number) => Terrain

/** Kierunek, w który patrzy front przy danym obrocie: 0 = południe, a dalej zgodnie z zegarem */
const frontOf = (turn: number): Dir => ((4 + 2 * turn) % 8) as Dir

/** Dlaczego budynek na wodzie nie może tu stać; null = może. Jedna reguła dla serwera i podglądu. */
export function shoreTrouble(type: BuildingType, x: number, y: number, turn: number, kind: Kind): string | null {
  const d = frontOf(turn)
  const last = type.size - 1
  let touches = false
  for (const c of cellsOf(type, turn)) {
    const [tx, ty] = [x + c.x, y + c.y]
    const here = kind(tx, ty)
    const front = DX[d] ? c.x === (DX[d] > 0 ? last : 0) : c.y === (DY[d] > 0 ? last : 0)
    if (!isWater(here) && !(front && isBuildable(here)))
      return front ? 'Tu jest za stromo na pomost' : 'Dalej od brzegu: reszta stoi w wodzie'
    if (front && (isBuildable(here) || isBuildable(kind(tx + DX[d], ty + DY[d])))) touches = true
  }
  return touches ? null : 'Pierwszym polem trzeba dotknąć brzegu'
}

/** Czy w zasięgu jest woda, nad którą ten budynek może stać */
export function waterNear(type: BuildingType, x: number, y: number, kind: Kind): boolean {
  const reach = type.nearWater ?? 0
  for (let dx = -reach; dx < type.size + reach; dx++) {
    for (let dy = -reach; dy < type.size + reach; dy++) {
      const here = kind(x + dx, y + dy)
      if (isWater(here) && (type.river || here !== Terrain.RIVER)) return true
    }
  }
  return false
}

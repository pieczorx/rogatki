import type {BuildingType} from './catalog/buildings.ts'
import {type Dir, DX, DY, opposite, type Point, turn as obroc} from './geo.ts'
import {cellsOf} from './obrys.ts'
import {isBuildable, isMorze, isWater, Terrain} from './worldgen.ts'

type Kind = (x: number, y: number) => Terrain

/** Kierunek, w który patrzy front przy danym obrocie: 0 = południe, a dalej zgodnie z zegarem; od 4 to samo na skos */
export const frontOf = (turn: number): Dir => ((turn < 4 ? 4 + 2 * turn : 5 + 2 * turn) % 8) as Dir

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

/** O tyle pól przed złożem zaczyna się budynek, który na nim stoi: większy od złoża obejmuje je ze wszystkich stron */
export const przedZlozem = (type: BuildingType): number => Math.max(0, (type.size - 2) >> 1)

/** Tyle pól wody musi zostać między budynkiem na palach a brzegiem, żeby dało się go opłynąć */
export const OD_BRZEGU = 3

/** Dlaczego budynek na palach nie może tu stać; null = może. Co stoi już w wodzie, tego pilnuje ten, kto pyta. */
export function morzeTrouble(type: BuildingType, x: number, y: number, turn: number, kind: Kind): string | null {
  const pola = cellsOf(type, turn)
  if (pola.some(c => !isMorze(kind(x + c.x, y + c.y)))) return 'Tu nie ma morza, a ten budynek stoi na palach'
  for (let dx = -OD_BRZEGU; dx < type.size + OD_BRZEGU; dx++)
    for (let dy = -OD_BRZEGU; dy < type.size + OD_BRZEGU; dy++)
      if (!isMorze(kind(x + dx, y + dy))) return 'Za blisko brzegu: to staje na pełnym morzu'
  return null
}

/**
 * Pirs, który przychodzi z budynkiem na morzu: pomost wystaje od środka frontu. `glebia` to szerokość jego platformy, czyli `deep`
 * z katalogu.
 */
export function pirsPrzy(b: {type: BuildingType; x: number; y: number; turn: number}, glebia = 1): Point & {axis: Dir; side: Dir} {
  const d = frontOf(b.turn)
  const last = b.type.size - 1
  const srodek = last >> 1
  const far = glebia + 1
  return {
    x: DX[d] ? b.x + (DX[d] > 0 ? last : 0) + DX[d] * far : b.x + srodek,
    y: DY[d] ? b.y + (DY[d] > 0 ? last : 0) + DY[d] * far : b.y + srodek,
    axis: obroc(d, 2),
    side: opposite(d)
  }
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

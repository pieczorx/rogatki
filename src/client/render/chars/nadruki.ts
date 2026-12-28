import type {Garment} from '../../../shared/catalog/ubrania.ts'
import type {Clay} from './clay.ts'
import {type Chest, chestOf, type HumanRig} from './krawiec.ts'

/**
 * Nadruk na gotowej tkaninie. `cloth` to jej ścianki do malowania przez `rig.c.stain`, a `at` miejsce na piersi.
 * Kroje wołają to same, gdy ubranie ma `print`.
 */
export type Print = (rig: HumanRig, cloth: ReturnType<Clay['part']>, g: Garment, at: Chest) => void

export const PRINTS: Readonly<Record<string, Print>> = {}

export function putPrint(rig: HumanRig, cloth: ReturnType<Clay['part']>, g: Garment, at = chestOf(rig)): void {
  if (g.print) PRINTS[g.print]?.(rig, cloth, g, at)
}

import {BUILDING_LIST, type BuildingEffect, buildingType, type EffectKind} from '../../shared/catalog/buildings.ts'
import {effectAt, strongest} from '../../shared/skutki-budynkow.ts'
import type {Game} from '../game.ts'
import type {Building, Player} from '../types.ts'

const REACH = new Map<EffectKind, number>()
for (const {effect, size} of BUILDING_LIST) if (effect) REACH.set(effect.kind, Math.max(REACH.get(effect.kind) ?? 0, effect.reach + size))

/** Budynki z takim skutkiem, które mogą tu sięgać */
export function* around(g: Game, kind: EffectKind, x: number, y: number): Generator<Building> {
  for (const id of g.world.effectGrid.near(x, y, REACH.get(kind) ?? 0)) yield g.world.buildings.get(id)!
}

/** Moc skutku w tym miejscu, 0 gdy nic nie sięga */
export const effectOf = (g: Game, kind: EffectKind, x: number, y: number, owner?: number): number =>
  effectAt(kind, x, y, around(g, kind, x, y), owner)

export const helperAt = (g: Game, kind: EffectKind, x: number, y: number): {b: Building; effect: BuildingEffect} | null => {
  const b = strongest(kind, x, y, around(g, kind, x, y))
  return b && {b, effect: buildingType(b.type).effect!}
}

/** Ile razy więcej doświadczenia daje czynsz: liczą się domy przy własnej szkole, każdy tyle, ile zarabia */
export function schooling(g: Game, p: Player, incomeOf: (g: Game, b: Building) => number): number {
  const own = [...(g.world.estates.get(p.id) ?? [])].map(id => g.world.buildings.get(id)!)
  const schools = own.filter(b => buildingType(b.type).effect?.kind === 'nauka')
  if (!schools.length) return 1
  let all = 0
  let taught = 0
  for (const b of own) {
    const income = incomeOf(g, b)
    all += income
    const {housing, size} = buildingType(b.type)
    if (housing && income) taught += income * effectAt('nauka', b.x + size / 2, b.y + size / 2, schools)
  }
  return all ? 1 + taught / all : 1
}

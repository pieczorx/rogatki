import {LOCALS} from '../../client/render/wildlife.ts'
import {BIOME_IDS, type BiomeId} from '../../shared/biomy.ts'

/** Kto mieszka w której krainie, wie tylko rysowanie świata, bo serwera zwierzęta nie obchodzą */
type Species = (typeof LOCALS)[BiomeId][number][1]
export type WildKind = Species['kind']

/** Każdy gatunek raz, w kolejności z gry */
export const SPECIES: readonly Species[] = [
  ...new Map(
    BIOME_IDS.flatMap(b => LOCALS[b])
      .sort(([a], [b]) => a - b)
      .map(([, s]) => [s.kind, s])
  ).values()
]
export const homesOf = (s: Species): readonly BiomeId[] => s.home
export const speciesIn = (b: BiomeId): WildKind[] => LOCALS[b].map(([, s]) => s.kind)

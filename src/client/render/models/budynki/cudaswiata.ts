import type {Shape} from '../../kit.ts'

/** Słynne budowle reszty świata. Klucz to id z katalogu; front patrzy w +Z, środek kwadratu leży w (0, 0). */
export const MODELE_CUDASWIATA: Record<string, (seed: number) => Shape> = {}

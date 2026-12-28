import type {Shape} from '../../kit.ts'

/** Sklepy i salony. Klucz to id z katalogu; front patrzy w +Z, środek kwadratu leży w (0, 0). */
export const MODELE_SKLEPY: Record<string, (seed: number) => Shape> = {}

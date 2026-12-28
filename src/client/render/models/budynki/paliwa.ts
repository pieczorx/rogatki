import type {Shape} from '../../kit.ts'

/** Dystrybutory, ładowarki, wodór. Klucz to id z katalogu; front patrzy w +Z, środek kwadratu leży w (0, 0). */
export const MODELE_PALIWA: Record<string, (seed: number) => Shape> = {}

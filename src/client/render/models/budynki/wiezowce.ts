import type {Shape} from '../../kit.ts'

/** Wieżowce. Klucz to id z katalogu; front patrzy w +Z, środek kwadratu leży w (0, 0). */
export const MODELE_WIEZOWCE: Record<string, (seed: number) => Shape> = {}

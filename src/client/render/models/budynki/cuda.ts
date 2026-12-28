import type {Shape} from '../../kit.ts'

/** Słynne budowle Europy. Klucz to id z katalogu; front patrzy w +Z, środek kwadratu leży w (0, 0). */
export const MODELE_CUDA: Record<string, (seed: number) => Shape> = {}

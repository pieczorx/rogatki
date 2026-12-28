import type {Shape} from '../src/client/render/kit.ts'

export interface Rzecz {
  shape: Shape
  x: number
  z: number
  y?: number
  turn?: number
  name?: string
  /** Wysokość podpisu; brak = pod spodem */
  high?: number
  /** Nie liczy się do kadru */
  tlo?: boolean
}

/** Sceny z kawałków: porównanie wielkości i stacje, jakie ułoży gracz */
export const SCENY: Record<string, () => Rzecz[]> = {}

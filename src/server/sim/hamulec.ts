import type {Game} from '../game.ts'
import type {Train} from '../types.ts'

/** Do kiedy pociąg jedzie ostrożnie, bo maszynista zobaczył na peronie semafor, który ma nogi */
const zwolnia = new WeakMap<Game, Map<number, number>>()

/** Tak wolno przejeżdża obok: widać, że hamuje, a z tyłu nikt jeszcze nie zdąży go dogonić */
const POWOLI = 2
const NA_ILE_MS = 2500

export function zwolnij(g: Game, t: Train): void {
  const map = zwolnia.get(g) ?? new Map<number, number>()
  zwolnia.set(g, map.set(t.id, g.time + NA_ILE_MS))
}

/** Ile wolno teraz jechać przez taki semafor; pytane przy każdym pociągu w każdym takcie */
export function przezCzapke(g: Game, t: Train): number {
  const map = zwolnia.get(g)
  if (!map?.size) return Infinity
  const until = map.get(t.id)
  if (until === undefined) return Infinity
  if (until > g.time) return POWOLI
  map.delete(t.id)
  return Infinity
}

import {DX, DY, tileKey} from '../../shared/geo.ts'
import type {Game} from '../game.ts'
import type {Bridge} from '../types.ts'

/** Pole -> most, którego przęsło właśnie się rusza, stoi w górze albo zaraz wstanie. Zwykle pusto, więc pytanie nic nie kosztuje. */
const wRuchu = new WeakMap<Game, Map<number, Bridge>>()

export function przesla(g: Game): ReadonlyMap<number, Bridge> {
  let all = wRuchu.get(g)
  if (!all) wRuchu.set(g, (all = new Map()))
  return all
}

export function zaznaczPrzeslo(g: Game, b: Bridge, rusza: boolean): void {
  const all = przesla(g) as Map<number, Bridge>
  for (let i = 0; i < b.n; i++) {
    const key = tileKey(b.x + DX[b.dir] * i, b.y + DY[b.dir] * i)
    if (rusza) all.set(key, b)
    else all.delete(key)
  }
}

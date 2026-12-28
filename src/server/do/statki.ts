import type {Game} from '../game.ts'
import type {Player} from '../types.ts'
import type {Doer} from './wejscie.ts'

export const doStatki: Doer = () => undefined

/** Położenie statku z przeglądarki tego, kto stoi za sterem */
export function steerStatek(_g: Game, _p: Player, _x: number, _y: number, _angle: number, _v: number): void {}

/** Schodzi z pokładu na brzeg albo na pomost */
export function leaveStatek(_g: Game, p: Player): void {
  p.statek = null
}

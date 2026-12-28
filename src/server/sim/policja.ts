import type {Crime} from '../../shared/protocol.ts'
import type {Game} from '../game.ts'
import type {Player} from '../types.ts'

/** Ktoś widział przestępstwo: zaczyna się pościg */
export function accuse(_g: Game, _p: Player, _crime: Crime): void {}

/** Co sekundę: radiowozy, mandaty i te dwa procent, którym się udaje */
export function stepPolice(_g: Game): void {}

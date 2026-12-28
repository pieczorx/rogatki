import type {Game} from '../game.ts'

/** Co sekundę: akty, które straciły ważność, same trafiają na sprzedaż */
export function stepLand(_g: Game): void {}

/** Co sekundę: czynsz i utarg z budynków graczy */
export function stepRent(_g: Game, _dt: number): void {}

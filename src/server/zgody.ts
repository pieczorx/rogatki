import type {Game} from './game.ts'
import type {Player} from './types.ts'

/**
 * Czy gracz może ruszać rzeczy tej osoby: własne zawsze, cudze tylko za jej zgodą.
 * Każda czynność na torach, przystankach, drogach i ziemi pyta o to tutaj, a nie porównuje numerów sama.
 */
export const wolno = (_g: Game, p: Player, owner: number | null): boolean => owner === p.id

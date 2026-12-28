import type {Konto} from '../shared/uslugi.ts'
import type {Game} from './game.ts'
import type {Player} from './types.ts'

/**
 * Konto w bazie. Logowanie na nowym urządzeniu dopisuje jego klucz do `keys`, więc reszta gry dalej zna gracza
 * tylko po kluczu i nic nie wie o hasłach ani sesjach.
 */
export interface Account {
  id: number
  player: number
  mail?: string
  google?: string
  facebook?: string
  /** Skróty kluczy urządzeń */
  keys: string[]
  created: number
  bezReklam?: boolean
}

export const accountOf = (_g: Game, _p: Player): Konto | null => null

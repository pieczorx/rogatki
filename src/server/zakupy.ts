import type {Game} from './game.ts'
import type {Player} from './types.ts'

/** Co można kupić za prawdziwe pieniądze */
export type Produkt = 'baner' | 'bez-reklam'

/** Zapłacony zakup; każdy zapisujemy, zanim cokolwiek damy, żeby powtórzony webhook niczego nie podwoił */
export interface Zakup {
  id: number
  /** Numer sesji Stripe */
  session: string
  product: Produkt
  player: number
  /** Dla banera: id grafiki */
  ref?: string
  /** W najmniejszej jednostce waluty */
  amount: number
  currency: string
  status: 'czeka' | 'zaplacone' | 'zwrot'
  at: number
}

type Paid = (g: Game, p: Player, z: Zakup) => void
const DELIVER: Partial<Record<Produkt, Paid>> = {}

/** Część gry, która sprzedaje, mówi tu, co się dzieje po zapłacie */
export const onPaid = (product: Produkt, run: Paid): void => void (DELIVER[product] = run)
export const deliver = (g: Game, p: Player, z: Zakup): void => DELIVER[z.product]?.(g, p, z)

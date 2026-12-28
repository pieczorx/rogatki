import {SHOUT_RANGE, SWIM_SPEED} from './balance.ts'
import {type Buffs, perkOf, traitOf} from './catalog/rzeczy.ts'

/** Co dają rzeczy z plecaka. Serwer sprawdza nimi krok, a klient go stawia, więc oba liczą tu. */

type Items = Readonly<Record<string, number>>

/** Mnożnik biegu. Pogodę, a razem z nią kalosze i raki, liczy `krok` w skutki.ts. */
export const landPace = (items: Items, buffs: Buffs, now: number): number => traitOf(items, buffs, 'bieg', now)

export const swimPace = (items: Items): number => SWIM_SPEED * perkOf(items, 'plywanie')
export const shoutRange = (items: Items): number => SHOUT_RANGE * perkOf(items, 'glos')

import {SHOUT_RANGE, SWIM_SPEED} from './balance.ts'
import {type Buffs, perkOf, traitOf} from './catalog/rzeczy.ts'
import type {Weather} from './climate.ts'

/** Co dają rzeczy z plecaka. Serwer sprawdza nimi krok, a klient go stawia, więc oba liczą tu. */

type Items = Readonly<Record<string, number>>

/** Mnożnik biegu. Kalosze i raki oddają tylko tyle, ile zabiera pogoda, więc o nią pyta się dopiero przy nich. */
export function landPace(items: Items, buffs: Buffs, now: number, weather: () => Weather): number {
  const pace = traitOf(items, buffs, 'bieg', now)
  const grip = perkOf(items, 'slota')
  if (grip === 1) return pace
  const {rain, snowfall} = weather()
  return pace * (1 + (grip - 1) * Math.max(rain, snowfall))
}

export const swimPace = (items: Items): number => SWIM_SPEED * perkOf(items, 'plywanie')
export const shoutRange = (items: Items): number => SHOUT_RANGE * perkOf(items, 'glos')

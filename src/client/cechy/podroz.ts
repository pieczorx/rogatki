import {pilnuj} from '../podroz.ts'
import type {NowaCecha} from './cecha.ts'

/** Tyle razy na sekundę wystarczy sprawdzić, czy krok jest już zrobiony */
const CO_MS = 150

/** Nawigacja do znacznika. Strzałkę i chorągiewkę rysuje kompas.ts, a zasady są w podroz.ts. */
export const podroz: NowaCecha = () => {
  let kiedy = 0
  return {
    update({now}) {
      if (now < kiedy) return
      kiedy = now + CO_MS
      pilnuj(performance.now())
    }
  }
}

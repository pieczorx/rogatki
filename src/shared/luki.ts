import {type Dir, turnBetween} from './geo.ts'

/**
 * Jak szybko wolno w łuku. Pole toru skręca najwyżej o 45°, więc o ostrości decyduje, ile takich skrętów w jedną stronę
 * leży tuż obok siebie: jeden to łagodny łuk, dwa to róg, a cztery to zawrotka.
 */

/** Na tylu polach skręty liczą się jako jeden łuk */
const OKNO = 4
/** Pola na sekundę przy jednym, dwóch, trzech i czterech skrętach naraz. Zwykłego pociągu łagodny łuk nie spowalnia. */
export const TEMPO_LUKU = [Infinity, 16, 11, 9, 7.5] as const
/** Kto jedzie najwyżej tyle, ten nie zwalnia w żadnym łuku */
export const NAJOSTRZEJ = TEMPO_LUKU[4]

const skret = (dirs: readonly Dir[], i: number): number => (i > 0 && i < dirs.length ? turnBetween(dirs[i - 1]!, dirs[i]!) : 0)

/** Najszybciej, jak wolno przez pole `i` tej drogi; poza łukiem Infinity */
export function tempoLuku(dirs: readonly Dir[], i: number): number {
  const tu = skret(dirs, i)
  if (!tu) return Infinity
  let najwiecej = 1
  for (let od = i - OKNO + 1; od <= i; od++) {
    let suma = 0
    for (let k = od; k < od + OKNO; k++) suma += skret(dirs, k)
    najwiecej = Math.max(najwiecej, suma * Math.sign(tu))
  }
  return TEMPO_LUKU[Math.min(najwiecej, 4)]!
}

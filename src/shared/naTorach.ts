import {countDirs, type Dir, dirsOf, hasDir, opposite} from './geo.ts'
import type {Msg} from './i18n/tlumacz.ts'

/** Biegnie prosto przez całe pole, także na skos */
const prosto = (mask: number): boolean => {
  const [a, b] = dirsOf(mask) as [Dir, Dir | undefined]
  return countDirs(mask) === 2 && hasDir(mask, opposite(a)) && b !== undefined
}

/**
 * Dlaczego droga nie przetnie toru na tym polu. Jedno zdanie na wszystko obwiniało drogę także wtedy, gdy to tor skręcał albo się
 * rozwidlał, i gracz poprawiał nie to, co trzeba.
 */
export function czemuNiePrzetnie(tor: number, droga: number): Msg {
  if (countDirs(tor) > 2) return 'Tu jest rozjazd, a na nim szlaban nie stanie. Przesuń drogę o kilka pól.'
  if (countDirs(tor) === 2 && !prosto(tor)) return 'Tor tu skręca, a przejazd musi być prosty. Przesuń drogę albo przejdź wiaduktem.'
  if (tor & droga) return 'Droga nie pójdzie po torze. Przetnij go w poprzek albo poprowadź ją obok.'
  if (countDirs(tor) < 2) return 'Tor się tu urywa. Dociągnij go pole dalej albo przesuń drogę.'
  if (countDirs(droga) < 2) return 'Droga nie może się skończyć na torach. Pociągnij ją pole dalej.'
  return 'Na torach droga nie skręca i się nie rozwidla. Przejdź przez nie prosto.'
}

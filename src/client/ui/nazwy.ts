import {tr} from '../../shared/i18n/tlumacz.ts'
import {howLong} from '../../shared/miasta.ts'
import {type Named, type NameLog, nameQuote} from '../../shared/nazwy.ts'
import {serverNow} from '../state.ts'

/** Od czego zależy cena nowej nazwy w panelu */
export interface Nazywane {
  co: Named
  dzieje: NameLog
}

/** Za co się właściwie płaci */
const ZART: Record<Named['co'], string> = {
  miasto: tr('Nowe tablice, pieczątki i tort dla urzędu'),
  stacja: tr('Nowe tablice, bilety i głos z megafonu'),
  pociag: tr('Puszka farby i szablon do liter'),
  statek: tr('Farba, pędzel i butelka o burtę')
}
const PIERWSZA: Record<Named['co'], string> = {
  miasto: tr('Pierwsza poprawka w cenie osady'),
  stacja: tr('Pierwsza nazwa w cenie przystanku'),
  pociag: '',
  statek: ''
}

export interface CenaNazwy {
  cena: number
  opis: string
  /** Czemu jeszcze nie wolno */
  powod: string | undefined
}

export function cenaNazwy({co, dzieje}: Nazywane): CenaNazwy {
  const {cost, wait, office} = nameQuote(co, dzieje, serverNow())
  const n = Math.ceil(wait / 60_000)
  return {
    cena: cost,
    opis: cost ? ZART[co.co] : PIERWSZA[co.co],
    powod: office
      ? tr('nowy urząd zmieni nazwę za {czas}', {czas: howLong(office)})
      : wait
        ? tr('farba schnie jeszcze {n} {n|minutę|minuty|minut}', {n})
        : undefined
  }
}

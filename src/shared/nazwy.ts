import {OFFICE_MS} from './miasta.ts'

/** Nazwy własne: ile kosztuje nowa, jak długa może być i jak często wolno ją zmieniać */

/** Co dostaje nową nazwę i od czego zależy jej cena */
export type Named =
  | {co: 'miasto'; population: number}
  /** `served` to pasażerowie, którzy się przez przystanek przewinęli */
  | {co: 'stacja'; level: number; served: number}
  | {co: 'pociag'}
  | {co: 'statek'}

const MINUTE = 60_000

export const NAME_LIMIT: Record<Named['co'], number> = {miasto: 24, stacja: 28, pociag: 24, statek: 24}
/** Odstęp między zmianami, żeby nikt nie grał nazwami w kotka i myszkę */
export const NAME_PAUSE: Record<Named['co'], number> = {miasto: 10 * MINUTE, stacja: 5 * MINUTE, pociag: 20_000, statek: 20_000}
/** Tyle po postawieniu pierwsza własna nazwa jest w cenie */
export const NAME_FREE_MS = 10 * MINUTE

/** Ta sama nazwa z pierwszym wolnym numerem: „Rynek”, „Rynek 2”, „Rynek 3”. Numer z końca liczy się dalej, a nie dokleja drugi. */
export function zNumerem(name: string, limit: number, zajeta: (name: string) => boolean): string {
  if (name.length <= limit && !zajeta(name)) return name
  const rdzen = name.replace(/\s+\d+$/, '')
  for (let n = 2; ; n++) {
    const nowa = `${rdzen.slice(0, limit - 1 - `${n}`.length).trimEnd()} ${n}`
    if (!zajeta(nowa)) return nowa
  }
}

/** Nazwa przystanku według jego poziomu */
const STATION_NAME = [250, 700, 2000, 6000, 18_000] as const
/** Najruchliwszy dworzec płaci tyle razy więcej niż pusty */
const BUSIEST = 5

/** Dwie cyfry znaczące: na bilecie nie widać groszy */
const round = (n: number): number => {
  const step = Math.max(10, 10 ** (Math.floor(Math.log10(n)) - 1))
  return Math.round(n / step) * step
}

/**
 * Ile kosztuje nowa nazwa, w złotych z gry. Wieś to wyraźny wydatek na początku, metropolia to majątek:
 * 40 osób 2000 zł, 500 osób 12 000 zł, 2000 osób 61 000 zł, 8000 osób 480 000 zł.
 */
export function nameCost(what: Named): number {
  switch (what.co) {
    case 'miasto':
      return round(1200 + what.population * 20 + what.population ** 2 / 200)
    case 'stacja':
      return round(
        (STATION_NAME[Math.min(STATION_NAME.length, Math.max(1, what.level)) - 1] ?? 250) *
          Math.min(BUSIEST, 1 + Math.sqrt(Math.max(0, what.served)) / 50)
      )
    case 'pociag':
      return 20
    case 'statek':
      return 50
  }
}

/** Kiedy rzecz powstała i kiedy ostatnio zmieniła nazwę */
export interface NameLog {
  built?: number | undefined
  renamed?: number | undefined
  /** Kiedy obecny burmistrz przejął urząd od poprzedniego */
  took?: number | undefined
}

/** Cena nowej nazwy teraz i ile trzeba jeszcze na nią poczekać: aż wyschnie farba albo aż minie początek urzędowania */
export const nameQuote = (what: Named, {built, renamed, took}: NameLog, now: number): {cost: number; wait: number; office: number} => ({
  cost: renamed === undefined && built && now - built < NAME_FREE_MS ? 0 : nameCost(what),
  wait: renamed === undefined ? 0 : Math.max(0, renamed + NAME_PAUSE[what.co] - now),
  office: took === undefined ? 0 : Math.max(0, took + OFFICE_MS - now)
})

import pierwsza from '../nowosci/0.1.ts'
import {hash} from '../random.ts'

/**
 * Ważne daty z prawdziwego kalendarza w polskiej strefie i terminy rzeczy, które zdarzają się raz na miesiąc albo raz na rok.
 * Wszystko wynika z zegara serwera, więc przestawienie zegara w przeglądarce nic nie daje, a w testach i w studio wystarczy
 * przestawić zegar serwera.
 */

const GODZINA = 3_600_000
const DOBA = 24 * GODZINA

const warszawa = new Intl.DateTimeFormat('en-CA', {timeZone: 'Europe/Warsaw', year: 'numeric', month: '2-digit', day: '2-digit'})

/** Numer dnia w Warszawie, licząc od 1 stycznia 1970 */
let znany = {godzina: -1, dzien: 0}
export function dzienW(time: number): number {
  // Dzień zmienia się o pełnej godzinie, więc kalendarza wystarczy zapytać raz na godzinę
  const godzina = Math.floor(time / GODZINA)
  if (godzina !== znany.godzina) znany = {godzina, dzien: Math.round(Date.parse(warszawa.format(time)) / DOBA)}
  return znany.dzien
}

const dzien = (rok: number, miesiac: number, ktory: number): number => Date.UTC(rok, miesiac - 1, ktory) / DOBA

/** Niedziela wielkanocna jako numer dnia: wzór dla kalendarza gregoriańskiego, dobry na każdy rok */
export function wielkanoc(rok: number): number {
  const a = rok % 19
  const b = Math.floor(rok / 100)
  const c = rok % 100
  const h = (19 * a + b - Math.floor(b / 4) - Math.floor((b - Math.floor((b + 8) / 25) + 1) / 3) + 15) % 30
  const l = (32 + 2 * (b % 4) + 2 * Math.floor(c / 4) - h - (c % 4)) % 7
  const m = Math.floor((a + 11 * h + 22 * l) / 451)
  const n = h + l - 7 * m + 114
  return dzien(rok, Math.floor(n / 31), (n % 31) + 1)
}

/** Urodziny gry to dzień pierwszej wersji z listy nowości */
const [, MIESIAC_URODZIN, DZIEN_URODZIN] = pierwsza.dzien.split('-').map(Number) as [number, number, number]

const SWIETA = {
  /** 1 kwietnia */
  prima: (d: number, rok: number) => d === dzien(rok, 4, 1),
  /** Ostatni czwartek przed Wielkim Postem */
  paczki: (d: number, rok: number) => d === wielkanoc(rok) - 52,
  /** Poniedziałek po Wielkanocy */
  dyngus: (d: number, rok: number) => d === wielkanoc(rok) + 1,
  mikolajki: (d: number, rok: number) => d === dzien(rok, 12, 6),
  wigilia: (d: number, rok: number) => d === dzien(rok, 12, 24),
  /** Czwartek to dzień zero, więc piątek ma resztę 1 */
  trzynasty: (d: number) => d % 7 === 1 && new Date(d * DOBA).getUTCDate() === 13,
  urodziny: (d: number, rok: number) => d === dzien(rok, MIESIAC_URODZIN, DZIEN_URODZIN),
  /** Dzień Kolejarza: raz na rok wszystko przyjeżdża punktualnie */
  punktualny: (d: number, rok: number) => d === dzien(rok, 11, 25)
} satisfies Record<string, (dzien: number, rok: number) => boolean>
export type Swieto = keyof typeof SWIETA

const ID = Object.keys(SWIETA) as Swieto[]
let dzisiaj: {dzien: number; swieta: ReadonlySet<Swieto>} = {dzien: NaN, swieta: new Set()}

/** Co dziś świętujemy. Jeden dzień bywa dwoma świętami naraz, na przykład lany poniedziałek 1 kwietnia. */
export function swieta(time: number): ReadonlySet<Swieto> {
  const d = dzienW(time)
  if (d !== dzisiaj.dzien) {
    const rok = new Date(d * DOBA).getUTCFullYear()
    dzisiaj = {dzien: d, swieta: new Set(ID.filter(id => SWIETA[id](d, rok)))}
  }
  return dzisiaj.swieta
}
export const jest = (id: Swieto, time: number): boolean => swieta(time).has(id)

// --- Rzadkie zdarzenia ---

interface Termin {
  /** Jedno okno na tyle dni */
  co: number
  /** Ile milisekund trwa okno; w tym czasie każdy, kto gra, zobaczy to raz */
  trwa: number
}
export const RZADKIE = {
  ufo: {co: 3, trwa: 2 * GODZINA},
  zloty: {co: 30, trwa: GODZINA},
  przyszlosc: {co: 14, trwa: GODZINA}
} as const satisfies Record<string, Termin>
export type Rzadkie = keyof typeof RZADKIE

/** Początek okna numer `ktore`: wylosowany dzień, zawsze po południu albo wieczorem, gdy gra najwięcej osób */
export function oknoRzadkie(id: Rzadkie, ktore: number): number {
  const {co} = RZADKIE[id]
  const los = hash(ktore, co, 0x5ec)
  return (ktore * co + (los % co)) * DOBA + (14 + ((los >>> 8) % 6)) * GODZINA
}

/** Numer okna, które właśnie trwa, albo null */
export function rzadkieTeraz(id: Rzadkie, time: number): number | null {
  const ktore = Math.floor(time / DOBA / RZADKIE[id].co)
  const od = oknoRzadkie(id, ktore)
  return time >= od && time < od + RZADKIE[id].trwa ? ktore : null
}

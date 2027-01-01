import type {Prosba} from '../index.ts'
import {banery} from './banery.ts'
import {bilety} from './bilety.ts'
import {gra} from './gra.ts'
import {gracze} from './gracze.ts'
import type {Html} from './html.ts'
import {naZywo} from './na-zywo.ts'
import {odwiedziny} from './odwiedziny.ts'
import {przeglad} from './przeglad.ts'
import {sprzedaz} from './sprzedaz.ts'
import {strony} from './strony.ts'
import {technika} from './technika.ts'
import {ustawienia} from './ustawienia.ts'
import {zgody} from './zgody.ts'
import {zrodla} from './zrodla.ts'

/** Dział panelu pod /admin/<id>. Hasło i żeton formularza sprawdza wcześniej `admin.ts`. */
export interface Zakladka {
  id: string
  nazwa: string
  /** `form` to żeton, który musi być w każdym formularzu (`token(form)`) */
  widok(ask: Prosba, form: string): Html | Promise<Html>
  /**
   * Formularz wysłany na /admin/<co>. False: to nie jest jej formularz. True: zrobione, wraca na zakładkę.
   * Napis: odmowa do pokazania.
   */
  czynnosc?(ask: Prosba, co: string, form: URLSearchParams): boolean | string | Promise<boolean | string>
  /** Zakładka ze statystykami (pulpit.ts): dostaje styl i skrypt wykresów, a w adresie ma zakres dni */
  wykresy?: true
  /** Co ile sekund ma się sama odświeżać */
  odswiez?: number
  /** Tabela o tym numerze jako plik; null: nie ma takiej */
  csv?(ask: Prosba, form: string, co: string): Promise<string | null>
}

/** Pierwsza otwiera się pod samym /admin */
export const ZAKLADKI: readonly Zakladka[] = [
  przeglad,
  naZywo,
  odwiedziny,
  zrodla,
  strony,
  gracze,
  gra,
  sprzedaz,
  bilety,
  banery,
  technika,
  zgody,
  ustawienia
]

import type {Prosba} from '../index.ts'
import {banery} from './banery.ts'
import {bilety} from './bilety.ts'
import type {Html} from './html.ts'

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
}

/** Pierwsza otwiera się pod samym /admin */
export const ZAKLADKI: readonly Zakladka[] = [banery, bilety]

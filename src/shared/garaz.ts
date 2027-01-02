import type {CarInfo} from './protocol.ts'
import {vehicle} from './catalog/vehicles.ts'
import {clamp} from './geo.ts'
import type {Msg} from './i18n/tlumacz.ts'

/**
 * Garaż: pojazd, dla którego nie ma miejsca na torze, zostaje na liście właściciela, ale nie ma go na mapie. Laweta
 * dowozi go na wybrany przystanek. Dopóki tu stoi, niczego nie blokuje i niczego nie gubi.
 */
export interface Garaz {
  od: number
  /** Dlaczego tu stoi */
  powod: Msg
  /** Odstawiła go gra albo gospodarz toru, więc dowóz nic nie kosztuje */
  gratis?: true
  /** Przystanek, na który wiezie go laweta, i kiedy tam będzie */
  dokad?: number
  bedzie?: number
  /** Laweta stoi już przy przystanku i czeka, aż zwolni się tor */
  czeka?: true
  /** Kupiony razem z innymi na jedną linię: nigdy jeszcze nie jeździł i wyjedzie sam, gdy przyjdzie jego kolej */
  nowy?: true
  /** Zajezdnia, z której wtedy wyjedzie, zamiast z przystanku `dokad` */
  brama?: number
}

/** To samo dla właściciela */
export interface GarazInfo {
  powod: Msg
  /** Ile weźmie laweta */
  cena: number
  dokad?: number
  bedzie?: number
  czeka?: true
  nowy?: true
}

/** Odmowy, po których klient wie, że nie ma już czego pokazywać: pojazd sprzedano, choćby z innej karty, albo zmienił właściciela */
export const NIE_MA_POJAZDU = 'Nie ma takiego pojazdu'
export const CUDZY_POJAZD = 'To nie twój pojazd'

/** Za lawetę po pojazd, który właściciel schował sam: jeden procent jego ceny, a za darmowy nic */
export function cenaLawety(cars: readonly Pick<CarInfo, 'type'>[]): number {
  const sum = cars.reduce((all, c) => all + vehicle(c.type).price, 0)
  return sum && Math.max(10, Math.round(sum / 1000) * 10)
}

/** Laweta jedzie chwilę, a z drugiego końca świata najwyżej minutę */
export const czasLawety = (far: number): number => Math.round(clamp(10 + far * 0.1, 10, 60)) * 1000

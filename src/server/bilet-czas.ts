import {zaMiesiecy} from '../shared/terminy.ts'

/**
 * Czas biletu składa się z kawałków, jeden za drugim. Miesiąc abonamentu ma daty od Stripe i stoi w miejscu, a wszystko inne
 * ustawia się za nim: najpierw kupione miesiące, potem podarowane. Gdy abonament się odnowi, tamte przesuwają się dalej
 * i niczego nie tracą.
 */
export interface Kawalek {
  /** Numer zakupu albo `kod-…` i `dar-…` */
  nr: string
  rodzaj: 'abonament' | 'raz' | 'kod' | 'dar'
  from: number
  until: number
  /** Całe miesiące kawałka, który jeszcze nie ruszył: liczą się od dnia, w którym ruszy. Potem zostaje już tylko reszta. */
  months?: number
  /** Ile już zeszło, zanim kawałek ustąpił miejsca innemu */
  used: number
  /** Daty ustalił Stripe */
  stale?: true
  /** Spór w banku: czas stoi i tyle z niego zostało */
  stop?: number
}

const caly = (k: Kawalek): number => k.used + k.until - k.from

/** Ile z kawałka jeszcze przed nami */
export const zostalo = (k: Kawalek, now: number): number => k.stop ?? Math.max(0, k.until - Math.max(now, k.from))

/** Jaka część kawałka jest niewykorzystana, od 0 do 1 */
export const czesc = (k: Kawalek, now: number): number => {
  const all = caly(k)
  return all > 0 ? Math.min(1, zostalo(k, now) / all) : 0
}

const biegnie = (k: Kawalek): boolean => k.stop === undefined
const darowany = (k: Kawalek): boolean => k.rodzaj === 'kod' || k.rodzaj === 'dar'

/** Koniec ostatniego miesiąca, za który zapłacił abonament; 0, gdy takiego nie ma */
export const koniecStalych = (list: readonly Kawalek[]): number => Math.max(0, ...list.filter(k => k.stale && biegnie(k)).map(k => k.until))

export const koniecCzasu = (list: readonly Kawalek[]): number => Math.max(0, ...list.filter(biegnie).map(k => k.until))

/**
 * Ustawia ruchome kawałki od nowa, jeden za drugim. `nowy` to miesiąc abonamentu, o którym dowiadujemy się dopiero teraz:
 * co w tym czasie zeszło z kupionego albo podarowanego miesiąca, wraca, bo ten czas opłacił już abonament.
 */
export function uloz(list: readonly Kawalek[], now: number, nowy?: {from: number; until: number}): void {
  let at = Math.max(now, koniecStalych(list))
  const ruchome = list.filter(k => !k.stale && biegnie(k))
  for (const k of [...ruchome.filter(k => !darowany(k)), ...ruchome.filter(darowany)]) {
    if (k.months !== undefined && k.from >= now) {
      k.from = at
      k.until = zaMiesiecy(at, k.months)
      at = k.until
      continue
    }
    delete k.months
    const end = Math.min(now, k.until)
    const ran = Math.max(0, end - k.from)
    const free = nowy ? Math.max(0, Math.min(end, nowy.until) - Math.max(k.from, nowy.from)) : 0
    const used = k.used + ran - free
    const rest = caly(k) - used
    if (rest <= 0) continue
    k.used = used
    k.from = at
    k.until = at + rest
    at = k.until
  }
}

/** Spór: czas staje, a reszta przesuwa się bliżej */
export function zatrzymaj(list: readonly Kawalek[], k: Kawalek, now: number): void {
  k.stop = zostalo(k, now)
  if (k.from < now) delete k.months
  uloz(list, now)
}

/** Po wygranym sporze kawałek dostaje tyle, ile mu zostało, tylko już bez dat od Stripe */
export function pusc(list: readonly Kawalek[], k: Kawalek, now: number): void {
  const rest = k.stop ?? 0
  if (k.months === undefined) k.used = caly(k) - rest
  k.from = now
  k.until = now + rest
  delete k.stop
  delete k.stale
  uloz(list, now)
}

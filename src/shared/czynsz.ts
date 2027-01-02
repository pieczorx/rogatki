import {type BuildingType, wartoscOf} from './catalog/buildings.ts'

/**
 * Z czego żyją budynki. Pełny dochód wynika z ceny razem z materiałami, więc nowy budynek w katalogu nie wymaga strojenia: drogi oddaje
 * więcej na minutę, ale zwraca się dłużej, i dzięki temu pieniądze nie rosną lawiną.
 */
export type Trade = 'mieszkania' | 'uslugi' | 'turysci' | 'wiatr' | null

export function tradeOf(type: BuildingType): Trade {
  if (type.housing) return 'mieszkania'
  if (type.wiatr) return 'wiatr'
  if (type.group === 'cud' || type.group === 'kurort') return 'turysci'
  if ((type.group === 'uslugi' || type.group === 'sklep' || type.group === 'paliwo') && type.jobs) return 'uslugi'
  return null
}

const PATIENCE: Record<NonNullable<Trade>, number> = {mieszkania: 1, uslugi: 1.2, turysci: 1.5, wiatr: 1.5}

/** Po tylu minutach gry pełny budynek w zwykłej okolicy oddaje swoją cenę */
export const paybackMinutes = (type: BuildingType): number => (26 + 3 * type.level) * PATIENCE[tradeOf(type) ?? 'mieszkania']

/** Ile na minutę daje pełny budynek w okolicy, w której nic nie ma */
export function fullIncome(type: BuildingType): number {
  if (!tradeOf(type)) return 0
  return (type.wartosc ?? type.price ?? (type.housing ?? 0) * 27) / paybackMinutes(type)
}

/** Tylu mieszkańców utrzyma usługę: droższa potrzebuje większego miasta */
export const customersOf = (type: BuildingType): number => (tradeOf(type) === 'uslugi' ? wartoscOf(type) / 25 : 0)

/** Z tylu pól park, sklep, stacja i cud podnoszą czynsz */
export const APPEAL_REACH = 14

/** Co jest w okolicy budynku */
export interface Around {
  /** Suma nastroju z parków i usług */
  mood: number
  park: boolean
  sklep: boolean
  stacja: boolean
  cud: boolean
}

/** Dopisuje do okolicy to, co wnosi budynek odległy o tyle pól, licząc od jego ściany */
export function wOkolicy(out: Around, type: BuildingType, far: number): void {
  if (far > APPEAL_REACH) return
  out.mood += (type.mood ?? 0) * (1 - Math.max(0, far) / (APPEAL_REACH * 2))
  if (type.mood && !type.jobs) out.park = true
  if (type.group === 'sklep' || type.shelf === 'handel') out.sklep = true
  if (type.group === 'cud') out.cud = true
}

/** Mnożnik czynszu za okolicę: 1 na pustkowiu, około 2 w najlepszym miejscu miasta. Dziesiąty park prawie nic nie zmienia. */
export const appealOf = (a: Around): number =>
  1 + 0.55 * (1 - Math.exp(-a.mood / 0.3)) + (a.sklep ? 0.1 : 0) + (a.stacja ? 0.15 : 0) + (a.cud ? 0.25 : 0)

/** Co tyle sekund wpada czynsz */
export const RENT_SECONDS = 15

/** Wyścig pieszo albo na hulajnodze między dwiema stacjami */

export interface Runner {
  id: number
  name: string
  country: string
  /** Czas w ms; null = jeszcze biegnie, -1 = odpada */
  time: number | null
}

export interface RacePoint {
  id: number
  name: string
  x: number
  y: number
}

export interface Race {
  id: number
  from: RacePoint
  to: RacePoint
  start: number
  until: number
  runners: Runner[]
  /** Najlepszy czas na tej trasie, zanim ruszył ten wyścig */
  record: {name: string; time: number; country?: string; by?: number} | null
}

/** Tyle czasu mają chętni, żeby podejść na start */
export const RACE_NOTICE_MS = 15_000
export const RACE_MIN = 14
export const RACE_MAX = 220
/** Z tylu pól liczy się start i meta */
export const RACE_START_REACH = 9
export const RACE_FINISH_REACH = 2.6

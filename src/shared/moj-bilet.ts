import type {Waluta} from './ceny.ts'

/** Tyle dni działa bilet, gdy nie udało się pobrać następnej opłaty. Potem abonament kończy się sam i nikt już nic nie pobiera. */
export const ZWLOKA_DNI = 7

/** Tyle razy więcej drobiazgów stawia ktoś z biletem. Co stoi ponad limit, gdy bilet się skończy, zostaje. */
export const WIECEJ_OZDOB = 1.5

/** Na ile miesięcy bywają kody */
export const KODY_MIESIACE = [1, 3, 6, 12] as const

/** Bez znaków, które łatwo pomylić, czytając z ekranu: O i 0, I i 1, S i 5, B i 8, Z i 2, G i 6 */
export const KOD_ZNAKI = 'ACDEFGHJKLMNPQRTUVWXY3479'
const KOD_PRZED = 'WYKOLEJKA'
const KOD_DLUGOSC = 8

/** To, co ktoś wpisał albo wkleił, w jednej postaci; null, gdy to na pewno nie kod */
export function czytajKod(text: unknown): string | null {
  if (typeof text !== 'string' || text.length > 60) return null
  const same = text.toUpperCase().replaceAll(/[^A-Z0-9]/g, '')
  const core = same.startsWith(KOD_PRZED) && same.length > KOD_DLUGOSC ? same.slice(KOD_PRZED.length) : same
  return core.length === KOD_DLUGOSC && [...core].every(z => KOD_ZNAKI.includes(z)) ? zapiszKod(core) : null
}
export const zapiszKod = (core: string): string => `${KOD_PRZED}-${core.slice(0, 4)}-${core.slice(4)}`

/** Bilet widziany przez właściciela */
export interface MojBilet {
  /** Do kiedy działa; przy abonamencie, który trwa, do następnej opłaty */
  until: number
  /** Opłaca się sam; null przy jednym miesiącu i przy kodach */
  abonament: null | {
    /** `trwa` i odnowi się, `konczy` po rezygnacji, `zalega`: bank nie przepuścił opłaty */
    stan: 'trwa' | 'konczy' | 'zalega'
    /** Kiedy następna opłata albo, po rezygnacji, koniec opłaconego miesiąca */
    next: number
    amount: number
    currency: Waluta
    /** Strona Stripe, na której da się dopłacić albo podać inną kartę */
    pay?: string
  }
  /** Kawałek, który czeka, aż skończy się abonament: kupiony miesiąc albo czas z kodu */
  potem?: number
  /** Od ostatniej wpłaty można jeszcze odstąpić: do kiedy i ile wraca */
  undo?: {until: number; back: number; currency: Waluta; abonament: boolean}
}

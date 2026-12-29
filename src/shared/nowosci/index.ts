import w04 from './0.4/index.ts'
import type {Wersja} from './typy.ts'

export type {Gdzie, Nowosc, Wersja} from './typy.ts'

/** Wszystkie wersje, od najnowszej */
export const WERSJE: readonly Wersja[] = [w04]

import type {Waluta} from './ceny.ts'

/** Najdalej na tyle miesięcy naprzód da się zapłacić */
export const MIESIECY_MAX = 12
/** Tyle dni po końcu grafika czeka na przedłużenie */
export const GRAFIKA_CZEKA_DNI = 60
/** Tyle dni ma kupujący na odstąpienie od umowy bez podania powodu */
export const ODSTAPIENIE_DNI = 14

/**
 * `szkic`: wgrany i jeszcze niezapłacony, `pusty`: zapłacony, ale bez grafiki, `czeka` na akceptację, `wisi`: widzą go
 * wszyscy, `zmiana`: wisi stara grafika, a nowa czeka, `sprawdzany`: schowany po zgłoszeniach, `odrzucony`: pieniądze
 * wracają, `wstrzymany`: bank sprawdza płatność, `minal`: skończył się opłacony czas, a grafika czeka na przedłużenie,
 * `koniec`: nikt go nie przedłużył i grafiki już nie ma.
 */
export type StanBanera = 'szkic' | 'pusty' | 'czeka' | 'wisi' | 'zmiana' | 'sprawdzany' | 'odrzucony' | 'wstrzymany' | 'minal' | 'koniec'

/** Baner widziany przez właściciela */
export interface BanerInfo {
  id: number
  /** Nośnik z catalog/tablice.ts */
  type: string
  state: StanBanera
  /** Skrót najnowszej grafiki; po nim widać, że podgląd trzeba pobrać jeszcze raz */
  picture: string | null
  /** Postawiony jako ta ozdoba; null = leży w magazynie */
  ozdoba: number | null
  /** Dlaczego ostatnią grafikę odrzucono: numer z `POWODY` i dopisek */
  why?: Powod
  note?: string
  /** Koniec opłaconego czasu; null = miesiąc jeszcze nie ruszył, bo nikt inny tego banera nie widział */
  until: number | null
  /** Ile miesięcy opłacono */
  months: number
  /** Dlaczego nie da się go teraz przedłużyć; null = da się */
  stop: string | null
  /** Ostatnia wpłata, od której można jeszcze odstąpić: do kiedy i ile z niej wróci */
  undo?: {until: number; back: number; currency: Waluta}
}

/** Z tego wybiera i zgłaszający, i ten, kto odrzuca */
export const POWODY = {
  nagosc: 'Nagość albo seks',
  przemoc: 'Przemoc albo groźby',
  nienawisc: 'Nienawiść',
  dane: 'Czyjeś zdjęcie albo dane bez zgody',
  cudze: 'Cudza grafika albo marka',
  oszustwo: 'Oszustwo albo podejrzany odnośnik',
  prawo: 'Coś, czego zabrania prawo',
  inne: 'Coś innego'
} as const
export type Powod = keyof typeof POWODY
export const jestPowodem = (v: unknown): v is Powod => typeof v === 'string' && Object.hasOwn(POWODY, v)

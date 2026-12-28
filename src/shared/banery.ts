/**
 * `szkic`: wgrany i jeszcze niezapłacony, `pusty`: zapłacony, ale bez grafiki, `czeka` na akceptację, `wisi`: widzą go
 * wszyscy, `zmiana`: wisi stara grafika, a nowa czeka, `sprawdzany`: schowany po zgłoszeniach, `odrzucony`: pieniądze
 * wracają, `wstrzymany`: bank sprawdza płatność.
 */
export type StanBanera = 'szkic' | 'pusty' | 'czeka' | 'wisi' | 'zmiana' | 'sprawdzany' | 'odrzucony' | 'wstrzymany'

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

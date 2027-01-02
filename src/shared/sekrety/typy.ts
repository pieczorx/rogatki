/** Działy dziennika, w tej kolejności stoją na stronie */
export const DZIALY_SEKRETOW = {
  pociagi: 'Pociągi i auta',
  ludzie: 'Ludzie',
  zwierzeta: 'Zwierzęta',
  pogoda: 'Pogoda i pora dnia',
  budynki: 'Budynki',
  drogi: 'Drogi i policja',
  woda: 'Woda',
  rzeczy: 'Ubrania i rzeczy',
  nazwy: 'Nazwy',
  ekran: 'Ekran i klawisze',
  daty: 'Ważne daty',
  razem: 'Razem z innymi',
  rzadkie: 'Bardzo rzadkie'
} as const
export type DzialSekretow = keyof typeof DZIALY_SEKRETOW

export interface Sekret {
  dzial: DzialSekretow
  /** Widać ją dopiero po odkryciu */
  nazwa: string
  /** Co się stało, jednym zdaniem; też dopiero po odkryciu */
  opis: string
  /** Podpowiedź przed odkryciem: naprowadza, ale nie zdradza */
  trop: string
  /** Dzieje się tylko na ekranie, więc zgłasza go przeglądarka. Reszty pilnuje serwer. */
  ekran?: true
}

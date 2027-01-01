/** Od tratwy po lodołamacz; same statki są w katalogu gry, a każdy da się kupić bez biletu miesięcznego */
export const STATKI = ['tratwa', 'zkw', 'perlowka', 'titanik', 'zakleszczony', 'lodolamacz'] as const
export type StatekId = (typeof STATKI)[number]

/** Wybory gościa. Są wspólne dla całej strony, więc strój z portu wraca w finale i na motocyklu w garażu. */
export interface Gosc {
  stroj: string
  /** Który raz losowano strój; to samo losowanie daje te same ciuchy */
  los: number
  statek: string
}
export const GOSC: Gosc = {stroj: 'jaskinia', los: 0, statek: 'titanik'}

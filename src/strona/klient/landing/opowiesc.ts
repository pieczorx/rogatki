/** Kroki opowieści po kolei i to, ile ekranów trzeba na każdy przewinąć. Z tego korzystają strona, skrypt i scena. */
export const KROKI = [
  {id: 'laka', ekrany: 0.95},
  {id: 'przymierzalnia', ekrany: 1.2},
  {id: 'rogatki', ekrany: 1.25},
  {id: 'wies', ekrany: 1.1},
  {id: 'miasto', ekrany: 1.2},
  {id: 'wezel', ekrany: 1.25},
  {id: 'pogoda', ekrany: 1.25},
  {id: 'port', ekrany: 1.4},
  {id: 'noc', ekrany: 1.5}
] as const
export type KrokId = (typeof KROKI)[number]['id']

const WEZEL = KROKI.findIndex(k => k.id === 'wezel')
/** Na węźle, za miastem, zegar świata staje: miasto czeka z pogodą, aż gość wróci */
export const zegar = (u: number): number => (u < WEZEL - 0.3 ? u : u < WEZEL + 0.7 ? WEZEL - 0.3 : u - 1)
export const zZegara = (c: number): number => (c < WEZEL - 0.3 ? c : c + 1)

export const DROGA = KROKI.reduce((suma, k) => suma + k.ekrany, 0)

/** Miejsce w opowieści: całość to numer kroku, ułamek to jego przebyta część. `p` to przewinięcie całego rozdziału, 0-1. */
export function miejsceW(p: number): number {
  let d = Math.max(0, Math.min(1, p)) * DROGA
  for (const [i, {ekrany}] of KROKI.entries()) {
    if (d <= ekrany) return i + d / ekrany
    d -= ekrany
  }
  return KROKI.length
}

/** Odwrotnie: dokąd przewinąć, żeby stanąć w danym miejscu opowieści */
export function przewiniecieDo(u: number): number {
  const n = Math.min(KROKI.length - 1, Math.floor(u))
  return (KROKI.slice(0, n).reduce((suma, k) => suma + k.ekrany, 0) + (u - n) * KROKI[n]!.ekrany) / DROGA
}

export const POGODY = ['slonce', 'snieg', 'piasek', 'prad'] as const
export type Pogoda = (typeof POGODY)[number]
/** Od tratwy po lotniskowiec; ceny i żarty są w katalogu gry */
export const STATKI = ['tratwa', 'zkw', 'perlowka', 'titanik', 'zakleszczony', 'lotniskowiec'] as const
/** Od pięciu rond w jednym po trzydzieści dziewięć filarów */
export const WEZLY = ['swindon', 'bez-wyjscia', 'koniczyna', 'platanina'] as const
export const SWIATLA = ['domowe', 'roz', 'zorza', 'szlaban', 'impreza'] as const
export type Swiatlo = (typeof SWIATLA)[number]

/** Wybory gościa. Są wspólne dla całej strony, więc strój z przymierzalni wraca w porcie i w finale. */
export interface Gosc {
  stroj: string
  /** Który raz losowano strój; to samo losowanie daje te same ciuchy */
  los: number
  /** Ile razy kliknięto „Opuść szlaban” */
  szlaban: number
  nazwa: string
  wezel: string
  pogoda: Pogoda
  statek: string
  swiatlo: Swiatlo
}
export const GOSC: Gosc = {
  stroj: 'jaskinia',
  los: 0,
  szlaban: 0,
  nazwa: '',
  wezel: 'platanina',
  pogoda: 'snieg',
  statek: 'titanik',
  swiatlo: 'domowe'
}

/** Co scena odpowiada stronie */
export type Odpowiedz = {co: 'rogatka'; ile: number; auto: number; sam: boolean} | {co: 'stroj'; cena: number}

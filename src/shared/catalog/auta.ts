export type Fuel = 'benzyna' | 'prad' | 'wodor'

/** Kształt nadwozia: z niego rysunek 3D dobiera bryłę, a szczegóły dokłada po `id` */
export type AutoBody =
  | 'maluch'
  | 'kompakt'
  | 'sedan'
  | 'kombi'
  | 'suv'
  | 'pickup'
  | 'van'
  | 'sportowe'
  | 'hiper'
  | 'kabriolet'
  | 'klasyk'
  | 'ciezarowka'
  | 'kanciak'

export interface AutoType {
  id: string
  /** Śmieszna nazwa, po której i tak wiadomo, o co chodzi */
  name: string
  /** Null = nie do kupienia: radiowóz, furgonetka kuriera */
  price: number | null
  level: number
  fuel: Fuel
  body: AutoBody
  /** Pola na sekundę na autostradzie */
  speed: number
  /** Pola na sekundę do kwadratu */
  acc: number
  /** Ile pól przejedzie na pełnym baku */
  range: number
  seats: number
  /** Ile sztuk towaru zmieści */
  trunk: number
  colors: readonly string[]
  joke: string
}

const LIST: readonly AutoType[] = [
  {
    id: 'maluch',
    name: 'Maluch 126 Pe',
    price: 1900,
    level: 2,
    fuel: 'benzyna',
    body: 'maluch',
    speed: 6,
    acc: 1.6,
    range: 2600,
    seats: 4,
    trunk: 6,
    colors: ['#d8322a', '#e9d9a8', '#3f7fb5', '#5c8f4a'],
    joke: 'Cztery osoby, dwa kolana na osobę.'
  },
  {
    id: 'radiowoz',
    name: 'Radiowóz',
    price: null,
    level: 1,
    fuel: 'benzyna',
    body: 'kompakt',
    speed: 15,
    acc: 6,
    range: 99_999,
    seats: 4,
    trunk: 0,
    colors: ['#e8ecf0'],
    joke: 'Dokumenciki proszę.'
  },
  {
    id: 'kurier',
    name: 'Furgonetka kuriera',
    price: null,
    level: 1,
    fuel: 'benzyna',
    body: 'van',
    speed: 7,
    acc: 2.5,
    range: 99_999,
    seats: 2,
    trunk: 80,
    colors: ['#f0a020'],
    joke: 'Nie było nikogo w domu.'
  }
]

export const AUTO_LIST = LIST
export const AUTOS: ReadonlyMap<string, AutoType> = new Map(LIST.map(a => [a.id, a]))
export const autoType = (id: string): AutoType => {
  const type = AUTOS.get(id)
  if (!type) throw new Error(`Nieznane auto: ${id}`)
  return type
}

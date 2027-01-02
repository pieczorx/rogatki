import type {Goods, Vehicle} from './catalog/types.ts'
import {vehicle} from './catalog/vehicles.ts'
import type {CarInfo, TrainInfo} from './protocol.ts'
import {hash} from './random.ts'
import {ladunki, przegrodyOf, przyjmuje} from './wagony.ts'

/** Jak pełno jest w wagonie albo w całym pociągu. Od najluźniejszego, więc numer to liczba zapalonych ludzików. */
export const FILLS = ['pusto', 'luzno', 'duzo', 'pelno'] as const
export type Fill = (typeof FILLS)[number]

/** Od tylu zajętych miejsc jest „dużo”: tyle wystarcza, żeby siedzieć obok kogoś obcego */
const MANY = 0.5
const FULL = 0.97

export function fillOf(taken: number, room: number): Fill {
  if (taken <= 0 || room <= 0) return 'pusto'
  const part = taken / room
  return part >= FULL ? 'pelno' : part >= MANY ? 'duzo' : 'luzno'
}

/** Miejsca w każdym członie po kolei: zespół z trzech wozów to jeden zakup, ale trzy pudła z oknami */
export const sectionSeats = (cars: readonly CarInfo[]): number[] =>
  cars.flatMap(c => {
    const {seats, look} = vehicle(c.type)
    const n = look.sections
    return Array.from({length: n}, (_, i) => Math.floor((seats * (i + 1)) / n) - Math.floor((seats * i) / n))
  })

/**
 * Rozsadza pasażerów po członach. Suma zgadza się co do osoby, a ktoś nowy zmienia tylko jeden człon, więc przy
 * wsiadaniu nikt nie przeskakuje między wagonami. Jedne wagony są trochę tłoczniejsze od innych, jak w życiu.
 */
export function spread(seed: number, seats: readonly number[], people: number): number[] {
  const out = seats.map(() => 0)
  const pull = seats.map((n, i) => n * (0.72 + ((hash(seed, i, 71) & 255) / 255) * 0.56))
  let left = Math.min(
    people,
    seats.reduce((a, b) => a + b, 0)
  )
  while (left-- > 0) {
    let best = -1
    let most = 0
    for (let i = 0; i < seats.length; i++) {
      const want = pull[i]! / (out[i]! + 1)
      if (out[i]! < seats[i]! && want > most) {
        most = want
        best = i
      }
    }
    out[best]!++
  }
  return out
}

export const aboard = (passengers: TrainInfo['passengers']): number => passengers.reduce((sum, [, n]) => sum + n, 0)

export interface CarFill {
  people: number
  seats: number
}

/** To samo rozsadzenie, ale policzone całymi wagonami z panelu, a nie członami */
export function carFills(t: Pick<TrainInfo, 'id' | 'cars' | 'passengers'>): CarFill[] {
  const seats = sectionSeats(t.cars)
  const people = spread(t.id, seats, aboard(t.passengers))
  let at = 0
  return t.cars.map(c => {
    const own: CarFill = {people: 0, seats: 0}
    for (const end = at + vehicle(c.type).look.sections; at < end; at++) {
      own.people += people[at]!
      own.seats += seats[at]!
    }
    return own
  })
}

/** Ładunek całego składu: ile wagony wiozą i ile mogą */
export function cargoOf(cars: readonly CarInfo[]): {amount: number; room: number} {
  let amount = 0
  let room = 0
  for (const c of cars) {
    for (const one of ladunki(c)) amount += one.amount
    room += vehicle(c.type).cargo ?? 0
  }
  return {amount, room}
}

export interface TowarNaKolach {
  goods: Goods
  n: number
  /** Ile zmieściłyby przegrody, które go wiozą; gdy towar jest jeden, liczą się także puste, do których wejdzie */
  room: number
}

/** Co wiezie skład, od tego, czego jest najwięcej */
export function towaryNaKolach(cars: readonly CarInfo[]): TowarNaKolach[] {
  const out = new Map<Goods, TowarNaKolach>()
  for (const c of cars)
    for (const {load, room} of przegrodyOf(c)) {
      if (!load || load.amount <= 0) continue
      const t = out.get(load.goods) ?? {goods: load.goods, n: 0, room: 0}
      t.n += load.amount
      t.room += room
      out.set(load.goods, t)
    }
  const list = [...out.values()].toSorted((a, b) => b.n - a.n)
  const [jeden] = list
  if (jeden && list.length === 1) jeden.room = cargoOf(cars.filter(c => przyjmuje(vehicle(c.type), jeden.goods))).room
  return list
}

/**
 * Jak pełny jest człon `i` pojazdu zapełnionego w `fill`. Człony ładuje się po kolei od przodu, a ciągnik naczepy
 * sam nie wiezie niczego. Przegroda wagonu mieszanego leży w całości na jednym członie, więc jest tak pełna, jak mówi `fill`.
 */
export function pelnoWCzlonie(v: Vehicle, fill: number, i: number): number {
  const ciagnik = v.look.extras?.includes('naczepa') ? 1 : 0
  if (i < ciagnik) return 0
  if (v.przegrody) return Math.max(0, Math.min(1, fill))
  return Math.max(0, Math.min(1, fill * (v.look.sections - ciagnik) - (i - ciagnik)))
}

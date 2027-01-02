import type {Goods, Vehicle} from './catalog/types.ts'
import {vehicle} from './catalog/vehicles.ts'
import type {CarInfo} from './protocol.ts'

/**
 * Wagony na towar są dwa. Zrobiony pod jeden towar (`wozi`) nie weźmie niczego innego, za to mieści więcej i ładuje się szybciej.
 * Mieszany (`przegrody`) ma kilka osobnych przegród, a w każdej jeden towar. Serwer, ekran i model pytają o to tutaj.
 */

/** Tyle razy szybciej ładuje się i wyładowuje wagon zrobiony pod swój towar */
export const SZYBCIEJ = 2

type Wagon = Pick<Vehicle, 'cargo' | 'wozi' | 'przegrody'>

/** Czy do tego wagonu wolno włożyć taki towar */
export const przyjmuje = ({cargo, wozi}: Wagon, goods: Goods): boolean => !!cargo && (wozi === undefined || wozi === goods)

/** Czy choć jeden wagon w tym składzie weźmie taki towar */
export const wozi = (cars: readonly Pick<CarInfo, 'type'>[], goods: Goods): boolean => cars.some(c => przyjmuje(vehicle(c.type), goods))

/** Czy jest tu wagon, do którego wejdzie wszystko: mieszany, ciężarówka albo ładownia */
export const wziacWszystko = (cars: readonly Pick<CarInfo, 'type'>[]): boolean =>
  cars.some(c => {
    const v = vehicle(c.type)
    return !!v.cargo && v.wozi === undefined
  })

/** Ile sztuk mieści przegroda numer `i`; suma zgadza się co do sztuki z ładownością wagonu */
export const miejscePrzegrody = ({cargo = 0, przegrody = 1}: Wagon, i: number): number =>
  Math.floor((cargo * (i + 1)) / przegrody) - Math.floor((cargo * i) / przegrody)

export interface Przegroda {
  load?: {goods: Goods; amount: number} | undefined
  /** Przystanek, na którym to załadowano */
  from?: number | undefined
  /** Ile sztuk tu wchodzi */
  room: number
}

/**
 * Wszystkie przegrody wagonu, także puste. Wagon zapisany przed podziałem na przegrody miał jeden ładunek na całość, więc tu
 * rozkłada się on po kolei od pierwszej.
 */
export function przegrodyOf(c: Pick<CarInfo, 'type' | 'load' | 'from' | 'przegrody'>): Przegroda[] {
  const v = vehicle(c.type)
  if (!v.cargo) return []
  const n = Math.max(v.przegrody ?? 1, c.przegrody?.length ?? 0)
  let zostalo = c.przegrody ? 0 : (c.load?.amount ?? 0)
  return Array.from({length: n}, (_, i) => {
    const room = i < (v.przegrody ?? 1) ? miejscePrzegrody(v, i) : 0
    if (c.przegrody) return {...c.przegrody[i], room}
    const amount = i === n - 1 ? zostalo : Math.min(zostalo, room)
    zostalo -= amount
    return amount > 0 ? {load: {goods: c.load!.goods, amount}, from: c.from, room} : {room}
  })
}

/** Przegrody, które są na członie `i`: wagon z dwóch członów ma połowę na jednym, a połowę na drugim */
export function przegrodyNaCzlonie({przegrody = 1, look}: Pick<Vehicle, 'przegrody' | 'look'>, i: number): number[] {
  const ile = Math.max(1, Math.floor(przegrody / look.sections))
  return Array.from({length: ile}, (_, k) => (przegrody > 1 ? i * ile : 0) + k)
}

/** Same ładunki tego wagonu, bez pustych przegród */
export const ladunki = (c: Pick<CarInfo, 'load' | 'przegrody'>): {goods: Goods; amount: number}[] =>
  (c.przegrody ?? [c]).flatMap(({load}) => (load ? [load] : []))

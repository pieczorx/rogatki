import {weatherNow} from './events.ts'
import {smooth} from './geo.ts'
import {chance, hash} from './random.ts'

/** Co tyle wiatr wybiera sobie nowy kierunek; skręca przez cały ten czas, więc nigdy nie przeskakuje */
const TURN_MS = 3 * 60_000

const heading = (slot: number): number => chance(hash(slot, 53, 11), 5) * Math.PI * 2

export interface Wiatr {
  /** Dokąd wieje, w radianach jak `angle` w autach: 0 to wschód, rośnie w stronę południa */
  angle: number
  /** 0 = flauta, 1 = sztorm */
  force: number
}

/** Ile zarabia wiatrak przy takim wietrze. Średnio wychodzi jeden: flauta zabiera dwie trzecie, a wichura podwaja. */
export const zWiatru = (force: number): number => 0.3 + force * 1.78

/** Jeden wiatr dla całego świata, liczony z zegara, więc serwer i każdy klient widzą ten sam */
export function windAt(time: number): Wiatr {
  const slot = Math.floor(time / TURN_MS)
  const from = heading(slot)
  const to = heading(slot + 1)
  const bend = Math.atan2(Math.sin(to - from), Math.cos(to - from))
  const angle = from + bend * smooth(0, TURN_MS, time - slot * TURN_MS)
  return {angle: Math.atan2(Math.sin(angle), Math.cos(angle)), force: weatherNow(time).wind}
}

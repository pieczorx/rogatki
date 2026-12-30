import {type BuildingType, buildingType} from './catalog/buildings.ts'
import {clamp, type Point} from './geo.ts'
import {cellsOf} from './obrys.ts'

/** Szambiarka: czyjś dom, jedna beczka i kilka minut, w których cała ulica ma o czym mówić. Nic się od tego nie psuje. */

export const SZAMBIARKA = 'szambiarka'
/** Za każdą beczkę płaci się od nowa: napełnienie, mandat środowiskowy i premia za brak wstydu */
export const SZAMBO_CENA = 350
/** Tyle śmierdzi jedna beczka */
export const SZAMBO_MS = 4 * 60_000
/** A najdłużej tyle, choćby ktoś wylał całą cysternę: kolejne przedłużają, ale nie robią drugiej kałuży */
export const SZAMBO_NAJDLUZEJ = 20 * 60_000
/** Tak daleko od ściany sięga wąż, od środka ciężarówki */
export const WAZ = 2.4
/** Tak blisko trzeba podejść z wiadrem do cudzej kałuży; właściciel domu sprząta skądkolwiek */
export const WIADRO = 3
/** W takim promieniu przechodnie mają coś do powiedzenia */
export const SMROD = 3.6

export interface Szambo extends Point {
  until: number
  /** Kto to zrobił; właściciel domu i tak się dowie */
  kto: number
  imie: string
}

/** Do kiedy śmierdzi po następnej beczce */
export const dolej = (now: number, until = 0): number => Math.min(now + SZAMBO_NAJDLUZEJ, Math.max(now, until) + SZAMBO_MS)

/** Kałuża leży pod ścianą od tej strony, z której podjechała szambiarka */
export function podSciana(b: {type: string; x: number; y: number; turn?: number}, from: Point): Point {
  const type: BuildingType = buildingType(b.type)
  let [best, near] = [{x: b.x + 0.5, y: b.y + 0.5}, Infinity]
  for (const c of cellsOf(type, b.turn)) {
    const p = {x: clamp(from.x, b.x + c.x, b.x + c.x + 1), y: clamp(from.y, b.y + c.y, b.y + c.y + 1)}
    const far = Math.hypot(from.x - p.x, from.y - p.y)
    if (far >= near) continue
    near = far
    const k = far > 0.01 ? Math.min(0.42, far / 2) / far : 0
    best = {x: p.x + (from.x - p.x) * k, y: p.y + (from.y - p.y) * k}
  }
  return best
}

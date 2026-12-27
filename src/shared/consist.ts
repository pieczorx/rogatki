import {type Vehicle, vehicleLength} from './catalog/types.ts'
import {vehicle} from './catalog/vehicles.ts'
import type {CarInfo} from './protocol.ts'
import type {Layer} from './rail.ts'

/** Odstęp między wagonami */
export const COUPLING = 0.12
export const BRAKE = 3
/** Tyle zwalnia pociąg puszczony luzem */
export const COAST = 0.4

export interface Consist {
  lead: Vehicle
  length: number
  speed: number
  acc: number
  seats: number
  comfort: number
  electric: boolean
  /** Ile wagonów z drzwiami: od tego zależy tempo wsiadania */
  doors: number
  /** Pług na czole: śnieg nie robi różnicy */
  plow: boolean
}

/** Co potrafi skład. Liczą to tak samo serwer i klient. */
export function consistOf(cars: readonly CarInfo[], layer: Layer): Consist {
  const all = cars.map(c => vehicle(c.type))
  const lead = all[0]!
  const has = (c: CarInfo, name: string): boolean => c.upgrades?.some(u => u === name) ?? false
  let seats = 0
  let comfort = 0
  cars.forEach((c, i) => {
    const v = all[i]!
    seats += v.seats
    comfort += v.seats * v.comfort * (has(c, 'fotele') ? 1.15 : 1) * (has(c, 'klima') ? 1.1 : 1)
  })
  const wagons = all.length - 1
  return {
    lead,
    length: all.reduce((sum, v) => sum + vehicleLength(v), 0) + COUPLING * wagons,
    speed: lead.speed * (has(cars[0]!, 'silnik') ? 1.15 : 1),
    // Im bliżej granicy uciągu, tym ospalej rusza
    acc: 1.9 / (1 + wagons / Math.max(1, lead.pull)),
    seats,
    comfort: seats ? comfort / seats : 1,
    electric: lead.traction === 'elektryczny' && layer === 'rail',
    doors: all.reduce((sum, v) => sum + (v.seats ? v.look.sections : 0), 0),
    plow: has(cars[0]!, 'plug')
  }
}

import {type Vehicle, vehicleLength} from './catalog/types.ts'
import {drzwi} from './cechy.ts'
import {vehicle} from './catalog/vehicles.ts'
import type {CarInfo} from './protocol.ts'
import type {Layer} from './rail.ts'

/** Odstęp między wagonami */
export const COUPLING = 0.12
export const BRAKE = 4.5
/** Szybciej nie pojedzie nikt, choćby miał najlepszy silnik */
export const TOP_SPEED = 22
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

/** Drezynę bez załogi zdejmuje się z szyn i stawia obok, więc nikomu nie zagradza toru. Klient rysuje ją z boku. */
export const liftedOff = (lead: Vehicle, driven: boolean, v: number): boolean => !driven && v === 0 && lead.traction === 'reczny'

/** Po czym jeździ pojazd tej klasy */
export const layerOf = (v: Pick<Vehicle, 'class'>): Layer =>
  v.class === 'tramwaj' ? 'tram' : v.class === 'autobus' || v.class === 'trolejbus' || v.class === 'ciezarowka' ? 'bus' : 'rail'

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
    speed: Math.min(TOP_SPEED, lead.speed * (has(cars[0]!, 'silnik') ? 1.15 : 1)),
    // Im bliżej granicy uciągu, tym ospalej rusza, a trolejbus ma cały prąd od razu
    acc: ((has(cars[0]!, 'silnik') ? 3 : 2.6) * (lead.class === 'trolejbus' ? 1.3 : 1)) / (1 + wagons / Math.max(1, lead.pull)),
    seats,
    comfort: seats ? comfort / seats : 1,
    electric: lead.traction === 'elektryczny' && layer === 'rail',
    doors: all.reduce((sum, v) => sum + (v.seats ? v.look.sections : 0), 0) * drzwi(lead.cechy),
    plow: has(cars[0]!, 'plug')
  }
}

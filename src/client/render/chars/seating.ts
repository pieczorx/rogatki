import type {Vehicle} from '../../../shared/catalog/types.ts'
import {vehicle} from '../../../shared/catalog/vehicles.ts'
import {COUPLING} from '../../../shared/consist.ts'
import {cabOf} from '../vehicles/cabs.ts'

const {max, min} = Math

export interface Seating {
  /** Odległość od czoła pociągu */
  behind: number
  /** Siedzi tyłem do kierunku jazdy */
  back: boolean
  how: 'dach' | 'siedzi' | 'pompuje' | 'pedaluje'
  /** Wysokość podłogi albo dachu nad główką szyny */
  floor: number
}

/** Gdzie kończy się blacha dachu; modele bywają wyższe o pantograf i komin */
export function roofOf(v: Vehicle): number {
  const {body} = v.look
  if (body === 'wagon-pietrowy' || body === 'tramwaj-pietrowy') return 0.84
  if (body === 'parowoz') return 0.64
  if (body === 'weglarka' || body === 'platforma') return 0.34
  if (body === 'maska') return 0.58
  return 0.61
}

const DECK = 0.2

/**
 * Miejsce `n`-tej osoby w pociągu. Na drezynie jadą na wierzchu i pompują, a gdzie indziej wystają z włazu
 * w dachu, bo inaczej nikt by nie zobaczył, kto z nim jedzie.
 */
export function seatOf(cars: readonly {type: string}[], n: number): Seating {
  const first = vehicle(cars[0]!.type)
  const long = first.look.length * first.look.sections
  if (first.look.body === 'drezyna') {
    // Kto się nie mieści za kierowcą, siada przed nim, ale nikt nie wisi za ostatnią osią
    const spot = (from: number, gap: number): number => {
      const step = Math.ceil(n / 2) * gap * (n % 2 ? 1 : -1)
      return max(0.12, min(long - 0.12, from + step))
    }
    if (first.traction === 'spalinowy') return {behind: spot(long / 2 + 0.02, 0.3), back: false, how: 'siedzi', floor: DECK + 0.12}
    if (first.id === 'drezyna-rowerowa') return {behind: spot(long / 2 + 0.12, 0.25), back: false, how: 'pedaluje', floor: DECK + 0.1}
    // Wahacz ma dwa końce, a reszta siada między nimi
    if (n < 2) return {behind: n ? 0.1 : long - 0.1, back: n === 1, how: 'pompuje', floor: DECK}
    return {behind: long * (0.3 + (n % 3) * 0.2), back: n % 2 === 1, how: 'siedzi', floor: DECK}
  }
  const loco = first.class === 'lokomotywa'
  // Maszynista parowozu siedzi w budce z tyłu, a elektrowozu z przodu
  if (!n || (loco && cars.length === 1)) {
    const start = first.look.body === 'parowoz' ? first.look.length / 2 - cabOf(first).eye[0] : 0.42
    return {behind: min(long - 0.2, start + n * 0.36), back: false, how: 'dach', floor: roofOf(first)}
  }
  let behind = loco ? long + COUPLING + 0.4 + (n - 1) * 0.42 : 0.42 + n * 0.42
  let at = 0
  for (const car of cars) {
    const v = vehicle(car.type)
    const l = v.look.length * v.look.sections
    if (behind < at + l + COUPLING || car === cars.at(-1)) {
      behind = min(behind, at + l - 0.2)
      return {behind, back: false, how: 'dach', floor: roofOf(v)}
    }
    at += l + COUPLING
  }
  return {behind, back: false, how: 'dach', floor: roofOf(first)}
}

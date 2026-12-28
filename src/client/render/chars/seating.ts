import type {Vehicle} from '../../../shared/catalog/types.ts'
import {vehicle} from '../../../shared/catalog/vehicles.ts'
import {COUPLING} from '../../../shared/consist.ts'
import {cabOf} from '../vehicles/cabs.ts'
import {ROWER, STER, WAHACZ} from '../vehicles/wahacz.ts'

const {min, PI} = Math

export interface Seating {
  /** Odległość od czoła pociągu */
  behind: number
  /** Siedzi tyłem do kierunku jazdy */
  back: boolean
  how: 'dach' | 'siedzi' | 'pompuje' | 'pedaluje' | 'steruje'
  /** Wysokość podłogi albo dachu nad główką szyny */
  floor: number
  /** Na odkrytej drezynie: punkt w układzie członu i obrót względem jazdy (0 = przodem, π/2 = w prawo, π = tyłem) */
  deck?: {x: number; y: number; z: number; turn: number}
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

/** Miejsca na drezynach: jak siedzi, punkt członu i obrót. Najpierw ci, którzy pracują, a po nich pasażerowie. */
type Spot = readonly [Exclude<Seating['how'], 'dach'>, number, number, number, number]
const {deck: DECK, arm: ARM} = WAHACZ
const RIGHT = PI / 2
const [SX, SY] = ROWER.saddle
const DECKS: Readonly<Record<'reczna' | 'rowerowa' | 'kosiarka', readonly Spot[]>> = {
  // Wahacz ma dwa końce, a reszta siada bokiem na brzegu desek, bo nad środkiem chodzi belka
  reczna: [
    ['pompuje', -ARM, DECK, 0, 0],
    ['pompuje', ARM, DECK, 0, PI],
    ['siedzi', -0.1, DECK, 0.19, RIGHT],
    ['siedzi', 0.1, DECK, -0.19, -RIGHT],
    ['siedzi', 0.12, DECK, 0.19, RIGHT],
    ['siedzi', -0.12, DECK, -0.19, -RIGHT]
  ],
  rowerowa: [
    ['pedaluje', SX, SY, ROWER.z, 0],
    ['pedaluje', SX, SY, -ROWER.z, 0],
    ['siedzi', -0.08, 0.27, 0, 0],
    ['siedzi', 0.17, 0.295, 0, 0],
    ['siedzi', -0.36, 0.16, 0, PI],
    ['siedzi', 0.38, 0.16, 0, 0]
  ],
  kosiarka: [
    ['steruje', STER.bench[0], STER.bench[1], 0, 0],
    ['siedzi', -0.06, DECK + 0.098, 0.1, 0],
    ['siedzi', -0.06, DECK + 0.098, -0.1, 0],
    ['siedzi', 0.4, DECK, 0.18, RIGHT],
    ['siedzi', 0.4, DECK, -0.18, -RIGHT],
    ['siedzi', -0.33, DECK + 0.16, 0, PI]
  ]
}

/**
 * Miejsce `n`-tej osoby w pociągu. Na drezynie jadą na wierzchu i pompują, a gdzie indziej wystają z włazu
 * w dachu, bo inaczej nikt by nie zobaczył, kto z nim jedzie.
 */
export function seatOf(cars: readonly {type: string}[], n: number): Seating {
  const first = vehicle(cars[0]!.type)
  const long = first.look.length * first.look.sections
  if (first.look.body === 'drezyna') {
    const kind = first.traction === 'spalinowy' ? 'kosiarka' : first.id === 'drezyna-rowerowa' ? 'rowerowa' : 'reczna'
    const [how, x, y, z, turn] = DECKS[kind][n % 6]!
    return {behind: long / 2 - x, back: turn === PI, how, floor: y, deck: {x, y, z, turn}}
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

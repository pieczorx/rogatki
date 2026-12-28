import type {Vehicle} from '../../../shared/catalog/types.ts'
import {vehicle} from '../../../shared/catalog/vehicles.ts'
import {COUPLING} from '../../../shared/consist.ts'
import {cabOf} from '../vehicles/cabs.ts'

const {abs, max, min} = Math
const CLEAR = 0.3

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

/** Odsuwa właz od pantografu, bo inaczej głowa siedziałaby w drutach. Człon z odbierakiem jest drugi, a w pojedynczym pierwszy. */
function clear(v: Vehicle, at: number): number {
  const {length, sections, body, extras} = v.look
  if (!extras?.includes('pantograf')) return at
  const mid = (sections > 1 ? 1.5 : 0.5) * length
  const masts = v.class === 'tramwaj' ? [mid] : body === 'kibel' ? [mid - 0.46, mid + 0.36] : [mid + 0.26]
  const mast = masts.find(m => abs(m - at) < CLEAR)
  return mast === undefined ? at : mast + (at < mast ? -CLEAR : CLEAR)
}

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
  // Opływowe czoło opada, więc dach zaczyna się dopiero za nim
  const front = {szybki: 0.82, 'zespol-nowy': 0.52}[first.look.body as string] ?? 0.42
  const step = cars.length > 1 ? 0.42 : max(0.26, min(0.42, (long - front * 2) / 3))
  // Elektrowóz ma pantograf przy każdym czole, więc wolny jest tylko środek i same końce
  if (loco && cars.length === 1 && first.look.extras?.includes('pantograf'))
    return {behind: [first.look.length / 2, long - 0.2, 0.2][n % 3]!, back: false, how: 'dach', floor: roofOf(first)}
  if (loco && !n && first.look.extras?.includes('pantograf'))
    return {behind: first.look.length / 2, back: false, how: 'dach', floor: roofOf(first)}
  const {body} = first.look
  // Przed budką jest niska maska, więc wszyscy tłoczą się na dachu budki
  if (body === 'maska' && (!n || cars.length === 1)) {
    const cab = first.look.length / 2 - cabOf(first).eye[0]
    return {behind: cab + (first.id === 'su160' ? n * 0.36 : [0.04, 0.24, -0.14][n % 3]!), back: false, how: 'dach', floor: roofOf(first)}
  }
  // Maszynista parowozu siedzi w budce z tyłu, a elektrowozu z przodu
  if (!n || (loco && cars.length === 1)) {
    const start = body === 'parowoz' ? first.look.length / 2 - cabOf(first).eye[0] : front
    // Reszta siada na węglu w tendrze
    if (body === 'parowoz' && n && long > start + 0.4)
      return {behind: min(long - 0.12, start + 0.16 + n * 0.2), back: n % 2 === 0, how: 'siedzi', floor: 0.44}
    return {behind: clear(first, min(long - 0.2, start + n * 0.36)), back: false, how: 'dach', floor: roofOf(first)}
  }
  let behind = loco ? long + COUPLING + 0.4 + (n - 1) * 0.42 : front + n * step
  let at = 0
  for (const car of cars) {
    const v = vehicle(car.type)
    const l = v.look.length * v.look.sections
    if (behind < at + l + COUPLING || car === cars.at(-1)) {
      behind = min(behind, at + l - 0.3)
      if (car === cars[0]) behind = clear(v, behind)
      return {behind, back: false, how: 'dach', floor: roofOf(v)}
    }
    at += l + COUPLING
  }
  return {behind, back: false, how: 'dach', floor: roofOf(first)}
}

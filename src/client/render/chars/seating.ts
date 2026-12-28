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
const lengthOf = (v: Vehicle): number => v.look.length * v.look.sections

/** Gdzie na dachu stoi pantograf. Człon z odbierakiem jest drugi, a w pojedynczym pierwszy. */
function mastsOf(v: Vehicle): number[] {
  const {length, sections, body, extras} = v.look
  if (!extras?.includes('pantograf')) return []
  const mid = (sections > 1 ? 1.5 : 0.5) * length
  return v.class === 'tramwaj' ? [mid] : body === 'kibel' ? [mid - 0.46, mid + 0.36] : [mid + 0.26]
}
/** Odsuwa właz od pantografu, bo inaczej głowa siedziałaby w drutach */
function clear(v: Vehicle, at: number): number {
  const mast = mastsOf(v).find(m => abs(m - at) < CLEAR)
  return mast === undefined ? at : mast + (at < mast ? -CLEAR : CLEAR)
}

/** Opływowe czoło opada, więc dach zaczyna się dopiero za nim. Tył opada tak samo. */
const noseOf = (v: Vehicle): number => ({szybki: 0.82, 'zespol-nowy': 0.52})[v.look.body as string] ?? 0.42

interface Hatch {
  behind: number
  car: Vehicle
}
/** Policzone włazy; każda zmiana składu przychodzi z serwera jako nowa tablica */
const drawn = new WeakMap<object, Hatch[]>()
/** Włazy na dachach od `from` do końca składu, a w pojedynczym wozie na końcu jeszcze ten przed pierwszym */
function hatches(cars: readonly {type: string}[], from: number): Hatch[] {
  const out: Hatch[] = []
  const gap = cars.length > 1 || lengthOf(vehicle(cars[0]!.type)) > 2.4 ? 0.42 : 0.22
  let at = 0
  for (const {type} of cars) {
    const car = vehicle(type)
    const end = at + lengthOf(car)
    const free = (behind: number): boolean => mastsOf(car).every(m => abs(at + m - behind) > CLEAR - 0.001)
    for (let behind = max(at + 0.15, from); behind < end - noseOf(car) + 0.28; behind += 0.02)
      if (free(behind) && behind - (out.at(-1)?.behind ?? -1) > gap - 0.001) out.push({behind, car})
    at = end + COUPLING
  }
  const first = out[0]
  if (cars.length === 1 && first && first.behind - gap > 0.12) out.push({behind: first.behind - gap, car: first.car})
  return out
}

/**
 * Miejsce `n`-tej osoby w pociągu. Na drezynie jadą na wierzchu i pompują, a gdzie indziej wystają z włazu
 * w dachu, bo inaczej nikt by nie zobaczył, kto z nim jedzie.
 */
export function seatOf(cars: readonly {type: string}[], n: number): Seating {
  const first = vehicle(cars[0]!.type)
  const long = lengthOf(first)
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
  const front = noseOf(first)
  // Elektrowóz ma pantograf przy każdym czole, więc wolny jest tylko środek i same końce
  if (loco && cars.length === 1 && first.look.extras?.includes('pantograf'))
    return {behind: [first.look.length / 2, long - 0.2, 0.2][n % 3]!, back: false, how: 'dach', floor: roofOf(first)}
  if (loco && !n && first.look.extras?.includes('pantograf'))
    return {behind: first.look.length / 2, back: false, how: 'dach', floor: roofOf(first)}
  const {body} = first.look
  // Przed budką jest niska maska, więc wszyscy tłoczą się na dachu budki
  if (body === 'maska' && (!n || cars.length === 1)) {
    const cab = first.look.length / 2 - cabOf(first).eye[0]
    return {
      behind: cab + (first.id === 'su160' ? (n % 3) * 0.36 : [0.04, 0.24, -0.14][n % 3]!),
      back: false,
      how: 'dach',
      floor: roofOf(first)
    }
  }
  // Maszynista parowozu siedzi w budce z tyłu
  if (body === 'parowoz' && (!n || cars.length === 1)) {
    const start = first.look.length / 2 - cabOf(first).eye[0]
    // Reszta siada na węglu w tendrze
    if (n && long > start + 0.4) return {behind: min(long - 0.12, start + 0.16 + n * 0.2), back: n % 2 === 0, how: 'siedzi', floor: 0.44}
    // Tendrzak nie ma tendra, więc reszta tłoczy się przy budce
    return {behind: min(long - 0.1, start + [0, 0.22, -0.22][n % 3]!), back: false, how: 'dach', floor: roofOf(first)}
  }
  const start = clear(first, front)
  if (!n) return {behind: start, back: false, how: 'dach', floor: roofOf(first)}
  // Za lokomotywą zostaje tylko maszynista, a reszta ma wagony
  const wagons = loco && cars.length > 1
  let all = drawn.get(cars)
  if (!all) drawn.set(cars, (all = hatches(cars, wagons ? long + COUPLING + 0.4 : start)))
  const {behind, car} = all[(wagons ? n - 1 : n) % all.length]!
  return {behind, back: false, how: 'dach', floor: roofOf(car)}
}

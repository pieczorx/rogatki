import type {Vehicle} from '../../../shared/catalog/types.ts'
import {vehicle} from '../../../shared/catalog/vehicles.ts'
import {COUPLING} from '../../../shared/consist.ts'
import {DACH_AUTOBUSU} from '../vehicles/autobusy.ts'
import {cabOf} from '../vehicles/cabs.ts'
import {ROWER, STER, WAHACZ} from '../vehicles/wahacz.ts'

const {abs, max, min, PI} = Math
const CLEAR = 0.3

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
  const autobus = DACH_AUTOBUSU[body]
  if (autobus !== undefined) return autobus - 0.005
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
const noseOf = (v: Vehicle): number => (v.id === 'zimorodek' ? 0.68 : ({szybki: 0.82, 'zespol-nowy': 0.52}[v.look.body as string] ?? 0.42))

/** Tu szyba kładzie się tak mocno, że ostatni właz musi stać dalej od końca dachu */
const SKRAJ: Readonly<Record<string, number>> = {vectron: 0.27, euro9000: 0.33}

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
    const kind = first.traction === 'spalinowy' ? 'kosiarka' : first.id === 'drezyna-rowerowa' ? 'rowerowa' : 'reczna'
    const [how, x, y, z, turn] = DECKS[kind][n % 6]!
    return {behind: long / 2 - x, back: turn === PI, how, floor: y, deck: {x, y, z, turn}}
  }
  const loco = first.class === 'lokomotywa'
  const front = noseOf(first)
  // Elektrowóz ma pantograf przy każdym czole, więc wolny jest tylko środek i same końce
  if (loco && cars.length === 1 && first.look.extras?.includes('pantograf')) {
    const skraj = SKRAJ[first.id] ?? 0.2
    return {behind: [first.look.length / 2, long - skraj, skraj][n % 3]!, back: false, how: 'dach', floor: roofOf(first)}
  }
  if (loco && !n && first.look.extras?.includes('pantograf'))
    return {behind: first.look.length / 2, back: false, how: 'dach', floor: roofOf(first)}
  const {body} = first.look
  // Przed budką jest niska maska, więc wszyscy tłoczą się na dachu budki
  if (body === 'maska' && (!n || cars.length === 1)) {
    const cab = first.look.length / 2 - cabOf(first).eye[0]
    return {
      // Dach Pchełki kończy się zaraz za drugą osobą
      behind: cab + (first.id === 'su160' ? (n % 3) * 0.36 : first.id === 'sm03' ? [0.07, -0.1][n % 2]! : [0.04, 0.24, -0.14][n % 3]!),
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

import type {BiomeId} from './biomy.ts'
import {AUTO_LIST, type AutoType, type Fuel} from './catalog/auta.ts'
import type {BuildingType} from './catalog/buildings.ts'
import {type BridgeType, bridgeType, bridgeUnder, type Placed} from './catalog/mosty.ts'
import {SHELVES} from './catalog/rzeczy.ts'
import {FIELD_ROAD, OFF_ROAD, roadType} from './drogi.ts'
import {clamp, countDirs, inWorld, tileKey} from './geo.ts'
import {cellsOf} from './obrys.ts'
import type {Crime} from './protocol.ts'
import type {TileView} from './rail.ts'
import {hash} from './random.ts'
import {type Jazda, jazdaPo} from './skutki.ts'
import {isRock, isWater, Terrain} from './worldgen.ts'

/** Reguły jazdy autem. Liczy je klient, który prowadzi, i serwer, który mu nie wierzy. */

export interface DriveView extends Pick<TileView, 'kind' | 'road' | 'blocked'> {
  surface(x: number, y: number): number
  bridgeInfo(x: number, y: number): Placed | undefined
  /** Kraina, zegar i odśnieżone pola: z nich wynika pogoda pod kołami. Bez zegara jest zwykły, suchy dzień. */
  biome?(x: number, y: number): BiomeId
  readonly now?: number
  readonly plowed?: ReadonlyMap<number, number>
}

function bridgeOn(view: DriveView, px: number, py: number): BridgeType | undefined {
  if (!isWater(view.kind(Math.floor(px), Math.floor(py)))) return undefined
  const b = bridgeUnder(view, px, py)
  return b && bridgeType(b.type)
}

// --- Nawierzchnia ---

export interface Pace {
  road: boolean
  limit: number
  grip: number
  /** Na wątłym moście każde auto jedzie na palcach */
  slow?: number
  sky?: Jazda
}
const FIELD: Pace = {road: false, ...OFF_ROAD}
/** Nawierzchnie bez nawierzchni: polna, szutrowa i dylówka z bali */
const GRUNTOWE: ReadonlySet<number> = new Set([0, 2, 7])

/** Czy ktoś niedawno przejechał tędy z pługiem */
export const odsniezone = (view: DriveView, x: number, y: number): boolean =>
  !!view.plowed?.size && (view.plowed.get(tileKey(x, y)) ?? 0) > (view.now ?? 0)

/** Pogoda pod kołami na tym polu */
function skyAt(view: DriveView, x: number, y: number, surface: number | null): Jazda | undefined {
  if (view.now === undefined || !view.biome) return undefined
  return jazdaPo(view.biome(x, y), view.now, surface === null ? 2 : GRUNTOWE.has(surface) ? 1 : 0, odsniezone(view, x, y))
}

export function paceAt(view: DriveView, px: number, py: number): Pace {
  const [x, y] = [Math.floor(px), Math.floor(py)]
  const bridge = bridgeOn(view, px, py)
  const road = view.road(x, y) !== 0
  if (!road && !bridge) {
    const sky = skyAt(view, x, y, null)
    return sky ? {...FIELD, sky} : FIELD
  }
  const surface = road ? view.surface(x, y) : FIELD_ROAD
  const {limit, grip} = roadType(surface)
  return {road: true, limit, grip, slow: bridge?.speed ?? 1, sky: skyAt(view, x, y, surface)}
}

/** Bez tego dodatku maluch na polnej drodze przegrywałby z biegaczem, a wtedy po co komu auto */
const BOOST = {road: 2.4, field: 1.2}

/** Najszybciej, jak to auto pojedzie po takiej nawierzchni */
export const topAt = (type: AutoType, pace: Pace): number =>
  (type.speed * pace.grip + (1 - pace.grip) * (pace.road ? BOOST.road : BOOST.field)) * (pace.slow ?? 1) * (pace.sky?.predkosc ?? 1)

/** Czy auto może tu wjechać. Woda go nie zatrzyma, ale i nie utrzyma, a przed kładką dla pieszych stoją słupki. */
export function footing(view: DriveView, px: number, py: number): 'jedzie' | 'woda' | 'stop' {
  const [x, y] = [Math.floor(px), Math.floor(py)]
  if (!inWorld(x, y) || view.blocked(x, y)) return 'stop'
  const kind = view.kind(x, y)
  if (isWater(kind)) {
    const bridge = bridgeOn(view, px, py)
    return !bridge ? 'woda' : bridge.carries.includes('auto') ? 'jedzie' : 'stop'
  }
  if (view.road(x, y)) return 'jedzie'
  return isRock(kind) || kind === Terrain.FOREST ? 'stop' : 'jedzie'
}

/** Pasy są na skrzyżowaniach. Na nich nikt nie ginie. */
export const onZebra = (view: Pick<TileView, 'road'>, px: number, py: number): boolean =>
  countDirs(view.road(Math.floor(px), Math.floor(py))) > 2

// --- Prowadzenie ---

export interface Rig {
  x: number
  y: number
  angle: number
  /** Wzdłuż maski; ujemna = wstecz */
  v: number
  /** Poślizg w prawo */
  side: number
  /** Gdzie są koła, a nie gdzie chce ich kierowca */
  wheel: number
}

export interface Pedals {
  gas: number
  brake: number
  /** -1 w lewo, 1 w prawo */
  wheel: number
  hand: boolean
}

export interface Rolled {
  moved: number
  /** Z jaką prędkością auto wjechało w ścianę; 0 = nie wjechało */
  hit: number
  water: boolean
  /** Koła jadą bokiem: dym i pisk */
  skid: boolean
}

/** Koło, a nie prostokąt: auto obracające się przy ścianie nie może w niej utknąć */
export const AUTO_RADIUS = 0.17
const BRAKE = 8.5
const REVERSE = 2.4
/** Jak ciasno skręca powoli i jak mocno trzyma się w szybkim łuku */
const TIGHT = 0.4
const CORNER = 11
const SPIN = 3.4

/** O ile auto samo odsunie się od rogu */
const DODGE = [0.04, -0.04, 0.09, -0.09, 0.15, -0.15]

const towards = (from: number, to: number, by: number): number => (from < to ? Math.min(to, from + by) : Math.max(to, from - by))

const fits = (view: DriveView, x: number, y: number, rails: boolean): boolean => {
  const open = (px: number, py: number): boolean => {
    const on = footing(view, px, py)
    return on === 'jedzie' || (on === 'woda' && !rails)
  }
  return open(x - AUTO_RADIUS, y) && open(x + AUTO_RADIUS, y) && open(x, y - AUTO_RADIUS) && open(x, y + AUTO_RADIUS)
}

/** Czy auto odepchnięte w to miejsce ma się na czym zatrzymać: balustrada mostu trzyma, a ściana nie wpuszcza */
export const shoveable = (view: DriveView, x: number, y: number): boolean => fits(view, x, y, true)

/** Jedna klatka jazdy; zmienia `r` */
export function roll(r: Rig, p: Pedals, type: AutoType, view: DriveView, dt: number, empty = false): Rolled {
  const pace = paceAt(view, r.x, r.y)
  const top = topAt(type, pace)
  const hold = pace.sky?.przyczepnosc ?? 1
  const brake = BRAKE * (pace.sky?.hamulec ?? 1)
  r.wheel = towards(r.wheel, p.wheel, dt * (Math.abs(p.wheel) < Math.abs(r.wheel) ? 9 : 5.5))

  if (p.gas > 0 && !empty) {
    if (r.v < 0) r.v = Math.min(0, r.v + brake * p.gas * dt)
    else if (r.v < top) r.v = Math.min(top, r.v + type.acc * p.gas * (1.25 - (r.v / top) * 0.85) * dt)
  }
  if (p.brake > 0) {
    if (r.v > 0.05) r.v = Math.max(0, r.v - brake * p.brake * dt)
    else if (!empty) r.v = Math.max(-Math.min(REVERSE, top * 0.6), r.v - Math.max(2, type.acc * 0.7) * p.brake * dt)
  }
  if (!p.gas && !p.brake) r.v = towards(r.v, 0, (0.9 + Math.abs(r.v) * 0.12) * dt)
  // Z autostrady w pole: trawa hamuje sama
  if (r.v > top) r.v = Math.max(top, r.v - (2.5 + (r.v - top) * 2) * dt)
  if (p.hand) r.v = towards(r.v, 0, 3.6 * dt)

  const speed = Math.abs(r.v)
  const rate = Math.min(speed / TIGHT, (CORNER * hold) / Math.max(speed, 0.1), SPIN) * (p.hand ? 1.4 : 1)
  const by = r.wheel * rate * Math.sign(r.v) * dt
  r.angle += by
  // Pęd zostaje tam, gdzie był, a dopiero opony ciągną go za maską
  const [c, s] = [Math.cos(by), Math.sin(by)]
  ;[r.v, r.side] = [r.v * c + r.side * s, r.side * c - r.v * s]
  // Na lodzie bok ucieka dalej: opony łapią drogę dopiero po chwili
  r.side *= Math.exp(-dt * (p.hand ? 2.2 : pace.road ? 13 : 7) * hold ** 1.6)

  const [fx, fy] = [Math.cos(r.angle), Math.sin(r.angle)]
  const dx = (fx * r.v - fy * r.side) * dt
  const dy = (fy * r.v + fx * r.side) * dt
  const out: Rolled = {moved: 0, hit: 0, water: false, skid: Math.abs(r.side) > 0.9 || (p.brake > 0.8 && r.v > 5)}
  const [x, y] = [r.x, r.y]
  // Z brzegu wjeżdża się do wody samemu, ale z mostu nie, bo ma balustradę
  const rails = isWater(view.kind(Math.floor(x), Math.floor(y)))
  // Ktoś mógł postawić dom na aucie: wtedy wolno wyjechać w każdą stronę
  const free = !fits(view, x, y, rails)
  const ok = (nx: number, ny: number): boolean => {
    if (fits(view, nx, ny, rails)) return true
    const on = free ? footing(view, nx, ny) : 'stop'
    return on === 'jedzie' || (on === 'woda' && !rails)
  }
  // Róg domu zahaczony lusterkiem odsuwa auto, zamiast stawiać je dęba
  const dodge = ok(x + dx, y + dy) ? 0 : DODGE.find(s => ok(x + dx * 2 - fy * s, y + dy * 2 + fx * s) && ok(x - fy * s, y + fx * s))
  if (dodge === 0) {
    r.x += dx
    r.y += dy
  } else if (dodge !== undefined && !free) {
    const by = Math.sign(dodge) * Math.min(Math.abs(dodge), 1.5 * dt)
    if (ok(x - fy * by, y + fx * by)) {
      r.x -= fy * by
      r.y += fx * by
    }
    r.v *= Math.exp(-dt * 2)
  } else {
    out.hit = Math.hypot(r.v, r.side)
    const along = ok(x + dx, y) ? 'x' : ok(x, y + dy) ? 'y' : null
    // O ścianę auto się szoruje, a czołem odbija
    const kept = along === 'x' ? Math.abs(dx) : along === 'y' ? Math.abs(dy) : 0
    const part = kept / Math.max(1e-6, Math.hypot(dx, dy))
    if (along === 'x') r.x += dx
    else if (along === 'y') r.y += dy
    out.hit *= 1 - part
    r.v = part > 0.35 ? r.v * (1 - (1 - part) * Math.min(1, dt * 9)) : -r.v * 0.22
    r.side *= 0.5
  }
  out.moved = Math.hypot(r.x - x, r.y - y)
  out.water = footing(view, r.x, r.y) === 'woda'
  return out
}

// --- Paliwo ---

export interface FuelInfo {
  name: string
  /** Co przynosi się na piechotę, gdy zabraknie */
  can: string
  /** Złotych za tyle paliwa, ile wystarcza na jedno pole */
  per: number
  /** Ile sekund trwa napełnienie od zera */
  seconds: number
  verb: string
}

export const FUELS: Readonly<Record<Fuel, FuelInfo>> = {
  benzyna: {name: 'Benzyna', can: 'kanister', per: 0.05, seconds: 12, verb: 'Zatankuj'},
  prad: {name: 'Prąd', can: 'powerbank', per: 0.02, seconds: 40, verb: 'Podłącz'},
  wodor: {name: 'Wodór', can: 'butla', per: 0.09, seconds: 5, verb: 'Zatankuj'}
}
/** Tyle baku daje jeden kanister */
export const CAN_FILLS = 0.15

/** Jaka część baku poszła na przejechane pola. But w podłodze i orane pole piją więcej. */
export const burn = (type: AutoType, moved: number, v: number, pace: Pace): number =>
  (moved / type.range) *
  (0.85 + clamp(Math.abs(v) / type.speed, 0, 1) ** 2 * 0.95) *
  (pace.road ? 1 : 1.4) *
  (pace.sky?.spalanie[type.fuel] ?? 1)

export const fillCost = (type: AutoType, part: number, margin = 0): number => type.range * FUELS[type.fuel].per * part * (1 + margin)

// --- Kupno i laweta ---

export const MAX_AUTOS = 6
/** Prowizja, gdy właściciel budynku jeszcze żadnej nie ustawił */
export const MARGIN = 0.15
/** Kto kupuje u siebie albo od gminy, prowizji nie płaci */
export const marginFor = (b: {owner: number | null; margin?: number}, me: number): number =>
  b.owner === null || b.owner === me ? 0 : clamp(b.margin ?? MARGIN, 0, 0.6)

const DEALERS: Readonly<Record<string, (a: AutoType & {price: number}) => boolean>> = {
  komis: a => a.fuel === 'benzyna' && a.price <= 12_000,
  salon: a => a.fuel === 'benzyna' && a.price > 8000 && a.price <= 80_000,
  'salon-lux': a => a.price > 60_000,
  'salon-prad': a => a.fuel !== 'benzyna'
}
/** Prowizja na start: przy autach i paliwie jakaś jest, zwykły sklep zaczyna bez niej */
export const startMargin = (type: BuildingType): number => (type.fuel || type.id in DEALERS ? MARGIN : 0)

/** Auta stojące na placu tego budynku, od najtańszego. Pusta lista = tu aut nie sprzedają. */
export function carsAt(building: string): (AutoType & {price: number})[] {
  const shelf = SHELVES[building] ?? []
  const deals = DEALERS[building]
  return AUTO_LIST.filter((a): a is AutoType & {price: number} => a.price !== null)
    .filter(a => shelf.includes(a.id) || deals?.(a))
    .sort((a, b) => a.price - b.price)
}

export const resale = (type: AutoType): number => Math.round((type.price ?? 0) * 0.5)
/** Bez względu na odległość, żeby cenę dało się pokazać przed wezwaniem */
export const towPrice = (type: AutoType): number => Math.round(Math.min(600, 50 + (type.price ?? 0) * 0.02))

/** Ile miejsca przy krawężniku zajmuje auto razem z odstępem */
export const placeFor = (type: AutoType): number => (type.body === 'ciezarowka' ? 1.4 : 0.72)

/** Od środka auta do ściany budynku; 0 = auto stoi pod jego dachem */
export function farFrom(type: BuildingType, b: {x: number; y: number; turn?: number}, px: number, py: number): number {
  let best = Infinity
  for (const c of cellsOf(type, b.turn)) {
    const dx = px - clamp(px, b.x + c.x, b.x + c.x + 1)
    const dy = py - clamp(py, b.y + c.y, b.y + c.y + 1)
    best = Math.min(best, Math.hypot(dx, dy))
  }
  return best
}
/** Tak daleko sięga wąż dystrybutora */
export const HOSE = 1.3
/** Tak blisko trzeba podejść, żeby wsiąść albo dolać z kanistra */
export const DOOR = 1.5

/** Wyróżnik i ciąg dalszy, które razem coś znaczą, a na końcu numer, żeby się nie powtarzały */
const PLATES = [
  'KR OWA',
  'PO RSZE',
  'BI DA',
  'SK LEP',
  'GD ZIE',
  'KT OTO',
  'LU ZIK',
  'RZ ESZA',
  'WE SELE',
  'ZS YP',
  'OP ONA',
  'EL EGANT',
  'TK ACZ',
  'CB RADIO',
  'PO TOP',
  'KL APEK',
  'ST OP',
  'GR UZ',
  'GR ZYB',
  'SZ ROT',
  'BO LID',
  'KO NIEC',
  'FU RA',
  'BR UM',
  'WJ AZD',
  'ZA KRET',
  'PI EROG',
  'KO GUT',
  'RD ZA',
  'SM OK',
  'DY MEK',
  'NO GI',
  'SW OJ',
  'CH RUP',
  'OL EJ',
  'ZG RZYT'
] as const
export const plateOf = (n: number): string => `${PLATES[hash(n, 7) % PLATES.length]!} ${10 + (hash(n, 13) % 90)}`

// --- Przewinienia ---

/** Od tej prędkości spotkanie z pieszym kończy się szpitalem */
export const RUN_OVER = 3
/** O ile szybciej niż na znaku; policjant też człowiek, więc trochę wolno */
export const overLimit = (v: number, limit: number): number => Math.max(0, v - limit * 1.1 - 0.4)

export const PICK_MS = 4000
/** Skradzione auto wraca samo, żeby nikt niczego nie stracił na zawsze */
export const STOLEN_MS = 10 * 60_000
/** Tyle spokoju ma ktoś, komu właśnie coś ukradziono */
export const THEFT_PAUSE_MS = 45 * 60_000

const FINES: Readonly<Record<Crime, {base: number; part: number; most: number}>> = {
  predkosc: {base: 100, part: 0.015, most: 1500},
  kradziez: {base: 400, part: 0.05, most: 8000},
  potracenie: {base: 600, part: 0.06, most: 10_000},
  ucieczka: {base: 200, part: 0.03, most: 4000},
  wymuszenie: {base: 150, part: 0.02, most: 2500}
}
/** Mandat boli bogatego tak samo jak biednego, ale nigdy nie bierze więcej, niż jest w portfelu */
export function fineFor(crimes: Iterable<Crime>, money: number): number {
  const purse = Math.max(0, Math.floor(money))
  let sum = 0
  for (const c of crimes) sum += Math.min(FINES[c].most, FINES[c].base + purse * FINES[c].part)
  return Math.min(purse, Math.round(sum))
}

/** Najcięższe przewinienie trafia na ekran */
export const CRIMES: readonly Crime[] = ['potracenie', 'kradziez', 'ucieczka', 'wymuszenie', 'predkosc']

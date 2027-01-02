import {NEXT_VILLAGE, TOWN_REACH} from './balance.ts'
import type {BuildingType} from './catalog/buildings.ts'
import {stopTypeOf} from './catalog/przystanki.ts'
import {rogZajety} from './drogi.ts'
import {clamp, type Dir, distance, DX, DY, type Point, tileKey, tileOf, turn} from './geo.ts'
import {msg, type Msg} from './i18n/tlumacz.ts'
import type {Layer, TileView} from './rail.ts'
import {tasmaZawadza} from './poleTasmy.ts'
import {isBuildable} from './worldgen.ts'
import {type LandView, quoteLand} from './ziemia.ts'

/**
 * Zasady miejscowości i przystanków. Budynek należy do miejscowości, przy której stoi, a przystanek wozi ludzi
 * ze swojej okolicy do okolic innych przystanków: im dalej, tym drożej. Liczy to serwer, a gracz widzi to samo na podglądzie.
 */

// --- Do której miejscowości trafi budynek ---

/** Kopalnia i wszystko, co pracuje samotnie na morzu: żadna miejscowość się o to nie powiększa, a załoga przyjeżdża z daleka */
export const pozaMiastem = (type: BuildingType): boolean => !!type.deposit || (!!type.naMorzu && !type.housing && !type.visitors)
/** Dom, fabryka i hotel na palach to już miejscowość, choćby nowa; reszta poradzi sobie na pustkowiu */
export const zakladaOsade = (type: BuildingType): boolean =>
  !!type.housing || type.group === 'fabryka' || (!!type.naMorzu && !!type.visitors)

export interface Joining {
  town: number
  /** Działka budynku i najbliższa jej działka miejscowości: między nimi granica się przesunie */
  from: number
  to: number
}

/** Miejscowość, której działka leży najbliżej, albo null, gdy to już pustkowie */
export function townBy(townOn: (plot: number) => number | undefined, plots: readonly number[], reach = TOWN_REACH): Joining | null {
  let best: Joining | null = null
  let near = Infinity
  for (const from of plots) {
    const {x, y} = tileOf(from)
    for (let dx = -reach; dx <= reach; dx++) {
      for (let dy = -reach; dy <= reach; dy++) {
        const far = Math.abs(dx) + Math.abs(dy)
        if (far >= near) continue
        const to = tileKey(x + dx, y + dy)
        const town = townOn(to)
        if (town === undefined) continue
        near = far
        best = {town, from, to}
      }
    }
  }
  return best
}

/** O ile pól i w którą stronę trzeba przesunąć budynek, żeby wyszedł z miejscowości na pustkowie albo z pustkowia do niej */
export interface Przesuniecie {
  pol: number
  /** Strona świata, jak w `windOf` */
  wiatr: number
  /** Do której miejscowości wtedy trafi; null = założy własną */
  town: number | null
}

/**
 * Szuka w czterech stronach świata, pole po polu. `plotsAt` mówi, na których działkach stanąłby budynek po przesunięciu, a `moze`,
 * czy w ogóle jest tam ląd: rada „sześć pól na północ” w środek jeziora nikomu by nie pomogła.
 */
export function gdzieIndziej(
  townOn: (plot: number) => number | undefined,
  plotsAt: (dx: number, dy: number) => readonly number[],
  moze: (dx: number, dy: number) => boolean = () => true,
  najdalej = 48
): Przesuniecie | null {
  const tu = townBy(townOn, plotsAt(0, 0))?.town ?? null
  for (let pol = 1; pol <= najdalej; pol++)
    for (let d = 0; d < 4; d++) {
      const [dx, dy] = [[0, pol, 0, -pol][d]!, [-pol, 0, pol, 0][d]!]
      const town = townBy(townOn, plotsAt(dx, dy))?.town ?? null
      if ((town === null) !== (tu === null) && moze(dx, dy)) return {pol, wiatr: d * 2, town}
    }
  return null
}

/** O te działki powiększy się miejscowość: te pod budynkiem i te po drodze, żeby była w jednym kawałku */
export function wideningPlots(
  townOn: (plot: number) => number | undefined,
  plots: readonly number[],
  {from, to}: Omit<Joining, 'town'>
): number[] {
  const path = [...plots]
  const end = tileOf(to)
  const at = {...tileOf(from)}
  while (at.x !== end.x || at.y !== end.y) {
    if (Math.abs(end.x - at.x) >= Math.abs(end.y - at.y)) at.x += Math.sign(end.x - at.x)
    else at.y += Math.sign(end.y - at.y)
    path.push(tileKey(at.x, at.y))
  }
  return [...new Set(path)].filter(plot => townOn(plot) === undefined)
}

/** Nowa osada zaczyna od działek pod budynkiem i jednego rzędu dookoła */
export function foundingPlots(townOn: (plot: number) => number | undefined, plots: readonly number[]): number[] {
  const out = new Set(plots)
  for (const plot of plots) {
    const {x, y} = tileOf(plot)
    for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) out.add(tileKey(x + dx, y + dy))
  }
  return [...out].filter(plot => townOn(plot) === undefined)
}

/** Miejscowość na mapie torów to pięć bitów: tyle wystarcza, żeby narysować granicę także między sąsiadami */
export const townTint = (town: number): number => (town % 31) + 1

/** Tyle dostaje burmistrz od każdego biletu do swojej miejscowości. Dopłaca gmina, więc nikt inny na tym nie traci. */
export const MAYOR_FEE = 0.1

// --- Kto rządzi ---

const DAY = 24 * 60 * 60_000
/** Tyle trzeba bez przerwy mieć w miejscowości najwięcej, żeby przejąć urząd od kogoś, kto go już ma */
export const LEAD_MS = DAY
/** Osady nie da się przejąć, dopóki jej założyciel zagląda do gry choć raz na tyle */
export const FOUNDER_MS = 7 * DAY
/** Tyle nowy burmistrz czeka, zanim zmieni nazwę po poprzednim */
export const OFFICE_MS = 3 * DAY

/** Ile to potrwa, w bierniku: „za 3 godziny” i „masz 2 dni” */
export function howLong(ms: number): Msg {
  const minutes = Math.max(1, Math.ceil(ms / 60_000))
  if (minutes < 100) return msg('{n} {n|minutę|minuty|minut}', {n: minutes})
  const hours = Math.round(minutes / 60)
  return hours < 48 ? msg('{n} {n|godzinę|godziny|godzin}', {n: hours}) : msg('{n} {n|dzień|dni|dni}', {n: Math.round(hours / 24)})
}

// --- Łączenie dwóch miejscowości ---

/** Ile kosztuje połączenie, razem z nową nazwą; `people` to mieszkańcy obu */
export const mergeCost = (people: number): number => Math.round((2000 + people * 25) / 100) * 100
/** Mieszkańców przybywa co chwilę, więc cena z ekranu może być trochę starsza niż ta na serwerze */
export const MERGE_SLACK = 0.9
/** Tyle czeka propozycja na odpowiedź drugiego burmistrza */
export const OFFER_MS = 3 * DAY

// --- Przystanki ---

interface Stop {
  x: number
  y: number
  /** Z tylu pól przychodzą tu ludzie */
  reach: number
  /** Brak, dopóki przystanek jest tylko pod kursorem */
  id?: number
}

/** Przystanek razem z tym, z jak daleka się na niego chodzi */
export const zZasiegiem = (s: Point & {id: number; type?: string; layer: Layer; level: number}): Required<Stop> => ({
  x: s.x,
  y: s.y,
  reach: stopTypeOf(s).reach,
  id: s.id
})

/**
 * Czy z domu o środku (x, y) chodzi się na ten przystanek: jest w zasięgu, a żaden inny z tej samej sieci nie stoi bliżej.
 * Serwer liczy po tym ludzi, a klient obrysowuje te same domy.
 */
export function serves(s: Stop, rivals: readonly Stop[], x: number, y: number, size: number): boolean {
  const far = distance(x, y, s.x + 0.5, s.y + 0.5)
  if (far > s.reach + size / 2) return false
  return !rivals.some(o => {
    const d = distance(x, y, o.x + 0.5, o.y + 0.5)
    return d <= o.reach + size / 2 && (d < far || (d === far && o.id! < (s.id ?? Infinity)))
  })
}
/** Bliżej szybciej jest pieszo */
export const MIN_TRIP = 14
/**
 * Kiedy opłaca się wsiąść: `min` pól to jeszcze spacer, a od `ride` nikt o nim nie myśli. Tramwaj staje pod domem
 * i nie trzeba na niego czekać z walizką, więc wsiada się do niego dużo wcześniej niż do pociągu.
 */
const WALK: Record<Layer, {min: number; from: number; ride: number}> = {
  rail: {min: MIN_TRIP, from: 10, ride: NEXT_VILLAGE},
  tram: {min: 10, from: 7, ride: 26},
  bus: {min: 10, from: 7, ride: 26},
  // Na drugi brzeg nie da się po prostu dojść, więc prom ma chętnych już w poprzek wąskiej rzeki
  woda: {min: 3, from: 2, ride: 20}
}
export const minTrip = (layer: Layer): number => WALK[layer].min
/** Jaka część ludzi woli wsiąść, niż iść na nogach */
export const keenness = (far: number, layer: Layer = 'rail'): number => {
  const {min, from, ride} = WALK[layer]
  return far < min ? 0 : clamp((far - from) / (ride - from), 0, 1)
}

/** Przystanek, na który chodzi się z domu o środku (x, y), spośród podanych */
export function stopFor<T extends Stop>(stops: readonly T[], x: number, y: number, size: number): T | undefined {
  let best: T | undefined
  let near = Infinity
  for (const s of stops) {
    const far = distance(x, y, s.x + 0.5, s.y + 0.5)
    if (far > s.reach + size / 2 || far > near || (far === near && s.id! > best!.id!)) continue
    near = far
    best = s
  }
  return best
}

/** Kogo obsłuży przystanek i dokąd ci ludzie by jeździli */
export interface Rozeznanie {
  /** Mieszkańcy i zajęte miejsca pracy bliżej tego przystanku niż innego */
  people: number
  workers: number
  /** Ilu z nich ma pod nosem także pociąg albo tramwaj i wybierze to, co zawiezie ich dalej */
  wybor: number
  /** Ilu z nich czeka naraz na przystanku, zanim skończą się chętni; peron bywa większy albo mniejszy */
  kolejka: number
  /** Skąd są: nazwa miejscowości, z której jest ich najwięcej */
  from: string | null
  verdict:
    | 'dobrze'
    /** Nikt nie mieszka i nie pracuje w zasięgu */
    | 'pusto'
    /** Jedyny sąsiad stoi tak blisko, że wszyscy pójdą pieszo */
    | 'blisko'
    /** Jest dokąd jechać, tylko brakuje toru albo drugiego przystanku */
    | 'sam'
    /** Rampa: ludzie tu nie wsiadają */
    | 'towar'
  /** Najbliższe miejsce, do którego warto jechać */
  to?: {
    name: string
    x: number
    y: number
    far: number
    fare: number
    /** Stoi tam przystanek; bez tego to dopiero miejscowość, do której warto dociągnąć tor */
    stop: boolean
    /** Połączony torem z tym miejscem */
    linked: boolean
  }
  /** Dokąd jeżdżą stąd ludzie: nazwa, pola, cena biletu, od najczęstszych */
  top: {name: string; far: number; fare: number}[]
}

const WINDS = [
  'na północ',
  'na północny wschód',
  'na wschód',
  'na południowy wschód',
  'na południe',
  'na południowy zachód',
  'na zachód',
  'na północny zachód'
] as const
/** Strona świata od 0, czyli północy, zgodnie z zegarem co 45° */
export const windOf = (dx: number, dy: number): number => (Math.round((Math.atan2(dy, dx) * 4) / Math.PI) + 10) & 7
export const windName = (wind: number): Msg => msg(WINDS[wind]!)
export const windTo = (dx: number, dy: number): Msg => windName(windOf(dx, dy))

// --- Przystanek z własnym kawałkiem toru ---

/** Gdzie przy torze zmieści się peron; z ceną ziemi wybiera tańszą stronę, żeby nikt nie kupił chaty sąsiada zamiast trawnika */
export function platformSide(view: TileView, x: number, y: number, axis: Dir, price: (p: Point) => number = () => 0): Dir | null {
  // Na wiadukt nikt nie wejdzie, a pod nim nie ma miejsca na wiatę
  if (view.wiadukt?.(x, y)) return null
  let best: Dir | null = null
  let least = Infinity
  for (const d of [turn(axis, 2), turn(axis, -2)]) {
    const p = {x: x + DX[d], y: y + DY[d]}
    if (!isBuildable(view.kind(p.x, p.y)) || view.blocked(p.x, p.y) || view.rail(p.x, p.y) || view.tram(p.x, p.y) || view.road(p.x, p.y))
      continue
    if (view.podEstakada?.(p.x, p.y) || rogZajety(view, p.x, p.y) || tasmaZawadza(view, p.x, p.y, 'dom')) continue
    const cost = price(p)
    if (best !== null && cost >= least) continue
    best = d
    least = cost
  }
  return best
}

/** Cena ziemi pod peronem; cudzej, której nikt nie sprzedaje, unika się, jak długo się da */
export const priceUnder =
  (view: LandView, player: number) =>
  (p: Point): number => {
    const {cost, blocked} = quoteLand(view, player, [p])
    return blocked === null ? cost : Infinity
  }

// --- Pierwsza linia ---

/** Miejsce na przystanek, które gra podpowiada; `stop` to numer stacji, która już tu stoi */
export interface Miejsce extends Point {
  axis: Dir
  town: string
  /** Przystanek razem z kawałkiem toru i ziemią */
  cost: number
  stop?: number
}

/** Dwa miejsca na przystanki i tor między nimi */
export interface Trasa {
  a: Miejsce
  b: Miejsce
  path: [number, number][]
  /** Ile jeszcze zostało do zapłacenia za sam tor między przystankami */
  track: number
  /** Tyle dołoży gmina, gdy staną oba przystanki */
  grant: number
}

/** Część toru, za którą pierwszy raz płaci gmina */
const GRANT_SHARE = 0.75
const GRANT_TOP = 1500
export const grantFor = (track: number): number => Math.min(GRANT_TOP, Math.round((track * GRANT_SHARE) / 10) * 10)

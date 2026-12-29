import type {GearId} from './characters.ts'
import {lang, money} from './i18n/tlumacz.ts'
import type {CrossingCategory} from './protocol.ts'
import type {TrackLimits} from './rail.ts'

/** Wszystkie liczby, którymi stroi się grę. Koszty torów są w rail.ts, ceny pojazdów i budynków w katalogach. */

/** Jaskinia nie miała bankomatu: pierwsze grosze leżą w trawie */
export const START_MONEY = 0
/** Taki pociąg dostaje na start każda nowa osoba */
export const START_VEHICLE = 'drezyna'

// --- Poziomy ---

/** Doświadczenie potrzebne do wejścia na poziom (poziom 1 = 0) */
export const xpForLevel = (level: number): number => (level <= 1 ? 0 : Math.round(40 * (level - 1) ** 1.9))
export const MAX_LEVEL = 30

export function levelFor(xp: number): number {
  let level = 1
  while (level < MAX_LEVEL && xp >= xpForLevel(level + 1)) level++
  return level
}

export type Tool = 'tunel' | 'trakcja' | 'trolejbus' | 'tramwaj' | 'maszynista' | 'przejazd' | 'droga'

/** Od którego poziomu wolno używać narzędzia. Czego tu nie ma, działa od początku. */
export const TOOL_LEVEL: Record<Tool, number> = {przejazd: 2, maszynista: 3, droga: 1, tunel: 4, tramwaj: 2, trolejbus: 3, trakcja: 5}

export const canUse = (tool: Tool, level: number): boolean => level >= TOOL_LEVEL[tool]
export const trackLimits = (level: number): TrackLimits => ({tunnels: canUse('tunel', level)})

// --- Pasażerowie ---

/** Ilu mieszkańców na minutę wychodzi na stację, jako część ludności */
export const TRAVEL_RATE = 0.28
/** Tyle pól dzieli zwykle przystanki dwóch sąsiednich wsi. Same rynki leżą dalej, ale peron stoi od strony sąsiadów. */
export const NEXT_VILLAGE = 30
/**
 * Bilet. Przy dwa razy droższym tanie szynobusy zwracały się w minutę albo dwie, a dom potrzebuje pół godziny.
 * Do sąsiedniej ulicy jeździ się za grosze: pełna stawka zaczyna się od `NEXT_VILLAGE`.
 */
export const fare = (distance: number, comfort: number): number =>
  Math.max(1, Math.round((2 + 0.18 * distance) * comfort * Math.min(1, distance / NEXT_VILLAGE)))
/** Część biletu, którą dostaje właściciel stacji, gdy zatrzymuje się na niej cudzy pociąg */
export const STATION_SHARE = 0.1
/** Opłata za każde pole cudzego toru */
export const TRACK_FEE = 0.15
export const XP_PER_PASSENGER = 1
/** Ilu ludzi wsiada albo wysiada na sekundę przez jedne drzwi (jeden wagon) */
export const BOARD_RATE = 8

// --- Stacje ---

export const MAX_STATION_LEVEL = 5
export const stationCost = (level: number): number => [0, 90, 450, 1800, 7000, 24_000][level] ?? Infinity
/** Ile pól od swojego toru stacja obsługuje pociąg */
export const stationReach = (level: number): number => 1 + level
export const stationRoom = (level: number): number => [0, 24, 70, 180, 450, 1200][level] ?? 0
/** Stacja nosi nazwę miejscowości, od której granicy stoi najdalej tyle pól. Kogo obsługuje, mówi stopReach w miasta.ts. */
export const STATION_TOWN_REACH = 5

/** Dwie stacje nie mogą stać bliżej niż tyle pól od siebie */
export const STATION_SPACING = 4
/** Z tylu pól od stacji działa jej kasa i warsztat */
export const SHOP_RANGE = 14

// --- Przejazdy ---

export const CATEGORIES: readonly CrossingCategory[] = ['D', 'C', 'B', 'A', 'W']
/** Cena wejścia na kolejną kategorię */
export const CROSSING_COST: Record<CrossingCategory, number> = {D: 0, C: 300, B: 900, A: 2500, W: 9000}
export const SIGN_COST = 150
export const COW_COST = 80
/** Z tylu pól kierowca słyszy trąbienie i krzyk */
/** Trąbka szybkiego pociągu niesie się dalej, żeby zawsze zostawały cztery sekundy na ratunek */
export const hornRange = (speed: number, loud = false): number => Math.max(16, speed * 4) * (loud ? 1.5 : 1)
export const SHOUT_RANGE = 7

export function upgradeCost(from: CrossingCategory): {next: CrossingCategory; cost: number} | null {
  const next = CATEGORIES[CATEGORIES.indexOf(from) + 1]
  return next ? {next, cost: CROSSING_COST[next]} : null
}

// --- Miasta ---

/** Bok działki: z takich kwadratów układa się własność i granice miast */
export const PLOT = 4
/** Budynek do tylu działek od granic miejscowości sam do niej należy i poszerza jej granice, a dalej zakłada nową */
export const TOWN_REACH = 2
/** Od takiej wartości ziemi i budynków w miejscowości można zostać burmistrzem */
export const MAYOR_VALUE = 1000

/** Co czwarty przyjezdny zostaje, jeśli jest gdzie mieszkać; parki i usługi zatrzymują więcej */
export const SETTLE_SHARE = 0.25
/** Tylu ludzi na minutę przychodzi do wsi piechotą. Im większa miejscowość, tym mniej, a od WALK_TOWN już tylko koleją. */
export const WALK_IN = 5
export const WALK_TOWN = 120
/** Najwyższa prowizja właściciela sklepu */
export const MAX_MARGIN = 0.5
export const TOWN_RANKS: readonly (readonly [number, string])[] = [
  [0, 'przysiółek'],
  [40, 'wieś'],
  [150, 'miasteczko'],
  [500, 'miasto'],
  [2000, 'duże miasto'],
  [8000, 'metropolia']
]
export function townRank(population: number): number {
  let rank = 0
  while (rank < TOWN_RANKS.length - 1 && population >= TOWN_RANKS[rank + 1]![0]) rank++
  return rank
}

// --- Maszyniści i nieobecność ---

export const HIRE_COST = 350
/** Tyle stoi obcy pojazd na cudzym torze, zanim laweta przyjedzie po niego bez wołania */
export const PORZUCONY_MS = 10 * 60_000
/** Część zarobku kursu, którą bierze maszynista */
export const DRIVER_SHARE = 0.18
/** Tyle godzin maszyniści nieobecnego właściciela jeżdżą po mapie, zanim zjadą na bocznicę */
export const OFFLINE_MS = 8 * 60 * 60 * 1000
/**
 * Zaraz po wyjściu z gry firma zarabia tę część zwykłej stawki, a potem coraz mniej, więc cała nieobecność, choćby
 * trwała tydzień, jest warta najwyżej tyle minut gry. Płaskie 25% przez 8 godzin dawało rano równowartość dwóch godzin.
 */
export const OFFLINE_SHARE = 0.25
export const OFFLINE_MINUTES = 25
const fading = (away: number): number => Math.exp((-Math.max(0, away) * OFFLINE_SHARE) / (OFFLINE_MINUTES * 60_000))
/** Część stawki po tylu milisekundach nieobecności */
export const offlineShare = (away: number): number => OFFLINE_SHARE * fading(away)
/** Ilu minutom zwykłego zarabiania równa się cała taka nieobecność */
export const offlineMinutes = (away: number): number => OFFLINE_MINUTES * (1 - fading(away))

// --- Chodzenie ---

/** Pola na sekundę */
export const WALK_SPEED = 2.2
export const RUN_SPEED = 3.6
export const SWIM_SPEED = 1.3
/** Odkrywają się wszystkie kawałki w tej odległości */
export const SIGHT = 30
export const EXPLORE_REWARD = 6
/** Jak daleko od siebie wolno budować */
export const BUILD_RANGE = 70
/** Wsiadać i rozmawiać można z tej odległości */
export const REACH = 3.2

// --- Zabawa ---

export const GEAR_PRICE: Record<GearId, number> = {
  rolki: 220,
  deskorolka: 260,
  hulajnoga: 350,
  kon: 480,
  monocykl: 620,
  rower: 900,
  miejski: 1250,
  sanki: 1400,
  traktorek: 1800,
  tandem: 2100,
  riksza: 2600,
  'hulajnoga-pro': 3400,
  segway: 4200,
  kolarka: 4900,
  komarek: 5600,
  wespa: 8800,
  quad: 14_500,
  'skuter-sniezny': 17_000,
  motocykl: 26_000
}
/** Traktorek zbiera szerzej, za to jedzie najwolniej */
export const TRACTOR_REACH = 1.8

/** Rzut śnieżką albo pomidorem */
export const THROW_RANGE = 9
export const THROW_MS = 1200
export const HIT_RADIUS = 0.95
/** Trafienie zwalnia na chwilę, a potem przez jakiś czas nikt już nie trafi tej samej osoby */
export const SLOW_MS = 3000
export const SLOW = 0.55
export const IMMUNE_MS = 9000

export const GIFTS: readonly number[] = [10, 50, 100]
/** Tyle pieniędzy na dobę gry wolno rozdać, żeby drugie konto nie było bankomatem */
export const GIFTS_A_DAY = 300
export const GIFT_REACH = 4

/** Zwrot za wyburzenie */
export const REFUND = 0.5

export const zl = (value: number): string => money(lang(), value)

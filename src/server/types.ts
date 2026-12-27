import type {Goods} from '../shared/catalog/types.ts'
import type {Look} from '../shared/characters.ts'
import type {Dir} from '../shared/geo.ts'
import type {Stat} from '../shared/goals.ts'
import type {Motion} from '../shared/motion.ts'
import type {CarInfo, CrossingCategory, ObstacleKind, ServerEvents, TrainStatus} from '../shared/protocol.ts'
import type {Layer, Steer} from '../shared/rail.ts'

// Rzeczy zapisywane do bazy to zwykłe obiekty bez Map i Set, żeby JSON oddał je bez strat.

export interface Player {
  id: number
  /** Skrót SHA-256 klucza z przeglądarki */
  key: string
  name: string
  look: Look
  x: number
  y: number
  money: number
  xp: number
  level: number
  goal: number
  stats: Partial<Record<Stat, number>>
  explored: number[]
  riding: number | null
  seen: number
}

export interface PassengerGroup {
  /** Stacja, na której wsiedli: od niej liczy się bilet */
  from: number
  to: number
  count: number
}

export interface Car extends CarInfo {
  /** Stacja, na której załadowano towar */
  from?: number
}

export interface Train {
  id: number
  name: string
  owner: number
  layer: Layer
  cars: Car[]
  motion: Motion
  groups: PassengerGroup[]
  driver: {kind: 'gracz'; id: number} | {kind: 'maszynista'; name: string} | null
  throttle: -1 | 0 | 1
  steer: Steer
  stops: number[]
  next: number
  /** Kierunki do przejechania do następnej stacji; puste, gdy trasy jeszcze nie ma */
  route: Dir[]
  status: TrainStatus
  /** Do kiedy stoi po zderzeniu albo na stacji */
  waitUntil: number
  earned: number
}

export interface Station {
  id: number
  name: string
  layer: Layer
  x: number
  y: number
  axis: Dir
  side: Dir
  level: number
  owner: number
  town: number | null
  waiting: Record<string, number>
  cargo: Partial<Record<Goods, number>>
}

export interface Town {
  id: number
  /** Klucz wsi z generatora albo null, gdy założył ją gracz */
  site: number | null
  name: string
  x: number
  y: number
  population: number
  /** Dowiezieni do pracy; z czasem wracają do siebie */
  commuters: number
  owner: number | null
  priceFactor: number
  invested: number
  founded: number
  protectedUntil: number
  plots: number[]
  stock: Partial<Record<Goods, number>>
}

export interface Building {
  id: number
  type: string
  x: number
  y: number
  town: number | null
  owner: number | null
  stock: Partial<Record<Goods, number>>
  staff: number
}

export interface Crossing {
  x: number
  y: number
  category: CrossingCategory
  sign: boolean
  owner: number
  accidents: number
}

/** Znika przy restarcie: kierowca przez ten czas zdąży się zorientować */
export interface Obstacle {
  x: number
  y: number
  kind: ObstacleKind
  variant: number
  nerve: number
  until: number
  /** Kto podstawił krowę */
  by: number | null
}

export type Emit = {[K in keyof ServerEvents]: [K, ...Parameters<ServerEvents[K]>]}[keyof ServerEvents]

/** Dokąd symulacja wysyła wiadomości. Sieć jest jedną z implementacji, testy mają swoją. */
export interface Outbox {
  chunk(key: number, ...event: Emit): void
  player(id: number, ...event: Emit): void
  all(...event: Emit): void
  /** Gracz zaczyna i przestaje oglądać kawałek */
  watch(id: number, chunk: number): void
  unwatch(id: number, chunk: number): void
}

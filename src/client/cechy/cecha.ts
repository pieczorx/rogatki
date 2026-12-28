import type {Scene} from 'three'
import type {Point} from '../../shared/geo.ts'
import type {Effect} from '../../shared/protocol.ts'
import type {Seat} from '../eyes.ts'
import type {Diorama, Frame} from '../render/diorama.ts'
import type {People} from '../render/people.ts'
import type {Prompt} from '../state.ts'

/** Wszystko, na czym może pracować część gry */
export interface Miejsce {
  scene: Scene
  view: Diorama
  /** Miejsce gracza; wspólne z obrazem, więc przesunięcie go tutaj przesuwa postać */
  self: People['self']
}

/** Czego chce gracz: kierunek na ekranie w -1..1 */
export interface Ruch {
  x: number
  y: number
  run: boolean
}

/**
 * Jedna część gry po stronie przeglądarki: auta, telefon, sklepy. Klatka pyta każdą po kolei, a część robi tylko to,
 * co zna. Dzięki temu nowa rzecz to nowy plik, a nie kolejne linie w game.ts.
 */
export interface Cecha {
  /** Co da się tu zrobić; `id` zaczyna się od słowa z URGENT w game.ts */
  offers?(): Prompt[]
  /** Raz na klatkę, po narysowaniu świata */
  update?(f: Frame): void
  effect?(e: Effect): void
  /** Kliknięcie w świat bez narzędzia w ręku; true = zajęte */
  select?(at: Point): boolean
  /** Przejmuje sterowanie (kierownica); true = postać nie idzie sama. `turned` to obrót kamery. */
  move?(dt: number, move: Ruch, turned: number): boolean
  /** Miejsce na głowę, gdy część posadziła w czymś gracza; `v` wysuwa obraz przed maskę */
  seat?(): (Seat & {v: number}) | null
}

export type NowaCecha = (m: Miejsce) => Cecha

import type {Point} from './geo.ts'
import type {Layer} from './rail.ts'

/**
 * Podróż do pineski: kolejne kroki od miejsca, w którym stoi gracz. Liczy ją serwer (sim/podroz.ts), bo tylko on zna wszystkie
 * kursy, a przeglądarka prowadzi po niej krok po kroku. Wszystkie czasy są w sekundach.
 */

/** Przystanek razem z miejscem, w którym się na nim czeka albo wysiada */
export interface Przesiadka extends Point {
  id: number
  name: string
}

export interface Dojscie extends Point {
  t: 'pieszo'
  s: number
  pola: number
  /** Droga po ziemi: kolejne x i y, razem z początkiem i końcem */
  trasa: number[]
  /** Przystanek, na który się idzie; brak = pineska */
  na?: Przesiadka
}

export interface Przejazd {
  t: 'jazda'
  /** Numer pojazdu; dla promu numer jego kursu, tak jak w `TrainInfo` */
  pojazd: number
  /** Prom ma osobno numer statku */
  statek?: number
  name: string
  linia?: string
  layer: Layer
  /** Napis na wyświetlaczu, z którym odjedzie: numer przystanku */
  kierunek?: number
  z: Przesiadka
  na: Przesiadka
  /** Ile się poczeka na przystanku, a gdy pojazd stoi już z otwartymi drzwiami, zero */
  czeka: number
  s: number
  /** Który to z kolei postój, licząc od wejścia do środka */
  postoj: number
  /** Cudzy pojazd: ile mniej więcej wyjdzie za bilety */
  cena?: number
  /** Gracz już w nim siedzi */
  wsiadl?: true
  trasa: number[]
}

export type KrokPodrozy = Dojscie | Przejazd

/** Bramki na drodze autem: ile zapłaci tam ten kierowca i po ilu polach do nich dojedzie */
export interface MytoNaDrodze {
  id: number
  zl: number
  za: number
}

export interface Podroz {
  /** Puste, gdy nie ma żadnej drogi */
  kroki: KrokPodrozy[]
  s: number
  cena: number
  /** Ile zajęłoby samo chodzenie; null, gdy pieszo się nie da albo gracz właśnie jedzie */
  pieszo: number | null
  /** Gracz prowadzi auto: zamiast kroków jest jedna droga ulicami, a `reszta` to pola od jej końca do celu */
  autem?: {trasa: number[]; pola: number; reszta: number; myta?: MytoNaDrodze[]}
  /** Bez opłat zostaje samo chodzenie albo nic, a z biletem byłoby szybciej */
  platna?: {s: number; cena: number}
}

/** Tyle sekund przed odjazdem trzeba stać na peronie: chwila bez ruchu i wejście do środka */
export const NA_PERONIE_S = 3

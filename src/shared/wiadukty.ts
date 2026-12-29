import {WIADUKTY, type WiaduktType, wiaduktType} from './catalog/wiadukty.ts'
import {scina} from './drogi.ts'
import {countDirs, type Dir, dirsOf, dirTo, DX, DY, hasDir, inWorld, isDiagonal, opposite, type Point, SKOSY, tileKey} from './geo.ts'
import type {Szyny, TileView, TrackError} from './rail.ts'
import {isBuildable, isWater, Terrain} from './worldgen.ts'

/**
 * Tor nad torem. Wiadukt to prosty kawałek toru: rampa, przęsło i druga rampa. Jego szyny leżą w tej samej masce co szyny
 * na ziemi, więc na polu pod przęsłem bity wzdłuż osi wiaduktu znaczą górę, a wszystkie pozostałe dół. Kto wie,
 * w którą stronę jedzie, ten wie też, na którym jest poziomie.
 */
export interface Wiadukt {
  id: number
  type: string
  layer: Szyny
  /** Pierwsze pole pierwszej rampy */
  x: number
  y: number
  /** Wzdłuż boków pola, nigdy na skos */
  dir: Dir
  /** Pola razem z obiema rampami */
  n: number
  /** Do kogo należy tor na górze; ten na dole może mieć kogoś innego */
  owner: number
}

/** Wiadukt w planie toru: `at` to numer pola ścieżki, na którym zaczyna się rampa */
export interface PlanWiaduktu {
  type: string
  at: number
  n: number
}

export interface PoleWiaduktu {
  w: Wiadukt
  /** Które to pole, licząc od początku */
  i: number
  /** Na rampie nic innego się nie zmieści, a pod przęsłem przejdzie się w poprzek */
  rampa: boolean
}

type Pole = PoleWiaduktu | undefined

export const polaWiaduktu = ({x, y, dir, n}: Pick<Wiadukt, 'x' | 'y' | 'dir' | 'n'>): Point[] =>
  Array.from({length: n}, (_, i) => ({x: x + DX[dir] * i, y: y + DY[dir] * i}))

const wzdluz = (p: PoleWiaduktu, d: Dir): boolean => ((p.w.dir ^ d) & 3) === 0
/** Oba kierunki wzdłuż osi jako maska */
export const os = (d: Dir): number => (1 << d) | (1 << opposite(d))

/** Czy tor warstwy `layer`, który przebiega przez pole w kierunku `d`, biegnie górą */
export const gora = (p: Pole, layer: string, d: Dir): boolean => p !== undefined && p.w.layer === layer && wzdluz(p, d)

/** Szyny, które leżą na ziemi, bez tych na wiadukcie */
export const dol = (p: Pole, layer: string, mask: number): number => (p?.w.layer === layer ? mask & ~os(p.w.dir) : mask)

/** Szyny tego poziomu, po którym jedzie się w kierunku `d` */
export const poziomu = (p: Pole, layer: string, mask: number, d: Dir): number =>
  p?.w.layer !== layer ? mask : wzdluz(p, d) ? mask & os(p.w.dir) : mask & ~os(p.w.dir)

/** Czy w stronę `d` zjeżdża się z wiaduktu na zwykły tor */
export const stopa = ({w, i}: PoleWiaduktu, layer: string, d: Dir): boolean =>
  w.layer === layer && ((i === 0 && d === opposite(w.dir)) || (i === w.n - 1 && d === w.dir))

// --- Wysokość ---

/** Podtorze na przęśle: tak wysoko jak jezdnia estakady (WYSOKO), więc zmieści się pod nim pociąg z drutem */
export const GORA = 1.26
/** Spód przęsła: tyle miejsca ma nad sobą pociąg, statek i ciężarówka */
export const SPOD = GORA - 0.14
/** Jaka część rampy to łagodne przejście na dole i tak samo na górze */
const LUK = 0.2

/** Wysokość podtorza `s` pól od początku wiaduktu */
export function wysokosc(w: Pick<Wiadukt, 'type' | 'n'>, s: number): number {
  const t = Math.min(1, Math.max(0, Math.min(s, w.n - s) / wiaduktType(w.type).rampa))
  const stromo = 1 / (1 - LUK)
  const part = t < LUK ? (stromo * t * t) / (2 * LUK) : t > 1 - LUK ? 1 - (stromo * (1 - t) ** 2) / (2 * LUK) : stromo * (t - LUK / 2)
  return GORA * part
}

/** Ile pól od początku wiaduktu leży ten punkt */
export const wzdluzWiaduktu = ({x, y, dir}: Pick<Wiadukt, 'x' | 'y' | 'dir'>, px: number, py: number): number =>
  (px - x - 0.5) * DX[dir] + (py - y - 0.5) * DY[dir] + 0.5

// --- Filary ---

/** Nad wodą filary stoją rzadziej, żeby między nimi zmieścił się statek */
const W_WODZIE = 2

/**
 * Gdzie pod przęsłem stoją filary, w polach od początku wiaduktu: na granicy pól, ale nie w środku szerokiej drogi i nie
 * na torze ani drodze, które przechodzą pod spodem na skos i ścinają tam narożnik.
 */
export function filary(view: Pick<TileView, 'kind' | 'road' | 'rail' | 'tram'>, w: Omit<Wiadukt, 'id' | 'owner'>): number[] {
  const {rampa, filar} = wiaduktType(w.type)
  const at = (i: number): [number, number] => [w.x + DX[w.dir] * i, w.y + DY[w.dir] * i]
  const mokro = (i: number): boolean => isWater(view.kind(...at(i)))
  const skos = (i: number): boolean => ((view.rail(...at(i)) | view.tram(...at(i)) | view.road(...at(i))) & SKOSY) !== 0
  const out: number[] = []
  let last = rampa
  for (let s = rampa + 1; s < w.n - rampa; s++) {
    const co = mokro(s - 1) || mokro(s) ? W_WODZIE : filar.co
    if (s - last < co || w.n - rampa - s < co || skos(s - 1) || skos(s)) continue
    if (view.road(...at(s - 1)) && view.road(...at(s))) continue
    out.push(s)
    last = s
  }
  return out
}

/** Czy w tym punkcie pod przęsłem stoi filar */
export function wFilarze(view: Pick<TileView, 'kind' | 'road' | 'rail' | 'tram'>, w: Wiadukt, px: number, py: number): boolean {
  const s = wzdluzWiaduktu(w, px, py)
  const near = Math.round(s)
  return Math.abs(s - near) < wiaduktType(w.type).filar.half && filary(view, w).includes(near)
}

// --- Spis ---

/** Wiadukty jednego świata według pól. Ten sam spis ma serwer i klient. */
export class SpisWiaduktow {
  readonly all = new Map<number, Wiadukt>()
  readonly #at = new Map<number, PoleWiaduktu>()

  add(w: Wiadukt): void {
    const type = WIADUKTY.get(w.type)
    if (!type) return
    this.remove(w.id)
    this.all.set(w.id, w)
    for (const [i, q] of polaWiaduktu(w).entries()) this.#at.set(tileKey(q.x, q.y), {w, i, rampa: i < type.rampa || i >= w.n - type.rampa})
  }

  remove(id: number): void {
    const w = this.all.get(id)
    if (!w) return
    this.all.delete(id)
    for (const q of polaWiaduktu(w)) this.#at.delete(tileKey(q.x, q.y))
  }

  na(x: number, y: number): Pole {
    return this.all.size ? this.#at.get(tileKey(x, y)) : undefined
  }

  /**
   * Wysokość podtorza pod kimś, kto jedzie pod kątem `angle`, albo null, gdy jedzie po ziemi. Warstwy nie trzeba
   * podawać, gdy wiadomo, że to pociąg albo tramwaj: wzdłuż wiaduktu na dole nie biegnie żaden inny tor.
   */
  poziom(layer: string | null, px: number, py: number, angle: number): number | null {
    const p = this.na(Math.floor(px), Math.floor(py))
    if (!p || (layer !== null && p.w.layer !== layer) || Math.abs(Math.cos(angle) * DX[p.w.dir] + Math.sin(angle) * DY[p.w.dir]) < 0.93)
      return null
    return wysokosc(p.w, wzdluzWiaduktu(p.w, px, py))
  }
}

// --- Budowa ---

const prosto = (mask: number): boolean => countDirs(mask) === 2 && hasDir(mask, opposite(dirsOf(mask)[0]!))
/** Czy tor o takiej masce zmieści się pod przęsłem: na wprost albo urwany w połowie, ale bez łuków i zwrotnic */
export const podPrzeslem = (mask: number): boolean => countDirs(mask) < 2 || prosto(mask)

/** Rampa: proste, płaskie i puste pole. Własny prosty tor może już tu leżeć, bo to on się podniesie. */
function rampaError(view: TileView, layer: Szyny, x: number, y: number, d: Dir): TrackError | null {
  if (!inWorld(x, y)) return 'za-swiatem'
  const [own, other] = naZiemi(view, layer, x, y)
  if (view.blocked(x, y) || other || view.road(x, y) || own & ~os(d) || view.wiadukt?.(x, y) || view.przytorze?.(x, y)) return 'rampa'
  if (scina(view, x, y)) return 'rog-drogi'
  if (!isBuildable(view.kind(x, y)) || view.rowno?.(x, y) === false) return 'rampa-teren'
  return view.podEstakada?.(x, y) ? 'nad-glowa' : (view.bezToru?.(x, y, true, d) ?? null)
}

/** Przęsło: pod spodem wszystko, co da się minąć w poprzek */
function przesloError(view: TileView, layer: Szyny, x: number, y: number, d: Dir): TrackError | null {
  if (!inWorld(x, y)) return 'za-swiatem'
  if (view.blocked(x, y) || view.przytorze?.(x, y)) return 'przeslo'
  if (view.podEstakada?.(x, y) || view.wiadukt?.(x, y) || view.bridge(x, y)) return 'nad-glowa'
  const kind = view.kind(x, y)
  if (kind === Terrain.OCEAN) return 'za-gleboko'
  if (!isWater(kind) && (!isBuildable(kind) || view.rowno?.(x, y) === false)) return 'rampa-teren'
  const [own, other] = naZiemi(view, layer, x, y)
  if ((view.road(x, y) | other) & os(d)) return 'wzdluz-wiaduktu'
  // Tor, który dziś przecina ten drugi w poziomie, podniesie się w całości, ale zwrotnicy podnieść się nie da
  const [up, down] = [own & os(d), own & ~os(d)]
  if (!podPrzeslem(down) || !podPrzeslem(other) || (up && down && !(up === os(d) && prosto(down)))) return 'zwrotnica'
  return view.bezToru?.(x, y, true, d) ?? null
}

/** Dlaczego wiadukt tu nie stanie i na którym jego polu to widać; null, gdy stanie */
export function wiaduktError(view: TileView, w: Wiadukt): {error: TrackError; i: number} | null {
  const type = WIADUKTY.get(w.type)
  if (!type || isDiagonal(w.dir) || w.n <= 2 * type.rampa) return {error: 'rampa', i: 0}
  if (w.n - 2 * type.rampa > type.max) return {error: 'za-dlugie', i: type.rampa + type.max}
  for (const [i, {x, y}] of polaWiaduktu(w).entries()) {
    const error = (i < type.rampa || i >= w.n - type.rampa ? rampaError : przesloError)(view, w.layer, x, y, w.dir)
    if (error) return {error, i}
  }
  return null
}

/** Własne szyny i szyny drugiej warstwy, które leżą tu na ziemi */
function naZiemi(view: TileView, layer: Szyny, x: number, y: number): [number, number] {
  const p = view.wiadukt?.(x, y)
  const [rail, tram] = [dol(p, 'rail', view.rail(x, y)), dol(p, 'tram', view.tram(x, y))]
  return layer === 'rail' ? [rail, tram] : [tram, rail]
}

/** Czy na tym polu jest coś, nad czym warto przejść górą. Ulica, którą biegnie tramwaj, to nie przeszkoda. */
function przeszkoda(view: TileView, layer: Szyny, x: number, y: number, d: Dir): boolean {
  const road = view.road(x, y)
  if ((road && !(road & os(d))) || (isWater(view.kind(x, y)) && !view.bridge(x, y))) return true
  const [own, other] = naZiemi(view, layer, x, y)
  return other !== 0 || (own & ~os(d)) !== 0
}

/**
 * Ile z całego przecięcia w poziomie robi tor, który wjeżdża tu w kierunku `into`, a wyjeżdża w kierunku `out`. Wjazd na
 * cudzą linię i zjazd z niej to po pół: razem przecinają ją tak samo jak krzyż, tylko rozciągnięty na kilka pól.
 */
export function przecina(view: TileView, layer: Szyny, x: number, y: number, into: Dir, out: Dir): number {
  const road = view.road(x, y)
  if (road && !(road & os(out))) return 1
  const [own, other] = naZiemi(view, layer, x, y)
  if (other) return 1
  const n = countDirs(own)
  if (n < 2) return 0
  return n > 3 ? 1 : (hasDir(own, opposite(into)) ? 0 : 0.5) + (hasDir(own, out) ? 0 : 0.5)
}

/**
 * Wiadukt z planu ułożony na mapie. Null, gdy ścieżka na tych polach skręca albo nie wychodzi poza obie rampy:
 * z rampy nie ma zjazdu w bok, więc bez toru po obu stronach nikt by po nim nie przejechał.
 */
export function naMape(path: readonly Point[], layer: Szyny, {type, at, n}: PlanWiaduktu, owner = 0): Wiadukt | null {
  const first = path[at]
  if (!first || at < 1 || n < 1 || at + n >= path.length) return null
  const dir = dirTo(path[at - 1]!.x, path[at - 1]!.y, first.x, first.y)
  if (dir === null) return null
  for (let i = at; i <= at + n; i++) if (dirTo(path[i - 1]!.x, path[i - 1]!.y, path[i]!.x, path[i]!.y) !== dir) return null
  return {id: 0, type, layer, x: first.x, y: first.y, dir, n, owner}
}

/** Czyja jest ziemia pod wiaduktem: `sprzedana` nie jest na sprzedaż, a `pod-torem` też nie, ale biegnie po niej tor */
export type Grunt = (x: number, y: number) => 'wolna' | 'sprzedana' | 'pod-torem'

const NIC: readonly number[] = []

/**
 * Długości wiaduktów, które zaczynają się polem za (x, y) w stronę `d` i od razu za rampą mają pierwszą przeszkodę.
 * Każdy kończy się tuż za kolejną: gdy następna leży za blisko na drugi wiadukt, zostaje jeden dłuższy. Rampa nie
 * stanie na cudzej ziemi, więc przęsło ją przeskakuje.
 */
export function skoki(view: TileView, layer: Szyny, x: number, y: number, d: Dir, type: WiaduktType, grunt?: Grunt): readonly number[] {
  const at = (i: number): [number, number] => [x + DX[d] * i, y + DY[d] * i]
  const zla = (i: number): boolean => rampaError(view, layer, ...at(i), d) !== null || (grunt !== undefined && grunt(...at(i)) !== 'wolna')
  const {rampa, max} = type
  // Na polu ze ściętym rogiem rampa nie stanie, więc przęsło zaczyna się już nad nim
  const trzeba = (i: number): boolean =>
    przeszkoda(view, layer, ...at(i), d) || (grunt !== undefined && grunt(...at(i)) !== 'wolna') || scina(view, ...at(i)) !== null
  if (!trzeba(rampa + 1)) return NIC
  for (let i = 1; i <= rampa; i++) if (zla(i)) return NIC
  const out: number[] = []
  for (let k = 1; k <= max; k++) {
    const i = rampa + k
    if (przesloError(view, layer, ...at(i), d) || grunt?.(...at(i)) === 'sprzedana') break
    if (!trzeba(i)) continue
    let free = 1
    while (free <= rampa && !zla(i + free)) free++
    if (free > rampa) out.push(i + rampa)
  }
  return out
}

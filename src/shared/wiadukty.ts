import {WIADUKTY, type WiaduktType, wiaduktType} from './catalog/wiadukty.ts'
import {rogZajety} from './drogi.ts'
import {countDirs, type Dir, dirsOf, dirTo, DX, DY, hasDir, inWorld, isDiagonal, opposite, type Point, SKOSY, tileKey} from './geo.ts'
import type {Szyny, TileView, TrackError} from './rail.ts'
import {tasmaZawadza} from './poleTasmy.ts'
import {isBuildable, isWater, Terrain} from './worldgen.ts'

/**
 * Droga nad drogą i tor nad torem. Wiadukt to prosta budowla: rampa, przęsło i druga rampa. Kupuje się go pustego, jak
 * most, a potem prowadzi po nim szyny, jezdnię albo chodnik. Jego szyny leżą w tej samej masce co szyny na ziemi, więc
 * na polu pod przęsłem bity wzdłuż osi wiaduktu znaczą górę, a wszystkie pozostałe dół. Kto wie, w którą stronę jedzie,
 * ten wie też, na którym jest poziomie. Jezdnia i chodnik to osobny węzeł, tak samo jak na estakadzie (`pokladWiaduktu`).
 */
export interface Wiadukt {
  id: number
  type: string
  /** Co po nim biegnie; null, dopóki stoi pusty */
  layer: Szyny | 'droga' | null
  /** Pierwsze pole pierwszej rampy */
  x: number
  y: number
  /** Wzdłuż boków pola, nigdy na skos */
  dir: Dir
  /** Pola razem z obiema rampami */
  n: number
  /** Do kogo należy wiadukt razem z tym, co po nim biegnie; to, co na dole, może mieć kogoś innego */
  owner: number
  /** Poziom gruntu pod pierwszym i ostatnim polem, gdy nie stoi na płaskim */
  z?: readonly [number, number]
}

/** Sam kształt, bez właściciela */
export type Rzut = Omit<Wiadukt, 'id' | 'owner'>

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

/** Czy po wiadukcie biegnie albo może pobiec tor tej warstwy: pusty czeka na pierwszy, wszystko jedno jaki */
export const przyjmie = (w: Pick<Wiadukt, 'layer'>, layer: string): boolean =>
  w.layer === layer || (w.layer === null && (layer === 'rail' || layer === 'tram'))

/** Czy pole zajmuje nasyp rampy. Tam, gdzie leży na niej jezdnia, wjeżdża się i wchodzi jak na każdą drogę. */
export const zastawia = (p: Pole, road: number): boolean => p?.rampa === true && !(p.w.layer === 'droga' && road !== 0)

/** Czy tor warstwy `layer`, który przebiega przez pole w kierunku `d`, biegnie górą */
export const gora = (p: Pole, layer: string, d: Dir): boolean => p !== undefined && przyjmie(p.w, layer) && wzdluz(p, d)

/** Szyny, które leżą na ziemi, bez tych na wiadukcie */
export const dol = (p: Pole, layer: string, mask: number): number => (p && przyjmie(p.w, layer) ? mask & ~os(p.w.dir) : mask)

/** Szyny tego poziomu, po którym jedzie się w kierunku `d` */
export const poziomu = (p: Pole, layer: string, mask: number, d: Dir): number =>
  !p || !przyjmie(p.w, layer) ? mask : wzdluz(p, d) ? mask & os(p.w.dir) : mask & ~os(p.w.dir)

/** Czy w stronę `d` zjeżdża się z wiaduktu na zwykły tor */
export const stopa = ({w, i}: PoleWiaduktu, layer: string, d: Dir): boolean =>
  przyjmie(w, layer) && ((i === 0 && d === opposite(w.dir)) || (i === w.n - 1 && d === w.dir))

// --- Wysokość ---

/** Podtorze na przęśle: tak wysoko jak jezdnia estakady (WYSOKO), więc zmieści się pod nim pociąg z drutem */
export const GORA = 1.26
/** Spód przęsła: tyle miejsca ma nad sobą pociąg, statek i ciężarówka */
export const SPOD = GORA - 0.14
/** Jaka część rampy to łagodne przejście na dole i tak samo na górze */
const LUK = 0.2

/** Wysokość podtorza `s` pól od początku wiaduktu. Na stoku oba końce zaczynają się od swojego gruntu. */
export function wysokosc(w: Pick<Wiadukt, 'type' | 'n' | 'z'>, s: number): number {
  const t = Math.min(1, Math.max(0, Math.min(s, w.n - s) / wiaduktType(w.type).rampa))
  const stromo = 1 / (1 - LUK)
  const part = t < LUK ? (stromo * t * t) / (2 * LUK) : t > 1 - LUK ? 1 - (stromo * (1 - t) ** 2) / (2 * LUK) : stromo * (t - LUK / 2)
  const grunt = w.z ? w.z[0] + (w.z[1] - w.z[0]) * Math.min(1, Math.max(0, s / w.n)) : 0
  return grunt + GORA * part
}

/** Wiadukt z poziomem gruntu pod oboma końcami, bo na wzgórzu rampa nie może zacząć się pod ziemią */
export function naGruncie<T extends Rzut>(view: Pick<TileView, 'stok'>, w: T): T {
  const [a, b] = [0, w.n - 1].map(i => Math.round((view.stok?.(w.x + DX[w.dir] * i, w.y + DY[w.dir] * i) ?? 0) * 100) / 100)
  return a || b ? {...w, z: [a!, b!]} : w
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
export function filary(view: Pick<TileView, 'kind' | 'road' | 'rail' | 'tram'>, w: Rzut): number[] {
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
    // Pod jezdnią na wiadukcie wysokości pilnuje jej węzeł
    if (!p || p.w.layer === null || p.w.layer === 'droga' || (layer !== null && p.w.layer !== layer)) return null
    if (Math.abs(Math.cos(angle) * DX[p.w.dir] + Math.sin(angle) * DY[p.w.dir]) < 0.93) return null
    return wysokosc(p.w, wzdluzWiaduktu(p.w, px, py))
  }
}

// --- Budowa ---

const prosto = (mask: number): boolean => countDirs(mask) === 2 && hasDir(mask, opposite(dirsOf(mask)[0]!))
/** Zwykły łuk, o pół kąta prostego. Oba jego końce leżą poza osią wiaduktu, więc z torem na górze nikt go nie pomyli. */
const lagodnie = (mask: number): boolean => {
  const [a, b] = dirsOf(mask)
  return countDirs(mask) === 2 && Math.abs(Math.abs(a! - b!) - 4) === 1
}
/** Czy tor o takiej masce zmieści się pod przęsłem: prosto, na skos, łukiem albo urwany w połowie, byle bez rozjazdu */
export const podPrzeslem = (mask: number): boolean => countDirs(mask) < 2 || prosto(mask) || lagodnie(mask)

/** To, co leży na polu na ziemi, w trzech warstwach */
function naZiemi(view: TileView, x: number, y: number): Record<Szyny | 'droga', number> {
  const p = view.wiadukt?.(x, y)
  return {rail: dol(p, 'rail', view.rail(x, y)), tram: dol(p, 'tram', view.tram(x, y)), droga: view.road(x, y)}
}
const WARSTWY = ['rail', 'tram', 'droga'] as const

/**
 * Rampa: proste, suche i puste pole. Własny prosty tor albo droga (`layer`) może już tu leżeć, bo to one się podniosą.
 */
function rampaError(view: TileView, layer: Wiadukt['layer'], x: number, y: number, d: Dir): TrackError | null {
  if (!inWorld(x, y)) return 'za-swiatem'
  const tu = naZiemi(view, x, y)
  if (view.blocked(x, y) || view.wiadukt?.(x, y) || view.przytorze?.(x, y) || tasmaZawadza(view, x, y, 'dom')) return 'rampa'
  if (WARSTWY.some(l => (l === layer ? tu[l] & ~os(d) : tu[l]))) return 'rampa'
  if (rogZajety(view, x, y)) return 'rog-drogi'
  if (!isBuildable(view.kind(x, y))) return 'rampa-teren'
  return view.podEstakada?.(x, y) ? 'nad-glowa' : (view.bezToru?.(x, y, true, d) ?? null)
}

/** Czy na tym polu leży coś, co musi zostać pod przęsłem */
export const zajeteNaRampe = (view: TileView, layer: Wiadukt['layer'], x: number, y: number, d: Dir): boolean =>
  rampaError(view, layer, x, y, d) !== null

/** Przęsło: pod spodem wszystko, co da się minąć w poprzek */
function przesloError(view: TileView, layer: Wiadukt['layer'], x: number, y: number, d: Dir): TrackError | null {
  if (!inWorld(x, y)) return 'za-swiatem'
  if (view.blocked(x, y) || view.przytorze?.(x, y)) return 'przeslo'
  if (view.podEstakada?.(x, y) || view.wiadukt?.(x, y) || view.bridge(x, y)) return 'nad-glowa'
  const kind = view.kind(x, y)
  if (kind === Terrain.OCEAN) return 'za-gleboko'
  if (!isWater(kind) && !isBuildable(kind)) return 'skala'
  const tu = naZiemi(view, x, y)
  if (WARSTWY.some(l => l !== layer && tu[l] & os(d))) return 'wzdluz-wiaduktu'
  // Tor, który dziś przecina ten drugi w poziomie, podniesie się w całości, ale zwrotnicy podnieść się nie da
  const own = layer ? tu[layer] : 0
  const [up, down] = [own & os(d), own & ~os(d)]
  if (up && down && !(up === os(d) && prosto(down))) return 'zwrotnica'
  if (!podPrzeslem(layer === 'rail' ? down : tu.rail) || !podPrzeslem(layer === 'tram' ? down : tu.tram)) return 'zwrotnica'
  return view.bezToru?.(x, y, true, d) ?? null
}

/** Tyle ziemia może wystawać ponad rampę: tor i jezdnia leżą na nasypie, który to chowa */
const STOK = 0.06
/** Tyle miejsca zostaje pod przęsłem, gdy nikt tamtędy nie jeździ */
const LUZ = 0.4
/** A tyle, gdy przechodzi tamtędy tor albo droga */
const SKRAJNIA = GORA - 0.12

/** Czy pod przęsłem na tym polu jest za mało miejsca na pociąg, bo wiadukt stoi na wzgórzu, a grunt podchodzi do góry */
export function ciasnoPod(view: Pick<TileView, 'stok'>, {w, i}: PoleWiaduktu, x: number, y: number): boolean {
  const grunt = view.stok?.(x, y) ?? 0
  return grunt > 0 && grunt > Math.min(wysokosc(w, i), wysokosc(w, i + 1)) - SKRAJNIA
}

/** Czy zbocze pod tym polem nie jest za strome na rampę albo za wysokie na przęsło */
function stokError(view: TileView, w: Rzut, i: number, {x, y}: Point): TrackError | null {
  const grunt = view.stok?.(x, y) ?? 0
  if (!grunt) return null
  const {rampa} = wiaduktType(w.type)
  const low = Math.min(wysokosc(w, i), wysokosc(w, i + 1))
  if (i < rampa || i >= w.n - rampa) return grunt > low + STOK ? 'stromo' : null
  const zajete = (view.rail(x, y) | view.tram(x, y) | view.road(x, y)) !== 0
  return grunt > low - (zajete ? SKRAJNIA : LUZ) ? 'za-nisko' : null
}

/** Dlaczego wiadukt nie stanie na swoim polu nr `i`; null, gdy to pole nie przeszkadza */
export function poleError(view: TileView, w: Rzut, i: number): TrackError | null {
  const {rampa} = wiaduktType(w.type)
  const q = {x: w.x + DX[w.dir] * i, y: w.y + DY[w.dir] * i}
  return (i < rampa || i >= w.n - rampa ? rampaError : przesloError)(view, w.layer, q.x, q.y, w.dir) ?? stokError(view, w, i, q)
}

/** Dlaczego wiadukt tu nie stanie i na którym jego polu to widać; null, gdy stanie */
export function wiaduktError(view: TileView, w: Rzut): {error: TrackError; i: number} | null {
  const type = WIADUKTY.get(w.type)
  if (!type || isDiagonal(w.dir) || w.n <= 2 * type.rampa) return {error: 'rampa', i: 0}
  if (w.n - 2 * type.rampa > type.max) return {error: 'za-dlugie', i: type.rampa + type.max}
  for (let i = 0; i < w.n; i++) {
    const error = poleError(view, w, i)
    if (error) return {error, i}
  }
  return null
}

/** Czy na tym polu jest coś, nad czym warto przejść górą. Ulica, którą biegnie tramwaj, to nie przeszkoda. */
function przeszkoda(view: TileView, layer: Szyny, x: number, y: number, d: Dir): boolean {
  const {[layer]: own, [layer === 'rail' ? 'tram' : 'rail']: other, droga} = naZiemi(view, x, y)
  if ((droga && !(droga & os(d))) || (isWater(view.kind(x, y)) && !view.bridge(x, y))) return true
  return other !== 0 || (own & ~os(d)) !== 0
}

/**
 * Ile z całego przecięcia w poziomie robi tor, który wjeżdża tu w kierunku `into`, a wyjeżdża w kierunku `out`. Wjazd na
 * cudzą linię i zjazd z niej to po pół: razem przecinają ją tak samo jak krzyż, tylko rozciągnięty na kilka pól.
 */
export function przecina(view: TileView, layer: Szyny, x: number, y: number, into: Dir, out: Dir): number {
  const {[layer]: own, [layer === 'rail' ? 'tram' : 'rail']: other, droga} = naZiemi(view, x, y)
  if (droga && !(droga & os(out))) return 1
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
/** Na takim stoku planista jeszcze próbuje; co do pola sprawdza dopiero `wiaduktError`, gdy zna już oba końce */
const LAGODNIE = 0.35

/**
 * Długości wiaduktów, które zaczynają się polem za (x, y) w stronę `d` i od razu za rampą mają pierwszą przeszkodę.
 * Każdy kończy się tuż za kolejną: gdy następna leży za blisko na drugi wiadukt, zostaje jeden dłuższy. Rampa nie
 * stanie na cudzej ziemi, więc przęsło ją przeskakuje.
 */
export function skoki(view: TileView, layer: Szyny, x: number, y: number, d: Dir, type: WiaduktType, grunt?: Grunt): readonly number[] {
  const at = (i: number): [number, number] => [x + DX[d] * i, y + DY[d] * i]
  const zla = (i: number): boolean =>
    rampaError(view, layer, ...at(i), d) !== null ||
    (view.stok?.(...at(i)) ?? 0) > LAGODNIE ||
    (grunt !== undefined && grunt(...at(i)) !== 'wolna')
  const {rampa, max} = type
  // Na polu ze ściętym rogiem rampa nie stanie, więc przęsło zaczyna się już nad nim
  const trzeba = (i: number): boolean =>
    przeszkoda(view, layer, ...at(i), d) || (grunt !== undefined && grunt(...at(i)) !== 'wolna') || rogZajety(view, ...at(i))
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

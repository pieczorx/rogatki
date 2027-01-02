import {
  CHUNK,
  CHUNK_TILES,
  type Dir,
  DIRS,
  dirsOf,
  DX,
  DY,
  opposite,
  PIETRO_TORU,
  type Point,
  stepLength,
  tileKey,
  tileOf
} from '../../shared/geo.ts'
import {MinHeap} from '../../shared/heap.ts'
import {miejscaPrzystanku, Nawigacja} from '../../shared/nawigacja.ts'
import {exits, type Layer, poSzynach, type Szyny} from '../../shared/rail.ts'
import type {World} from '../world.ts'
import {WIADUKT} from '../znaki.ts'
import {Dojazdy} from './dojazdy.ts'
import {type RouteRules, Rozjazdy} from './rozjazdy.ts'
import {NAJDALEJ, polaczone} from './torwodny.ts'

/** Etykiety pól jednego kawałka, na ziemi albo na wiaduktach */
type Etykiety = Int32Array

/**
 * Które tory są ze sobą połączone. Etykiety liczą się dopiero na pytanie, a dołożony tor tylko je rozszerza,
 * dlatego budowanie na końcu wielkiej sieci nie każe przeglądać jej od nowa. Kluczem jest `klucz` ze świata, więc tor
 * na wiadukcie i tor pod nim to dwa osobne miejsca.
 */
class Components {
  readonly #world: World
  readonly #layer: Szyny
  readonly #labels = new Map<number, Etykiety>()
  readonly #sizes = new Map<number, number>()
  /** Kiedy ostatnio zmienił się kawałek; każda zmiana na świecie ma inny numer */
  readonly #revs = new Map<number, number>()
  #rev = 0
  #next = 1
  /** Kolejne pytania dotyczą zwykle tego samego kawałka */
  #key = -1
  #here: Etykiety | undefined

  constructor(world: World, layer: Szyny) {
    this.#world = world
    this.#layer = layer
  }

  #etykiety(key: number): Etykiety | undefined {
    // Piętro wiaduktu ma osobną tablicę, bo prawie nigdzie go nie ma
    const cell = (((key >> 14) & 0x3fff) >> 5) * 512 + ((key & 0x3fff) >> 5) + (key & PIETRO_TORU ? PIETRO_TORU : 0)
    if (cell !== this.#key) {
      this.#key = cell
      this.#here = this.#labels.get(cell)
    }
    return this.#here
  }

  /** Numer kawałka, który nadal istnieje, albo zero */
  #label(key: number): number {
    const label = this.#etykiety(key)?.[miejsce(key)] ?? 0
    return this.#sizes.has(label) ? label : 0
  }

  #paint(key: number, label: number): void {
    let here = this.#etykiety(key)
    if (!here) this.#labels.set(this.#key, (here = this.#here = new Int32Array(CHUNK_TILES)))
    here[miejsce(key)] = label
  }

  /** Numer spójnego kawałka sieci albo 0, gdy na polu nie ma toru */
  of(x: number, y: number, d: Dir | null): number {
    if (!this.#world.mask(this.#layer, x, y, d)) return 0
    const key = this.#world.klucz(this.#layer, x, y, d)
    const label = this.#label(key)
    if (label) return label
    const fresh = this.#next++
    this.#sizes.set(fresh, this.#flood(key, fresh))
    this.#revs.set(fresh, ++this.#rev)
    return fresh
  }

  /** Zmienia się, gdy w tym kawałku sieci przybędzie albo ubędzie torów */
  rev(x: number, y: number, d: Dir | null): number {
    return this.#revs.get(this.of(x, y, d)) ?? 0
  }

  /** Te same tory, ale jeździ się po nich inaczej, na przykład doszedł drut */
  changed(tiles: readonly number[]): void {
    for (const label of new Set(tiles.map(key => this.#label(key)))) if (label) this.#revs.set(label, ++this.#rev)
  }

  #flood(from: number, label: number): number {
    const world = this.#world
    const layer = this.#layer
    const {znaki} = world
    const stack = [from]
    this.#paint(from, label)
    let size = 0
    while (stack.length) {
      const at = stack.pop()!
      const {x, y} = tileOf(at)
      size++
      const mask = world.mask(layer, x, y)
      const pietra = znaki.at(x, y) & WIADUKT
      for (const d of DIRS) {
        // Z jednego poziomu nie ma przejścia na drugi
        if (!(mask & (1 << d)) || (pietra && world.klucz(layer, x, y, d) !== at)) continue
        const key = world.klucz(layer, x + DX[d], y + DY[d], d)
        if (this.#etykiety(key)?.[miejsce(key)] === label) continue
        this.#paint(key, label)
        stack.push(key)
      }
    }
    return size
  }

  /** Po dołożeniu toru: scala kawałki, przemalowując mniejszy */
  joined(tiles: readonly number[]): void {
    const found = new Set<number>()
    for (const key of tiles) {
      const own = this.#label(key)
      if (own) found.add(own)
    }
    // Nowy tor niczego nie dotyka: policzy się na pierwsze pytanie
    if (!found.size) return
    const main = [...found].reduce((a, b) => (this.#sizes.get(b)! > this.#sizes.get(a)! ? b : a))
    let size = this.#sizes.get(main)!
    for (const label of found) if (label !== main) this.#drop(label)
    // Pole bez etykiety mogło już leżeć w kawałku, o który nikt dotąd nie pytał, więc maluje się go w całości
    for (const key of tiles) if (this.#label(key) !== main) size += this.#flood(key, main)
    this.#sizes.set(main, size)
    this.#revs.set(main, ++this.#rev)
  }

  #drop(label: number): void {
    this.#sizes.delete(label)
    this.#revs.delete(label)
  }

  /** Po rozebraniu toru: kawałek mógł się rozpaść, więc zapominamy jego etykietę */
  cut(tiles: readonly Point[]): void {
    for (const p of tiles) for (const key of [tileKey(p.x, p.y), tileKey(p.x, p.y) + PIETRO_TORU]) this.#drop(this.#label(key))
  }
}

const miejsce = (key: number): number => (key & 31) * CHUNK + ((key >> 14) & 31)
/** Przegląd okolicy nie musi sięgać dalej: i tak pokazuje najbliższe stacje, a serwer nie może przez niego przystanąć */
const MAX_SURVEY = 12_000
/** Tyle pól ogląda się między przerwami, gdy ktoś liczy na raty */
const PORCJA = 400
/** Skąd można ruszyć: pole, kierunek jazdy (null = w dowolną stronę) i pola do przejechania, zanim się tam dotrze */
export interface Start {
  x: number
  y: number
  heading: Dir | null
  far: number
}

export interface Przeglad {
  closed?: RouteRules['closed']
  /** Szuka pod prąd: skąd da się dojechać do startu */
  back?: boolean
  enough?: number
  most?: number
  /** Pyta przy każdym obejrzanym polu (klucz pola razy 8 plus kierunek), od najbliższych; true kończy szukanie */
  dosc?: (stan: number, cost: number) => boolean
}

export class Network {
  readonly #world: World
  readonly #parts: Record<Szyny, Components>
  readonly #rozjazdy: Record<Szyny, Rozjazdy>
  readonly #drogi: Dojazdy
  readonly #wody: Dojazdy
  /** Pola zmienione od ostatniego taktu: semafory liczą od nowa tylko swoje odcinki */
  readonly touched = new Set<number>()

  constructor(world: World) {
    this.#world = world
    this.#parts = {rail: new Components(world, 'rail'), tram: new Components(world, 'tram')}
    this.#rozjazdy = {rail: new Rozjazdy(world, 'rail'), tram: new Rozjazdy(world, 'tram')}
    const nawi = new Nawigacja(world)
    this.#drogi = new Dojazdy(world, 'bus', 200, (from, to, most) => {
      const pasy = world.mapa.ziemia(from.x, from.y)?.odcinki.filter(o => o.rodzaj !== 'tramwaj') ?? []
      return nawi.dojedzie(pasy, miejscaPrzystanku(world.mapa, to), most)
    })
    this.#wody = new Dojazdy(world, 'woda', NAJDALEJ, function* (from, to) {
      for (;;) {
        const jest = polaczone(world, from, to)
        if (jest !== null) return jest
        yield
      }
    })
  }

  /** `d` to kierunek jazdy przez pole: pod wiaduktem i na nim są dwie różne sieci */
  component(layer: Layer, x: number, y: number, d: Dir | null = null): number {
    return poSzynach(layer) ? this.#parts[layer].of(x, y, d) : this.#bezSzyn(layer).of(x, y)
  }

  /**
   * Po starcie serwera przystanki autobusowe dopiero się poznają, więc przez chwilę nie wiadomo, dokąd się nimi dojedzie.
   * Komu się spieszy, ten sprawdza je po jednym sam; false, gdy wszystkie już się znają.
   */
  poznajUlice(): boolean {
    return this.#drogi.liczy && this.#drogi.krok()
  }

  /** Po tym poznaje się, że w tym kawałku sieci można dojechać gdzie indziej niż przedtem */
  stamp(layer: Layer, x: number, y: number, d: Dir | null): string {
    return poSzynach(layer) ? String(this.rev(layer, x, y, d)) : this.#bezSzyn(layer).stamp(x, y)
  }

  /** To samo dla samych torów, bez napisów: pociąg pyta o to przy każdym odjeździe */
  rev(layer: Layer, x: number, y: number, d: Dir | null): number {
    return poSzynach(layer) ? this.#parts[layer].rev(x, y, d) : 0
  }

  /** Nad torem zawisł drut: elektryczne dojadą dalej. `bit` 2 to drut nad wiaduktem. */
  wired(tiles: readonly (Point & {bit: number})[]): void {
    this.#parts.rail.changed(tiles.map(q => tileKey(q.x, q.y) + (q.bit === 2 ? PIETRO_TORU : 0)))
  }

  /** Te same tory, ale przy tych polach stanął albo zniknął znak kierunku */
  inaczej(layer: Szyny, keys: readonly number[]): void {
    this.#parts[layer].changed(keys)
  }

  /** Przybył tor biegnący przez kolejne pola */
  joined(layer: Layer, path: readonly Point[]): void {
    if (!poSzynach(layer)) return this.#bezSzyn(layer).joined(path)
    this.#parts[layer].joined(this.#world.kluczeSciezki(layer, path))
    this.#touch(path)
  }

  cut(layer: Layer, tiles: readonly Point[]): void {
    if (!poSzynach(layer)) return this.#bezSzyn(layer).cut(tiles)
    this.#parts[layer].cut(tiles)
    this.#touch(tiles)
  }

  #bezSzyn(layer: 'bus' | 'woda'): Dojazdy {
    return layer === 'bus' ? this.#drogi : this.#wody
  }

  /** W każdym takcie po trochu: które przystanki autobusowe mają do siebie dojazd, a które przystanie dopłynięcie */
  step(ms: number): void {
    this.#drogi.step(ms)
    this.#wody.step(ms)
  }

  #touch(tiles: readonly Point[]): void {
    for (const p of tiles) this.touched.add(tileKey(p.x, p.y)).add(tileKey(p.x, p.y) + PIETRO_TORU)
  }

  /** Długość trasy, taka sama, jaką liczy `route` bez kar */
  costOf(route: readonly Dir[]): number {
    return route.reduce<number>((sum, d) => sum + stepLength(d), 0)
  }

  /**
   * Odległość po torach do osiągalnych pól, od najbliższych, według tych samych reguł co `route`. Kończy, gdy zna drogę
   * do `enough` pól z `wanted`; `whole` mówi, czy dalej nic już nie ma. `back` liczy w drugą stronę: skąd da się
   * dojechać do startu, także z zawracaniem na stacjach z `wanted` po drodze.
   */
  survey(
    layer: Layer,
    starts: readonly Start[],
    wanted: ReadonlySet<number>,
    electric: boolean,
    opcje: Przeglad = {}
  ): {far: Map<number, number>; whole: boolean; stany: ReadonlyMap<number, number>} {
    const praca = this.przeglad(layer, starts, wanted, electric, opcje)
    for (;;) {
      const krok = praca.next()
      if (krok.done) return krok.value
    }
  }

  /** To samo na raty: wielka sieć ma setki tysięcy pól, a świat nie może na nie czekać. `stany` to koszt wjazdu na pole w danym kierunku. */
  *przeglad(
    layer: Layer,
    starts: readonly Start[],
    wanted: ReadonlySet<number>,
    electric: boolean,
    {closed, back = false, enough = wanted.size, most = MAX_SURVEY, dosc}: Przeglad = {}
  ): Generator<void, {far: Map<number, number>; whole: boolean; stany: ReadonlyMap<number, number>}> {
    const far = new Map<number, number>()
    const best = new Map<number, number>()
    const heap = new MinHeap()
    let left = enough
    const reach = (key: number, cost: number): void => {
      if (far.has(key)) return
      far.set(key, cost)
      if (wanted.has(key)) left--
    }
    const step = (x: number, y: number, d: Dir, cost: number, wolno = false): void => {
      const nx = x + DX[d]
      const ny = y + DY[d]
      if (!wolno && (back ? this.#world.zakaz(layer, nx, ny, opposite(d)) : this.#world.zakaz(layer, x, y, d)) !== null) return
      // Drut jest potrzebny tam, dokąd się wjeżdża, a wstecz wjeżdża się na pole, od którego idzie szukanie
      if (electric && !(back ? this.#world.drut(layer, x, y, d) : this.#world.drut(layer, nx, ny, d))) return
      if (closed && (back ? closed(x, y, d) && !closed(nx, ny, d) : closed(nx, ny, d) && !closed(x, y, d))) return
      const s = tileKey(nx, ny) * 8 + d
      if (cost + stepLength(d) >= (best.get(s) ?? Infinity)) return
      best.set(s, cost + stepLength(d))
      heap.push(s, cost + stepLength(d))
    }
    for (const {x, y, heading, far: cost} of starts.toSorted((a, b) => a.far - b.far)) {
      reach(tileKey(x, y), cost)
      const mask = this.#world.mask(layer, x, y, heading)
      // Kto już stoi pod prąd znaku, musi z tego odcinka jakoś wyjechać
      const wolno = !back && this.#world.podZnak(layer, x, y, heading)
      for (const d of heading === null ? dirsOf(mask) : exits(mask, heading)) step(x, y, d, cost, wolno)
    }
    for (let visited = 0; heap.size && left > 0 && visited < most; visited++) {
      if (visited % PORCJA === PORCJA - 1) yield
      const s = heap.pop()
      const p = tileOf(Math.floor(s / 8))
      const d = (s % 8) as Dir
      const cost = best.get(s)!
      if (dosc?.(s, cost)) break
      reach(tileKey(p.x, p.y), cost)
      const mask = this.#world.mask(layer, p.x, p.y, d)
      for (const next of back && wanted.has(tileKey(p.x, p.y)) ? dirsOf(mask) : exits(mask, d)) step(p.x, p.y, next, cost)
    }
    return {far, whole: !heap.size || (left <= 0 && enough >= wanted.size), stany: best}
  }

  /**
   * Najkrótsza trasa po torach do pola docelowego, jako kolejne kierunki od pola startowego.
   * `heading` to kierunek jazdy; null = pociąg stoi i może ruszyć w dowolną stronę.
   */
  route(
    layer: Layer,
    from: {x: number; y: number},
    heading: Dir | null,
    to: {x: number; y: number},
    electric: boolean,
    rules?: RouteRules
  ): Dir[] | null {
    const found = this.search(layer, from, heading, to, electric, rules)
    return found === 'dalej' ? null : found
  }

  /** Ile pól torów obejrzały dotąd wszystkie szukania tras */
  get praca(): number {
    return this.#rozjazdy.rail.praca + this.#rozjazdy.tram.praca
  }

  /** Ile kosztuje trasa, którą przed chwilą znalazło `search`, razem z karami */
  koszt(layer: Szyny): number {
    return this.#rozjazdy[layer].koszt
  }

  /** To samo co `route`, ale nie szuka dróg droższych niż `most`: 'dalej' znaczy, że taka jeszcze może być */
  search(
    layer: Layer,
    from: Point,
    heading: Dir | null,
    to: Point,
    electric: boolean,
    rules: RouteRules = {},
    most = Infinity
  ): Dir[] | null | 'dalej' {
    if (from.x === to.x && from.y === to.y) return []
    // Autobus szuka drogi pasami, w nawigacja.ts, a prom wodą, w torwodny.ts
    if (!poSzynach(layer)) return null
    const mask = this.#world.mask(layer, from.x, from.y, heading)
    const starts = heading === null ? dirsOf(mask) : exits(mask, heading)
    const goal = this.component(layer, to.x, to.y)
    if (!starts.some(d => this.component(layer, from.x, from.y, heading ?? d) === goal)) return null
    return this.#rozjazdy[layer].szukaj(from, starts, to, electric, rules, most, this.#world.podZnak(layer, from.x, from.y, heading))
  }
}

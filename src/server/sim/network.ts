import {type Dir, dirsOf, DX, DY, opposite, PIETRO_TORU, type Point, stepLength, tileKey, tileOf, turnBetween} from '../../shared/geo.ts'
import {MinHeap} from '../../shared/heap.ts'
import {miejscaPrzystanku, Nawigacja} from '../../shared/nawigacja.ts'
import {exits, type Layer, poSzynach, type Szyny} from '../../shared/rail.ts'
import type {World} from '../world.ts'
import {semaforNa} from '../znaki.ts'
import {Dojazdy} from './dojazdy.ts'
import {NAJDALEJ, polaczone} from './torwodny.ts'

/**
 * Które tory są ze sobą połączone. Etykiety liczą się dopiero na pytanie, a dołożony tor tylko je rozszerza,
 * dlatego budowanie na końcu wielkiej sieci nie każe przeglądać jej od nowa. Kluczem jest `klucz` ze świata, więc tor
 * na wiadukcie i tor pod nim to dwa osobne miejsca.
 */
class Components {
  readonly #world: World
  readonly #layer: Szyny
  readonly #labels = new Map<number, number>()
  readonly #sizes = new Map<number, number>()
  /** Ile razy zmieniał się kawałek od ostatniego podziału */
  readonly #revs = new Map<number, number>()
  #next = 1

  constructor(world: World, layer: Szyny) {
    this.#world = world
    this.#layer = layer
  }

  /** Numer spójnego kawałka sieci albo 0, gdy na polu nie ma toru */
  of(x: number, y: number, d: Dir | null): number {
    if (!this.#world.mask(this.#layer, x, y, d)) return 0
    const key = this.#world.klucz(this.#layer, x, y, d)
    const label = this.#labels.get(key)
    if (label !== undefined && this.#sizes.has(label)) return label
    const fresh = this.#next++
    this.#sizes.set(fresh, this.#flood(key, fresh))
    return fresh
  }

  /** Zmienia się, gdy w tym kawałku sieci przybędzie albo ubędzie torów */
  stamp(x: number, y: number, d: Dir | null): string {
    const label = this.of(x, y, d)
    return `${label}:${this.#revs.get(label) ?? 0}`
  }

  /** Te same tory, ale jeździ się po nich inaczej, na przykład doszedł drut */
  changed(tiles: readonly number[]): void {
    for (const label of new Set(tiles.map(key => this.#labels.get(key))))
      if (label !== undefined && this.#sizes.has(label)) this.#revs.set(label, (this.#revs.get(label) ?? 0) + 1)
  }

  #flood(from: number, label: number): number {
    const world = this.#world
    const layer = this.#layer
    const stack = [from]
    this.#labels.set(from, label)
    let size = 0
    while (stack.length) {
      const at = stack.pop()!
      const p = tileOf(at)
      size++
      for (const d of dirsOf(world.mask(layer, p.x, p.y))) {
        // Z jednego poziomu nie ma przejścia na drugi
        if (world.klucz(layer, p.x, p.y, d) !== at) continue
        const key = world.klucz(layer, p.x + DX[d], p.y + DY[d], d)
        if (this.#labels.get(key) === label) continue
        this.#labels.set(key, label)
        stack.push(key)
      }
    }
    return size
  }

  /** Po dołożeniu toru: scala kawałki, przemalowując mniejszy */
  joined(tiles: readonly number[]): void {
    const live = (key: number): number | undefined => {
      const label = this.#labels.get(key)
      return label !== undefined && this.#sizes.has(label) ? label : undefined
    }
    const found = new Set<number>()
    for (const key of tiles) {
      const own = live(key)
      if (own) found.add(own)
    }
    // Nowy tor niczego nie dotyka: policzy się na pierwsze pytanie
    if (!found.size) return
    const main = [...found].reduce((a, b) => (this.#sizes.get(b)! > this.#sizes.get(a)! ? b : a))
    let size = this.#sizes.get(main)!
    for (const label of found) if (label !== main) this.#sizes.delete(label)
    // Pole bez etykiety mogło już leżeć w kawałku, o który nikt dotąd nie pytał, więc maluje się go w całości
    for (const key of tiles) if (this.#labels.get(key) !== main) size += this.#flood(key, main)
    this.#sizes.set(main, size)
    this.#revs.set(main, (this.#revs.get(main) ?? 0) + 1)
  }

  /** Po rozebraniu toru: kawałek mógł się rozpaść, więc zapominamy jego etykietę */
  cut(tiles: readonly {x: number; y: number}[]): void {
    for (const p of tiles)
      for (const key of [tileKey(p.x, p.y), tileKey(p.x, p.y) + PIETRO_TORU]) {
        const label = this.#labels.get(key)
        if (label === undefined) continue
        this.#sizes.delete(label)
        this.#revs.delete(label)
      }
  }
}

const MAX_VISITED = 400_000
/** Pętla bez ani jednego rozjazdu nie ma końca */
const MAX_RUN = 4096
/** Przegląd okolicy nie musi sięgać dalej: i tak pokazuje najbliższe stacje, a serwer nie może przez niego przystanąć */
const MAX_SURVEY = 12_000
/** O tyle pól dłuższą drogę warto wybrać, żeby nie jechać pod prąd semaforów */
const WRONG_WAY = 25

/** Co jeszcze wpływa na trasę oprócz odległości */
export interface RouteRules {
  /** Dodatkowy koszt pola o tym kluczu toru, na przykład gdy ktoś na nim stoi */
  extra?: (key: number) => number
  /** Pola, na które właściciel nie wpuszcza jadących w kierunku `d` */
  closed?: ((x: number, y: number, d: Dir | null) => boolean) | null
  /** Dopłata za jazdę w tę stronę: tramwaj trzyma się prawego toru */
  against?: (x: number, y: number, d: Dir) => number
}

/** Skąd można ruszyć: pole, kierunek jazdy (null = w dowolną stronę) i pola do przejechania, zanim się tam dotrze */
export interface Start {
  x: number
  y: number
  heading: Dir | null
  far: number
}

export class Network {
  readonly #world: World
  readonly #parts: Record<Szyny, Components>
  readonly #drogi: Dojazdy
  readonly #wody: Dojazdy
  /** Rośnie przy każdej zmianie torów. Po nim pociągi poznają, że trasa mogła się zmienić. */
  version = 1
  /** Pola zmienione od ostatniego taktu: semafory liczą od nowa tylko swoje odcinki */
  readonly touched = new Set<number>()

  constructor(world: World) {
    this.#world = world
    this.#parts = {rail: new Components(world, 'rail'), tram: new Components(world, 'tram')}
    const nawi = new Nawigacja(world)
    this.#drogi = new Dojazdy(world, 'bus', 200, (from, to, most) => {
      const cele = miejscaPrzystanku(world.mapa, to)
      const pasy = world.mapa.ziemia(from.x, from.y)?.odcinki.filter(o => o.rodzaj !== 'tramwaj') ?? []
      return pasy.some(o => nawi.trasa(o, 0, cele, Infinity, Infinity, most))
    })
    this.#wody = new Dojazdy(world, 'woda', NAJDALEJ, (from, to) => polaczone(world, from, to))
  }

  /** `d` to kierunek jazdy przez pole: pod wiaduktem i na nim są dwie różne sieci */
  component(layer: Layer, x: number, y: number, d: Dir | null = null): number {
    return poSzynach(layer) ? this.#parts[layer].of(x, y, d) : this.#bezSzyn(layer).of(x, y)
  }

  /** Po tym poznaje się, że w tym kawałku sieci można dojechać gdzie indziej niż przedtem */
  stamp(layer: Layer, x: number, y: number, d: Dir | null): string {
    return poSzynach(layer) ? this.#parts[layer].stamp(x, y, d) : this.#bezSzyn(layer).stamp(x, y)
  }

  /** Nad torem zawisł drut: elektryczne dojadą dalej. `bit` 2 to drut nad wiaduktem. */
  wired(tiles: readonly (Point & {bit: number})[]): void {
    this.#parts.rail.changed(tiles.map(q => tileKey(q.x, q.y) + (q.bit === 2 ? PIETRO_TORU : 0)))
    this.version++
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
    this.version++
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
    {
      closed,
      back = false,
      enough = wanted.size,
      most = MAX_SURVEY
    }: {closed?: RouteRules['closed']; back?: boolean; enough?: number; most?: number} = {}
  ): {far: Map<number, number>; whole: boolean} {
    const far = new Map<number, number>()
    const best = new Map<number, number>()
    const heap = new MinHeap()
    let left = enough
    const reach = (key: number, cost: number): void => {
      if (far.has(key)) return
      far.set(key, cost)
      if (wanted.has(key)) left--
    }
    const step = (x: number, y: number, d: Dir, cost: number): void => {
      const nx = x + DX[d]
      const ny = y + DY[d]
      if (electric && !this.#world.drut(layer, nx, ny, d)) return
      if (closed && (back ? closed(x, y, d) && !closed(nx, ny, d) : closed(nx, ny, d) && !closed(x, y, d))) return
      const s = tileKey(nx, ny) * 8 + d
      if (cost + stepLength(d) >= (best.get(s) ?? Infinity)) return
      best.set(s, cost + stepLength(d))
      heap.push(s, cost + stepLength(d))
    }
    for (const {x, y, heading, far: cost} of starts.toSorted((a, b) => a.far - b.far)) {
      reach(tileKey(x, y), cost)
      const mask = this.#world.mask(layer, x, y, heading)
      for (const d of heading === null ? dirsOf(mask) : exits(mask, heading)) step(x, y, d, cost)
    }
    for (let visited = 0; heap.size && left > 0 && visited < most; visited++) {
      const s = heap.pop()
      const p = tileOf(Math.floor(s / 8))
      const d = (s % 8) as Dir
      const cost = best.get(s)!
      reach(tileKey(p.x, p.y), cost)
      const mask = this.#world.mask(layer, p.x, p.y, d)
      for (const next of back && wanted.has(tileKey(p.x, p.y)) ? dirsOf(mask) : exits(mask, d)) step(p.x, p.y, next, cost)
    }
    return {far, whole: !heap.size || (left <= 0 && enough >= wanted.size)}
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

  /** To samo co `route`, ale nie szuka dróg droższych niż `most`: 'dalej' znaczy, że taka jeszcze może być */
  search(
    layer: Layer,
    from: {x: number; y: number},
    heading: Dir | null,
    to: {x: number; y: number},
    electric: boolean,
    {extra, closed, against}: RouteRules = {},
    most = Infinity
  ): Dir[] | null | 'dalej' {
    const {znaki} = this.#world
    if (from.x === to.x && from.y === to.y) return []
    const startMask = this.#world.mask(layer, from.x, from.y, heading)
    // Drogi nie mają swoich kawałków, więc tam pilnuje tylko `most`
    if (layer !== 'bus') {
      const goal = this.component(layer, to.x, to.y)
      if (!dirsOf(startMask).some(d => this.component(layer, from.x, from.y, heading ?? d) === goal)) return null
    }
    const best = new Map<number, number>()
    const back = new Map<number, {parent: number | null; d: Dir}>()
    const begun = new Map<number, number>()
    const heap = new MinHeap()
    const state = (x: number, y: number, d: Dir): number => tileKey(x, y) * 8 + d
    const guess = (x: number, y: number): number => {
      const dx = Math.abs(x - to.x)
      const dy = Math.abs(y - to.y)
      return Math.max(dx, dy) + 0.414 * Math.min(dx, dy)
    }
    /** Jedzie, dopóki tor nie daje wyboru: na zwykłej sieci rozjazd jest co kilkanaście pól, a kolejka liczy tylko rozjazdy */
    const run = (x: number, y: number, first: Dir, g: number, parent: number | null, bend: number): void => {
      let d = first
      for (let n = 0; n < MAX_RUN; n++) {
        const nx = x + DX[d]
        const ny = y + DY[d]
        if (electric && !this.#world.drut(layer, nx, ny, d)) return
        if (closed?.(nx, ny, d) && !closed(x, y, d)) return
        g += (d & 1 ? Math.SQRT2 : 1) + bend * 0.1
        if (extra) g += extra(this.#world.klucz(layer, nx, ny, d))
        if (against) g += against(nx, ny, d)
        if (znaki.at(nx, ny) & semaforNa(opposite(d)) && !(znaki.at(x, y) & semaforNa(d))) g += WRONG_WAY
        x = nx
        y = ny
        if (!n) {
          // Na rozjazd wjeżdża się z kilku stron, a dalej wszyscy jadą tym samym torem: wystarczy raz, najtaniej
          const start = state(x, y, d)
          if (g >= (begun.get(start) ?? Infinity)) return
          begun.set(start, g)
        }
        if (x === to.x && y === to.y) break
        const on = this.#world.mask(layer, x, y, d) & ~(1 << opposite(d))
        if (!on) return
        if (on & (on - 1)) break
        const next = (31 - Math.clz32(on)) as Dir
        bend = Math.abs(turnBetween(d, next))
        if (bend > 2) return
        d = next
      }
      const s = state(x, y, d)
      if (g >= (best.get(s) ?? Infinity)) return
      best.set(s, g)
      back.set(s, {parent, d: first})
      heap.push(s, g + guess(x, y))
    }
    for (const d of heading === null ? dirsOf(startMask) : exits(startMask, heading)) run(from.x, from.y, d, 0, null, 0)
    for (let visited = 0; heap.size && visited < MAX_VISITED; visited++) {
      const s = heap.pop()
      const p = tileOf(Math.floor(s / 8))
      const d = (s % 8) as Dir
      if (p.x === to.x && p.y === to.y) return this.#retrace(layer, from, s, back)
      const g = best.get(s)!
      if (g + guess(p.x, p.y) > most) return 'dalej'
      for (const next of exits(this.#world.mask(layer, p.x, p.y, d), d)) run(p.x, p.y, next, g, s, Math.abs(turnBetween(d, next)))
    }
    return null
  }

  /** Kierunki pole po polu z listy samych rozjazdów */
  #retrace(layer: Layer, from: {x: number; y: number}, goal: number, back: ReadonlyMap<number, {parent: number | null; d: Dir}>): Dir[] {
    const runs: Dir[][] = []
    for (let s: number | null = goal; s !== null;) {
      const {parent, d: first}: {parent: number | null; d: Dir} = back.get(s)!
      let {x, y} = parent === null ? from : tileOf(Math.floor(parent / 8))
      let d = first
      const run: Dir[] = []
      for (;;) {
        run.push(d)
        x += DX[d]
        y += DY[d]
        if (tileKey(x, y) * 8 + d === s) break
        d = exits(this.#world.mask(layer, x, y, d), d)[0]!
      }
      runs.push(run)
      s = parent
    }
    return runs.reverse().flat()
  }
}

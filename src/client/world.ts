import {shallowReactive} from 'vue'
import {PLOT, townRank} from '../shared/balance.ts'
import {buildingType} from '../shared/catalog/buildings.ts'
import {CHUNK, CHUNK_TILES, chunkAt, chunkKey, chunkOf, DX, DY, inWorld, tileIndex, tileKey, toChunk} from '../shared/geo.ts'
import {advance, type Motion} from '../shared/motion.ts'
import type {
  BuildingInfo,
  ChunkInfo,
  CrossingInfo,
  Effect,
  ObstacleInfo,
  PlayerInfo,
  StationInfo,
  TownInfo,
  TrainInfo
} from '../shared/protocol.ts'
import {VIEW} from '../shared/protocol.ts'
import type {TileView} from '../shared/rail.ts'
import {frozenAt, standable} from '../shared/seasons.ts'
import {type Deposit, isRock, isWater, Terrain, WorldGen} from '../shared/worldgen.ts'
import {serverNow} from './state.ts'

export interface ClientChunk {
  key: number
  cx: number
  cy: number
  kind: Uint8Array
  height: Float32Array
  rail: Uint8Array
  tram: Uint8Array
  road: Uint8Array
  wire: Uint8Array
  deposits: Deposit[]
}

export interface Walker {
  info: PlayerInfo
  /** Gdzie go rysujemy i dokąd zmierza */
  x: number
  y: number
  tx: number
  ty: number
  run: boolean
  moving: boolean
}

export interface RailTrain {
  id: number
  motion: Motion
  /** O ile pokazujemy pociąg za jego prawdziwym położeniem; maleje do zera, więc poprawki z serwera nie szarpią */
  lag: number
}

interface WorldEvents {
  chunk: (chunk: ClientChunk) => void
  'chunk-gone': (key: number) => void
  tiles: (tiles: {x: number; y: number}[]) => void
  plots: () => void
  building: (building: BuildingInfo) => void
  'building-gone': (building: BuildingInfo) => void
  station: (station: StationInfo) => void
  'station-gone': (station: StationInfo) => void
  crossing: (crossing: CrossingInfo) => void
  'crossing-gone': (x: number, y: number) => void
  obstacle: (obstacle: ObstacleInfo) => void
  'obstacle-gone': (x: number, y: number) => void
  train: (train: TrainInfo) => void
  'train-gone': (id: number) => void
  player: (player: Walker) => void
  'player-gone': (id: number) => void
  effect: (effect: Effect) => void
  /** Serwer postawił gracza gdzie indziej, niż pokazuje klient */
  moved: (x: number, y: number) => void
}

/** To, co klient wie o świecie. Teren liczy sam z ziarna, a resztę dostaje z serwera dla okolicy 5×5 kawałków. */
export class ClientWorld implements TileView {
  gen = new WorldGen(1)
  readonly chunks = new Map<number, ClientChunk>()
  /** Mapy reaktywne: panele Vue czytają je wprost */
  readonly towns = shallowReactive(new Map<number, TownInfo>())
  readonly stations = shallowReactive(new Map<number, StationInfo>())
  readonly trains = shallowReactive(new Map<number, TrainInfo>())
  readonly buildings = new Map<number, BuildingInfo>()
  readonly crossings = shallowReactive(new Map<number, CrossingInfo>())
  readonly obstacles = new Map<number, ObstacleInfo>()
  readonly players = new Map<number, Walker>()
  readonly moving = new Map<number, RailTrain>()
  /** Działka -> miasto */
  readonly plots = new Map<number, number>()
  readonly explored = new Set<number>()
  readonly #occupied = new Set<number>()
  readonly #deposits = new Map<number, Deposit>()
  readonly #listeners: {[K in keyof WorldEvents]?: Set<WorldEvents[K]>} = {}

  on<K extends keyof WorldEvents>(name: K, run: WorldEvents[K]): () => void {
    const set = (this.#listeners[name] ??= new Set() as never) as Set<WorldEvents[K]>
    set.add(run)
    return () => set.delete(run)
  }

  emit<K extends keyof WorldEvents>(name: K, ...args: Parameters<WorldEvents[K]>): void {
    for (const run of this.#listeners[name] ?? []) {
      try {
        ;(run as (...a: Parameters<WorldEvents[K]>) => void)(...args)
      } catch (error) {
        // Jeden zepsuty słuchacz nie może zabrać zdarzenia pozostałym
        console.error(`[świat] ${name}`, error)
      }
    }
  }

  /** Nowe połączenie zaczyna od czystej kartki: serwer przyśle okolicę od nowa */
  reset(seed: number): void {
    if (this.gen.seed !== seed) this.gen = new WorldGen(seed)
    for (const key of this.chunks.keys()) this.#drop(key)
    for (const id of this.players.keys()) this.removePlayer(id)
    for (const id of this.trains.keys()) this.removeTrain(id)
    this.towns.clear()
    this.plots.clear()
    this.explored.clear()
  }

  // --- Kawałki ---

  addChunk(info: ChunkInfo): void {
    const {cx, cy} = info
    const key = chunkKey(cx, cy)
    if (this.chunks.has(key)) this.#drop(key)
    const {kind, height} = this.gen.chunk(cx, cy)
    const empty = (): Uint8Array => new Uint8Array(CHUNK_TILES)
    // Kopia, bo bajty z sieci są widokiem na bufor całej wiadomości
    const layer = (data: Uint8Array | null): Uint8Array => (data ? new Uint8Array(data) : empty())
    const chunk: ClientChunk = {
      key,
      cx,
      cy,
      kind,
      height,
      rail: layer(info.rail),
      tram: layer(info.tram),
      road: layer(info.road),
      wire: layer(info.wire),
      deposits: this.gen.depositsIn(cx * CHUNK, cy * CHUNK, cx * CHUNK + CHUNK - 1, cy * CHUNK + CHUNK - 1)
    }
    this.chunks.set(key, chunk)
    for (const d of this.gen.depositsIn(cx * CHUNK - 1, cy * CHUNK - 1, cx * CHUNK + CHUNK, cy * CHUNK + CHUNK)) {
      for (const [dx, dy] of [
        [0, 0],
        [1, 0],
        [0, 1],
        [1, 1]
      ] as const) {
        this.#deposits.set(tileKey(d.x + dx, d.y + dy), d)
      }
    }
    for (const [plot, town] of info.plots) this.plots.set(plot, town)
    for (const b of info.buildings) this.#keepBuilding(b)
    for (const s of info.stations) this.#keepStation(s)
    for (const c of info.crossings) this.crossings.set(tileKey(c.x, c.y), c)
    for (const o of info.obstacles) this.obstacles.set(tileKey(o.x, o.y), o)
    this.emit('chunk', chunk)
    for (const s of info.stations) this.emit('station', s)
    for (const c of info.crossings) this.emit('crossing', c)
    for (const o of info.obstacles) this.emit('obstacle', o)
    this.putTrains(info.trains)
    this.putPlayers(info.players)
  }

  /** Wyrzuca kawałki, których serwer już nie odświeża */
  forgetFar(x: number, y: number): void {
    const cx = toChunk(x)
    const cy = toChunk(y)
    const far = (px: number, py: number): boolean => Math.abs(toChunk(px) - cx) > VIEW || Math.abs(toChunk(py) - cy) > VIEW
    for (const c of this.chunks.values()) if (Math.abs(c.cx - cx) > VIEW || Math.abs(c.cy - cy) > VIEW) this.#drop(c.key)
    for (const w of this.players.values()) if (far(w.tx, w.ty)) this.removePlayer(w.info.id)
    for (const t of this.moving.values()) {
      const {x: hx, y: hy} = headOf(t.motion)
      if (far(hx, hy)) this.removeTrain(t.id)
    }
  }

  #drop(key: number): void {
    const inside = (x: number, y: number): boolean => chunkAt(x, y) === key
    this.chunks.delete(key)
    for (const b of this.buildings.values()) if (inside(b.x, b.y)) this.#loseBuilding(b)
    for (const s of this.stations.values()) {
      if (!inside(s.x, s.y)) continue
      this.#loseStation(s)
      this.emit('station-gone', s)
    }
    for (const c of this.crossings.values()) {
      if (!inside(c.x, c.y)) continue
      this.crossings.delete(tileKey(c.x, c.y))
      this.emit('crossing-gone', c.x, c.y)
    }
    for (const o of this.obstacles.values()) {
      if (!inside(o.x, o.y)) continue
      this.obstacles.delete(tileKey(o.x, o.y))
      this.emit('obstacle-gone', o.x, o.y)
    }
    this.emit('chunk-gone', key)
  }

  setTiles(flat: number[]): void {
    const tiles: {x: number; y: number}[] = []
    for (let i = 0; i < flat.length; i += 6) {
      const x = flat[i]!
      const y = flat[i + 1]!
      const c = this.chunks.get(chunkAt(x, y))
      if (!c) continue
      const at = tileIndex(x, y)
      c.rail[at] = flat[i + 2]!
      c.tram[at] = flat[i + 3]!
      c.road[at] = flat[i + 4]!
      c.wire[at] = flat[i + 5]!
      tiles.push({x, y})
    }
    this.emit('tiles', tiles)
  }

  setPlots(plots: [number, number][]): void {
    for (const [plot, town] of plots) {
      if (town) this.plots.set(plot, town)
      else this.plots.delete(plot)
    }
    this.emit('plots')
  }

  // --- Pola ---

  #tile(x: number, y: number): ClientChunk | undefined {
    return this.chunks.get(chunkAt(x, y))
  }

  kind(x: number, y: number): Terrain {
    if (!inWorld(x, y)) return Terrain.OCEAN
    const c = this.#tile(x, y)
    return c ? (c.kind[tileIndex(x, y)] as Terrain) : this.gen.kind(x, y)
  }

  rail(x: number, y: number): number {
    return this.#tile(x, y)?.rail[tileIndex(x, y)] ?? 0
  }

  tram(x: number, y: number): number {
    return this.#tile(x, y)?.tram[tileIndex(x, y)] ?? 0
  }

  road(x: number, y: number): number {
    return this.#tile(x, y)?.road[tileIndex(x, y)] ?? 0
  }

  wire(x: number, y: number): number {
    return this.#tile(x, y)?.wire[tileIndex(x, y)] ?? 0
  }

  blocked(x: number, y: number): boolean {
    const key = tileKey(x, y)
    return this.#occupied.has(key) || this.#deposits.has(key)
  }

  occupied(x: number, y: number): boolean {
    return this.#occupied.has(tileKey(x, y))
  }

  deposit(x: number, y: number): Deposit | undefined {
    return this.#deposits.get(tileKey(x, y))
  }

  /** Wysokość narożnika siatki */
  corner(x: number, y: number): number {
    const c = this.#tile(x, y)
    if (!c) return 0
    return c.height[(y - c.cy * CHUNK) * (CHUNK + 1) + x - c.cx * CHUNK]!
  }

  /** Wysokość gruntu w dowolnym punkcie; na moście i w tunelu poziom toru */
  ground(px: number, py: number): number {
    const x = Math.floor(px)
    const y = Math.floor(py)
    const kind = this.kind(x, y)
    if (isWater(kind)) return this.rail(x, y) || this.tram(x, y) || this.road(x, y) ? 0.14 : -0.25
    if (isRock(kind) && (this.rail(x, y) || this.tram(x, y))) return 0.7
    const u = px - x
    const v = py - y
    const top = this.corner(x, y) * (1 - u) + this.corner(x + 1, y) * u
    const bottom = this.corner(x, y + 1) * (1 - u) + this.corner(x + 1, y + 1) * u
    return Math.max(0, top * (1 - v) + bottom * v)
  }

  /** Czy ludek może tu stanąć */
  walkable(px: number, py: number): boolean {
    const x = Math.floor(px)
    const y = Math.floor(py)
    if (!inWorld(x, y) || !this.#tile(x, y)) return false
    const track = this.rail(x, y) | this.tram(x, y)
    const road = this.road(x, y)
    const kind = this.kind(x, y)
    // Dom omija się bokiem, ale tor i droga są wolne nawet pod przystankiem
    if (this.#occupied.has(tileKey(x, y)) && !isWater(kind) && !isRock(kind)) return false
    return standable(kind, track, road, frozenAt(serverNow()))
  }

  townAt(x: number, y: number): TownInfo | undefined {
    return this.towns.get(this.plots.get(tileKey(Math.floor(x / PLOT), Math.floor(y / PLOT))) ?? -1)
  }

  // --- Rzeczy ---

  #keepBuilding(b: BuildingInfo): void {
    this.buildings.set(b.id, b)
    this.#mark(b, true)
  }

  #mark(b: BuildingInfo, on: boolean): void {
    const {size} = buildingType(b.type)
    for (let dx = 0; dx < size; dx++) {
      for (let dy = 0; dy < size; dy++) {
        const key = tileKey(b.x + dx, b.y + dy)
        if (on) this.#occupied.add(key)
        else this.#occupied.delete(key)
      }
    }
  }

  #loseBuilding(b: BuildingInfo): void {
    this.buildings.delete(b.id)
    this.#mark(b, false)
  }

  putBuilding(b: BuildingInfo): void {
    this.#keepBuilding(b)
    this.emit('building', b)
  }

  removeBuilding(id: number): void {
    const b = this.buildings.get(id)
    if (!b) return
    this.#loseBuilding(b)
    this.emit('building-gone', b)
  }

  #keepStation(s: StationInfo): void {
    this.stations.set(s.id, s)
    this.#occupied.add(tileKey(s.x + DX[s.side], s.y + DY[s.side]))
  }

  #loseStation(s: StationInfo): void {
    this.stations.delete(s.id)
    this.#occupied.delete(tileKey(s.x + DX[s.side], s.y + DY[s.side]))
  }

  putStation(s: StationInfo): void {
    this.#keepStation(s)
    this.emit('station', s)
  }

  removeStation(id: number): void {
    const s = this.stations.get(id)
    if (!s) return
    this.#loseStation(s)
    this.emit('station-gone', s)
  }

  putCrossing(c: CrossingInfo): void {
    this.crossings.set(tileKey(c.x, c.y), c)
    this.emit('crossing', c)
  }

  removeCrossing(x: number, y: number): void {
    this.crossings.delete(tileKey(x, y))
    this.emit('crossing-gone', x, y)
  }

  putObstacle(o: ObstacleInfo): void {
    this.obstacles.set(tileKey(o.x, o.y), o)
    this.emit('obstacle', o)
  }

  removeObstacle(x: number, y: number): void {
    if (this.obstacles.delete(tileKey(x, y))) this.emit('obstacle-gone', x, y)
  }

  putTowns(towns: TownInfo[]): void {
    let promoted = false
    for (const t of towns) {
      const before = this.towns.get(t.id)
      if (before && townRank(before.population) !== townRank(t.population)) promoted = true
      this.towns.set(t.id, t)
    }
    // Z rangą zmienia się wygląd ulic
    if (promoted) this.emit('plots')
  }

  // --- Pociągi i ludzie ---

  putTrains(trains: TrainInfo[]): void {
    for (const t of trains) {
      this.trains.set(t.id, t)
      this.emit('train', t)
    }
  }

  removeTrain(id: number): void {
    this.trains.delete(id)
    this.moving.delete(id)
    this.emit('train-gone', id)
  }

  putPlayers(players: PlayerInfo[]): void {
    for (const info of players) {
      const known = this.players.get(info.id)
      const w: Walker = known ?? {info, x: info.x, y: info.y, tx: info.x, ty: info.y, run: false, moving: false}
      w.info = info
      if (Math.hypot(info.x - w.x, info.y - w.y) > 6 || info.riding !== null) {
        w.x = info.x
        w.y = info.y
      }
      w.tx = info.x
      w.ty = info.y
      this.players.set(info.id, w)
      this.emit('player', w)
    }
  }

  removePlayer(id: number): void {
    if (this.players.delete(id)) this.emit('player-gone', id)
  }

  /** Toczy wszystkie pociągi tym samym kodem, którym liczy je serwer */
  step(dt: number): void {
    for (const t of this.moving.values()) {
      if (t.motion.v > 0 || t.motion.target > 0) advance(t.motion, dt)
      t.lag *= Math.exp(-dt * 5)
    }
  }
}

const headOf = (m: Motion): {x: number; y: number} => {
  let {x, y} = m
  for (let i = 0; i < m.seg; i++) {
    x += DX[m.dirs[i]!]
    y += DY[m.dirs[i]!]
  }
  return {x, y}
}

export const chunkCenter = (key: number): {x: number; y: number} => {
  const c = chunkOf(key)
  return {x: c.x * CHUNK + CHUNK / 2, y: c.y * CHUNK + CHUNK / 2}
}

export const world = new ClientWorld()

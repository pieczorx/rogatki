import {PLOT, STATION_TOWN_REACH} from '../shared/balance.ts'
import {type BuildingType, buildingType} from '../shared/catalog/buildings.ts'
import {
  bit,
  chunkAt,
  chunkKey,
  CHUNK,
  CHUNK_TILES,
  chunkOf,
  type Dir,
  DX,
  DY,
  opposite,
  tileIndex,
  tileKey,
  tileOf,
  toChunk
} from '../shared/geo.ts'
import type {Layer, TileView} from '../shared/rail.ts'
import {type Deposit, type Terrain, type Village, VILLAGE_REACH, WorldGen} from '../shared/worldgen.ts'
import type {Changes, Kind, Store} from './store.ts'
import {type Building, type Crossing, freshHobby, type Obstacle, type Player, type Station, type Town, type Train} from './types.ts'

type LayerName = 'rail' | 'tram' | 'road' | 'wire'
const LAYERS: readonly LayerName[] = ['rail', 'tram', 'road', 'wire']

export interface Chunk {
  key: number
  cx: number
  cy: number
  kind: Uint8Array
  rail: Uint8Array | null
  tram: Uint8Array | null
  road: Uint8Array | null
  wire: Uint8Array | null
  /** Kto położył tor na polu; kolej i tramwaj na jednym polu mają wspólnego właściciela */
  owner: Uint32Array | null
}

/** Rzeczy pogrupowane według kawałka, na którym stoją */
class Grid {
  readonly #cells = new Map<number, Set<number>>()

  add(x: number, y: number, id: number): void {
    const key = chunkAt(x, y)
    const cell = this.#cells.get(key)
    if (cell) cell.add(id)
    else this.#cells.set(key, new Set([id]))
  }

  remove(x: number, y: number, id: number): void {
    this.#cells.get(chunkAt(x, y))?.delete(id)
  }

  in(key: number): Iterable<number> {
    return this.#cells.get(key) ?? []
  }

  /** Wszystko z kawałków, których dotyka kwadrat o podanym promieniu */
  *near(x: number, y: number, radius: number): Generator<number> {
    for (let cx = toChunk(x - radius); cx <= toChunk(x + radius); cx++) {
      for (let cy = toChunk(y - radius); cy <= toChunk(y + radius); cy++) yield* this.in(chunkKey(cx, cy))
    }
  }
}

const packChunk = (c: Chunk): Uint8Array => {
  let flags = 0
  const parts: Uint8Array[] = []
  LAYERS.forEach((name, i) => {
    const layer = c[name]
    if (!layer) return
    flags |= 1 << i
    parts.push(layer)
  })
  if (c.owner) {
    flags |= 1 << LAYERS.length
    parts.push(new Uint8Array(c.owner.buffer, c.owner.byteOffset, c.owner.byteLength))
  }
  const out = new Uint8Array(1 + parts.reduce((sum, p) => sum + p.length, 0))
  out[0] = flags
  let at = 1
  for (const p of parts) {
    out.set(p, at)
    at += p.length
  }
  return out
}

const unpackChunk = (c: Chunk, data: Uint8Array): void => {
  let at = 1
  LAYERS.forEach((name, i) => {
    c[name] = data[0]! & (1 << i) ? data.slice(at, (at += CHUNK_TILES)) : null
  })
  // slice, bo tablica 32-bitowa musi zaczynać się na granicy czterech bajtów
  if (data[0]! & (1 << LAYERS.length)) c.owner = new Uint32Array(data.slice(at, at + CHUNK_TILES * 4).buffer)
}

/** Cały stan gry w pamięci. Pilnuje spójności indeksów i tego, co trzeba dopisać do bazy, ale nie zna zasad gry. */
export class World implements TileView {
  readonly gen: WorldGen
  readonly store: Store
  readonly players = new Map<number, Player>()
  readonly towns = new Map<number, Town>()
  readonly buildings = new Map<number, Building>()
  readonly stations = new Map<number, Station>()
  readonly trains = new Map<number, Train>()
  readonly crossings = new Map<number, Crossing>()
  readonly obstacles = new Map<number, Obstacle>()

  readonly buildingGrid = new Grid()
  readonly stationGrid = new Grid()
  readonly crossingGrid = new Grid()
  readonly townGrid = new Grid()
  readonly townBuildings = new Map<number, Set<number>>()
  readonly plots = new Map<number, number>()
  /** Pole zajęte przez budynek albo dworzec -> id; stacje mają numery ujemne */
  readonly occupied = new Map<number, number>()
  readonly deposits = new Map<number, Deposit>()
  /** Pole toru przy peronie -> stacja */
  readonly stationAt = new Map<number, number>()
  readonly playersByKey = new Map<string, number>()
  /** Fabryki i kopalnie, żeby co sekundę nie przeglądać wszystkich domów */
  readonly industry = new Set<number>()
  /** Policzone sumy budynków miasta; kasowane po każdej zmianie zabudowy */
  readonly townSums = new Map<number, {housing: number; jobs: number; mood: number}>()

  readonly #chunks = new Map<number, Chunk>()
  readonly #sites = new Set<number>()
  readonly #dirtyChunks = new Set<Chunk>()
  readonly #dirty = new Map<Kind, Map<number, object>>()
  readonly #removed = new Map<Kind, Set<number>>()
  #meta: Record<string, string> = {}
  #nextId: number
  #last: Chunk | null = null
  /** Miasto, przy którym pojawiają się nowe osoby */
  spawnTown: number | null

  constructor(store: Store, seed = 2026) {
    this.store = store
    const saved = store.meta('ziarno')
    this.gen = new WorldGen(saved === null ? seed : Number(saved))
    if (saved === null) this.#meta.ziarno = String(seed)
    this.#nextId = Number(store.meta('id') ?? 1)
    const spawn = store.meta('start')
    this.spawnTown = spawn ? Number(spawn) : null

    for (const saved of store.all<Player>('gracz')) {
      const p = {...saved, ...freshHobby(), ...saved}
      // Kto był w pociągu, gdy serwer padł, wraca na nogi obok niego
      p.riding = null
      this.players.set(p.id, p)
      this.playersByKey.set(p.key, p.id)
    }
    for (const t of store.all<Town>('miasto')) this.#indexTown(t)
    for (const b of store.all<Building>('budynek')) this.#indexBuilding(b)
    for (const s of store.all<Station>('stacja')) this.#indexStation(s)
    for (const c of store.all<Crossing>('przejazd')) this.#indexCrossing(c)
    for (const t of store.all<Train>('pociag')) {
      if (t.driver?.kind === 'gracz') t.driver = null
      this.trains.set(t.id, t)
    }
  }

  newId(): number {
    const id = this.#nextId++
    this.#meta.id = String(this.#nextId)
    return id
  }

  /** Drobna notatka świata, na przykład tablica rekordów */
  noted<T>(name: string, fallback: T): T {
    const text = this.#meta[name] ?? this.store.meta(name)
    return text === null || text === undefined ? fallback : (JSON.parse(text) as T)
  }

  note(name: string, value: unknown): void {
    this.#meta[name] = JSON.stringify(value)
  }

  setSpawn(town: Town): void {
    this.spawnTown = town.id
    this.#meta.start = String(town.id)
  }

  // --- Zapis ---

  touch(kind: Kind, thing: {id: number}): void {
    this.#touch(kind, thing.id, thing)
  }

  #touch(kind: Kind, id: number, thing: object): void {
    const map = this.#dirty.get(kind)
    if (map) map.set(id, thing)
    else this.#dirty.set(kind, new Map([[id, thing]]))
  }

  #forget(kind: Kind, id: number): void {
    this.#dirty.get(kind)?.delete(id)
    const set = this.#removed.get(kind)
    if (set) set.add(id)
    else this.#removed.set(kind, new Set([id]))
  }

  get unsaved(): number {
    let n = this.#dirtyChunks.size + Object.keys(this.#meta).length
    for (const m of this.#dirty.values()) n += m.size
    for (const s of this.#removed.values()) n += s.size
    return n
  }

  save(): void {
    if (!this.unsaved) return
    const changes: Changes = {
      meta: this.#meta,
      chunks: new Map([...this.#dirtyChunks].map(c => [c.key, packChunk(c)])),
      put: this.#dirty,
      remove: this.#removed
    }
    this.store.save(changes)
    // Dopiero po udanym zapisie, żeby błąd dysku nie zgubił zmian
    this.#meta = {}
    this.#dirtyChunks.clear()
    this.#dirty.clear()
    this.#removed.clear()
  }

  // --- Kawałki ---

  chunk(cx: number, cy: number): Chunk {
    const key = chunkKey(cx, cy)
    const known = this.#chunks.get(key)
    if (known) return known
    const c: Chunk = {key, cx, cy, kind: this.gen.chunk(cx, cy).kind, rail: null, tram: null, road: null, wire: null, owner: null}
    this.#chunks.set(key, c)
    const saved = this.store.chunk(key)
    if (saved) unpackChunk(c, saved)
    else c.road = this.gen.roads(cx, cy)
    const x0 = cx * CHUNK
    const y0 = cy * CHUNK
    for (const d of this.gen.depositsIn(x0 - 1, y0 - 1, x0 + CHUNK, y0 + CHUNK)) {
      for (const [dx, dy] of [
        [0, 0],
        [1, 0],
        [0, 1],
        [1, 1]
      ] as const) {
        this.deposits.set(tileKey(d.x + dx, d.y + dy), d)
      }
    }
    const reach = VILLAGE_REACH + 1
    for (const v of this.gen.villagesIn(x0 - reach, y0 - reach, x0 + CHUNK + reach, y0 + CHUNK + reach)) this.#settle(v)
    return c
  }

  #tile(x: number, y: number): Chunk {
    const last = this.#last
    const cx = toChunk(x)
    const cy = toChunk(y)
    if (last && last.cx === cx && last.cy === cy) return last
    return (this.#last = this.chunk(cx, cy))
  }

  kind(x: number, y: number): Terrain {
    return this.#tile(x, y).kind[tileIndex(x, y)] as Terrain
  }

  rail(x: number, y: number): number {
    return this.#tile(x, y).rail?.[tileIndex(x, y)] ?? 0
  }

  tram(x: number, y: number): number {
    return this.#tile(x, y).tram?.[tileIndex(x, y)] ?? 0
  }

  road(x: number, y: number): number {
    return this.#tile(x, y).road?.[tileIndex(x, y)] ?? 0
  }

  wire(x: number, y: number): number {
    return this.#tile(x, y).wire?.[tileIndex(x, y)] ?? 0
  }

  mask(layer: Layer, x: number, y: number): number {
    return layer === 'rail' ? this.rail(x, y) : this.tram(x, y)
  }

  blocked(x: number, y: number): boolean {
    const key = tileKey(x, y)
    // Najpierw kawałek: złoża i wsie pojawiają się dopiero z nim
    this.#tile(x, y)
    return this.occupied.has(key) || this.deposits.has(key)
  }

  trackOwner(x: number, y: number): number {
    return this.#tile(x, y).owner?.[tileIndex(x, y)] ?? 0
  }

  setTile(name: LayerName, x: number, y: number, value: number): void {
    const c = this.#tile(x, y)
    const layer = (c[name] ??= new Uint8Array(CHUNK_TILES))
    layer[tileIndex(x, y)] = value
    this.#dirtyChunks.add(c)
  }

  setTrackOwner(x: number, y: number, owner: number): void {
    const c = this.#tile(x, y)
    c.owner ??= new Uint32Array(CHUNK_TILES)
    c.owner[tileIndex(x, y)] = owner
    this.#dirtyChunks.add(c)
  }

  /** Łączy pole z sąsiadem w obie strony */
  link(name: 'rail' | 'tram' | 'road', x: number, y: number, d: Dir): void {
    const nx = x + DX[d]
    const ny = y + DY[d]
    const read = name === 'rail' ? this.rail : name === 'tram' ? this.tram : this.road
    this.setTile(name, x, y, read.call(this, x, y) | bit(d))
    this.setTile(name, nx, ny, read.call(this, nx, ny) | bit(opposite(d)))
  }

  /** Sześć liczb na pole, tak jak w wiadomości „pola” */
  tileRecord(x: number, y: number): [number, number, number, number, number, number] {
    return [x, y, this.rail(x, y), this.tram(x, y), this.road(x, y), this.wire(x, y)]
  }

  // --- Miasta ---

  /** Zakłada wieś z generatora, jeśli jeszcze jej nie ma */
  #settle(v: Village): void {
    if (this.#sites.has(v.site)) return
    this.#sites.add(v.site)
    const names = new Set([...this.towns.values()].filter(t => Math.hypot(t.x - v.x, t.y - v.y) < 600).map(t => t.name))
    const town: Town = {
      id: this.newId(),
      site: v.site,
      name: names.has(v.name) ? `${v.name} II` : v.name,
      x: v.x,
      y: v.y,
      population: v.houses.length * 5,
      commuters: 0,
      owner: null,
      priceFactor: 1,
      invested: 0,
      founded: 0,
      protectedUntil: 0,
      plots: [],
      stock: {}
    }
    for (let px = Math.floor((v.x - 6) / PLOT); px <= Math.floor((v.x + 6) / PLOT); px++) {
      for (let py = Math.floor((v.y - 6) / PLOT); py <= Math.floor((v.y + 6) / PLOT); py++) {
        const key = tileKey(px, py)
        if (!this.plots.has(key)) town.plots.push(key)
      }
    }
    this.addTown(town)
    for (const h of v.houses) {
      this.addBuilding({id: this.newId(), type: 'dom', x: h.x, y: h.y, town: town.id, owner: null, stock: {}, staff: 0})
    }
  }

  #indexTown(t: Town): void {
    this.towns.set(t.id, t)
    this.townGrid.add(t.x, t.y, t.id)
    if (t.site !== null) this.#sites.add(t.site)
    for (const plot of t.plots) this.plots.set(plot, t.id)
    if (!this.townBuildings.has(t.id)) this.townBuildings.set(t.id, new Set())
  }

  addTown(t: Town): void {
    this.#indexTown(t)
    this.touch('miasto', t)
  }

  addPlot(t: Town, plot: number): void {
    t.plots.push(plot)
    this.plots.set(plot, t.id)
    this.touch('miasto', t)
  }

  dropPlot(t: Town, plot: number): void {
    t.plots.splice(t.plots.indexOf(plot), 1)
    this.plots.delete(plot)
    this.touch('miasto', t)
  }

  /** Miasto, na którego działce leży pole */
  townAt(x: number, y: number): Town | null {
    const id = this.plots.get(tileKey(Math.floor(x / PLOT), Math.floor(y / PLOT)))
    return id === undefined ? null : (this.towns.get(id) ?? null)
  }

  /** Miasto obsługiwane przez stację: na jego działce albo tuż za granicą */
  townNear(x: number, y: number, reach = STATION_TOWN_REACH): Town | null {
    let best: Town | null = null
    let bestDistance = Infinity
    for (let dx = -reach; dx <= reach; dx++) {
      for (let dy = -reach; dy <= reach; dy++) {
        const d = Math.hypot(dx, dy)
        if (d > reach || d >= bestDistance) continue
        const t = this.townAt(x + dx, y + dy)
        if (t) {
          best = t
          bestDistance = d
        }
      }
    }
    return best
  }

  // --- Budynki ---

  static footprint(type: BuildingType, x: number, y: number): [number, number][] {
    const out: [number, number][] = []
    for (let dx = 0; dx < type.size; dx++) for (let dy = 0; dy < type.size; dy++) out.push([x + dx, y + dy])
    return out
  }

  #indexBuilding(b: Building): void {
    this.buildings.set(b.id, b)
    this.buildingGrid.add(b.x, b.y, b.id)
    const type = buildingType(b.type)
    for (const [x, y] of World.footprint(type, b.x, b.y)) this.occupied.set(tileKey(x, y), b.id)
    if (type.makes) this.industry.add(b.id)
    if (b.town === null) return
    this.townSums.delete(b.town)
    const set = this.townBuildings.get(b.town)
    if (set) set.add(b.id)
    else this.townBuildings.set(b.town, new Set([b.id]))
  }

  addBuilding(b: Building): void {
    this.#indexBuilding(b)
    this.touch('budynek', b)
  }

  removeBuilding(b: Building): void {
    this.buildings.delete(b.id)
    this.buildingGrid.remove(b.x, b.y, b.id)
    for (const [x, y] of World.footprint(buildingType(b.type), b.x, b.y)) this.occupied.delete(tileKey(x, y))
    this.industry.delete(b.id)
    if (b.town !== null) {
      this.townBuildings.get(b.town)?.delete(b.id)
      this.townSums.delete(b.town)
    }
    this.#forget('budynek', b.id)
  }

  // --- Stacje ---

  #indexStation(s: Station): void {
    this.stations.set(s.id, s)
    this.stationGrid.add(s.x, s.y, s.id)
    this.stationAt.set(tileKey(s.x, s.y), s.id)
    this.occupied.set(tileKey(s.x + DX[s.side], s.y + DY[s.side]), -s.id)
  }

  addStation(s: Station): void {
    this.#indexStation(s)
    this.touch('stacja', s)
  }

  removeStation(s: Station): void {
    this.stations.delete(s.id)
    this.stationGrid.remove(s.x, s.y, s.id)
    this.stationAt.delete(tileKey(s.x, s.y))
    this.occupied.delete(tileKey(s.x + DX[s.side], s.y + DY[s.side]))
    this.#forget('stacja', s.id)
  }

  // --- Przejazdy ---

  #indexCrossing(c: Crossing): void {
    const key = tileKey(c.x, c.y)
    this.crossings.set(key, c)
    this.crossingGrid.add(c.x, c.y, key)
  }

  addCrossing(c: Crossing): void {
    this.#indexCrossing(c)
    this.touchCrossing(c)
  }

  touchCrossing(c: Crossing): void {
    this.#touch('przejazd', tileKey(c.x, c.y), c)
  }

  removeCrossing(c: Crossing): void {
    const key = tileKey(c.x, c.y)
    this.crossings.delete(key)
    this.crossingGrid.remove(c.x, c.y, key)
    this.#forget('przejazd', key)
  }

  // --- Pociągi i gracze ---

  addTrain(t: Train): void {
    this.trains.set(t.id, t)
    this.touch('pociag', t)
  }

  removeTrain(t: Train): void {
    this.trains.delete(t.id)
    this.#forget('pociag', t.id)
  }

  addPlayer(p: Player): void {
    this.players.set(p.id, p)
    this.playersByKey.set(p.key, p.id)
    this.touch('gracz', p)
  }

  /** Działki w kawałku razem z ich miastami */
  plotsIn(key: number): [number, number][] {
    const {x: cx, y: cy} = chunkOf(key)
    const out: [number, number][] = []
    const per = CHUNK / PLOT
    for (let px = cx * per; px < (cx + 1) * per; px++) {
      for (let py = cy * per; py < (cy + 1) * per; py++) {
        const plot = tileKey(px, py)
        const town = this.plots.get(plot)
        if (town !== undefined) out.push([plot, town])
      }
    }
    return out
  }
}

/** Pole, na którym zaczyna się działka */
export const plotOrigin = (plot: number): {x: number; y: number} => {
  const p = tileOf(plot)
  return {x: p.x * PLOT, y: p.y * PLOT}
}

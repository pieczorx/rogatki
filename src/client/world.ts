import {shallowReactive} from 'vue'
import {townRank} from '../shared/balance.ts'
import {czynny} from '../shared/budowy.ts'
import {type BuildingType, buildingType} from '../shared/catalog/buildings.ts'
import {alongBridge, type BridgeType, bridgeType, bridgeUnder, deckAt, deckLevel} from '../shared/catalog/mosty.ts'
import {BIOME_IDS, type BiomeId} from '../shared/biomy.ts'
import {
  CHUNK,
  CHUNK_TILES,
  chunkAt,
  chunkKey,
  chunkOf,
  type Dir,
  DIRS,
  DX,
  DY,
  inWorld,
  type Point,
  SIDES,
  tileIndex,
  tileKey,
  toChunk
} from '../shared/geo.ts'
import type {LadowarkaInfo} from '../shared/ladowanie.ts'
import {advance, headTile, type Motion} from '../shared/motion.ts'
import {Przody} from '../shared/naSkosie.ts'
import {cellsOf} from '../shared/obrys.ts'
import {maZbiornik} from '../shared/paliwo.ts'
import {stopTypeOf} from '../shared/catalog/przystanki.ts'
import {obrys, polaPrzystanku, polaToru, przejscie} from '../shared/przystanki.ts'
import type {Pien} from '../shared/pnie.ts'
import {PLANKS, planksAt} from '../shared/pomosty.ts'
import type {
  AutoInfo,
  BridgeInfo,
  BuildingInfo,
  ChunkInfo,
  CrossingInfo,
  Effect,
  ObstacleInfo,
  OzdobaInfo,
  ParcelInfo,
  Place,
  PlayerInfo,
  SignalInfo,
  StatekInfo,
  StationInfo,
  TownInfo,
  TrainInfo
} from '../shared/protocol.ts'
import {PODGLAD, TILE_RECORD, VIEW} from '../shared/protocol.ts'
import {MapaPasow, type PasyView, type Plyta, type Przeciecie, SWIATLA_OD} from '../shared/pasy.ts'
import {DRUT_KOLEI, DRUT_ULICY, type Szyny, type TileView, type TrackError} from '../shared/rail.ts'
import {tunelPod, zbocze} from '../shared/gory.ts'
import {szerokaRura, wScianieTunelu} from '../shared/tunele.ts'
import {frozenIn, standable, swimmable} from '../shared/seasons.ts'
import {stok} from '../shared/ukladanie.ts'
import {bezToru, naPasach, SpisWezlow, type Wezel, zasieg} from '../shared/wezly.ts'
import {dol, type PoleWiaduktu, polaWiaduktu, poziomu, SpisWiaduktow, type Wiadukt, zastawia} from '../shared/wiadukty.ts'
import {ODSNIEZONE_MS} from '../shared/skutki.ts'
import {maRampe, maTransport, type PrzewozInfo, type Ruszyl, type TasmaInfo} from '../shared/transport.ts'
import type {Szambo} from '../shared/szambo.ts'
import {type Deposit, isRock, isWater, Terrain, trackHeight, WorldGen} from '../shared/worldgen.ts'
import {type LandView, moze, plotAt, plotCorner, plotsUnder} from '../shared/ziemia.ts'
import {pozaRejsu} from '../shared/rejs.ts'
import {Rampy, wSwiecie} from '../shared/poklady.ts'
import {statekType} from '../shared/catalog/statki.ts'
import {type Pose, wSwietle} from '../shared/zegluga.ts'
import {serverNow, ui} from './state.ts'

export interface ClientChunk {
  key: number
  cx: number
  cy: number
  kind: Uint8Array
  height: Float32Array
  biome: Uint8Array
  rail: Uint8Array
  tram: Uint8Array
  road: Uint8Array
  wire: Uint8Array
  surface: Uint8Array
  pasy: Uint16Array
  deposits: Deposit[]
  /** Pola ropy pod wodą */
  ropa: Deposit[]
}

export interface Walker {
  info: PlayerInfo
  /** Gdzie go rysujemy i dokąd zmierza */
  x: number
  y: number
  /** Wysokość nad gruntem na estakadzie */
  z: number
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

/** Auto na mapie. `x, y, angle` to miejsce rysowania, a `t*` to ostatnie wieści z serwera. */
export interface ParkedAuto {
  info: AutoInfo
  x: number
  y: number
  z: number
  angle: number
  tx: number
  ty: number
  tangle: number
  v: number
}

/** Statek na wodzie; pola jak w `ParkedAuto` */
export interface Boat extends Omit<ParkedAuto, 'info' | 'z'> {
  info: StatekInfo
  /** O ile pokazujemy rejs obok jego prawdziwego miejsca; maleje do zera, więc poprawki z serwera nie szarpią */
  obok: Pose
}

interface WorldEvents {
  chunk: (chunk: ClientChunk) => void
  'chunk-gone': (key: number) => void
  tiles: (tiles: {x: number; y: number}[]) => void
  plots: () => void
  building: (building: BuildingInfo) => void
  'building-gone': (building: BuildingInfo) => void
  'town-gone': (id: number, into: number | null) => void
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
  /** Zmienił się właściciel albo cena działek */
  parcels: (plots: number[]) => void
  bridge: (bridge: BridgeInfo) => void
  'bridge-gone': (bridge: BridgeInfo) => void
  wezel: (wezel: Wezel) => void
  'wezel-gone': (wezel: Wezel) => void
  /** Stanął wiadukt pod tor albo właśnie zniknął */
  wiadukt: (wiadukt: Wiadukt) => void
  signal: (signal: SignalInfo) => void
  'signal-gone': (signal: SignalInfo) => void
  /** Pola, na których taśma powstała, zmieniła się albo zniknęła */
  tasmy: (tiles: Point[]) => void
  /** Nowa trasa z towarem; stara o tym samym numerze znika razem z tym, co po niej jechało */
  przewoz: (przewoz: PrzewozInfo) => void
  'przewoz-gone': (id: number) => void
  /** Ktoś właśnie ruszył z towarem */
  ruszyly: (ladunki: readonly Ruszyl[]) => void
  auto: (auto: ParkedAuto) => void
  'auto-gone': (id: number) => void
  statek: (boat: Boat) => void
  'statek-gone': (id: number) => void
  ozdoba: (ozdoba: OzdobaInfo) => void
  'ozdoba-gone': (ozdoba: OzdobaInfo) => void
  /** Miejscowość ma nową nazwę */
  renamed: (town: TownInfo, old: string) => void
  /** Stacje, także dalekie, mają nowe nazwy */
  places: (places: readonly Place[]) => void
  /** Nowe połączenie: to, co było sprawdzone, mogło się w międzyczasie zmienić */
  reset: () => void
  /** Serwer postawił gracza gdzie indziej, niż pokazuje klient */
  moved: (x: number, y: number, z?: number) => void
}

/** Co jest pod stopami na przystanku */
export interface Podloga {
  /** Wysokość, na której się stoi; null, gdy w tym miejscu nie ma peronu, tylko ziemia */
  h: number | null
  /** Ściana, słup albo ławka */
  mur: boolean
}

/** To, co klient wie o świecie. Teren liczy sam z ziarna, a resztę dostaje z serwera dla okolicy 5×5 kawałków. */
export class ClientWorld implements TileView, LandView, PasyView {
  gen = new WorldGen(1)
  /** Ronda, estakady i węzły */
  readonly spis = new SpisWezlow(this)
  /** Wiadukty pod tor */
  readonly wiadukty = new SpisWiaduktow()
  /** Pasy ruchu policzone z warstw drogi */
  readonly mapa = new MapaPasow(this)
  readonly chunks = new Map<number, ClientChunk>()
  /** Środek okolicy, którą serwer trzyma dla gracza; null, zanim ją przyśle */
  center: number | null = null
  /** Miejsce spoza okolicy, w które właśnie zagląda kamera */
  podglad: number | null = null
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
  /** Kupione działki; ziemi gminy tu nie ma */
  readonly parcels = shallowReactive(new Map<number, ParcelInfo>())
  readonly bridges = new Map<number, BridgeInfo>()
  /** Klucz: pole razy 8 plus kierunek */
  readonly signals = new Map<number, SignalInfo>()
  /** Klucz pola -> taśma, która tam leży */
  readonly tasmy = new Map<number, TasmaInfo>()
  /** Trasy tragarzy i taśm, po których w okolicy coś jeździ */
  readonly przewozy = new Map<number, PrzewozInfo>()
  readonly autos = new Map<number, ParkedAuto>()
  readonly statki = new Map<number, Boat>()
  /** Promy z opuszczoną rampą: po ich pokładzie chodzi się i jeździ jak po lądzie */
  readonly rampy = new Rampy()
  readonly ozdoby = new Map<number, OzdobaInfo>()
  /** Pole drogi -> do kiedy jest odśnieżone */
  readonly plowed = new Map<number, number>()
  /** Pnie drzew w lesie, kawałek po kawałku; zapisuje je `render/nature.ts`, gdy drzewa wyrosną */
  readonly lasy = new Map<number, ReadonlyMap<number, readonly Pien[]>>()
  readonly #bridgeAt = new Map<number, number>()
  /** Pole brzegu -> most, który się na nim opiera */
  readonly #bankOf = new Map<number, number>()
  readonly #roofed = new Set<number>()
  readonly #plotBuildings = new Map<number, Set<number>>()
  /** Budynki, pod którymi leży kałuża z szambiarki */
  readonly szamba = new Set<number>()
  /** Numery ładowarek, żeby nie szukać ich co chwilę między wszystkimi budynkami */
  readonly ladowarki = new Set<number>()
  /** Stanowiska, które nalewają z własnego zbiornika */
  readonly dystrybutory = new Set<number>()
  /** Latarnie na morzu: w ich świetle pogoda nie spowalnia statków */
  readonly latarnie = new Set<number>()
  /** Miejscowości, które właśnie wchłonęły inną, a nowa nazwa dopiero przyjdzie */
  readonly #joined = new Set<number>()
  readonly #occupied = new Set<number>()
  /** Przody domów, które stoją frontem do drogi na skos */
  readonly przody = new Przody()
  /** Pola peronów i torów przy nich */
  readonly #stops = new Map<number, number>()
  readonly #najazdy = new Map<number, 'pieszo' | 'auto'>()
  readonly #deposits = new Map<number, Deposit>()
  readonly #ropa = new Map<number, Deposit>()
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
    this.center = this.podglad = null
    for (const key of this.chunks.keys()) this.#drop(key)
    for (const id of this.players.keys()) this.#forget(id)
    for (const id of this.trains.keys()) this.removeTrain(id)
    this.towns.clear()
    for (const id of this.autos.keys()) this.removeAuto(id)
    for (const id of this.statki.keys()) this.removeStatek(id)
    this.plots.clear()
    this.parcels.clear()
    this.explored.clear()
    this.emit('reset')
  }

  // --- Kawałki ---

  addChunk(info: ChunkInfo): void {
    const {cx, cy} = info
    const key = chunkKey(cx, cy)
    if (this.chunks.has(key)) this.#drop(key)
    const {kind, height, biome} = this.gen.chunk(cx, cy)
    const empty = (): Uint8Array => new Uint8Array(CHUNK_TILES)
    // Kopia, bo bajty z sieci są widokiem na bufor całej wiadomości
    const layer = (data: Uint8Array | null): Uint8Array => (data ? new Uint8Array(data) : empty())
    const deposits = this.gen
      .depositsIn(cx * CHUNK - 1, cy * CHUNK - 1, cx * CHUNK + CHUNK, cy * CHUNK + CHUNK)
      .filter(d => !info.buried?.includes(d.site))
    const chunk: ClientChunk = {
      key,
      cx,
      cy,
      kind,
      height,
      biome,
      rail: layer(info.rail),
      tram: layer(info.tram),
      road: layer(info.road),
      wire: layer(info.wire),
      surface: layer(info.surface),
      pasy: info.pasy ? new Uint16Array(new Uint8Array(info.pasy).buffer) : new Uint16Array(CHUNK_TILES),
      deposits: deposits.filter(d => chunkAt(d.x, d.y) === key),
      ropa: []
    }
    this.chunks.set(key, chunk)
    for (const w of info.wezly ?? []) this.spis.add(w)
    for (const w of info.wiadukty ?? []) this.wiadukty.add(w)
    this.#przebudowa(cx * CHUNK, cy * CHUNK, (cx + 1) * CHUNK, (cy + 1) * CHUNK)
    for (const d of this.gen.ropaIn(cx * CHUNK - 1, cy * CHUNK - 1, cx * CHUNK + CHUNK, cy * CHUNK + CHUNK)) {
      if (chunkAt(d.x, d.y) === key) chunk.ropa.push(d)
      for (const [dx, dy] of [
        [0, 0],
        [1, 0],
        [0, 1],
        [1, 1]
      ] as const)
        this.#ropa.set(tileKey(d.x + dx, d.y + dy), d)
    }
    for (const d of deposits) {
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
    for (const p of info.parcels) this.parcels.set(p.plot, p)
    for (const b of info.bridges) this.#keepBridge(b)
    for (const s of info.signals) this.signals.set(signalKey(s), s)
    for (const t of info.tasmy ?? []) this.tasmy.set(tileKey(t.x, t.y), t)
    for (const b of info.buildings) this.#keepBuilding(b)
    for (const s of info.stations) this.#keepStation(s)
    for (const c of info.crossings) this.crossings.set(tileKey(c.x, c.y), c)
    for (const o of info.obstacles) this.obstacles.set(tileKey(o.x, o.y), o)
    this.emit('chunk', chunk)
    for (const s of info.stations) this.emit('station', s)
    for (const c of info.crossings) this.emit('crossing', c)
    for (const o of info.obstacles) this.emit('obstacle', o)
    for (const b of info.bridges) this.emit('bridge', b)
    for (const w of info.wezly ?? []) this.emit('wezel', w)
    for (const w of info.wiadukty ?? []) this.emit('wiadukt', w)
    for (const s of info.signals) this.emit('signal', s)
    if (info.tasmy?.length) this.emit('tasmy', info.tasmy)
    for (const p of info.przewozy ?? []) this.putPrzewoz(p)
    if (info.wRuchu?.length) this.ruszyly(info.wRuchu)
    this.putAutos(info.autos)
    this.putStatki(info.statki)
    this.putOzdoby(info.ozdoby)
    this.putTrains(info.trains)
    this.putPlayers(info.players)
  }

  /**
   * Wyrzuca kawałki, których serwer już nie odświeża. Liczy się środek podany przez serwer, a nie miejsce postaci:
   * okolica po przeniesieniu albo przed pociągiem przychodzi, zanim postać u klienta tam dotrze.
   */
  forgetFar(): void {
    if (this.center === null) return
    const {x: cx, y: cy} = chunkOf(this.center)
    const tam = this.podglad === null ? null : chunkOf(this.podglad)
    const poza = (x: number, y: number): boolean =>
      (Math.abs(x - cx) > VIEW || Math.abs(y - cy) > VIEW) && (!tam || Math.abs(x - tam.x) > PODGLAD || Math.abs(y - tam.y) > PODGLAD)
    const far = (px: number, py: number): boolean => poza(toChunk(px), toChunk(py))
    for (const c of this.chunks.values()) if (poza(c.cx, c.cy)) this.#drop(c.key)
    for (const w of this.players.values()) if (far(w.tx, w.ty)) this.removePlayer(w.info.id)
    for (const a of this.autos.values()) if (far(a.tx, a.ty)) this.removeAuto(a.info.id)
    for (const s of this.statki.values()) if (far(s.tx, s.ty)) this.removeStatek(s.info.id)
    for (const t of this.moving.values()) {
      const {x: hx, y: hy} = headTile(t.motion)
      if (far(hx, hy)) this.removeTrain(t.id)
    }
  }

  /** Czy wokół tego miejsca wszystko, co gracz zna z mapy, jest już wczytane */
  wczytane(key: number): boolean {
    const {x: cx, y: cy} = chunkOf(key)
    for (let x = cx - PODGLAD; x <= cx + PODGLAD; x++)
      for (let y = cy - PODGLAD; y <= cy + PODGLAD; y++)
        if (this.explored.has(chunkKey(x, y)) && !this.chunks.has(chunkKey(x, y))) return false
    return true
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
    for (const o of this.ozdoby.values()) if (inside(o.x, o.y)) this.removeOzdoba(o.id)
    for (const p of this.parcels.keys()) {
      const o = plotCorner(p)
      if (inside(o.x, o.y)) this.parcels.delete(p)
    }
    for (const s of this.signals.values()) {
      if (!inside(s.x, s.y)) continue
      this.signals.delete(signalKey(s))
      this.emit('signal-gone', s)
    }
    const tasmy = [...this.tasmy.values()].filter(t => inside(t.x, t.y))
    for (const t of tasmy) this.tasmy.delete(tileKey(t.x, t.y))
    if (tasmy.length) this.emit('tasmy', tasmy)
    for (const p of this.przewozy.values()) if (inside(p.droga[0]!, p.droga[1]!)) this.removePrzewoz(p.id)
    // Most leży często w dwóch kawałkach, więc znika dopiero z ostatnim
    for (const b of this.bridges.values())
      if (tilesOfBridge(b).every(q => inside(q.x, q.y) || !this.chunks.has(chunkAt(q.x, q.y)))) this.#loseBridge(b)
    for (const w of this.spis.all.values())
      if (zasieg(w).every(q => inside(q.x, q.y) || !this.chunks.has(chunkAt(q.x, q.y)))) this.removeWezel(w.id)
    for (const w of this.wiadukty.all.values())
      if (polaWiaduktu(w).every(q => inside(q.x, q.y) || !this.chunks.has(chunkAt(q.x, q.y)))) this.removeWiadukt(w.id)
      else if (polaWiaduktu(w).some(q => inside(q.x, q.y))) this.emit('tiles', polaWiaduktu(w))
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
    this.lasy.delete(key)
    this.emit('chunk-gone', key)
  }

  pnie(x: number, y: number): readonly Pien[] | undefined {
    return this.lasy.get(chunkAt(x, y))?.get(tileKey(x, y))
  }

  setTiles(flat: number[]): void {
    const tiles: {x: number; y: number}[] = []
    for (let i = 0; i < flat.length; i += TILE_RECORD) {
      const x = flat[i]!
      const y = flat[i + 1]!
      const c = this.chunks.get(chunkAt(x, y))
      if (!c) continue
      const at = tileIndex(x, y)
      c.rail[at] = flat[i + 2]!
      c.tram[at] = flat[i + 3]!
      c.road[at] = flat[i + 4]!
      c.wire[at] = flat[i + 5]!
      c.surface[at] = flat[i + 6]!
      c.pasy[at] = flat[i + 7]!
      tiles.push({x, y})
    }
    if (!tiles.length) return
    const [xs, ys] = [tiles.map(t => t.x), tiles.map(t => t.y)]
    this.#przebudowa(Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys))
    // Szersza droga dopasowuje się do zmiany z daleka, a sąsiad bywa w innym kawałku mapy
    const daleko = tiles.filter(t => this.road(t.x, t.y)).flatMap(t => SIDES.map(d => ({x: t.x + DX[d] * 7, y: t.y + DY[d] * 7})))
    const wezly = this.spis.wokol(Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)).flatMap(zasieg)
    // Wiadukt rysuje się w całości tam, gdzie się zaczyna, a drut mógł przybyć na jego drugim końcu
    const wiadukty = new Set(tiles.flatMap(t => this.wiadukt(t.x, t.y)?.w ?? []))
    this.emit('tiles', [...tiles, ...daleko.filter(t => this.pasy(t.x, t.y)), ...wezly, ...[...wiadukty].flatMap(polaWiaduktu)])
  }

  #przebudowa(x0: number, y0: number, x1: number, y1: number): void {
    this.mapa.zapomnij(x0, y0, x1, y1)
    this.spis.zapomnij(x0, y0, x1, y1)
  }

  setPlots(plots: [number, number][]): void {
    for (const [plot, town] of plots) {
      if (town) this.plots.set(plot, town)
      else this.plots.delete(plot)
    }
    this.emit('plots')
  }

  // --- Pola ---

  /** Pług przejechał; stare wpisy sprzątają się przy okazji, bo na jednej mapie bywa ich kilkaset */
  plow(tiles: readonly number[]): void {
    const now = serverNow()
    if (this.plowed.size > 600) for (const [key, until] of this.plowed) if (until < now) this.plowed.delete(key)
    for (let i = 0; i < tiles.length; i += 2) this.plowed.set(tileKey(tiles[i]!, tiles[i + 1]!), now + ODSNIEZONE_MS)
  }

  /** Zegar serwera: z niego wynika pogoda pod kołami */
  get now(): number {
    return serverNow()
  }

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

  wiadukt(x: number, y: number): PoleWiaduktu | undefined {
    return this.wiadukty.na(x, y)
  }

  /** Szyny warstwy; z `d` tylko te na poziomie, po którym jedzie się w tę stronę */
  mask(layer: Szyny, x: number, y: number, d?: Dir | null): number {
    const mask = layer === 'rail' ? this.rail(x, y) : this.tram(x, y)
    return d == null ? mask : poziomu(this.wiadukt(x, y), layer, mask, d)
  }

  /** Szyny warstwy, które leżą na ziemi: te na wiadukcie nikomu na dole nie przeszkadzają */
  naZiemi(layer: Szyny, x: number, y: number): number {
    return dol(this.wiadukt(x, y), layer, this.mask(layer, x, y))
  }

  /** Jakikolwiek tor na ziemi */
  szyny(x: number, y: number): number {
    return this.naZiemi('rail', x, y) | this.naZiemi('tram', x, y)
  }

  przytorze(x: number, y: number): boolean {
    return this.#stops.has(tileKey(x, y)) || DIRS.some(dir => this.signals.has(signalKey({x, y, dir})))
  }

  stok(x: number, y: number): number {
    return stok(this, x, y)
  }

  /** Drut nad torem kolejowym */
  wire(x: number, y: number): number {
    return (this.#tile(x, y)?.wire[tileIndex(x, y)] ?? 0) & DRUT_KOLEI
  }

  /** Sieć trolejbusowa nad jezdnią */
  siec(x: number, y: number): boolean {
    return ((this.#tile(x, y)?.wire[tileIndex(x, y)] ?? 0) & DRUT_ULICY) !== 0
  }

  /** Numer nawierzchni drogi, z drogi.ts */
  surface(x: number, y: number): number {
    return this.#tile(x, y)?.surface[tileIndex(x, y)] ?? 0
  }

  /** Zapis przekroju drogi, z pasy.ts */
  pasy(x: number, y: number): number {
    return this.#tile(x, y)?.pasy[tileIndex(x, y)] ?? 0
  }

  people(x: number, y: number): number {
    return this.townAt(x, y)?.population ?? 0
  }

  biome(x: number, y: number): BiomeId {
    const c = this.#tile(x, y)
    return c ? BIOME_IDS[c.biome[tileIndex(x, y)]!]! : this.gen.biome(x, y)
  }

  bridge(x: number, y: number): {type: BridgeType; dir: Dir; owner: number} | undefined {
    const b = this.bridgeInfo(x, y)
    return b && {type: bridgeType(b.type), dir: b.dir, owner: b.owner}
  }

  bridgeInfo(x: number, y: number): BridgeInfo | undefined {
    return this.bridges.get(this.#bridgeAt.get(tileKey(x, y)) ?? -1)
  }

  /** Poziom podtorza i jezdni na środku pola; na wodzie to poziom pomostu */
  level(x: number, y: number): number {
    const kind = this.kind(x, y)
    if (isWater(kind)) {
      const b = this.bridgeInfo(x, y)
      if (b) return deckLevel(bridgeType(b.type), Math.max(Math.abs(x - b.x), Math.abs(y - b.y)), b.n)
    }
    // Szeroki tunel ma równą podłogę także na tych polach, które leżą jeszcze przed skałą
    if (szerokaRura(this, x, y)) return trackHeight(Terrain.MOUNTAIN, 0)
    const corner = Math.max(this.corner(x, y), this.corner(x + 1, y), this.corner(x, y + 1), this.corner(x + 1, y + 1))
    return trackHeight(kind, corner)
  }

  /** Poziom obu brzegów, na których leży most */
  banks(b: BridgeInfo): [number, number] {
    return [this.level(b.x - DX[b.dir], b.y - DY[b.dir]), this.level(b.x + DX[b.dir] * b.n, b.y + DY[b.dir] * b.n)]
  }

  /** Wysokość desek pod stopami albo null, gdy to nie most ani wjazd na niego */
  #deck(px: number, py: number): number | null {
    const b = bridgeUnder(this, px, py) ?? this.bridges.get(this.#bankOf.get(tileKey(Math.floor(px), Math.floor(py))) ?? -1)
    if (!b) return null
    const {at, side} = alongBridge(b, px, py)
    if (at < -1 || at > b.n || Math.abs(side) > 0.5) return null
    // Między szynami idzie się po podkładach, a nie po samym pomoście
    const [x, y] = [Math.floor(px), Math.floor(py)]
    const sleepers = isWater(this.kind(x, y)) && this.szyny(x, y) !== 0
    return deckAt(bridgeType(b.type), b.n, at, ...this.banks(b)) + (sleepers ? 0.08 : 0.03)
  }

  parcel(plot: number): ParcelInfo | undefined {
    return this.parcels.get(plot)
  }

  /** Podgląd budowy pyta tak samo jak serwer: znajomy mógł pozwolić ruszać swoje rzeczy */
  zgoda(owner: number, who: number): boolean {
    return who === ui.me?.id && ui.me.pozwalaja.includes(owner)
  }

  /** Czy wolno mi ruszać rzeczy tej osoby */
  moge(owner: number | null): boolean {
    return moze(this, ui.me?.id ?? -1, owner)
  }

  buildingsOn(plot: number): BuildingInfo[] {
    return [...(this.#plotBuildings.get(plot) ?? [])].map(id => this.buildings.get(id)!)
  }

  /** Budynki na tym polu: najpierw ten ze ścianą, a potem ten, który jest nad nim dachem */
  buildingsAt(x: number, y: number): {b: BuildingInfo; solid: boolean}[] {
    if (!this.occupied(x, y) && !this.roofed(x, y)) return []
    return this.buildingsOn(plotAt(x, y))
      .flatMap(b => {
        const cell = cellsOf(buildingType(b.type), b.turn).find(c => b.x + c.x === x && b.y + c.y === y)
        return cell ? [{b, solid: cell.solid}] : []
      })
      .sort((p, q) => Number(q.solid) - Number(p.solid))
  }

  najazd(x: number, y: number): 'pieszo' | 'auto' | undefined {
    return this.#najazdy.get(tileKey(x, y))
  }

  under(x: number, y: number): BuildingType | undefined {
    const b = this.roofed(x, y) && this.buildingsAt(x, y).find(b => !b.solid)
    return b ? buildingType(b.b.type) : undefined
  }

  /** Pole pod budynkiem, którym da się przejść i przejechać */
  roofed(x: number, y: number): boolean {
    return this.#roofed.has(tileKey(x, y))
  }

  bezToru(x: number, y: number, kolej: boolean, d: Dir | null): TrackError | null {
    return bezToru(this, x, y, kolej, d)
  }

  naPasach(x: number, y: number): boolean {
    return naPasach(this, x, y)
  }

  przodDomu(x: number, y: number): boolean {
    return this.przody.na(x, y).length > 0
  }

  podEstakada(x: number, y: number): boolean {
    return this.spis.nad(x, y) < Infinity
  }

  blocked(x: number, y: number): boolean {
    const key = tileKey(x, y)
    if (this.#occupied.has(key) || this.#deposits.has(key)) return true
    return zastawia(this.wiadukt(x, y), this.road(x, y)) || this.gen.sightAt(x, y) !== null
  }

  occupied(x: number, y: number): boolean {
    return this.#occupied.has(tileKey(x, y))
  }

  deposit(x: number, y: number): Deposit | undefined {
    return this.#deposits.get(tileKey(x, y))
  }

  /** Pole ropy pod tym polem wody; statkom nie przeszkadza */
  ropa(x: number, y: number): Deposit | undefined {
    return this.#ropa.get(tileKey(x, y))
  }

  wSwietle(px: number, py: number): boolean {
    if (!this.latarnie.size) return false
    return wSwietle(
      Array.from(this.latarnie, id => this.buildings.get(id)!),
      px,
      py
    )
  }

  /** Wysokość narysowanego zbocza; zna ją ten, kto rysuje, bo rozchwiał narożniki siatki */
  relief: (px: number, py: number) => number | null = () => null

  /** Podłoga i ściany przystanku w tym punkcie; zna je ten, kto rysuje, bo liczy je z modelu (render/podlogi.ts) */
  podloga: (px: number, py: number) => Podloga | null = () => null

  /** Powierzchnia ziemi, także nad tunelem: tam trafia wskaźnik */
  surfaceLevel(px: number, py: number): number {
    return this.ground(px, py, isRock(this.kind(Math.floor(px), Math.floor(py))) ? 1 : 0)
  }

  /** Wysokość narożnika siatki */
  corner(x: number, y: number): number {
    const c = this.#tile(x, y)
    if (!c) return 0
    return c.height[(y - c.cy * CHUNK) * (CHUNK + 1) + x - c.cx * CHUNK]!
  }

  /** Wysokość gruntu w dowolnym punkcie; na moście i w tunelu poziom toru, na pomoście desek, a na estakadzie (`z`) jej jezdni */
  ground(px: number, py: number, z = 0): number {
    const x = Math.floor(px)
    const y = Math.floor(py)
    const kind = this.kind(x, y)
    if (isRock(kind)) return z <= 0.03 && tunelPod(this, x, y) ? 0.7 : (this.relief(px, py) ?? zbocze(this, px, py))
    if (z > 0.03) return z + 0.03
    if (szerokaRura(this, x, y)) return this.level(x, y)
    const deck = this.#deck(px, py) ?? (planksAt(this, px, py) ? PLANKS : null)
    if (this.rampy.all.size) {
      const blacha = this.rampy.poziom(px, py)
      if (blacha !== null) return Math.max(deck ?? -1, blacha)
    }
    if (isWater(kind)) return deck ?? -0.25
    const u = px - x
    const v = py - y
    const top = this.corner(x, y) * (1 - u) + this.corner(x + 1, y) * u
    const bottom = this.corner(x, y + 1) * (1 - u) + this.corner(x + 1, y + 1) * u
    return Math.max(0, deck ?? 0, top * (1 - v) + bottom * v, this.podloga(px, py)?.h ?? 0)
  }

  /** Czy ludek może tu stanąć; `z` to wysokość, na której już jest */
  walkable(px: number, py: number, z = 0): boolean {
    const x = Math.floor(px)
    const y = Math.floor(py)
    if (!inWorld(x, y) || !this.#tile(x, y)) return false
    const deck = z || this.spis.na(x, y).length ? this.spis.stopy(px, py, z) : 0
    if (deck === null) return false
    if (deck > 0.03) return true
    // Nasyp wiaduktu obchodzi się dookoła albo przechodzi pod przęsłem
    if (zastawia(this.wiadukt(x, y), this.road(x, y))) return false
    const track = this.szyny(x, y)
    const road = this.road(x, y)
    const kind = this.kind(x, y)
    // Dom omija się bokiem, ale tor i droga są wolne nawet pod przystankiem
    if (this.#occupied.has(tileKey(x, y)) && !this.najazd(x, y) && !isRock(kind) && (!isWater(kind) || this.#hut(x, y))) {
      // Po peronie się chodzi, a omija tylko to, co na nim stoi
      const p = this.podloga(px, py)
      if (!p || p.mur) return false
    }
    if (this.przody.sciana(px, py) || this.gen.sightWall(x, y) || (z <= 0.03 && wScianieTunelu(this, px, py))) return false
    return standable(kind, track, road, this.#frozen(x, y), this.#bridgeType(px, py), isWater(kind) && this.#deski(px, py))
  }

  /** Ściana budynku na palach. Sam przystanek nad wodą niczego nie zasłania, bo to tylko tabliczka. */
  #hut(x: number, y: number): boolean {
    return this.buildingsAt(x, y).some(b => b.solid)
  }

  /** Lód zależy od krainy: na lodowcu trzyma cały rok, na pustyni nigdy */
  #frozen(x: number, y: number): boolean {
    return isWater(this.kind(x, y)) && frozenIn(this.biome(x, y), serverNow())
  }

  /** Czy tu się płynie; ta sama reguła co `canSwim` na serwerze */
  swims(px: number, py: number, z = 0): boolean {
    const x = Math.floor(px)
    const y = Math.floor(py)
    const kind = this.kind(x, y)
    if (z > 0.03 || !isWater(kind) || !inWorld(x, y) || !this.#tile(x, y)) return false
    if (this.occupied(x, y) && this.#hut(x, y)) return false
    const track = this.szyny(x, y)
    return swimmable(kind, track, this.road(x, y), this.#frozen(x, y), this.#bridgeType(px, py), this.#deski(px, py))
  }

  /** Pomost albo pokład promu, który opuścił rampę */
  #deski(px: number, py: number): boolean {
    return planksAt(this, px, py) || this.rampy.trzyma(px, py)
  }

  #bridgeType(px: number, py: number): BridgeType | undefined {
    const bridge = isWater(this.kind(Math.floor(px), Math.floor(py))) ? bridgeUnder(this, px, py) : undefined
    return bridge && bridgeType(bridge.type)
  }

  townAt(x: number, y: number): TownInfo | undefined {
    return this.towns.get(this.plots.get(plotAt(x, y)) ?? -1)
  }

  // --- Rzeczy ---

  #keepBuilding(b: BuildingInfo): void {
    this.buildings.set(b.id, b)
    if (b.szambo) this.szamba.add(b.id)
    const type = czynny(b)
    if (type.fuel === 'prad') this.ladowarki.add(b.id)
    if (maZbiornik(type)) this.dystrybutory.add(b.id)
    if (type.swiatlo) this.latarnie.add(b.id)
    this.#mark(b, true)
    for (const plot of plotsUnder(b)) {
      const here = this.#plotBuildings.get(plot)
      if (here) here.add(b.id)
      else this.#plotBuildings.set(plot, new Set([b.id]))
    }
  }

  #mark(b: BuildingInfo, on: boolean): void {
    if (on) this.przody.dodaj(b)
    else this.przody.zdejmij(b)
    for (const c of cellsOf(buildingType(b.type), b.turn)) {
      const key = tileKey(b.x + c.x, b.y + c.y)
      const set = c.solid ? this.#occupied : this.#roofed
      if (on) set.add(key)
      else set.delete(key)
    }
  }

  #loseBuilding(b: BuildingInfo): void {
    this.buildings.delete(b.id)
    this.szamba.delete(b.id)
    this.ladowarki.delete(b.id)
    this.dystrybutory.delete(b.id)
    this.latarnie.delete(b.id)
    this.#mark(b, false)
    for (const plot of plotsUnder(b)) this.#plotBuildings.get(plot)?.delete(b.id)
  }

  putBuilding(b: BuildingInfo): void {
    // Przebudowa zmienia obrys, więc stary musi zniknąć pierwszy
    const old = this.buildings.get(b.id)
    if (old) this.#loseBuilding(old)
    this.#keepBuilding(b)
    this.emit('building', b)
  }

  /** Kałuża zmienia się bez budynku: jego bryły nie trzeba stawiać od nowa */
  putSzambo(id: number, szambo: Szambo | null): void {
    const b = this.buildings.get(id)
    if (!b) return
    if (szambo) {
      b.szambo = szambo
      this.szamba.add(id)
    } else {
      delete b.szambo
      this.szamba.delete(id)
    }
  }

  /** Kto przy niej stoi i czeka; sam słupek się przez to nie zmienia */
  putLadowarka(id: number, stan: LadowarkaInfo | null): void {
    const b = this.buildings.get(id)
    if (!b) return
    if (stan) b.ladowarka = stan
    else delete b.ladowarka
  }

  /** W zbiorniku ubyło albo przybyło; dystrybutor się przez to nie zmienia, więc nie trzeba go stawiać od nowa */
  putZbiornik(id: number, sztuk: number): void {
    const b = this.buildings.get(id)
    if (b) b.stock = {...b.stock, paliwo: sztuk}
  }

  removeBuilding(id: number): void {
    const b = this.buildings.get(id)
    if (!b) return
    this.#loseBuilding(b)
    this.emit('building-gone', b)
  }

  /** Przystanek odzywa się co sekundę, gdy przybywa czekających, a pola zmieniają się tylko przy budowie i przebudowie */
  #keepStation(s: StationInfo): void {
    const old = this.stations.get(s.id)
    this.stations.set(s.id, s)
    if (old && old.type === s.type && old.level === s.level && old.x === s.x && old.y === s.y && old.side === s.side && old.axis === s.axis)
      return
    if (old) this.#clearStation(old)
    for (const p of polaToru(s)) this.#stops.set(tileKey(p.x, p.y), s.id)
    for (const p of obrys(s)) {
      this.#stops.set(tileKey(p.x, p.y), s.id)
      this.#occupied.add(tileKey(p.x, p.y))
    }
    for (const p of przejscie(s)) this.#najazdy.set(tileKey(p.x, p.y), stopTypeOf(s).auta ? 'auto' : 'pieszo')
  }

  #clearStation(s: StationInfo): void {
    for (const p of [...polaToru(s), ...obrys(s)]) if (this.#stops.get(tileKey(p.x, p.y)) === s.id) this.#stops.delete(tileKey(p.x, p.y))
    for (const p of obrys(s)) this.#occupied.delete(tileKey(p.x, p.y))
    for (const p of przejscie(s)) this.#najazdy.delete(tileKey(p.x, p.y))
  }

  #loseStation(s: StationInfo): void {
    this.stations.delete(s.id)
    this.#clearStation(s)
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

  /** Przystanek, którego peron, budynek albo odcinek toru leży na tym polu */
  stationOn(x: number, y: number): StationInfo | undefined {
    return this.stations.get(this.#stops.get(tileKey(x, y)) ?? -1)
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
    let lit = false
    for (const t of towns) {
      const before = this.towns.get(t.id)
      if (before && townRank(before.population) !== townRank(t.population)) promoted = true
      if (before && before.population >= SWIATLA_OD !== t.population >= SWIATLA_OD) lit = true
      this.towns.set(t.id, t)
      if (!before || before.name === t.name) continue
      promoted = true
      // Po połączeniu miejscowości przystanki zostają przy swoich nazwach
      if (this.#joined.delete(t.id)) continue
      this.emit('renamed', t, before.name)
    }
    if (lit) {
      this.mapa.zapomnij()
      this.spis.zapomnij()
    }
    // Z rangą zmienia się wygląd ulic, a z nazwą tablice przy wjeździe
    if (promoted) this.emit('plots')
  }

  /** Miejscowość weszła do innej albo opustoszała: jej ziemia i przystanki od razu zmieniają przynależność */
  removeTown(id: number, into: number | null): void {
    if (into !== null) this.#joined.add(into)
    this.towns.delete(id)
    for (const [plot, town] of this.plots) {
      if (town !== id) continue
      if (into === null) this.plots.delete(plot)
      else this.plots.set(plot, into)
    }
    for (const s of this.stations.values()) if (s.town === id) this.stations.set(s.id, {...s, town: into})
    this.emit('plots')
    this.emit('town-gone', id, into)
  }

  // --- Ziemia, mosty, semafory ---

  putParcels(parcels: ParcelInfo[]): void {
    for (const p of parcels) {
      if (p.owner) this.parcels.set(p.plot, p)
      else this.parcels.delete(p.plot)
    }
    this.emit(
      'parcels',
      parcels.map(p => p.plot)
    )
  }

  #keepBridge(b: BridgeInfo): void {
    this.bridges.set(b.id, b)
    for (const q of tilesOfBridge(b)) this.#bridgeAt.set(tileKey(q.x, q.y), b.id)
    for (const q of banksOf(b)) this.#bankOf.set(tileKey(q.x, q.y), b.id)
  }

  #loseBridge(b: BridgeInfo): void {
    this.bridges.delete(b.id)
    for (const q of tilesOfBridge(b)) this.#bridgeAt.delete(tileKey(q.x, q.y))
    for (const q of banksOf(b)) if (this.#bankOf.get(tileKey(q.x, q.y)) === b.id) this.#bankOf.delete(tileKey(q.x, q.y))
    this.emit('bridge-gone', b)
  }

  putBridge(b: BridgeInfo): void {
    const known = this.bridges.get(b.id)
    // Przęsło rusza się co chwilę, a brzegi, droga i cała reszta mostu zostają na miejscu
    if (known && known.type === b.type && known.owner === b.owner) {
      known.lift = b.lift
      return
    }
    this.#keepBridge(b)
    this.emit('bridge', b)
  }

  removeBridge(id: number): void {
    const b = this.bridges.get(id)
    if (b) this.#loseBridge(b)
  }

  wezly(x: number, y: number): readonly Plyta[] {
    return this.spis.plyty(x, y)
  }

  porty(x: number, y: number, d: Dir): readonly Przeciecie[] {
    return this.spis.porty(x, y, d)
  }

  putWezel(w: Wezel): void {
    this.spis.add(w)
    this.mapa.zapomnij()
    this.emit('wezel', w)
    this.emit('tiles', zasieg(w))
  }

  removeWezel(id: number): void {
    const w = this.spis.all.get(id)
    if (!w) return
    this.spis.remove(id)
    this.mapa.zapomnij()
    this.emit('wezel-gone', w)
    this.emit('tiles', zasieg(w))
  }

  putWiadukt(w: Wiadukt): void {
    this.wiadukty.add(w)
    this.emit('wiadukt', w)
    this.emit('tiles', polaWiaduktu(w))
  }

  removeWiadukt(id: number): void {
    const w = this.wiadukty.all.get(id)
    if (!w) return
    this.wiadukty.remove(id)
    this.emit('wiadukt', w)
    this.emit('tiles', polaWiaduktu(w))
  }

  putSignal(s: SignalInfo): void {
    this.signals.set(signalKey(s), s)
    this.emit('signal', s)
  }

  removeSignal(x: number, y: number, dir: Dir): void {
    const s = this.signals.get(signalKey({x, y, dir}))
    if (!s) return
    this.signals.delete(signalKey(s))
    this.emit('signal-gone', s)
  }

  // --- Tragarze i taśmy ---

  putTasmy(tasmy: TasmaInfo[]): void {
    for (const t of tasmy) this.tasmy.set(tileKey(t.x, t.y), t)
    this.emit('tasmy', tasmy)
    this.emit('tiles', tasmy)
  }

  removeTasmy(flat: number[]): void {
    const tiles: Point[] = []
    for (let i = 0; i < flat.length; i += 2)
      if (this.tasmy.delete(tileKey(flat[i]!, flat[i + 1]!))) tiles.push({x: flat[i]!, y: flat[i + 1]!})
    if (!tiles.length) return
    this.emit('tasmy', tiles)
    this.emit('tiles', tiles)
  }

  tasma(x: number, y: number): TasmaInfo | undefined {
    return this.tasmy.get(tileKey(x, y))
  }

  /** Budynek albo przystanek z rampą, którego ściana stoi na tym polu: tam można dopiąć taśmę */
  koniecNa(x: number, y: number): number | null {
    const b = this.occupied(x, y) ? this.buildingsAt(x, y).find(one => one.solid)?.b : undefined
    if (b) return maTransport(buildingType(b.type)) ? b.id : null
    const s = this.stationOn(x, y)
    return s && maRampe(s) && polaPrzystanku(s).some(p => p.x === x && p.y === y) ? s.id : null
  }

  putPrzewoz(p: PrzewozInfo): void {
    this.przewozy.set(p.id, p)
    this.emit('przewoz', p)
  }

  removePrzewoz(id: number): void {
    if (this.przewozy.delete(id)) this.emit('przewoz-gone', id)
  }

  ruszyly(ladunki: readonly Ruszyl[]): void {
    this.emit('ruszyly', ladunki)
  }

  // --- Auta ---

  putAutos(autos: AutoInfo[]): void {
    for (const info of autos) {
      const {id, x, y, angle} = info
      const a: ParkedAuto = this.autos.get(id) ?? {info, x, y, z: info.z ?? 0, angle, tx: x, ty: y, tangle: angle, v: 0}
      a.info = info
      if (Math.hypot(x - a.x, y - a.y) > 6) Object.assign(a, {x, y, z: info.z ?? 0, angle})
      Object.assign(a, {tx: x, ty: y, tangle: angle})
      this.autos.set(id, a)
      this.emit('auto', a)
    }
  }

  removeAuto(id: number): void {
    if (this.autos.delete(id)) this.emit('auto-gone', id)
  }

  // --- Statki i ozdoby ---

  putStatki(statki: StatekInfo[]): void {
    for (const info of statki) {
      const {id, x, y, angle} = info
      const s: Boat = this.statki.get(id) ?? {info, x, y, angle, tx: x, ty: y, tangle: angle, v: 0, obok: {x: 0, y: 0, angle: 0}}
      s.info = info
      const type = statekType(info.type)
      const cel = info.rejs ? pozaRejsu(info.rejs, type, serverNow()) : {x, y, angle}
      if (Math.hypot(cel.x - s.x, cel.y - s.y) > 6) Object.assign(s, cel)
      const kat = s.angle - cel.angle
      s.obok = {x: s.x - cel.x, y: s.y - cel.y, angle: Math.atan2(Math.sin(kat), Math.cos(kat))}
      Object.assign(s, {tx: cel.x, ty: cel.y, tangle: cel.angle})
      if (info.rampa) this.rampy.opusc({id, x, y, angle, type, kon: info.rampa})
      else this.rampy.podnies(id)
      this.statki.set(id, s)
      this.emit('statek', s)
    }
  }

  removeStatek(id: number): void {
    this.rampy.podnies(id)
    if (this.statki.delete(id)) this.emit('statek-gone', id)
  }

  putOzdoby(ozdoby: OzdobaInfo[]): void {
    for (const o of ozdoby) {
      this.ozdoby.set(o.id, o)
      this.emit('ozdoba', o)
    }
  }

  removeOzdoba(id: number): void {
    const o = this.ozdoby.get(id)
    if (!o) return
    this.ozdoby.delete(id)
    this.emit('ozdoba-gone', o)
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
      const w: Walker = known ?? {info, x: info.x, y: info.y, z: info.z ?? 0, tx: info.x, ty: info.y, run: false, moving: false}
      w.info = info
      if (Math.hypot(info.x - w.x, info.y - w.y) > 6 || info.riding !== null) {
        w.x = info.x
        w.y = info.y
        w.z = info.z ?? 0
      }
      w.tx = info.x
      w.ty = info.y
      this.players.set(info.id, w)
      this.emit('player', w)
    }
  }

  /**
   * Własna postać zostaje zawsze. Jej ruchu serwer nie odsyła, więc `tx`, `ty` stoją tam, gdzie zaczęła:
   * po stu polach marszu wyglądałaby na kogoś z daleka i zniknęła, a nikt by jej już nie przywrócił.
   */
  removePlayer(id: number): void {
    if (id !== ui.me?.id) this.#forget(id)
  }

  #forget(id: number): void {
    if (this.players.delete(id)) this.emit('player-gone', id)
  }

  /** Toczy wszystkie pociągi tym samym kodem, którym liczy je serwer */
  step(dt: number): void {
    for (const t of this.moving.values()) {
      if (t.motion.v > 0 || t.motion.target > 0) advance(t.motion, dt)
      t.lag *= Math.exp(-dt * 5)
    }
    const now = serverNow()
    for (const s of this.statki.values()) if (s.info.rejs) this.#plyn(s, now, dt)
    for (const a of this.autos.values()) if (a.info.prom) this.#naPromie(a, a.info.prom)
  }

  /** Rejs z kapitanem liczy się z zegara, tak samo jak na serwerze */
  #plyn(s: Boat, now: number, dt: number): void {
    const {x, y, angle, v} = pozaRejsu(s.info.rejs!, statekType(s.info.type), now)
    const zostaje = Math.exp(-dt * 3)
    const {obok} = s
    obok.x *= zostaje
    obok.y *= zostaje
    obok.angle *= zostaje
    Object.assign(s, {x: x + obok.x, y: y + obok.y, angle: angle + obok.angle, tx: x, ty: y, tangle: angle, v})
  }

  /** Auto na pokładzie nie ma własnego ruchu: stoi tam, gdzie prom */
  #naPromie(a: ParkedAuto, {statek, u, v, a: kat}: NonNullable<AutoInfo['prom']>): void {
    const s = this.statki.get(statek)
    if (!s) return
    const {x, y} = wSwiecie(s, u, v)
    Object.assign(a, {x, y, z: 0, angle: s.angle + kat, tx: x, ty: y, tangle: s.angle + kat, v: 0})
  }
}

const signalKey = (s: {x: number; y: number; dir: Dir}): number => tileKey(s.x, s.y) * 8 + s.dir

export const tilesOfBridge = (b: {x: number; y: number; dir: Dir; n: number}): {x: number; y: number}[] =>
  Array.from({length: b.n}, (_, i) => ({x: b.x + DX[b.dir] * i, y: b.y + DY[b.dir] * i}))

/** Pola lądu przed mostem i za nim */
export const banksOf = (b: {x: number; y: number; dir: Dir; n: number}): {x: number; y: number}[] =>
  [-1, b.n].map(i => ({x: b.x + DX[b.dir] * i, y: b.y + DY[b.dir] * i}))

export const chunkCenter = (key: number): {x: number; y: number} => {
  const c = chunkOf(key)
  return {x: c.x * CHUNK + CHUNK / 2, y: c.y * CHUNK + CHUNK / 2}
}

export const world = new ClientWorld()

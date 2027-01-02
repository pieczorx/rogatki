import {PLOT, STATION_TOWN_REACH} from '../shared/balance.ts'
import {BIOME_IDS, type BiomeId} from '../shared/biomy.ts'
import {BUILDINGS, type BuildingType, buildingType} from '../shared/catalog/buildings.ts'
import {type BridgeType, bridgeType} from '../shared/catalog/mosty.ts'
import {wardrobeWith} from '../shared/catalog/rzeczy.ts'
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
  inWorld,
  PIETRO_TORU,
  type Point,
  SIDES,
  tileIndex,
  tileKey,
  tileOf,
  toChunk
} from '../shared/geo.ts'
import {czynny} from '../shared/budowy.ts'
import {APPEAL_REACH, type Around} from '../shared/czynsz.ts'
import {carMask, rogZajety} from '../shared/drogi.ts'
import {MinHeap} from '../shared/heap.ts'
import {headTile} from '../shared/motion.ts'
import {wolnaNazwa} from '../shared/names.ts'
import {hash, sequence} from '../shared/random.ts'
import {stopTypeOf} from '../shared/catalog/przystanki.ts'
import {statekType} from '../shared/catalog/statki.ts'
import {Przody} from '../shared/naSkosie.ts'
import {cellsOf} from '../shared/obrys.ts'
import {pelnyZbiornik} from '../shared/paliwo.ts'
import {TRADERS} from '../shared/handel.ts'
import {type NaPromie, Rampy} from '../shared/poklady.ts'
import {obrys, polaToru, przejscie, type Stojacy} from '../shared/przystanki.ts'
import {MapaPasow, type PasyView, type Plyta, type Przeciecie} from '../shared/pasy.ts'
import {DRUT_KOLEI, DRUT_ULICY, kierunekSciezki, type Layer, type Szyny, type TileView, type TrackError} from '../shared/rail.ts'
import {zTekstu} from '../shared/szlak.ts'
import {stok} from '../shared/ukladanie.ts'
import {
  type Deposit,
  isBuildable,
  isWater,
  type Terrain,
  type Village,
  VILLAGE_REACH,
  VILLAGE_SHOP_TYPES,
  WorldGen
} from '../shared/worldgen.ts'
import {bezToru, naPasach, SpisWezlow, szkicNaMapie, type Wezel, zasieg} from '../shared/wezly.ts'
import {dol, gora, polaWiaduktu, type PoleWiaduktu, poziomu, SpisWiaduktow, type Wiadukt, zastawia} from '../shared/wiadukty.ts'
import {wiaduktType} from '../shared/catalog/wiadukty.ts'
import {maRampe, maTransport} from '../shared/transport.ts'
import {wSwietle} from '../shared/zegluga.ts'
import {type LandView, plotAt, plotsUnder} from '../shared/ziemia.ts'
import {WOLNO_PO_TORZE} from '../shared/zywioly.ts'
import type {Abonament} from './abonament.ts'
import type {Baner} from './banery.ts'
import type {Bilet} from './bilet-stan.ts'
import type {Kod} from './kody.ts'
import type {Account} from './konta.ts'
import {aimAtStops, findGoal, leaveRoads, moveToNewWorld, repriceLevel, unfill, WORLD_VERSION} from './migracja.ts'
import type {Changes, Kind, Store} from './store.ts'
import {
  type Auto,
  type Bridge,
  type Building,
  type Crossing,
  type Delivery,
  type Transport,
  freshHobby,
  type Obstacle,
  type Ozdoba,
  type Parcel,
  type Player,
  type Signal,
  type Station,
  type Statek,
  type Tasma,
  type Town,
  type Tragarze,
  type Train
} from './types.ts'
import type {JednaStrona} from './sim/strzalki.ts'
import type {Zakup} from './zakupy.ts'
import {JEDNOKIERUNKOWE, MOST, PRZEJAZD, SEMAFOR, semaforNa, STRZALKA, USZKODZONE, WIADUKT, Znaki} from './znaki.ts'

type LayerName = 'rail' | 'tram' | 'road' | 'wire' | 'surface'
/** Początek klucza postaci, którą ktoś usunął razem z kontem */
export const ERASED = 'usunieta-'

const LAYERS: readonly LayerName[] = ['rail', 'tram', 'road', 'wire', 'surface']
/** Znacznik warstwy `pasy`. Leży za właścicielem toru, więc kawałki zapisane, zanim powstała, czytają się bez zmian. */
const PASY_FLAG = 1 << (LAYERS.length + 1)
/** I właściciela drutów nad jezdnią, tak samo na końcu */
const SIEC_FLAG = 1 << (LAYERS.length + 2)

export interface Chunk {
  key: number
  cx: number
  cy: number
  kind: Uint8Array
  rail: Uint8Array | null
  tram: Uint8Array | null
  road: Uint8Array | null
  wire: Uint8Array | null
  /** Numer nawierzchni drogi */
  surface: Uint8Array | null
  /** Kto położył tor na polu; kolej i tramwaj na jednym polu mają wspólnego właściciela */
  owner: Uint32Array | null
  /** Przekrój drogi i miejsce pola w nim, patrz pasy.ts; zero to zwykła droga */
  pasy: Uint16Array | null
  /** Kto powiesił druty trolejbusowe */
  siec: Uint32Array | null
  /** Rośnie, gdy coś się tu zmieni w torach, drutach, semaforach albo wiaduktach */
  tory: number
}

/** Co razem dają budynki miejscowości */
export interface TownSums {
  housing: number
  jobs: number
  mood: number
  /** Tylu mieszkańców potrzebują wszystkie usługi, żeby zarabiać na pełnych obrotach */
  customers: number
  /** Ilu turystów na minutę chce tu przyjechać */
  visitors: number
  /** Domy graczy i chaty gminy: ludzie najpierw pytają o te pierwsze */
  homes: Building[]
  huts: Building[]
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

const NONE: Building[] = []
const NIC: ReadonlySet<Auto> = new Set()
/** Po tylu turach zapisu w bazie jest każde położenie, czyli najdalej po kilkunastu sekundach */
const TURNS = 5
/** Tyle zapis może zająć w jednym takcie */
const SLICE_MS = 4

const addTo = <T>(map: Map<number, Set<T>>, key: number, id: T): void => {
  const set = map.get(key)
  if (set) set.add(id)
  else map.set(key, new Set([id]))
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
  if (c.pasy) {
    flags |= PASY_FLAG
    parts.push(new Uint8Array(c.pasy.buffer, c.pasy.byteOffset, c.pasy.byteLength))
  }
  if (c.siec) {
    flags |= SIEC_FLAG
    parts.push(new Uint8Array(c.siec.buffer, c.siec.byteOffset, c.siec.byteLength))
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
  if (data[0]! & (1 << LAYERS.length)) c.owner = new Uint32Array(data.slice(at, (at += CHUNK_TILES * 4)).buffer)
  if (data[0]! & PASY_FLAG) c.pasy = new Uint16Array(data.slice(at, (at += CHUNK_TILES * 2)).buffer)
  if (data[0]! & SIEC_FLAG) c.siec = new Uint32Array(data.slice(at, at + CHUNK_TILES * 4).buffer)
}

const underDeposit = ({x, y}: Point): Point[] => [0, 1, 2, 3].map(i => ({x: x + (i & 1), y: y + (i >> 1)}))

/** Tylu ludzi mieszka na start w każdej chacie wsi z generatora */
const VILLAGERS = 5
/** Tak daleko od środka wsi szuka się miejsca na sklep, którego przy jej zakładaniu jeszcze nie było w grze */
const SHOP_REACH = 12

/** Cały stan gry w pamięci. Pilnuje spójności indeksów i tego, co trzeba dopisać do bazy, ale nie zna zasad gry. */
export class World implements TileView, LandView, PasyView {
  readonly gen: WorldGen
  readonly store: Store
  readonly players = new Map<number, Player>()
  readonly towns = new Map<number, Town>()
  /** Miejscowości, w których ktoś ma więcej od burmistrza: tylko w nich czas może zmienić władzę */
  readonly contested = new Set<Town>()
  /** Miejscowości, które proponują komuś połączenie i czekają na odpowiedź */
  readonly proposing = new Set<Town>()
  readonly buildings = new Map<number, Building>()
  readonly stations = new Map<number, Station>()
  readonly trains = new Map<number, Train>()
  /** Pojazdy, których nie ma na mapie: czekają u właściciela, aż laweta dowiezie je na przystanek */
  readonly garaz = new Map<number, Train>()
  readonly crossings = new Map<number, Crossing>()
  readonly obstacles = new Map<number, Obstacle>()
  /** Klucz działki -> akt własności */
  readonly parcels = new Map<number, Parcel>()
  readonly bridges = new Map<number, Bridge>()
  readonly signals = new Map<number, Signal>()
  readonly autos = new Map<number, Auto>()
  readonly deliveries = new Map<number, Delivery>()
  /** Towar w drodze do magazynów */
  readonly transporty = new Map<number, Transport>()
  readonly tragarze = new Map<number, Tragarze>()
  /** Klucz pola -> taśma, która tam leży */
  readonly tasmy = new Map<number, Tasma>()
  readonly tasmaGrid = new Grid()
  readonly statki = new Map<number, Statek>()
  readonly ozdoby = new Map<number, Ozdoba>()
  /** Zapłacone prawdziwymi pieniędzmi i to, co jeszcze czeka na wpłatę */
  readonly zakupy = new Map<number, Zakup>()
  readonly banery = new Map<number, Baner>()
  /** Numer gracza -> jego bilet miesięczny */
  readonly bilety = new Map<number, Bilet>()
  readonly abonamenty = new Map<number, Abonament>()
  readonly kody = new Map<number, Kod>()

  readonly buildingGrid = new Grid()
  readonly stationGrid = new Grid()
  readonly crossingGrid = new Grid()
  readonly signalGrid = new Grid()
  readonly autoGrid = new Grid()
  readonly statekGrid = new Grid()
  readonly ozdobaGrid = new Grid()
  readonly townGrid = new Grid()
  /** Pociągi według pola, na którym jest czoło */
  readonly trainGrid = new Grid()
  readonly bridgeGrid = new Grid()
  readonly townBuildings = new Map<number, Set<number>>()
  readonly plots = new Map<number, number>()
  /** Pole zajęte przez budynek albo dworzec -> id; stacje mają numery ujemne */
  readonly occupied = new Map<number, number>()
  /** Pole pod budynkiem, którym da się przejechać (łuk wieży, brama) -> id budynku */
  readonly roofed = new Map<number, number>()
  /** Przody domów, które stoją frontem do drogi na skos */
  readonly przody = new Przody()
  /** Przejazdy, mosty, semafory i pociągi na polach, dla tych, którzy pytają o nie co takt */
  readonly znaki = new Znaki()
  /** Pole wody -> most nad nim */
  readonly bridgeAt = new Map<number, number>()
  /** Działka -> budynki, które choć jednym polem na niej stoją */
  readonly plotBuildings = new Map<number, Set<number>>()
  /** Gracz -> jego budynki, działki i przystanki */
  readonly estates = new Map<number, Set<number>>()
  readonly land = new Map<number, Set<number>>()
  readonly stops = new Map<number, Set<number>>()
  /** Rośnie, gdy przybędzie albo ubędzie semafor */
  signalsVersion = 0
  /** Te z semaforów, które są znakami kierunku, i pola, którymi przez nie jeździ się tylko w jedną stronę (sim/strzalki.ts) */
  readonly strzalki = new Set<Signal>()
  jednaStrona: Record<Szyny, Map<number, JednaStrona>> = {rail: new Map(), tram: new Map()}
  /** Rośnie, gdy przybędzie albo ubędzie przystanek: kursy, które układają się same, wiedzą, że trzeba zajrzeć */
  stationsVersion = 0
  /** Rośnie, gdy zmieni się coś, co wymienia się towarem: zakład, magazyn albo przystanek */
  wezlyVersion = 0
  /** Rośnie, gdy ktoś zmieni, jakie towary przyjmuje jego przystanek: kurs towarowego może teraz prowadzić gdzie indziej */
  odmowyVersion = 0
  /** Gracz -> jego drobiazgi */
  readonly trinkets = new Map<number, Set<number>>()
  /** Akty własności według terminu. Wpisy przedłużonych działek zostają i odpadają dopiero, gdy przyjdzie ich pora. */
  readonly deeds = new MinHeap()
  /** Policzona atrakcyjność okolicy budynku; kasowana, gdy obok coś się zmieni */
  readonly appeals = new Map<number, Around>()
  /** Kurs kapitana -> statek, którym płynie */
  readonly promy = new Map<number, Statek>()
  /** Statki, które wożą auta: tylko one mają rampę */
  readonly samochodowe = new Set<Statek>()
  readonly rampy = new Rampy()
  /** Statek -> auta przypięte do jego pokładu */
  readonly #naPokladach = new Map<number, Set<Auto>>()
  /** Pola wody, na których coś stanęło albo znikło: trasy statków zaglądają tu co takt */
  readonly zmianyWody: Point[] = []
  readonly deposits = new Map<number, Deposit>()
  /** Pola ropy pod wodą. Osobno, bo złoże na lądzie zagradza drogę, a nad ropą da się przepłynąć. */
  readonly ropa = new Map<number, Deposit>()
  /** Złoże -> czy leży pod drogą, torem albo domem, więc go nie ma */
  readonly #buried = new Map<number, boolean>()
  /** Pole toru albo jezdni przy peronie -> przystanek; długi peron ma ich kilka */
  readonly stationAt = new Map<number, number>()
  readonly #najazdy = new Map<number, 'pieszo' | 'auto'>()
  readonly playersByKey = new Map<string, number>()
  readonly konta = new Map<number, Account>()
  /** Fabryki i kopalnie, żeby co sekundę nie przeglądać wszystkich domów */
  readonly industry = new Set<number>()
  readonly sklady = new Set<number>()
  /** Latarnie na morzu, przy których statkom nie przeszkadza pogoda */
  readonly latarnie = new Set<number>()
  /** Budynki, które coś robią dla okolicy */
  readonly effectGrid = new Grid()
  /** Budowy według chwili otwarcia. Wpisy zburzonych zostają i odpadają dopiero, gdy przyjdzie ich pora. */
  readonly budowy = new MinHeap()
  /** Obserwatoria i biblioteki, które jeszcze nie pokazały swojej mapy */
  readonly lookouts = new Set<number>()
  /** Policzone sumy budynków miasta; kasowane po każdej zmianie zabudowy */
  readonly townSums = new Map<number, TownSums>()
  /** Ile kto ma w mieście w ziemi i budynkach; kasowane po każdej zmianie zabudowy, granic i właściciela działki */
  readonly townShares = new Map<number, ReadonlyMap<number, number>>()

  /** Ronda, estakady i węzły */
  readonly spis = new SpisWezlow(this)
  readonly wiadukty = new SpisWiaduktow()
  readonly wiaduktGrid = new Grid()
  /** Pasy ruchu policzone z warstw drogi */
  readonly mapa = new MapaPasow(this)
  /** Pole drogi -> do kiedy jest odśnieżone; nie trafia do bazy, bo śnieg i tak spadnie znowu */
  readonly plowed = new Map<number, number>()
  /** Dom -> czy stoi blisko wody; woda się nie zmienia, więc liczymy raz */
  readonly shores = new Map<number, boolean>()
  /** Zegar gry; bez niego auta jeżdżą jak w zwykły, suchy dzień */
  now: number | undefined

  readonly #chunks = new Map<number, Chunk>()
  /** Numer krainy powiększony o jeden; zero znaczy, że nikt jeszcze nie pytał */
  readonly #biomes = new Map<number, Uint8Array>()
  readonly #sites = new Set<number>()
  /** Kawałek -> ronda i węzły, które na niego zachodzą */
  readonly #wezly = new Map<number, Set<number>>()
  readonly #heads = new Map<number, Point>()
  readonly #dirtyChunks = new Set<Chunk>()
  readonly #dirty = new Map<Kind, Map<number, object>>()
  readonly #removed = new Map<Kind, Set<number>>()
  /** Co się tylko przesunęło: idzie do bazy po trochu, najdawniejsze najpierw */
  readonly #moved = new Map<Kind, Map<number, {id: number}>>()
  #writing: Generator<void> | null = null
  #meta: Record<string, string> = {}
  #nextId: number
  #last: Chunk | null = null
  /** Miasto, przy którym pojawiają się nowe osoby */
  spawnTown: number | null

  constructor(store: Store, seed = 2026) {
    this.store = store
    if (moveToNewWorld(store)) console.log('Nowe zasady, nowa mapa: gracze zostają, stary świat leży w pliku obok bazy')
    const saved = store.meta('ziarno')
    this.gen = new WorldGen(saved === null ? seed : Number(saved))
    if (saved === null) Object.assign(this.#meta, {ziarno: String(seed), swiat: String(WORLD_VERSION)})
    this.#nextId = Number(store.meta('id') ?? 1)
    const spawn = store.meta('start')
    this.spawnTown = spawn ? Number(spawn) : null

    const cheapLevels = this.noted('poziomy', 1) < 2
    if (cheapLevels) this.note('poziomy', 2)
    for (const saved of store.all<Player>('gracz')) {
      const p = {...saved, ...freshHobby(), ...saved}
      // Kto był w pociągu, gdy serwer padł, wraca na nogi obok niego
      if (p.statek != null) p.deck = p.statek
      p.riding = p.auto = p.statek = p.wanted = null
      delete p.na
      delete p.wisi
      p.wardrobe = wardrobeWith(p.wardrobe, p.look)
      unfill(p)
      if (cheapLevels) repriceLevel(p)
      findGoal(p)
      this.players.set(p.id, p)
      this.playersByKey.set(p.key, p.id)
      // Razem z notatką wyżej, inaczej po awarii ktoś zostałby przeliczony dwa razy albo wcale
      if (cheapLevels) this.touch('gracz', p)
    }
    for (const a of store.all<Account>('konto')) {
      this.konta.set(a.id, a)
      for (const d of a.devices) this.playersByKey.set(d.key, a.player)
    }
    for (const t of store.all<Town>('miasto')) this.#indexTown(t)
    for (const b of store.all<Building>('budynek')) this.#indexBuilding(b)
    for (const s of store.all<Station>('stacja')) this.#indexStation(s)
    for (const c of store.all<Crossing>('przejazd')) this.#indexCrossing(c)
    for (const p of store.all<Parcel>('dzialka')) this.#indexParcel(p)
    for (const b of store.all<Bridge>('most')) {
      // Zapis mógł zastać przęsło w górze, a statku, na który czekało, dawno tu nie ma
      delete b.lift
      this.#indexBridge(b)
    }
    for (const w of store.all<Wezel>('wezel')) this.#indexWezel(w)
    for (const w of store.all<Wiadukt>('wiadukt')) this.#indexWiadukt(w)
    for (const s of store.all<Signal>('semafor')) this.#indexSignal(s)
    for (const a of store.all<Auto>('auto')) {
      a.driver = null
      a.v = 0
      a.siren = false
      this.#indexAuto(a)
    }
    for (const d of store.all<Delivery>('przesylka')) this.deliveries.set(d.id, d)
    for (const d of store.all<Transport>('transport')) this.transporty.set(d.id, d)
    for (const t of store.all<Tragarze>('tragarze')) this.tragarze.set(t.id, t)
    for (const t of store.all<Tasma>('tasma')) this.#indexTasma(t)
    for (const s of store.all<Statek>('statek')) {
      s.helm = null
      s.v = 0
      this.#indexStatek(s)
    }
    for (const o of store.all<Ozdoba>('ozdoba')) this.#indexOzdoba(o)
    for (const z of store.all<Zakup>('zakup')) this.zakupy.set(z.id, z)
    for (const b of store.all<Baner>('baner')) this.banery.set(b.id, b)
    for (const b of store.all<Bilet>('bilet')) this.bilety.set(b.id, b)
    for (const a of store.all<Abonament>('abonament')) this.abonamenty.set(a.id, a)
    for (const k of store.all<Kod>('kod')) this.kody.set(k.id, k)
    for (const t of store.all<Train>('pociag')) {
      if (t.driver?.kind === 'gracz') t.driver = null
      if (t.garaz) {
        this.garaz.set(t.id, t)
        continue
      }
      const saved: unknown = t.motion.szlak
      if (typeof saved === 'string') t.motion.szlak = zTekstu(saved, this.mapa)
      this.trains.set(t.id, t)
      this.placeTrain(t)
    }
    aimAtStops(this)
    this.#addShops()
    leaveRoads(this)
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

  /** Czy `owner` pozwolił tej osobie ruszać swoje rzeczy */
  zgoda(owner: number, who: number): boolean {
    return this.players.get(owner)?.zgody.includes(who) ?? false
  }

  // --- Zapis ---

  touch(kind: Kind, thing: {id: number}): void {
    // Kurs kapitana zapisuje się razem ze statkiem, więc jedno nie zostanie bez drugiego
    const statek = kind === 'pociag' ? this.promy.get(thing.id) : undefined
    if (statek) return this.#touch('statek', statek.id, statek)
    if (kind === 'pociag' && this.#sprzedany(thing)) return
    this.#touch(kind, thing.id, thing)
  }

  /** Ktoś mógł jeszcze na niego czekać i go przestawić, a zapisany po sprzedaży wracałby na listę po restarcie serwera */
  #sprzedany(thing: {id: number}): boolean {
    return this.trains.get(thing.id) !== thing && this.garaz.get(thing.id) !== thing
  }

  /**
   * Zmieniło się tylko położenie. Tłum i pociągi w drodze robią to bez przerwy, a po awarii nikomu nie zaszkodzi
   * parę sekund spaceru od nowa, więc baza dowiaduje się o tym rzadziej niż o pieniądzach.
   */
  moved(kind: Kind, thing: {id: number}): void {
    if (this.#dirty.get(kind)?.has(thing.id) || (kind === 'gracz' && this.players.get(thing.id) !== thing)) return
    if (kind === 'pociag' && this.#sprzedany(thing)) return
    const map = this.#moved.get(kind)
    if (map) map.set(thing.id, thing)
    else this.#moved.set(kind, new Map([[thing.id, thing]]))
  }

  /** Wykreśla z bazy rzecz, której nie ma w żadnym indeksie świata */
  forget(kind: Kind, id: number): void {
    this.#forget(kind, id)
  }

  #touch(kind: Kind, id: number, thing: object): void {
    // Postać wcielona w inną mogła zostać w czyjejś pamięci podręcznej, ale do bazy już nie wraca
    if (kind === 'gracz' && this.players.get(id) !== thing) return
    // Przebudowany budynek zachowuje numer: skasowany przed chwilą wraca, więc zapis nie może go usunąć
    this.#removed.get(kind)?.delete(id)
    this.#moved.get(kind)?.delete(id)
    const map = this.#dirty.get(kind)
    if (map) map.set(id, thing)
    else this.#dirty.set(kind, new Map([[id, thing]]))
  }

  #forget(kind: Kind, id: number): void {
    this.#dirty.get(kind)?.delete(id)
    this.#moved.get(kind)?.delete(id)
    const set = this.#removed.get(kind)
    if (set) set.add(id)
    else this.#removed.set(kind, new Set([id]))
  }

  get unsaved(): number {
    let n = this.#dirtyChunks.size + Object.keys(this.#meta).length
    for (const m of [...this.#dirty.values(), ...this.#moved.values()]) n += m.size
    for (const s of this.#removed.values()) n += s.size
    return n
  }

  /** Zapisuje wszystko od razu */
  save(): void {
    while (this.#writing) this.saveSome(Infinity)
    for (const [kind, things] of this.#moved) for (const [id, thing] of things) this.#touch(kind, id, thing)
    if (!this.unsaved) return
    for (const job = this.#write(false); !job.next().done;);
  }

  /** Zapis po odrobinie, najwyżej `ms` naraz, żeby gra nie stanęła. Zwraca true, gdy wszystko z tej tury jest już w bazie. */
  saveSome(ms = SLICE_MS): boolean {
    if (!this.#writing && !this.unsaved) return true
    this.#writing ??= this.#write(true)
    const until = performance.now() + ms
    try {
      do {
        if (!this.#writing.next().done) continue
        this.#writing = null
        return true
      } while (performance.now() < until)
      return false
    } catch (error) {
      this.#writing = null
      throw error
    }
  }

  /** Część tego, co się przesunęło: tyle, żeby każde położenie trafiło do bazy najdalej po `TURNS` turach */
  *#oldest(taken: [Kind, {id: number}][]): Generator<readonly [Kind, number, object]> {
    for (const [kind, things] of this.#moved) {
      let left = Math.ceil(things.size / TURNS)
      for (const [id, thing] of things) {
        if (left-- <= 0) break
        things.delete(id)
        taken.push([kind, thing])
        yield [kind, id, thing]
      }
    }
  }

  *#write(movement: boolean): Generator<void> {
    const chunks = [...this.#dirtyChunks]
    const changes: Changes = {
      meta: this.#meta,
      chunks: new Map(chunks.map(c => [c.key, packChunk(c)])),
      put: new Map(this.#dirty),
      remove: new Map(this.#removed)
    }
    this.#meta = {}
    this.#dirtyChunks.clear()
    this.#dirty.clear()
    this.#removed.clear()
    const taken: [Kind, {id: number}][] = []
    let done = false
    try {
      if (movement) yield* this.store.write(changes, this.#oldest(taken))
      else this.store.save(changes)
      done = true
    } finally {
      if (!done) {
        this.#takeBack(changes, chunks)
        for (const [kind, thing] of taken) if (!this.#removed.get(kind)?.has(thing.id)) this.moved(kind, thing)
      }
    }
  }

  /** Zapis się nie udał: jego zmiany czekają na następny razem z tymi, które przyszły później */
  #takeBack({meta, put, remove}: Changes, chunks: readonly Chunk[]): void {
    this.#meta = {...meta, ...this.#meta}
    for (const c of chunks) this.#dirtyChunks.add(c)
    for (const [kind, things] of put) for (const [id, thing] of things) if (!this.#removed.get(kind)?.has(id)) this.#touch(kind, id, thing)
    for (const [kind, ids] of remove) for (const id of ids) if (!this.#dirty.get(kind)?.has(id)) this.#forget(kind, id)
  }

  // --- Kawałki ---

  chunk(cx: number, cy: number): Chunk {
    const key = chunkKey(cx, cy)
    const known = this.#chunks.get(key)
    if (known) return known
    const c: Chunk = {
      key,
      cx,
      cy,
      kind: this.gen.kinds(cx, cy),
      rail: null,
      tram: null,
      road: null,
      wire: null,
      surface: null,
      owner: null,
      pasy: null,
      siec: null,
      tory: 0
    }
    this.#chunks.set(key, c)
    const saved = this.store.chunk(key)
    if (saved) unpackChunk(c, saved)
    else {
      c.road = this.gen.roads(cx, cy)
      c.surface = this.gen.surface(cx, cy)
    }
    const x0 = cx * CHUNK
    const y0 = cy * CHUNK
    for (const v of this.#villagesBy(cx, cy)) this.#settle(v)
    for (const d of this.gen.depositsIn(x0 - 1, y0 - 1, x0 + CHUNK, y0 + CHUNK))
      if (!this.buried(d)) for (const q of underDeposit(d)) this.deposits.set(tileKey(q.x, q.y), d)
    for (const d of this.gen.ropaIn(x0 - 1, y0 - 1, x0 + CHUNK, y0 + CHUNK))
      for (const q of underDeposit(d)) this.ropa.set(tileKey(q.x, q.y), d)
    return c
  }

  /**
   * Generator kładzie złoża, nie patrząc na szosy, a przez stos drewna nikt nie przejedzie. Takiego złoża po prostu nie ma,
   * chyba że ktoś już na nim pracuje. Odpowiedź zapada raz, bo znikająca albo wracająca sterta zaskoczyłaby każdego.
   */
  buried(d: Deposit): boolean {
    let gone = this.#buried.get(d.site)
    if (gone !== undefined) return gone
    const tiles = underDeposit(d)
    const mined = tiles.some(({x, y}) => {
      const b = this.buildings.get(this.occupied.get(tileKey(x, y)) ?? -1)
      return b !== undefined && buildingType(b.type).deposit !== undefined
    })
    gone = !mined && tiles.some(({x, y}) => this.occupied.has(tileKey(x, y)) || (this.road(x, y) | this.rail(x, y) | this.tram(x, y)) !== 0)
    this.#buried.set(d.site, gone)
    return gone
  }

  /** Złoża z generatora, których w tym kawałku nie ma: klient liczy generator sam, a o drogach u sąsiada nie wie */
  buriedIn(cx: number, cy: number): number[] {
    const [x, y] = [cx * CHUNK, cy * CHUNK]
    return this.gen
      .depositsIn(x - 1, y - 1, x + CHUNK, y + CHUNK)
      .filter(d => this.buried(d))
      .map(d => d.site)
  }

  #villagesBy(cx: number, cy: number): Village[] {
    const reach = VILLAGE_REACH + 1
    const [x, y] = [cx * CHUNK, cy * CHUNK]
    return this.gen.villagesIn(x - reach, y - reach, x + CHUNK + reach, y + CHUNK + reach)
  }

  /** Czy ten kawałek już powstał, choćby czekał jeszcze w bazie */
  znany(key: number): boolean {
    if (this.#chunks.has(key)) return true
    if (!this.store.chunk(key)) return false
    const {x, y} = chunkOf(key)
    this.chunk(x, y)
    return true
  }

  /** Czy o pola tego kawałka można pytać od ręki; pierwsze pytanie o inny układa go od zera, a to trwa kilkanaście milisekund */
  wPamieci(key: number): boolean {
    return this.#chunks.has(key)
  }

  /** To samo co `chunk`, tylko z przerwami: szosy wytyczają się po jednej, więc nikomu nie staje od tego gra */
  *prepare(cx: number, cy: number): Generator<void> {
    const key = chunkKey(cx, cy)
    if (!this.#chunks.has(key) && !this.store.chunk(key)) {
      yield* this.gen.pave(cx, cy)
      // Wieś stawia sklepy obok drogi, więc pyta też o drogi z sąsiednich kawałków
      for (const v of this.#villagesBy(cx, cy)) {
        if (this.#sites.has(v.site)) continue
        for (const x of [v.x - VILLAGE_REACH, v.x + VILLAGE_REACH])
          for (const y of [v.y - VILLAGE_REACH, v.y + VILLAGE_REACH]) yield* this.gen.pave(toChunk(x), toChunk(y))
      }
      // Złoże na skraju zagląda na szosy u sąsiada
      const [x, y] = [cx * CHUNK, cy * CHUNK]
      const obok = new Set(
        this.gen.depositsIn(x - 1, y - 1, x + CHUNK, y + CHUNK).flatMap(d => underDeposit(d).map(q => chunkAt(q.x, q.y)))
      )
      for (const k of obok) {
        const {x, y} = chunkOf(k)
        if (!this.#chunks.has(k)) yield* this.gen.pave(x, y)
      }
    }
    this.chunk(cx, cy)
  }

  #tile(x: number, y: number): Chunk {
    const last = this.#last
    const cx = toChunk(x)
    const cy = toChunk(y)
    if (last && last.cx === cx && last.cy === cy) return last
    return (this.#last = this.chunk(cx, cy))
  }

  kawalek(x: number, y: number): Chunk {
    return this.#tile(x, y)
  }

  kind(x: number, y: number): Terrain {
    return this.#tile(x, y).kind[tileIndex(x, y)] as Terrain
  }

  /** Kraina się nie zmienia, a liczy się długo i pyta o nią każdy krok gracza */
  corner(x: number, y: number): number {
    return this.gen.height(x, y)
  }

  biome(x: number, y: number): BiomeId {
    if (!inWorld(x, y)) return this.gen.biome(x, y)
    const key = chunkAt(x, y)
    let cell = this.#biomes.get(key)
    if (!cell) this.#biomes.set(key, (cell = new Uint8Array(CHUNK_TILES)))
    const i = tileIndex(x, y)
    const known = cell[i]!
    if (known) return BIOME_IDS[known - 1]!
    const id = this.gen.biome(x, y)
    cell[i] = BIOME_IDS.indexOf(id) + 1
    return id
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

  /** Drut nad torem kolejowym; na tym samym polu może wisieć osobno sieć trolejbusowa */
  wire(x: number, y: number): number {
    return this.druty(x, y) & DRUT_KOLEI
  }

  /** Dwa druty trolejbusu nad jezdnią */
  siec(x: number, y: number): boolean {
    return (this.druty(x, y) & DRUT_ULICY) !== 0
  }

  siecOwner(x: number, y: number): number {
    return this.#tile(x, y).siec?.[tileIndex(x, y)] ?? 0
  }

  /** Wiesza druty trolejbusowe jako `owner` albo je zdejmuje, gdy to zero */
  setSiec(x: number, y: number, owner: number): void {
    this.setDrut(x, y, DRUT_ULICY, owner !== 0)
    const c = this.#tile(x, y)
    c.siec ??= new Uint32Array(CHUNK_TILES)
    c.siec[tileIndex(x, y)] = owner
  }

  /** Cała warstwa drutów, bit po bicie, z rail.ts */
  druty(x: number, y: number): number {
    return this.#tile(x, y).wire?.[tileIndex(x, y)] ?? 0
  }

  setDrut(x: number, y: number, bit: number, on: boolean): void {
    const now = this.druty(x, y)
    this.setTile('wire', x, y, on ? now | bit : now & ~bit)
  }

  surface(x: number, y: number): number {
    return this.#tile(x, y).surface?.[tileIndex(x, y)] ?? 0
  }

  /** Zapis przekroju drogi, z pasy.ts */
  pasy(x: number, y: number): number {
    return this.#tile(x, y).pasy?.[tileIndex(x, y)] ?? 0
  }

  people(x: number, y: number): number {
    return this.townAt(x, y)?.population ?? 0
  }

  /** Wszystkie połączenia pola, a z `d` tylko te z poziomu, po którym jedzie się w tę stronę */
  mask(layer: Layer, x: number, y: number, d?: Dir | null): number {
    if (layer === 'woda') return 0
    const mask = layer === 'rail' ? this.rail(x, y) : layer === 'tram' ? this.tram(x, y) : carMask(this, x, y)
    return d == null || !(this.znaki.at(x, y) & WIADUKT) ? mask : poziomu(this.wiadukty.na(x, y), layer, mask, d)
  }

  /** Czy kto jedzie przez to pole w kierunku `d`, jedzie nad nim, wiaduktem */
  gora(layer: Layer, x: number, y: number, d: Dir | null): boolean {
    return d !== null && (this.znaki.at(x, y) & WIADUKT) !== 0 && gora(this.wiadukty.na(x, y), layer, d)
  }

  /** Klucz toru, po którym jedzie się przez to pole w kierunku `d`: na wiadukcie i pod nim to dwa różne miejsca */
  klucz(layer: Layer, x: number, y: number, d: Dir | null): number {
    return this.gora(layer, x, y, d) ? tileKey(x, y) + PIETRO_TORU : tileKey(x, y)
  }

  /** Klucze kolejnych pól ścieżki; o poziomie decyduje to, skąd się na pole weszło */
  kluczeSciezki(layer: Layer, path: readonly Point[]): number[] {
    return path.map((q, i) => this.klucz(layer, q.x, q.y, kierunekSciezki(path, i)))
  }

  /** Czy kto jedzie przez to pole w kierunku `d`, jedzie pod prąd znaku kierunku */
  podZnak(layer: Layer, x: number, y: number, d: Dir | null): boolean {
    if (d === null || !(this.znaki.at(x, y) & JEDNOKIERUNKOWE) || layer === 'bus' || layer === 'woda') return false
    const tu = this.jednaStrona[layer].get(this.klucz(layer, x, y, d))
    return tu !== undefined && tu.d !== d
  }

  /** Numer znaku, który nie pozwala wyjechać z tego pola w kierunku `d`; null, gdy wolno */
  zakaz(layer: Layer, x: number, y: number, d: Dir): number | null {
    if (layer === 'bus' || layer === 'woda') return null
    const [nx, ny] = [x + DX[d], y + DY[d]]
    if (this.podZnak(layer, nx, ny, d)) return this.jednaStrona[layer].get(this.klucz(layer, nx, ny, d))!.znak
    if (!(this.znaki.at(x, y) & JEDNOKIERUNKOWE)) return null
    // Z pierwszego pola odcinka cofa się już na zwrotnicę, a ta nie należy do żadnej strony
    const tu = this.jednaStrona[layer].get(this.klucz(layer, x, y, d))
    return tu?.d === opposite(d) ? tu.znak : null
  }

  /** Czy nad tym torem wisi drut */
  drut(layer: Layer, x: number, y: number, d: Dir | null): boolean {
    return (this.wire(x, y) & (this.gora(layer, x, y, d) ? 2 : 1)) !== 0
  }

  /** Właściciel toru, po którym jedzie się przez to pole w kierunku `d` */
  wlascicielToru(layer: Layer, x: number, y: number, d: Dir | null): number {
    return this.gora(layer, x, y, d) ? this.wiadukty.na(x, y)!.w.owner : this.trackOwner(x, y)
  }

  /** Właściciel toru o tym kluczu */
  wlascicielKlucza(key: number): number {
    const {x, y} = tileOf(key)
    return key & PIETRO_TORU ? (this.wiadukty.na(x, y)?.w.owner ?? 0) : this.trackOwner(x, y)
  }

  /** Tor uszkodzony przez żywioł: zostaje na swoim miejscu, tylko jeździ się po nim powoli */
  uszkodzTor(x: number, y: number, on: boolean): void {
    this.znaki.put(x, y, USZKODZONE, on)
  }

  /** Jaką część zwykłej prędkości wytrzyma most, wiadukt albo uszkodzony tor, po którym się tędy jedzie */
  tempoMostu(layer: Layer, x: number, y: number, d: Dir | null): number {
    const most = this.gora(layer, x, y, d) ? wiaduktType(this.wiadukty.na(x, y)!.w.type).speed : (this.bridge(x, y)?.type.speed ?? 1)
    return this.znaki.at(x, y) & USZKODZONE ? Math.min(WOLNO_PO_TORZE, most) : most
  }

  /** Szyny na ziemi, bez tych, które biegną tędy wiaduktem */
  naZiemi(layer: Szyny, x: number, y: number): number {
    const mask = layer === 'rail' ? this.rail(x, y) : this.tram(x, y)
    return mask && this.znaki.at(x, y) & WIADUKT ? dol(this.wiadukty.na(x, y), layer, mask) : mask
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
    // Najpierw kawałek: złoża i wsie pojawiają się dopiero z nim
    this.#tile(x, y)
    if (this.occupied.has(key) || this.deposits.has(key)) return true
    return this.gen.sightAt(x, y) !== null || zastawia(this.wiadukt(x, y), this.road(x, y))
  }

  wSwietle(px: number, py: number): boolean {
    if (!this.latarnie.size) return false
    return wSwietle(
      Array.from(this.latarnie, id => this.buildings.get(id)!),
      px,
      py
    )
  }

  wiadukt(x: number, y: number): PoleWiaduktu | undefined {
    return this.wiadukty.na(x, y)
  }

  stationOn(x: number, y: number): Station | undefined {
    return this.stations.get(this.stationAt.get(tileKey(x, y)) ?? -1)
  }

  przytorze(x: number, y: number): boolean {
    return this.stationAt.has(tileKey(x, y)) || (this.znaki.at(x, y) & (SEMAFOR | STRZALKA)) !== 0
  }

  stok(x: number, y: number): number {
    return stok(this, x, y)
  }

  najazd(x: number, y: number): 'pieszo' | 'auto' | undefined {
    return this.#najazdy.get(tileKey(x, y))
  }

  under(x: number, y: number): BuildingType | undefined {
    const b = this.buildings.get(this.roofed.get(tileKey(x, y)) ?? -1)
    return b && buildingType(b.type)
  }

  bridgeInfo(x: number, y: number): Bridge | undefined {
    return this.bridges.get(this.bridgeAt.get(tileKey(x, y)) ?? -1)
  }

  bridge(x: number, y: number): {type: BridgeType; dir: Dir; owner: number} | undefined {
    const b = this.bridgeInfo(x, y)
    return b && {type: bridgeType(b.type), dir: b.dir, owner: b.owner}
  }

  trackOwner(x: number, y: number): number {
    return this.#tile(x, y).owner?.[tileIndex(x, y)] ?? 0
  }

  setTile(name: LayerName, x: number, y: number, value: number): void {
    const c = this.#tile(x, y)
    const layer = (c[name] ??= new Uint8Array(CHUNK_TILES))
    layer[tileIndex(x, y)] = value
    this.#dirtyChunks.add(c)
    if (name === 'road' || name === 'surface') this.#przebudowa(x, y)
    else c.tory++
  }

  setPasy(x: number, y: number, value: number): void {
    const c = this.#tile(x, y)
    if (!c.pasy && !value) return
    c.pasy ??= new Uint16Array(CHUNK_TILES)
    c.pasy[tileIndex(x, y)] = value
    this.#dirtyChunks.add(c)
    this.#przebudowa(x, y)
  }

  #przebudowa(x: number, y: number): void {
    this.mapa.zapomnij(x, y, x, y)
    for (const w of this.spis.zapomnij(x, y, x, y)) this.#przyWezle(w, (...at) => this.mapa.zmiana(...at))
  }

  #przyWezle(w: Wezel, co: (x0: number, y0: number, x1: number, y1: number) => void): void {
    const s = szkicNaMapie(w)
    co(w.x, w.y, w.x + s.w, w.y + s.h)
  }

  setTrackOwner(x: number, y: number, owner: number): void {
    const c = this.#tile(x, y)
    c.owner ??= new Uint32Array(CHUNK_TILES)
    c.owner[tileIndex(x, y)] = owner
    this.#dirtyChunks.add(c)
  }

  /** Oddaje wszystkie tory i druty jednego gracza drugiemu, także w kawałkach, których nikt jeszcze nie wczytał */
  regrantTrack(from: number, to: number): Point[] {
    for (const key of this.store.chunksWith(new Uint8Array(Uint32Array.of(from).buffer))) {
      const c = chunkOf(key)
      this.chunk(c.x, c.y)
    }
    const out: Point[] = []
    for (const {owner, cx, cy} of this.#chunks.values()) {
      for (let i = owner ? owner.indexOf(from) : -1; i >= 0; i = owner!.indexOf(from, i + 1))
        out.push({x: cx * CHUNK + (i % CHUNK), y: cy * CHUNK + Math.floor(i / CHUNK)})
    }
    for (const q of out) this.setTrackOwner(q.x, q.y, to)
    for (const c of this.#chunks.values()) {
      if (!c.siec?.includes(from)) continue
      c.siec.forEach((id, i) => {
        if (id === from) c.siec![i] = to
      })
      this.#dirtyChunks.add(c)
    }
    return out
  }

  /** Łączy pole z sąsiadem w obie strony */
  link(name: 'rail' | 'tram' | 'road', x: number, y: number, d: Dir): void {
    const nx = x + DX[d]
    const ny = y + DY[d]
    const read = name === 'rail' ? this.rail : name === 'tram' ? this.tram : this.road
    this.setTile(name, x, y, read.call(this, x, y) | bit(d))
    this.setTile(name, nx, ny, read.call(this, nx, ny) | bit(opposite(d)))
  }

  /** TILE_RECORD liczb na pole, tak jak w wiadomości „pola” */
  tileRecord(x: number, y: number): number[] {
    return [x, y, this.rail(x, y), this.tram(x, y), this.road(x, y), this.druty(x, y), this.surface(x, y), this.pasy(x, y)]
  }

  // --- Miasta ---

  /**
   * Nazwa dla wsi, do której ktoś właśnie się zbliżył, inna niż wszystkie na mapie. Losuje się raz i zostaje w bazie,
   * więc nowe słowa w names.ts nie przemianują niczego, co ktoś już widział.
   */
  #villageName(v: Village): string {
    const taken = new Set([...this.towns.values()].map(t => t.name))
    return wolnaNazwa(sequence(hash(v.x, v.y, this.gen.seed ^ 0x6e41)), name => taken.has(name)) ?? `Osada ${this.towns.size + 1}`
  }

  /** Zakłada wieś z generatora, jeśli jeszcze jej nie ma */
  #settle(v: Village): void {
    if (this.#sites.has(v.site)) return
    this.#sites.add(v.site)
    const town: Town = {
      id: this.newId(),
      site: v.site,
      name: this.#villageName(v),
      x: v.x,
      y: v.y,
      population: this.gen.houses(v).length * VILLAGERS,
      commuters: 0,
      owner: null,
      founded: 0,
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
    for (const h of this.gen.houses(v)) {
      this.addBuilding({id: this.newId(), type: h.type, x: h.x, y: h.y, town: town.id, owner: null, stock: {}, staff: 0, people: VILLAGERS})
    }
    for (const s of this.gen.shops(v).filter(one => BUILDINGS.has(one.type))) this.addBuilding(this.#gminny(s.type, s, town))
  }

  #gminny(type: string, {x, y}: Point, town: Town): Building {
    return {id: this.newId(), type, x, y, town: town.id, owner: null, stock: pelnyZbiornik(buildingType(type)), staff: 0}
  }

  /**
   * Gminne sklepy, które doszły do gry później niż ten świat. Każdy rodzaj trafia do starych wsi raz, przy pierwszym starcie,
   * na wolną i niczyją ziemię przy drodze. Gdzie jej nie ma, tam wieś obywa się bez sklepu, chyba że ktoś w niej zaczyna:
   * o tę dba `openShops` w do/town.ts.
   */
  #addShops(): void {
    const done = this.noted<string[]>('gminne', [])
    const old = [...this.towns.values()].filter(t => t.site !== null)
    const wanted = new Map(old.map(t => [t, this.gen.shopTypes(t).filter(([type]) => BUILDINGS.has(type) && !done.includes(type))]))
    const people = this.crowd()
    for (const [t, shops] of wanted) {
      for (const [type, size] of shops) {
        if ([...this.townBuildings.get(t.id)!].some(id => this.buildings.get(id)!.type === type)) continue
        const at = this.emptyLot(t, size, people)
        if (at) this.addBuilding(this.#gminny(type, at, t))
      }
    }
    const known = VILLAGE_SHOP_TYPES.filter(type => BUILDINGS.has(type))
    if (known.some(type => !done.includes(type))) this.note('gminne', known)
  }

  /** Pola, na których ktoś stoi albo stał, gdy wychodził z gry */
  crowd(): Set<number> {
    return new Set([...this.players.values()].map(p => tileKey(Math.floor(p.x), Math.floor(p.y))))
  }

  /** Sucha, niczyja ziemia, na której nic nie stoi ani nie leży */
  vacant(x: number, y: number): boolean {
    const here = (q: Point): boolean => Math.abs(q.x - x - 0.5) < 1 && Math.abs(q.y - y - 0.5) < 1
    return (
      isBuildable(this.kind(x, y)) &&
      !this.parcels.has(plotAt(x, y)) &&
      !this.blocked(x, y) &&
      !this.roofed.has(tileKey(x, y)) &&
      !this.tasmy.has(tileKey(x, y)) &&
      !(this.rail(x, y) || this.tram(x, y) || this.road(x, y)) &&
      !rogZajety(this, x, y) &&
      ![...this.ozdobaGrid.near(x, y, 1)].some(id => here(this.ozdoby.get(id)!)) &&
      ![...this.autoGrid.near(x, y, 1)].some(id => here(this.autos.get(id)!))
    )
  }

  byRoad(x: number, y: number): boolean {
    return SIDES.some(d => this.road(x + DX[d], y + DY[d]) !== 0)
  }

  /** Kawałek ziemi tej miejscowości przy drodze, na którym nikt niczego nie ma, najbliższy `from`; zwykle to środek wsi */
  emptyLot(t: Town, size: number, people: ReadonlySet<number>, from: Point = t): Point | null {
    const free = (x: number, y: number): boolean => this.townAt(x, y) === t && !people.has(tileKey(x, y)) && this.vacant(x, y)
    let best: Point | null = null
    let near = SHOP_REACH
    for (let x = from.x - SHOP_REACH; x <= from.x + SHOP_REACH; x++) {
      for (let y = from.y - SHOP_REACH; y <= from.y + SHOP_REACH; y++) {
        const far = Math.hypot(x + size / 2 - from.x - 0.5, y + size / 2 - from.y - 0.5)
        if (far >= near) continue
        const cells = Array.from({length: size * size}, (_, i) => ({x: x + (i % size), y: y + Math.floor(i / size)}))
        if (!cells.some(c => this.byRoad(c.x, c.y)) || !cells.every(c => free(c.x, c.y))) continue
        near = far
        best = {x, y}
      }
    }
    return best
  }

  #indexTown(t: Town): void {
    this.towns.set(t.id, t)
    if (t.rival) this.contested.add(t)
    if (t.offer) this.proposing.add(t)
    this.townGrid.add(t.x, t.y, t.id)
    for (const site of [t.site, ...(t.sites ?? [])]) if (site !== null) this.#sites.add(site)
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
    this.townShares.delete(t.id)
    this.#tablica(plot)
    this.touch('miasto', t)
  }

  /** Tablica z nazwą miejscowości stanęła w innym miejscu, więc na ulicach działki wolno teraz jechać inaczej */
  #tablica(plot: number): void {
    const {x, y} = plotOrigin(plot)
    this.mapa.zmiana(x, y, x + PLOT, y + PLOT)
  }

  /** Skreśla miejscowość ze wszystkich spisów. Kto ją łączy z inną, przepisuje domy i działki, zanim to zrobi. */
  removeTown(t: Town): void {
    this.towns.delete(t.id)
    this.contested.delete(t)
    this.proposing.delete(t)
    this.townGrid.remove(t.x, t.y, t.id)
    for (const plot of t.plots) {
      if (this.plots.get(plot) !== t.id) continue
      this.plots.delete(plot)
      this.#tablica(plot)
    }
    this.townBuildings.delete(t.id)
    this.#recount(t.id)
    this.#forget('miasto', t.id)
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

  /** Wszystkie pola budynku, także te, pod którymi da się przejechać */
  static footprint(type: BuildingType, x: number, y: number, turn = 0): [number, number][] {
    return cellsOf(type, turn).map(c => [x + c.x, y + c.y])
  }

  #indexBuilding(b: Building): void {
    this.buildings.set(b.id, b)
    this.buildingGrid.add(b.x, b.y, b.id)
    const type = buildingType(b.type)
    for (const c of cellsOf(type, b.turn)) (c.solid ? this.occupied : this.roofed).set(tileKey(b.x + c.x, b.y + c.y), b.id)
    this.przody.dodaj(b)
    for (const plot of plotsUnder(b)) addTo(this.plotBuildings, plot, b.id)
    this.#indexRole(b)
    if (b.budowa) this.budowy.push(b.id, b.budowa.do)
    if (b.owner !== null) addTo(this.estates, b.owner, b.id)
    this.stir(b.x, b.y)
    if (b.town === null) return
    this.#recount(b.town)
    addTo(this.townBuildings, b.town, b.id)
  }

  /** Spisy tego, co budynek robi. Plac budowy nie robi nic, a przebudowywany dom robi to, co przedtem. */
  #indexRole(b: Building): void {
    const type = czynny(b)
    if (type.makes || type.needs || Object.hasOwn(TRADERS, type.id)) this.industry.add(b.id)
    if (type.magazyn) this.sklady.add(b.id)
    if (this.industry.has(b.id) || type.magazyn) this.wezlyVersion++
    if (type.swiatlo) this.latarnie.add(b.id)
    if (type.effect) this.effectGrid.add(b.x, b.y, b.id)
    if (type.effect?.kind === 'mapa' && !b.surveyed) this.lookouts.add(b.id)
  }

  #dropRole(b: Building): void {
    if (this.industry.delete(b.id)) this.wezlyVersion++
    if (this.sklady.delete(b.id)) this.wezlyVersion++
    this.latarnie.delete(b.id)
    this.effectGrid.remove(b.x, b.y, b.id)
    this.lookouts.delete(b.id)
  }

  /** Budynek zmienia to, czym jest, ale stoi na tych samych polach: zaczyna się przebudowa albo skończyła się budowa */
  przemien(b: Building, zmiana: () => void): void {
    this.#dropRole(b)
    zmiana()
    this.#indexRole(b)
    if (b.budowa) this.budowy.push(b.id, b.budowa.do)
    this.appeals.delete(b.id)
    this.stir(b.x, b.y)
    if (b.town !== null) this.#recount(b.town)
    this.touch('budynek', b)
  }

  /** Coś w okolicy przybyło albo ubyło: czynsz sąsiadów trzeba policzyć od nowa */
  stir(x: number, y: number): void {
    for (const id of this.buildingGrid.near(x, y, APPEAL_REACH + 12)) this.appeals.delete(id)
  }

  #recount(town: number): void {
    this.townSums.delete(town)
    this.townShares.delete(town)
  }

  /** Zmiana właściciela razem ze spisami */
  giveBuilding(b: Building, owner: number): void {
    if (b.owner !== null) this.estates.get(b.owner)?.delete(b.id)
    b.owner = owner
    // Tragarze i taśmy poprzedniego właściciela mogą nie mieć już tu wstępu
    this.wezlyVersion++
    addTo(this.estates, owner, b.id)
    if (b.town !== null) this.#recount(b.town)
    this.touch('budynek', b)
  }

  /** Budynek z pustkowia wchodzi w granice miejscowości */
  joinTown(b: Building, town: Town): void {
    b.town = town.id
    addTo(this.townBuildings, town.id, b.id)
    this.#recount(town.id)
    this.touch('budynek', b)
  }

  addBuilding(b: Building): void {
    this.#indexBuilding(b)
    this.#budynekNaWodzie(b)
    this.touch('budynek', b)
  }

  /** Pola budynku na wodzie, razem z deskami, pod którymi nic nie przepłynie */
  #budynekNaWodzie(b: Building): void {
    this.#naWodzie(cellsOf(buildingType(b.type), b.turn).map(c => ({x: b.x + c.x, y: b.y + c.y})))
  }

  removeBuilding(b: Building): void {
    this.#budynekNaWodzie(b)
    this.buildings.delete(b.id)
    this.buildingGrid.remove(b.x, b.y, b.id)
    for (const c of cellsOf(buildingType(b.type), b.turn)) (c.solid ? this.occupied : this.roofed).delete(tileKey(b.x + c.x, b.y + c.y))
    this.przody.zdejmij(b)
    for (const plot of plotsUnder(b)) this.plotBuildings.get(plot)?.delete(b.id)
    this.#dropRole(b)
    if (b.owner !== null) this.estates.get(b.owner)?.delete(b.id)
    this.appeals.delete(b.id)
    this.stir(b.x, b.y)
    if (b.town !== null) {
      this.townBuildings.get(b.town)?.delete(b.id)
      this.#recount(b.town)
    }
    this.#forget('budynek', b.id)
  }

  /** Zapamiętuje pola wody spośród tych, na których coś się zmieniło */
  #naWodzie(pola: readonly Point[]): void {
    for (const {x, y} of pola) if (isWater(this.gen.kind(x, y))) this.zmianyWody.push({x, y})
  }

  // --- Stacje ---

  #indexStation(s: Station): void {
    this.stations.set(s.id, s)
    this.stationGrid.add(s.x, s.y, s.id)
    addTo(this.stops, s.owner, s.id)
    for (const p of polaToru(s)) this.stationAt.set(tileKey(p.x, p.y), s.id)
    for (const p of obrys(s)) this.occupied.set(tileKey(p.x, p.y), -s.id)
    for (const p of przejscie(s)) this.#najazdy.set(tileKey(p.x, p.y), stopTypeOf(s).auta ? 'auto' : 'pieszo')
  }

  #leaveStation(s: Station): void {
    for (const p of polaToru(s)) this.stationAt.delete(tileKey(p.x, p.y))
    for (const p of [...obrys(s), ...przejscie(s)]) {
      this.occupied.delete(tileKey(p.x, p.y))
      this.#najazdy.delete(tileKey(p.x, p.y))
    }
  }

  addStation(s: Station): void {
    this.stationsVersion++
    this.wezlyVersion++
    this.#indexStation(s)
    this.#naWodzie(obrys(s))
    this.stir(s.x, s.y)
    this.touch('stacja', s)
  }

  removeStation(s: Station): void {
    this.stationsVersion++
    this.wezlyVersion++
    this.stations.delete(s.id)
    this.stir(s.x, s.y)
    this.stationGrid.remove(s.x, s.y, s.id)
    this.stops.get(s.owner)?.delete(s.id)
    this.#leaveStation(s)
    this.#naWodzie(obrys(s))
    this.#forget('stacja', s.id)
  }

  /** Zmiana właściciela razem ze spisem jego przystanków */
  giveStation(s: Station, owner: number): void {
    this.stationsVersion++
    this.wezlyVersion++
    this.stops.get(s.owner)?.delete(s.id)
    s.owner = owner
    addTo(this.stops, owner, s.id)
    this.touch('stacja', s)
  }

  /** Po przebudowie przystanek zajmuje inne pola, a czasem inną stronę toru */
  moveStation(s: Station, to: Stojacy): void {
    this.wezlyVersion++
    this.#leaveStation(s)
    // Autobusy pamiętają, gdzie się na nim staje
    for (const {x, y} of [s, to]) this.mapa.zmiana(x, y, x, y)
    this.#naWodzie(obrys(s))
    delete s.waski
    delete s.type
    Object.assign(s, to)
    this.#indexStation(s)
    this.#naWodzie(obrys(s))
    this.touch('stacja', s)
  }

  // --- Przejazdy ---

  #indexCrossing(c: Crossing): void {
    const key = tileKey(c.x, c.y)
    this.crossings.set(key, c)
    this.crossingGrid.add(c.x, c.y, key)
    this.znaki.put(c.x, c.y, PRZEJAZD, true)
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
    this.znaki.put(c.x, c.y, PRZEJAZD, false)
    this.crossingGrid.remove(c.x, c.y, key)
    this.#forget('przejazd', key)
  }

  // --- Ziemia ---

  parcel(plot: number): Parcel | undefined {
    return this.parcels.get(plot)
  }

  buildingsOn(plot: number): Building[] {
    const ids = this.plotBuildings.get(plot)
    return ids?.size ? [...ids].map(id => this.buildings.get(id)!) : NONE
  }

  #indexParcel(p: Parcel): void {
    this.parcels.set(p.id, p)
    this.townShares.delete(this.plots.get(p.id) ?? -1)
    addTo(this.land, p.owner, p.id)
    this.deeds.push(p.id, p.until)
  }

  setParcel(p: Parcel): void {
    const old = this.parcels.get(p.id)
    if (old) this.land.get(old.owner)?.delete(p.id)
    this.#indexParcel(p)
    this.touch('dzialka', p)
  }

  // --- Mosty ---

  #indexBridge(b: Bridge): void {
    this.bridges.set(b.id, b)
    for (const p of bridgeTiles(b)) {
      this.bridgeAt.set(tileKey(p.x, p.y), b.id)
      this.bridgeGrid.add(p.x, p.y, b.id)
      this.znaki.put(p.x, p.y, MOST, true)
    }
  }

  addBridge(b: Bridge): void {
    this.#indexBridge(b)
    this.#naWodzie(bridgeTiles(b))
    this.touch('most', b)
  }

  removeBridge(b: Bridge): void {
    this.bridges.delete(b.id)
    for (const p of bridgeTiles(b)) {
      this.bridgeAt.delete(tileKey(p.x, p.y))
      this.bridgeGrid.remove(p.x, p.y, b.id)
      this.znaki.put(p.x, p.y, MOST, false)
    }
    this.#naWodzie(bridgeTiles(b))
    this.#forget('most', b.id)
  }

  // --- Wiadukty ---

  #indexWiadukt(w: Wiadukt): void {
    this.wiadukty.add(w)
    for (const q of polaWiaduktu(w)) {
      this.wiaduktGrid.add(q.x, q.y, w.id)
      // Prędkość na wiadukcie pilnuje ten sam znak co na moście: jednego i drugiego naraz na polu nie ma
      this.znaki.put(q.x, q.y, WIADUKT | MOST, true)
      this.#tile(q.x, q.y).tory++
    }
  }

  addWiadukt(w: Wiadukt): void {
    this.#indexWiadukt(w)
    this.#naWodzie(polaWiaduktu(w))
    this.touch('wiadukt', w)
  }

  /** Na pusty wiadukt coś wjechało albo coś z niego zdjęto */
  zmienWiadukt(w: Wiadukt, layer: Wiadukt['layer']): void {
    w.layer = layer
    for (const q of polaWiaduktu(w)) this.#tile(q.x, q.y).tory++
    this.touch('wiadukt', w)
  }

  removeWiadukt(w: Wiadukt): void {
    this.wiadukty.remove(w.id)
    for (const q of polaWiaduktu(w)) {
      this.wiaduktGrid.remove(q.x, q.y, w.id)
      this.znaki.put(q.x, q.y, WIADUKT | MOST, false)
      this.#tile(q.x, q.y).tory++
    }
    this.#naWodzie(polaWiaduktu(w))
    this.#forget('wiadukt', w.id)
  }

  /** Wiadukty, które choć jednym polem leżą w kawałku */
  wiaduktyIn(key: number): Wiadukt[] {
    return [...this.wiaduktGrid.in(key)].map(id => this.wiadukty.all.get(id)!)
  }

  // --- Ronda i węzły ---

  wezly(x: number, y: number): readonly Plyta[] {
    return this.spis.plyty(x, y)
  }

  porty(x: number, y: number, d: Dir): readonly Przeciecie[] {
    return this.spis.porty(x, y, d)
  }

  addWezel(w: Wezel): void {
    this.#indexWezel(w)
    this.#przyWezle(w, (...at) => this.mapa.zapomnij(...at))
    this.#naWodzie(zasieg(w))
    this.touch('wezel', w)
  }

  removeWezel(w: Wezel): void {
    this.spis.remove(w.id)
    for (const q of zasieg(w)) this.#wezly.get(chunkAt(q.x, q.y))?.delete(w.id)
    this.#przyWezle(w, (...at) => this.mapa.zapomnij(...at))
    this.#naWodzie(zasieg(w))
    this.#forget('wezel', w.id)
  }

  /** Węzły, które choć jednym polem leżą w kawałku */
  wezlyIn(key: number): Wezel[] {
    return [...(this.#wezly.get(key) ?? [])].map(id => this.spis.all.get(id)!)
  }

  #indexWezel(w: Wezel): void {
    this.spis.add(w)
    for (const q of zasieg(w)) addTo(this.#wezly, chunkAt(q.x, q.y), w.id)
  }

  // --- Semafory ---

  #indexSignal(s: Signal): void {
    this.signals.set(s.id, s)
    this.signalGrid.add(s.x, s.y, s.id)
    if (s.strzalka) this.strzalki.add(s)
    this.znaki.put(s.x, s.y, s.strzalka ? STRZALKA : semaforNa(s.dir), true)
    this.#tile(s.x, s.y).tory++
  }

  addSignal(s: Signal): void {
    this.signalsVersion++
    this.#indexSignal(s)
    this.touch('semafor', s)
  }

  removeSignal(s: Signal): void {
    this.signalsVersion++
    this.signals.delete(s.id)
    this.strzalki.delete(s)
    this.znaki.put(s.x, s.y, s.strzalka ? STRZALKA : semaforNa(s.dir), false)
    this.#tile(s.x, s.y).tory++
    this.signalGrid.remove(s.x, s.y, s.id)
    this.#forget('semafor', s.id)
  }

  // --- Tragarze i taśmy ---

  addTragarze(t: Tragarze): void {
    this.wezlyVersion++
    this.tragarze.set(t.id, t)
    this.touch('tragarze', t)
  }

  removeTragarze(t: Tragarze): void {
    this.wezlyVersion++
    this.tragarze.delete(t.id)
    this.#forget('tragarze', t.id)
  }

  #indexTasma(t: Tasma): void {
    this.tasmy.set(t.id, t)
    this.tasmaGrid.add(t.x, t.y, t.id)
  }

  /** Kładzie pole taśmy albo zapisuje to, co się na nim zmieniło */
  putTasma(t: Tasma): void {
    this.wezlyVersion++
    this.#indexTasma(t)
    this.touch('tasma', t)
  }

  removeTasma(t: Tasma): void {
    this.wezlyVersion++
    this.tasmy.delete(t.id)
    this.tasmaGrid.remove(t.x, t.y, t.id)
    this.#forget('tasma', t.id)
  }

  tasma(x: number, y: number): Tasma | undefined {
    return this.tasmy.get(tileKey(x, y))
  }

  koniecNa(x: number, y: number): number | null {
    const key = tileKey(x, y)
    const id = this.occupied.get(key) ?? 0
    if (id > 0) {
      const b = this.buildings.get(id)!
      return maTransport(buildingType(b.type)) ? id : null
    }
    // Wąski przystanek nie ma własnych pól, więc liczy się tor albo jezdnia, przy których stoi
    const s = this.stations.get(id ? -id : (this.stationAt.get(key) ?? -1))
    return s && (id || s.waski) && maRampe(s) ? s.id : null
  }

  // --- Auta ---

  #indexAuto(a: Auto): void {
    this.autos.set(a.id, a)
    this.autoGrid.add(a.x, a.y, a.id)
    if (a.prom) addTo(this.#naPokladach, a.prom.statek, a)
  }

  addAuto(a: Auto): void {
    this.#indexAuto(a)
    // Radiowozy i kurierzy znikają razem z serwerem
    if (a.owner) this.touch('auto', a)
  }

  moveAuto(a: Auto, x: number, y: number): void {
    if (chunkAt(x, y) !== chunkAt(a.x, a.y)) {
      this.autoGrid.remove(a.x, a.y, a.id)
      this.autoGrid.add(x, y, a.id)
    }
    const z = this.spis.krok(a.x, a.y, a.z ?? 0, x, y, 0.5, 0.3) ?? this.spis.osiadz(x, y, a.z ?? 0)
    if (z > 0.03) a.z = z
    else delete a.z
    a.x = x
    a.y = y
    if (a.owner) this.moved('auto', a)
  }

  autaNa(statek: number): ReadonlySet<Auto> {
    return this.#naPokladach.get(statek) ?? NIC
  }

  /** Stawia auto na pokładzie albo, bez `prom`, zdejmuje je z niego */
  przypnij(a: Auto, prom?: NaPromie): void {
    if (a.prom) this.#naPokladach.get(a.prom.statek)?.delete(a)
    if (prom) {
      a.prom = prom
      addTo(this.#naPokladach, prom.statek, a)
    } else delete a.prom
    if (a.owner) this.touch('auto', a)
  }

  removeAuto(a: Auto): void {
    if (a.prom) this.#naPokladach.get(a.prom.statek)?.delete(a)
    this.autos.delete(a.id)
    this.autoGrid.remove(a.x, a.y, a.id)
    if (a.owner) this.#forget('auto', a.id)
  }

  // --- Statki ---

  #indexStatek(s: Statek): void {
    this.statki.set(s.id, s)
    if (s.kurs) {
      // Kurs zmienia właściciela razem ze statkiem, a za sterem po wczytaniu świata nikogo jeszcze nie ma
      s.kurs.owner = s.owner
      if (s.kurs.driver?.kind === 'gracz') s.kurs.driver = null
      this.promy.set(s.kurs.id, s)
    }
    if (statekType(s.type).auta) this.samochodowe.add(s)
    this.statekGrid.add(s.x, s.y, s.id)
  }

  addStatek(s: Statek): void {
    this.#indexStatek(s)
    this.touch('statek', s)
  }

  moveStatek(s: Statek, x: number, y: number): void {
    if (chunkAt(x, y) !== chunkAt(s.x, s.y)) {
      this.statekGrid.remove(s.x, s.y, s.id)
      this.statekGrid.add(x, y, s.id)
    }
    s.x = x
    s.y = y
    this.moved('statek', s)
  }

  removeStatek(s: Statek): void {
    this.statki.delete(s.id)
    this.samochodowe.delete(s)
    this.rampy.podnies(s.id)
    if (s.kurs) this.promy.delete(s.kurs.id)
    this.statekGrid.remove(s.x, s.y, s.id)
    this.#forget('statek', s.id)
  }

  // --- Ozdoby ---

  #indexOzdoba(o: Ozdoba): void {
    this.ozdoby.set(o.id, o)
    this.ozdobaGrid.add(o.x, o.y, o.id)
    addTo(this.trinkets, o.owner, o.id)
  }

  addOzdoba(o: Ozdoba): void {
    this.#indexOzdoba(o)
    this.touch('ozdoba', o)
  }

  removeOzdoba(o: Ozdoba): void {
    this.ozdoby.delete(o.id)
    this.ozdobaGrid.remove(o.x, o.y, o.id)
    this.trinkets.get(o.owner)?.delete(o.id)
    this.#forget('ozdoba', o.id)
  }

  giveOzdoba(o: Ozdoba, owner: number): void {
    this.trinkets.get(o.owner)?.delete(o.id)
    o.owner = owner
    addTo(this.trinkets, owner, o.id)
    this.touch('ozdoba', o)
  }

  // --- Przesyłki ---

  addTransport(d: Transport): void {
    this.transporty.set(d.id, d)
    this.touch('transport', d)
  }

  removeTransport(d: Transport): void {
    this.transporty.delete(d.id)
    this.#forget('transport', d.id)
  }

  addDelivery(d: Delivery): void {
    this.deliveries.set(d.id, d)
    this.touch('przesylka', d)
  }

  removeDelivery(d: Delivery): void {
    this.deliveries.delete(d.id)
    this.#forget('przesylka', d.id)
  }

  // --- Pociągi i gracze ---

  /** Pojazdy tego gracza, na mapie i w garażu, bez statków */
  *taborOf(owner: number): Generator<Train> {
    for (const t of this.trains.values()) if (t.owner === owner) yield t
    for (const t of this.garaz.values()) if (t.owner === owner) yield t
  }

  /** Pociąg, tramwaj albo kurs kapitana o tym numerze */
  pojazd(id: number): Train | undefined {
    return this.trains.get(id) ?? this.promy.get(id)?.kurs
  }

  /** Wszystko, co wozi ludzi: pociągi, a za nimi kursy kapitanów */
  *pojazdy(): Generator<Train> {
    yield* this.trains.values()
    for (const s of this.promy.values()) yield s.kurs!
  }

  /** Pojazd z garażu trafia do osobnego spisu, bo w `trains` wszystko zakłada szyny albo ulicę pod kołami */
  addTrain(t: Train): void {
    if (t.garaz) this.garaz.set(t.id, t)
    else {
      this.trains.set(t.id, t)
      this.placeTrain(t)
    }
    this.touch('pociag', t)
  }

  /** Pociąg przejechał na inne pole albo ktoś go przestawił */
  placeTrain(t: Train): void {
    const head = headTile(t.motion)
    const was = this.#heads.get(t.id)
    if (was) {
      if (chunkAt(was.x, was.y) === chunkAt(head.x, head.y)) return
      this.trainGrid.remove(was.x, was.y, t.id)
    }
    this.#heads.set(t.id, head)
    this.trainGrid.add(head.x, head.y, t.id)
  }

  removeTrain(t: Train): void {
    this.trains.delete(t.id)
    this.garaz.delete(t.id)
    const was = this.#heads.get(t.id)
    if (was) this.trainGrid.remove(was.x, was.y, t.id)
    this.#heads.delete(t.id)
    this.#forget('pociag', t.id)
  }

  addPlayer(p: Player): void {
    this.players.set(p.id, p)
    this.playersByKey.set(p.key, p.id)
    this.touch('gracz', p)
  }

  /** Czy za tym numerem stoi jeszcze osoba, a nie sam wpis po usuniętej postaci */
  plays(id: number): boolean {
    const p = this.players.get(id)
    return p !== undefined && !p.key.startsWith(ERASED)
  }

  removePlayer(p: Player): void {
    this.players.delete(p.id)
    if (this.playersByKey.get(p.key) === p.id) this.playersByKey.delete(p.key)
    this.#forget('gracz', p.id)
  }

  readonly chunkOfPlot = (plot: number): number => {
    const o = plotOrigin(plot)
    return chunkAt(o.x, o.y)
  }

  /** Kupione działki w kawałku */
  parcelsIn(key: number): number[] {
    const {x: cx, y: cy} = chunkOf(key)
    const per = CHUNK / PLOT
    const out: number[] = []
    for (let i = 0; i < per * per; i++) {
      const plot = tileKey(cx * per + (i % per), cy * per + Math.floor(i / per))
      if (this.parcels.has(plot)) out.push(plot)
    }
    return out
  }

  /** Mosty, które choć jednym polem leżą w kawałku */
  bridgesIn(key: number): Bridge[] {
    return [...this.bridgeGrid.in(key)].map(id => this.bridges.get(id)!)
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

export const bridgeTiles = (b: {x: number; y: number; dir: Dir; n: number}): Point[] =>
  Array.from({length: b.n}, (_, i) => ({x: b.x + DX[b.dir] * i, y: b.y + DY[b.dir] * i}))

export const signalId = (x: number, y: number, dir: Dir): number => tileKey(x, y) * 8 + dir

/** Pole, na którym zaczyna się działka */
export const plotOrigin = (plot: number): {x: number; y: number} => {
  const p = tileOf(plot)
  return {x: p.x * PLOT, y: p.y * PLOT}
}

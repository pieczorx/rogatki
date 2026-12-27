import type {PageId, StampId} from './album.ts'
import type {Goods} from './catalog/types.ts'
import type {Activity, GearId, GestureId, Look} from './characters.ts'
import type {WorldEvent} from './events.ts'
import type {FindId} from './finds.ts'
import type {FishId} from './fish.ts'
import type {Dir} from './geo.ts'
import type {Order} from './orders.ts'
import type {Race} from './races.ts'
import type {Layer, Steer} from './rail.ts'
import type {TitleId} from './titles.ts'

/** Tyle kawałków w każdą stronę widzi klient */
export const VIEW = 2
export const TICK_MS = 100

// --- Opisy rzeczy w świecie ---

export interface PlayerInfo {
  id: number
  name: string
  look: Look
  level: number
  x: number
  y: number
  /** Pociąg, w którym siedzi */
  riding: number | null
  /** Osobisty pojazd, na którym właśnie jedzie */
  gear?: GearId | null
  /** Czynność, która trwa, np. łowienie */
  activity?: Activity | null
  /** Tytuł pod imieniem */
  title?: TitleId | null
}

export interface CarInfo {
  type: string
  /** Własne kolory pudła i pasa zamiast fabrycznych */
  paint?: {body: string; accent: string}
  /** Ulepszenia, które widać albo słychać */
  upgrades?: Upgrade[]
  load?: {goods: Goods; amount: number}
}

export type Upgrade = 'silnik' | 'fotele' | 'klima' | 'zderzak' | 'trabka' | 'plug'

export interface TrainInfo {
  id: number
  name: string
  layer: Layer
  owner: number
  ownerName: string
  cars: CarInfo[]
  driver: {kind: 'gracz'; id: number} | {kind: 'maszynista'; name: string} | null
  /** Ilu ludzi dokąd jedzie: [id miasta, liczba] */
  passengers: [number, number][]
  seats: number
  /** Kolejne stacje kursu */
  stops: number[]
  next: number
  status: TrainStatus
}

export type TrainStatus = 'postoj' | 'jazda' | 'stacja' | 'zderzenie' | 'brak-trasy' | 'bocznica' | 'brak-pradu'

export interface StationInfo {
  id: number
  name: string
  layer: Layer
  /** Pole toru, przy którym stoi */
  x: number
  y: number
  /** Kierunek toru i strona, po której jest peron */
  axis: Dir
  side: Dir
  level: number
  owner: number
  town: number | null
  waiting: [number, number][]
  cargo: Partial<Record<Goods, number>>
}

export interface TownInfo {
  id: number
  name: string
  x: number
  y: number
  population: number
  owner: number | null
  ownerName: string | null
  /** Kwota, za którą można je kupić; null = teraz się nie da */
  price: number | null
  protectedUntil: number
}

/** Pełny opis miasta do jego panelu */
export interface TownDetails extends TownInfo {
  value: number
  priceFactor: number
  housing: number
  jobs: number
  /** Ile z tych miejsc pracy jest obsadzonych */
  staff: number
  mood: number
  /** Ilu mieszkańców przybywa teraz na minutę */
  pace: number
  plots: number
  nextPlot: number
  stock: Partial<Record<Goods, number>>
}

export interface BuildingInfo {
  id: number
  type: string
  x: number
  y: number
  town: number | null
  owner: number | null
  /** Obsada 0-1, dla fabryk i kopalń */
  staff?: number
  stock?: Partial<Record<Goods, number>>
}

/** Kategorie jak w prawdziwych przepisach, a W to wiadukt */
export type CrossingCategory = 'D' | 'C' | 'B' | 'A' | 'W'

export interface CrossingInfo {
  x: number
  y: number
  category: CrossingCategory
  /** Tabliczka WYŁAM MNIE na rogatce */
  sign: boolean
  owner: number
  accidents: number
}

export type ObstacleKind = 'auto' | 'krowa'

export interface ObstacleInfo {
  x: number
  y: number
  kind: ObstacleKind
  /** Który samochód i jaki kierowca, do wylosowania wyglądu i tekstu */
  variant: number
  /** Ile razy jeszcze trzeba zatrąbić */
  nerve: number
}

/** Warstwy kawałka: null, gdy pusta */
export interface ChunkInfo {
  cx: number
  cy: number
  rail: Uint8Array | null
  tram: Uint8Array | null
  road: Uint8Array | null
  wire: Uint8Array | null
  /** Działki miast w tym kawałku: [klucz działki, id miasta] */
  plots: [number, number][]
  buildings: BuildingInfo[]
  stations: StationInfo[]
  crossings: CrossingInfo[]
  obstacles: ObstacleInfo[]
  trains: TrainInfo[]
  players: PlayerInfo[]
}

export interface Me {
  id: number
  money: number
  xp: number
  level: number
  x: number
  y: number
  riding: number | null
  /** Numer bieżącego celu i liczniki, z których widać postęp */
  goal: number
  stats: Record<string, number>
  gear: GearId | null
  gears: GearId[]
  /** Znaleziska w kieszeni */
  pocket: Partial<Record<FindId, number>>
  /** Zebrane w tym rozdaniu: klucze pól */
  taken: {epoch: number; keys: number[]}
  album: StampId[]
  /** Nagrodzone strony albumu */
  pages: PageId[]
  /** Największe okazy w centymetrach */
  fish: Partial<Record<FishId, number>>
  orders: Order[]
  title: TitleId | null
  titles: TitleId[]
}

export interface TrainSummary {
  id: number
  name: string
  type: string
  layer: Layer
  cars: number
  status: TrainStatus
  driver: string | null
  earned: number
  x: number
  y: number
}

// --- Czynności ---

export type Action =
  | {t: 'tor'; layer: Layer; path: [number, number][]}
  | {t: 'zburz-tor'; layer: Layer; tiles: [number, number][]}
  | {t: 'trakcja'; tiles: [number, number][]}
  | {t: 'droga'; path: [number, number][]}
  | {t: 'stacja'; layer: Layer; x: number; y: number}
  | {t: 'ulepsz-stacje'; id: number}
  | {t: 'zburz-stacje'; id: number}
  | {t: 'nazwij-stacje'; id: number; name: string}
  | {t: 'kup-pociag'; vehicle: string; station: number}
  | {t: 'kup-wagon'; train: number; vehicle: string}
  | {t: 'odczep-wagon'; train: number; index: number}
  | {t: 'sprzedaj-pociag'; train: number}
  | {t: 'ulepsz-pociag'; train: number; upgrade: Upgrade}
  | {t: 'maluj'; train: number; index: number; paint: {body: string; accent: string} | null}
  | {t: 'nazwij-pociag'; train: number; name: string}
  | {t: 'wsiadz'; train: number}
  | {t: 'wysiadz'}
  | {t: 'zawroc'}
  | {t: 'przywolaj'; train: number; station: number}
  | {t: 'zatrudnij'; train: number; stops: number[]}
  | {t: 'zwolnij'; train: number}
  | {t: 'zaloz-miasto'; x: number; y: number; name: string}
  | {t: 'nazwij-miasto'; town: number; name: string}
  | {t: 'kup-miasto'; town: number; price: number}
  | {t: 'cena-miasta'; town: number; factor: number}
  | {t: 'dzialka'; town: number; plot: number}
  | {t: 'budynek'; type: string; x: number; y: number}
  | {t: 'zburz-budynek'; id: number}
  | {t: 'ulepsz-przejazd'; x: number; y: number}
  | {t: 'tabliczka'; x: number; y: number}
  | {t: 'krzyknij'}
  | {t: 'krowa'; x: number; y: number}
  | {t: 'miasto'; town: number}
  | {t: 'pociagi'}
  | {t: 'ranking'}
  | {t: 'zbierz'; x: number; y: number}
  | {t: 'gest'; gesture: GestureId}
  | {t: 'rzuc'; x: number; y: number}
  | {t: 'daj'; player: number; money?: number; find?: FindId}
  | {t: 'kup-pojazd'; gear: GearId}
  | {t: 'pojazd'; gear: GearId | null}
  | {t: 'wyscig'; to: number}
  | {t: 'dolacz'; race: number}
  | {t: 'poddaj'}
  | {t: 'zlecenia'; station: number}
  | {t: 'wez-zlecenie'; station: number; id: string}
  | {t: 'porzuc-zlecenie'; id: string}
  | {t: 'zarzuc'}
  | {t: 'zatnij'}
  /** Chwile stuknięć w ms od zacięcia */
  | {t: 'holuj'; taps: number[]}
  | {t: 'zwin'}
  | {t: 'zdjecie'; stamp: StampId}
  | {t: 'tytul'; title: TitleId | null}

export type ActionResult =
  | {
      ok: true
      id?: number
      town?: TownDetails
      trains?: TrainSummary[]
      ranking?: RankingRow[]
      orders?: Order[]
      find?: FindId
      /** Gdzie wpadł spławik */
      float?: {x: number; y: number}
      pull?: {seed: number; fight: number}
      catch?: Catch | null
      page?: PageId
    }
  | {ok: false; error: string}

/** Co wyszło z wody */
export interface Catch {
  fish: FishId
  size: number
  price: number
  /** Największa sztuka tego gatunku w życiu */
  best: boolean
  /** Największa na serwerze */
  record: boolean
}

export interface RankingRow {
  id: number
  name: string
  level: number
  money: number
  passengers: number
  towns: number
}

export interface Drive {
  /** -1 hamuje, 0 toczy się, 1 przyspiesza */
  throttle: -1 | 0 | 1
  steer: Steer
}

// --- Zdarzenia dla oka i ucha ---

export type Effect =
  | {t: 'zarobek'; x: number; y: number; amount: number; people: number; player: number}
  | {t: 'trabi'; train: number; x: number; y: number}
  | {t: 'bum'; x: number; y: number; train: number; kind: ObstacleKind; variant: number}
  | {t: 'wylamany'; x: number; y: number; how: 'wylamal' | 'uciekl' | 'zeszla'}
  | {t: 'krzyk'; player: number; text: string}
  | {t: 'awans'; player: number; level: number}
  | {t: 'gest'; player: number; gesture: GestureId}
  /** Śnieżka albo pomidor: skąd leci, dokąd i kogo trafia */
  | {t: 'rzut'; player: number; what: 'sniezka' | 'pomidor'; x: number; y: number; tx: number; ty: number; hit: number | null}
  | {t: 'prezent'; player: number; to: number; what: FindId | 'pieniadze'}
  /** Ktoś skończył zlecenie, stronę albumu albo wygrał wyścig */
  | {t: 'brawo'; player: number; text: string}

export interface Toast {
  text: string
  tone: 'info' | 'dobrze' | 'zle'
}

export interface Welcome {
  seed: number
  time: number
  me: Me
  profile: {name: string; look: Look}
  /** Odkryte kawałki */
  explored: number[]
  towns: TownInfo[]
  online: number
  event: WorldEvent | null
}

/** Wszystko, co klient może usłyszeć. Poza powitaniem podróżuje w paczkach `takt`. */
export interface ServerEvents {
  witaj: (welcome: Welcome) => void
  kawalek: (chunk: ChunkInfo) => void
  /** Zmienione pola po sześć liczb: x, y, kolej, tramwaj, droga, trakcja */
  pola: (tiles: number[]) => void
  dzialki: (plots: [number, number][]) => void
  budynek: (building: BuildingInfo) => void
  'bez-budynku': (id: number) => void
  stacja: (station: StationInfo) => void
  'bez-stacji': (id: number) => void
  przejazd: (crossing: CrossingInfo) => void
  'bez-przejazdu': (x: number, y: number) => void
  przeszkoda: (obstacle: ObstacleInfo) => void
  'bez-przeszkody': (x: number, y: number) => void
  pociagi: (trains: TrainInfo[]) => void
  'bez-pociagu': (id: number) => void
  gracze: (players: PlayerInfo[]) => void
  'bez-gracza': (id: number) => void
  miasta: (towns: TownInfo[]) => void
  ja: (patch: Partial<Me>) => void
  odkryte: (chunks: number[]) => void
  efekt: (effect: Effect) => void
  dymek: (toast: Toast) => void
  czat: (from: number, name: string, text: string) => void
  online: (count: number) => void
  /** Zapowiedź z megafonu */
  megafon: (text: string) => void
  wydarzenie: (event: WorldEvent | null) => void
  wyscig: (race: Race) => void
  'koniec-wyscigu': (race: number) => void
  /** Ryba bierze: teraz albo nigdy */
  branie: () => void
  /** Wędka zwinięta przez serwer, razem z powodem */
  'bez-wedki': (why: string) => void
}

/** To, co naprawdę idzie przez Socket.IO: jedna paczka na takt, bo tysiąc graczy to inaczej dziesiątki tysięcy wysyłek na sekundę */
export interface SocketEvents {
  witaj: ServerEvents['witaj']
  kawalki: (chunks: ChunkInfo[]) => void
  /** Ruch w okolicy (format w wire.ts) i zdarzenia: listy [nazwa, ...argumenty] zapisane jako JSON w bajtach */
  takt: (motion: Uint8Array | null, events: Uint8Array[]) => void
}

export interface ClientEvents {
  wejdz: (key: string, profile: {name: string; look: Look}) => void
  /** Pozycja i to, czy biegnie */
  idz: (x: number, y: number, run: boolean) => void
  jedz: (drive: Drive) => void
  trab: () => void
  zrob: (action: Action, done: (result: ActionResult) => void) => void
  /** Klient zobaczył w ruchu kogoś, kogo nie zna */
  kto: (players: number[], trains: number[]) => void
  /** Tory i drogi w odkrytych kawałkach, na minimapę: bit 0 kolej, 1 tramwaj, 2 droga */
  mapa: (chunks: number[], done: (chunks: [number, Uint8Array][]) => void) => void
  profil: (profile: {name: string; look: Look}) => void
  napisz: (text: string) => void
}

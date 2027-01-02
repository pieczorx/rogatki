import type {PageId, StampId} from './album.ts'
import type {Buffs} from './catalog/rzeczy.ts'
import type {Goods} from './catalog/types.ts'
import type {CeleGracza, CelTygodnia, LiniaZGwiazdkami} from './cele/typy.ts'
import type {Ksztalt} from './ciagi.ts'
import type {Activity, GearId, GestureId, Look} from './characters.ts'
import type {Msg} from './i18n/tlumacz.ts'
import type {Tryb} from './kursy.ts'
import type {BodyLook} from './ludzie.ts'
import type {KoniecMisji, Misja, Rzecz} from './misje.ts'
import type {Dar} from './dary.ts'
import type {WorldEvent} from './events.ts'
import type {FindId} from './finds.ts'
import type {FishId} from './fish.ts'
import type {GarazInfo} from './garaz.ts'
import type {Dir, Point} from './geo.ts'
import type {Address} from './handel.ts'
import type {Ladowanie, LadowarkaInfo} from './ladowanie.ts'
import type {Order} from './orders.ts'
import type {Race} from './races.ts'
import type {Around} from './czynsz.ts'
import type {Rozeznanie, Trasa} from './miasta.ts'
import type {MojBilet} from './moj-bilet.ts'
import type {Obejrzane} from './nowosci/index.ts'
import type {NaPokladzie, NaPromie} from './poklady.ts'
import type {Podroz} from './podroz.ts'
import type {TaxiInfo, Wycena} from './taksowka.ts'
import type {Layer, Steer} from './rail.ts'
import type {PoziomInfo} from './rady.ts'
import type {Rejs} from './rejs.ts'
import type {SklepyObok} from './sklepy-obok.ts'
import type {KasaMyta} from './oplaty.ts'
import type {Wezel} from './wezly.ts'
import type {PlanWiaduktu, Wiadukt} from './wiadukty.ts'
import type {EfektId, ScenaId} from './swiatlo.ts'
import type {SekretId} from './sekrety/index.ts'
import type {Scenka} from './sekrety/scenki.ts'
import type {TitleId} from './titles.ts'
import type {Konto} from './uslugi.ts'
import type {Szambo} from './szambo.ts'
import type {Sprawca} from './wypadek.ts'
import type {ParcelInfo} from './ziemia.ts'
import type {Lift, Wisi} from './zwodzone.ts'
import type {CiosW, Krater, MojaSzkoda, Ogien, StanZywiolow, Szkoda, ZywiolId} from './zywioly.ts'

import type {Mewa, ZBaruId} from './zajecia.ts'
import type {Budowa, Finanse, KlopotZakladu, Postoj, StanSurowcow, UstawTowar, WycenaBudowy, Zastoj} from './surowce.ts'
import type {Przeplyw, PrzewozInfo, Ruszyl, StanTransportu, TasmaInfo} from './transport.ts'

export type {ParcelInfo} from './ziemia.ts'

/** Tyle kawałków w każdą stronę widzi klient */
export const VIEW = 2
/** Ile kawałków wokół miejsca, na które zagląda kamera z daleka */
export const PODGLAD = 1
export const TICK_MS = 100
/** Tyle liczb opisuje jedno pole w wiadomości `pola` */
export const TILE_RECORD = 8

// --- Opisy rzeczy w świecie ---

/** To, co gracz mówi o sobie */
export interface Profile {
  name: string
  look: Look
  /** Kod kraju z `kraje.ts`; pusty, gdy ktoś woli nie mówić */
  country: string
}

export interface PlayerInfo extends Profile {
  id: number
  level: number
  x: number
  y: number
  /** Wysokość nad gruntem, gdy stoi na estakadzie */
  z?: number
  /** Pociąg, w którym siedzi */
  riding: number | null
  /** Auto, w którym siedzi */
  auto?: number | null
  /** Statek, na którym płynie */
  statek?: number | null
  /** Gdzie chodzi po jego pokładzie; wtedy kroki też liczą się od środka statku */
  na?: NaPokladzie
  /** Trzyma się krawędzi podniesionego mostu */
  wisi?: Wisi
  /** Osobisty pojazd, na którym właśnie jedzie */
  gear?: GearId | null
  /** Czynność, która trwa, np. łowienie */
  activity?: Activity | null
  /** Tytuł pod imieniem */
  title?: TitleId | null
  /** Z czego słynie: podium, urząd burmistrza */
  slawa?: Msg
  /** Ma bilet miesięczny, więc przy imieniu stoi znaczek */
  bilet?: true
  /** Rzecz ze sklepu, którą się chwali */
  show?: string
  /** Co niesie w misji */
  niesie?: Rzecz
  /** Latarnie, które zapalił tej nocy */
  lampy?: [x: number, y: number][]
  /** Nosi parasol, który otwiera się w deszczu */
  parasol?: boolean
}

export interface CarInfo {
  type: string
  /** Własne kolory pudła i pasa zamiast fabrycznych */
  paint?: {body: string; accent: string}
  /** Ulepszenia, które widać albo słychać */
  upgrades?: Upgrade[]
  load?: {goods: Goods; amount: number}
  /** Przystanek, na którym to załadowano */
  from?: number
  /** Ładunki wagonu mieszanego, po jednym na przegrodę; wtedy `load` jest puste. Czyta się to przez `przegrodyOf`. */
  przegrody?: {load?: {goods: Goods; amount: number}; from?: number}[]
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
  /** Ilu ludzi dokąd jedzie. Nazwę klient bierze z `nazwy`. Cel to stacja, przy minusie stacja koło cudu, a w starych zleceniach miejscowość. */
  passengers: Heading[]
  /** Auta mieszkańców na pokładzie promu, w takich samych grupach */
  wozy?: Heading[]
  /** Ile mniej więcej zapłacą, w tych samych grupach: [cel, złotówki] */
  due?: [number, number][]
  seats: number
  /** Kolejne stacje kursu */
  stops: number[]
  next: number
  /** Brak = pętla */
  tryb?: Tryb
  /** Wahadło jedzie teraz od końca listy do początku */
  wstecz?: true
  /** Kurs układa się sam */
  auto?: true
  /** Oznaczenie linii na wyświetlaczu; `wlasna`, gdy wpisał je gracz */
  linia?: string
  wlasna?: true
  /** Co robi z towarem na poszczególnych przystankach; brak wpisu = sam wie */
  postoje?: Record<number, Postoj>
  /** Wiezie coś, czego nikt na trasie nie chce; `wyladuj` zostawi to na najbliższej rampie */
  zastoj?: Zastoj
  /** Zapłacone wagony i ulepszenia, które czekają na postój przy przystanku */
  zamowienia?: Zamowienie[]
  status: TrainStatus
  /** Dlaczego stoi, gdy trwa to dłużej niż chwilę */
  powod?: Powod
  /** Stoi na cudzym torze: gospodarz, który może go odesłać */
  gosc?: number
  /** Wykolejony: kiedy dźwig skończy sprzątać */
  until?: number
  /** Nie ma go na mapie: stoi w garażu właściciela */
  garaz?: GarazInfo
}

/** Wagon albo ulepszenie kupione w biegu. Przy odwołaniu wracają wszystkie pieniądze. */
export interface Zamowienie {
  wagon?: string
  ulepszenie?: Upgrade
  zaplacone: number
}

/** Dlaczego pojazd stoi, gdzie to widać i co na to poradzić */
export interface Powod {
  text: Msg
  x: number
  y: number
  /** Co postawić w tym miejscu */
  rada?: 'mijanka' | 'drut' | 'tor' | 'siec'
  /** Cudzy pojazd na torze pytającego: można go odesłać */
  zawadza?: number
  /** Pojazd, o którym mowa w zdaniu, a gdy jest cudzy, także czyj */
  drugi?: {id: number; name: string; kto?: string}
}

export type Heading = [to: number, n: number]

export type TrainStatus =
  | 'postoj'
  | 'jazda'
  | 'stacja'
  | 'zderzenie'
  | 'brak-trasy'
  | 'bocznica'
  | 'brak-pradu'
  /** Czeka pod semaforem, aż odcinek przed nim będzie wolny */
  | 'czerwone'
  /** Po zderzeniu dwóch pociągów: leży i czeka na dźwig */
  | 'wykolejony'
  /** Zszedł z mapy i czeka na lawetę, która dowiezie go na przystanek */
  | 'garaz'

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
  /** Przystanek w polu toru: na chodniku, wysepce albo podniesionej jezdni, bez osobnego pola na peron */
  waski?: true
  /** Rodzaj z catalog/przystanki.ts; bez niego decyduje dawny poziom */
  type?: string
  level: number
  owner: number
  town: number | null
  waiting: Heading[]
  /** Auta mieszkańców w kolejce do rampy: przystań -> ile */
  wozy?: Record<string, number>
  /** Cele, których pasażerowie czekają po drugiej stronie torów albo ulicy */
  naprzeciw?: number[]
  cargo: Partial<Record<Goods, number>>
  /** Towary, które nie mogą tu przyjechać; brak = przyjmuje wszystko */
  nieBierze?: Goods[]
  /** Od czego zależy cena nowej nazwy (shared/nazwy.ts) */
  built?: number
  renamed?: number
  served?: number
}

export interface TownInfo {
  id: number
  name: string
  x: number
  y: number
  population: number
  owner: number | null
  ownerName: string | null
  /** Kto ma tu więcej niż burmistrz, o ile i kiedy zajmie jego miejsce; null = urzędu nie da się teraz przejąć */
  rival?: {id: number; name: string; gap: number; until: number | null}
  /** Miejscowość, która czeka, aż tutejszy burmistrz odpowie na propozycję połączenia, i do kiedy czeka */
  asked?: {id: number; name: string; until: number}
  /** Od czego zależy cena nowej nazwy (shared/nazwy.ts) */
  built?: number
  renamed?: number
  took?: number
}

/** Dokąd ktoś jedzie: stacja albo miejscowość. Tyle wystarczy do napisu i strzałki. */
export interface Place {
  id: number
  name: string
  x: number
  y: number
}

/** Pełny opis miasta do jego panelu */
export interface TownDetails extends TownInfo {
  /** Urzędu nie da się przejąć, dopóki burmistrz gra */
  safe: boolean
  /** Do kogo należy miejscowość, od największej części */
  shares: {id: number; name: string; country: string; value: number}[]
  housing: number
  jobs: number
  /** Ile z tych miejsc pracy jest obsadzonych */
  staff: number
  mood: number
  /** Ilu mieszkańców przybywa teraz na minutę */
  pace: number
  plots: number
  stock: Partial<Record<Goods, number>>
  /** Ile burmistrz dostał już z biletów */
  fees: number
  /** Dawne miejscowości, które weszły w skład tej */
  districts: string[]
  /** Z kim ma wspólną granicę */
  neighbours: TownNeighbour[]
}

export interface TownNeighbour {
  id: number
  name: string
  population: number
  owner: number | null
  ownerName: string
  /** Ile kosztuje połączenie dzisiaj, razem z nazwą */
  cost: number
  /** Kto rządziłby po połączeniu, gdy dziś burmistrzów jest dwóch */
  mayor?: {id: number; name: string}
  /** Osada jest dziś nie do przejęcia, a po połączeniu będzie można zabrać jej urząd jak każdy inny */
  exposed?: true
  /** Nasza propozycja, która czeka na zgodę, i ich propozycja, która czeka na nas. Widzi je tylko burmistrz. */
  ours?: {name: string; cost: number; until: number}
  theirs?: {name: string; cost: number}
}

export interface BuildingInfo {
  id: number
  type: string
  x: number
  y: number
  /** Obrót co 90°, patrz obrys.ts; brak = frontem do ulicy */
  turn?: number
  town: number | null
  owner: number | null
  /** Obsada 0-1, dla fabryk i kopalń */
  staff?: number
  stock?: Partial<Record<Goods, number>>
  /** Prowizja właściciela, gdy ją ustawił */
  margin?: number
  budowa?: Budowa
  ustaw?: Partial<Record<Goods, UstawTowar>>
  /** Ktoś wylał tu szambo i jeszcze nikt nie posprzątał */
  szambo?: Szambo
  /** Przy ładowarce stoi albo czeka auto gracza */
  ladowarka?: LadowarkaInfo
  /** Uszkodzony przez groźną pogodę: nie zarabia */
  szkoda?: Szkoda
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

/** Co można zrobić z przejazdem: reszta wynika z jego kategorii */
export interface StanPrzejazdu {
  /** Ile wraca za zejście na tę kategorię */
  zwrot: Partial<Record<CrossingCategory, number>>
  /** Dlaczego ten gracz nie zejdzie niżej */
  nizejNie?: Msg
  /** Jego przejazdy na tych samych torach, po kolei, razem z tym */
  linia: PrzejazdLinii[]
}
export interface PrzejazdLinii extends Point {
  category: CrossingCategory
  /** Nad tak szeroką drogą nie stanie wiadukt przejazdu */
  szeroki?: true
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

export interface BridgeInfo {
  id: number
  type: string
  owner: number
  /** Pierwsze pole wody, kierunek i liczba pól */
  x: number
  y: number
  dir: Dir
  n: number
  lift?: Lift
}

/** Semafor przy polu toru. Patrzą na niego pociągi jadące w kierunku `dir`. */
export interface SignalInfo {
  x: number
  y: number
  dir: Dir
  owner: number
  red: boolean
  /** To znak kierunku: całym odcinkiem między zwrotnicami jeździ się tylko w stronę `dir` */
  strzalka?: true
}

/** `dla` to numer gracza, po którego przyjechała taksówka; zero, gdy już nikogo nie wiezie */
export type AutoDriver = {kind: 'gracz'; id: number} | {kind: 'policja' | 'kurier'} | {kind: 'taksowkarz'; dla: number} | null

/** Auto, które naprawdę stoi na mapie i do kogoś należy; ruch uliczny z tłem ulic to co innego */
export interface AutoInfo {
  id: number
  type: string
  color: string
  plate: string
  /** 0 = niczyje, na przykład radiowóz */
  owner: number
  ownerName: string
  x: number
  y: number
  /** Wysokość nad gruntem, gdy jest na estakadzie */
  z?: number
  /** Kierunek w radianach: 0 to wschód, rośnie w stronę południa */
  angle: number
  driver: AutoDriver
  /** 0-1 */
  fuel: number
  /** Kogut na dachu jest włączony */
  siren?: boolean
  /** Ilu gości jedzie za autem na sankach */
  kulig?: number
  /** Alarm: ktoś próbuje je ukraść */
  alarm?: boolean
  /** Staranowany radiowóz: stoi i dymi, dopóki kierowca nie odpali go od nowa */
  rozbity?: boolean
  /** Uszkodzone przez groźną pogodę albo okopcone: jedzie powoli */
  szkoda?: Szkoda
  /** Pali się, więc nikt do niego nie wsiądzie */
  plonie?: Ogien
  /** Stanowisko, z którego właśnie leci paliwo */
  tank?: number
  /** Auto na prąd wisi na kablu, także bez kierowcy; `fuel` jest policzone na chwilę `lad.at` */
  lad?: Ladowanie
  /** Stoi na pokładzie płynącego promu i razem z nim się przesuwa */
  prom?: NaPromie
}

/** Drobna rzecz postawiona przez gracza; rodzaje w catalog/ozdoby.ts */
export interface OzdobaInfo {
  id: number
  type: string
  /** Dokładne miejsce, z dokładnością do ósmej części pola */
  x: number
  y: number
  /** Obrót co 45°, 0-7 */
  turn: number
  owner: number
  color?: string
  /** Efekt światła inny niż fabryczny; patrz swiatlo.ts */
  effect?: EfektId
  /** Zgaszona ręcznie */
  off?: boolean
  text?: string
  /** Grafika na banerze: adres pod /banery/ */
  image?: string
}

/** Statek na wodzie albo przy pomoście; rodzaje w catalog/statki.ts */
export interface StatekInfo {
  id: number
  type: string
  name: string
  color: string
  owner: number
  ownerName: string
  x: number
  y: number
  /** Jak w autach: 0 to wschód, rośnie w stronę południa */
  angle: number
  /** Kto stoi za sterem */
  helm: number | null
  /** 0-1; statek bez silnika ma zawsze 1 */
  fuel: number
  /** Żagiel 0-1 */
  sail?: number
  /** Jedzie właśnie na lawecie: do kiedy */
  hauled?: number
  /** Skąd i dokąd jedzie, żeby mapa pokazała postęp */
  haul?: {since: number; from: [number, number]; to: [number, number]; rail: boolean}
  /** Kiedy zaczął tonąć; potem jako wrak czeka w stoczni na naprawę */
  sunk?: number
  /** Turyści albo mieszkańcy na pokładzie; `to` to pomost, na którym chcą wysiąść, a null = byle inny */
  guests?: {n: number; from: number; to: number | null; x: number; y: number}
  cargo?: {goods: Goods; n: number}
  /** Rejs z kapitanem: z niego i z zegara każdy ekran sam liczy, gdzie statek jest */
  rejs?: Rejs
  /** Rampa leży na przystani; który to koniec: 1 dziób, -1 rufa */
  rampa?: 1 | -1
  /** Kurs, pasażerowie i zarobek; brak, dopóki statek nie miał kapitana */
  kurs?: TrainInfo
}

/** Co czeka na nabrzeżu, przy którym stoi mój statek */
export interface PortDetails {
  id: number
  /** Turyści: wysiądą na każdym innym pomoście */
  tourists: number
  /** Mieszkańcy, którzy nie mają jak przejść na drugi brzeg */
  ferry: {n: number; to: number; name: string; x: number; y: number; pay: number} | null
  /** Towar tej krainy i cena za sztukę */
  goods: Goods
  stock: number
  price: number
  /** Ile dadzą tu za całą moją ładownię; null = nie skupują, bo sami to mają */
  offer: number | null
}

/** Miejsce, do którego laweta dowiezie statek: odkryta stocznia albo własny pomost */
export interface PortStop {
  id: number
  type: string
  x: number
  y: number
  /** Najbliższa miejscowość; pusta, gdy dookoła tylko mewy */
  town: string
  mine: boolean
  /** Statki, które mają tam dość głęboko */
  fits: number[]
  /** Statki, które dojadą tam po moich torach, czyli za ułamek ceny */
  rail: number[]
}

export interface Friend extends Profile {
  id: number
  online: boolean
  /** Gdzie teraz jest; tylko znajomi w grze */
  at?: {x: number; y: number}
  /** Pamiątki i luksusy, które ma */
  shelf?: string[]
  /** Może budować na mojej ziemi i ruszać moje rzeczy */
  moze?: true
  /** Pozwala mi na to samo u siebie */
  pozwala?: true
  /** Jego znacznik na mapie */
  znak?: Point
  bilet?: true
}

export interface Sms {
  /** Z kim jest ta rozmowa */
  with: number
  mine: boolean
  text: string
  at: number
  /** Jeszcze nieprzeczytana */
  fresh?: boolean
  /** Zdjęcie albo prezent; `text` jest wtedy pusty */
  dar?: Dar
  /** Prezent jeszcze nierozpakowany */
  czeka?: true
}

/** Co wkłada się do paczki; serwer sprawdza, czy naprawdę się to ma. Przeglądarka umie wysłać tylko ArrayBuffer. */
export type NowyDar = {money: number} | {find: FindId} | {item: string} | {goods: Goods; n: number} | {photo: ArrayBuffer | Uint8Array}

export interface Delivery {
  id: number
  item: string
  count: number
  /** Budynek, pod który jedzie */
  to: number
  toName: string
  arrives: number
  state: 'pakowanie' | 'w-drodze' | 'czeka'
  /** Gdzie leży, gdy już czeka */
  x: number
  y: number
}

export interface PhoneState {
  friends: Friend[]
  /** Kto chce się poznać */
  asks: Friend[]
  sms: Sms[]
  deliveries: Delivery[]
  /** Sklepy, w których gracz już był: tylko z nich da się zamówić */
  shops: {id: number; name: Msg; type: string; far: number; x: number; y: number}[]
  /** Własne budynki, pod które można zamawiać; najbliższe na początku */
  homes: ({id: number; name: string} & Address)[]
  blocked: Friend[]
}

export interface ShopDetails {
  id: number
  type: string
  owner: number | null
  ownerName: string
  /** Prowizja właściciela, 0.2 = 20% */
  margin: number
  /** Cena już z prowizją; kto kupuje u siebie, płaci bez niej */
  items: {id: string; price: number}[]
  /** Towary krainy na targu: ile płacą i za ile sprzedają */
  goods?: {goods: Goods; buy: number; sell: number | null; stock: number}[]
}

export interface BuildingDetails {
  id: number
  type: string
  owner: number | null
  ownerName: string
  ownerCountry: string
  /** Ilu ludzi tu mieszka albo pracuje, i na ilu jest miejsce */
  people: number
  room: number
  /** Ile zarabia właścicielowi na minutę */
  income: number
  margin: number | null
  /** Na co da się przebudować i za ile; `wycena` to materiały, widzi ją tylko właściciel */
  upgrades: {to: string; price: number; wycena?: WycenaBudowy}[]
  /** Co w okolicy podnosi czynsz i do ilu razy */
  around: Around
  appeal: number
  /** Zakład albo kopalnia stoi i to jest powód */
  klopot?: KlopotZakladu
  /** Stanowisko z benzyną: wspólny zbiornik całej stacji */
  stacja?: {jest: number; miejsce: number; stanowisk: number}
}

/** Za co ściga policja */
export type Crime = 'predkosc' | 'kradziez' | 'potracenie' | 'ucieczka' | 'wymuszenie' | 'podprad' | 'staranowanie'
export interface Wanted {
  crime: Crime
  since: number
  /** Ile radiowozów jedzie */
  cars: number
  /** Któryś radiowóz właśnie wyjeżdża przed maskę */
  late?: boolean
  /** Jak blisko jest złapania, od 0 do 1: rośnie, gdy stoi się przy radiowozie; bez pola nikt nie łapie */
  lapie?: number
  /** Jak blisko jest zgubienia pościgu, od 0 do 1; bez pola wcale */
  gubi?: number
  /** Któryś radiowóz widzi ściganego */
  widza?: boolean
}

/** Warstwy pól, które idą przez sieć jako bajty */
export const CHUNK_LAYERS = ['rail', 'tram', 'road', 'wire', 'surface', 'pasy'] as const
/** Kawałek w paczce: warstwy w kolejności `CHUNK_LAYERS`, a przed nimi cała reszta zapisana jako JSON w bajtach */
export type PackedChunk = [info: Uint8Array, ...layers: (Uint8Array | null)[]]

/** Warstwy kawałka: null, gdy pusta */
export interface ChunkInfo {
  cx: number
  cy: number
  rail: Uint8Array | null
  tram: Uint8Array | null
  road: Uint8Array | null
  wire: Uint8Array | null
  /** Numer nawierzchni z drogi.ts; liczy się tylko tam, gdzie jest droga */
  surface: Uint8Array | null
  /** Przekrój drogi z pasy.ts: po dwa bajty na pole, młodszy pierwszy; brak = same zwykłe drogi */
  pasy?: Uint8Array | null
  /** Klucze złóż z generatora, których tu nie ma, bo wypadły pod drogą */
  buried?: number[]
  /** Do którego miasta należy działka: [klucz działki, id miasta] */
  plots: [number, number][]
  /** Działki, które ktoś kupił */
  parcels: ParcelInfo[]
  /** Mosty, które choć jednym polem leżą w kawałku */
  bridges: BridgeInfo[]
  /** Ronda i węzły, tak samo */
  wezly?: Wezel[]
  /** Wiadukty, tak samo; jezdnia na nich jest wśród węzłów */
  wiadukty?: Wiadukt[]
  signals: SignalInfo[]
  autos: AutoInfo[]
  statki: StatekInfo[]
  ozdoby: OzdobaInfo[]
  buildings: BuildingInfo[]
  /** Taśmy, trasy z towarem, które zaczynają się w kawałku, i to, co po nich właśnie jedzie */
  tasmy?: TasmaInfo[]
  przewozy?: PrzewozInfo[]
  wRuchu?: Ruszyl[]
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
  /** Wysokość razem z miejscem: na polu z tunelem mówi, czy stoi się w nim, czy na górze nad nim */
  z?: number
  riding: number | null
  /** Numer bieżącego celu i liczniki, z których widać postęp */
  goal: number
  stats: Record<string, number>
  /** Dwa miejsca na pierwsze przystanki i tor między nimi, gdy cel każe je zbudować */
  trasa: Trasa | null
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
  /** Zdobyte szczyty */
  szczyty?: number[]
  /** Ile drobiazgów ma już w świecie; limit jest w ozdoby.ts */
  drobiazgi?: number
  /** Odkryte easter eggi */
  sekrety: SekretId[]
  /** Cele po głównej liście */
  cele: CeleGracza
  /** Cel całego serwera na ten tydzień */
  tydzien: CelTygodnia
  /** Co czeka na naprawę po groźnej pogodzie */
  szkody: MojaSzkoda[]
  /** Auto, w którym siedzi */
  auto: number | null
  /** Statek, na którym płynie */
  statek: number | null
  /** Miejsce na pokładzie, po którym chodzi; null = stoi za sterem albo na swoim miejscu */
  na?: NaPokladzie | null
  /** Trzyma się krawędzi podniesionego mostu i nie może chodzić, dopóki most nie opadnie */
  wisi?: Wisi | null
  misje: Misja[]
  /** Znajomy, na którego pokazuje kompas */
  kompas: number | null
  konto: Konto | null
  /** Ile sekund już gra, na chwilę wejścia */
  grane: number
  /** Reklamy wyłączone na zawsze */
  bezReklam: boolean
  /** Bilet miesięczny; null = nie ma albo już się skończył */
  bilet: MojBilet | null
  /** Rzeczy ze sklepów: ile sztuk */
  items: Record<string, number>
  /** Towary niesione na plecach */
  bag: Partial<Record<Goods, number>>
  /** Towary w składach gracza: z nich buduje się wszędzie */
  depot: Partial<Record<Goods, number>>
  phone: boolean
  /** Nieprzeczytane wiadomości i prośby */
  unread: number
  /** Znajomi, u których wolno budować i ruszać ich rzeczy; ekran pyta o to przez `world.moge` */
  pozwalaja: number[]
  /** Kupione ubrania, np. `hat:korona` */
  wardrobe: string[]
  wanted: Wanted | null
  /** Zamówiona taksówka albo ta, w której siedzi */
  taxi?: TaxiInfo | null
  /** Jazda próbna: do kiedy i spod którego salonu */
  trial?: {until: number; x: number; y: number} | null
  /** Ile zarabiają na minutę budynki gracza */
  income: number
  /** Ile średnio wpada na minutę z całego majątku, policzone z ostatnich minut */
  naMinute?: number
  /** Z czego gracz może budować: suma ze wszystkich magazynów, bez składu podręcznego i bez towaru z hurtowni dla zakładów */
  zapasy?: Partial<Record<Goods, number>>
  /** Klucze własnych działek */
  land: number[]
  /** Ile z nich liczy się do limitu poziomu */
  plots: number
  /** Ile ma przystanków, także tych daleko stąd */
  przystanki: number
  /** Akty w ostatnim tygodniu i po terminie: ile ich jest i za ile przedłuża się wszystkie naraz */
  konczace: {n: number; cena: number}
  /** Tory tylko dla własnych pociągów */
  closed: boolean
  /** Własna opłata za tory: ile razy zwykła, czy płacą też ludzie ze zgodą i od kiedy; brak = zwykła */
  stawka?: {razy: number; zgodaPlaci?: true; od: number}
  /** Ceny bramek, na które gracz się już zgodził: numer bramek -> ile */
  myta?: Partial<Record<string, number>>
  /** Rzecz ze sklepu, którą się chwali */
  show: string | null
  /** Co jeszcze działa po jedzeniu i do kiedy */
  buffs: Buffs
  /** Które nowości z ostatnich wersji już widać było u tego gracza */
  nowosci: Obejrzane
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
  /** Ile osób wiezie i na ile ma miejsc; brak miejsc = pociąg nie wozi ludzi */
  people: number
  seats: number
  /** Towar na wagonach i ich ładowność */
  /** `tylko`: same wagony pod jeden towar, więc niczego spoza tej listy nie zabierze */
  cargo?: {amount: number; room: number; towary?: Goods[]; tylko?: Goods[]}
  stops: number[]
  next: number
  tryb?: Tryb
  wstecz?: true
  auto?: true
  linia?: string
  powod?: Powod
  /** Od kiedy stoi z jakimś powodem, według zegara serwera: chwilowych postojów lista nie zgłasza */
  stoi?: number
  /** Nie ma go na mapie; `x` i `y` to miejsce, z którego zjechał */
  garaz?: GarazInfo
  /** Ile zapłaconych wagonów i ulepszeń czeka na postój */
  zamowien?: number
  /** Numer sieci, po której jeździ: kurs da się skopiować tylko w obrębie jednej */
  siec: number
  /** Za ile zatrudni się tu maszynistę: niektóre przystanki dają zniżkę */
  najem: number
  /** Kurs kapitana: numer i kolor statku, którym płynie */
  statek?: number
  kolor?: string
  /** Statek leży na dnie i czeka na stocznię */
  wrak?: true
  /** Statek jedzie na lawecie: do kiedy */
  laweta?: number
}

/** Droga między dwoma przystankami kursu, do narysowania na mapie */
export interface Szkic {
  /** Pola, na których droga skręca, razem z końcami: x, y, x, y */
  xy: number[]
  /** Tędy też wraca, więc strzałek nie ma po co rysować */
  wraca?: true
  /** Drogi nie ma: zostaje prosta kreska od przystanku do przystanku */
  brak?: true
}

/** Kurs ułożony przez grę. Jeszcze nie jeździ: gracz ogląda go na mapie i zatwierdza. */
export interface Uklad {
  stops: ReachStop[]
  tryb: Tryb
  opis: Msg
}

/** Stacja, do której dany pociąg naprawdę dojedzie i z której wróci */
export interface ReachStop {
  id: number
  name: string
  x: number
  y: number
  owner: number
  ownerName: string
  /** Pola po torach od pociągu albo od ostatniego przystanku kursu */
  far: number
  waiting: number
  /** Tyle zostanie z kompletu pasażerów za ten odcinek, już bez udziału maszynisty i opłat za cudze tory; 0 = pociąg nie wozi ludzi */
  pay: number
  /** Ile z tego odcinka zabiorą opłaty za cudze tory; brak = nic */
  tory?: number
}

/** Co jedno okrążenie kursu zapłaci za cudze tory */
export interface OplatyKursu {
  /** Od najdroższego. `razy` to stawka, którą trzeba odesłać przy zapisaniu kursu, a `potem` to zapowiedziana podwyżka. */
  komu: {id: number; kto: string; razy: number; zl: number; potem?: {zl: number; od: number}}[]
  /** Ile sekund trwa najszybsze okrążenie: bez tłoku na peronach i czekania na torach */
  obieg: number
  /** Ile da na nim komplet pasażerów, zanim odejmie się tory; 0 = pociąg nie wozi ludzi */
  komplet: number
}

export interface Reach {
  /** Którędy biegnie kurs, odcinek po odcinku; bez tego pola droga jeszcze się liczy */
  trasy?: Szkic[]
  /** Przystanki samego kursu, po kolei: panel zna z nich nazwy, miejsca i właścicieli także tam, gdzie gracza nigdy nie było */
  kurs?: ReachStop[]
  /** Przystanki kursu, do których pojazd nie dojedzie, każdy ze swoim powodem. Lista `stops` liczy się wtedy bez nich. */
  zle?: {id: number; why: Powod}[]
  /** Od najbliższej */
  stops: ReachStop[]
  /** Dlaczego nie ma z czego ułożyć kursu i w którym miejscu to widać */
  why: Powod | null
  /** Kurs da się przejechać, ale utknie o inny pociąg: powód znany, zanim ktokolwiek ruszy */
  ostrzezenie?: Powod
  /** Są i dalsze stacje, tylko lista ich nie zmieści: trzeba szukać po nazwie */
  more?: true
  /** Długi kurs liczy się na raty: trzeba zapytać jeszcze raz */
  pending?: true
  /** Ile ten kurs zapłaci za cudze tory; brak = nic */
  oplaty?: OplatyKursu
}

/** Pojazd, który może dojechać na przystanek. O cudzym jest tu tylko to, co widać, gdy stoi się obok niego. */
export interface Dojazd {
  id: number
  /** To statek, a nie pociąg; w środku kolor kadłuba */
  statek?: string
  /** Rodzaj statku albo pierwszego pojazdu w składzie */
  type: string
  name: string
  owner: number
  ownerName: string
  /** Ile pól ma do przejechania, a statek w linii prostej */
  far: number
  paint?: {body: string; accent: string}
  linia?: string
  /** Brak, gdy nikt go nie prowadzi */
  status?: TrainStatus
  /** Ma ten przystanek w kursie */
  kurs?: boolean
  /** Właśnie tu jedzie */
  jedzie?: boolean
  /** Już tu stoi */
  stoi?: boolean
}

export interface Dojazdy {
  /** Najpierw pojazdy pytającego, w każdej grupie te z tym przystankiem w kursie, a potem od najbliższego */
  lista: Dojazd[]
  /** Ile pasuje do pytania; lista bywa krótsza */
  pasuje: number
  /** Ile jest wszystkich i ile z nich pytającego, bez szukania */
  razem: number
  moich: number
  /** Dlaczego nie ma tu żadnego pojazdu pytającego; `kto` to jego najbliższy pojazd, o którym mowa */
  brak?: Powod & {kto?: string}
}

// --- Czynności ---

export type Action =
  /** `bed`: podkład wydzielonego torowiska tramwajowego, numer z tramwaj.ts */
  /** `drut` wiesza od razu trakcję, a `wiadukty` mówią, na których polach ścieżki tor idzie górą */
  | {t: 'tor'; layer: Layer; path: [number, number][]; bed?: number; drut?: boolean; wiadukty?: PlanWiaduktu[]}
  | {t: 'zburz-tor'; layer: Layer; tiles: [number, number][]}
  | {t: 'trakcja'; tiles: [number, number][]}
  /** Druty trolejbusowe nad jezdnią */
  | {t: 'siec'; tiles: [number, number][]}
  | {t: 'zdejmij-siec'; tiles: [number, number][]}
  /** `przekroj` to numer z pasy.ts; bez niego zwykła droga 1+1 */
  | {t: 'droga'; path: [number, number][]; kind?: number; przekroj?: number}
  /** Ostatnia zmiana na drogach wraca do poprzedniego stanu, a pieniądze razem z nią */
  | {t: 'cofnij-droge'}
  | {t: 'zburz-droge'; tiles: [number, number][]}
  /** Rondo, estakada albo węzeł; `x, y` to lewy górny róg po obrocie */
  | {t: 'wezel'; type: string; x: number; y: number; turn: number; kind: number; n?: number; przekroj?: number}
  | {t: 'zburz-wezel'; id: number}
  | {t: 'most'; type: string; x: number; y: number; dir: Dir; n: number}
  | {t: 'zburz-most'; id: number}
  /** Pasażer albo armator prosi kapitana, żeby nie czekał dłużej w przystani */
  | {t: 'odplywaj'; statek: number}
  /** Mosty gracza z całego świata, żeby stocznia powiedziała, pod którymi statek się zmieści */
  | {t: 'moje-mosty'}
  /** Pusty wiadukt: `x, y` to pierwsze pole rampy, a `n` liczy pola razem z obiema */
  | {t: 'wiadukt'; type: string; x: number; y: number; dir: Dir; n: number}
  | {t: 'zburz-wiadukt'; id: number}
  /** Ze `strzalka` staje znak kierunku, a nie semafor */
  /** sama: znak przyszedł razem z dwoma torami, więc ustąpi peronowi, do którego nie dałoby się wrócić */
  | {t: 'semafor'; x: number; y: number; dir: Dir; strzalka?: true; sama?: true}
  | {t: 'zburz-semafor'; x: number; y: number; dir: Dir}
  /** Prowadzący przejeżdża najbliższe czerwone i odpowiada za skutki */
  | {t: 'na-czerwonym'}
  | {t: 'tylko-moje'; on: boolean}
  /** Własna opłata za tory: ile razy zwykła i czy płacą też ludzie ze zgodą */
  | {t: 'stawka-torow'; razy: number; zgodaPlaci: boolean}
  /** Bramki na autostradzie: staną w prostym kawałku drogi, w który gracz kliknął */
  | {t: 'myto'; x: number; y: number}
  | {t: 'myto-cena'; id: number; zl: number; znajomi: boolean}
  | {t: 'myto-kasa'; id: number}
  /** `zl` to kwota, którą kierowca właśnie widzi */
  | {t: 'myto-zgoda'; id: number; zl: number}
  /** Bez toru pod spodem przystanek przychodzi z kawałkiem szyn; `axis` mówi, w którą stronę, a `side`, po której z nich ma być peron */
  | {t: 'stacja'; layer: Layer; x: number; y: number; axis?: Dir; side?: Dir; type?: string}
  /** Kogo obsłuży przystanek na tym polu i dokąd by jeździli */
  /** `type` to rodzaj przystanku, który ktoś trzyma w ręku: od niego zależy, z jak daleka przyjdą ludzie */
  | {t: 'rozeznanie'; layer: Layer; x: number; y: number; type?: string}
  /** Ile pól musi mieć w tym miejscu mijanka, żeby zmieścił się na niej najdłuższy skład tej linii */
  | {t: 'jaka-mijanka'; layer: Layer; x: number; y: number}
  /** Przebudowa na inny rodzaj; bez `to` na pierwszy z możliwych */
  | {t: 'ulepsz-stacje'; id: number; to?: string}
  | {t: 'zburz-stacje'; id: number}
  | {t: 'nazwij-stacje'; id: number; name: string; price: number}
  /** `depot`: numer zajezdni, gdy kupuje się w niej, a nie na przystanku */
  /** `ile`: kilka sztuk naraz; `linia`: numer mojego pojazdu, którego kurs i numer linii mają od razu dostać */
  | {t: 'kup-pociag'; vehicle: string; station?: number; depot?: number; ile?: number; linia?: number}
  /** Zanim ktoś kupi kilka: ile się zmieści i na jakie linie; z `linia` także, czy tam dojedzie */
  | {t: 'kupno'; vehicle: string; station?: number; depot?: number; linia?: number}
  /** Czy taki pojazd pojedzie z tego przystanku; nic nie kosztuje i niczego nie zmienia */
  | {t: 'przymierz'; vehicle: string; station: number}
  | {t: 'kup-wagon'; train: number; vehicle: string}
  | {t: 'odczep-wagon'; train: number; index: number}
  | {t: 'sprzedaj-pociag'; train: number}
  | {t: 'ulepsz-pociag'; train: number; upgrade: Upgrade}
  | {t: 'maluj'; train: number; index: number; paint: {body: string; accent: string} | null}
  | {t: 'nazwij-pociag'; train: number; name: string; price: number}
  | {t: 'wsiadz'; train: number}
  | {t: 'wysiadz'}
  /** Ktoś stoi na peronie i zaraz wsiądzie: maszynista poczeka jeszcze parę sekund */
  | {t: 'przytrzymaj'; train: number}
  /** Przystanek, na którym pasażer wysiądzie sam; null = jeszcze nie wie */
  | {t: 'wysiade'; station: number | null}
  | {t: 'zawroc'}
  /** Oznaczenie linii na wyświetlaczu; puste = numer z kursu. `wszystkie`: także w pojazdach z tym samym kursem. */
  | {t: 'nazwij-linie'; train: number; linia: string; wszystkie?: boolean}
  /** Laweta stawia pojazd na wybranym przystanku; z garażu jedzie chwilę */
  | {t: 'przywolaj'; train: number; station: number}
  /** Pojazd schodzi z mapy, ale zostaje na liście właściciela */
  | {t: 'do-garazu'; train: number}
  /** `auto`: dalej kurs układa się sam, gdy zmieni się sieć */
  /**
   * `wzor`: pojazd, od którego wzięto kurs; razem z kursem przechodzi numer linii, chyba że `numer` to false.
   * `tory` to opłaty, które gracz widział przed zapisaniem: numer właściciela torów i jego stawka.
   */
  | {
      t: 'zatrudnij'
      train: number
      stops: number[]
      tryb?: Tryb
      auto?: boolean
      wzor?: number
      numer?: boolean
      tory?: [number, number][]
    }
  /** Najlepszy kurs dla tego pojazdu; `pending` w odpowiedzi znaczy, że trzeba zapytać jeszcze raz */
  | {t: 'uloz-kurs'; train: number}
  /** Ten sam kurs dla innych własnych pojazdów, także tych bez maszynisty */
  | {t: 'kopiuj-kurs'; train: number; to: number[]; numer?: boolean}
  /** Pełny opis własnego pojazdu, choćby był na drugim końcu świata */
  | {t: 'pociag'; train: number}
  | {t: 'odwolaj-zamowienie'; train: number; index: number}
  /** Właściciel toru odsyła cudzy pojazd, który na nim stoi */
  | {t: 'odeslij'; train: number}
  | {t: 'zwolnij'; train: number}
  /** Kto może dojechać na ten przystanek; `pending` w odpowiedzi znaczy, że trzeba zapytać jeszcze raz. `typy` to rodzaje, których nazwa w języku gracza pasuje do szukanej. */
  | {t: 'dojada'; station: number; ile?: number; szukaj?: string; typy?: string[]; moje?: boolean}
  /** Dokąd dojedzie ten pociąg; `stops` to przystanki kursu wybrane do tej pory */
  | {t: 'zasieg'; train: number; stops: number[]; name?: string; tryb?: Tryb}
  /** Którędy jeżdżą te pojazdy, na mapę; kogo nie ma w odpowiedzi, ten jeszcze się liczy */
  | {t: 'trasy'; trains: number[]}
  /** Nazwy celów spoza okolicy, stacji i miejscowości. Klient pyta o każdą raz, bez minusa. */
  | {t: 'nazwy'; ids: number[]}
  | {t: 'nazwij-miasto'; town: number; name: string; price: number}
  /** Burmistrz sam oddaje urząd temu, kto ma w miejscowości więcej */
  | {t: 'oddaj-urzad'; town: number}
  /** Połączenie z sąsiadem; `cost` to kwota z ekranu, więcej nie bierzemy */
  | {t: 'polacz-miasta'; town: number; with: number; name: string; cost: number}
  /** Odpowiedź na propozycję, którą złożyła miejscowość `town` */
  | {t: 'unia'; town: number; ok: boolean}
  /** `name` nazywa nową osadę, gdy dom staje z dala od innych */
  /** `dostawa` to koszt materiałów z ekranu (`WycenaBudowy.koszt`): więcej nie bierzemy */
  | {t: 'budynek'; type: string; x: number; y: number; turn?: number; name?: string; dostawa?: number}
  /** Skąd przyjadą materiały, za ile, jak długo to potrwa i czego brakuje; `id` przy przebudowie */
  | {t: 'wycena-budowy'; type: string; x: number; y: number; id?: number}
  | {t: 'zburz-budynek'; id: number}
  | {t: 'ulepsz-budynek'; id: number; to: string; dostawa?: number}
  | {t: 'marza'; id: number; margin: number}
  | {t: 'budynek-info'; id: number}
  // Ziemia; `price` to kwota z ekranu, nigdy nie bierzemy więcej bez pytania
  | {t: 'kup-dzialke'; plot: number; price: number}
  | {t: 'wystaw'; plot: number; price: number | null}
  /** Bez działki: wszystkie, którym kończy się akt */
  | {t: 'przedluz'; plot: number | null; price?: number}
  // Tragarze i taśmy, docs/TRANSPORT.md. Końce trasy to numery budynków albo przystanków.
  /** Wszystko, co wchodzi i wychodzi z tego miejsca */
  | {t: 'transport'; id: number}
  /** Zatrudnia tragarzy na trasie z `z` do `do`, a z `id` zmienia tych, którzy już pracują. Null = gra sama wie. */
  | {t: 'tragarze'; id?: number; z: number; do: number; ile: number; towary: Goods[] | null; zostaw: number | null}
  | {t: 'zwolnij-tragarzy'; id: number}
  /** Zwalnia wszystkich własnych tragarzy przy tym miejscu, a z `trasy` tylko tych; `cofam`: pomyłka, której gra nie pamięta */
  | {t: 'zwolnij-wszystkich'; id: number; trasy?: number[]; cofam?: true}
  /** Zakłada wszystkie trasy, które panel podpowiada dla tego miejsca; `zwolnieni`: te, z których gracz sam zwolnił ludzi */
  | {t: 'podlacz'; id: number; zwolnieni?: true}
  /** Taśma przez te pola; `z` i `do` to budynki na końcach, a null, gdy koniec dochodzi do leżącej już taśmy */
  | {t: 'tasma'; path: [number, number][]; z: number | null; do: number | null}
  | {t: 'zburz-tasme'; tiles: [number, number][]}
  /** Ustawia bramkę albo dostawia nową przy ścianie; null zdejmuje ją, a taśma zostaje */
  | {t: 'bramka'; x: number; y: number; dir: Dir; ustaw: {wy?: Przeplyw; we?: Przeplyw} | null}
  // Surowce, docs/SUROWCE.md
  | {t: 'surowce'}
  /** Limit i zapas jednego towaru w magazynie; null = domyślnie */
  | {t: 'ustaw-towar'; id: number; goods: Goods; ustaw: UstawTowar | null}
  /** Dostawa do magazynu; `z` to inny własny magazyn albo null, czyli hurtownia (tylko `StanMagazynu.hurt`), a `price` to kwota z ekranu */
  | {t: 'zamow-towar'; do: number; z: number | null; goods: Goods; n: number; price: number}
  /** Z placu zakładu albo z magazynu do plecaka i bagażnika */
  | {t: 'wez-towar'; id: number; goods: Goods; count: number}
  /** Co pojazd robi z towarem na tym przystanku; null = sam wie */
  | {t: 'ustaw-postoj'; train: number; station: number; postoj: Postoj | null}
  /** Przystanki kursu, przy których są dwa tory */
  | {t: 'perony'; train: number}
  /** Na którym torze tego przystanku staje pojazd; null = na dowolnym wolnym */
  | {t: 'ustaw-peron'; train: number; station: number; peron: 0 | 1 | null}
  /** Czy ten towar może tu przyjechać; ustawia właściciel przystanku */
  | {t: 'przyjmuj-towar'; id: number; goods: Goods; tak: boolean}
  | {t: 'przyjmuj-wszystko'; id: number}
  /** Wyładowuje na rampę to, czego nikt na trasie nie chce, tu albo na najbliższym postoju */
  | {t: 'wyladuj'; train: number}
  | {t: 'finanse'}
  /** Skąd są punkty i co zrobić, żeby było ich więcej */
  | {t: 'poziom'}
  // Sklepy i towary krain
  | {t: 'sklep'; id: number}
  | {t: 'kup'; shop: number; item: string; count: number}
  | {t: 'uzyj'; item: string}
  /** Wszystko z kieszeni naraz */
  | {t: 'sprzedaj-znaleziska'; shop: number}
  | {t: 'kup-towar'; shop: number; goods: Goods; count: number}
  | {t: 'sprzedaj-towar'; shop: number; goods: Goods; count: number}
  | {t: 'do-skladu'; id: number}
  // Auta
  /** `trade` to własne auto oddawane w rozliczeniu */
  | {t: 'kup-auto'; shop: number; type: string; color: string; trade?: number}
  /** `what` to id auta albo `gear:` i pojazd osobisty */
  | {t: 'probna'; shop: number; what: string; color?: string}
  | {t: 'serwis'; shop: number; auto: number; color?: string}
  /** Bez `what` jakikolwiek salon, a z nim taki, który to ma */
  | {t: 'najblizszy-salon'; what?: string}
  /** Najbliższe sklepy każdego rodzaju, na mapę i listę */
  | {t: 'sklepy-obok'}
  /** Postać nie ma jak wyjść z zaułka; `x, y` to wolne pole, które widzi gra gracza, a `nie` odwołuje prośbę */
  | {t: 'utkniecie'; x?: number; y?: number; nie?: true}
  /** Najbliższe budynki tych rodzajów w odkrytej części świata */
  | {t: 'szukaj'; types: string[]}
  | {t: 'wsiadz-auto'; auto: number}
  | {t: 'wysiadz-auto'}
  | {t: 'sprzedaj-auto'; auto: number}
  /** Włącza i wyłącza. Elektryka można podłączyć i odłączyć także z zewnątrz, a wtedy `auto` mówi którego. */
  | {t: 'tankuj'; stand: number; auto?: number}
  /** Czekanie na wolną ładowarkę */
  | {t: 'kolejka'; stand: number; auto: number; stan: boolean}
  /** Moje auto trafiło przechodnia z tła: jego adres (pole i numer) i miejsce */
  | {t: 'potracilem'; dom: [number, number, number]; x: number; y: number}
  | {t: 'laweta'; auto: number}
  | {t: 'ukradnij'; auto: number}
  /** Szambiarka pod cudzym domem; `dom` to budynek */
  | {t: 'wylej-szambo'; dom: number}
  | {t: 'sprzataj-szambo'; dom: number}
  | {t: 'kulig'}
  | {t: 'auta'}
  // Drobne rzeczy: lampy, ławki, tabliczki; `baner` to numer kupionego banera, bez niego nośnik na grafikę nie stanie
  | {t: 'postaw'; type: string; x: number; y: number; turn: number; color?: string; text?: string; effect?: EfektId; baner?: number}
  /** Płot na całą długość; `cena` to kwota z ekranu, więc nikt nie zapłaci więcej, niż widział */
  | {t: 'postaw-ciag'; type: string; ksztalt: Ksztalt; x1: number; y1: number; x2: number; y2: number; cena: number; color?: string}
  | {t: 'zmien-ozdobe'; id: number; color?: string; text?: string; effect?: EfektId; off?: boolean}
  /** Wszystkie własne lampki wokół tej jednej: scena albo to samo ustawienie */
  | {t: 'zmien-ozdoby'; id: number; scene?: ScenaId; color?: string; effect?: EfektId; off?: boolean}
  | {t: 'zabierz-ozdobe'; id: number}
  | {t: 'zabierz-ciag'; ids: number[]}
  // Statki; `shop` to stocznia, a `to` pomost albo stocznia, pod którą ma przyjechać laweta
  /** W stoczni albo na przystani, a tam z dopłatą za dowóz */
  | {t: 'kup-statek'; shop?: number; station?: number; type: string; color: string; name: string}
  | {t: 'wsiadz-statek'; statek: number}
  | {t: 'wysiadz-statek'}
  | {t: 'sprzedaj-statek'; statek: number}
  /** Zakłada kurs statku i oddaje jego numer: dalej układa się go tak samo jak kurs pociągu */
  | {t: 'kapitan'; statek: number}
  | {t: 'nazwij-statek'; statek: number; name: string}
  | {t: 'zagiel'; up: number}
  | {t: 'przewiez-statek'; statek: number; to: number}
  | {t: 'napraw-statek'; statek: number; shop: number}
  /** Uderzenie w skałę albo lód; tonie tylko ten, który miał nie tonąć nigdy */
  | {t: 'przeciek'}
  /** Huk na niby w stronę punktu */
  | {t: 'salwa'; x: number; y: number}
  // Nabrzeże: `port` to pomost albo stocznia, przy której stoi statek; `to` null = turyści
  | {t: 'port'; port: number}
  | {t: 'zabierz-gosci'; port: number; to: number | null}
  | {t: 'wysadz-gosci'}
  | {t: 'zaladuj-statek'; port: number; count: number}
  | {t: 'rozladuj-statek'; port: number}
  /** Własne statki, a z `statek` jeden dowolny, o ile pływa w odkrytej okolicy */
  | {t: 'statki'; statek?: number}
  // Misje: propozycje przychodzą same, zależnie od miejsca
  | {t: 'wez-misje'; id: number}
  | {t: 'porzuc-misje'; id: number}
  | {t: 'misja-krok'; id: number}
  | {t: 'kompas'; player: number | null}
  /** Kamera zagląda w miejsce spoza okolicy; null, gdy wróciła */
  | {t: 'podejrzyj'; at: Point | null}
  /** Mój znacznik dla znajomych; null, gdy go zdjęto albo nie chcę pokazywać */
  | {t: 'znak'; at: Point | null}
  /** Zaczęła się albo skończyła reklama na cały ekran: przez ten czas nic się graczowi nie stanie */
  | {t: 'reklama'; on: boolean}
  /** Najbliższy własny dom, dla kompasu */
  | {t: 'gdzie-dom'}
  /**
   * Najszybsza droga do pineski; `unikaj` = tylko własnymi pojazdami, `czym` = pojazd, do którego prowadził poprzedni plan.
   * `pending` w odpowiedzi znaczy, że trzeba zapytać jeszcze raz.
   */
  | {t: 'podroz'; x: number; y: number; unikaj?: boolean; czym?: number}
  /** Wycena taksówki do tego miejsca; `pending` w odpowiedzi znaczy, że trzeba zapytać jeszcze raz */
  | {t: 'taxi'; x: number; y: number}
  /** Zamawia ostatnio wyceniony kurs; `cena` to liczba, którą gracz widział, i innej nie zapłaci */
  | {t: 'taxi-zamow'; cena: number}
  /** Przed wejściem odwołuje taksówkę, a w środku prosi o postój */
  | {t: 'taxi-odwolaj'}
  /** Nie czekamy na znajomych */
  | {t: 'taxi-rusz'}
  /** Ile mam budynków albo przystanków każdego rodzaju, a z `type` także gdzie stoją te jednego */
  | {t: 'ile-mam'; co: CoMam; type?: string}
  /** Nowości, które gracz już widział: numery z `shared/nowosci` */
  | {t: 'obejrzane'; ids: string[]}
  // Telefon; `read` to znajomy, którego wiadomości właśnie widać
  | {t: 'telefon'; read?: number}
  | {t: 'gdzie-znajomi'}
  | {t: 'zablokuj'; player: number; on: boolean}
  | {t: 'zapros'; player: number}
  | {t: 'przyjmij'; player: number; ok: boolean}
  | {t: 'usun-znajomego'; player: number}
  /** Czy ten znajomy może budować na mojej ziemi i ruszać moje rzeczy */
  | {t: 'zgoda'; player: number; on: boolean}
  | {t: 'sms'; to: number; text: string}
  /** Prezent dla znajomego, choćby był daleko albo poza grą */
  | {t: 'podaruj'; to: number; dar: NowyDar}
  | {t: 'rozpakuj'; from: number; at: number}
  /** Obrazek z rozmowy */
  | {t: 'fotka'; id: number}
  | {t: 'zamow'; shop: number; item: string; count: number; to: number}
  | {t: 'odbierz'; id: number}
  | {t: 'przejazd'; x: number; y: number}
  /** Bez `category` o jeden stopień wyżej */
  | {t: 'ulepsz-przejazd'; x: number; y: number; category?: CrossingCategory}
  /** Kilka przejazdów linii naraz; `cena` to suma, którą gracz widział */
  | {t: 'ulepsz-przejazdy'; x: number; y: number; category: CrossingCategory; gdzie: [x: number, y: number][]; cena: number}
  | {t: 'tabliczka'; x: number; y: number}
  | {t: 'krzyknij'}
  | {t: 'krowa'; x: number; y: number}
  | {t: 'miasto'; town: number}
  /** Własne kursy z całego świata; `wszystkie` dokłada to, co kursu nie ma: statki bez kapitana i samochody (`autos`) */
  | {t: 'pociagi'; wszystkie?: true}
  | {t: 'ranking'}
  | {t: 'zbierz'; x: number; y: number}
  | {t: 'gest'; gesture: GestureId}
  | {t: 'rzuc'; x: number; y: number}
  | {t: 'daj'; player: number; money?: number; find?: FindId}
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
  // Na pokładzie w rejsie; `czas` to chwila rzutu na zegarze serwera
  | {t: 'nakarm-mewe'; czas: number}
  | {t: 'bar'; co: ZBaruId; wszystkim?: boolean}
  | {t: 'zdjecie'; stamp: StampId}
  | {t: 'tytul'; title: TitleId | null}
  // Easter egg, który dzieje się tylko na ekranie
  | {t: 'sekret'; id: SekretId}
  // Groźna pogoda
  | {t: 'napraw-szkode'; co: MojaSzkoda['co']; id: number}
  | {t: 'napraw-wszystko'}
  | {t: 'kamien-z-nieba'; id: Krater['id']}
  // Zdjęcie czegoś, czego nie ma w albumie: pozują do niego tylko easter eggi
  | {t: 'pozowanie'}
  // Lustro: nowe ciało w tym samym ubraniu
  | {t: 'cialo'; look: BodyLook}
  | {t: 'wymien-cel'; id: string}
  // Zgoda na zamówienie gminy albo odmowa
  | {t: 'zamowienie-gminy'; biore: boolean}
  // Start zegara
  | {t: 'wyzwanie'}
  | {t: 'gwiazdki'}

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
      mewa?: Mewa
      page?: PageId
      building?: BuildingDetails
      shop?: ShopDetails
      phone?: PhoneState
      friends?: Friend[]
      place?: PlaceInfo
      sklepy?: SklepyObok[]
      znalezione?: PlaceInfo[]
      /** Ile wpadło ze sprzedaży */
      money?: number
      autos?: AutoInfo[]
      statki?: StatekInfo[]
      mosty?: Pick<BridgeInfo, 'type' | 'x' | 'y' | 'dir' | 'n'>[]
      rozeznanie?: Rozeznanie
      /** Ile zarobiły własne bramki */
      kasa?: KasaMyta
      /** Pola mijanki; zero, gdy nic tędy nie jeździ */
      pol?: number
      port?: PortDetails
      stops?: PortStop[]
      spot?: {x: number; y: number} | null
      reach?: Reach
      trasy?: {id: number; trasy: Szkic[]}[]
      dojazdy?: Dojazdy
      /** Bez `uklad` i bez `pending` nie ma z czego ułożyć kursu, a `powod` mówi dlaczego */
      uklad?: Uklad
      powod?: Powod
      /** Liczenie na raty jeszcze trwa: trzeba zapytać jeszcze raz */
      pending?: true
      pociag?: OwnTrain
      /** Co przeszkodzi pojazdowi z wystawy; pusta lista = pojedzie */
      uwagi?: Powod[]
      kopie?: Kopie
      kupno?: Kupno
      perony?: PeronKursu[]
      przejazd?: StanPrzejazdu
      wycena?: WycenaBudowy
      surowce?: StanSurowcow
      transport?: StanTransportu
      /** Trasy, które właśnie powstały: tyle cofa przycisk „Cofnij” */
      podlaczeni?: number[]
      finanse?: Finanse
      poziom?: PoziomInfo
      places?: Place[]
      /** Null, gdy z tego miejsca nie da się prowadzić: gracz sam siedzi za sterem */
      podroz?: Podroz | null
      taxi?: Wycena
      mam?: IleMam
      /** Zdjęcie z rozmowy; null, gdy już wyblakło */
      fotka?: Uint8Array | null
      /** Własne linie z gwiazdkami */
      linie?: LiniaZGwiazdkami[]
    }
  /** `zawadza`: cudze pojazdy, które właściciel toru może odesłać */
  | {ok: false; error: Msg; zawadza?: number[]}

/** Pojazd, choćby był daleko poza okolicą. Cudzy opisuje się tak samo, bo to samo widać, gdy się obok niego stoi. */
export interface OwnTrain {
  info: TrainInfo
  x: number
  y: number
  /** Stoi na przystanku o tym numerze */
  station: number | null
  /** Za ile zatrudni się tu maszynistę */
  najem: number
}

/** Moja linia, na którą można od razu kupić pojazd */
export interface LiniaDoKupna {
  /** Pojazd, który już po niej jeździ */
  train: number
  linia?: string
  skad: string
  dokad: string
  przystankow: number
  pojazdow: number
}

export interface Kupno {
  /** Ile pojazdów mam i ile wolno mi mieć */
  ma: number
  limit: number
  /** Za jednego maszynistę */
  najem: number
  linie: LiniaDoKupna[]
  /** Co ile milisekund wyjeżdżają na wybraną linię */
  odstep?: number
  /** Czemu na wybraną linię stąd nie dojedzie albo czemu nie da się tu nic kupić */
  zle?: Powod
}

/** Przystanek kursu z dwoma torami: na którym z nich staje ten pociąg */
export interface PeronKursu {
  station: number
  axis: Dir
  /** Jeden peron między torami albo po jednym z ich zewnętrznych stron */
  uklad: 'wyspa' | 'dwa'
  /** Miejsce toru i strona świata, po której leży względem drugiego */
  tory: [TorStacji, TorStacji]
  /** Brak = dowolny wolny */
  wybrany?: 0 | 1
}
export interface TorStacji extends Point {
  strona: Dir
}

/** Co wyszło z rozdania kursu innym pojazdom */
export interface Kopie {
  ile: number
  nie: {name: string; text: Msg}[]
}

export type CoMam = 'budynki' | 'przystanki'

/** Moje sztuki w sklepie: rodzaj -> ile już stoi i ile się buduje */
export interface IleMam {
  ile: Record<string, [stoi: number, wBudowie: number]>
  /** Sztuki jednego rodzaju, od najbliższej */
  lista?: MojaSztuka[]
  /** Tyle dalszych nie zmieściło się na liście */
  dalej?: number
}

export interface MojaSztuka extends Point {
  id: number
  /** Nazwa przystanku; budynki nazw nie mają */
  name?: string
  /** Miejscowość, w której stoi, albo najbliższa znana graczowi */
  miasto?: string
  budowa?: true
}

/** Budynek, do którego prowadzi strzałka; `x` i `y` to jego środek */
export interface PlaceInfo {
  id: number
  type: string
  x: number
  y: number
}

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
  look: Look
  country: string
  level: number
  money: number
  passengers: number
  towns: number
  /** Ile zarabiają budynki na minutę */
  income: number
  bilet?: true
}

export interface Drive {
  /** -1 hamuje, 0 toczy się, 1 przyspiesza */
  throttle: -1 | 0 | 1
  steer: Steer
}

// --- Zdarzenia dla oka i ucha ---

export type Effect =
  | {t: 'zarobek'; x: number; y: number; amount: number; people: number; player: number}
  /** Mieszkaniec zajechał zatankować przy stanowisku `id`: z `los` bierze się auto, a `amount` dostał właściciel, czyli `player` */
  | {t: 'tankuje'; id: number; amount: number; player: number; los: number}
  | {t: 'trabi'; train: number; x: number; y: number}
  /**
   * Auto gracza `player` minęło bramki o numerze `id`. Za darmo jadą: właściciel i wszyscy przy cenie zero (`wolne`), znajomi,
   * kto ma jeszcze ważny bilet, kto zapłacił tu dziś już dość i kto nie ma z czego zapłacić (`reka`).
   */
  | {
      t: 'myto'
      id: number
      player: number
      x: number
      y: number
      zl: number
      jak: 'zaplacone' | 'wolne' | 'znajomy' | 'bilet' | 'dosc' | 'reka'
    }
  | {t: 'bum'; x: number; y: number; train: number; kind: ObstacleKind; variant: number}
  | {t: 'wylamany'; x: number; y: number; how: 'wylamal' | 'uciekl' | 'zeszla'}
  | {t: 'krzyk'; player: number; text: Msg}
  | {t: 'klakson'; x: number; y: number}
  | {t: 'awans'; player: number; level: number}
  | {t: 'gest'; player: number; gesture: GestureId}
  /** Śnieżka albo pomidor: skąd leci, dokąd i kogo trafia */
  | {t: 'rzut'; player: number; what: 'sniezka' | 'pomidor' | 'woda'; x: number; y: number; tx: number; ty: number; hit: number | null}
  | {t: 'prezent'; player: number; to: number; what: FindId | 'pieniadze'}
  /** Ktoś skończył zlecenie, stronę albumu albo wygrał wyścig */
  | {t: 'brawo'; player: number; text: Msg}
  /** Ktoś wpadł pod pociąg albo auto. `angle` i `v` to pęd, z jakim lecą kawałki, `bill` rachunek, `dropped` zgubione towary, a `czym` to sprawca. */
  | {
      t: 'rozjechany'
      x: number
      y: number
      angle: number
      v: number
      player: number
      look: Look
      bill: number
      dropped: number
      czym: Sprawca
      /** Własne auto, które zostało na miejscu wypadku */
      auto?: number
    }
  /** Auto gracza `player` trafiło przechodnia, który mieszka pod adresem `dom` */
  | {t: 'potracony'; dom: [number, number, number]; x: number; y: number; angle: number; v: number; player: number}
  /** Radiowóz zderzył się ze ściganym `player`; `v` to prędkość uderzenia */
  | {t: 'stluczka'; x: number; y: number; v: number; player: number}
  /** Szambiarka opróżnia beczkę: miejsce kałuży, a w `z` miejsce ciężarówki */
  | {t: 'szambo'; x: number; y: number; z: Point}
  /** Dwa pociągi spotkały się na jednym torze */
  | {t: 'czolowka'; x: number; y: number; angle: number; v: number; trains: [number, number]}
  | {t: 'chlup'; x: number; y: number}
  /** Pasażer rzucił mewie kawałek bułki; `razem` to złapane przez całą załogę w tym rejsie */
  | {t: 'mewa'; statek: number; player: number; trafiona: boolean; razem: number}
  | {t: 'bar'; player: number; co: ZBaruId}
  | {t: 'syrena'; statek: number; x: number; y: number}
  /** Okręt strzela na niby: skąd i dokąd leci kula z mąki */
  | {t: 'salwa'; statek: number; x: number; y: number; tx: number; ty: number}
  | {t: 'tonie'; statek: number; x: number; y: number}
  /** Mostek z patyków się zawalił; pola jak w `BridgeInfo` */
  | {t: 'trzask'; x: number; y: number; dir: Dir; n: number}
  | {t: 'mandat'; player: number; x: number; y: number; amount: number; crime: Crime; escaped: boolean}
  /** Kurier zostawił paczkę; `to` to gracz, na którego czeka */
  | {t: 'kurier'; x: number; y: number; to: number}
  /** Gość wypadł z kuligu; `index` to które sanki od auta */
  | {t: 'zaspa'; auto: number; x: number; y: number; index: number}
  /** Ktoś użył rzeczy ze sklepu, a widzą to wszyscy obok */
  | {t: 'uzyto'; player: number; item: string; x: number; y: number; cel?: Point}
  /** Easter egg rozgrywa się gdzieś w pobliżu; ta sama scenka przychodzi drugi raz, gdy coś się w niej zmieni */
  | {t: 'scenka'; s: Scenka}
  /** Żywioł uderza w rzecz o tym numerze, a `tarcza` to ochrona, która go przejęła */
  | {t: 'cios'; co: ZywiolId; w: CiosW; id: number; x: number; y: number; tarcza?: Point & {type: string}}
  | {t: 'naprawione'; x: number; y: number}
  /**
   * Easter egg, który widać w świecie: gdzie, przy kim (`kto`, `kto2`) albo przy czym (`id` budynku, pociągu, auta). Zjawa ma
   * jeszcze drogę od pola (x, y), chwilę startu i tempo; patrz sekrety/zjawa.ts.
   */
  | {
      t: 'dziw'
      co: SekretId
      x: number
      y: number
      kto?: number
      kto2?: number
      id?: number
      text?: Msg
      zjawa?: {dirs: Dir[]; od: number; v: number}
    }
export interface Powrot {
  /** Ile milisekund nikogo nie było */
  away: number
  czynsz: number
  pociagi: number
  /** Urząd, cudze pociągi, sprzedaż i nagrody, a po odjęciu opłat i kraks bywa ujemne */
  reszta: number
  /** Ile osób przewiozły pociągi */
  ludzie: number
  cele: number
  /** Nowy poziom, jeśli ktoś go w tym czasie zdobył */
  poziom: number | null
  wiesci: Msg[]
}

export interface Toast {
  text: Msg
  tone: 'info' | 'dobrze' | 'zle'
  /** Przy dymku stoi przycisk, który otwiera ten baner, a zero wszystkie własne */
  baner?: number
  /** Przy dymku stoi przycisk, który sprząta kałużę spod tego budynku */
  szambo?: number
  /** Przy dymku stoi przycisk, który otwiera listę rzeczy do naprawy */
  szkody?: true
  /** Przy dymku stoi przycisk, który otwiera kurs tego pojazdu */
  kurs?: number
}

export interface Welcome {
  seed: number
  time: number
  me: Me
  profile: Profile
  /** Odkryte kawałki */
  explored: number[]
  towns: TownInfo[]
  online: number
  event: WorldEvent | null
  zywioly: StanZywiolow
}

/** Wszystko, co klient może usłyszeć. Poza powitaniem podróżuje w paczkach `takt`. */
export interface ServerEvents {
  witaj: (welcome: Welcome) => void
  kawalek: (chunk: ChunkInfo) => void
  /** Zmienione pola po osiem liczb (TILE_RECORD): x, y, kolej, tramwaj, droga, trakcja, nawierzchnia, pasy */
  pola: (tiles: number[]) => void
  dzialki: (plots: [number, number][]) => void
  budynek: (building: BuildingInfo) => void
  'bez-budynku': (id: number) => void
  /** Kałuża pod budynkiem; null = posprzątana albo wyschła */
  szambo: (at: {dom: number; szambo: Szambo | null}) => void
  /** Ktoś się podłączył, odłączył albo stanął w kolejce; null = znów nikogo z graczy */
  ladowarka: (at: {id: number; stan: LadowarkaInfo | null}) => void
  /** W zbiorniku tego stanowiska jest teraz tyle sztuk paliwa */
  zbiornik: (id: number, sztuk: number) => void
  stacja: (station: StationInfo) => void
  'bez-stacji': (id: number) => void
  /** Zmiany właścicieli i cen; `owner` 0 = ziemia wróciła do gminy */
  ziemia: (parcels: ParcelInfo[]) => void
  most: (bridge: BridgeInfo) => void
  'bez-mostu': (id: number) => void
  wezel: (wezel: Wezel) => void
  'bez-wezla': (id: number) => void
  wiadukt: (wiadukt: Wiadukt) => void
  'bez-wiaduktu': (id: number) => void
  semafor: (signal: SignalInfo) => void
  'bez-semafora': (x: number, y: number, dir: Dir) => void
  /** Pola taśm, które powstały albo się zmieniły, i te, z których taśma zniknęła: x, y, x, y… */
  tasmy: (tasmy: TasmaInfo[]) => void
  'bez-tasm': (tiles: number[]) => void
  /** Trasa, po której zaraz ruszy towar; z tym samym numerem zastępuje starą razem z tym, co po niej jechało */
  przewoz: (przewoz: PrzewozInfo) => void
  'bez-przewozu': (id: number) => void
  /** Tragarze i pojemniki, które ruszyły w ostatniej sekundzie */
  ruszyly: (ladunki: Ruszyl[]) => void
  auta: (autos: AutoInfo[]) => void
  'bez-auta': (id: number) => void
  /** Pola, po których przejechał pług: x, y, x, y… */
  odsniezone: (tiles: number[]) => void
  statki: (statki: StatekInfo[]) => void
  'bez-statku': (id: number) => void
  ozdoby: (ozdoby: OzdobaInfo[]) => void
  'bez-ozdoby': (id: number) => void
  sms: (sms: Sms, from: string) => void
  /** Coś się zmieniło w telefonie: znajomi, prośby, paczki */
  telefon: (phone: PhoneState) => void
  przejazd: (crossing: CrossingInfo) => void
  'bez-przejazdu': (x: number, y: number) => void
  przeszkoda: (obstacle: ObstacleInfo) => void
  'bez-przeszkody': (x: number, y: number) => void
  pociagi: (trains: TrainInfo[]) => void
  'bez-pociagu': (id: number) => void
  /** Zmieniło się coś na liście twoich pojazdów: ten przybył, ubył, wjechał do garażu albo z niego wraca */
  tabor: (id: number) => void
  gracze: (players: PlayerInfo[]) => void
  'bez-gracza': (id: number) => void
  miasta: (towns: TownInfo[]) => void
  /** Stacje z nową nazwą. Dostają je wszyscy, bo ludzie jadą i do dalekich. */
  nazwy: (places: Place[]) => void
  /** Miejscowość znikła: weszła do `into` albo zniknął z niej ostatni dom */
  'bez-miasta': (id: number, into: number | null) => void
  ja: (patch: Partial<Me>) => void
  odkryte: (chunks: number[]) => void
  efekt: (effect: Effect) => void
  dymek: (toast: Toast) => void
  /** Zmieniło się coś we własnych banerach: zapłacony, zatwierdzony, postawiony albo zdjęty; szczegóły są pod /api/banery/moje */
  banery: () => void
  czat: (from: number, name: string, text: string, country: string, bilet?: boolean) => void
  online: (count: number) => void
  /** Zapowiedź z megafonu */
  megafon: (text: Msg) => void
  /** Pierwszy urząd burmistrza w życiu: tej miejscowości można nadać nazwę */
  nazwij: (town: number) => void
  /** Gdzie jest znajomy z kompasu; null, gdy nie ma go w grze */
  kompas: (at: {x: number; y: number} | null) => void
  /** Znajomy postawił albo zdjął swój znacznik */
  znak: (player: number, at: Point | null) => void
  /** Po dłuższej nieobecności: co się przez ten czas działo */
  powrot: (powrot: Powrot) => void
  wydarzenie: (event: WorldEvent | null) => void
  /** Groźna pogoda: co trwa albo nadchodzi, uszkodzone tory, kratery i płonące auta */
  zywiol: (stan: StanZywiolow) => void
  wyscig: (race: Race) => void
  'koniec-wyscigu': (race: number) => void
  /** Misja skończona, dobrze albo źle */
  misja: (koniec: KoniecMisji) => void
  /** Ryba bierze: teraz albo nigdy */
  branie: () => void
  /** Wędka zwinięta przez serwer, razem z powodem */
  'bez-wedki': (why: Msg) => void
  /** Ktoś wylogował to urządzenie z innego: gra wchodzi od nowa, już jako gość */
  wylogowano: () => void
}

/** Co przyszło z nową wersją, od razu w języku karty: stara gra nie ma tych napisów w swoim słowniku */
export interface Zajawka {
  wersja: string
  tytuly: string[]
}

/** To, co naprawdę idzie przez Socket.IO: jedna paczka na takt, bo tysiąc graczy to inaczej dziesiątki tysięcy wysyłek na sekundę */
export interface SocketEvents {
  /** Karta ma inną wersję gry niż serwer. Zaraz po tym serwer się rozłącza, więc stara karta, która tego nie zna, prosi o odświeżenie. */
  'nowa-wersja': (zajawka?: Zajawka) => void
  /** Serwer zapisuje świat i znika po nową wersję. Kto to usłyszał, widzi spokojną planszę zamiast zerwanego połączenia. */
  aktualizacja: () => void
  witaj: ServerEvents['witaj']
  /** Nowa okolica i kawałek, który jest teraz jej środkiem */
  kawalki: (chunks: PackedChunk[], center: number) => void
  /** Ruch w okolicy (format w wire.ts) i zdarzenia: listy [nazwa, ...argumenty] zapisane jako JSON w bajtach */
  takt: (motion: Uint8Array | null, events: Uint8Array[]) => void
}

export interface ClientEvents {
  /**
   * `edited`: na ekranie startowym coś zmieniono, więc znana już postać też ma się przebrać. `od`: numer osoby,
   * której link tu przyprowadził; nowa postać zaczyna wtedy niedaleko niej, ale na swoich dwóch wsiach.
   */
  wejdz: (key: string, profile: Profile & {edited?: boolean; od?: number}) => void
  /** Pozycja i to, czy biegnie */
  idz: (x: number, y: number, run: boolean) => void
  jedz: (drive: Drive) => void
  /** Położenie prowadzonego auta albo statku */
  kieruj: (x: number, y: number, angle: number, v: number) => void
  trab: () => void
  zrob: (action: Action, done: (result: ActionResult) => void) => void
  /** Klient zobaczył w ruchu kogoś, kogo nie zna */
  kto: (players: number[], trains: number[], autos: number[], statki: number[]) => void
  /** Tory i drogi w odkrytych kawałkach, na minimapę: bit 0 kolej, 1 tramwaj, 2 droga, a wyżej `townTint` miejscowości */
  mapa: (chunks: number[], done: (chunks: [number, Uint8Array][]) => void) => void
  profil: (profile: Profile) => void
  napisz: (text: string) => void
}

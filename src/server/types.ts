import type {PageId, StampId} from '../shared/album.ts'
import type {Goods} from '../shared/catalog/types.ts'
import type {StanCelow} from '../shared/cele/typy.ts'
import type {GearId, Look} from '../shared/characters.ts'
import type {FindId} from '../shared/finds.ts'
import type {FishId} from '../shared/fish.ts'
import type {Garaz} from '../shared/garaz.ts'
import type {Dir} from '../shared/geo.ts'
import type {Stat} from '../shared/goals.ts'
import type {Msg} from '../shared/i18n/tlumacz.ts'
import type {Tryb} from '../shared/kursy.ts'
import type {Ladowanie} from '../shared/ladowanie.ts'
import type {Misja} from '../shared/misje.ts'
import type {Trasa} from '../shared/miasta.ts'
import type {Motion} from '../shared/motion.ts'
import type {Obejrzane} from '../shared/nowosci/index.ts'
import type {ZnanaStawka} from '../shared/oplaty.ts'
import type {Order} from '../shared/orders.ts'
import type {Punkty} from '../shared/punkty.ts'
import type {SekretId} from '../shared/sekrety/index.ts'
import type {
  AutoDriver,
  CarInfo,
  CrossingCategory,
  ObstacleKind,
  ServerEvents,
  Sms,
  TrainStatus,
  Wanted,
  Zamowienie
} from '../shared/protocol.ts'
import type {NaPokladzie, NaPromie} from '../shared/poklady.ts'
import type {Layer, Steer} from '../shared/rail.ts'
import type {Budowa, Finanse, Postoj, Przewiezione, UstawTowar, Zamowiona} from '../shared/surowce.ts'
import type {EfektId} from '../shared/swiatlo.ts'
import type {Przeplyw, TasmaInfo} from '../shared/transport.ts'
import type {TitleId} from '../shared/titles.ts'
import type {Lift, Wisi} from '../shared/zwodzone.ts'
import type {Ogien, Szkoda} from '../shared/zywioly.ts'

// Rzeczy zapisywane do bazy to zwykłe obiekty bez Map i Set, żeby JSON oddał je bez strat.

/** Wszystko, co gracz ma poza koleją */
export interface Hobby {
  gear: GearId | null
  gears: GearId[]
  pocket: Partial<Record<FindId, number>>
  taken: {epoch: number; keys: number[]}
  album: StampId[]
  pages: PageId[]
  /** Rekordy w centymetrach */
  fish: Partial<Record<FishId, number>>
  orders: Order[]
  /** Ostatnie zlecenia, żeby nie brać w kółko tego samego */
  orderLog: string[]
  title: TitleId | null
  titles: TitleId[]
  /** Ile pieniędzy rozdano w tej dobie */
  gave: {day: number; sum: number; rzeczy?: number; fotki?: number}
  items: Record<string, number>
  bag: Partial<Record<Goods, number>>
  depot: Partial<Record<Goods, number>>
  /** Kupione ubrania, np. `hat:korona` */
  wardrobe: string[]
  friends: number[]
  /** Kto poprosił o znajomość */
  asks: number[]
  /** Znajomi, którzy mogą budować na jego ziemi i ruszać jego rzeczy; pyta się przez `wolno` z zgody.ts */
  zgody: number[]
  sms: Sms[]
  unread: number
  /** Sklepy, w których już był */
  shops: number[]
  /** Ułamki złotówek z czynszu, które jeszcze się nie uzbierały */
  owed: number
  /** Co się stało z majątkiem, gdy nikogo nie było przy komputerze */
  news: Msg[]
  /** Rzecz, którą się chwali */
  show: string | null
  /** Kto ma zakaz proszenia o numer */
  blocked: number[]
  misje: Misja[]
  /** Rodzaje ostatnich misji, żeby nie wracały w kółko te same */
  misjeLog: string[]
  /** Ile części każdej długiej historii już za graczem */
  watki: Record<string, number>
  /** Znajomy, na którego pokazuje kompas */
  kompas: number | null
}

/** Zapisy sprzed nowości nie mają tych pól */
export const freshHobby = (): Hobby => ({
  gear: null,
  gears: [],
  pocket: {},
  taken: {epoch: 0, keys: []},
  album: [],
  pages: [],
  fish: {},
  orders: [],
  orderLog: [],
  title: null,
  titles: [],
  gave: {day: 0, sum: 0},
  items: {},
  bag: {},
  depot: {},
  wardrobe: [],
  friends: [],
  asks: [],
  zgody: [],
  sms: [],
  unread: 0,
  shops: [],
  owed: 0,
  news: [],
  show: null,
  blocked: [],
  misje: [],
  misjeLog: [],
  watki: {},
  kompas: null
})

/** Własny kawałek świata na pierwszą linię: środki dwóch sąsiednich wsi i chwila, w której zostały zajęte */
export interface Start {
  a: [x: number, y: number]
  b: [x: number, y: number]
  at: number
}

export interface Player extends Hobby {
  id: number
  /** Skrót SHA-256 klucza z przeglądarki */
  key: string
  name: string
  look: Look
  /** Skąd jest; bez pola nikt go jeszcze nie pytał, a pusty napis znaczy „nie powiem” */
  country?: string
  x: number
  y: number
  /** Wysokość nad gruntem na estakadzie; brak = stoi na ziemi */
  z?: number
  money: number
  xp: number
  level: number
  goal: number
  /** Klucz tego celu: numer zmienia się razem z listą celów, a klucz nie */
  cel?: string
  /** Plan pierwszej linii, żeby po restarcie serwera nikt nie czekał na niego od nowa */
  trasa?: Trasa
  /** Dwie wsie, które dostała na początek tylko ta osoba; bez pola: postać sprzed wersji 0.5 */
  start?: Start
  stats: Partial<Record<Stat, number>>
  explored: number[]
  /** Szczyty, na których już stał: numery z shared/szczyty.ts */
  szczyty?: number[]
  riding: number | null
  /** Auto, w którym siedzi; po restarcie serwera wysiada */
  auto: number | null
  /** Statek, na którym płynie; po restarcie serwera wysiada */
  statek: number | null
  /** Gdzie chodzi po pokładzie, licząc od środka statku; brak = ma na nim stałe miejsce */
  na?: NaPokladzie
  /** Trzyma się krawędzi podniesionego mostu; nie przeżywa restartu ani wyjścia z gry */
  wisi?: Wisi
  /** Pokład, z którego zniknął razem z internetem; po powrocie znowu na nim stoi */
  deck?: number
  /** Za co goni policja; nie przeżywa restartu */
  wanted: Wanted | null
  seen: number
  /** Po jego torach jeżdżą tylko jego pociągi */
  closed?: boolean
  /** Własna opłata za jazdę po tych torach: ile razy zwykła i kiedy ustawiona; brak = zwykła, a ludzie ze zgodą za darmo */
  stawka?: {razy: number; zgodaPlaci?: true; od: number}
  /** Ceny bramek na autostradach, na które się zgodził: numer bramek -> ile. Każda wyższa pyta od nowa. */
  myta?: Partial<Record<string, number>>
  /** Zapłacone za wyłączenie reklam; przy łączeniu postaci wystarczy, że miała je jedna */
  bezReklam?: true
  /** Kiedy rozbił cudze pociągi i do kiedy nie wpuszczają go na cudze tory */
  crashes?: number[]
  bannedUntil?: number
  /** Ile sekund już gra; bez pola: od czasów, gdy nikt tego nie liczył */
  grane?: number
  /** Które nowości już widać było u tego gracza; bez pola: postać sprzed wersji 0.4 */
  nowosci?: Obejrzane
  /** Na czym zarabia i co kosztuje; bez pola: nikt jeszcze nie liczył */
  ksiega?: Finanse
  /** Kasa i liczniki z chwili wyjścia z gry: z nich wynika, co wydarzyło się do powrotu */
  wyjscie?: {money: number; zarobek: number; ludzie: number; goal: number; level: number}
  /** Odkryte easter eggi */
  sekrety?: SekretId[]
  /** Ile punktów dało które źródło, od wersji 0.12 */
  punkty?: Punkty
  /** Cele po głównej liście i ukryte; bez pola: jeszcze nie ma czego pamiętać */
  cele?: StanCelow
  /** Trasy tragarzy, które sam zwolnił, jako `skąd dokąd`; zasady w sim/odprawieni.ts */
  odprawieni?: string[]
}

export interface PassengerGroup {
  /** Stacja, na której wsiedli: od niej liczy się bilet */
  from: number
  to: number
  count: number
}

/** Auta mieszkańców jadące do tego samego brzegu */
export type Wozy = PassengerGroup

/** Jeden ładunek. Wagon mieszany ma ich tyle, ile przegród, a każdy inny sam jest jedną. */
export interface Komora extends Przewiezione {
  load?: {goods: Goods; amount: number}
  /** Stacja, na której załadowano towar */
  from?: number
  /** Pola, które towar przejechał, zanim go tam załadowano, także innymi pojazdami: zapłata liczy się za całą drogę */
  droga?: number
}

export interface Car extends CarInfo, Komora {
  from?: number
  load?: {goods: Goods; amount: number}
  przegrody?: Komora[]
}

export interface Train {
  id: number
  name: string
  owner: number
  layer: Layer
  cars: Car[]
  motion: Motion
  groups: PassengerGroup[]
  driver: {kind: 'gracz'; id: number} | {kind: 'maszynista'; name: string} | null
  throttle: -1 | 0 | 1
  steer: Steer
  stops: number[]
  next: number
  /** Brak = pętla: z ostatniego przystanku prosto na pierwszy */
  tryb?: Tryb
  /** Wahadło jedzie teraz od końca listy do początku */
  wstecz?: true
  /** Kurs układa się sam i sam dopisuje nowe przystanki */
  auto?: true
  /** Oznaczenie linii na wyświetlaczu; `wlasna`, gdy wpisał je gracz */
  linia?: string
  wlasna?: true
  /** Zapłacone wagony i ulepszenia, które czekają na postój przy przystanku */
  zamowienia?: Zamowienie[]
  /** Co robi z towarem na poszczególnych przystankach; brak wpisu = sam wie */
  postoje?: Record<number, Postoj>
  /** Tor wybrany na przystanku z dwoma peronami; brak wpisu = dowolny wolny */
  perony?: Record<number, 0 | 1>
  /** Na najbliższym postoju wyładuje wszystko na rampę, choćby nikt tego nie chciał */
  zrzut?: true
  /** Auta mieszkańców na pokładzie promu */
  wozy?: Wozy[]
  /** Kierunki do przejechania do następnej stacji; puste, gdy trasy jeszcze nie ma */
  route: Dir[]
  status: TrainStatus
  /** Na drodze do przystanku `do` ktoś rozebrał tor na polu (x, y); `ile` to jej zwykła długość */
  przerwa?: {do: number; x: number; y: number; ile: number}
  /** Opłaty za cudze tory, o których wie właściciel pociągu: numer właściciela torów -> stawka */
  tory?: Record<string, ZnanaStawka>
  /** Do kiedy stoi po zderzeniu albo na stacji */
  waitUntil: number
  /** Nie ma go na mapie i leży w `world.garaz`; `motion` pamięta tylko miejsce, z którego zjechał */
  garaz?: Garaz
  earned: number
  renamed?: number
}

export interface Station {
  id: number
  name: string
  layer: Layer
  x: number
  y: number
  axis: Dir
  side: Dir
  /** Przystanek w polu toru: na chodniku, wysepce albo podniesionej jezdni, bez osobnego pola na peron */
  waski?: true
  /** Rodzaj z catalog/przystanki.ts; bez niego decyduje dawny poziom. Pyta się przez `stopTypeOf`. */
  type?: string
  level: number
  owner: number
  town: number | null
  waiting: Record<string, number>
  /** Auta mieszkańców w kolejce do rampy: przystań -> ile */
  wozy?: Record<string, number>
  /** Cele, których pasażerowie czekają po drugiej stronie; reszta stoi po tej, po której jest peron */
  naprzeciw?: number[]
  cargo: Partial<Record<Goods, number>>
  /** Ile pól ma już za sobą towar, który się tu tylko przesiada, średnio na sztukę */
  droga?: Partial<Record<Goods, number>>
  /** Ile leżących tu sztuk ma znaki z `Przewiezione` */
  zaplacone?: Partial<Record<Goods, number>>
  zaliczone?: Partial<Record<Goods, number>>
  /** Towary, które nie mogą tu przyjechać. Pyta się przez `bierzeTowar`; brak = przyjmuje wszystko. */
  nieBierze?: Goods[]
  built?: number
  renamed?: number
  /** Ilu pasażerów się tu przewinęło: od tego zależy cena nowej nazwy */
  served?: number
}

export interface Town {
  id: number
  /** Klucz wsi z generatora albo null, gdy założył ją gracz */
  site: number | null
  name: string
  x: number
  y: number
  population: number
  /** Dowiezieni do pracy; z czasem wracają do siebie */
  commuters: number
  /** Burmistrz */
  owner: number | null
  /** Burmistrz sam tę osadę założył, więc nikt mu jej nie przejmie, dopóki gra */
  homegrown?: true
  /** Kiedy burmistrz przejął urząd od poprzedniego; brak, gdy urząd był wolny */
  took?: number
  /** Kto ma tu więcej niż burmistrz, o ile i kiedy zajmie jego miejsce; null = urzędu nie da się teraz przejąć */
  rival?: {id: number; gap: number; until: number | null}
  founded: number
  renamed?: number
  plots: number[]
  stock: Partial<Record<Goods, number>>
  /** Dawne miejscowości, które weszły w skład tej, ze swoim środkiem */
  districts?: {name: string; x: number; y: number}[]
  /** Klucze wsi z generatora wchłoniętych przez tę: bez nich generator postawiłby je drugi raz */
  sites?: number[]
  /** Propozycja połączenia, która czeka na zgodę burmistrza miejscowości `with` */
  offer?: {with: number; by: number; name: string; cost: number; at: number}
  /** Ile burmistrzowie dostali już z biletów */
  fees?: number
}

export interface Building {
  id: number
  type: string
  x: number
  y: number
  turn?: number
  /** Prowizja właściciela sklepu, 0.2 = 20% */
  margin?: number
  town: number | null
  owner: number | null
  stock: Partial<Record<Goods, number>>
  staff: number
  /** Kto naprawdę tu mieszka; ludność miejscowości to suma tych liczb */
  people?: number
  /** Obserwatorium albo biblioteka: mapa okolicy już u właściciela */
  surveyed?: true
  /** Jeszcze się buduje: nikt tu nie mieszka i nic nie zarabia */
  budowa?: Budowa
  /** Limity i zapasy, które ustawił właściciel magazynu */
  ustaw?: Partial<Record<Goods, UstawTowar>>
  /** Ile sztuk z `stock` ma znak `naBudowe`: nie idą na sprzedaż. Znaki są opisane w `shared/surowce.ts`. */
  naBudowe?: Partial<Record<Goods, number>>
  /** Ile sztuk z `stock` przywiozła hurtownia dla zakładów: nikt z nich nie zbuduje i nikt ich nie sprzeda */
  naZaklady?: Partial<Record<Goods, number>>
  /** Ile sztuk z `stock` ma znaki z `Przewiezione` */
  zaplacone?: Partial<Record<Goods, number>>
  zaliczone?: Partial<Record<Goods, number>>
  /** Po groźnej pogodzie: stoi, ale nie zarabia, dopóki ktoś go nie naprawi */
  szkoda?: Szkoda
}

/** Towar zamówiony do magazynu, jeszcze w drodze */
export type Transport = Zamowiona

/** Tragarze zatrudnieni na jednej trasie. `z` i `do` to numery budynku albo przystanku: mają wspólną numerację. */
export interface Tragarze extends Przeplyw {
  id: number
  /** Kto im płaci */
  owner: number
  z: number
  do: number
  ile: number
  /** Którędy chodzą, jak w `PrzewozInfo`; sprawdza się przed każdym wyjściem. Brak = jeszcze nikt nie szukał drogi. */
  droga?: number[]
}

/** Jedno pole taśmy; `id` to klucz pola */
export interface Tasma extends TasmaInfo {
  id: number
}

export interface Crossing {
  x: number
  y: number
  category: CrossingCategory
  sign: boolean
  owner: number
  accidents: number
  /** Kto ile zapłacił za tę kategorię, na jednym z pól przejazdu. Dawne tego nie mają i wtedy liczy się cenę stopni. */
  wklad?: Record<number, number>
}

/** Akt własności działki; `id` to jej klucz. Działek gminy tu nie ma. */
export interface Parcel {
  id: number
  owner: number
  until: number
  price: number | null
  /** Kupiona pod tor albo drogę: nie liczy się do limitu działek */
  rail?: true
}

export interface Bridge {
  id: number
  type: string
  owner: number
  x: number
  y: number
  dir: Dir
  n: number
  /** Tylko zwodzony i tylko do restartu, po którym przęsło znowu leży */
  lift?: Lift
}

export interface Signal {
  /** Klucz pola razy 8 plus kierunek */
  id: number
  x: number
  y: number
  dir: Dir
  owner: number
  red: boolean
  /** To nie semafor, tylko znak kierunku: odcinkiem przy nim jeździ się tylko w stronę `dir` */
  strzalka?: true
  /** Znak, który przyszedł sam razem z dwoma torami */
  sama?: true
}

export interface Auto {
  id: number
  type: string
  color: string
  plate: string
  owner: number
  x: number
  y: number
  /** Jak u gracza */
  z?: number
  angle: number
  v: number
  fuel: number
  driver: AutoDriver
  siren: boolean
  /** Wyje i miga, bo ktoś grzebie przy zamku */
  alarm?: boolean
  /** Staranowany radiowóz, który przez chwilę nie pojedzie */
  rozbity?: boolean
  /** Uszkodzone: jeździ, ale powoli, i nikt go nie kupi */
  szkoda?: Szkoda
  /** Teslunia, w którą trafił pociąg: pali się obok toru */
  plonie?: Ogien
  /** Kto je ukradł, kiedy i dokąd ma wrócić */
  stolen?: {by: number; at: number; x: number; y: number; angle: number; fuel: number}
  /** Stoi na pokładzie płynącego promu: miejsce i kierunek liczone od środka statku */
  prom?: NaPromie
  /** Kiedy ostatnio je ukradziono */
  robbed?: number
  /** Wisi na kablu; liczy to `sim/ladowanie.ts`, także wtedy, gdy właściciela nie ma w grze */
  lad?: Ladowanie & {
    /** Prowizja umówiona przy podłączaniu */
    marza: number
    /** Tyle za postój wyszło z zegara, choćby portfel był pusty; `postoj` to tyle, ile naprawdę zapłacono */
    naliczone: number
    /** Ułamki złotówek, które jeszcze się nie uzbierały: za prąd i dla właściciela ładowarki */
    owed: number
    share: number
    /** Ile właściciel ładowarki już dostał */
    zysk: number
    /** O czym gracz już wie, bit po bicie */
    wiesc: number
  }
}

export interface Statek {
  id: number
  type: string
  name: string
  color: string
  owner: number
  x: number
  y: number
  angle: number
  v: number
  fuel: number
  sail: number
  helm: number | null
  /** Gdzie zostawił go właściciel; dalej niż kawałek stąd nikt go nie odepchnie */
  left?: [number, number]
  /** Laweta: kiedy dojedzie i dokąd */
  hauled?: {until: number; to: number; since: number; at: [number, number]; rail: boolean}
  /** Kiedy zaczął tonąć; wrak czeka w stoczni na naprawę */
  sunk?: number
  guests?: {n: number; from: number; to: number | null; x: number; y: number}
  cargo?: {goods: Goods; n: number}
  /** Pożyczony na czas misji: nie da się go sprzedać ani wywieźć */
  lent?: true
  /** Kurs, pasażerowie i zarobek; pojawia się przy pierwszym kapitanie i zostaje ze statkiem na zawsze */
  kurs?: Train
}

export interface Ozdoba {
  id: number
  type: string
  x: number
  y: number
  turn: number
  owner: number
  color?: string
  effect?: EfektId
  off?: boolean
  text?: string
  image?: string
}

/** Zamówienie z telefonu */
export interface Delivery {
  id: number
  player: number
  shop: number
  item: string
  count: number
  to: number
  arrives: number
  state: 'pakowanie' | 'w-drodze' | 'czeka'
  /** Kiedy wyjeżdża ze sklepu */
  leaves: number
  /** Pole przed drzwiami, na którym leży paczka */
  x: number
  y: number
  /** Cena bez prowizji i sama prowizja: ta trafia do sklepu dopiero, gdy ktoś odbierze */
  paid: number
  cut: number
}

/** Znika przy restarcie: kierowca przez ten czas zdąży się zorientować */
export interface Obstacle {
  x: number
  y: number
  kind: ObstacleKind
  variant: number
  nerve: number
  until: number
  /** Kto podstawił krowę */
  by: number | null
}

export type Emit = {[K in keyof ServerEvents]: [K, ...Parameters<ServerEvents[K]>]}[keyof ServerEvents]

/** Dokąd symulacja wysyła wiadomości. Sieć jest jedną z implementacji, testy mają swoją. */
export interface Outbox {
  chunk(key: number, ...event: Emit): void
  player(id: number, ...event: Emit): void
  all(...event: Emit): void
  /** Rozłącza gracza, gdy jego urządzenie straciło prawo do tej postaci; z `key` tylko wtedy, gdy gra właśnie z tego */
  kick?(id: number, key?: string): void
}

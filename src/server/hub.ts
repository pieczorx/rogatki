import {createHash} from 'node:crypto'
import type {AddressInfo} from 'node:net'
import {type EventLoopUtilization, monitorEventLoopDelay, performance} from 'node:perf_hooks'
import {Worker} from 'node:worker_threads'
import {clamp} from '../shared/geo.ts'
import {weszla, wyszla} from './analityka.ts'
import type {Kto, Powod} from './analityka/wpisy.ts'
import {type ClientEvents, type PackedChunk, TICK_MS} from '../shared/protocol.ts'
import {bezObcych, joinWire} from '../shared/wire.ts'
import {Game} from './game.ts'
import {Pakowanie} from './paczka.ts'
import {podgladyOf, znany} from './podglad.ts'
import {sterta} from './pamiec.ts'
import {packChunk} from './raw.ts'
import {dowiezWszystko} from './sim/transport.ts'
import type {DoGry, DoSieci, Siec, Wiadomosc} from './polaczenia.ts'
import type {Emit, Outbox, Player} from './types.ts'
import {plikWatku} from './watek.ts'
import type {World} from './world.ts'
import {ZAJAWKI} from './zajawki.ts'

/** Połączenie, którym zajmuje się wątek sieci; tutaj wiadomo tylko, kto z niego gra */
interface Polaczenie {
  nr: number
  player?: number
  /** Skrót klucza urządzenia, z którego gra */
  key?: string
  /** Kawałek mapy, z którego wątek sieci wysyła mu ruch */
  center?: number
  /** Adres i nagłówki, tylko do statystyk */
  kto?: Kto
  /** Gra je zamknęła. Zanim wątek sieci to zrobi, coś może jeszcze stamtąd przyjść. */
  zamkniete?: true
}

const SAVE_MS = 2000
/** Tyle czasu w takcie zajmuje wpuszczanie graczy; po restarcie wracają wszyscy naraz i kto się nie zmieści, wchodzi w następnym */
const WEJSCIA_MS = 25
const GRUPKA = 8
const MAX_MAP_CHUNKS = 400
/** Tyle ma wiadomość o aktualizacji, żeby dojść do graczy, zanim serwer zniknie, i tyle najdłużej czeka się na wątek sieci */
const UPRZEDZA_MS = 250
const NAJDLUZEJ_MS = 1000

/** Od tylu graczy ruch leci co drugi takt */
const BUSY = 400
/**
 * Im więcej pracy ma wątek sieci, tym rzadziej się go woła: co ile taktów leci ruch i czy zdarzenia z okolicy czekają na
 * niego, żeby iść w jednej wiadomości. Klient i tak wygładza ruch, więc rzadszy widać dużo mniej niż spóźniony.
 */
const BIEGI = [
  {pace: 1, razem: false},
  {pace: 2, razem: false},
  {pace: 2, razem: true},
  {pace: 3, razem: true},
  {pace: 4, razem: true}
] as const
/** Tyle taktów mija między zmianami biegu */
const CO_ILE_BIEG = 10
/** Taka część czasu wątku sieci to już za dużo, a przy takiej można znów mówić częściej */
const ZAJETY = 0.8
const LUZNY = 0.35
/** Co ile taktów wszyscy dowiadują się, ile osób gra */
const ONLINE_TICKS = 20
/** Tyle taktów spóźnienia wątku sieci to jeszcze nic; potem ruch przepada, a zdarzenia czekają dalej */
const ZALEGLE = 5

export interface Load {
  online: number
  trains: number
  /** Ostatnia minuta: średni, prawie najgorszy i najgorszy takt oraz cały ostatni zapis, rozłożony na takty, w milisekundach */
  step: number
  p99: number
  worst: number
  save: number
  /** 99% opóźnień pętli zdarzeń, w milisekundach: tyle dodatkowo czeka wiadomość gracza */
  lag: number
  /** Część jednego rdzenia od poprzedniego pytania z `od-nowa`: cały serwer, sama gra i sam wątek sieci */
  cpu: number
  gra: number
  siec: number
  /** Co ile taktów leci teraz ruch */
  pace: number
  /** Megabajty: cały proces, sterta gry i granica, przy której serwer pada */
  memory: number
  heap: number
  heapLimit: number
}

/** Wiadomości od graczy. Dane przychodzą z przeglądarki, więc typy to tylko obietnica i każda czynność sprawdza je sama. */
type Wejscia = {[K in Wiadomosc]: (p: Polaczenie, ...args: Parameters<ClientEvents[K]>) => unknown}

export class Hub {
  readonly game: Game
  /** Połączenia, z których ktoś gra, według gracza */
  readonly #sockets = new Map<number, Polaczenie>()
  readonly #polaczenia = new Map<number, Polaczenie>()
  readonly #world: World
  readonly #wersja: string
  readonly #byChunk = new Map<number, Emit[]>()
  readonly #personal = new Map<number, Emit[]>()
  readonly #chunks = new Map<number, PackedChunk[]>()
  #everyone: Emit[] = []
  #online = 0
  #next = performance.now() + TICK_MS
  #timer: ReturnType<typeof setTimeout> | undefined
  #savedAt = 0
  #saving = false
  #savingMs = 0
  #steps: number[] = []
  #save = 0
  readonly #lag = monitorEventLoopDelay({resolution: 10})
  #siec: Worker | null = null
  /** Świat jest już zapisany, więc nic, co przyjdzie od graczy, nie może go zmienić */
  #stoi = false
  #from = this.#zegary()
  #wyslane = 0
  readonly #rozeslane = new Int32Array(new SharedArrayBuffer(4))
  #bieg = 0
  #ruszyl: EventLoopUtilization | undefined
  /** Paczka bywa co takt podobnej wielkości, więc od razu ma tyle miejsca, ile poprzednia i trochę */
  #rozmiar = 64 * 1024

  /** Bez `wersja` wpuszcza każdą kartę: tak działa wersja robocza i testy */
  constructor(world: World, wersja = '') {
    this.#world = world
    this.#wersja = wersja
    const out: Outbox = {
      chunk: (key, ...event) => add(this.#byChunk, key, event),
      player: (id, ...event) => {
        if (event[0] !== 'kawalek') {
          add(this.#personal, id, event)
          return
        }
        // Wejście w nowy teren to kilka kawałków naraz: lecą razem, zaraz po bieżącej pracy
        if (!this.#chunks.size) queueMicrotask(() => this.#sendChunks())
        add(this.#chunks, id, packChunk(event[1]))
      },
      all: (...event) => void this.#everyone.push(event),
      kick: (id, key) => {
        const p = this.#sockets.get(id)
        if (p && (key === undefined || p.key === key)) this.#wyrzuc(p, key === undefined ? null : ['wylogowano'], 'wylogowana')
      }
    }
    this.game = new Game(world, out)
  }

  start(): void {
    this.game.warm()
    // Pierwsze takty układają semafory, pasy i trasy całego świata naraz, więc mijają jeszcze przy zamkniętych drzwiach
    for (let i = 0; i < 3; i++) this.game.step()
    this.#lag.enable()
    this.#next = performance.now() + TICK_MS
    this.#loop()
  }

  /** Otwiera drzwi. `strona` to port, na którym odpowiada zwykły serwer HTTP; wątek sieci przekazuje mu wszystko, co nie jest grą. */
  open(gdzie: Pick<Siec, 'port' | 'host' | 'strona'>): Promise<AddressInfo> {
    const workerData: Siec = {...gdzie, wersja: this.#wersja, zajawki: ZAJAWKI, rozeslane: this.#rozeslane}
    const siec = new Worker(plikWatku('polaczenia'), {workerData})
    this.#siec = siec
    // Bez wątku sieci nikt nie zagra, więc jego awaria kończy się tak samo jak awaria gry: zapisem i nowym startem
    siec.on('error', error => {
      throw error
    })
    return new Promise(done =>
      siec.on('message', (m: AddressInfo | DoGry[] | object) => {
        if (Array.isArray(m)) m.forEach(w => this.#odbierz(w))
        // `node --watch` tym samym kanałem melduje, które pliki wczytał wątek, i to nie jest wiadomość z gry
        else if ('port' in m) done(m)
      })
    )
  }

  /**
   * Przed wyłączeniem. Świat zapisuje się od razu, a w tym samym czasie wątek sieci uprzedza graczy, że to aktualizacja,
   * a nie awaria. Obietnica czeka tylko na to, żeby ta wiadomość zdążyła dojść.
   */
  async stop(): Promise<void> {
    const uprzedzeni = this.#uprzedz()
    this.#stoi = true
    clearTimeout(this.#timer)
    for (const id of this.#sockets.keys()) this.game.leave(id)
    dowiezWszystko(this.game)
    this.#world.save()
    await uprzedzeni
  }

  #uprzedz(): Promise<unknown> {
    const siec = this.#siec
    if (!siec) return Promise.resolve()
    this.#wyslij(['aktualizacja', UPRZEDZA_MS])
    return Promise.race([
      new Promise<void>(done => siec.on('message', (m: object) => 'uprzedzeni' in m && done())),
      new Promise(done => setTimeout(done, NAJDLUZEJ_MS))
    ])
  }

  /** Zamyka połączenia i oddaje port */
  async close(): Promise<void> {
    clearTimeout(this.#timer)
    await this.#siec?.terminate()
  }

  #zegary(): {usage: NodeJS.CpuUsage; at: number; gra: EventLoopUtilization; siec: EventLoopUtilization | undefined} {
    return {
      usage: process.cpuUsage(),
      at: performance.now(),
      gra: performance.eventLoopUtilization(),
      siec: this.#siec?.performance.eventLoopUtilization()
    }
  }

  /** Zaczyna liczyć od teraz; używa tego test obciążenia */
  resetLoad(): void {
    this.#steps = []
    this.#lag.reset()
    this.#from = this.#zegary()
  }

  get load(): Load {
    const n = this.#steps.length || 1
    const sorted = [...this.#steps].sort((a, b) => a - b)
    const {usage, at, gra, siec} = this.#from
    const used = process.cpuUsage(usage)
    const {zajete, limit} = sterta()
    return {
      online: this.#sockets.size,
      trains: this.#world.trains.size,
      step: this.#steps.reduce((a, b) => a + b, 0) / n,
      p99: sorted[Math.floor(sorted.length * 0.99)] ?? 0,
      worst: sorted.at(-1) ?? 0,
      save: this.#save,
      lag: this.#lag.percentile(99) / 1e6,
      cpu: (used.user + used.system) / 1000 / (performance.now() - at),
      gra: performance.eventLoopUtilization(gra).utilization,
      siec: this.#siec?.performance.eventLoopUtilization(siec).utilization ?? 0,
      pace: this.game.pace,
      memory: process.memoryUsage().rss / 1024 / 1024,
      heap: zajete,
      heapLimit: limit
    }
  }

  /** Kto teraz gra i na którym jest poziomie; statystyki pytają o to raz na minutę */
  graja(): [nr: number, poziom: number][] {
    return [...this.#sockets].map(([id, {nr}]) => [nr, this.#poziom(id)])
  }
  #poziom(id: number): number {
    return this.#world.players.get(id)?.level ?? 1
  }

  // --- Od graczy ---

  readonly #id = (p: Polaczenie): number => p.player ?? -1

  readonly #wejscia: Wejscia = {
    wejdz: (p, key, profile) => void this.#kolejka.push([p, key, profile]),
    idz: (p, x, y, run) => this.game.walk(this.#id(p), x, y, run === true),
    jedz: (p, drive) => this.game.drive(this.#id(p), drive),
    kieruj: (p, x, y, angle, v) => this.game.steer(this.#id(p), x, y, angle, v),
    trab: p => this.game.honk(this.#id(p)),
    zrob: (p, action) => this.game.act(this.#id(p), action),
    kto: (p, players, trains, autos, statki) => {
      const list = (v: unknown): number[] => (Array.isArray(v) ? v : [])
      this.game.who(this.#id(p), list(players), list(trains), list(autos), list(statki))
    },
    mapa: (p, chunks) => (Array.isArray(chunks) ? this.game.mapOf(this.#id(p), chunks.slice(0, MAX_MAP_CHUNKS)) : []),
    profil: (p, profile) => this.game.setProfile(this.#id(p), profile ?? {}),
    napisz: (p, text) => this.game.say(this.#id(p), text)
  }

  #odbierz([nr, co, args, pytanie]: DoGry): void {
    if (this.#stoi) return
    if (co === 'koniec') {
      const p = this.#polaczenia.get(nr)
      this.#polaczenia.delete(nr)
      if (p) this.#wyprowadz(p, args[0])
      return
    }
    let p = this.#polaczenia.get(nr)
    if (!p) this.#polaczenia.set(nr, (p = {nr}))
    if (p.zamkniete) return
    if (co === 'skad') {
      p.kto = args[0]
      return
    }
    // Popsuta wiadomość ma zaszkodzić najwyżej temu, kto ją wysłał
    try {
      const wynik = (this.#wejscia[co] as (p: Polaczenie, ...args: unknown[]) => unknown)(p, ...args)
      if (pytanie) this.#wyslij(['odpowiedz', nr, pytanie, wynik])
    } catch (error) {
      console.error('[sieć]', error)
    }
  }

  /** Kto czeka na wpuszczenie */
  readonly #kolejka: [Polaczenie, unknown, Parameters<Game['join']>[1] | undefined][] = []

  #wpusc(): void {
    if (!this.#kolejka.length) return
    const until = performance.now() + WEJSCIA_MS
    // Zjawiają się zwykle w tym samym miejscu. Najpierw stają w nim wszyscy z grupki, a dopiero potem się rozglądają:
    // jeden opis okolicy służy wtedy im wszystkim, zamiast zmieniać się po każdej osobie.
    this.game.bezRuchu(() => {
      do {
        const weszli: Player[] = []
        // Nowej osobie szuka się wolnych wsi, a to trwa dłużej niż wpuszczenie kogoś znanego, więc zegar liczy się też w grupce
        for (let i = 0; i < GRUPKA && this.#kolejka.length && (!i || performance.now() < until); i++) {
          const kto = this.#kolejka.shift()!
          const p = probuj(() => this.#wejdz(...kto))
          if (p) weszli.push(p)
        }
        for (const p of weszli) probuj(() => this.game.lookAround(p))
        for (const p of weszli) probuj(() => this.game.enter(p))
      } while (this.#kolejka.length && performance.now() < until)
    })
  }

  #wejdz(p: Polaczenie, key: unknown, profile: Parameters<Game['join']>[1] | undefined): Player | undefined {
    if (this.#polaczenia.get(p.nr) !== p || p.player !== undefined || typeof key !== 'string' || key.length < 16 || key.length > 200)
      return undefined
    const hash = createHash('sha256').update(key).digest('hex')
    const nowa = !this.#world.playersByKey.has(hash)
    const player = this.game.join(hash, profile ?? {})
    const old = this.#sockets.get(player.id)
    if (old) {
      // Ta sama osoba otworzyła grę drugi raz: gra przechodzi do nowej karty
      old.player = undefined
      wyszla(old.nr, 'druga-karta', player.level)
      this.#wyrzuc(old, ['dymek', {text: 'Gra otwarta w innym oknie', tone: 'zle'}], 'druga-karta')
    }
    p.player = player.id
    p.key = hash
    this.#sockets.set(player.id, p)
    weszla(p.kto, p.nr, player.id, this.#wersja, player.level, nowa)
    this.#wyslij(['witaj', p.nr, this.game.welcome(player)])
    return player
  }

  #wyrzuc(p: Polaczenie, naKoniec: Emit | null, powod: Powod): void {
    if (naKoniec) this.#wyslij(['zdarzenia', p.nr, JSON.stringify([naKoniec])])
    this.#wyslij(['rozlacz', p.nr])
    p.zamkniete = true
    this.#wyprowadz(p, powod)
  }

  /** Połączenia już nie ma, więc gracz wychodzi z gry, chyba że gra teraz z innego */
  #wyprowadz(p: Polaczenie, powod: Powod): void {
    const {player} = p
    p.player = undefined
    if (player === undefined || this.#sockets.get(player) !== p) return
    this.#sockets.delete(player)
    this.#personal.delete(player)
    this.#chunks.delete(player)
    wyszla(p.nr, powod, this.#poziom(player))
    this.game.leave(player)
  }

  // --- Zegar ---

  readonly #loop = (): void => {
    const from = performance.now()
    try {
      this.#wpusc()
      this.game.step()
      this.#send()
    } catch (error) {
      console.error('[takt]', error)
    }
    if (this.#saving || from - this.#savedAt > SAVE_MS) this.#saveSome(from)
    this.#steps.push(performance.now() - from)
    if (this.#steps.length > 600) this.#steps.shift()
    const now = performance.now()
    this.#next += TICK_MS
    // Po dłuższym zacięciu nie nadrabiamy taktów hurtem, bo zacięłoby się jeszcze bardziej
    if (this.#next < now) this.#next = now + 1
    this.#timer = setTimeout(this.#loop, this.#next - now)
  }

  /** Cały zapis naraz zatrzymałby grę na kilkadziesiąt milisekund, więc idzie po kawałku */
  #saveSome(now: number): void {
    if (!this.#saving) {
      this.#savedAt = now
      this.#savingMs = 0
    }
    const from = performance.now()
    this.#saving = false
    try {
      this.#saving = !this.#world.saveSome()
    } catch (error) {
      console.error('[zapis]', error)
    }
    this.#savingMs += performance.now() - from
    if (!this.#saving) this.#save = this.#savingMs
  }

  // --- Do graczy ---

  #wyslij(wiadomosc: DoSieci): void {
    this.#siec?.postMessage(wiadomosc, wiadomosc[1] instanceof Uint8Array ? [wiadomosc[1].buffer as ArrayBuffer] : [])
  }

  #sendChunks(): void {
    if (!this.#chunks.size) return
    const p = new Pakowanie(256 * 1024)
    /** Ten sam kawałek dostaje często kilka osób naraz */
    const numery = new Map<PackedChunk, number>()
    for (const chunks of this.#chunks.values()) for (const c of chunks) if (!numery.has(c)) numery.set(c, numery.size)
    p.spis(numery.keys(), c => p.spis(c, part => p.bajty(part)))
    const kto = [...this.#chunks].flatMap(([id, chunks]) => {
      const [session, polaczenie] = [this.game.sessions.get(id), this.#sockets.get(id)]
      return session && polaczenie ? [{nr: polaczenie.nr, center: session.center, chunks}] : []
    })
    p.spis(kto, ({nr, center, chunks}) => {
      p.liczba(nr)
      p.liczba(center)
      p.spis(chunks, c => p.liczba(numery.get(c)!))
    })
    this.#chunks.clear()
    if (kto.length) this.#wyslij(['kawalki', p.gotowa()])
  }

  /** Raz na takt cały ruch i wszystkie zdarzenia w jednej paczce. Komu co z niej wysłać, wie już wątek sieci. */
  #send(): void {
    this.#sendChunks()
    const {game} = this
    if (game.tick % CO_ILE_BIEG === 0) this.#zmienBieg()
    const razem = !BIEGI[this.#bieg]!.razem || game.tick % game.pace === 0
    if (game.tick % ONLINE_TICKS === 0 && game.sessions.size !== this.#online)
      this.#everyone.push(['online', (this.#online = game.sessions.size)])

    const motion = game.takeMotion()
    const nadaza = this.#wyslane - Atomics.load(this.#rozeslane, 0) < ZALEGLE
    const p = new Pakowanie(this.#rozmiar)
    p.czas(game.time)
    const przeszli = [...game.sessions].flatMap(([id, {center}]) => {
      const polaczenie = this.#sockets.get(id)
      if (!polaczenie || polaczenie.center === center) return []
      polaczenie.center = center
      return [polaczenie]
    })
    p.spis(przeszli, ({nr, center}) => {
      p.liczba(nr)
      p.liczba(center!)
    })
    if (razem && this.#everyone.length) p.json(this.#everyone)
    else p.bajty(null)
    p.spis(nadaza ? motion : [], ([key, part]) => {
      p.liczba(key)
      p.bajty(part)
    })
    p.spis(razem ? [...this.#byChunk].filter(([key]) => game.watched.has(key)) : [], ([key, events]) => {
      p.liczba(key)
      p.json(events)
    })
    p.spis([...(razem ? this.#podglady(motion) : []), ...this.#osobiste()], ({nr, ruch, events}) => {
      p.liczba(nr)
      p.bajty(ruch)
      if (events.length) p.json(events)
      else p.bajty(null)
    })
    this.#personal.clear()
    if (razem) {
      this.#byChunk.clear()
      this.#everyone = []
    }
    const paczka = p.gotowa()
    this.#rozmiar = Math.ceil(paczka.length * 1.25) + 4096
    if (!this.#siec) return
    this.#wyslane++
    this.#wyslij(['takt', paczka])
  }

  #zmienBieg(): void {
    const najmniej = this.game.sessions.size > BUSY ? 1 : 0
    const teraz = this.#siec?.performance.eventLoopUtilization()
    const zajety = teraz && this.#ruszyl ? performance.eventLoopUtilization(teraz, this.#ruszyl).utilization : 0
    this.#ruszyl = teraz
    if (zajety > ZAJETY) this.#bieg++
    else if (zajety < LUZNY) this.#bieg--
    this.#bieg = clamp(this.#bieg, najmniej, BIEGI.length - 1)
    this.game.pace = BIEGI[this.#bieg]!.pace
  }

  *#osobiste(): Generator<Osobista> {
    for (const [id, events] of this.#personal) {
      const polaczenie = this.#sockets.get(id)
      if (polaczenie) yield {nr: polaczenie.nr, ruch: null, events}
    }
  }

  /** Kto zagląda kamerą w dalekie miejsce, ten dostaje osobną paczkę: o ludziach, których nie zna, nic w niej nie ma */
  *#podglady(motion: ReadonlyMap<number, Uint8Array>): Generator<Osobista> {
    const {game} = this
    for (const [id, {keys}] of podgladyOf(game)) {
      const polaczenie = this.#sockets.get(id)
      const s = game.sessions.get(id)
      if (!polaczenie || !s) continue
      const far = keys.filter(key => !s.chunks.has(key))
      const events = far.flatMap(key => this.#byChunk.get(key) ?? []).filter(([name]) => name !== 'gracze')
      // Ta paczka jest dla jednej osoby, więc błąd w niej nie może zatrzymać ruchu wszystkim
      let parts: Uint8Array[] = []
      try {
        parts = far.flatMap(key => motion.get(key) ?? []).map(part => bezObcych(part, other => znany(game, s.player, other)))
      } catch (error) {
        console.error('[podgląd]', error)
      }
      if (events.length || parts.some(part => part.length))
        yield {nr: polaczenie.nr, ruch: parts.length ? joinWire(game.time, parts) : null, events}
    }
  }
}

/** Paczka dla jednej osoby */
interface Osobista {
  nr: number
  ruch: Uint8Array | null
  events: Emit[]
}

/** Wejście, które się nie udało, ma zaszkodzić tylko temu, kto wchodził */
function probuj<T>(wejscie: () => T): T | undefined {
  try {
    return wejscie()
  } catch (error) {
    console.error('[wejście]', error)
    return undefined
  }
}

function add<T>(map: Map<number, T[]>, key: number, item: T): void {
  const list = map.get(key)
  if (list) list.push(item)
  else map.set(key, [item])
}

import {createHash} from 'node:crypto'
import {monitorEventLoopDelay} from 'node:perf_hooks'
import type {Server as HttpServer} from 'node:http'
import {Server, type Socket} from 'socket.io'
import * as parser from 'socket.io-msgpack-parser'
import {type ClientEvents, type PackedChunk, type SocketEvents, TICK_MS} from '../shared/protocol.ts'
import {bezObcych, joinWire} from '../shared/wire.ts'
import {Game} from './game.ts'
import {podgladyOf, znany} from './podglad.ts'
import type {Emit, Outbox} from './types.ts'
import {packChunk, raw} from './raw.ts'
import type {World} from './world.ts'

interface SocketData {
  player?: number
  /** Skrót klucza urządzenia, z którego gra */
  key?: string
  /** Pokój, w którym jest: wszyscy z jednego kawałka widzą to samo, więc dostają tę samą paczkę */
  center?: number
}
type GameSocket = Socket<ClientEvents, SocketEvents, Record<string, never>, SocketData>

const SAVE_MS = 2000
/** Tyle wiadomości na sekundę wolno wysłać; zwykła gra zużywa kilkanaście */
const RATE = 60
const BURST = 180
const MAX_MAP_CHUNKS = 400

/** Od tylu graczy ruch leci co drugi takt */
const BUSY = 400
/** Co ile taktów wszyscy dowiadują się, ile osób gra */
const ONLINE_TICKS = 20

const room = (chunk: number): string => `k${chunk}`
const pack = (events: Emit[]): Buffer => Buffer.from(JSON.stringify(events))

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
  /** Część jednego rdzenia od poprzedniego pytania z `od-nowa` */
  cpu: number
  /** Megabajty */
  memory: number
}

export class Hub {
  readonly game: Game
  readonly io: Server<ClientEvents, SocketEvents, Record<string, never>, SocketData>
  readonly #sockets = new Map<number, GameSocket>()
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
  #cpuFrom = {usage: process.cpuUsage(), at: performance.now()}

  /** Bez `wersja` wpuszcza każdą kartę: tak działa wersja robocza i testy */
  constructor(http: HttpServer, world: World, wersja = '') {
    this.#world = world
    this.#wersja = wersja
    this.io = new Server(http, {
      parser,
      // Od razu WebSocket: odpytywanie HTTP dokłada opóźnienie na wejściu i drugą ścieżkę do pilnowania
      transports: ['websocket'],
      serveClient: false,
      perMessageDeflate: false,
      httpCompression: false,
      maxHttpBufferSize: 64 * 1024,
      pingInterval: 10_000,
      pingTimeout: 15_000
    })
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
        const socket = this.#sockets.get(id)
        if (!socket || (key !== undefined && socket.data.key !== key)) return
        if (key !== undefined) socket.emit('takt', null, [pack([['wylogowano']])])
        // Rozłączenie samo wyprowadza gracza z gry
        socket.disconnect()
      }
    }
    this.game = new Game(world, out)
    this.io.on('connection', socket => this.#connect(socket))
  }

  start(): void {
    this.game.warm()
    // Pierwszy takt układa semafory, pasy i trasy całego świata naraz, więc mija jeszcze przy zamkniętych drzwiach
    this.game.step()
    this.#lag.enable()
    this.#next = performance.now() + TICK_MS
    this.#loop()
  }

  stop(): void {
    clearTimeout(this.#timer)
    for (const id of this.#sockets.keys()) this.game.leave(id)
    this.#world.save()
  }

  /** Zaczyna liczyć od teraz; używa tego test obciążenia */
  resetLoad(): void {
    this.#steps = []
    this.#lag.reset()
    this.#cpuFrom = {usage: process.cpuUsage(), at: performance.now()}
  }

  get load(): Load {
    const n = this.#steps.length || 1
    const sorted = [...this.#steps].sort((a, b) => a - b)
    const used = process.cpuUsage(this.#cpuFrom.usage)
    return {
      online: this.#sockets.size,
      trains: this.#world.trains.size,
      step: this.#steps.reduce((a, b) => a + b, 0) / n,
      p99: sorted[Math.floor(sorted.length * 0.99)] ?? 0,
      worst: sorted.at(-1) ?? 0,
      save: this.#save,
      lag: this.#lag.percentile(99) / 1e6,
      cpu: (used.user + used.system) / 1000 / (performance.now() - this.#cpuFrom.at),
      memory: process.memoryUsage().rss / 1024 / 1024
    }
  }

  #connect(socket: GameSocket): void {
    if (this.#wersja && socket.handshake.auth.wersja !== this.#wersja) {
      socket.emit('nowa-wersja')
      socket.disconnect()
      return
    }
    let tokens = BURST
    let at = Date.now()
    socket.use((_event, next) => {
      const now = Date.now()
      tokens = Math.min(BURST, tokens + ((now - at) / 1000) * RATE)
      at = now
      // Nadmiar przepada po cichu, bo błąd w odpowiedzi tylko dołożyłby pracy
      if (tokens >= 1) {
        tokens--
        next()
      }
    })
    const id = (): number => socket.data.player ?? -1
    /** Popsuta wiadomość ma zaszkodzić najwyżej temu, kto ją wysłał */
    const safe =
      <A extends unknown[]>(run: (...args: A) => void) =>
      (...args: A): void => {
        try {
          run(...args)
        } catch (error) {
          console.error('[sieć]', error)
        }
      }

    socket.on(
      'wejdz',
      safe((key, profile) => {
        if (socket.data.player !== undefined || typeof key !== 'string' || key.length < 16 || key.length > 200) return
        const hash = createHash('sha256').update(key).digest('hex')
        const player = this.game.join(hash, profile ?? {})
        const old = this.#sockets.get(player.id)
        if (old) {
          // Ta sama osoba otworzyła grę drugi raz: gra przechodzi do nowej karty
          old.data.player = undefined
          old.emit('takt', null, [pack([['dymek', {text: 'Gra otwarta w innym oknie', tone: 'zle'}]])])
          old.disconnect()
        }
        socket.data.player = player.id
        socket.data.key = hash
        this.#sockets.set(player.id, socket)
        socket.emit('witaj', this.game.welcome(player))
        this.game.enter(player)
      })
    )
    socket.on(
      'idz',
      safe((x, y, run) => this.game.walk(id(), x, y, run === true))
    )
    socket.on(
      'jedz',
      safe(drive => this.game.drive(id(), drive))
    )
    socket.on(
      'kieruj',
      safe((x, y, angle, v) => this.game.steer(id(), x, y, angle, v))
    )
    socket.on(
      'trab',
      safe(() => this.game.honk(id()))
    )
    socket.on(
      'zrob',
      safe((action, done) => {
        const result = this.game.act(id(), action)
        if (typeof done === 'function') done(result)
      })
    )
    socket.on(
      'kto',
      safe((players, trains, autos, statki) => {
        const list = (v: unknown): number[] => (Array.isArray(v) ? v : [])
        this.game.who(id(), list(players), list(trains), list(autos), list(statki))
      })
    )
    socket.on(
      'mapa',
      safe((chunks, done) => {
        if (Array.isArray(chunks) && typeof done === 'function') done(this.game.mapOf(id(), chunks.slice(0, MAX_MAP_CHUNKS)))
      })
    )
    socket.on(
      'profil',
      safe(profile => this.game.setProfile(id(), profile ?? {}))
    )
    socket.on(
      'napisz',
      safe(text => this.game.say(id(), text))
    )
    socket.on('disconnect', () => {
      const player = socket.data.player
      if (player === undefined || this.#sockets.get(player) !== socket) return
      this.#sockets.delete(player)
      this.#personal.delete(player)
      this.#chunks.delete(player)
      this.game.leave(player)
    })
  }

  readonly #loop = (): void => {
    const from = performance.now()
    try {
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

  #sendChunks(): void {
    for (const [id, chunks] of this.#chunks) {
      const session = this.game.sessions.get(id)
      if (session) this.#sockets.get(id)?.emit('kawalki', chunks, session.center)
    }
    this.#chunks.clear()
  }

  /** Jedna paczka na takt dla wszystkich, którzy stoją w tym samym kawałku mapy */
  #send(): void {
    this.#sendChunks()
    const {game} = this
    game.pace = game.sessions.size > BUSY ? 2 : 1
    if (game.tick % ONLINE_TICKS === 0 && game.sessions.size !== this.#online)
      this.#everyone.push(['online', (this.#online = game.sessions.size)])

    const motion = game.takeMotion()
    const packs = new Map<number, Buffer>()
    for (const [key, events] of this.#byChunk) if (game.watched.has(key)) packs.set(key, pack(events))
    this.#sendPodglady(motion)
    this.#byChunk.clear()
    const common = this.#everyone.length ? pack(this.#everyone) : null
    this.#everyone = []

    const views = new Map<number, Set<number>>()
    for (const [id, session] of game.sessions) {
      const socket = this.#sockets.get(id)
      if (!socket) continue
      const {data} = socket
      if (data.center !== session.center) {
        if (data.center !== undefined) void socket.leave(room(data.center))
        void socket.join(room(session.center))
        data.center = session.center
      }
      views.set(session.center, session.chunks)
      const own = this.#personal.get(id)
      if (own) socket.emit('takt', null, [pack(own)])
    }
    this.#personal.clear()

    for (const [center, chunks] of views) {
      const parts: Uint8Array[] = []
      const events = common ? [common] : []
      for (const key of chunks) {
        const part = motion.get(key)
        if (part) parts.push(part)
        const p = packs.get(key)
        if (p) events.push(p)
      }
      if (!parts.length && !events.length) continue
      const to = this.io.to(room(center))
      // volatile: kto nie nadąża z odbiorem, dostaje świeży ruch zamiast kolejki starych. Zdarzeń zgubić nie wolno.
      ;(events.length ? to : to.volatile).emit('takt', parts.length ? raw(joinWire(game.time, parts)) : null, events)
    }
  }

  /** Kto zagląda kamerą w dalekie miejsce, ten dostaje osobną paczkę: o ludziach, których nie zna, nic w niej nie ma */
  #sendPodglady(motion: ReadonlyMap<number, Uint8Array>): void {
    const {game} = this
    for (const [id, {keys}] of podgladyOf(game)) {
      const socket = this.#sockets.get(id)
      const s = game.sessions.get(id)
      if (!socket || !s) continue
      const far = keys.filter(key => !s.chunks.has(key))
      const events = far.flatMap(key => this.#byChunk.get(key) ?? []).filter(([name]) => name !== 'gracze')
      const parts = far.flatMap(key => motion.get(key) ?? []).map(part => bezObcych(part, other => znany(game, s.player, other)))
      if (events.length || parts.some(p => p.length))
        socket.emit('takt', parts.length ? raw(joinWire(game.time, parts)) : null, events.length ? [pack(events)] : [])
    }
  }
}

function add<T>(map: Map<number, T[]>, key: number, item: T): void {
  const list = map.get(key)
  if (list) list.push(item)
  else map.set(key, [item])
}

import {createHash} from 'node:crypto'
import type {Server as HttpServer} from 'node:http'
import {Server, type Socket} from 'socket.io'
import * as parser from 'socket.io-msgpack-parser'
import {type ClientEvents, type ServerEvents, TICK_MS} from '../shared/protocol.ts'
import {joinWire} from '../shared/wire.ts'
import {Game} from './game.ts'
import type {Outbox} from './types.ts'
import type {World} from './world.ts'

type GameSocket = Socket<ClientEvents, ServerEvents, Record<string, never>, {player?: number}>

const SAVE_MS = 2000
/** Tyle wiadomości na sekundę wolno wysłać; zwykła gra zużywa kilkanaście */
const RATE = 60
const BURST = 180
const MAX_MAP_CHUNKS = 400

const room = (chunk: number): string => `k${chunk}`

export interface Load {
  online: number
  trains: number
  /** Ostatnia minuta: średni i najgorszy takt oraz zapis, w milisekundach */
  step: number
  worst: number
  save: number
}

export class Hub {
  readonly game: Game
  readonly io: Server<ClientEvents, ServerEvents, Record<string, never>, {player?: number}>
  readonly #sockets = new Map<number, GameSocket>()
  readonly #world: World
  #next = performance.now() + TICK_MS
  #timer: ReturnType<typeof setTimeout> | undefined
  #savedAt = 0
  #steps: number[] = []
  #save = 0

  constructor(http: HttpServer, world: World) {
    this.#world = world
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
      chunk: (key, name, ...args) => void this.io.to(room(key)).emit(name, ...(args as never)),
      player: (id, name, ...args) => void this.#sockets.get(id)?.emit(name, ...(args as never)),
      all: (name, ...args) => void this.io.to('gra').emit(name, ...(args as never)),
      watch: (id, key) => void this.#sockets.get(id)?.join(room(key)),
      unwatch: (id, key) => void this.#sockets.get(id)?.leave(room(key))
    }
    this.game = new Game(world, out)
    this.io.on('connection', socket => this.#connect(socket))
  }

  start(): void {
    this.#next = performance.now() + TICK_MS
    this.#loop()
  }

  stop(): void {
    clearTimeout(this.#timer)
    for (const id of this.#sockets.keys()) this.game.leave(id)
    this.#world.save()
  }

  get load(): Load {
    const n = this.#steps.length || 1
    return {
      online: this.#sockets.size,
      trains: this.#world.trains.size,
      step: this.#steps.reduce((a, b) => a + b, 0) / n,
      worst: Math.max(0, ...this.#steps),
      save: this.#save
    }
  }

  #connect(socket: GameSocket): void {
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
        const player = this.game.join(createHash('sha256').update(key).digest('hex'), {name: profile?.name, look: profile?.look})
        const old = this.#sockets.get(player.id)
        if (old) {
          // Ta sama osoba otworzyła grę drugi raz: gra przechodzi do nowej karty
          old.data.player = undefined
          old.emit('dymek', {text: 'Gra otwarta w innym oknie', tone: 'zle'})
          old.disconnect()
        }
        socket.data.player = player.id
        this.#sockets.set(player.id, socket)
        void socket.join('gra')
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
      safe((players, trains) => {
        if (Array.isArray(players) && Array.isArray(trains)) this.game.who(id(), players, trains)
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
      this.game.leave(player)
    })
  }

  readonly #loop = (): void => {
    const from = performance.now()
    try {
      this.game.step()
      this.#sendMotion()
    } catch (error) {
      console.error('[takt]', error)
    }
    this.#steps.push(performance.now() - from)
    if (this.#steps.length > 600) this.#steps.shift()
    if (from - this.#savedAt > SAVE_MS) {
      this.#savedAt = from
      try {
        this.#world.save()
      } catch (error) {
        console.error('[zapis]', error)
      }
      this.#save = performance.now() - from
    }
    const now = performance.now()
    this.#next += TICK_MS
    // Po dłuższym zacięciu nie nadrabiamy taktów hurtem, bo zacięłoby się jeszcze bardziej
    if (this.#next < now) this.#next = now + 1
    this.#timer = setTimeout(this.#loop, this.#next - now)
  }

  #sendMotion(): void {
    const motion = this.game.takeMotion()
    if (!motion.size) return
    const {time} = this.game
    for (const [id, session] of this.game.sessions) {
      const parts: Uint8Array[] = []
      for (const key of session.chunks) {
        const part = motion.get(key)
        if (part) parts.push(part)
      }
      // volatile: kto nie nadąża z odbiorem, dostaje świeży ruch zamiast kolejki starych
      if (parts.length) this.#sockets.get(id)?.volatile.emit('ruch', joinWire(time, parts))
    }
  }
}

/**
 * Ile trwa takt serwera przy tłumie: node scripts/takt.ts [graczy=1000] [pociągów=2×graczy] [--pamiec]
 * Wszystko w jednym procesie i bez sieci, więc wynik mówi o grze, a nie o kablach; prawdziwe połączenia mierzy obciazenie.ts.
 * Każdy przebieg jest taki sam co do kroku, więc dwie wersje kodu porównuje się wprost. Tabelka z wynikami: docs/WYDAJNOSC.md.
 */
import {Session as Inspector} from 'node:inspector/promises'
import {mkdtempSync, rmSync} from 'node:fs'
import {constants, setPriority, tmpdir} from 'node:os'
import {join} from 'node:path'
import {setFlagsFromString} from 'node:v8'
import {runInNewContext} from 'node:vm'
import * as parser from 'socket.io-msgpack-parser'
import {Store} from '../src/server/store.ts'
import type {Auto, Emit, Player} from '../src/server/types.ts'
import {getIn} from '../src/server/sim/auta.ts'
import {VEHICLE_LIST} from '../src/shared/catalog/vehicles.ts'
import {type Dir, DIRS, DX, DY, hasDir} from '../src/shared/geo.ts'
import {packChunk} from '../src/server/raw.ts'
import {type PackedChunk, TICK_MS} from '../src/shared/protocol.ts'
import {sequence} from '../src/shared/random.ts'
import {joinWire} from '../src/shared/wire.ts'
import {layLine, LINE, type Sent, TestGame} from '../tests/pomoc.ts'

const numbers = process.argv
  .slice(2)
  .filter(a => !a.startsWith('--'))
  .map(Number)
const [PLAYERS = 1000, TRAINS = PLAYERS * 2] = numbers
const MEMORY = process.argv.includes('--pamiec')
/** Takty serwera na sekundę gry */
const HZ = 1000 / TICK_MS
const SAVE_TICKS = 20

const random = sequence(7)
const encoder = new parser.Encoder()

interface Person {
  p: Player
  /** Dokąd idzie albo jedzie */
  a: number
  to: {x: number; y: number; d: Dir} | null
  /** Gdzie miał stanąć po poprzednim kroku */
  at?: {x: number; y: number}
}

/** Miasto ludzi: większość chodzi, co ósmy siedzi w pociągu, a co dwunasty prowadzi auto */
export class Crowd {
  readonly people: Person[] = []
  readonly g: TestGame
  constructor(g: TestGame) {
    this.g = g
  }

  enter(i: number): Person {
    const {g} = this
    const p = g.join(`gracz ${i}`)
    const one: Person = {p, a: random() * Math.PI * 2, to: null}
    this.people.push(one)
    return one
  }

  spread(): void {
    const {g} = this
    const home = g.world.towns.get(g.world.spawnTown!)!
    const towns = [...g.world.towns.values()]
    const trains = [...g.world.trains.values()]
    this.people.forEach(({p}, i) => {
      // Wejście całego miasta w jednej chwili to przygotowanie pomiaru, a nie pomiar
      g.sent.length = 0
      const town = i % 2 ? home : towns[i % towns.length]!
      g.put(p, town.x, town.y)
      if (i % 8 === 3) {
        g.game.getIn(p, trains[(i * 13) % trains.length]!)
        p.stats.przejazdy = 9
      } else if (i % 12 === 5) this.#drive(p, town)
    })
  }

  #drive(p: Player, town: {x: number; y: number}): void {
    const {g} = this
    for (let r = 0; r < 12; r++)
      for (let x = town.x - r; x <= town.x + r; x++)
        for (let y = town.y - r; y <= town.y + r; y++) {
          if (!g.world.road(x, y)) continue
          const a: Auto = {
            id: g.world.newId(),
            type: 'maluch',
            color: '#c33',
            plate: 'POM 1AR',
            owner: p.id,
            x: x + 0.5,
            y: y + 0.5,
            angle: 0,
            v: 0,
            fuel: 1,
            driver: null,
            siren: false
          }
          g.world.addAuto(a)
          getIn(g.game, p, a)
          return
        }
  }

  /** To, co w tym takcie przysłałyby przeglądarki. Decyzje zapadają u graczy, więc serwer płaci dopiero za wykonanie. */
  move(): (() => void)[] {
    const {g} = this
    const out: (() => void)[] = []
    for (const one of this.people) {
      const {p} = one
      if (p.riding !== null || p.statek !== null) continue
      if (p.auto !== null) {
        const go = this.#steer(one)
        if (go) out.push(go)
        continue
      }
      // Woda albo skała: zawraca
      if (one.at && (p.x !== one.at.x || p.y !== one.at.y)) one.a += 2.2
      if (random() < 0.05) one.a += (random() - 0.5) * 3
      const [x, y] = [p.x + Math.cos(one.a) * 0.33, p.y + Math.sin(one.a) * 0.33]
      one.at = {x, y}
      out.push(() => g.game.walk(p.id, x, y, false))
    }
    return out
  }

  #steer(one: Person): (() => void) | null {
    const {g} = this
    const {p} = one
    const a = g.world.autos.get(p.auto!)!
    a.fuel = 1
    if (!one.to || Math.hypot(one.to.x - a.x, one.to.y - a.y) < 0.2) {
      const [x, y] = [Math.floor(a.x), Math.floor(a.y)]
      const ways = DIRS.filter(d => hasDir(g.world.road(x, y), d))
      const on = ways.filter(d => !one.to || d !== ((one.to.d + 4) & 7))
      const d = (on.length ? on : ways)[Math.floor(random() * (on.length || ways.length))]
      if (d === undefined) return null
      one.to = {x: x + DX[d] + 0.5, y: y + DY[d] + 0.5, d}
    }
    const [dx, dy] = [one.to.x - a.x, one.to.y - a.y]
    const far = Math.hypot(dx, dy)
    const step = Math.min(far, 0.45)
    const [x, y] = [a.x + (dx / far) * step, a.y + (dy / far) * step]
    return () => g.game.steer(p.id, x, y, Math.atan2(dy, dx), 4.5)
  }
}

/** Dwa pociągi na linię z mijanką i semaforami, przy pierwszej wsi: tam jest najciaśniej */
export function rails(g: TestGame, trains: number): void {
  const home = g.world.towns.get(g.world.spawnTown!)!
  const owner = g.join('kolejarz')
  const fast = VEHICLE_LIST.filter(v => v.class === 'zespol' && v.traction !== 'elektryczny' && v.traction !== 'reczny')
  const lines = Math.ceil(trains / 2)
  for (let i = 0; i < lines; i++) {
    const [col, row] = [(i % 5) - 2, Math.floor(i / 5) - lines / 10]
    const types = [fast[i % fast.length]!.id, fast[(i * 7 + 1) % fast.length]!.id].slice(0, trains - i * 2)
    layLine(g, owner.id, home.id, home.x + col * (LINE + 4), Math.round(home.y + row * 3), types)
  }
}

/** Pakuje wiadomości z taktu tak jak hub.ts i liczy bajty, które poszłyby do graczy */
function send(g: TestGame): number {
  const {game, sent} = g
  let bytes = 0
  const add = <K>(map: Map<K, Emit[]>, key: K, event: Emit): void => {
    const list = map.get(key)
    if (list) list.push(event)
    else map.set(key, [event])
  }
  const [chunks, personal] = [new Map<number, Emit[]>(), new Map<number, Emit[]>()]
  const land = new Map<number, PackedChunk[]>()
  const all: Emit[] = []
  for (const {to, event} of sent as Sent[]) {
    const id = Number(to.slice(to.indexOf(':') + 1))
    if (event[0] === 'kawalek') {
      const list = land.get(id)
      if (list) list.push(packChunk(event[1]))
      else land.set(id, [packChunk(event[1])])
    } else if (to[0] === 'k') add(chunks, id, event)
    else if (to[0] === 'g') add(personal, id, event)
    else all.push(event)
  }
  sent.length = 0
  for (const [id, list] of land) {
    const s = game.sessions.get(id)
    if (s)
      for (const part of encoder.encode({type: 2, nsp: '/', data: ['kawalki', list, s.center]} as never) as never as Uint8Array[])
        bytes += part.length
  }
  const pack = (events: Emit[]): Buffer => Buffer.from(JSON.stringify(events))
  const motion = game.takeMotion()
  const packs = new Map<number, Buffer>()
  for (const [key, events] of chunks) if (game.watched.has(key)) packs.set(key, pack(events))
  const common = all.length ? pack(all).length : 0
  const views = new Map<number, {n: number; chunks: Set<number>}>()
  for (const [id, s] of game.sessions) {
    const view = views.get(s.center)
    if (view) view.n++
    else views.set(s.center, {n: 1, chunks: s.chunks})
    const own = personal.get(id)
    if (own) bytes += pack(own).length
  }
  for (const {n, chunks: seen} of views.values()) {
    const parts: Uint8Array[] = []
    let size = common
    for (const key of seen) {
      const part = motion.get(key)
      if (part) parts.push(part)
      size += packs.get(key)?.length ?? 0
    }
    if (parts.length) size += joinWire(game.time, parts).length
    bytes += size * n
  }
  return bytes
}

interface Run {
  ticks: number[]
  saves: number[]
  bytes: number
}

export function play(g: TestGame, crowd: Crowd, ticks: number, before?: (tick: number) => void): Run {
  const run: Run = {ticks: [], saves: [], bytes: 0}
  let saving = 0
  for (let i = 0; i < ticks; i++) {
    g.now += TICK_MS
    g.game.pace = g.game.sessions.size > 400 ? 2 : 1
    const moves = crowd.move()
    const from = performance.now()
    before?.(i)
    for (const go of moves) go()
    g.game.step()
    run.bytes += send(g)
    const sent = performance.now()
    if (saving || i % SAVE_TICKS === 0) {
      const done = g.world.saveSome()
      saving += performance.now() - sent
      if (done) {
        run.saves.push(saving)
        saving = 0
      }
    }
    run.ticks.push(performance.now() - from)
  }
  return run
}

const average = (list: readonly number[]): number => list.reduce((a, b) => a + b, 0) / Math.max(1, list.length)
const describe = (times: readonly number[]): string => {
  const sorted = times.toSorted((a, b) => a - b)
  const at = (part: number): string => (sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * part))] ?? 0).toFixed(1)
  return `średnio ${average(times).toFixed(1)} ms, mediana ${at(0.5)}, p99 ${at(0.99)}, najdłuższy ${at(1)}`
}

/** Które funkcje zajmują takt: te, które woła wprost `step`, i reszta pracy na gracza */
async function breakdown(g: TestGame, crowd: Crowd, ticks: number): Promise<void> {
  const inspector = new Inspector()
  inspector.connect()
  await inspector.post('Profiler.enable')
  await inspector.post('Profiler.setSamplingInterval', {interval: 400})
  await inspector.post('Profiler.start')
  play(g, crowd, ticks)
  const {profile} = await inspector.post('Profiler.stop')
  inspector.disconnect()
  const nodes = new Map(profile.nodes.map(n => [n.id, n]))
  const own = new Map<number, number>()
  profile.samples!.forEach((id, i) => own.set(id, (own.get(id) ?? 0) + profile.timeDeltas![i]! / 1000))
  const label = (id: number): string => {
    const {functionName, url, lineNumber} = nodes.get(id)!.callFrame
    return `${functionName || '(bez nazwy)'}  ${url.split(/\/(?:src|scripts)\//).at(-1)}:${lineNumber + 1}`
  }
  const steps = new Map<string, number>()
  const selves = new Map<string, number>()
  const count = (map: Map<string, number>, key: string, ms: number): void => void map.set(key, (map.get(key) ?? 0) + ms)
  const walk = (id: number, inside: string): number => {
    const n = nodes.get(id)!
    count(selves, label(id), own.get(id) ?? 0)
    const total = (own.get(id) ?? 0) + (n.children ?? []).reduce((sum, c) => sum + walk(c, n.callFrame.functionName), 0)
    if (inside === 'step' || (inside === 'play' && n.callFrame.functionName !== 'step')) count(steps, label(id), total)
    return total
  }
  walk(profile.nodes[0]!.id, '')
  const table = (title: string, map: Map<string, number>, rows: number): void => {
    console.log(`\n${title}`)
    for (const [name, ms] of [...map].sort((a, b) => b[1] - a[1]).slice(0, rows))
      console.log(`${(ms / ticks).toFixed(2).padStart(8)}  ${name}`)
  }
  table('Kroki, ms na takt', steps, 16)
  table('Funkcje same w sobie, ms na takt', selves, 14)
}

async function main(): Promise<void> {
  // Inaczej system odsyła program bez okna na wolniejsze rdzenie i dwa pomiary z rzędu różnią się o połowę
  setPriority(constants.priority.PRIORITY_HIGH)
  const dir = mkdtempSync(join(tmpdir(), 'rogatki-takt-'))
  try {
    const file = join(dir, 'swiat.db')
    let store = new Store(file)
    let g = new TestGame(store, 2026)
    console.log(`${PLAYERS} graczy, ${TRAINS} pociągów`)
    rails(g, TRAINS)
    let crowd = new Crowd(g)
    for (let i = 0; i < PLAYERS; i++) crowd.enter(i)
    crowd.spread()
    g.sent.length = 0
    const warm = play(g, crowd, 5 * HZ)
    console.log(`Rozruch, 5 s:       ${describe(warm.ticks)}; wszystkie pociągi ruszają w jednej chwili`)
    if (MEMORY) {
      setFlagsFromString('--expose-gc')
      const gc = runInNewContext('gc') as () => void
      for (let minute = 0; minute <= 10; minute += 2) {
        if (minute) play(g, crowd, 120 * HZ)
        gc()
        const {heapUsed, rss, external} = process.memoryUsage()
        const mb = (n: number): string => (n / 1024 / 1024).toFixed(0)
        console.log(
          `${String(minute).padStart(2)} min gry: sterta ${mb(heapUsed)} MB, poza stertą ${mb(external)} MB, proces ${mb(rss)} MB`
        )
      }
      return
    }
    const run = play(g, crowd, 60 * HZ)
    console.log(`Zwykła gra, 60 s:   ${describe(run.ticks)}`)
    console.log(`Zapis co 2 s:       ${describe(run.saves)}; wliczony w takty`)
    console.log(`Wysyłka:            ${(run.bytes / PLAYERS / 60 / 1024).toFixed(1)} KB/s na gracza`)
    const running = [...g.world.trains.values()].filter(t => t.motion.v > 0).length
    console.log(`Jedzie:             ${running} pociągów`)
    await breakdown(g, crowd, 20 * HZ)

    g.world.save()
    store.close()
    store = new Store(file)
    const from = performance.now()
    const world = new TestGame(store, 2026)
    world.now = g.now
    g = world
    // Tak samo jak w hub.ts: rozgrzewka i pierwszy takt, zanim ktokolwiek może wejść
    g.game.time = g.now
    g.game.warm()
    crowd = new Crowd(g)
    play(g, crowd, 1)
    console.log(`\nStart serwera z bazy:     ${(performance.now() - from).toFixed(0)} ms, zanim otworzą się drzwi`)
    // Po restarcie wszyscy łączą się naraz, a potem dochodzi 200 nowych na minutę
    const back = play(g, crowd, 10 * HZ, tick => {
      if (tick < 40) for (let i = tick; i < PLAYERS / 2; i += 40) g.game.welcome(crowd.enter(i).p)
    })
    console.log(`Powrót ${PLAYERS / 2} graczy w 4 s:   ${describe(back.ticks)}`)
    const fresh = play(g, crowd, 60 * HZ, tick => {
      if (tick % 3 === 0) g.game.welcome(crowd.enter(PLAYERS + tick).p)
    })
    console.log(`200 nowych w minutę:      ${describe(fresh.ticks)}`)
    store.close()
  } finally {
    rmSync(dir, {recursive: true, force: true, maxRetries: 5, retryDelay: 200})
  }
}

if (import.meta.main) await main()

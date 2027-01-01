/**
 * Test obciążenia prawdziwymi klientami Socket.IO: node scripts/obciazenie.ts [ilu graczy] [pociągów] [sekund] [--produkcja]
 * `--produkcja` daje serwerowi tyle pamięci, ile ma w deploy/Dockerfile.
 * Sam stawia świat w katalogu tymczasowym, uruchamia serwer w osobnym procesie i rozkłada graczy na kilka procesów,
 * żeby mierzyć serwer, a nie klientów. Każdy gracz chodzi, dostaje swoją okolicę i co sekundę o coś pyta.
 */
import {type ChildProcess, fork, spawn} from 'node:child_process'
import {mkdtempSync, readFileSync, rmSync} from 'node:fs'
import {createServer} from 'node:net'
import {cpus, tmpdir} from 'node:os'
import {join} from 'node:path'
import {monitorEventLoopDelay} from 'node:perf_hooks'
import {fileURLToPath} from 'node:url'
import {io} from 'socket.io-client'
import * as parser from 'socket.io-msgpack-parser'
import type {Load} from '../src/server/hub.ts'
import {readWire} from '../src/shared/wire.ts'

const SELF = fileURLToPath(import.meta.url)
const PER_PROCESS = 100

interface Report {
  joined: number
  lost: number
  refused: number
  /** Najdłuższe zacięcie samego procesu z graczami: gdy jest duże, wynik mówi o teście, a nie o serwerze */
  lag: number
  bytes: number
  motion: number
  delays: number[]
}

const sleep = (ms: number): Promise<void> => new Promise(done => setTimeout(done, ms))

// --- Proces z graczami ---

async function players(address: string, first: number, count: number, seconds: number): Promise<void> {
  const report: Report = {joined: 0, lost: 0, refused: 0, lag: 0, bytes: 0, motion: 0, delays: []}
  let measuring = false
  const stops: (() => void)[] = []
  for (let i = 0; i < count; i++) {
    const n = first + i
    const socket = io(address, {transports: ['websocket'], parser, reconnectionDelay: 500, forceNew: true})
    const me = {x: 0, y: 0, a: n * 1.7, town: 0}
    socket.on('connect', () => {
      socket.io.engine.on('data', (data: string | ArrayBuffer | Buffer) => {
        if (measuring) report.bytes += typeof data === 'string' ? data.length : data.byteLength
      })
      socket.emit('wejdz', `obciazenie-klucz-gracza-${n}`, {name: `Bot ${n}`, look: {}, country: 'pl'})
    })
    socket.on('witaj', (w: {me: {x: number; y: number}}) => {
      report.joined++
      me.x = w.me.x
      me.y = w.me.y
      const walk = setInterval(() => {
        if (Math.random() < 0.05) me.a += (Math.random() - 0.5) * 3
        me.x += Math.cos(me.a) * 0.42
        me.y += Math.sin(me.a) * 0.42
        socket.volatile.emit('idz', me.x, me.y, false)
      }, 100)
      const ask = setInterval(() => {
        if (!measuring || !me.town) return
        const from = performance.now()
        socket.emit('zrob', {t: 'miasto', town: me.town}, () => report.delays.push(performance.now() - from))
      }, 1000)
      stops.push(() => (clearInterval(walk), clearInterval(ask)))
    })
    const ja = (patch: {x?: number; y?: number}): void => {
      if (patch.x === undefined || patch.y === undefined) return
      // Serwer nie wpuścił w wodę albo w skałę: zawracamy
      me.x = patch.x
      me.y = patch.y
      me.a += 2.2
    }
    socket.on('takt', (motion: Uint8Array | null, packs: Buffer[]) => {
      if (motion && measuring) report.motion += readWire(motion).players.length
      for (const pack of packs) {
        for (const [name, first] of JSON.parse(pack.toString()) as [string, never][]) {
          if (name === 'ja') ja(first)
          else if (name === 'miasta') me.town ||= (first as {id: number}[])[0]?.id ?? 0
        }
      }
    })
    socket.on('disconnect', () => report.lost++)
    stops.push(() => void socket.close())
    socket.on('connect_error', () => report.refused++)
    await sleep(30)
  }
  process.send!('gotowe')
  process.on('message', async () => {
    measuring = true
    const loop = monitorEventLoopDelay({resolution: 10})
    loop.enable()
    await sleep(seconds * 1000)
    measuring = false
    report.lag = loop.percentile(99) / 1e6
    process.send!(structuredClone(report))
    for (const stop of stops) stop()
    process.disconnect()
  })
}

// --- Świat z ruchem na torach ---

async function prepare(file: string, trains: number): Promise<void> {
  const {LINE, TestGame, layLine} = await import('../tests/pomoc.ts')
  const {Store} = await import('../src/server/store.ts')
  const {VEHICLE_LIST} = await import('../src/shared/catalog/vehicles.ts')
  const store = new Store(file)
  const g = new TestGame(store, 2026)
  const {world} = g
  g.now = Date.now()
  const fast = VEHICLE_LIST.filter(v => v.class === 'zespol' && v.traction !== 'elektryczny' && v.traction !== 'reczny')
  const p = g.join('kolejarz')
  const home = world.towns.get(world.spawnTown!)!
  // Po dwa pociągi na linii z mijanką i semaforami: na jednym torze setki pociągów stałyby w korku
  const lines = Math.ceil(trains / 2)
  const across = Math.max(1, Math.round(Math.sqrt((lines * 3) / LINE)))
  for (let i = 0; i < lines; i++) {
    const [col, row] = [(i % across) - across / 2, Math.floor(i / across) - lines / across / 2]
    const types = [i * 2, i * 2 + 1].slice(0, trains - i * 2).map(n => fast[n % fast.length]!.id)
    layLine(g, p.id, home.id, Math.round(home.x + col * (LINE + 4)), Math.round(home.y + row * 3), types)
  }
  world.save()
  store.close()
}

const percentile = (sorted: number[], p: number): number => sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * p))] ?? 0

const freePort = (): Promise<number> =>
  new Promise((done, fail) => {
    const s = createServer()
    s.once('error', fail)
    s.listen(0, () => {
      const {port} = s.address() as {port: number}
      s.close(() => done(port))
    })
  })

async function main(): Promise<void> {
  const PRODUKCJA = process.argv.includes('--produkcja')
  const [count = 300, trains = 300, seconds = 20] = process.argv
    .slice(2)
    .filter(a => !a.startsWith('--'))
    .map(Number)
  const dir = mkdtempSync(join(tmpdir(), 'wykolejka-obciazenie-'))
  const file = join(dir, 'swiat.db')
  const port = await freePort()
  const address = `http://localhost:${port}`
  const children: ChildProcess[] = []
  try {
    console.log(`Świat: ${trains} pociągów. Gracze: ${count}. Pomiar: ${seconds} s.`)
    await prepare(file, trains)
    const flagi = PRODUKCJA ? readFileSync(new URL('../deploy/Dockerfile', import.meta.url), 'utf8').match(/--max-[\w-]+=\d+/g)! : []
    const server = spawn(process.execPath, [...flagi, fileURLToPath(new URL('../src/server/index.ts', import.meta.url))], {
      env: {...process.env, SERVER_PORT: String(port), DANE: file},
      stdio: ['ignore', 'pipe', 'inherit']
    })
    children.push(server)
    await new Promise<void>((done, fail) => {
      server.stdout!.once('data', text => (console.log(String(text).trim()), done()))
      server.once('exit', code => fail(new Error(`Serwer padł: ${code}`)))
    })
    server.once('exit', (code, signal) => console.log(`Serwer skończył pracę: ${code} ${signal}`))
    if (process.env.PODGLAD)
      setInterval(
        () =>
          fetch(`${address}/api/stan`)
            .then(r => r.text())
            .then(console.log, e => console.log(String(e.cause ?? e).slice(0, 80))),
        2000
      ).unref()
    const groups: ChildProcess[] = []
    for (let first = 0; first < count; first += PER_PROCESS)
      groups.push(fork(SELF, ['gracze', address, String(first), String(Math.min(PER_PROCESS, count - first)), String(seconds)]))
    children.push(...groups)
    const answers = <T>(want: (message: unknown) => message is T): Promise<T[]> =>
      Promise.all(
        groups.map(
          c =>
            new Promise<T>((done, fail) => {
              c.on('message', m => want(m) && done(m))
              c.once('exit', code => code && fail(new Error(`Gracze padli: ${code}`)))
            })
        )
      )
    await answers((m): m is string => m === 'gotowe')
    // Chwila, żeby tłum się ustabilizował po wejściu
    await sleep(4000)
    // Zapchany serwer potrafi nie odebrać nowego połączenia, a właśnie wtedy jego wynik jest najciekawszy
    const load = async (proby = 40): Promise<Load> => {
      try {
        return (await (await fetch(`${address}/api/stan?od-nowa`)).json()) as Load
      } catch (error) {
        if (!proby) throw error
        await sleep(250)
        return load(proby - 1)
      }
    }
    await load()
    const results = answers((m): m is Report => typeof m === 'object' && m !== null && 'delays' in m)
    for (const c of groups) c.send('start')
    const reports = await results
    const end = await load()
    const sum = (pick: (r: Report) => number): number => reports.reduce((a, r) => a + pick(r), 0)
    const delays = reports.flatMap(r => r.delays).sort((a, b) => a - b)
    const joined = sum(r => r.joined)
    console.log(`Weszło ${joined} z ${count}, zerwanych połączeń ${sum(r => r.lost)}, ponowionych prób ${sum(r => r.refused)}`)
    console.log(
      `Takt serwera (limit 100 ms): średnio ${end.step.toFixed(1)} ms, 99% poniżej ${end.p99.toFixed(1)} ms, najgorszy ${end.worst.toFixed(1)} ms`
    )
    console.log(
      `Zapis do bazy: ostatnio ${end.save.toFixed(1)} ms. Zacięcia pętli serwera: 99% poniżej ${end.lag.toFixed(1)} ms. Procesor serwera: ${Math.round(end.cpu * 100)}% jednego rdzenia, pamięć ${Math.round(end.memory)} MB, w tym sterta ${end.heap} z ${end.heapLimit} MB`
    )
    console.log(
      `Zajęty czas: wątek gry ${Math.round(end.gra * 100)}%, wątek sieci ${Math.round(end.siec * 100)}%, ruch co ${end.pace} takt`
    )
    console.log(
      `Odpowiedź na pytanie gracza: mediana ${percentile(delays, 0.5).toFixed(1)} ms, 95% ${percentile(delays, 0.95).toFixed(1)} ms, 99% ${percentile(delays, 0.99).toFixed(1)} ms`
    )
    console.log(
      `Dane do jednego gracza: ${(sum(r => r.bytes) / joined / seconds / 1024).toFixed(1)} KB/s, kroków innych ludzi na sekundę: ${Math.round(sum(r => r.motion) / joined / seconds)}`
    )
    console.log(
      `Komputer: ${cpus()[0]!.model.trim()}, serwer i ${groups.length} procesów z graczami na tej samej maszynie; zacięcia graczy do ${Math.max(...reports.map(r => r.lag)).toFixed(0)} ms`
    )
  } finally {
    await Promise.all(
      children.map(c => {
        if (c.exitCode !== null) return undefined
        const gone = new Promise(done => c.once('exit', done))
        c.kill()
        return gone
      })
    )
    rmSync(dir, {recursive: true, force: true, maxRetries: 5, retryDelay: 200})
  }
}

if (process.argv[2] === 'gracze') await players(process.argv[3]!, Number(process.argv[4]), Number(process.argv[5]), Number(process.argv[6]))
else await main()

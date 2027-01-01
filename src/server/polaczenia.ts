import {Agent, createServer, request} from 'node:http'
import {parentPort, workerData} from 'node:worker_threads'
import {Server, type Socket} from 'socket.io'
import * as parser from 'socket.io-msgpack-parser'
import {chunkKey, chunkOf, inChunks} from '../shared/geo.ts'
import {isLang, type LangId, SOURCE} from '../shared/i18n/jezyki.ts'
import {type ClientEvents, type PackedChunk, type SocketEvents, VIEW, type Welcome, type Zajawka} from '../shared/protocol.ts'
import {joinWire} from '../shared/wire.ts'
import {ktoPyta} from './analityka/czysto.ts'
import {type Kto, type Powod, ROZLACZENIA} from './analityka/wpisy.ts'
import {Rozpakowanie} from './paczka.ts'
import {raw} from './raw.ts'

/**
 * Osobny wątek sieci. Tysiąc graczy to tysiąc zapisów do gniazd w każdym takcie i dziesięć tysięcy wiadomości na sekundę
 * w drugą stronę. Tutaj nie zabierają czasu grze: ona oddaje raz na takt jedną paczkę i dostaje wiadomości hurtem.
 *
 * Wątek nic nie wie o zasadach gry. Zna numery połączeń, pilnuje wersji i limitów, a graczami zajmuje się hub.ts.
 */
export interface Siec {
  port: number
  host?: string | undefined
  /** Port gry na tym samym komputerze: tam idą zwykłe pytania HTTP o stronę, sklep i obrazki */
  strona: number
  wersja: string
  /** Co usłyszy karta ze starą wersją, w swoim języku */
  zajawki: Readonly<Record<LangId, Zajawka>>
  /** Ile paczek z ruchem ten wątek już rozesłał */
  rozeslane: Int32Array<SharedArrayBuffer>
}

export type Wiadomosc = keyof ClientEvents
/**
 * Od graczy do gry. Pytanie, na które ktoś czeka, ma numer, a reszta zero. `koniec` znaczy, że połączenia już nie ma,
 * i mówi dlaczego, a `skad` przychodzi raz, na początku, i służy tylko statystykom.
 */
export type DoGry =
  | [nr: number, co: Wiadomosc, args: unknown[], pytanie: number]
  | [nr: number, co: 'koniec', args: [Powod], pytanie: 0]
  | [nr: number, co: 'skad', args: [Kto], pytanie: 0]
/** Z gry do graczy, w tej kolejności, w jakiej ma dojść */
export type DoSieci =
  | ['takt', Uint8Array]
  | ['kawalki', Uint8Array]
  | ['witaj', nr: number, Welcome]
  | ['odpowiedz', nr: number, pytanie: number, wynik: unknown]
  | ['zdarzenia', nr: number, json: string]
  | ['rozlacz', nr: number]
  /** Gra zaraz się wyłączy po nową wersję. Po tylu milisekundach wątek melduje, że wiadomość miała czas dojść. */
  | ['aktualizacja', ms: number]

const ZNANE: ReadonlySet<string> = new Set<Wiadomosc>(['wejdz', 'idz', 'jedz', 'kieruj', 'trab', 'zrob', 'kto', 'mapa', 'profil', 'napisz'])
/** Kroki mogą chwilę poczekać na inne, bo gra i tak zajrzy do nich dopiero w następnym takcie */
const CIERPLIWE: ReadonlySet<string> = new Set<Wiadomosc>(['idz', 'kieruj', 'jedz'])
const CZEKAJA_MS = 10
/** Najwięcej argumentów, ile ma którakolwiek wiadomość */
const ARGUMENTOW = 4

/** Tyle wiadomości na sekundę wolno wysłać; zwykła gra zużywa kilkanaście */
const RATE = 60
const BURST = 180

const {port, host, strona, wersja, zajawki, rozeslane} = workerData as Siec
const gra = parentPort!

// --- Strona i wszystko, co nie jest grą ---

const agent = new Agent()
const http = createServer((req, res) => {
  const {connection: _, ...headers} = req.headers
  // Bez nginx przed nami gra widziałaby tylko ten komputer, a nie gościa
  headers['x-real-ip'] ??= req.socket.remoteAddress
  const dalej = request({host: '127.0.0.1', port: strona, agent, method: req.method, path: req.url, headers}, odp => {
    const {connection: _, 'keep-alive': __, ...reszta} = odp.headers
    res.writeHead(odp.statusCode!, reszta)
    odp.pipe(res)
  })
  dalej.on('error', () => (res.headersSent ? res.destroy() : res.writeHead(502).end()))
  res.on('close', () => res.writableFinished || dalej.destroy())
  req.pipe(dalej)
})

// --- Od graczy do gry ---

const io = new Server<ClientEvents, SocketEvents>(http, {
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

interface Polaczenie {
  socket: Socket<ClientEvents, SocketEvents>
  /** Pokój, w którym jest: wszyscy z jednego kawałka widzą to samo, więc dostają tę samą paczkę */
  srodek?: number
  pytania: Map<number, (wynik: unknown) => void>
}
const polaczenia = new Map<number, Polaczenie>()
let ostatnie = 0
let pytan = 0

let czekaja: DoGry[] = []
let kiedy: NodeJS.Timeout | NodeJS.Immediate | null = null
let pilne = false

function oddaj(): void {
  kiedy = null
  pilne = false
  gra.postMessage(czekaja)
  czekaja = []
}

function doGry(wiadomosc: DoGry): void {
  czekaja.push(wiadomosc)
  if (pilne) return
  pilne = !CIERPLIWE.has(wiadomosc[1])
  if (pilne) {
    if (kiedy) clearTimeout(kiedy as NodeJS.Timeout)
    kiedy = setImmediate(oddaj)
  } else kiedy ??= setTimeout(oddaj, CZEKAJA_MS)
}

io.on('connection', socket => {
  const {auth} = socket.handshake
  if (wersja && auth.wersja !== wersja) {
    socket.emit('nowa-wersja', zajawki[isLang(auth.jezyk) ? auth.jezyk : SOURCE])
    socket.disconnect()
    return
  }
  const nr = ++ostatnie
  const pytania: Polaczenie['pytania'] = new Map()
  polaczenia.set(nr, {socket, pytania})
  const {headers, address} = socket.handshake
  doGry([nr, 'skad', [ktoPyta({...headers, 'x-real-ip': headers['x-real-ip'] ?? address})], 0])
  let tokens = BURST
  let at = Date.now()
  socket.onAny((co: string, ...args: unknown[]) => {
    const now = Date.now()
    tokens = Math.min(BURST, tokens + ((now - at) / 1000) * RATE)
    at = now
    // Nadmiar przepada po cichu, bo błąd w odpowiedzi tylko dołożyłby pracy
    if (tokens < 1 || !ZNANE.has(co)) return
    tokens--
    // Kto czeka na odpowiedź, tego funkcja jest na końcu; między wątkami funkcji przekazać się nie da
    const done = typeof args.at(-1) === 'function' ? (args.pop() as (wynik: unknown) => void) : null
    if (done) pytania.set(++pytan, done)
    doGry([nr, co as Wiadomosc, args.slice(0, ARGUMENTOW), done ? pytan : 0])
  })
  socket.on('disconnect', powod => {
    polaczenia.delete(nr)
    doGry([nr, 'koniec', [ROZLACZENIA[powod] ?? 'inny'], 0])
  })
})

// --- Z gry do graczy ---

const room = (srodek: number): string => `k${srodek}`

const okolice = new Map<number, number[]>()
/** Kawałki, które widać z tego środka */
function okolica(srodek: number): number[] {
  let list = okolice.get(srodek)
  if (!list) {
    list = []
    const {x: cx, y: cy} = chunkOf(srodek)
    for (let x = cx - VIEW; x <= cx + VIEW; x++) for (let y = cy - VIEW; y <= cy + VIEW; y++) if (inChunks(x, y)) list.push(chunkKey(x, y))
    okolice.set(srodek, list)
  }
  return list
}

/** Kto wszedł w nowy teren, dostaje kilka kawałków naraz. Ten sam kawałek jest w paczce raz, choćby szedł do stu osób. */
function kawalki(p: Rozpakowanie): void {
  const opisy = p.spis(() => p.spis(() => p.bajty()) as unknown as PackedChunk)
  p.spis(() => {
    const [nr, srodek] = [p.liczba(), p.liczba()]
    const list = p.spis(() => opisy[p.liczba()]!)
    polaczenia.get(nr)?.socket.emit('kawalki', list, srodek)
  })
}

/** Jedna paczka na takt dla wszystkich, którzy stoją w tym samym kawałku mapy */
function takt(p: Rozpakowanie): void {
  const time = p.czas()
  p.spis(() => {
    const [nr, srodek] = [p.liczba(), p.liczba()]
    const kto = polaczenia.get(nr)
    if (!kto) return
    if (kto.srodek !== undefined) void kto.socket.leave(room(kto.srodek))
    void kto.socket.join(room(srodek))
    kto.srodek = srodek
  })
  const wspolne = p.bajty()
  const ruch = new Map(p.spis(() => [p.liczba(), p.bajty()!] as const))
  const zdarzenia = new Map(p.spis(() => [p.liczba(), p.bajty()!] as const))
  // To, co tylko dla jednej osoby, idzie przed tym, co widzi cała okolica
  p.spis(() => {
    const [nr, motion, events] = [p.liczba(), p.bajty(), p.bajty()]
    polaczenia.get(nr)?.socket.emit('takt', motion, events ? [events] : [])
  })
  const srodki = new Set<number>()
  for (const {srodek} of polaczenia.values()) if (srodek !== undefined) srodki.add(srodek)
  for (const srodek of srodki) {
    const parts: Uint8Array[] = []
    const events = wspolne ? [wspolne] : []
    for (const key of okolica(srodek)) {
      const part = ruch.get(key)
      if (part) parts.push(part)
      const e = zdarzenia.get(key)
      if (e) events.push(e)
    }
    if (!parts.length && !events.length) continue
    const to = io.to(room(srodek))
    // volatile: kto nie nadąża z odbiorem, dostaje świeży ruch zamiast kolejki starych. Zdarzeń zgubić nie wolno.
    ;(events.length ? to : to.volatile).emit('takt', parts.length ? raw(joinWire(time, parts)) : null, events)
  }
  Atomics.add(rozeslane, 0, 1)
}

/** Bajty przechodzą między wątkami jako zwykła tablica, a koder Socket.IO dobrze wysyła tylko Buffer */
function zBajtami(wynik: unknown): unknown {
  if (Array.isArray(wynik)) return wynik.map(zBajtami)
  if (wynik instanceof Uint8Array) return raw(wynik)
  // Zdjęcie z rozmowy leży o jeden poziom głębiej, w odpowiedzi na czynność
  const fotka = (wynik as {fotka?: unknown} | null | undefined)?.fotka
  return fotka instanceof Uint8Array ? {...(wynik as object), fotka: raw(fotka)} : wynik
}

gra.on('message', (w: DoSieci) => {
  if (w[0] === 'takt') return takt(new Rozpakowanie(w[1]))
  if (w[0] === 'kawalki') return kawalki(new Rozpakowanie(w[1]))
  if (w[0] === 'aktualizacja') {
    io.emit('aktualizacja')
    // Połączeń nie zamykamy sami: po zamknięciu przez serwer karta myśli, że grę otwarto gdzie indziej, i już nie wraca
    setTimeout(() => gra.postMessage({uprzedzeni: true}), w[1])
    return
  }
  const kto = polaczenia.get(w[1])
  if (!kto) return
  if (w[0] === 'witaj') kto.socket.emit('witaj', w[2])
  else if (w[0] === 'zdarzenia') kto.socket.emit('takt', null, [Buffer.from(w[2])])
  else if (w[0] === 'rozlacz') kto.socket.disconnect()
  else {
    kto.pytania.get(w[2])?.(zBajtami(w[3]))
    kto.pytania.delete(w[2])
  }
})

// Kolejka na tysiąc osób naraz, bo po restarcie serwera wszyscy wracają w tej samej sekundzie
http.listen({port, host, backlog: 2048}, () => gra.postMessage(http.address()))

import type {Dir} from './geo.ts'
import type {Motion} from './motion.ts'
import type {MapaPasow} from './pasy.ts'
import {CHUNK_LAYERS, type ChunkInfo, type PackedChunk} from './protocol.ts'
import {rozwin, Szlak, zwin} from './szlak.ts'

/**
 * Ruch w okolicy gracza, w bajtach. Serwer raz na takt pisze dla każdego kawałka jeden bufor, a potem skleja klientowi
 * te, które on widzi, więc zapis musi dać się łączyć zwykłym dopisaniem: rekord za rekordem, bez liczników na początku.
 */
const PLAYER = 1
const TRAIN = 2
const AUTO = 3
const STATEK = 4
const AUTOBUS = 5
const POSITION = 64
const DISTANCE = 1000
const SPEED = 500
const ANGLE = 10_000

export interface PlayerStep {
  id: number
  x: number
  y: number
  run: boolean
}

export interface AutoStep {
  id: number
  x: number
  y: number
  /** -π..π */
  angle: number
  v: number
}

export interface TrainStep {
  id: number
  motion: Motion
}

export class WireWriter {
  #bytes = new Uint8Array(256)
  #view = new DataView(this.#bytes.buffer)
  #at = 0

  get size(): number {
    return this.#at
  }

  #room(n: number): void {
    if (this.#at + n <= this.#bytes.length) return
    const next = new Uint8Array(Math.max(this.#bytes.length * 2, this.#at + n))
    next.set(this.#bytes)
    this.#bytes = next
    this.#view = new DataView(next.buffer)
  }

  player(p: PlayerStep): void {
    this.#room(14)
    const v = this.#view
    v.setUint8(this.#at, PLAYER)
    v.setUint32(this.#at + 1, p.id)
    v.setInt32(this.#at + 5, Math.round(p.x * POSITION))
    v.setInt32(this.#at + 9, Math.round(p.y * POSITION))
    v.setUint8(this.#at + 13, p.run ? 1 : 0)
    this.#at += 14
  }

  auto(a: AutoStep): void {
    this.#wheels(AUTO, a)
  }

  statek(s: AutoStep): void {
    this.#wheels(STATEK, s)
  }

  #wheels(kind: number, a: AutoStep): void {
    this.#room(17)
    const v = this.#view
    v.setUint8(this.#at, kind)
    v.setUint32(this.#at + 1, a.id)
    v.setInt32(this.#at + 5, Math.round(a.x * POSITION))
    v.setInt32(this.#at + 9, Math.round(a.y * POSITION))
    v.setInt16(this.#at + 13, Math.round(Math.atan2(Math.sin(a.angle), Math.cos(a.angle)) * ANGLE))
    v.setInt16(this.#at + 15, Math.round(a.v * SPEED))
    this.#at += 17
  }

  /** Autobus zamiast kierunków podaje styki pasów, po których jedzie */
  #autobus(id: number, m: Motion, szlak: Szlak): void {
    const droga = zwin(szlak.odc)
    this.#room(19 + droga.length)
    const v = this.#view
    const at = this.#at
    v.setUint8(at, AUTOBUS)
    v.setUint32(at + 1, id)
    v.setUint16(at + 5, droga.length)
    v.setUint16(at + 7, m.seg)
    v.setUint16(at + 9, Math.min(65535, Math.round(m.d * DISTANCE)))
    v.setUint16(at + 11, Math.round(m.v * SPEED))
    v.setUint16(at + 13, Math.round(m.target * SPEED))
    v.setUint16(at + 15, Math.min(65535, Math.round(m.acc * SPEED)))
    v.setUint16(at + 17, Math.min(65535, Math.round(m.brake * SPEED)))
    this.#bytes.set(droga, at + 19)
    this.#at = at + 19 + droga.length
  }

  train(id: number, m: Motion): void {
    if (m.szlak) return this.#autobus(id, m, m.szlak)
    const n = m.dirs.length
    const packed = Math.ceil(n / 2)
    this.#room(23 + packed)
    const v = this.#view
    let at = this.#at
    v.setUint8(at, TRAIN)
    v.setUint32(at + 1, id)
    v.setInt16(at + 5, m.x)
    v.setInt16(at + 7, m.y)
    v.setUint16(at + 9, m.seg)
    v.setUint16(at + 11, Math.round(m.d * DISTANCE))
    v.setUint16(at + 13, Math.round(m.v * SPEED))
    v.setUint16(at + 15, Math.round(m.target * SPEED))
    v.setUint16(at + 17, Math.min(65535, Math.round(m.acc * SPEED)))
    v.setUint16(at + 19, Math.min(65535, Math.round(m.brake * SPEED)))
    v.setUint16(at + 21, n)
    at += 23
    for (let i = 0; i < n; i += 2) v.setUint8(at++, m.dirs[i]! | ((m.dirs[i + 1] ?? 0) << 4))
    this.#at = at
  }

  /** Kopia zapisanych bajtów; pisak zaczyna od nowa */
  take(): Uint8Array {
    const out = this.#bytes.slice(0, this.#at)
    this.#at = 0
    return out
  }
}

export interface Steps {
  /** Czas serwera, w którym zapisano ruch */
  time: number
  players: PlayerStep[]
  trains: TrainStep[]
  autos: AutoStep[]
  statki: AutoStep[]
}

/** Skleja bufory kawałków w jedną wiadomość z czasem serwera na początku */
export function joinWire(time: number, parts: readonly Uint8Array[]): Uint8Array {
  let size = 8
  for (const p of parts) size += p.length
  const out = new Uint8Array(size)
  new DataView(out.buffer).setFloat64(0, time)
  let at = 8
  for (const p of parts) {
    out.set(p, at)
    at += p.length
  }
  return out
}

/** Ile bajtów zajmuje rekord zaczynający się w `at`. Autobus i pociąg mają długość zależną od drogi, reszta stałą */
function dlugosc(v: DataView, at: number): number {
  const kind = v.getUint8(at)
  if (kind === PLAYER) return 14
  if (kind === AUTO || kind === STATEK) return 17
  if (kind === AUTOBUS) return 19 + v.getUint16(at + 5)
  if (kind === TRAIN) return 23 + Math.ceil(v.getUint16(at + 21) / 2)
  throw new Error(`Nieznany rekord ruchu: ${kind}`)
}

/** Ten sam ruch bez ludzi, których odbiorca nie zna */
export function bezObcych(part: Uint8Array, znany: (id: number) => boolean): Uint8Array {
  const v = new DataView(part.buffer, part.byteOffset, part.length)
  const out = new Uint8Array(part.length)
  let n = 0
  for (let at = 0; at < part.length;) {
    const kind = v.getUint8(at)
    const size = dlugosc(v, at)
    if (kind !== PLAYER || znany(v.getUint32(at + 1))) {
      out.set(part.subarray(at, at + size), n)
      n += size
    }
    at += size
  }
  return out.subarray(0, n)
}

/** Bajty z sieci: Node dostaje je jako Buffer, a przeglądarka jako goły ArrayBuffer */
export const bytes = (data: Uint8Array | ArrayBuffer): Uint8Array => (data instanceof ArrayBuffer ? new Uint8Array(data) : data)

const TEXT = new TextDecoder()
export function openChunk([info, ...layers]: PackedChunk): ChunkInfo {
  const chunk = JSON.parse(TEXT.decode(bytes(info))) as ChunkInfo
  CHUNK_LAYERS.forEach((name, i) => (chunk[name] = layers[i] ?? null))
  return chunk
}

/** `mapa` to pasy, po których jeżdżą autobusy; bez niej ich droga wychodzi z samych styków */
export function readWire(raw: Uint8Array | ArrayBuffer, mapa: Pick<MapaPasow, 'na'> | null = null): Steps {
  const data = bytes(raw)
  const v = new DataView(data.buffer, data.byteOffset, data.byteLength)
  const out: Steps = {time: v.getFloat64(0), players: [], trains: [], autos: [], statki: []}
  let at = 8
  while (at < data.length) {
    const kind = v.getUint8(at)
    const id = v.getUint32(at + 1)
    if (kind === PLAYER) {
      out.players.push({id, x: v.getInt32(at + 5) / POSITION, y: v.getInt32(at + 9) / POSITION, run: v.getUint8(at + 13) === 1})
      at += 14
      continue
    }
    if (kind === AUTO || kind === STATEK) {
      ;(kind === AUTO ? out.autos : out.statki).push({
        id,
        x: v.getInt32(at + 5) / POSITION,
        y: v.getInt32(at + 9) / POSITION,
        angle: v.getInt16(at + 13) / ANGLE,
        v: v.getInt16(at + 15) / SPEED
      })
      at += 17
      continue
    }
    if (kind === AUTOBUS) {
      const n = v.getUint16(at + 5)
      const odc = rozwin(data.subarray(at + 19, at + 19 + n), mapa)
      const start = odc[0]?.linia.p
      if (start)
        out.trains.push({
          id,
          motion: {
            x: Math.floor(start[0]!),
            y: Math.floor(start[1]!),
            dirs: [],
            seg: v.getUint16(at + 7),
            d: v.getUint16(at + 9) / DISTANCE,
            v: v.getUint16(at + 11) / SPEED,
            target: v.getUint16(at + 13) / SPEED,
            acc: v.getUint16(at + 15) / SPEED,
            brake: v.getUint16(at + 17) / SPEED,
            szlak: new Szlak(odc)
          }
        })
      at += 19 + n
      continue
    }
    if (kind !== TRAIN) throw new Error(`Nieznany rekord ruchu: ${kind}`)
    const n = v.getUint16(at + 21)
    const dirs: Dir[] = []
    for (let i = 0; i < n; i++) dirs.push(((v.getUint8(at + 23 + (i >> 1)) >> (i & 1 ? 4 : 0)) & 7) as Dir)
    out.trains.push({
      id,
      motion: {
        x: v.getInt16(at + 5),
        y: v.getInt16(at + 7),
        dirs,
        seg: v.getUint16(at + 9),
        d: v.getUint16(at + 11) / DISTANCE,
        v: v.getUint16(at + 13) / SPEED,
        target: v.getUint16(at + 15) / SPEED,
        acc: v.getUint16(at + 17) / SPEED,
        brake: v.getUint16(at + 19) / SPEED
      }
    })
    at += 23 + Math.ceil(n / 2)
  }
  return out
}

import {createHmac, randomBytes} from 'node:crypto'
import type {IncomingMessage} from 'node:http'
import {isIPv6} from 'node:net'
import {KLUCZE} from '../klucze.ts'

/** Tylu różnych pamięta, zanim zacznie sprzątać */
const MANY = 5000

/** Ile razy wolno coś zrobić w danym czasie. Trzyma same chwile w pamięci, więc po restarcie wszyscy zaczynają od zera. */
export class Hamulec {
  readonly #limit: number
  readonly #window: number
  readonly #seen = new Map<string, number[]>()

  constructor(limit: number, windowMs: number) {
    this.#limit = limit
    this.#window = windowMs
  }

  /** Czy zostało coś z limitu; samo pytanie nic nie zużywa */
  wolno(who: string, now = Date.now()): boolean {
    return this.#fresh(who, now).length < this.#limit
  }

  /** Zużywa jedną próbę. False znaczy, że limit już się skończył. */
  bierz(who: string, now = Date.now()): boolean {
    const list = this.#fresh(who, now)
    if (list.length >= this.#limit) return false
    list.push(now)
    this.#seen.set(who, list)
    if (this.#seen.size > MANY) for (const key of this.#seen.keys()) if (!this.#fresh(key, now).length) this.#seen.delete(key)
    return true
  }

  #fresh(who: string, now: number): number[] {
    return (this.#seen.get(who) ?? []).filter(at => at > now - this.#window)
  }
}

/** Po takim spokoju pomyłki się zapominają */
const ZAPOMINA_MS = 24 * 60 * 60_000

/**
 * Rosnące czekanie po pomyłkach: pierwsze uchodzą na sucho, a każda następna podwaja przerwę, aż do najdłuższej. Nikogo nie
 * blokuje na stałe, bo wtedy cudzy adres wystarczyłby, żeby komuś zamknąć konto.
 */
export class Zwloka {
  readonly #free: number
  readonly #first: number
  readonly #longest: number
  readonly #seen = new Map<string, {n: number; at: number; until: number}>()

  constructor(free: number, firstMs: number, longestMs: number) {
    this.#free = free
    this.#first = firstMs
    this.#longest = longestMs
  }

  /** Ile milisekund trzeba jeszcze poczekać; zero, gdy wolno próbować */
  ile(who: string, now = Date.now()): number {
    return Math.max(0, (this.#seen.get(who)?.until ?? 0) - now)
  }

  /** Liczy próbę z góry jako pomyłkę. Inaczej sto pytań naraz przeszłoby, zanim wróci pierwsza odpowiedź. */
  bierz(who: string, now = Date.now()): void {
    const old = this.#seen.get(who)
    const n = old && now - old.at < ZAPOMINA_MS ? old.n + 1 : 1
    const wait = n < this.#free ? 0 : Math.min(this.#longest, this.#first * 2 ** (n - this.#free))
    this.#seen.set(who, {n, at: now, until: now + wait})
    if (this.#seen.size > MANY) for (const [key, {at}] of this.#seen) if (now - at >= ZAPOMINA_MS) this.#seen.delete(key)
  }

  /** To jednak nie była pomyłka */
  zapomnij(who: string): void {
    this.#seen.delete(who)
  }
}

/**
 * Skąd przyszło pytanie. `x-real-ip` ustawia nginx przed nami i nadpisuje to, co wpisał gość; bez nginx jest sam adres.
 * Z IPv6 bierzemy sieć /64, bo tyle adresów dostaje jeden dom.
 */
export function skad(req: IncomingMessage): string {
  const ip = String(req.headers['x-real-ip'] ?? req.socket.remoteAddress ?? '').slice(0, 64)
  if (!isIPv6(ip)) return ip
  const [head = '', tail] = ip.split('::')
  const front = head ? head.split(':') : []
  const back = tail ? tail.split(':') : []
  const zeros = tail === undefined ? [] : Array<string>(Math.max(0, 8 - front.length - back.length)).fill('0')
  return [...front, ...zeros, ...back].slice(0, 4).join(':')
}

// Sekret z otoczenia, a nie z bazy: czterech miliardów adresów nie trudno sprawdzić, więc sam skrót nikogo by nie ukrył
const SALT = KLUCZE.stripeWebhook ?? randomBytes(32)
/** Do zapisania w bazie, ten sam także po restarcie */
export const skrot = (text: string): string => createHmac('sha256', SALT).update(text).digest('hex').slice(0, 16)
export const skrotMiejsca = (req: IncomingMessage): string => skrot(`miejsce ${skad(req)}`)

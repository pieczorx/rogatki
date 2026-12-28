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

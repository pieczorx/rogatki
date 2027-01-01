import {createHmac, randomUUID, timingSafeEqual} from 'node:crypto'
import {KLUCZE} from './klucze.ts'

/** Wersja API, dla której sprawdzono pola poniżej; bez niej Stripe bierze domyślną z konta */
const VERSION = '2026-12-16.endive'
const TIMEOUT_MS = 12_000
/** O tyle może się różnić chwila podpisu; każde ponowienie Stripe podpisuje od nowa */
const TOLERANCE_S = 300

export type Params = Record<string, string | number | boolean | undefined>

export class StripeError extends Error {
  readonly code: string
  constructor(code: string, message: string) {
    super(message)
    this.code = code
  }
}

/** Pole z odpowiedzi albo zdarzenia Stripe, gdy naprawdę jest napisem */
export const napis = (v: unknown): string | null => (typeof v === 'string' && v ? v : null)
export type Thing = Record<string, unknown>
export const inside = (v: unknown): Thing => (typeof v === 'object' && v !== null ? (v as Thing) : {})
export const lista = (v: unknown): Thing[] => (Array.isArray(v) ? v.map(inside) : [])

/**
 * Zapytanie do API Stripe. `key` to klucz idempotencji: ten sam numer drugi raz nie zrobi drugiej sesji ani drugiego
 * zwrotu, więc po zerwanym połączeniu wolno po prostu zapytać jeszcze raz. Bez `params` (null) tylko czyta, a `'usun'` kończy
 * abonament od ręki.
 */
export async function stripe(
  path: string,
  params: Params | 'usun' | null = {},
  key: string = randomUUID()
): Promise<Record<string, unknown>> {
  // Zwroty czekają w kolejce także wtedy, gdy ktoś wyjął klucz; bez niego nie ma po co pytać
  if (!KLUCZE.stripe) throw new StripeError('brak-klucza', 'brak-klucza')
  const form = new URLSearchParams()
  const fields = params === 'usun' ? null : params
  for (const [name, value] of Object.entries(fields ?? {})) if (value !== undefined) form.set(name, String(value))
  const ask = (): Promise<Response> =>
    fetch(`${KLUCZE.stripeApi}/v1/${path}`, {
      method: fields ? 'POST' : params ? 'DELETE' : 'GET',
      headers: {authorization: `Bearer ${KLUCZE.stripe}`, 'stripe-version': VERSION, 'idempotency-key': key},
      ...(fields && {body: form}),
      redirect: 'error',
      signal: AbortSignal.timeout(TIMEOUT_MS)
    })
  let answer = await ask().catch(() => null)
  if (!answer || answer.status >= 500) answer = await ask()
  const data = (await answer.json().catch(() => ({}))) as Record<string, unknown>
  if (answer.ok) return data
  const error = (data.error ?? {}) as Record<string, unknown>
  throw new StripeError(napis(error.code) ?? napis(error.type) ?? String(answer.status), napis(error.message) ?? `Stripe: ${answer.status}`)
}

/**
 * Czy tę treść naprawdę podpisał Stripe. Liczy się dokładnie tyle bajtów, ile przyszło, dlatego przed odczytaniem JSON.
 * W nagłówku bywa kilka podpisów `v1`, gdy w panelu Stripe właśnie wymienia się sekret.
 */
export function podpisane(raw: Buffer, header: string | string[] | undefined, secret: string, now = Date.now()): boolean {
  if (typeof header !== 'string' || header.length > 4000) return false
  const parts = header.split(',').map(part => part.trim().split('=', 2) as [string, string | undefined])
  const at = parts.find(([name]) => name === 't')?.[1]
  if (!at || !/^\d{1,12}$/.test(at) || Math.abs(now / 1000 - Number(at)) > TOLERANCE_S) return false
  const good = createHmac('sha256', secret).update(`${at}.`).update(raw).digest()
  return parts.some(
    ([name, sign]) => name === 'v1' && !!sign && /^[0-9a-f]{64}$/.test(sign) && timingSafeEqual(Buffer.from(sign, 'hex'), good)
  )
}

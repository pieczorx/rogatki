import {createHash, createHmac, createPublicKey, type JsonWebKey, type KeyObject, randomBytes, verify} from 'node:crypto'
import {KLUCZE, ORIGIN} from './klucze.ts'
import type {Way} from './konta.ts'
import {POCZTA} from './poczta.ts'

/** Google i Facebook: dokąd wysłać gracza i co znaczy to, z czym wrócił. O kontach w grze nic tu nie wiadomo. */
export type Dostawca = 'google' | 'facebook'

const FB = 'v27.0'
// Atrapy tylko z tego komputera: podmieniony adres dostawcy to cudzy podpis pod każdym logowaniem
const atrapy = /^http:\/\/(localhost|127\.0\.0\.1):\d+$/.exec(process.env.ATRAPY ?? '')?.[0]

/** Testy podstawiają tu własne adresy */
export const ADRESY = {
  google: {
    dialog: atrapy ? `${atrapy}/google/auth` : 'https://accounts.google.com/o/oauth2/v2/auth',
    token: atrapy ? `${atrapy}/google/token` : 'https://oauth2.googleapis.com/token',
    klucze: atrapy ? `${atrapy}/google/certs` : 'https://www.googleapis.com/oauth2/v3/certs'
  },
  facebook: {
    dialog: atrapy ? `${atrapy}/facebook/dialog` : `https://www.facebook.com/${FB}/dialog/oauth`,
    token: atrapy ? `${atrapy}/facebook/token` : `https://graph.facebook.com/${FB}/oauth/access_token`,
    ja: atrapy ? `${atrapy}/facebook/me` : `https://graph.facebook.com/${FB}/me`
  }
}
if (atrapy) POCZTA.resend = `${atrapy}/resend/emails`

const WAIT_MS = 8000

export const los = (bytes = 24): string => randomBytes(bytes).toString('base64url')
const back = (who: Dostawca): string => `${ORIGIN}/api/konto/powrot/${who}`

/** To, co serwer pamięta między wyjściem do dostawcy a powrotem */
export interface Wyjscie {
  who: Dostawca
  nonce: string
  verifier: string
}

export const noweWyjscie = (who: Dostawca): Wyjscie => ({who, nonce: los(), verifier: los(48)})

export const wlaczony = (who: Dostawca): boolean =>
  who === 'google' ? !!(KLUCZE.googleId && KLUCZE.googleSecret) : !!(KLUCZE.facebookId && KLUCZE.facebookSecret)

export function adresWyjscia({who, nonce, verifier}: Wyjscie, state: string, lang: string): string {
  const ask: Record<string, string> =
    who === 'google'
      ? {
          client_id: KLUCZE.googleId!,
          scope: 'openid email',
          nonce,
          code_challenge: createHash('sha256').update(verifier).digest('base64url'),
          code_challenge_method: 'S256',
          // Na wspólnym komputerze samo wskoczenie na ostatnio używane konto to cudza postać
          prompt: 'select_account',
          hl: lang
        }
      : // Adresu e-mail nie bierzemy: Facebook nie mówi, czy jest potwierdzony, więc i tak do niczego by nie służył
        {client_id: KLUCZE.facebookId!, scope: 'public_profile'}
  return `${ADRESY[who].dialog}?${new URLSearchParams({...ask, redirect_uri: back(who), response_type: 'code', state})}`
}

/** Zamienia kod z powrotu na dowody, kto to jest. Rzuca, gdy cokolwiek się nie zgadza. */
export const ktoWrocil = (from: Wyjscie, code: string): Promise<Way[]> => (from.who === 'google' ? google(from, code) : facebook(code))

async function ask<T>(url: string, init: RequestInit = {}): Promise<T> {
  const answer = await fetch(url, {...init, signal: AbortSignal.timeout(WAIT_MS), redirect: 'error'})
  // Bez treści: bywa w niej kod albo token
  if (!answer.ok) throw new Error(`${new URL(url).host} odpowiada ${answer.status}`)
  return (await answer.json()) as T
}

// --- Google ---

async function google({nonce, verifier}: Wyjscie, code: string): Promise<Way[]> {
  const {id_token: token} = await ask<{id_token?: string}>(ADRESY.google.token, {
    method: 'POST',
    body: new URLSearchParams({
      client_id: KLUCZE.googleId!,
      client_secret: KLUCZE.googleSecret!,
      code,
      code_verifier: verifier,
      grant_type: 'authorization_code',
      redirect_uri: back('google')
    })
  })
  const who = await readToken(token ?? '', nonce)
  const ways: Way[] = [{kind: 'google', id: who.sub}]
  const mail = who.email?.toLowerCase()
  // Google ręczy za adres tylko wtedy, gdy samo prowadzi tę skrzynkę. Inny ktoś mógł kiedyś potwierdzić i stracić.
  if (mail && who.email_verified === true && (mail.endsWith('@gmail.com') || who.hd)) ways.push({kind: 'mail', id: mail})
  return ways
}

interface Token {
  iss: string
  aud: string
  azp?: string
  sub: string
  exp: number
  iat: number
  nonce?: string
  email?: string
  email_verified?: boolean
  hd?: string
}

const SKEW_S = 60

/** Sprawdza podpis i każde pole, od którego zależy, czy ten token jest dla nas, od Google i z tego logowania */
export async function readToken(token: string, nonce: string, now = Date.now()): Promise<Token> {
  const [head, body, sign, more] = token.split('.')
  if (!head || !body || !sign || more !== undefined) throw new Error('Google: to nie jest token')
  const {alg, kid} = parse<{alg?: string; kid?: string}>(head)
  // Algorytm wybieramy my, a nie token
  if (alg !== 'RS256' || !kid) throw new Error('Google: zły podpis')
  const key = await googleKey(kid, now)
  if (!key || !verify('RSA-SHA256', Buffer.from(`${head}.${body}`), key, Buffer.from(sign, 'base64url')))
    throw new Error('Google: zły podpis')
  const t = parse<Token>(body)
  const s = now / 1000
  if (t.iss !== 'https://accounts.google.com' && t.iss !== 'accounts.google.com') throw new Error('Google: zły wystawca')
  if (t.aud !== KLUCZE.googleId || (t.azp !== undefined && t.azp !== KLUCZE.googleId)) throw new Error('Google: token dla kogoś innego')
  if (!(t.exp > s - SKEW_S) || !(t.iat < s + SKEW_S)) throw new Error('Google: token po terminie')
  if (t.nonce !== nonce) throw new Error('Google: token z innego logowania')
  if (typeof t.sub !== 'string' || !t.sub) throw new Error('Google: token bez osoby')
  return t
}

const parse = <T>(part: string): T => JSON.parse(Buffer.from(part, 'base64url').toString()) as T

const HOUR = 60 * 60_000
let keys = new Map<string, KeyObject>()
let readAt = -Infinity

/** Google zmienia klucze co jakiś czas, więc nieznany numer to powód, żeby spytać jeszcze raz, ale nie w kółko */
async function googleKey(kid: string, now: number): Promise<KeyObject | undefined> {
  if (now - readAt > HOUR * 6 || (!keys.has(kid) && now - readAt > 60_000)) {
    const list = await ask<{keys: (JsonWebKey & {kid?: string; kty?: string})[]}>(ADRESY.google.klucze)
    keys = new Map(list.keys.flatMap(k => (k.kid && k.kty === 'RSA' ? [[k.kid, createPublicKey({key: k, format: 'jwk'})]] : [])))
    readAt = now
  }
  return keys.get(kid)
}

/** Dla testów: zapomina klucze Google */
export const forgetKeys = (): void => {
  keys = new Map()
  readAt = -Infinity
}

// --- Facebook ---

async function facebook(code: string): Promise<Way[]> {
  const secret = KLUCZE.facebookSecret!
  const {access_token: token} = await ask<{access_token?: string}>(ADRESY.facebook.token, {
    method: 'POST',
    body: new URLSearchParams({client_id: KLUCZE.facebookId!, client_secret: secret, code, redirect_uri: back('facebook')})
  })
  if (!token) throw new Error('Facebook: brak tokenu')
  const proof = createHmac('sha256', secret).update(token).digest('hex')
  const {id} = await ask<{id?: string}>(`${ADRESY.facebook.ja}?${new URLSearchParams({fields: 'id', appsecret_proof: proof})}`, {
    // W nagłówku, bo adresy zapisują się w dziennikach po drodze
    headers: {authorization: `Bearer ${token}`}
  })
  if (typeof id !== 'string' || !/^\d{1,32}$/.test(id)) throw new Error('Facebook: brak numeru osoby')
  return [{kind: 'facebook', id}]
}

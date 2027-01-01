/**
 * Udawany Google, Facebook i Resend, wszystko na tym komputerze. Do testów i do oglądania logowania bez żadnych kluczy:
 *
 *   node scripts/atrapy.ts 4936
 *   ATRAPY=http://localhost:4936 GOOGLE_CLIENT_ID=proba GOOGLE_CLIENT_SECRET=proba FACEBOOK_APP_ID=1 \
 *     FACEBOOK_APP_SECRET=proba RESEND_API_KEY=proba MAIL_FROM="Wykolejka <gra@example.com>" node scripts/dev.mjs
 *
 * Listy leżą pod /resend, a ostatni widać pod /resend/ostatni.
 */
import {createHash, createHmac, generateKeyPairSync, randomUUID, sign} from 'node:crypto'
import {createServer, type IncomingMessage, type Server, type ServerResponse} from 'node:http'
import type {AddressInfo} from 'node:net'

export interface Osoba {
  sub: string
  email?: string
  email_verified?: boolean
  hd?: string
}

interface List {
  to: string[]
  from: string
  subject: string
  html: string
  text: string
}

const KID = 'klucz-1'
const {publicKey, privateKey} = generateKeyPairSync('rsa', {modulusLength: 2048})
const b64 = (value: unknown): string => Buffer.from(JSON.stringify(value)).toString('base64url')

/** Token jak od Google; testy podmieniają w nim to, co ma być nie tak */
export function token(claims: Record<string, unknown>, head: Record<string, unknown> = {alg: 'RS256', kid: KID}, key = privateKey): string {
  const text = `${b64(head)}.${b64(claims)}`
  return `${text}.${sign('RSA-SHA256', Buffer.from(text), key).toString('base64url')}`
}

const OSOBY: readonly Osoba[] = [
  {sub: '1001', email: 'ola.nowak@gmail.com', email_verified: true},
  {sub: '1002', email: 'jan@example.com', email_verified: true},
  {sub: '1003'}
]

export class Atrapy {
  readonly listy: List[] = []
  /** Kto „klika” u dostawcy, gdy test sam przechodzi przez logowanie */
  osoba: Osoba = OSOBY[0]!
  /** Zmienia token tuż przed podpisem */
  psuj: ((claims: Record<string, unknown>) => Record<string, unknown>) | null = null
  /** Resend odmawia */
  poczta = true
  readonly #codes = new Map<string, {ask: URLSearchParams; who: Osoba}>()
  readonly #server: Server

  constructor() {
    this.#server = createServer((req, res) => void this.#answer(req, res).catch(error => res.writeHead(400).end(String(error))))
  }

  async open(port = 0): Promise<string> {
    await new Promise<void>(resolve => this.#server.listen(port, '127.0.0.1', resolve))
    return `http://127.0.0.1:${(this.#server.address() as AddressInfo).port}`
  }

  close(): void {
    this.#server.close()
    this.#server.closeAllConnections()
  }

  /** Ostatni kod z listu na ten adres */
  kod(to: string): string {
    const list = this.listy.findLast(l => l.to[0] === to)
    return /\b(\d{6})\b/.exec(list?.subject ?? '')?.[1] ?? ''
  }

  /** Człowiek zgadza się u dostawcy; wraca adres, pod który odeśle go dostawca */
  zgoda(dialog: string, who = this.osoba): string {
    const ask = new URL(dialog).searchParams
    const code = randomUUID()
    this.#codes.set(code, {ask, who})
    return `${ask.get('redirect_uri')}?${new URLSearchParams({code, state: ask.get('state') ?? ''})}`
  }

  async #answer(req: IncomingMessage, res: ServerResponse): Promise<void> {
    const url = new URL(req.url ?? '/', 'http://x')
    const parts: Buffer[] = []
    for await (const part of req as AsyncIterable<Buffer>) parts.push(part)
    const text = Buffer.concat(parts).toString()
    const json = (body: unknown, status = 200): void =>
      void res.writeHead(status, {'content-type': 'application/json', 'access-control-allow-origin': '*'}).end(JSON.stringify(body))
    const html = (body: string): void =>
      void res.writeHead(200, {'content-type': 'text/html; charset=utf-8', 'access-control-allow-origin': '*'}).end(body)

    switch (url.pathname) {
      case '/google/auth':
      case '/facebook/dialog':
        html(
          `<title>Atrapa</title><h1>Udawane logowanie</h1>${OSOBY.map(
            o => `<p><a href="${this.zgoda(`http://x${req.url}`, o)}">${o.email ?? 'bez adresu'} (${o.sub})</a></p>`
          ).join('')}`
        )
        return
      case '/google/certs':
        json({keys: [{...publicKey.export({format: 'jwk'}), kid: KID, alg: 'RS256', use: 'sig'}]})
        return
      case '/google/token': {
        const said = new URLSearchParams(text)
        const known = this.#codes.get(said.get('code') ?? '')
        this.#codes.delete(said.get('code') ?? '')
        const challenge = createHash('sha256')
          .update(said.get('code_verifier') ?? '')
          .digest('base64url')
        if (!known || challenge !== known.ask.get('code_challenge') || said.get('redirect_uri') !== known.ask.get('redirect_uri'))
          return json({error: 'invalid_grant'}, 400)
        const now = Math.floor(Date.now() / 1000)
        const client = known.ask.get('client_id')
        const claims = {
          iss: 'https://accounts.google.com',
          aud: client,
          azp: client,
          iat: now,
          exp: now + 3600,
          nonce: known.ask.get('nonce'),
          ...known.who
        }
        json({access_token: 'x', id_token: token(this.psuj ? this.psuj(claims) : claims)})
        return
      }
      case '/facebook/token': {
        const known = this.#codes.get(new URLSearchParams(text).get('code') ?? '')
        json(known ? {access_token: `fb-${known.who.sub}`} : {error: {}}, known ? 200 : 400)
        return
      }
      case '/facebook/me': {
        const access = (req.headers.authorization ?? '').slice(7)
        const secret = process.env.FACEBOOK_APP_SECRET ?? 'proba'
        const good = createHmac('sha256', secret).update(access).digest('hex') === url.searchParams.get('appsecret_proof')
        json(good ? {id: access.slice(3)} : {error: {}}, good ? 200 : 400)
        return
      }
      case '/resend/emails':
        if (!this.poczta) return json({name: 'daily_quota_exceeded', message: 'x'}, 429)
        this.listy.push(JSON.parse(text) as List)
        console.log('[atrapy] list:', this.listy.at(-1)?.subject)
        json({id: randomUUID()})
        return
      case '/resend':
        json(this.listy)
        return
      case '/resend/ostatni':
        html(this.listy.at(-1)?.html ?? 'Nie ma listów')
        return
      default:
        json({}, 404)
    }
  }
}

if (process.argv[1]?.endsWith('atrapy.ts')) console.log('Atrapy:', await new Atrapy().open(Number(process.argv[2] ?? 4936)))

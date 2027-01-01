/**
 * Udawany Google, Facebook, Resend i Stripe, wszystko na tym komputerze. Do testów i do oglądania logowania i kasy bez
 * żadnych kluczy:
 *
 *   node scripts/atrapy.ts 4936
 *   ATRAPY=http://localhost:4936 GOOGLE_CLIENT_ID=proba GOOGLE_CLIENT_SECRET=proba FACEBOOK_APP_ID=1 \
 *     FACEBOOK_APP_SECRET=proba RESEND_API_KEY=proba MAIL_FROM="Wykolejka <gra@example.com>" \
 *     STRIPE_API=http://localhost:4936 STRIPE_SECRET_KEY=sk_test_proba STRIPE_WEBHOOK_SECRET=proba node scripts/dev.mjs
 *
 * Listy leżą pod /resend, a ostatni widać pod /resend/ostatni. Pod /stripe jest panel: następny miesiąc abonamentu, odrzucona
 * opłata, dopłata, koniec umowy, zwrot i spór z bankiem. Wiadomości o tym idą do gry podpisane tak jak prawdziwe.
 */
import {createHash, createHmac, generateKeyPairSync, randomUUID, sign} from 'node:crypto'
import {createServer, type IncomingMessage, type Server, type ServerResponse} from 'node:http'
import type {AddressInfo} from 'node:net'
import {AtrapaStripe, podpis, type Zdarzenie} from './atrapa-stripe.ts'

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

const SEKRET = process.env.STRIPE_WEBHOOK_SECRET ?? 'proba'
const STRONA = `<!doctype html><meta name="viewport" content="width=device-width"><style>
  body {max-width: 860px; margin: 30px auto; padding: 0 16px; font: 17px/1.5 sans-serif}
  form {display: inline} button {margin: 4px 8px 4px 0; padding: 9px 15px; font: inherit} td {padding: 6px 14px 6px 0}
</style><title>Udawany Stripe</title>`
const guzik = (co: string, id: string, napis: string): string =>
  `<form method="post" action="/stripe/${co}"><input type="hidden" name="id" value="${id}"><button>${napis}</button></form>`
const zl = (amount: number, currency: string): string => `${(amount / 100).toFixed(2)} ${currency.toUpperCase()}`
const dzien = (s: number): string => new Date(s * 1000).toISOString().slice(0, 16).replace('T', ' ')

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
  readonly stripe = new AtrapaStripe(
    e => this.#kolejka.push(e),
    () => this.#adres
  )
  /** Wiadomości idą do gry po kolei, a nieprzyjęta wraca na początek, aż gra odpowie */
  readonly #kolejka: Zdarzenie[] = []
  #adres = ''
  #goniec: NodeJS.Timeout | undefined
  readonly #codes = new Map<string, {ask: URLSearchParams; who: Osoba}>()
  readonly #server: Server

  constructor() {
    this.#server = createServer((req, res) => void this.#answer(req, res).catch(error => res.writeHead(400).end(String(error))))
  }

  async open(port = 0): Promise<string> {
    await new Promise<void>(resolve => this.#server.listen(port, '127.0.0.1', resolve))
    this.#adres = `http://127.0.0.1:${(this.#server.address() as AddressInfo).port}`
    return this.#adres
  }

  /** Woła grę tak, jak robi to Stripe. Testy dostarczają wiadomości same, więc dla nich to nie działa. */
  doslij(): void {
    let busy = false
    this.#goniec = setInterval(async () => {
      const [e] = this.#kolejka
      const back = [...this.stripe.sesje.values()].at(-1)?.form.success_url
      if (busy || !e || !back) return
      busy = true
      const {id, type, object} = e
      const body = JSON.stringify({id, type, livemode: false, data: {object}})
      const answer = await fetch(new URL('/api/kasa/webhook', back), {
        method: 'POST',
        headers: {'content-type': 'application/json', 'stripe-signature': podpis(body, SEKRET)},
        body
      }).catch(() => null)
      if (answer?.ok) this.#kolejka.shift()
      console.log('[atrapy] Stripe:', type, answer?.status ?? 'gra nie odpowiada')
      busy = false
    }, 250)
  }

  close(): void {
    clearInterval(this.#goniec)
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

  /** Strony, które w prawdziwym Stripe widzi kupujący i właściciel. Oddaje stronę albo adres, pod który ma przejść. */
  #panel([co, nr = '']: string[], form: URLSearchParams | null): string {
    const s = this.stripe
    const id = form?.get('id') ?? nr
    if (!form) {
      if (co === 'zaplac') {
        const z = s.sesje.get(id)
        if (!z) return `${STRONA}<h1>Nie ma takiej kasy</h1>`
        const co = z.form['line_items[0][price_data][product_data][name]']
        return `${STRONA}<h1>Udawana kasa</h1><p>${co}: <b>${zl(z.amount, z.currency)}</b>${z.form.mode === 'subscription' ? ' co miesiąc' : ''}</p>
          ${guzik('zaplac', id, 'Zapłać')}<a href="${z.form.cancel_url}">Wróć bez płacenia</a>`
      }
      if (co === 'rachunek') return `${STRONA}<h1>Zaległy rachunek</h1>${guzik('doplac', id, 'Zapłać')}`
      const umowy = [...s.umowy.values()].map(
        u => `<tr><td>${u.id}<br>${u.status}${u.cancel_at_period_end ? ', kończy się' : ''}, do ${dzien(u.end)}<td>${zl(u.amount, u.currency)}<td>
          ${guzik('odnow', u.id, 'Minął miesiąc')}${guzik('odrzuc', u.id, 'Minął, a bank odmówił')}
          ${guzik('doplac', u.latest_invoice, 'Dopłać zaległe')}${guzik('koniec', u.id, 'Zakończ umowę')}`
      )
      const wplaty = [...s.platnosci.values()].map(
        p => `<tr><td>${p.id}<td>${zl(p.amount, p.currency)}, oddane ${zl(s.oddane(p.id), p.currency)}<td>${guzik('oddaj', p.id, 'Oddaj')}
          ${guzik('spor', p.id, 'Spór')}${guzik('wygrany', p.id, 'Spór wygrany')}${guzik('przegrany', p.id, 'Spór przegrany')}`
      )
      return `${STRONA}<h1>Udawany Stripe</h1><h2>Abonamenty</h2><table>${umowy.join('')}</table><h2>Wpłaty</h2><table>${wplaty.join('')}</table>`
    }
    if (co === 'zaplac') return s.zaplac(id)
    if (co === 'odnow' || co === 'odrzuc') s.nastepny(id, co === 'odnow')
    if (co === 'doplac') s.doplac(id)
    if (co === 'koniec') s.zakoncz(id)
    if (co === 'oddaj') s.oddaj(id)
    if (co === 'spor') s.spor(id)
    if (co === 'wygrany' || co === 'przegrany') s.rozstrzygnij(id, co === 'wygrany')
    return '/stripe'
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

    if (url.pathname.startsWith('/v1/')) {
      const [status, answer] = this.stripe.api(
        req.method ?? 'GET',
        url.pathname.slice(4) + url.search,
        Object.fromEntries(new URLSearchParams(text))
      )
      return json(answer, status)
    }
    if (url.pathname.startsWith('/stripe')) {
      const said = this.#panel(url.pathname.split('/').slice(2), req.method === 'POST' ? new URLSearchParams(text) : null)
      if (said.startsWith('<')) html(said)
      else res.writeHead(303, {location: said}).end()
      return
    }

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

if (process.argv[1]?.endsWith('atrapy.ts')) {
  const atrapy = new Atrapy()
  console.log('Atrapy:', await atrapy.open(Number(process.argv[2] ?? 4936)))
  atrapy.doslij()
}

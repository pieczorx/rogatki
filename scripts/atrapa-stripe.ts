/**
 * Udawany Stripe: kasa, abonamenty, rachunki, zwroty i spory, z polami takimi jak w API 2026-12-16.endive. Żadnych kluczy
 * ani pieniędzy. Używają go testy i `scripts/atrapy.ts`, w którym da się to wszystko przeklikać.
 */
import {createHmac, randomUUID} from 'node:crypto'

type Dane = Record<string, unknown>
type Form = Record<string, string>
/** Kod odpowiedzi i jej treść */
export type Odpowiedz = [status: number, body: Dane]

export interface Zdarzenie {
  id: string
  type: string
  object: Dane
}

interface Sesja {
  id: string
  form: Form
  status: 'open' | 'complete' | 'expired'
  amount: number
  currency: string
  metadata: Form
  /** Co Stripe mówi o opłaconej stronie, kiedy ktoś zapyta */
  po?: Dane
}
export interface Umowa {
  id: string
  status: 'active' | 'past_due' | 'canceled'
  metadata: Form
  amount: number
  currency: string
  start: number
  end: number
  /** Długość okresu w sekundach; bez niej zwykły miesiąc */
  krok?: number
  cancel_at_period_end: boolean
  latest_invoice: string
}
interface Rachunek {
  id: string
  sub: string
  reason: 'subscription_create' | 'subscription_cycle'
  status: 'open' | 'paid'
  period: {start: number; end: number}
  intent?: string
}
interface Platnosc {
  id: string
  amount: number
  currency: string
  metadata: Form
  refunds: {id: string; amount: number; status: string; metadata: Form}[]
  dispute?: string
}

const sekundy = (): number => Math.floor(Date.now() / 1000)
/** Ten sam dzień następnego miesiąca albo jego ostatni dzień, tak jak liczy Stripe */
export function zaMiesiac(at: number): number {
  const d = new Date(at * 1000)
  const last = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 2, 0)).getUTCDate()
  const time = [d.getUTCHours(), d.getUTCMinutes(), d.getUTCSeconds()] as const
  return Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, Math.min(d.getUTCDate(), last), ...time) / 1000
}

const pod = (form: Form, prefix: string): Form =>
  Object.fromEntries(Object.entries(form).flatMap(([k, v]) => (k.startsWith(`${prefix}[`) ? [[k.slice(prefix.length + 1, -1), v]] : [])))
const nieMa = (what: string): Odpowiedz => [
  404,
  {error: {type: 'invalid_request_error', code: 'resource_missing', message: `No such ${what}`}}
]

/** Podpis, jaki Stripe wkłada do nagłówka `stripe-signature` */
export const podpis = (body: string, secret: string, at = sekundy()): string =>
  `t=${at},v1=${createHmac('sha256', secret).update(`${at}.${body}`).digest('hex')}`

export class AtrapaStripe {
  readonly sesje = new Map<string, Sesja>()
  readonly umowy = new Map<string, Umowa>()
  readonly rachunki = new Map<string, Rachunek>()
  readonly platnosci = new Map<string, Platnosc>()
  /** Wszystko, o co ktoś pytał: metoda i adres */
  readonly pytania: string[] = []
  /** Stripe nie odpowiada na pytania, które tu pasują */
  cisza: RegExp | null = null
  readonly #wyslij: (e: Zdarzenie) => void
  readonly #adres: () => string
  #n = 0

  constructor(wyslij: (e: Zdarzenie) => void, adres: () => string = () => 'https://checkout.stripe.test') {
    this.#wyslij = wyslij
    this.#adres = adres
  }

  #id(what: string): string {
    return `${what}_atrapa_${++this.#n}_${randomUUID().slice(0, 8)}`
  }

  #mow(type: string, object: Dane): void {
    this.#wyslij({id: this.#id('evt'), type, object})
  }

  // --- API ---

  api(method: string, address: string, form: Form): Odpowiedz {
    this.pytania.push(`${method} ${address}`)
    if (this.cisza?.test(`${method} ${address}`)) return [503, {error: {message: 'cisza'}}]
    const url = new URL(address, 'http://x/')
    const [kind, id, what] = url.pathname.slice(1).split('/')
    if (kind === 'checkout') return this.#kasa(method, what, url.pathname.endsWith('/expire'), form)
    if (kind === 'subscriptions') return this.#umowa(method, id ?? '', form)
    if (kind === 'refunds') return method === 'GET' ? this.#zwroty(url.searchParams.get('payment_intent') ?? '') : this.#zwrot(form)
    if (kind === 'invoices' && id) return this.rachunki.has(id) ? [200, this.rachunek(id)] : nieMa('invoice')
    if (kind === 'invoice_payments') {
      const intent = this.rachunki.get(url.searchParams.get('invoice') ?? '')?.intent
      return [200, {data: intent ? [{status: 'paid', payment: {type: 'payment_intent', payment_intent: intent}}] : []}]
    }
    return nieMa('path')
  }

  #kasa(method: string, id: string | undefined, expire: boolean, form: Form): Odpowiedz {
    if (!id) {
      const made: Sesja = {
        id: this.#id('cs'),
        form,
        status: 'open',
        amount: Number(form['line_items[0][price_data][unit_amount]']),
        currency: form['line_items[0][price_data][currency]'] ?? 'pln',
        metadata: pod(form, 'metadata')
      }
      this.sesje.set(made.id, made)
      return [200, {id: made.id, url: `${this.#adres()}/stripe/zaplac/${made.id}`, status: 'open'}]
    }
    const s = this.sesje.get(id)
    if (!s) return nieMa('checkout.session')
    if (method === 'POST' && expire) {
      if (s.status !== 'open') return [400, {error: {type: 'invalid_request_error', message: `Session is ${s.status}`}}]
      s.status = 'expired'
    }
    return [200, {id, payment_status: 'unpaid', ...s.po, status: s.status, livemode: false}]
  }

  #umowa(method: string, id: string, form: Form): Odpowiedz {
    const u = this.umowy.get(id)
    if (!u || (method !== 'GET' && u.status === 'canceled')) return nieMa('subscription')
    if (method === 'DELETE') this.zakoncz(id)
    if (method === 'POST') {
      u.cancel_at_period_end = form.cancel_at_period_end === 'true'
      this.#mow('customer.subscription.updated', this.umowa(id))
    }
    return [200, this.umowa(id)]
  }

  #zwroty(intent: string): Odpowiedz {
    return [200, {data: this.platnosci.get(intent)?.refunds ?? []}]
  }

  #zwrot(form: Form): Odpowiedz {
    const p = this.platnosci.get(form.payment_intent ?? '')
    if (!p) return nieMa('payment_intent')
    const left = p.amount - this.oddane(p.id)
    const amount = Number(form.amount ?? left)
    if (!left) return [400, {error: {type: 'invalid_request_error', code: 'charge_already_refunded', message: 'already refunded'}}]
    if (amount > left || amount <= 0) return [400, {error: {type: 'invalid_request_error', message: 'amount'}}]
    const made = {id: this.#id('re'), amount, status: 'succeeded', metadata: pod(form, 'metadata')}
    p.refunds.push(made)
    this.#mow('charge.refunded', this.#obciazenie(p))
    return [200, made]
  }

  oddane(intent: string): number {
    return (this.platnosci.get(intent)?.refunds ?? []).reduce((sum, r) => sum + r.amount, 0)
  }

  // --- Opisy, takie jak w zdarzeniach ---

  #obciazenie(p: Platnosc): Dane {
    const {amount, currency, metadata} = p
    return {id: `ch_${p.id}`, payment_intent: p.id, amount, currency, metadata, refunded: this.oddane(p.id) >= amount}
  }

  umowa(id: string): Dane {
    const u = this.umowy.get(id)!
    const {status, metadata, cancel_at_period_end, latest_invoice} = u
    const items = {data: [{current_period_start: u.start, current_period_end: u.end}]}
    return {id, object: 'subscription', status, metadata, cancel_at_period_end, cancel_at: null, latest_invoice, items, livemode: false}
  }

  rachunek(id: string): Dane {
    const r = this.rachunki.get(id)!
    const u = this.umowy.get(r.sub)!
    const at = sekundy()
    return {
      id,
      object: 'invoice',
      billing_reason: r.reason,
      status: r.status,
      attempted: true,
      currency: u.currency,
      amount_due: u.amount,
      amount_paid: r.status === 'paid' ? u.amount : 0,
      // Jak w prawdziwym: to nie jest miesiąc, za który się płaci
      period_start: at,
      period_end: at,
      lines: {data: [{amount: u.amount, period: r.period}]},
      parent: {type: 'subscription_details', subscription_details: {subscription: u.id, metadata: u.metadata}},
      hosted_invoice_url: `${this.#adres()}/stripe/rachunek/${id}`,
      livemode: false
    }
  }

  // --- To, co w prawdziwym robi kupujący, bank i czas ---

  /** Ktoś płaci na stronie kasy. `krok`: okres abonamentu w sekundach zamiast miesiąca. */
  zaplac(id: string, krok?: number): string {
    const s = this.sesje.get(id)!
    if (s.status !== 'open') return s.form.cancel_url ?? '/'
    s.status = 'complete'
    const base = {
      id,
      payment_status: 'paid',
      amount_total: s.amount,
      currency: s.currency,
      client_reference_id: s.form.client_reference_id,
      metadata: s.metadata
    }
    if (s.form.mode === 'subscription') {
      const start = sekundy()
      const u: Umowa = {
        id: this.#id('sub'),
        status: 'active',
        metadata: pod(s.form, 'subscription_data[metadata]'),
        amount: s.amount,
        currency: s.currency,
        start,
        end: krok ? start + krok : zaMiesiac(start),
        ...(krok && {krok}),
        cancel_at_period_end: false,
        latest_invoice: ''
      }
      this.umowy.set(u.id, u)
      const r = this.#wystaw(u, 'subscription_create')
      this.#oplac(r)
      s.po = {...base, mode: 'subscription', payment_intent: null, subscription: u.id, invoice: r.id}
      this.#mow('checkout.session.completed', s.po)
      this.#mow('invoice.paid', this.rachunek(r.id))
    } else {
      const p = this.#platnosc(s.amount, s.currency, pod(s.form, 'payment_intent_data[metadata]'))
      s.po = {...base, mode: 'payment', payment_intent: p.id, subscription: null, invoice: null}
      this.#mow('checkout.session.completed', s.po)
    }
    return s.form.success_url ?? '/'
  }

  #platnosc(amount: number, currency: string, metadata: Form): Platnosc {
    const p: Platnosc = {id: this.#id('pi'), amount, currency, metadata, refunds: []}
    this.platnosci.set(p.id, p)
    return p
  }

  #wystaw(u: Umowa, reason: Rachunek['reason']): Rachunek {
    const r: Rachunek = {id: this.#id('in'), sub: u.id, reason, status: 'open', period: {start: u.start, end: u.end}}
    this.rachunki.set(r.id, r)
    u.latest_invoice = r.id
    return r
  }

  #oplac(r: Rachunek): void {
    const u = this.umowy.get(r.sub)!
    r.status = 'paid'
    // Płatność za abonament nie ma metadanych, tak samo jak w prawdziwym
    r.intent = this.#platnosc(u.amount, u.currency, {}).id
    if (u.status === 'past_due') u.status = 'active'
  }

  /** Okres minął: umowa, z której ktoś zrezygnował, się kończy, a każda inna odnawia. Bank może nie przepuścić opłaty. */
  nastepny(sub: string, bank = true): void {
    const u = this.umowy.get(sub)!
    if (u.status === 'canceled') return
    if (u.cancel_at_period_end) return this.zakoncz(sub)
    u.start = u.end
    u.end = u.krok ? u.end + u.krok : zaMiesiac(u.end)
    const r = this.#wystaw(u, 'subscription_cycle')
    if (bank) {
      this.#oplac(r)
      this.#mow('invoice.paid', this.rachunek(r.id))
    } else {
      u.status = 'past_due'
      this.#mow('invoice.payment_failed', this.rachunek(r.id))
    }
    this.#mow('customer.subscription.updated', this.umowa(sub))
  }

  /** Ktoś dopłaca zaległy rachunek na stronie Stripe */
  doplac(invoice: string): void {
    const r = this.rachunki.get(invoice)
    if (r?.status !== 'open') return
    this.#oplac(r)
    this.#mow('invoice.paid', this.rachunek(r.id))
  }

  /** Koniec od ręki: na życzenie gry albo właściciela w panelu Stripe */
  zakoncz(sub: string): void {
    const u = this.umowy.get(sub)!
    if (u.status === 'canceled') return
    u.status = 'canceled'
    this.#mow('customer.subscription.deleted', this.umowa(sub))
  }

  /** Właściciel oddaje całość w panelu Stripe */
  oddaj(intent: string): void {
    this.#zwrot({payment_intent: intent})
  }

  spor(intent: string): void {
    const p = this.platnosci.get(intent)!
    p.dispute = this.#id('dp')
    this.#mow('charge.dispute.created', {id: p.dispute, payment_intent: intent, status: 'needs_response'})
  }

  rozstrzygnij(intent: string, won: boolean): void {
    const {dispute} = this.platnosci.get(intent)!
    this.#mow('charge.dispute.closed', {id: dispute, payment_intent: intent, status: won ? 'won' : 'lost'})
  }
}

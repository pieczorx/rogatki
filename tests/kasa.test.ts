import {createHash, createHmac} from 'node:crypto'
import {createServer, type Server} from 'node:http'
import {afterAll, beforeAll, beforeEach, expect, it, vi} from 'vitest'

// Klucze czyta się raz, przy wczytaniu pliku, więc muszą być wcześniej niż importy
const SECRET = vi.hoisted(() => {
  process.env.STRIPE_SECRET_KEY = 'sk_test_udawany'
  process.env.STRIPE_WEBHOOK_SECRET = 'whsec_udawany'
  process.env.STRIPE_API = 'http://127.0.0.1:1'
  process.env.ADRES = 'https://gra.test'
  return 'whsec_udawany'
})

import {api} from '../src/server/api/index.ts'
import {Hamulec, skad} from '../src/server/api/hamulec.ts'
import {dopytaj, obchod} from '../src/server/api/kasa.ts'
import {KLUCZE} from '../src/server/klucze.ts'
import {Store} from '../src/server/store.ts'
import {podpisane} from '../src/server/stripe.ts'
import type {Player} from '../src/server/types.ts'
import {deliver, giveBack, onAsk, onBack, onPaid, owns, refund, type Zakup} from '../src/server/zakupy.ts'
import {CENY, kwotaTekstem, walutaKraju} from '../src/shared/ceny.ts'
import {nasluchuj} from './nasluch.ts'
import {TestGame} from './pomoc.ts'

interface Asked {
  path: string
  key: string
  form: Record<string, string>
}
let servers: Server[] = []
let base = ''
let g: TestGame
let asked: Asked[] = []
/** Co odpowie udawany Stripe zamiast zwykłej odpowiedzi */
let moody: ((path: string) => [number, object] | null) | null = null
let number = 0

const listen = async (run: Parameters<typeof createServer>[1]): Promise<string> => {
  const server = createServer(run!)
  servers.push(server)
  return nasluchuj(server)
}

beforeAll(async () => {
  const fake = await listen((req, res) => {
    let text = ''
    req.on('data', part => (text += part))
    req.on('end', () => {
      const path = req.url!.replace('/v1/', '')
      asked.push({path, key: String(req.headers['idempotency-key']), form: Object.fromEntries(new URLSearchParams(text))})
      const [status, body] = moody?.(path) ?? [
        200,
        path === 'checkout/sessions'
          ? {id: `cs_test_${++number}`, url: `https://checkout.stripe.com/c/pay/cs_test_${number}`}
          : path.endsWith('/expire')
            ? {status: 'expired'}
            : {id: 're_1', status: 'succeeded'}
      ]
      res.writeHead(status, {'content-type': 'application/json'}).end(JSON.stringify(body))
    })
  })
  ;(KLUCZE as {stripeApi: string}).stripeApi = fake
  base = await listen((req, res) => {
    if (!api(req, res, () => g.game)) res.writeHead(404).end('nie nasze')
  })
})
afterAll(() => {
  for (const s of servers) s.close()
  servers = []
})

let had: string[] = []
beforeEach(() => {
  g = new TestGame(new Store(':memory:'))
  asked = []
  had = []
  moody = null
  onPaid('bez-reklam', (_g, p) => void had.push(`+${p.id}`))
  onBack('bez-reklam', (_g, p) => void had.push(`-${p.id}`))
  onAsk('baner', (_g, _p, ref) => (ref === '7' ? null : 'Nie ma takiego banera'))
  onPaid('baner', (_g, _p, z) => void had.push(`baner ${z.ref}`))
})

let who = 0
/** Każdy gracz ma w tych testach inny numer, bo hamulec pamięta ich między testami */
function player(): {p: Player; auth: Record<string, string>} {
  const key = `klucz-do-kasy-${++who}-abcdefgh`
  for (let i = 0; i < who; i++) g.world.newId()
  const p = g.join(createHash('sha256').update(key).digest('hex'))
  return {p, auth: {authorization: `Bearer ${key}`, 'x-real-ip': `10.0.0.${who}`}}
}

const ORDER = {product: 'bez-reklam', currency: 'pln', lang: 'pl', agree: true}
const buy = (auth: Record<string, string>, order: object = ORDER): Promise<Response> =>
  fetch(`${base}/api/kasa/kup`, {method: 'POST', headers: auth, body: JSON.stringify(order)})
const sign = (body: string, secret = SECRET, at = Math.floor(Date.now() / 1000)): string =>
  `t=${at},v1=${createHmac('sha256', secret).update(`${at}.${body}`).digest('hex')}`
const hook = (type: string, object: object, header?: (body: string) => string): Promise<Response> => {
  const body = JSON.stringify({id: `evt_${++number}`, type, livemode: false, data: {object}})
  return fetch(`${base}/api/kasa/webhook`, {method: 'POST', headers: {'stripe-signature': (header ?? sign)(body)}, body})
}
const only = (): Zakup => [...g.world.zakupy.values()][0]!
/** To, co Stripe odsyła o sesji, którą sami założyliśmy */
function sessionOf(z: Zakup, more: object = {}): Record<string, unknown> {
  const {form} = asked.findLast(a => a.form['metadata[nr]'] === z.nr && a.path === 'checkout/sessions')!
  const metadata = Object.fromEntries(Object.entries(form).flatMap(([k, v]) => (k.startsWith('metadata[') ? [[k.slice(9, -1), v]] : [])))
  return {
    id: z.session,
    payment_status: 'paid',
    amount_total: z.amount,
    currency: z.currency,
    payment_intent: `pi_${z.id}`,
    client_reference_id: z.nr,
    metadata,
    ...more
  }
}
const chargeOf = (z: Zakup, more: object = {}): object => ({
  id: 'ch_1',
  payment_intent: `pi_${z.id}`,
  amount: z.amount,
  currency: z.currency,
  refunded: true,
  metadata: sessionOf(z).metadata,
  ...more
})

it('zamawia stronę płatności z ceną z serwera, a nie z przeglądarki', async () => {
  const {p, auth} = player()
  const answer = await buy(auth, {...ORDER, amount: 1, price: 1, unit_amount: 1})
  expect(answer.status).toBe(200)
  expect(((await answer.json()) as {url: string}).url).toMatch(/^https:\/\/checkout\.stripe\.com\//)
  const {form, key} = asked[0]!
  const z = only()
  expect(form).toMatchObject({
    mode: 'payment',
    locale: 'pl',
    client_reference_id: z.nr,
    'line_items[0][price_data][unit_amount]': '1999',
    'line_items[0][price_data][currency]': 'pln',
    'metadata[gra]': 'wykolejka',
    'metadata[gracz]': String(p.id),
    'payment_intent_data[metadata][nr]': z.nr,
    'adaptive_pricing[enabled]': 'false',
    success_url: `https://gra.test/graj?kasa=${z.nr}`,
    cancel_url: 'https://gra.test/graj?kasa=nie'
  })
  expect(key).toBe(z.nr)
  expect(had).toEqual([])
  expect(owns(g.game, p.id, 'bez-reklam')).toBe(false)
})

it('bez sprzedawcy w regulaminie nie przyjmuje prawdziwych kluczy', async () => {
  vi.resetModules()
  vi.stubEnv('STRIPE_SECRET_KEY', 'rk_live_udawany')
  const warn = vi.spyOn(console, 'warn').mockReturnValue()
  const {SELLER} = await import('../src/strona/tresc/prawne/kto.ts')
  const fresh = await import('../src/server/klucze.ts')
  expect(fresh.KLUCZE.stripe).toBe(SELLER ? 'rk_live_udawany' : null)
  expect(warn).toHaveBeenCalledTimes(SELLER ? 0 : 1)
  warn.mockRestore()
  vi.unstubAllEnvs()
})

it('bez postaci, zgody i prawdziwej rzeczy kasa niczego nie zamawia', async () => {
  const {auth} = player()
  expect((await buy({})).status).toBe(401)
  expect((await buy({authorization: 'Bearer cudzy-klucz-ktorego-nie-ma'})).status).toBe(401)
  expect((await buy(auth, {...ORDER, agree: 'true'})).status).toBe(400)
  expect((await buy(auth, {...ORDER, currency: 'jpy'})).status).toBe(400)
  expect((await buy(auth, {...ORDER, product: 'constructor'})).status).toBe(400)
  expect((await buy(auth, {...ORDER, ref: '../x'})).status).toBe(400)
  expect((await buy(auth, {...ORDER, product: 'baner', ref: '8'})).status).toBe(409)
  expect(asked).toEqual([])
  expect(g.world.zakupy.size).toBe(0)
})

it('druga próba otwiera tę samą stronę, a zmiana waluty zamyka poprzednią', async () => {
  const {auth} = player()
  const first = (await (await buy(auth)).json()) as {url: string}
  expect(await (await buy(auth)).json()).toEqual(first)
  expect(asked).toHaveLength(1)
  const other = (await (await buy(auth, {...ORDER, currency: 'eur'})).json()) as {url: string}
  expect(other.url).not.toBe(first.url)
  expect(asked.map(a => a.path)).toEqual(['checkout/sessions', expect.stringMatching(/\/expire$/), 'checkout/sessions'])
})

it('nie otwiera drugiej kasy, dopóki pierwsza wpłata jest w drodze, a o wygasłą pyta Stripe', async () => {
  const {auth} = player()
  await buy(auth)
  const z = only()
  // Ktoś zapłacił chwilę temu, a wiadomość o tym jeszcze nie doszła
  moody = path =>
    path.endsWith('/expire') ? [400, {error: {message: 'complete'}}] : path.includes(z.session) ? [200, {status: 'complete'}] : null
  expect((await buy(auth, {...ORDER, currency: 'eur'})).status).toBe(409)
  expect(g.world.zakupy.size).toBe(1)
  moody = path =>
    path.endsWith('/expire') ? [400, {error: {message: 'expired'}}] : path.includes(z.session) ? [200, {status: 'expired'}] : null
  expect((await buy(auth, {...ORDER, currency: 'eur'})).status).toBe(200)
  expect(only()).toMatchObject({currency: 'eur'})
  expect(g.world.zakupy.size).toBe(1)
})

it('po awarii Stripe pyta drugi raz pod tym samym kluczem, więc nie powstają dwie sesje', async () => {
  const {auth} = player()
  let calls = 0
  moody = () => (calls++ ? null : [500, {}])
  expect((await buy(auth)).status).toBe(200)
  expect(asked).toHaveLength(2)
  expect(asked[0]!.key).toBe(asked[1]!.key)
  moody = () => [402, {error: {code: 'account_closed', message: 'nie'}}]
  const other = player()
  expect((await buy(other.auth)).status).toBe(502)
  expect(g.world.zakupy.size).toBe(1)
})

it('rzecz wydaje dopiero podpisany webhook, i to raz', async () => {
  const {p, auth} = player()
  await buy(auth)
  const z = only()
  const state = async (headers = auth): Promise<unknown> => (await fetch(`${base}/api/kasa/stan?nr=${z.nr}`, {headers})).json()
  expect(await state()).toMatchObject({status: 'czeka'})
  for (let i = 0; i < 3; i++) expect((await hook('checkout.session.completed', sessionOf(z))).status).toBe(200)
  expect(had).toEqual([`+${p.id}`])
  expect(await state()).toEqual({status: 'zaplacone', product: 'bez-reklam', ref: null})
  expect(await state(player().auth)).toMatchObject({error: 'Nie ma takiego zakupu'})
  expect((await buy(auth)).status).toBe(409)
  // Zapisane, zanim odpowiedzieliśmy Stripe
  expect(g.world.store.all<Zakup>('zakup')).toMatchObject([{status: 'zaplacone', intent: `pi_${z.id}`, test: true}])
})

it('bez webhooka sam pyta Stripe o wpłatę, a spóźniony webhook niczego nie podwaja', async () => {
  const {p, auth} = player()
  await buy(auth)
  const z = only()
  const state = async (): Promise<unknown> => (await fetch(`${base}/api/kasa/stan?nr=${z.nr}`, {headers: auth})).json()
  moody = path => (path === `checkout/sessions/${z.session}` ? [200, {...sessionOf(z), status: 'complete', livemode: false}] : null)
  // Wystarczy, że gracz wrócił z kasy i gra zapytała o stan
  expect(await state()).toMatchObject({status: 'czeka'})
  await vi.waitFor(async () => expect(await state()).toMatchObject({status: 'zaplacone'}))
  expect(had).toEqual([`+${p.id}`])
  expect((await hook('checkout.session.completed', sessionOf(z))).status).toBe(200)
  expect(had).toEqual([`+${p.id}`])
  expect(g.world.store.all<Zakup>('zakup')).toMatchObject([{status: 'zaplacone', intent: `pi_${z.id}`, test: true}])
})

it('obchód wydaje opłacone, czeka na przelew w drodze i zapomina strony, które wygasły', async () => {
  const ludzie = Array.from({length: 4}, () => player())
  for (const {auth} of ludzie) await buy(auth)
  const [oplacony, wDrodze, wygasly, zInnychKluczy] = [...g.world.zakupy.values()] as [Zakup, Zakup, Zakup, Zakup]
  moody = path => {
    if (path.endsWith(oplacony.session)) return [200, {...sessionOf(oplacony), status: 'complete'}]
    if (path.endsWith(wDrodze.session)) return [200, {...sessionOf(wDrodze), status: 'complete', payment_status: 'unpaid'}]
    if (path.endsWith(wygasly.session)) return [200, {id: wygasly.session, status: 'expired'}]
    return [404, {error: {code: 'resource_missing', message: 'No such session'}}]
  }
  await obchod(g.game)
  expect([...g.world.zakupy.values()].map(z => [z.id, z.status])).toEqual([
    [oplacony.id, 'zaplacone'],
    [wDrodze.id, 'czeka']
  ])
  expect(g.world.zakupy.has(zInnychKluczy.id)).toBe(false)
  expect(had).toEqual([`+${ludzie[0]!.p.id}`])
})

it('o jedną wpłatę nie pyta Stripe co chwilę, a zła kwota czeka na człowieka', async () => {
  const {auth} = player()
  await buy(auth)
  const z = only()
  const pytan = (): number => asked.filter(a => a.path === `checkout/sessions/${z.session}`).length
  const now = Date.now()
  moody = () => [200, {...sessionOf(z), status: 'open', payment_status: 'unpaid'}]
  for (const po of [0, 1000, 4999]) await dopytaj(g.game, z, now + po)
  expect(pytan()).toBe(1)
  const error = vi.spyOn(console, 'error').mockReturnValue()
  moody = () => [200, {...sessionOf(z), status: 'complete', amount_total: 1}]
  for (const po of [5000, 10_000, 15_000]) await dopytaj(g.game, z, now + po)
  expect(pytan()).toBe(2)
  expect(z).toMatchObject({status: 'czeka', trouble: expect.stringContaining('Kwota') as string})
  expect(had).toEqual([])
  error.mockRestore()
})

it('nie wierzy w podrobiony, przerobiony ani spóźniony podpis', async () => {
  const {auth} = player()
  await buy(auth)
  const session = sessionOf(only())
  const now = Math.floor(Date.now() / 1000)
  const bad: ((body: string) => string)[] = [
    body => sign(body, 'whsec_inny'),
    body => sign(body.replace('"paid"', '"unpaid"')),
    body => sign(body, SECRET, now - 301),
    body => sign(body, SECRET, now + 301),
    body => sign(body).replace('v1=', 'v0='),
    body => sign(body).replace(/^t=\d+/, `t=${now + 1}`),
    body => sign(body).slice(0, -2),
    body => sign(body).replace(/^t=\d+,/, ''),
    () => '',
    () => 't=1,v1=',
    () => `t=${now},v1=${'0'.repeat(64)}`
  ]
  for (const header of bad) expect((await hook('checkout.session.completed', session, header)).status, header('')).toBe(400)
  expect(had).toEqual([])
  // Podczas wymiany sekretu Stripe podpisuje dwa razy i dokłada pola, których nie znamy
  const both = (body: string): string => `${sign(body, 'whsec_inny')},${sign(body).split(',')[1]},payload=a25aefc6`
  expect((await hook('checkout.session.completed', session, both)).status).toBe(200)
  expect(had).toHaveLength(1)
  expect(podpisane(Buffer.from('ł'), sign('ł'), SECRET)).toBe(true)
  expect(podpisane(Buffer.from('x'), [sign('x')], SECRET)).toBe(false)
})

it('sesja z cudzego sklepu na tym samym koncie Stripe niczego nie daje', async () => {
  const {p} = player()
  const alien = {id: 'cs_obca', payment_status: 'paid', amount_total: 100, currency: 'eur', payment_intent: 'pi_obca'}
  // `client_reference_id` da się wpisać w adresie cudzego linku do płatności
  await hook('checkout.session.completed', {...alien, client_reference_id: String(p.id), metadata: {}})
  await hook('checkout.session.completed', {...alien, metadata: null})
  await hook('charge.refunded', {payment_intent: 'pi_obca', refunded: true, metadata: {}})
  await hook('charge.dispute.created', {id: 'dp_1', payment_intent: 'pi_obca', status: 'needs_response'})
  expect((await hook('customer.created', {})).status).toBe(200)
  expect(g.world.zakupy.size).toBe(0)
  expect(had).toEqual([])
})

it('niezapłacone i źle zapłacone zostaje niewydane', async () => {
  const {p, auth} = player()
  await buy(auth)
  const z = only()
  await hook('checkout.session.completed', sessionOf(z, {payment_status: 'unpaid'}))
  await hook('checkout.session.completed', sessionOf(z, {amount_total: 1}))
  await hook('checkout.session.completed', sessionOf(z, {currency: 'usd'}))
  expect(had).toEqual([])
  expect(z.trouble).toContain('usd')
  // Przelew, który doszedł po paru dniach
  await hook('checkout.session.async_payment_succeeded', sessionOf(z))
  expect(had).toEqual([`+${p.id}`])
  // Spóźniona wiadomość o wygaśnięciu nie zabiera zapłaconego
  await hook('checkout.session.expired', {id: z.session})
  expect(owns(g.game, p.id, 'bez-reklam')).toBe(true)
})

it('nieopłacona sesja znika, a wpłata bez zapisanego zamówienia i tak daje rzecz', async () => {
  const {p, auth} = player()
  await buy(auth)
  const z = only()
  const late = sessionOf(z)
  await hook('checkout.session.expired', {id: z.session})
  expect(g.world.zakupy.size).toBe(0)
  await hook('checkout.session.completed', late)
  expect(had).toEqual([`+${p.id}`])
  expect(only()).toMatchObject({nr: z.nr, player: p.id, amount: 1999, currency: 'pln', status: 'zaplacone'})
})

it('zwrot zabiera rzecz, a zwrot przed wiadomością o zapłacie nie daje jej wcale', async () => {
  const a = player()
  await buy(a.auth)
  const z = only()
  await hook('checkout.session.completed', sessionOf(z))
  await hook('charge.refunded', chargeOf(z, {refunded: false, amount_refunded: 100}))
  expect(had).toEqual([`+${a.p.id}`])
  await hook('charge.refunded', chargeOf(z))
  await hook('charge.refunded', chargeOf(z))
  await hook('checkout.session.completed', sessionOf(z))
  expect(had).toEqual([`+${a.p.id}`, `-${a.p.id}`])

  const b = player()
  await buy(b.auth)
  const y = [...g.world.zakupy.values()].at(-1)!
  await hook('charge.refunded', chargeOf(y))
  await hook('checkout.session.completed', sessionOf(y))
  expect(had).toHaveLength(2)
  expect(y.status).toBe('zwrot')
})

it('spór zawiesza rzecz, wygrany ją oddaje, przegrany nie', async () => {
  const {p, auth} = player()
  await buy(auth)
  const z = only()
  await hook('checkout.session.completed', sessionOf(z))
  const dispute = (status: string, id = 'dp_1'): object => ({id, payment_intent: z.intent, status})
  await hook('charge.dispute.created', dispute('warning_needs_response'))
  expect(z.status).toBe('zaplacone')
  await hook('charge.dispute.created', dispute('needs_response'))
  expect(z.status).toBe('spor')
  await hook('charge.dispute.closed', dispute('won'))
  await hook('charge.dispute.created', dispute('needs_response'))
  expect(had).toEqual([`+${p.id}`, `-${p.id}`, `+${p.id}`])
  await hook('charge.dispute.closed', dispute('lost', 'dp_2'))
  expect(z.status).toBe('zwrot')
  expect(had.at(-1)).toBe(`-${p.id}`)

  // Spór przed wiadomością o zapłacie
  const other = player()
  await buy(other.auth)
  const y = [...g.world.zakupy.values()].at(-1)!
  await hook('charge.dispute.created', {id: 'dp_3', payment_intent: `pi_${y.id}`, status: 'needs_response'})
  await hook('checkout.session.completed', sessionOf(y))
  expect(y.status).toBe('spor')
  expect(had).not.toContain(`+${other.p.id}`)
})

it('zapłacone drugi raz wraca samo, a nieudany zwrot czeka na następną próbę', async () => {
  const {p, auth} = player()
  await buy(auth)
  const first = sessionOf(only())
  await buy(auth, {...ORDER, currency: 'eur'})
  // Kasa zamknęła pierwszą stronę, ale wpłata i tak przyszła
  await hook('checkout.session.completed', first)
  const [two, one] = [...g.world.zakupy.values()] as [Zakup, Zakup]
  moody = () => [402, {error: {code: 'balance_insufficient', message: 'Pusto na koncie'}}]
  await hook('checkout.session.completed', sessionOf(two))
  await vi.waitFor(() => expect(two.trouble).toBe('Pusto na koncie'))
  expect(two.status).toBe('do-zwrotu')
  expect(had).toEqual([`+${p.id}`])
  moody = null
  await Promise.all([refund(g.game, two), refund(g.game, two)])
  expect(two.status).toBe('zwrot')
  expect(two.trouble).toBeUndefined()
  expect(asked.filter(a => a.path === 'refunds' && a.form.payment_intent === two.intent)).toHaveLength(2)
  // Zabrać nie ma czego, bo pierwszy zakup dalej działa
  expect(had).toEqual([`+${p.id}`])
  expect(owns(g.game, p.id, 'bez-reklam')).toBe(true)

  moody = () => [400, {error: {code: 'charge_already_refunded', message: 'już'}}]
  giveBack(g.game, one, 'test')
  await vi.waitFor(() => expect(one.status).toBe('zwrot'))
})

it('gdy wydanie rzeczy się wywróci, Stripe dostaje błąd i przysyła to jeszcze raz', async () => {
  const {p, auth} = player()
  await buy(auth)
  const z = only()
  let broken = true
  onPaid('bez-reklam', () => {
    if (broken) throw new Error('bum')
    had.push('dane')
  })
  expect((await hook('checkout.session.completed', sessionOf(z))).status).toBe(500)
  expect(z.status).toBe('czeka')
  broken = false
  expect((await hook('checkout.session.completed', sessionOf(z))).status).toBe(200)
  expect(had).toEqual(['dane'])
  expect(owns(g.game, p.id, 'bez-reklam')).toBe(true)
})

it('zakup przeżywa restart i nowy świat', async () => {
  const {p, auth} = player()
  await buy(auth)
  await hook('checkout.session.completed', sessionOf(only()))
  const {store} = g.world
  g = new TestGame(store)
  expect(owns(g.game, p.id, 'bez-reklam')).toBe(true)
  g.world.save()
  store.startOver([], 99)
  expect(store.all<Zakup>('zakup')).toMatchObject([{player: p.id, status: 'zaplacone'}])
})

it('hamulec puszcza tyle, ile ma, a sieć domowa IPv6 to jedno miejsce', () => {
  const h = new Hamulec(2, 1000)
  expect([h.bierz('a', 0), h.bierz('a', 10), h.bierz('a', 20), h.bierz('b', 20)]).toEqual([true, true, false, true])
  expect(h.wolno('a', 500)).toBe(false)
  expect(h.bierz('a', 1005)).toBe(true)
  const from = (ip: string): string => skad({headers: {'x-real-ip': ip}, socket: {}} as never)
  expect(from('2001:db8:1:2:aaaa::1')).toBe(from('2001:db8:1:2:bbbb::9'))
  expect(from('2001:db8::aaaa:0:0:1')).toBe(from('2001:db8::bbbb:0:0:1'))
  expect(from('2001:db8:1:2::1')).not.toBe(from('2001:db8:1:3::1'))
  expect(from('1.2.3.4')).toBe('1.2.3.4')
})

it('ceny mieszczą się w tym, co przyjmuje Stripe, i dobrze się czytają', () => {
  const least = {pln: 200, eur: 50, usd: 50}
  for (const price of Object.values(CENY))
    for (const [w, min] of Object.entries(least)) expect(price[w as 'pln']).toBeGreaterThanOrEqual(min)
  expect(kwotaTekstem(200, 'pln', 'pl-PL').replace(/\s/g, ' ')).toBe('2,00 zł')
  expect(kwotaTekstem(499, 'eur', 'en-GB')).toBe('€4.99')
  expect(kwotaTekstem(100, 'usd', 'en-GB')).toBe('$1.00')
  expect([walutaKraju('pl'), walutaKraju('de'), walutaKraju('us'), walutaKraju('')]).toEqual(['pln', 'eur', 'usd', 'usd'])
  expect(deliver).toBeTypeOf('function')
})

it('bez kluczy nie ma kasy ani przycisków', async () => {
  const keys = KLUCZE as {stripe: string | null}
  const services = async (): Promise<unknown> => (await fetch(`${base}/api/uslugi`)).json()
  expect(await services()).toMatchObject({kasa: true, kasaProbna: true, banery: false})
  const old = keys.stripe
  keys.stripe = null
  try {
    expect(await services()).toMatchObject({kasa: false, banery: false})
    expect((await buy(player().auth)).status).toBe(404)
    expect((await hook('checkout.session.completed', {})).status).toBe(404)
  } finally {
    keys.stripe = old
  }
})

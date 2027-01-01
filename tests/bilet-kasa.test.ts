import {createHash} from 'node:crypto'
import {createServer, type Server} from 'node:http'
import {afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi} from 'vitest'

// Klucze czyta się raz, przy wczytaniu pliku, więc muszą być wcześniej niż importy
const SECRET = vi.hoisted(() => {
  process.env.STRIPE_SECRET_KEY = 'sk_test_udawany'
  process.env.STRIPE_WEBHOOK_SECRET = 'whsec_udawany'
  process.env.STRIPE_API = 'http://127.0.0.1:1'
  process.env.RESEND_API_KEY = 're_udawany'
  process.env.MAIL_FROM = 'Wykolejka <gra@example.com>'
  process.env.ADRES = 'https://gra.test'
  process.env.ADMIN_KLUCZ = 'haslo-do-panelu-w-testach'
  return 'whsec_udawany'
})

/** Kroki sprzedaży, które poszłyby do statystyk */
const kroki = vi.hoisted((): string[] => [])
vi.mock('../src/server/analityka.ts', async original => ({
  ...(await original<typeof import('../src/server/analityka.ts')>()),
  zdarzenie: (nazwa: string, {co = '', ile = 1, grosze = 0}: {co?: string; ile?: number; grosze?: number} = {}) =>
    void kroki.push([nazwa, co, ile === 1 ? '' : ile, grosze || ''].join(' ').trim().replaceAll(/ +/g, ' '))
}))

import {AtrapaStripe, podpis, type Zdarzenie} from '../scripts/atrapa-stripe.ts'
import {api} from '../src/server/api/index.ts'
import {obchod} from '../src/server/api/kasa.ts'
import {koniecBiletu, maBilet, mojBilet} from '../src/server/bilet-stan.ts'
import {pilnuj} from '../src/server/bilet-zdarzenia.ts'
import {podaruj} from '../src/server/bilet.ts'
import {KLUCZE} from '../src/server/klucze.ts'
import {zrobKody} from '../src/server/kody.ts'
import {createAccount} from '../src/server/konta.ts'
import {handOverPurchases, merge} from '../src/server/laczenie.ts'
import {Store} from '../src/server/store.ts'
import type {Player} from '../src/server/types.ts'
import {eraseEverything} from '../src/server/usuwanie.ts'
import type {Zakup} from '../src/server/zakupy.ts'
import {CENA_BILETU} from '../src/shared/bilet.ts'
import {zaMiesiecy} from '../src/shared/terminy.ts'
import {nasluchuj} from './nasluch.ts'
import {TestGame} from './pomoc.ts'

const DAY = 24 * 60 * 60_000
const HOUR = 60 * 60_000
const CENA = CENA_BILETU.pln
const START = Date.UTC(2027, 0, 10, 12)

let servers: Server[] = []
let base = ''
let g: TestGame
let store: Store
let stripe: AtrapaStripe
/** Wiadomości od Stripe, które jeszcze nie doszły */
let poczta: Zdarzenie[] = []
let who = 0

beforeAll(async () => {
  const listen = async (run: Parameters<typeof createServer>[1]): Promise<string> => {
    const server = createServer(run!)
    servers.push(server)
    return nasluchuj(server)
  }
  const fake = await listen((req, res) => {
    let text = ''
    req.on('data', part => (text += part))
    req.on('end', () => {
      const [status, body] = stripe.api(req.method!, req.url!.replace('/v1/', ''), Object.fromEntries(new URLSearchParams(text)))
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

beforeEach(() => {
  vi.useFakeTimers({toFake: ['Date'], now: START})
  vi.spyOn(console, 'log').mockReturnValue()
  store = new Store(':memory:')
  g = new TestGame(store)
  poczta = []
  stripe = new AtrapaStripe(e => poczta.push(e))
})
afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
})

interface Ktos {
  p: Player
  auth: Record<string, string>
  key: string
}
/** Każdy ma w tych testach inny numer i adres, bo hamulce pamiętają je między testami */
function gosc(): Ktos {
  const key = `klucz-do-biletu-${++who}-abcdefgh`
  for (let i = 0; i < who; i++) g.world.newId()
  const hash = createHash('sha256').update(key).digest('hex')
  return {p: g.join(hash), auth: {authorization: `Bearer ${key}`, 'x-real-ip': `10.1.${who >> 8}.${who & 255}`}, key: hash}
}
function konto(): Ktos {
  const one = gosc()
  createAccount(g.game, one.p, one.key, 'Test', [{kind: 'mail', id: `osoba${who}@example.com`}])
  return one
}

const post = (path: string, auth: Record<string, string>, body: object = {}): Promise<Response> =>
  fetch(`${base}/api/${path}`, {method: 'POST', headers: auth, body: JSON.stringify(body)})
const errorOf = async (answer: Response): Promise<string> => ((await answer.json()) as {error: string}).error

async function dorecz(e: Zdarzenie): Promise<void> {
  const body = JSON.stringify({id: e.id, type: e.type, livemode: false, data: {object: e.object}})
  const answer = await fetch(`${base}/api/kasa/webhook`, {method: 'POST', headers: {'stripe-signature': podpis(body, SECRET)}, body})
  expect(answer.status).toBe(200)
}
const chwila = (): Promise<unknown> => new Promise(done => setTimeout(done, 15))
/** Rozmowa z Stripe toczy się sama w tle: czekamy, aż obie strony skończą, i dostarczamy wszystko po kolei */
async function spokoj(): Promise<void> {
  let quiet = 0
  while (quiet < 3) {
    const e = poczta.shift()
    if (e) await dorecz(e)
    const before = stripe.pytania.length
    await chwila()
    quiet = poczta.length || stripe.pytania.length > before ? 0 : quiet + 1
  }
}

async function zamow({auth}: Ktos, product: 'bilet' | 'bilet-raz' = 'bilet', currency = 'pln'): Promise<string> {
  const answer = await post('kasa/kup', auth, {product, currency, lang: 'pl', agree: true})
  expect(answer.status).toBe(200)
  return [...stripe.sesje.keys()].at(-1)!
}
async function kup(k: Ktos, product: 'bilet' | 'bilet-raz' = 'bilet'): Promise<void> {
  stripe.zaplac(await zamow(k, product))
  await spokoj()
}
const sub = (): string => [...stripe.umowy.keys()].at(-1)!
const zakupy = (): Zakup[] => [...g.world.zakupy.values()]
const intent = (i = -1): string => [...stripe.platnosci.keys()].at(i)!
const do_ = (p: Player): number => koniecBiletu(g.game, g.world.bilety.get(p.id)!)
const until = (p: Player): number | undefined => mojBilet(g.game, p.id)?.until
const koniecOkresu = (): number => stripe.umowy.get(sub())!.end * 1000
/** Serwer padł i wstał: wszystko, co ważne, musi być w bazie */
function restart(): void {
  g.world.save()
  g = new TestGame(store)
}
async function zegar(at: number): Promise<void> {
  vi.setSystemTime(at)
  pilnuj(g.game)
  await spokoj()
}

describe('kupowanie', () => {
  it('abonament zamawia się z ceną z serwera, odnawiany co miesiąc, a dane jadą z umową', async () => {
    const k = konto()
    const {form} = stripe.sesje.get(await zamow(k))!
    expect(form).toMatchObject({
      mode: 'subscription',
      'line_items[0][price_data][unit_amount]': String(CENA),
      'line_items[0][price_data][currency]': 'pln',
      'line_items[0][price_data][recurring][interval]': 'month',
      'subscription_data[metadata][gra]': 'wykolejka',
      'subscription_data[metadata][gracz]': String(k.p.id),
      'subscription_data[metadata][produkt]': 'bilet',
      'adaptive_pricing[enabled]': 'false'
    })
    expect(form['subscription_data[description]']!.length).toBeLessThanOrEqual(500)
    expect(Object.keys(form).some(name => name.startsWith('payment_intent_data'))).toBe(false)
    expect(maBilet(g.game, k.p.id)).toBe(false)
  })

  it('jeden miesiąc to zwykła płatność, bez niczego, co się powtarza', async () => {
    const {form} = stripe.sesje.get(await zamow(konto(), 'bilet-raz'))!
    expect(form).toMatchObject({mode: 'payment', 'payment_intent_data[metadata][produkt]': 'bilet-raz'})
    expect(Object.keys(form).some(name => name.includes('recurring') || name.startsWith('subscription_data'))).toBe(false)
  })

  it('bez konta serwer nie sprzedaje żadnego z nich', async () => {
    const k = gosc()
    for (const product of ['bilet', 'bilet-raz']) {
      const answer = await post('kasa/kup', k.auth, {product, currency: 'pln', lang: 'pl', agree: true})
      expect(answer.status).toBe(409)
      expect(await errorOf(answer)).toMatch(/zaloguj/)
    }
    expect(stripe.sesje.size).toBe(0)
  })

  it('bez logowania na serwerze nie ma biletów, nawet gdy jest kasa', async () => {
    const k = konto()
    const keys = KLUCZE as {resend: string | null}
    const {resend} = keys
    keys.resend = null
    try {
      const answer = await post('kasa/kup', k.auth, {product: 'bilet', currency: 'pln', lang: 'pl', agree: true})
      expect(answer.status).toBe(409)
      expect(await (await fetch(`${base}/api/uslugi`)).json()).toMatchObject({kasa: true, bilet: false})
      expect((await post('bilet/kod', k.auth, {code: 'WYKOLEJKA-AAAA-AAAA'})).status).toBe(404)
    } finally {
      keys.resend = resend
    }
    expect(await (await fetch(`${base}/api/uslugi`)).json()).toMatchObject({kasa: true, bilet: true})
  })

  it('bilet działa po zapłacie do końca okresu ze Stripe, także po powtórzonych wiadomościach i restarcie', async () => {
    const k = konto()
    stripe.zaplac(await zamow(k))
    const all = [...poczta, ...poczta, ...poczta]
    poczta = all
    await spokoj()
    expect(until(k.p)).toBe(koniecOkresu())
    expect(mojBilet(g.game, k.p.id)).toMatchObject({abonament: {stan: 'trwa', amount: CENA, currency: 'pln', next: koniecOkresu()}})
    expect(zakupy()).toHaveLength(1)
    expect(zakupy()[0]).toMatchObject({status: 'zaplacone', product: 'bilet', intent: intent(), sub: sub(), test: true})
    restart()
    expect(maBilet(g.game, k.p.id)).toBe(true)
    expect(until(k.p)).toBe(koniecOkresu())
  })

  it('rachunek może przyjść przed wiadomością o kasie', async () => {
    const k = konto()
    stripe.zaplac(await zamow(k))
    poczta.reverse()
    expect(poczta[0]!.type).toBe('invoice.paid')
    await spokoj()
    expect(zakupy()).toHaveLength(1)
    expect(until(k.p)).toBe(koniecOkresu())
  })

  it('druga umowa dla tej samej osoby kończy się od razu, a pieniądze wracają', async () => {
    const k = konto()
    const first = await zamow(k)
    // Ta sama osoba otwiera kasę jeszcze raz w innej walucie, a stara strona została otwarta obok
    stripe.sesje.get(first)!.status = 'complete'
    const second = structuredClone(stripe.sesje.get(first)!)
    stripe.sesje.get(first)!.status = 'open'
    stripe.zaplac(first)
    await spokoj()
    const nr = 'drugi-numer'
    second.id = 'cs_druga'
    second.status = 'open'
    for (const key of Object.keys(second.form)) if (key.endsWith('[nr]')) second.form[key] = nr
    second.metadata.nr = nr
    stripe.sesje.set(second.id, second)
    stripe.zaplac(second.id)
    await spokoj()
    const [, other] = [...stripe.umowy.values()]
    expect(other!.status).toBe('canceled')
    expect(stripe.oddane(intent())).toBe(CENA)
    expect([...stripe.umowy.values()][0]!.status).toBe('active')
    expect(maBilet(g.game, k.p.id)).toBe(true)
    expect((await post('kasa/kup', k.auth, {product: 'bilet', currency: 'pln', lang: 'pl', agree: true})).status).toBe(409)
    expect((await post('kasa/kup', k.auth, {product: 'bilet-raz', currency: 'pln', lang: 'pl', agree: true})).status).toBe(409)
  })

  it('kupione miesiące ustawiają się jeden za drugim, najwyżej na rok naprzód', async () => {
    const k = konto()
    for (let i = 1; i <= 12; i++) {
      await kup(k, 'bilet-raz')
      expect(Math.abs(until(k.p)! - zaMiesiecy(START, i))).toBeLessThan(4 * DAY)
      vi.setSystemTime(Date.now() + 2 * HOUR)
    }
    const answer = await post('kasa/kup', k.auth, {product: 'bilet-raz', currency: 'pln', lang: 'pl', agree: true})
    expect(await errorOf(answer)).toMatch(/rok naprzód/)
  })
})

describe('odnawianie', () => {
  it('następna opłata przedłuża bilet, a spóźniona i powtórzona wiadomość niczego nie psuje', async () => {
    const k = konto()
    await kup(k)
    const end = koniecOkresu()
    // Rachunek zamyka się dopiero po godzinie, a bilet w tym czasie działa
    await zegar(end + HOUR)
    expect(maBilet(g.game, k.p.id)).toBe(true)
    stripe.nastepny(sub())
    poczta = [...poczta, ...poczta]
    await spokoj()
    expect(until(k.p)).toBe(koniecOkresu())
    expect(koniecOkresu()).toBeGreaterThan(end)
    expect(zakupy()).toHaveLength(2)
    expect(zakupy().map(z => z.intent)).toEqual([...stripe.platnosci.keys()])
  })

  it('gdy wiadomość o odnowieniu w ogóle nie doszła, gra sama pyta Stripe', async () => {
    const k = konto()
    await kup(k)
    const end = koniecOkresu()
    vi.setSystemTime(end + HOUR)
    stripe.nastepny(sub())
    poczta = []
    await zegar(end + 4 * HOUR)
    expect(until(k.p)).toBe(koniecOkresu())
    expect(zakupy()).toHaveLength(2)
  })

  it('nieudana opłata: bilet działa jeszcze tydzień, potem umowa się kończy i nikt już nic nie pobierze', async () => {
    const k = konto()
    await kup(k)
    const end = koniecOkresu()
    vi.setSystemTime(end + HOUR)
    stripe.nastepny(sub(), false)
    poczta = [...poczta, ...poczta]
    await spokoj()
    expect(mojBilet(g.game, k.p.id)).toMatchObject({abonament: {stan: 'zalega', pay: expect.stringContaining('/stripe/rachunek/')}})
    const said = g.events('dymek').filter(e => JSON.stringify(e).includes('nie przepuścił'))
    expect(said).toHaveLength(1)
    await zegar(end + 6 * DAY)
    expect(maBilet(g.game, k.p.id)).toBe(true)
    expect(stripe.umowy.get(sub())!.status).toBe('past_due')
    await zegar(end + 7 * DAY + HOUR)
    expect(maBilet(g.game, k.p.id)).toBe(false)
    expect(stripe.umowy.get(sub())!.status).toBe('canceled')
    expect(g.events('dymek').some(e => JSON.stringify(e).includes('Nie udało się pobrać opłaty'))).toBe(true)
  })

  it('dopłata w czasie zwłoki przywraca wszystko, a po jej końcu daje pełny miesiąc', async () => {
    const k = konto()
    await kup(k)
    const end = koniecOkresu()
    vi.setSystemTime(end + HOUR)
    stripe.nastepny(sub(), false)
    await spokoj()
    vi.setSystemTime(end + 3 * DAY)
    stripe.doplac(stripe.umowy.get(sub())!.latest_invoice)
    await spokoj()
    expect(mojBilet(g.game, k.p.id)).toMatchObject({until: koniecOkresu(), abonament: {stan: 'trwa'}})
    // Następny miesiąc przepada, a człowiek dopłaca dopiero, gdy umowy już nie ma
    const second = koniecOkresu()
    vi.setSystemTime(second + HOUR)
    stripe.nastepny(sub(), false)
    await spokoj()
    await zegar(second + 8 * DAY)
    expect(maBilet(g.game, k.p.id)).toBe(false)
    const late = second + 9 * DAY
    vi.setSystemTime(late)
    stripe.doplac(stripe.umowy.get(sub())!.latest_invoice)
    await spokoj()
    expect(until(k.p)).toBe(zaMiesiecy(late, 1))
    expect(mojBilet(g.game, k.p.id)!.abonament).toBeNull()
  })

  it('stara wiadomość o nieudanej opłacie po udanej nic nie zmienia', async () => {
    const k = konto()
    await kup(k)
    vi.setSystemTime(koniecOkresu() + HOUR)
    stripe.nastepny(sub(), false)
    const failed = poczta.filter(e => e.type === 'invoice.payment_failed')
    poczta = []
    stripe.doplac(stripe.umowy.get(sub())!.latest_invoice)
    poczta.push(...failed)
    await spokoj()
    expect(mojBilet(g.game, k.p.id)!.abonament!.stan).toBe('trwa')
  })
})

describe('rezygnacja', () => {
  it('zostaje do końca opłaconego miesiąca, da się ją cofnąć i Stripe o wszystkim wie', async () => {
    const k = konto()
    await kup(k)
    const end = koniecOkresu()
    expect((await post('bilet/rezygnuj', k.auth)).status).toBe(200)
    await spokoj()
    expect(stripe.umowy.get(sub())!.cancel_at_period_end).toBe(true)
    expect(mojBilet(g.game, k.p.id)).toMatchObject({until: end, abonament: {stan: 'konczy', next: end}})
    expect((await post('bilet/wznow', k.auth)).status).toBe(200)
    await spokoj()
    expect(stripe.umowy.get(sub())!.cancel_at_period_end).toBe(false)
    expect(mojBilet(g.game, k.p.id)!.abonament!.stan).toBe('trwa')
    await post('bilet/rezygnuj', k.auth)
    await spokoj()
    vi.setSystemTime(end + 1000)
    stripe.nastepny(sub())
    await spokoj()
    await zegar(end + 60_000)
    expect(maBilet(g.game, k.p.id)).toBe(false)
    expect(stripe.platnosci.size).toBe(1)
    expect(g.world.abonamenty.values().next().value).toMatchObject({done: true})
    // I można kupić od nowa
    await kup(k)
    expect(maBilet(g.game, k.p.id)).toBe(true)
  })

  it('Stripe milczy, serwer pada, a rezygnacja i tak dochodzi', async () => {
    vi.spyOn(console, 'error').mockReturnValue()
    const k = konto()
    await kup(k)
    stripe.cisza = /subscriptions/
    expect((await post('bilet/rezygnuj', k.auth)).status).toBe(200)
    await spokoj()
    expect(stripe.umowy.get(sub())!.cancel_at_period_end).toBe(false)
    restart()
    expect(mojBilet(g.game, k.p.id)!.abonament!.stan).toBe('konczy')
    stripe.cisza = null
    await zegar(START + HOUR)
    expect(stripe.umowy.get(sub())!.cancel_at_period_end).toBe(true)
  })

  it('wznowienie, którego Stripe nie przyjął, nie udaje, że się udało', async () => {
    vi.spyOn(console, 'error').mockReturnValue()
    const k = konto()
    await kup(k)
    await post('bilet/rezygnuj', k.auth)
    await spokoj()
    stripe.cisza = /subscriptions/
    expect((await post('bilet/wznow', k.auth)).status).toBe(409)
    expect(mojBilet(g.game, k.p.id)!.abonament!.stan).toBe('konczy')
    stripe.cisza = null
    await zegar(START + HOUR)
    expect(stripe.umowy.get(sub())!.cancel_at_period_end).toBe(true)
  })

  it('opłata, która przeszła mimo rezygnacji, wraca w całości', async () => {
    vi.spyOn(console, 'error').mockReturnValue()
    const k = konto()
    await kup(k)
    const end = koniecOkresu()
    stripe.cisza = /subscriptions/
    await post('bilet/rezygnuj', k.auth)
    await spokoj()
    vi.setSystemTime(end + HOUR)
    stripe.nastepny(sub())
    stripe.cisza = null
    await spokoj()
    expect(stripe.oddane(intent())).toBe(CENA)
    expect(stripe.oddane(intent(0))).toBe(0)
    expect(stripe.umowy.get(sub())!.status).toBe('canceled')
    expect(maBilet(g.game, k.p.id)).toBe(false)
  })

  it('kto rezygnuje już po końcu miesiąca, w czasie zwłoki, kończy umowę od ręki', async () => {
    const k = konto()
    await kup(k)
    vi.setSystemTime(koniecOkresu() + 20 * 60_000)
    await post('bilet/rezygnuj', k.auth)
    await spokoj()
    expect(stripe.umowy.get(sub())!.status).toBe('canceled')
    expect(maBilet(g.game, k.p.id)).toBe(false)
  })

  it('koniec ustawiony przez właściciela w panelu Stripe też widać w grze', async () => {
    const k = konto()
    await kup(k)
    stripe.api('POST', `subscriptions/${sub()}`, {cancel_at_period_end: 'true'})
    await spokoj()
    expect(mojBilet(g.game, k.p.id)!.abonament!.stan).toBe('konczy')
    stripe.zakoncz(sub())
    await spokoj()
    expect(mojBilet(g.game, k.p.id)).toMatchObject({until: koniecOkresu(), abonament: null})
  })
})

describe('pieniądze wracają', () => {
  it('odstąpienie w 14 dni kończy umowę i oddaje za niewykorzystane dni', async () => {
    const k = konto()
    await kup(k)
    const [start, end] = [START, koniecOkresu()]
    vi.setSystemTime(start + 10 * DAY)
    const {undo} = mojBilet(g.game, k.p.id)!
    const back = Math.ceil((CENA * (end - start - 10 * DAY)) / (end - start))
    expect(undo).toMatchObject({back, currency: 'pln', abonament: true})
    expect((await post('bilet/odstap', k.auth)).status).toBe(200)
    await spokoj()
    expect(stripe.oddane(intent())).toBe(back)
    expect(stripe.umowy.get(sub())!.status).toBe('canceled')
    expect(maBilet(g.game, k.p.id)).toBe(false)
    expect(zakupy()[0]).toMatchObject({status: 'zwrot', why: 'odstapienie', back})
    expect((await post('bilet/odstap', k.auth)).status).toBe(409)
  })

  it('po 14 dniach nie ma już od czego odstąpić, a dwa odstąpienia w miesiącu robią przerwę', async () => {
    const k = konto()
    await kup(k, 'bilet-raz')
    vi.setSystemTime(START + 15 * DAY)
    expect((await post('bilet/odstap', k.auth)).status).toBe(409)
    expect(mojBilet(g.game, k.p.id)!.undo).toBeUndefined()
    for (let i = 0; i < 2; i++) {
      await kup(k, 'bilet-raz')
      expect((await post('bilet/odstap', k.auth)).status).toBe(200)
      await spokoj()
    }
    // Miesiąc, który jeszcze nie ruszył, wraca w całości
    expect(stripe.oddane(intent())).toBe(CENA)
    expect(maBilet(g.game, k.p.id)).toBe(true)
    const answer = await post('kasa/kup', k.auth, {product: 'bilet', currency: 'pln', lang: 'pl', agree: true})
    expect(await errorOf(answer)).toMatch(/przerwę/)
  })

  it('pełny zwrot z panelu Stripe zabiera bilet i kończy umowę, a zwrot dawnego miesiąca nie', async () => {
    const k = konto()
    await kup(k)
    vi.setSystemTime(koniecOkresu() + HOUR)
    stripe.nastepny(sub())
    await spokoj()
    stripe.oddaj(intent(0))
    await spokoj()
    expect(maBilet(g.game, k.p.id)).toBe(true)
    expect(stripe.umowy.get(sub())!.status).toBe('active')
    stripe.oddaj(intent())
    await spokoj()
    expect(maBilet(g.game, k.p.id)).toBe(false)
    expect(stripe.umowy.get(sub())!.status).toBe('canceled')
  })

  it('spór wstrzymuje bilet i umowę; wygrany oddaje resztę czasu, przegrany nie', async () => {
    const k = konto()
    await kup(k)
    const end = koniecOkresu()
    vi.setSystemTime(START + 5 * DAY)
    stripe.spor(intent())
    await spokoj()
    expect(maBilet(g.game, k.p.id)).toBe(false)
    expect(stripe.umowy.get(sub())!.status).toBe('canceled')
    const won = START + 60 * DAY
    vi.setSystemTime(won)
    stripe.rozstrzygnij(intent(), true)
    await spokoj()
    expect(do_(k.p)).toBe(won + end - START - 5 * DAY)
    stripe.spor(intent())
    await spokoj()
    stripe.rozstrzygnij(intent(), false)
    await spokoj()
    expect(maBilet(g.game, k.p.id)).toBe(false)
    expect(stripe.oddane(intent())).toBe(0)
  })

  it('spór, który przyszedł przed wiadomością o zapłacie, też kończy umowę', async () => {
    const k = konto()
    stripe.zaplac(await zamow(k))
    stripe.spor(intent())
    poczta.reverse()
    await spokoj()
    expect(maBilet(g.game, k.p.id)).toBe(false)
    expect(stripe.umowy.get(sub())!.status).toBe('canceled')
  })

  it('zwrot, przy którym Stripe milczy, czeka w bazie', async () => {
    vi.spyOn(console, 'error').mockReturnValue()
    const k = konto()
    await kup(k)
    stripe.cisza = /./
    await post('bilet/odstap', k.auth)
    await spokoj()
    restart()
    expect(zakupy()[0]).toMatchObject({status: 'do-zwrotu'})
    expect(stripe.umowy.get(sub())!.status).toBe('active')
    stripe.cisza = null
    await zegar(START + HOUR)
    expect(stripe.umowy.get(sub())!.status).toBe('canceled')
  })
})

describe('statystyki sprzedaży', () => {
  const sprzedaz = (): string[] => kroki.splice(0).filter(k => /^(?:bez-konta|kasa|zamowienie|zakup|zwrot|bilet|porzucone)-probny /.test(k))
  beforeEach(() => void kroki.splice(0))

  it('widać w nich każdy krok raz, a odnowienie nie udaje nowego zamówienia', async () => {
    const k = konto()
    await post('analityka/kasa', k.auth, {co: 'bilet', konto: false})
    await post('analityka/kasa', k.auth, {co: 'bilet', konto: true})
    await post('analityka/kasa', k.auth, {co: 'nie-ma-takiej-rzeczy'})
    await kup(k)
    expect(sprzedaz()).toEqual([
      'bez-konta-probny bilet',
      'kasa-probny bilet',
      `zamowienie-probny bilet ${CENA}`,
      `zakup-probny bilet ${CENA}`
    ])

    vi.setSystemTime(koniecOkresu() + HOUR)
    stripe.nastepny(sub())
    poczta = [...poczta, ...poczta]
    await spokoj()
    expect(sprzedaz()).toEqual([`zakup-probny bilet-dalej ${CENA}`])

    for (const co of ['rezygnuj', 'rezygnuj', 'wznow']) {
      await post(`bilet/${co}`, k.auth)
      await spokoj()
    }
    expect(sprzedaz()).toEqual(['bilet-probny rezygnacja', 'bilet-probny powrot'])

    const end = koniecOkresu()
    vi.setSystemTime(end + HOUR)
    stripe.nastepny(sub(), false)
    poczta = [...poczta, ...poczta]
    await spokoj()
    await zegar(end + 7 * DAY + HOUR)
    expect(sprzedaz()).toEqual(['bilet-probny odmowa-banku', 'bilet-probny koniec:zalega', 'bilet-probny wygasl'])
  })

  it('odstąpienie, zwrot i kod też zostawiają ślad', async () => {
    const k = konto()
    await kup(k, 'bilet-raz')
    sprzedaz()
    vi.setSystemTime(START + 2 * DAY)
    await post('bilet/odstap', k.auth)
    await spokoj()
    const [odstapienie, zwrot] = sprzedaz()
    expect(odstapienie).toBe('bilet-probny odstapienie')
    expect(zwrot).toMatch(/^zwrot-probny bilet-raz \d+$/)
    expect(Number(zwrot!.split(' ')[2])).toBeLessThan(CENA)
    const [kod] = zrobKody(g.game, 1, {months: 3, most: 1})
    await post('bilet/kod', k.auth, {code: kod!.code})
    expect(sprzedaz()).toEqual(['bilet-probny kod 3'])
  })
})

describe('czas z kodów', () => {
  it('stoi za opłaconym i przesuwa się przy każdym odnowieniu', async () => {
    const k = konto()
    podaruj(g.game, k.p.id, 'kod', 'kod-1', 1)
    const gift = until(k.p)! - START
    // Po tygodniu ktoś kupuje abonament: reszta prezentu czeka
    vi.setSystemTime(START + 7 * DAY)
    await kup(k)
    const potem = (): number => mojBilet(g.game, k.p.id)!.potem!
    expect(until(k.p)).toBe(koniecOkresu())
    expect(potem()).toBeCloseTo(gift - 7 * DAY, -4)
    for (let i = 0; i < 3; i++) {
      // Rachunek przychodzi dwie godziny po końcu miesiąca, a w tym czasie prezent już ruszył
      vi.setSystemTime(koniecOkresu() + 2 * HOUR)
      stripe.nastepny(sub())
      await spokoj()
      expect(potem()).toBeCloseTo(gift - 7 * DAY, -4)
    }
    await post('bilet/rezygnuj', k.auth)
    await spokoj()
    const end = koniecOkresu()
    expect(do_(k.p)).toBeCloseTo(end + gift - 7 * DAY, -4)
    await zegar(end + 60_000)
    expect(mojBilet(g.game, k.p.id)).toMatchObject({abonament: null})
    expect(do_(k.p)).toBeCloseTo(end + gift - 7 * DAY, -4)
  })

  it('kupiony miesiąc idzie przed podarowanym, a oddany go nie zabiera', async () => {
    const k = konto()
    podaruj(g.game, k.p.id, 'dar', 'dar-1', 3)
    const gift = until(k.p)!
    await kup(k, 'bilet-raz')
    expect(g.world.bilety.get(k.p.id)!.czas.find(c => c.rodzaj === 'raz')!.from).toBe(START)
    expect(until(k.p)).toBeGreaterThan(gift + 27 * DAY)
    await post('bilet/odstap', k.auth)
    await spokoj()
    expect(Math.abs(until(k.p)! - gift)).toBeLessThan(DAY)
  })
})

describe('gracz znika albo łączy dwie postacie', () => {
  it('usunięcie konta kończy umowę i oddaje niewykorzystany czas', async () => {
    const k = konto()
    await kup(k)
    const [kod] = zrobKody(g.game, 1, {months: 1, most: 5})
    await post('bilet/kod', k.auth, {code: kod!.code})
    const end = koniecOkresu()
    vi.setSystemTime(START + 20 * DAY)
    eraseEverything(g.game, k.p, 'miejsce')
    await spokoj()
    expect(stripe.umowy.get(sub())!.status).toBe('canceled')
    expect(stripe.oddane(intent())).toBe(Math.ceil((CENA * (end - Date.now())) / (end - START)))
    expect(g.world.bilety.size).toBe(0)
    expect(JSON.stringify([store.all('abonament'), store.all('kod'), store.all('bilet')])).not.toContain(`"player":${k.p.id}`)
    // Spóźnione odnowienie usuniętej postaci wraca w całości
    const u = stripe.umowy.get(sub())!
    u.status = 'active'
    vi.setSystemTime(end + HOUR)
    stripe.nastepny(sub())
    await spokoj()
    expect(stripe.oddane(intent())).toBe(CENA)
    expect(g.world.bilety.size).toBe(0)
  })

  it('kto usunął konto przy otwartej kasie, nie zostaje z umową', async () => {
    const k = konto()
    const id = await zamow(k)
    stripe.cisza = /expire|checkout/
    eraseEverything(g.game, k.p)
    await chwila()
    stripe.cisza = null
    stripe.zaplac(id)
    await spokoj()
    expect(stripe.umowy.get(sub())!.status).toBe('canceled')
    expect(stripe.oddane(intent())).toBe(CENA)
  })

  it('umowa gracza, którego nie ma w tej kopii świata, kończy się, a pieniądze wracają', async () => {
    const k = konto()
    stripe.zaplac(await zamow(k))
    const world = new Store(':memory:')
    store = world
    g = new TestGame(world)
    await spokoj()
    expect(stripe.umowy.get(sub())!.status).toBe('canceled')
    expect(stripe.oddane(intent())).toBe(CENA)
  })

  it('wpłata sprzed powrotu do starszej kopii bazy odtwarza bilet', async () => {
    const k = konto()
    stripe.zaplac(await zamow(k))
    g.world.zakupy.clear()
    await spokoj()
    expect(until(k.p)).toBe(koniecOkresu())
    g.world.zakupy.clear()
    g.world.abonamenty.clear()
    g.world.bilety.clear()
    vi.setSystemTime(koniecOkresu() + HOUR)
    stripe.nastepny(sub())
    await spokoj()
    expect(until(k.p)).toBe(koniecOkresu())
  })

  /** Druga postać z dziesięcioma minutami gry, więc da się ją połączyć */
  const dorosla = (k: Ktos): Ktos => {
    k.p.level = 3
    k.p.grane = 3600
    return k
  }

  it('z dwóch abonamentów zostaje jeden, a opłacony czas drugiego czeka za nim', async () => {
    const [to, from] = [dorosla(konto()), dorosla(konto())]
    await kup(to)
    const mine = sub()
    vi.setSystemTime(START + 10 * DAY)
    await kup(from)
    const his = sub()
    const left = stripe.umowy.get(his)!.end * 1000 - Date.now()
    merge(g.game, to.p, from.p, to.p)
    expect(JSON.stringify([...g.world.abonamenty.values(), ...g.world.bilety.values()])).not.toContain(`"player":${from.p.id}`)
    await zegar(Date.now())
    expect(stripe.umowy.get(mine)!.status).toBe('active')
    expect(stripe.umowy.get(his)!.status).toBe('canceled')
    const b = mojBilet(g.game, to.p.id)!
    expect(b.until).toBe(stripe.umowy.get(mine)!.end * 1000)
    expect(b.potem).toBeCloseTo(left, -4)
    // Odnowienie zostawionej umowy dalej działa i niczego nie zabiera
    vi.setSystemTime(b.until + HOUR)
    stripe.nastepny(mine)
    await spokoj()
    expect(mojBilet(g.game, to.p.id)).toMatchObject({until: stripe.umowy.get(mine)!.end * 1000})
    expect(mojBilet(g.game, to.p.id)!.potem).toBeCloseTo(left, -4)
  })

  it('abonament wcielonej postaci odnawia się dalej u tej, która została', async () => {
    const [to, from] = [dorosla(konto()), dorosla(konto())]
    podaruj(g.game, to.p.id, 'kod', 'kod-7', 1)
    podaruj(g.game, from.p.id, 'kod', 'kod-7', 1)
    await kup(from)
    merge(g.game, to.p, from.p, to.p)
    // Ten sam kod na obu postaciach liczy się raz
    expect(g.world.bilety.get(to.p.id)!.czas.filter(c => c.rodzaj === 'kod')).toHaveLength(1)
    vi.setSystemTime(koniecOkresu() + HOUR)
    stripe.nastepny(sub())
    await spokoj()
    expect(until(to.p)).toBe(koniecOkresu())
    expect(stripe.umowy.get(sub())!.status).toBe('active')
  })

  it('wybór jednej z postaci zabiera bilet ze sobą', () => {
    const [to, from] = [gosc(), gosc()]
    podaruj(g.game, from.p.id, 'kod', 'kod-3', 3)
    handOverPurchases(g.game, from.p, to.p)
    expect(maBilet(g.game, to.p.id)).toBe(true)
    expect(maBilet(g.game, from.p.id)).toBe(false)
  })
})

describe('kody', () => {
  it('działa bez konta, raz na osobę, także wpisany małymi literami i bez kresek', async () => {
    const k = gosc()
    const [kod] = zrobKody(g.game, 1, {months: 3, most: 2})
    expect(kod!.code).toMatch(/^WYKOLEJKA-[ACDEFGHJKLMNPQRTUVWXY3479]{4}-[ACDEFGHJKLMNPQRTUVWXY3479]{4}$/)
    const answer = await post('bilet/kod', k.auth, {code: ` ${kod!.code.toLowerCase().replaceAll('-', ' ')} `})
    expect(await answer.json()).toMatchObject({months: 3, bilet: {until: zaMiesiecy(START, 3), abonament: null}})
    expect(await errorOf(await post('bilet/kod', k.auth, {code: kod!.code}))).toMatch(/już u ciebie/)
    const short = gosc()
    expect((await post('bilet/kod', short.auth, {code: kod!.code.slice(10)})).status).toBe(200)
    expect(await errorOf(await post('bilet/kod', gosc().auth, {code: kod!.code}))).toMatch(/wykorzystał/)
    restart()
    expect(g.world.kody.get(kod!.id)!.used).toHaveLength(2)
  })

  it('przeterminowany i wyłączony nie działa', async () => {
    const [old, off] = zrobKody(g.game, 2, {months: 1, most: 9, until: START + DAY})
    off!.revoked = START
    vi.setSystemTime(START + 2 * DAY)
    expect(await errorOf(await post('bilet/kod', gosc().auth, {code: old!.code}))).toMatch(/ważność/)
    expect(await errorOf(await post('bilet/kod', gosc().auth, {code: off!.code}))).toMatch(/już nie działa/)
  })

  it('zgadywanie kończy się po kilku próbach, a dobry kod nie zużywa limitu', async () => {
    const k = gosc()
    const good = zrobKody(g.game, 12, {months: 1, most: 1})
    for (const one of good.slice(0, 10)) expect((await post('bilet/kod', k.auth, {code: one.code})).status).toBe(200)
    const tries = []
    for (let i = 0; i < 12; i++) tries.push((await post('bilet/kod', k.auth, {code: 'WYKOLEJKA-AAAA-AAAA'})).status)
    expect(tries.filter(s => s === 409)).toHaveLength(8)
    expect(tries.at(-1)).toBe(429)
    expect((await post('bilet/kod', k.auth, {code: good[11]!.code})).status).toBe(429)
    // Z jednego miejsca też nie da się zgadywać bez końca, choćby co chwilę z nowej postaci
    let wrong = 0
    for (let i = 0; i < 10; i++) {
      const other = gosc()
      for (let j = 0; j < 4; j++)
        if ((await post('bilet/kod', {...other.auth, 'x-real-ip': '10.9.9.9'}, {code: 'WYKOLEJKA-CCCC-CCCC'})).status === 409) wrong++
    }
    expect(wrong).toBe(25)
    for (const junk of [null, 7, {}, 'x'.repeat(500), 'WYKOLEJKA-OOOO-1111'])
      expect((await post('bilet/kod', gosc().auth, {code: junk})).status).toBe(409)
  })

  it('bez postaci nie ma czego wpisywać', async () => {
    expect((await post('bilet/kod', {}, {code: 'WYKOLEJKA-AAAA-AAAA'})).status).toBe(401)
    expect((await post('bilet/rezygnuj', {})).status).toBe(401)
    expect((await post('bilet/rezygnuj', gosc().auth)).status).toBe(409)
  })
})

describe('co daje', () => {
  it('reklam nie ma, dopóki bilet działa, a zakup na zawsze zostaje osobno', async () => {
    const k = konto()
    const ads = async (): Promise<boolean> =>
      !((await (await fetch(`${base}/api/reklamy`, {headers: k.auth})).json()) as {bezReklam: boolean}).bezReklam
    expect(await ads()).toBe(true)
    podaruj(g.game, k.p.id, 'dar', 'dar-1', 1)
    expect(await ads()).toBe(false)
    expect(g.game.meOf(k.p)).toMatchObject({bezReklam: false, bilet: {abonament: null}})
    await zegar(START + 40 * DAY)
    expect(await ads()).toBe(true)
    expect(g.game.meOf(k.p).bilet).toBeNull()
  })

  it('znaczek przy imieniu widzą inni i znika razem z biletem', async () => {
    const k = konto()
    expect(g.game.playerInfo(k.p).bilet).toBeUndefined()
    g.sent.length = 0
    podaruj(g.game, k.p.id, 'dar', 'dar-1', 1)
    expect(g.events('gracze').at(-1)![1][0]).toMatchObject({id: k.p.id, bilet: true})
    g.game.say(k.p.id, 'cześć')
    expect(g.events('czat').at(-1)!.at(-1)).toBe(true)
    await zegar(START + 40 * DAY)
    expect(g.game.playerInfo(k.p).bilet).toBeUndefined()
    expect(g.events('dymek').filter(e => JSON.stringify(e).includes('się skończył'))).toHaveLength(1)
  })

  it('nowy świat nie gubi biletu, umowy ani kodów', async () => {
    const k = konto()
    await kup(k)
    zrobKody(g.game, 1, {months: 1, most: 1})
    g.world.save()
    store.startOver([{id: k.p.id}], 99)
    expect(store.all('bilet')).toHaveLength(1)
    expect(store.all('abonament')).toHaveLength(1)
    expect(store.all('kod')).toHaveLength(1)
  })
})

describe('/admin/bilety', () => {
  let cookie = ''
  const strona = async (): Promise<string> => (await fetch(`${base}/admin/bilety`, {headers: {cookie}})).text()
  /** Wysyła formularz jak przeglądarka: z żetonem wziętym ze strony */
  async function wyslij(co: string, pola: Record<string, string>): Promise<Response> {
    const zeton = /name="zeton" value="([\w-]+)"/.exec(await strona())![1]!
    return fetch(`${base}/admin/${co}`, {
      method: 'POST',
      redirect: 'manual',
      headers: {cookie},
      body: new URLSearchParams({zeton, ...pola})
    })
  }
  beforeEach(async () => {
    const answer = await fetch(`${base}/admin/wejdz`, {
      method: 'POST',
      redirect: 'manual',
      headers: {'x-real-ip': '10.77.0.1'},
      body: new URLSearchParams({haslo: 'haslo-do-panelu-w-testach'})
    })
    cookie = answer.headers.get('set-cookie')!.split(';')[0]!
  })

  it('robi kody, pokazuje je od razu do skopiowania i wyłącza jeden z nich', async () => {
    const answer = await wyslij('zrob-kody', {miesiace: '3', ile: '4', osob: '20', do: '2027-02-01', dopisek: 'stream <b>'})
    expect([answer.status, answer.headers.get('location')]).toEqual([303, '/admin/bilety'])
    const kody = [...g.world.kody.values()]
    expect(kody).toHaveLength(4)
    expect(kody[0]).toMatchObject({months: 3, most: 20, note: 'stream <b>', until: Date.UTC(2027, 1, 1, 22, 59, 59)})
    const text = await strona()
    expect(/<textarea[^>]*>([^<]*)<\/textarea>/.exec(text)![1]!.trim().split('\n')).toEqual(kody.map(k => k.code))
    expect(text).toContain('stream &lt;b&gt;')
    expect(text).not.toContain('<script')

    const k = gosc()
    expect((await post('bilet/kod', k.auth, {code: kody[0]!.code})).status).toBe(200)
    expect((await wyslij('wylacz-kod', {kod: String(kody[0]!.id)})).status).toBe(303)
    expect(await errorOf(await post('bilet/kod', gosc().auth, {code: kody[0]!.code}))).toMatch(/już nie działa/)
    // Kto zdążył, temu bilet zostaje
    expect(maBilet(g.game, k.p.id)).toBe(true)
    expect((await wyslij('wylacz-kod', {kod: String(kody[0]!.id)})).status).toBe(409)
  })

  it.each<Record<string, string>>([
    {miesiace: '2', ile: '1', osob: '1'},
    {miesiace: '1', ile: '0', osob: '1'},
    {miesiace: '1', ile: '501', osob: '1'},
    {miesiace: '1', ile: '1.5', osob: '1'},
    {miesiace: '1', ile: '1', osob: ''},
    {miesiace: '1', ile: '1', osob: '1', do: '2027-01-09'},
    {miesiace: '1', ile: '1', osob: '1', do: 'jutro'}
  ])('nie robi kodów z byle czego: %o', async pola => {
    expect((await wyslij('zrob-kody', pola)).status).toBe(409)
    expect(g.world.kody.size).toBe(0)
  })

  it('daje bilet po numerze albo imieniu, a przy dwóch takich samych imionach pyta o numer', async () => {
    const [ala, ela, druga] = [gosc(), gosc(), gosc()]
    ala.p.name = 'Ala'
    ela.p.name = druga.p.name = 'Ela <i>'
    expect((await wyslij('daj-bilet', {gracz: ' ala ', miesiace: '1'})).status).toBe(303)
    expect(until(ala.p)).toBe(zaMiesiecy(START, 1))
    const dwie = await wyslij('daj-bilet', {gracz: 'Ela <i>', miesiace: '1'})
    expect(dwie.status).toBe(409)
    const text = await dwie.text()
    expect(text).toContain(String(ela.p.id))
    expect(text).toContain(String(druga.p.id))
    expect(text).not.toContain('<i>')
    expect((await wyslij('daj-bilet', {gracz: String(ela.p.id), miesiace: '12'})).status).toBe(303)
    expect(until(ela.p)).toBe(zaMiesiecy(START, 12))
    expect((await wyslij('daj-bilet', {gracz: 'nikt taki', miesiace: '1'})).status).toBe(409)
    expect(maBilet(g.game, druga.p.id)).toBe(false)
    restart()
    expect(maBilet(g.game, ela.p.id)).toBe(true)
  })

  it('liczy, kto ma bilet i skąd, a próbne abonamenty trzyma poza sumą', async () => {
    const [a, b, c] = [konto(), konto(), gosc()]
    await kup(a)
    await kup(b)
    podaruj(g.game, c.p.id, 'kod', 'kod-1', 1)
    expect((await post('bilet/rezygnuj', b.auth)).status).toBe(200)
    await spokoj()
    const text = (await strona()).replaceAll(/\s+/g, ' ')
    const wiersz = (name: string): string | undefined => new RegExp(`<td>${name}</td> ?<td>([^<]*)</td>`).exec(text)?.[1]
    expect([wiersz('abonament'), wiersz('z kodu'), wiersz('jeden miesiąc'), wiersz('od nas')]).toEqual(['2', '1', '0', '0'])
    expect([wiersz('nowe'), wiersz('zrezygnowano albo skończone'), wiersz('w tym rezygnacja')]).toEqual(['2', '1', '1'])
    expect(text).toContain('Kasa ma klucze próbne')
    expect(text).toMatch(/Próbne, poza sumą: 14,99 zł/)
    for (const u of g.world.abonamenty.values()) delete u.test
    expect((await strona()).replaceAll(/\s+/g, ' ')).toMatch(/PLN, po 14,99 zł<\/td> ?<td>1<\/td> ?<td>14,99 zł/)
  })

  it('bez żetonu z formularza nic nie robi', async () => {
    const body = new URLSearchParams({miesiace: '1', ile: '1', osob: '1'})
    expect((await fetch(`${base}/admin/zrob-kody`, {method: 'POST', redirect: 'manual', headers: {cookie}, body})).status).toBe(403)
    expect((await fetch(`${base}/admin/zrob-kody`, {method: 'POST', redirect: 'manual', body})).status).toBe(303)
    expect(g.world.kody.size).toBe(0)
  })
})

describe('wiadomości ze Stripe giną', () => {
  for (const product of ['bilet', 'bilet-raz'] as const)
    it(`${product} i tak działa, a wiadomości po czasie niczego nie dokładają`, async () => {
      const k = konto()
      stripe.zaplac(await zamow(k, product))
      const spoznione = poczta.splice(0)
      await obchod(g.game)
      await spokoj()
      expect(maBilet(g.game, k.p.id)).toBe(true)
      expect(zakupy()).toMatchObject([{product, status: 'zaplacone', intent: intent(), amount: CENA}])
      expect(g.world.abonamenty.size).toBe(product === 'bilet' ? 1 : 0)
      const przed = until(k.p)!
      poczta.push(...spoznione)
      await spokoj()
      // Rachunek abonamentu poprawia tylko godzinę, w tym samym dniu
      const koniec = product === 'bilet' ? koniecOkresu() : przed
      expect(until(k.p)).toBe(koniec)
      expect(Math.abs(przed - koniec)).toBeLessThan(DAY)
      expect(zakupy()).toHaveLength(1)
      restart()
      expect(until(k.p)).toBe(koniec)
    })
})

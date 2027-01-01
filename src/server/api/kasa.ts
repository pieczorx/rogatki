import {randomUUID} from 'node:crypto'
import {CENY, jestProduktem, jestWaluta, type Produkt, RACHUNEK} from '../../shared/ceny.ts'
import {addressOf} from '../../shared/i18n/adresy.ts'
import {isLang, type LangId} from '../../shared/i18n/jezyki.ts'
import {nieMa} from '../abonament.ts'
import {rachunekOdrzucony, rachunekOplacony, umowaZmieniona, wplata} from '../bilet-zdarzenia.ts'
import type {Game} from '../game.ts'
import {KLUCZE, ORIGIN} from '../klucze.ts'
import {inside, napis, podpisane, stripe, type Thing} from '../stripe.ts'
import type {Player} from '../types.ts'
import {
  addPurchase,
  closeTill,
  disputeClosed,
  disputed,
  findPurchase,
  forgotten,
  known,
  kwotaSieZgadza,
  OURS,
  owns,
  paid,
  refundFailed,
  refunded,
  refusal,
  setIntent,
  tooEarly,
  type Zakup
} from '../zakupy.ts'
import {Hamulec, skad, skrotMiejsca} from './hamulec.ts'
import {body, json, type Prosba, type Trasa} from './index.ts'

const HOUR = 60 * 60_000
/** Stripe pozwala od 30 minut do doby. Tyle ma gracz na znalezienie karty. */
const OPEN_MS = HOUR
/** Zostawia czas na dokończenie płatności na stronie, którą otwieramy drugi raz */
const SPARE_MS = 10 * 60_000

const perPlayer = new Hamulec(12, HOUR)
const perPlace = new Hamulec(60, HOUR)
const buying = new Set<number>()

/** /api/kasa/… : Stripe Checkout i jego webhook */
export const kasa: Trasa = ask => {
  const [, what] = /^\/api\/kasa\/([a-z]+)$/.exec(ask.url.pathname) ?? []
  if (!what || !KLUCZE.stripe || !KLUCZE.stripeWebhook) return false
  const {method} = ask.req
  if (what === 'webhook' && method === 'POST') return webhook(ask, KLUCZE.stripeWebhook)
  if (what === 'kup' && method === 'POST') return buy(ask)
  if (what === 'stan' && method === 'GET') return state(ask)
  return false
}

const no = ({res}: Prosba, status: number, error: string): true => {
  json(res, status, {error})
  return true
}

// --- Zakup ---

async function buy(ask: Prosba): Promise<true> {
  const {req, res, game: g, player: p} = ask
  if (!p) return no(ask, 401, 'Najpierw wejdź do gry')
  const wish = JSON.parse(String(await body(req, 2048))) as Record<string, unknown> | null
  const {product, currency, lang, agree, ref} = wish ?? {}
  if (!jestProduktem(product) || !jestWaluta(currency) || !isLang(lang)) return no(ask, 400, 'Nie ma takiej rzeczy')
  if (ref !== undefined && (typeof ref !== 'string' || !/^[\w-]{1,40}$/.test(ref))) return no(ask, 400, 'Nie ma takiej rzeczy')
  // Bez tej zgody po zapłacie zostawałoby 14 dni na zwrot rzeczy, której nie da się oddać
  if (agree !== true) return no(ask, 400, 'Zaznacz zgodę, bez niej nie możemy nic sprzedać')
  if (owns(g, p.id, product, ref)) return no(ask, 409, 'To już jest kupione')
  const from = skrotMiejsca(req)
  const why = refusal(g, p, product, ref, from)
  if (why) return no(ask, 409, why)
  if (buying.has(p.id)) return no(ask, 429, 'Kasa już liczy, chwila')
  buying.add(p.id)
  try {
    const now = Date.now()
    const open = [...g.world.zakupy.values()].filter(z => z.status === 'czeka' && z.player === p.id && z.product === product && z.session)
    // Drugi raz ta sama strona płatności: jedną sesję da się zapłacić tylko raz
    const same = open.find(z => z.ref === ref && z.currency === currency && z.url && z.until! > now + SPARE_MS)
    if (same) {
      json(res, 200, {url: same.url, nr: same.nr})
      return true
    }
    if (!perPlace.bierz(skad(req)) || !perPlayer.bierz(String(p.id))) return no(ask, 429, 'Za dużo prób naraz. Spróbuj za godzinę.')
    // Najwyżej jedna otwarta kasa na osobę: inaczej dałoby się zapłacić za kilka rzeczy, z których wolno mieć jedną
    for (const z of open) if (!(await closeTill(g, z))) return no(ask, 409, 'Poprzednia wpłata jest jeszcze w drodze. Daj jej chwilę.')
    const made = await session(p, product, ref, currency, lang)
    if (typeof made === 'string') return no(ask, 409, made)
    g.world.save()
    json(res, 200, {url: made.url, nr: made.nr})
  } catch (error) {
    console.error('[kasa] sesja', error instanceof Error ? error.message : error)
    no(ask, 502, 'Kasa nie odpowiada. Spróbuj za chwilę.')
  } finally {
    buying.delete(p.id)
  }
  return true

  async function session(
    who: Player,
    what: Produkt,
    about: string | undefined,
    money: Zakup['currency'],
    tongue: LangId
  ): Promise<Zakup | string> {
    const nr = randomUUID()
    const amount = CENY[what][money]
    const until = Date.now() + OPEN_MS
    const [name, description, agreed] = RACHUNEK[tongue][what]
    const back = `${ORIGIN}${addressOf('gra', tongue)}?kasa=`
    // Te same dane przy sesji i przy płatności, bo zwroty przychodzą już bez numeru sesji
    const meta = {gra: OURS, nr, gracz: who.id, produkt: what, ref: about}
    const tagged = (prefix: string): Record<string, string | number | undefined> =>
      Object.fromEntries(Object.entries(meta).map(([k, v]) => [`${prefix}[${k}]`, v]))
    const coMiesiac = what === 'bilet'
    const opis = `${name}. ${agreed}`
    const made = await stripe(
      'checkout/sessions',
      {
        mode: coMiesiac ? 'subscription' : 'payment',
        locale: tongue === 'pl' ? 'pl' : 'en-GB',
        client_reference_id: nr,
        'line_items[0][quantity]': 1,
        'line_items[0][price_data][currency]': money,
        'line_items[0][price_data][unit_amount]': amount,
        'line_items[0][price_data][product_data][name]': name,
        'line_items[0][price_data][product_data][description]': description,
        ...tagged('metadata'),
        // Dane umowy Stripe przepisuje na każdy następny rachunek, więc odnowienie też wie, czyje jest
        ...(coMiesiac
          ? {
              'line_items[0][price_data][recurring][interval]': 'month',
              ...tagged('subscription_data[metadata]'),
              'subscription_data[description]': opis
            }
          : {...tagged('payment_intent_data[metadata]'), 'payment_intent_data[description]': opis}),
        // Walutę wybrało się u nas, a przeliczona kwota nie zgadzałaby się z ceną
        'adaptive_pricing[enabled]': false,
        expires_at: Math.floor(until / 1000),
        success_url: back + nr,
        cancel_url: `${back}nie`
      },
      nr
    )
    const id = napis(made.id)
    const url = napis(made.url)
    if (!id || !url) throw new Error('Stripe nie oddał adresu płatności')
    // Zanim Stripe odpowiedział, ktoś mógł zająć ostatnie miejsce. Adresu tej strony nikt już nie pozna.
    const late = refusal(g, who, what, about, from)
    if (late) return late
    return addPurchase(g, {
      nr,
      session: id,
      product: what,
      player: who.id,
      ...(about !== undefined && {ref: about}),
      amount,
      currency: money,
      status: 'czeka',
      at: Date.now(),
      url,
      until,
      from
    })
  }
}

/** Po powrocie z kasy gra pyta, czy pieniądze już doszły. Adres powrotu sam niczego nie daje. */
function state(ask: Prosba): true {
  const nr = ask.url.searchParams.get('nr')
  const z = ask.player && findPurchase(ask.game, one => one.nr === nr && one.player === ask.player!.id)
  if (!z) return no(ask, 404, 'Nie ma takiego zakupu')
  void dopytaj(ask.game, z)
  json(ask.res, 200, {status: z.status, product: z.product, ref: z.ref ?? null})
  return true
}

// --- Gdy wiadomość o wpłacie się spóźnia albo zginęła ---

/** Przeglądarka po powrocie z kasy pyta co chwilę, a Stripe nie musi odpowiadać na każde z tych pytań */
const PYTAJ_CO_MS = 5_000
const OBCHOD_MS = 60_000
const pytane = new WeakMap<Zakup, number>()

/** Pyta Stripe, co z otwartą stroną płatności, i robi z odpowiedzią to samo, co webhook. Kto pierwszy, ten wydaje rzecz. */
export async function dopytaj(g: Game, z: Zakup, now = Date.now()): Promise<void> {
  // Zła kwota czeka na człowieka, a następne miesiące biletu nie mają swojej strony płatności
  if (z.status !== 'czeka' || !z.session || z.trouble || now - (pytane.get(z) ?? 0) < PYTAJ_CO_MS) return
  pytane.set(z, now)
  try {
    const s = await stripe(`checkout/sessions/${z.session}`, null)
    const typ = s.status === 'expired' ? 'expired' : s.status === 'complete' && s.payment_status === 'paid' ? 'completed' : null
    if (!typ) return
    apply(g, `checkout.session.${typ}`, s, s.livemode === false)
    g.world.save()
  } catch (error) {
    // Strona z innych kluczy, na przykład próbnych. Gdyby ktoś ją jednak opłacił, webhook odtworzy zakup.
    if (nieMa(error)) forgotten(g, z)
    else console.error('[kasa] nie wiem, co z wpłatą', z.nr, error instanceof Error ? error.message : error)
  }
}

/** Po kolei, żeby długa lista czekających nie zalała Stripe pytaniami */
export async function obchod(g: Game): Promise<void> {
  for (const z of g.world.zakupy.values()) await dopytaj(g, z)
}

export function dopytujOften(game: () => Game): void {
  if (!KLUCZE.stripe) return
  let trwa = false
  const ruszaj = async (): Promise<void> => {
    if (trwa) return
    trwa = true
    await obchod(game()).finally(() => (trwa = false))
  }
  void ruszaj()
  setInterval(() => void ruszaj(), OBCHOD_MS).unref()
}

// --- Webhook: tędy zwykle przychodzi wiadomość, że ktoś zapłacił ---

async function webhook(ask: Prosba, secret: string): Promise<true> {
  const {req, res, game: g} = ask
  const raw = await body(req, 512 * 1024)
  if (!podpisane(raw, req.headers['stripe-signature'], secret)) return no(ask, 400, 'podpis')
  const event = inside(JSON.parse(String(raw)))
  apply(g, napis(event.type) ?? '', inside(inside(event.data).object), event.livemode === false)
  // Dopiero zapisane jest przyjęte: po każdej innej odpowiedzi Stripe przyśle to samo jeszcze raz
  g.world.save()
  json(res, 200, {ok: true})
  return true
}

export function apply(g: Game, type: string, o: Thing, test: boolean): void {
  const intent = napis(o.payment_intent)
  const byPayment = (): Zakup | undefined => (intent ? findPurchase(g, z => z.intent === intent) : undefined)

  switch (type) {
    case 'checkout.session.completed':
    case 'checkout.session.async_payment_succeeded': {
      // BLIK i karta płacą od razu, a zwykły przelew dopiero za parę dni i wtedy przyjdzie druga wiadomość
      if (o.payment_status !== 'paid') return
      const z = known(g, inside(o.metadata), napis(o.id) ?? '', o.amount_total, o.currency, test)
      if (!z) return
      if (!kwotaSieZgadza(g, z, o.amount_total, o.currency)) return
      const umowa = napis(o.subscription)
      if (umowa) {
        wplata(g, z, {sub: umowa, invoice: napis(o.invoice)}, test)
        return
      }
      if (test) z.test = true
      if (intent && !z.intent) setIntent(g, z, intent)
      const fresh = z.status === 'czeka'
      paid(g, z, intent)
      if (fresh) console.log('[kasa] wpłata', z.nr, z.product, z.amount, z.currency, 'gracz', z.player, test ? '(próbna)' : '')
      return
    }
    case 'checkout.session.expired':
    case 'checkout.session.async_payment_failed': {
      const z = findPurchase(g, one => one.session === o.id)
      if (z) forgotten(g, z)
      return
    }
    case 'charge.refunded': {
      // Część kwoty oddaje się z panelu Stripe z grzeczności i rzecz zostaje
      if (o.refunded !== true) return
      const z = byPayment() ?? known(g, inside(o.metadata), '', o.amount, o.currency, test)
      if (z) refunded(g, z, intent)
      // Płatność za abonament nie ma naszych danych, a jej numer poznajemy dopiero po chwili
      else if (intent) tooEarly(g, intent)
      return
    }
    case 'refund.failed': {
      const z = byPayment()
      if (z) refundFailed(g, z, napis(o.failure_reason) ?? '?')
      return
    }
    case 'charge.dispute.created':
    case 'charge.dispute.closed': {
      const id = napis(o.id)
      const status = napis(o.status) ?? ''
      // `warning_…` to pytanie banku, a nie zabrane pieniądze
      if (!id || !intent || status.startsWith('warning')) return
      const z = byPayment()
      if (z && type.endsWith('created')) disputed(g, z, id)
      else if (z) disputeClosed(g, z, id, status === 'won')
      else if (status !== 'won') tooEarly(g, intent, id)
      return
    }
    case 'invoice.paid':
      return rachunekOplacony(g, o, test)
    case 'invoice.payment_failed':
    case 'invoice.payment_action_required':
      return rachunekOdrzucony(g, o)
    case 'customer.subscription.updated':
    case 'customer.subscription.deleted':
      return umowaZmieniona(g, o, type.endsWith('deleted'))
  }
}

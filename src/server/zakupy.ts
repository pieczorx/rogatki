import {jestProduktem, jestWaluta, type Produkt, type Waluta} from '../shared/ceny.ts'
import type {Game} from './game.ts'
import {krokSprzedazy} from './sprzedaz.ts'
import {inside, lista, napis, stripe, StripeError, type Thing} from './stripe.ts'
import type {Player} from './types.ts'

export type {Produkt} from '../shared/ceny.ts'

/**
 * `czeka` na wpłatę, `zaplacone` i wydane, `spor` z bankiem (rzecz zabrana, aż się skończy), `do-zwrotu`: pieniądze mają
 * wrócić, a `zwrot`: wróciły. Ze `zwrot` nie ma już powrotu.
 */
export type StanZakupu = 'czeka' | 'zaplacone' | 'spor' | 'do-zwrotu' | 'zwrot'

/** Każdy zakup zapisujemy, zanim cokolwiek damy, żeby powtórzony webhook niczego nie podwoił */
export interface Zakup {
  id: number
  /** Losowy numer, który jedzie do Stripe i wraca w zdarzeniach; `id` mógłby się powtórzyć po powrocie do kopii bazy */
  nr: string
  /** Numer sesji Stripe */
  session: string
  product: Produkt
  player: number
  /** Dla banera: jego numer */
  ref?: string
  /** W najmniejszej jednostce waluty */
  amount: number
  currency: Waluta
  status: StanZakupu
  at: number
  /** Otwarta strona płatności i do kiedy działa */
  url?: string
  until?: number
  /** Skrót miejsca, z którego przyszło zamówienie; potrzebny do limitu banerów i kasowany razem z nim */
  from?: string
  /** Numer płatności w Stripe: po nim przychodzą zwroty i spory */
  intent?: string
  /** Przy abonamencie: jego numer w Stripe, rachunek za ten miesiąc i sam miesiąc, od kiedy do kiedy */
  sub?: string
  invoice?: string
  od?: number
  do?: number
  /** Kupione kluczami próbnymi, czyli za nic */
  test?: boolean
  /** Spór, który już się rozstrzygnął na naszą korzyść */
  won?: string
  /** Ile oddać, gdy nie wszystko: kto odstępuje w trakcie miesiąca, płaci za dni, które już minęły */
  back?: number
  /** Dlaczego oddajemy i co na to Stripe, gdy się nie udało */
  why?: string
  trouble?: string
}

type Paid = (g: Game, p: Player, z: Zakup) => void
/** Napis znaczy, że nie ma już czego dać, więc pieniądze mają wrócić */
type Give = (g: Game, p: Player, z: Zakup) => string | void
const DELIVER: Partial<Record<Produkt, Give>> = {}
const TAKE: Partial<Record<Produkt, Paid>> = {}
type Ask = (g: Game, p: Player, ref: string | undefined, from: string) => string | null
const MAY: Partial<Record<Produkt, Ask>> = {}

/** Część gry, która sprzedaje, mówi tu, co się dzieje po zapłacie. Po wygranym sporze woła się to drugi raz. */
export const onPaid = (product: Produkt, run: Give): void => void (DELIVER[product] = run)
/** Co zabrać, gdy pieniądze wracają do gracza albo bank się o nie spiera. Po przegranym sporze woła się to drugi raz. */
export const onBack = (product: Produkt, run: Paid): void => void (TAKE[product] = run)
/** Powód, dla którego tej rzeczy nie da się teraz kupić */
export const onAsk = (product: Produkt, run: Ask): void => void (MAY[product] = run)
export const deliver = (g: Game, p: Player, z: Zakup): string | void => DELIVER[z.product]?.(g, p, z)
export const refusal = (g: Game, p: Player, product: Produkt, ref: string | undefined, from: string): string | null =>
  MAY[product]?.(g, p, ref, from) ?? null

const save = (g: Game, z: Zakup): void => g.world.touch('zakup', z)

/** Następny miesiąc abonamentu, który Stripe pobrał sam: taki zakup nosi numer swojego rachunku */
const samSiePobral = (z: Omit<Zakup, 'id'>): boolean => z.product === 'bilet' && z.invoice === z.nr

/** Do statystyk. Odnowienia stoją osobno, bo nikt ich nie zamawiał. */
function policz(nazwa: string, z: Zakup, grosze = z.amount): void {
  const co = samSiePobral(z) ? 'bilet-dalej' : z.product
  krokSprzedazy(nazwa, {gracz: z.player || null, co, grosze, waluta: z.currency}, z.test)
}

export function addPurchase(g: Game, z: Omit<Zakup, 'id'>): Zakup {
  const full = {id: g.world.newId(), ...z}
  g.world.zakupy.set(full.id, full)
  save(g, full)
  if (!samSiePobral(full)) policz('zamowienie', full)
  return full
}

export function findPurchase(g: Game, fits: (z: Zakup) => boolean): Zakup | undefined {
  for (const z of g.world.zakupy.values()) if (fits(z)) return z
  return undefined
}

/** Na banery, a nie na bilet albo reklamy */
export const zaBaner = (z: Zakup): boolean => z.product === 'baner' || z.product === 'baner-dalej'
export const zaBilet = (z: Zakup): boolean => z.product === 'bilet' || z.product === 'bilet-raz'

/** Czy gracz ma to kupione i opłacone. Następnych miesięcy można mieć dowolnie dużo, więc żaden nie jest tym drugim takim samym. */
export const owns = (g: Game, player: number, product: Produkt, ref?: string): boolean =>
  product !== 'baner-dalej' &&
  product !== 'bilet' &&
  product !== 'bilet-raz' &&
  !!findPurchase(g, z => z.player === player && z.product === product && z.ref === ref && z.status === 'zaplacone')

/** Na wspólnym koncie Stripe bywają też inne sklepy właściciela; ich zdarzenia nas nie obchodzą */
export const OURS = 'wykolejka'

/** Zakup z danych, które sami wysłaliśmy do Stripe; nieznany odtwarza, bo pieniądze już wpłynęły */
export function known(g: Game, meta: Thing, session: string, amount: unknown, currency: unknown, test: boolean): Zakup | null {
  const nr = napis(meta.nr)
  if (meta.gra !== OURS || !nr) return null
  const old = findPurchase(g, z => z.nr === nr)
  if (old) return old
  const player = Number(meta.gracz)
  if (!Number.isSafeInteger(player) || !jestProduktem(meta.produkt) || !jestWaluta(currency) || typeof amount !== 'number') return null
  const ref = napis(meta.ref)
  return addPurchase(g, {
    nr,
    session,
    product: meta.produkt,
    player,
    ...(ref && {ref}),
    amount,
    currency,
    status: 'czeka',
    at: Date.now(),
    ...(test && {test})
  })
}

/** Zapłacono inną kwotę, niż stoi w zamówieniu: rzeczy nie wydajemy, niech spojrzy na to człowiek */
export function kwotaSieZgadza(g: Game, z: Zakup, amount: unknown, currency: unknown): boolean {
  if (amount === z.amount && currency === z.currency) return true
  z.trouble = `Kwota się nie zgadza: ${String(amount)} ${String(currency)}`
  save(g, z)
  console.error('[kasa]', z.nr, z.trouble)
  return false
}

/** Pieniądze doszły. Drugi raz ta sama wiadomość nic nie robi, a drugi raz zapłacona ta sama rzecz wraca do gracza. */
export function paid(g: Game, z: Zakup, intent: string | null): void {
  if (z.status !== 'czeka') return
  if (intent) z.intent = intent
  delete z.url
  const p = g.world.players.get(z.player)
  if (!p || owns(g, z.player, z.product, z.ref)) {
    policz('zakup', z)
    giveBack(g, z, p ? 'drugi-raz' : 'bez-gracza')
    return
  }
  // Od zapłaty, a nie od zamówienia, liczy się czas na odstąpienie od umowy
  z.at = Date.now()
  // Najpierw rzecz, potem stan: gdyby wydanie się wywróciło, Stripe przyśle to samo jeszcze raz
  const wrong = deliver(g, p, z)
  z.status = 'zaplacone'
  save(g, z)
  policz('zakup', z)
  if (wrong) giveBack(g, z, wrong)
}

const take = (g: Game, z: Zakup): void => {
  const p = g.world.players.get(z.player)
  if (p) TAKE[z.product]?.(g, p, z)
}

/** Pieniądze wróciły do gracza. Może przyjść przed wiadomością o zapłacie i wtedy ta druga już niczego nie wyda. */
export function refunded(g: Game, z: Zakup, intent: string | null): void {
  if (z.status === 'zwrot') return
  const had = z.status === 'zaplacone' || z.status === 'spor'
  // Zwrot przed wiadomością o zapłacie: wpłaty nikt nie policzył, więc nie ma czego odejmować
  if (z.status !== 'czeka') policz('zwrot', z, z.back)
  z.status = 'zwrot'
  if (intent) z.intent = intent
  delete z.url
  delete z.from
  delete z.trouble
  save(g, z)
  if (had) take(g, z)
}

/** Gracz zakwestionował płatność w banku */
export function disputed(g: Game, z: Zakup, dispute: string): void {
  if ((z.status !== 'zaplacone' && z.status !== 'czeka') || z.won === dispute) return
  const had = z.status === 'zaplacone'
  z.status = 'spor'
  save(g, z)
  policz('spor', z)
  if (had) take(g, z)
}

export function disputeClosed(g: Game, z: Zakup, dispute: string, won: boolean): void {
  if (!won) {
    refunded(g, z, null)
    return
  }
  z.won = dispute
  const p = g.world.players.get(z.player)
  // Kto w trakcie sporu usunął konto, ma w `back` tyle, ile dostałby bez niego
  const wrong = z.status !== 'spor' ? undefined : p ? deliver(g, p, z) : z.back && 'bez-gracza'
  if (z.status === 'spor') z.status = 'zaplacone'
  save(g, z)
  if (wrong) giveBack(g, z, wrong, z.back)
}

/** Zamyka stronę płatności, której już nikt nie zapłaci. False znaczy, że ktoś zdążył. */
export async function closeTill(g: Game, z: Zakup): Promise<boolean> {
  const path = `checkout/sessions/${z.session}`
  const {status} = await stripe(`${path}/expire`).catch(() => stripe(path, null))
  if (status !== 'expired') return false
  forgotten(g, z)
  return true
}

/** Nikt nie zapłacił w porę. Zapłaconego nie rusza, choćby ta wiadomość przyszła po fakcie. */
export function forgotten(g: Game, z: Zakup): void {
  if (z.status !== 'czeka') return
  policz('porzucone', z)
  g.world.zakupy.delete(z.id)
  g.world.forget('zakup', z.id)
}

// --- Numer płatności ---

/** Spory i zwroty sprzed wiadomości o zapłacie: przychodzą tylko z numerem płatności, więc trzeba je zapamiętać */
const EARLY = 'kasa-spory'
const EARLY_KEPT = 200
const ZWROCONE = 'zwrot'

/** `dispute` to numer sporu, a bez niego cała kwota po prostu wróciła */
export function tooEarly(g: Game, intent: string, dispute: string = ZWROCONE): void {
  const list = Object.entries({...g.world.noted<Record<string, string>>(EARLY, {}), [intent]: dispute})
  g.world.note(EARLY, Object.fromEntries(list.slice(-EARLY_KEPT)))
}

/** Znamy już numer płatności, a razem z nim to, co przyszło za wcześnie */
export function setIntent(g: Game, z: Zakup, intent: string): void {
  z.intent = intent
  save(g, z)
  const early = g.world.noted<Record<string, string>>(EARLY, {})[intent]
  if (early === ZWROCONE) refunded(g, z, intent)
  else if (early) disputed(g, z, early)
}

/** Rachunek za abonament nie mówi, którą płatnością go opłacono, a bez tego numeru nie ma jak oddać pieniędzy */
export async function askIntent(g: Game, z: Zakup): Promise<void> {
  if (z.intent || !z.invoice) return
  const {data} = await stripe(`invoice_payments?invoice=${z.invoice}&status=paid&limit=5`, null)
  const intent = lista(data)
    .map(one => napis(inside(one.payment).payment_intent))
    .find(Boolean)
  if (intent && !z.intent) setIntent(g, z, intent)
}

// --- Oddawanie pieniędzy ---

const busy = new WeakSet<Zakup>()

/** Oddaje pieniądze. Gdy Stripe akurat nie odpowiada, zakup zostaje `do-zwrotu` i próbuje dalej `refundWaiting`. */
export function giveBack(g: Game, z: Zakup, why: string, back = z.amount): void {
  // W sporze pieniądze trzyma już bank i to on je odda
  if (z.status === 'zwrot' || z.status === 'do-zwrotu' || z.status === 'spor') return
  z.status = 'do-zwrotu'
  z.why = why
  if (back < z.amount) z.back = back
  save(g, z)
  void refund(g, z)
}

export async function refund(g: Game, z: Zakup): Promise<void> {
  if (z.status !== 'do-zwrotu' || busy.has(z)) return
  busy.add(z)
  try {
    await askIntent(g, z)
    if (!z.intent) throw new Error('brak-numeru')
    // Właśnie się okazało, że ktoś oddał te pieniądze wcześniej, z panelu Stripe
    if ((z.status as StanZakupu) === 'zwrot') return
    if (z.back !== undefined && (await gaveBack(z))) return refunded(g, z, z.intent)
    // Ten sam zwrot da się zrobić tylko raz. Godzina w kluczu, bo pod starym Stripe powtarza też starą odmowę.
    const answer = await stripe(
      'refunds',
      {payment_intent: z.intent, amount: z.back, reason: 'requested_by_customer', 'metadata[nr]': z.nr},
      `zwrot-${z.nr}-${new Date().toISOString().slice(0, 13)}`
    )
    if (answer.status === 'failed' || answer.status === 'canceled') throw new Error(napis(answer.failure_reason) ?? 'odrzucony')
    refunded(g, z, z.intent)
  } catch (error) {
    if (error instanceof StripeError && error.code === 'charge_already_refunded') refunded(g, z, z.intent ?? null)
    else {
      z.trouble = error instanceof Error ? error.message : String(error)
      save(g, z)
      console.error('[kasa] zwrot się nie udał', z.nr, z.trouble)
    }
  } finally {
    busy.delete(z)
  }
}

/** Drugiego zwrotu części kwoty Stripe nie odmówi, więc po zerwanym połączeniu trzeba spojrzeć, czy pierwszy nie przeszedł */
async function gaveBack(z: Zakup): Promise<boolean> {
  const {data} = await stripe(`refunds?payment_intent=${z.intent}&limit=20`, null)
  const list = Array.isArray(data) ? (data as {status?: string; metadata?: {nr?: string}}[]) : []
  return list.some(r => r.metadata?.nr === z.nr && r.status !== 'failed' && r.status !== 'canceled')
}

/** Bank nie przyjął zwrotu, który już uznaliśmy za zrobiony: niech zobaczy to człowiek */
export function refundFailed(g: Game, z: Zakup, reason: string): void {
  z.trouble = `Bank odrzucił zwrot: ${reason}`
  save(g, z)
}

const RETRY_MS = 5 * 60_000
/** Najwolniejszy przelew dochodzi w dwa tygodnie; dłużej nie ma na co czekać */
const WAIT_MS = 30 * 24 * 60 * 60_000
const INTENT_MS = 3 * 24 * 60 * 60_000

export const noIntent = (error: unknown): void =>
  console.error('[kasa] nie znam numeru płatności za abonament', error instanceof Error ? error.message : error)

/** Zwroty, które się nie udały, ponawiają się same, także po restarcie, a porzucone zamówienia znikają */
export function refundWaiting(game: () => Game): void {
  setInterval(() => {
    const g = game()
    for (const z of g.world.zakupy.values())
      if (z.status === 'do-zwrotu') void refund(g, z)
      else if (z.status === 'zaplacone' && z.invoice && !z.intent && z.at > Date.now() - INTENT_MS) void askIntent(g, z).catch(noIntent)
      else if (z.at < Date.now() - WAIT_MS) forgotten(g, z)
  }, RETRY_MS).unref()
}

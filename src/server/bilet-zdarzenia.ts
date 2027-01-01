import {type Abonament, addAbonament, findAbonament, nieMa, policzUmowe, powiedz, saveAbonament, zamknij} from './abonament.ts'
import {koniecStalych} from './bilet-czas.ts'
import {bezGracza, pokaz, poprawDaty, powiedzKoniec, sprzataj, zaRachunek} from './bilet.ts'
import {maBilet, ZWLOKA_MS} from './bilet-stan.ts'
import {tell} from './banery.ts'
import type {Game} from './game.ts'
import {inside, lista, napis, stripe, type Thing} from './stripe.ts'
import {addPurchase, askIntent, findPurchase, known, kwotaSieZgadza, noIntent, OURS, paid, type Zakup} from './zakupy.ts'
import {jestWaluta} from '../shared/ceny.ts'

/** Co Stripe mówi o abonamentach i co robi zegar, gdy nic nie mówi. Wiadomości przychodzą w dowolnej kolejności i po kilka razy. */

const HOUR = 60 * 60_000
/** Rachunek za następny miesiąc Stripe zamyka po godzinie, więc wcześniej nie ma o co pytać */
const CISZA_MS = 3 * HOUR
const PYTAJ_CO_MS = 6 * HOUR
const TICK_MS = 60_000
/** Po skończonej umowie mogą jeszcze przyjść spóźnione wiadomości; potem jest już tylko historią */
const HISTORIA_MS = 400 * 24 * HOUR

// --- Zapłata ---

interface Miesiac {
  sub: string
  invoice: string | null
  od?: number
  do?: number
}

/** Zapłacony miesiąc abonamentu, pierwszy albo następny. Woła się to dla każdej wiadomości o tej samej wpłacie. */
export function wplata(g: Game, z: Zakup, {sub, invoice, od, do: until}: Miesiac, test: boolean): void {
  z.sub ??= sub
  if (invoice) z.invoice ??= invoice
  if (od !== undefined && until !== undefined) Object.assign(z, {od, do: until})
  if (test) z.test = true
  g.world.touch('zakup', z)
  const {player, amount, currency} = z
  const a = findAbonament(g, sub) ?? addAbonament(g, {sub, player, amount, currency, since: Date.now(), ...(test && {test})})
  if (z.status === 'czeka') {
    paid(g, z, null)
    console.log('[kasa] wpłata', z.nr, z.product, amount, currency, 'gracz', player, test ? '(próbna)' : '')
    // Nie ma komu dać biletu albo bank już się o niego spiera: następnego miesiąca nikt ma nie pobierać
    const after: string = z.status
    if (after !== 'zaplacone' && a.shut === undefined) zamknij(g, a, after === 'spor' ? 'spor' : 'bez-gracza')
  } else poprawDaty(g, z)
  void askIntent(g, z).catch(noIntent)
}

const sekundy = (v: unknown): number | undefined => (typeof v === 'number' && Number.isFinite(v) ? v * 1000 : undefined)

/** Numer umowy i nasze dane z rachunku; null, gdy to rachunek innego sklepu */
function zRachunku(o: Thing): {id: string; sub: string; meta: Thing} | null {
  const details = inside(inside(o.parent).subscription_details)
  const [id, sub] = [napis(o.id), napis(details.subscription)]
  const meta = inside(details.metadata)
  return id && sub && meta.gra === OURS ? {id, sub, meta} : null
}

/** `invoice.paid`: pierwszy miesiąc albo odnowienie */
export function rachunekOplacony(g: Game, o: Thing, test: boolean): void {
  const about = zRachunku(o)
  if (!about) return
  const {id, sub, meta} = about
  // Miesiąc stoi w pozycji rachunku, a `period_start` samego rachunku mówi o czymś innym
  const months = lista(inside(o.lines).data).map(line => inside(line.period))
  const last = months.reduce((a, b) => (Number(b.end) > Number(a.end ?? 0) ? b : a), {} as Thing)
  const month: Miesiac = {sub, invoice: id, od: sekundy(last.start), do: sekundy(last.end)}
  let z = zaRachunek(g, id)
  if (!z && o.billing_reason === 'subscription_create') {
    const first = known(g, meta, '', o.amount_paid, o.currency, test)
    if (!first || first.product !== 'bilet' || !kwotaSieZgadza(g, first, o.amount_paid, o.currency)) return
    z = first
  }
  if (!z) {
    if (!jestWaluta(o.currency) || typeof o.amount_paid !== 'number' || o.amount_paid <= 0) return
    // Umowa mogła od tamtej pory przejść na inną postać, więc numer wpisany przy zakupie liczy się na końcu
    const player = findAbonament(g, sub)?.player ?? findPurchase(g, one => one.sub === sub)?.player ?? Number(meta.gracz)
    z = addPurchase(g, {
      // Numer rachunku, a nie losowy: po powrocie do starszej kopii bazy ten sam miesiąc nie policzy się dwa razy
      nr: id,
      invoice: id,
      session: '',
      product: 'bilet',
      player: Number.isSafeInteger(player) ? player : 0,
      amount: o.amount_paid,
      currency: o.currency,
      status: 'czeka',
      at: Date.now()
    })
  }
  wplata(g, z, month, test)
}

/** `invoice.payment_failed` i `invoice.payment_action_required`: bank nie przepuścił opłaty za następny miesiąc */
export function rachunekOdrzucony(g: Game, o: Thing): void {
  const about = zRachunku(o)
  const a = about && findAbonament(g, about.sub)
  if (!about || !a || a.shut !== undefined || a.stop !== undefined) return
  const z = zaRachunek(g, about.id)
  if (z && z.status !== 'czeka') return
  const url = napis(o.hosted_invoice_url)
  const known = a.dlug?.rachunek === about.id ? a.dlug : undefined
  a.dlug = {at: known?.at ?? Date.now(), rachunek: about.id, ...(url && /^https?:\/\//.test(url) && {url})}
  saveAbonament(g, a)
  pokaz(g, a.player)
  if (known) return
  policzUmowe(a, 'odmowa-banku')
  tell(g, a.player, 'Bank nie przepuścił opłaty za bilet miesięczny. Zajrzyj do panelu biletu.', 'zle')
}

// --- Stan umowy ---

/** Stripe sam skończył umowę: minął ostatni opłacony miesiąc albo ktoś zamknął ją w jego panelu */
function koniecWStripe(g: Game, a: Abonament): void {
  if (a.shut !== undefined) return
  const {dlug, player} = a
  zamknij(g, a, 'stripe')
  const had = g.world.bilety.get(player)?.on
  pokaz(g, player)
  if (had && !maBilet(g, player)) powiedzKoniec(g, player, !!dlug)
}

const SKONCZONE: ReadonlySet<unknown> = new Set(['canceled', 'unpaid', 'incomplete_expired'])

/** `customer.subscription.updated` i `.deleted`. Koniec jest ostateczny, a o resztę pytamy, bo ta wiadomość mogła być stara. */
export function umowaZmieniona(g: Game, o: Thing, gone: boolean): void {
  const a = findAbonament(g, napis(o.id) ?? '')
  if (!a) return
  if (gone || SKONCZONE.has(o.status)) {
    if (a.shut !== undefined && !a.done) {
      a.done = true
      saveAbonament(g, a)
    }
    koniecWStripe(g, a)
    return
  }
  if (a.shut !== undefined) return
  a.sprawdz = true
  saveAbonament(g, a)
  void odswiez(g, a)
}

const asking = new WeakSet<Abonament>()

/** Pyta Stripe, jak jest naprawdę: po zmianie i wtedy, gdy wiadomość o opłacie nie przyszła na czas */
export async function odswiez(g: Game, a: Abonament): Promise<void> {
  if (a.shut !== undefined || asking.has(a)) return
  asking.add(a)
  try {
    const s = await stripe(`subscriptions/${a.sub}`, null)
    a.asked = Date.now()
    delete a.sprawdz
    saveAbonament(g, a)
    if (a.shut !== undefined) return
    if (SKONCZONE.has(s.status)) return koniecWStripe(g, a)
    const stops = s.cancel_at_period_end === true || typeof s.cancel_at === 'number'
    // Ktoś zrezygnował za gracza w panelu Stripe
    if (stops && a.stop === undefined && !a.powiedz) a.stop = Date.now()
    // A rezygnacji gracza nie cofa nikt poza nim
    if (!stops && a.stop !== undefined) {
      a.powiedz = true
      void powiedz(g, a)
    }
    const last = napis(s.latest_invoice)
    const z = last ? zaRachunek(g, last) : undefined
    if (last && (!z || z.status === 'czeka')) {
      const o = await stripe(`invoices/${last}`, null)
      if (o.status === 'paid') rachunekOplacony(g, o, o.livemode === false)
      else if (o.status === 'open' && o.attempted === true) rachunekOdrzucony(g, o)
    }
    saveAbonament(g, a)
    pokaz(g, a.player)
  } catch (error) {
    if (nieMa(error)) koniecWStripe(g, a)
    else console.error('[bilet] nie wiem, co z umową', a.id, error instanceof Error ? error.message : error)
  } finally {
    asking.delete(a)
  }
}

// --- Zegar ---

/** Co minutę i zaraz po uruchomieniu serwera. Wszystko liczy się od zapisanych chwil, więc przerwa w działaniu nic nie zmienia. */
export function pilnuj(g: Game, now = Date.now()): void {
  const w = g.world
  const lapsed = new Set<number>()
  for (const a of w.abonamenty.values()) {
    if (a.shut === undefined ? a.powiedz : !a.done) void powiedz(g, a)
    if (a.shut !== undefined) {
      if (a.done && a.shut < now - HISTORIA_MS) {
        w.abonamenty.delete(a.id)
        w.forget('abonament', a.id)
      }
      continue
    }
    const b = w.bilety.get(a.player)
    if (b?.sub !== a.id || !w.players.has(a.player)) {
      bezGracza(g, a)
      continue
    }
    const paidTo = koniecStalych(b.czas)
    if (a.stop !== undefined) {
      // Stripe kończy ją w tej samej chwili sam, a gdyby nie usłyszał o rezygnacji, usłyszy teraz
      if (now >= paidTo) zamknij(g, a, 'gracz')
    } else if (now > paidTo + ZWLOKA_MS) {
      lapsed.add(a.player)
      zamknij(g, a, 'zalega')
    } else if (a.sprawdz || (now > paidTo + CISZA_MS && now - (a.asked ?? 0) > PYTAJ_CO_MS)) void odswiez(g, a)
  }
  for (const b of w.bilety.values()) {
    if (!b.on || maBilet(g, b.id)) continue
    pokaz(g, b.id)
    powiedzKoniec(g, b.id, lapsed.has(b.id))
  }
  sprzataj(g, now)
}

export function pilnujOften(game: () => Game): void {
  pilnuj(game())
  setInterval(() => pilnuj(game()), TICK_MS).unref()
}

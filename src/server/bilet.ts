import {MIESIECY_MAX} from '../shared/banery.ts'
import {zaMiesiecy} from '../shared/terminy.ts'
import {type Abonament, findAbonament, policzUmowe, powiedz, saveAbonament, zamknij} from './abonament.ts'
import {signsOf, tell} from './banery.ts'
import {czesc, type Kawalek, koniecStalych, pusc, uloz, zatrzymaj} from './bilet-czas.ts'
import {abonamentOf, type Bilet, doCofniecia, koniecBiletu, maBilet, mojBilet} from './bilet-stan.ts'
import type {Game} from './game.ts'
import {otwarte} from './klucze.ts'
import {accountWith} from './konta.ts'
import {LIMITY} from './limity-banerow.ts'
import {krokSprzedazy} from './sprzedaz.ts'
import type {Player} from './types.ts'
import {ERASED} from './world.ts'
import {findPurchase, giveBack, onAsk, onBack, onPaid, type Zakup, zaBilet} from './zakupy.ts'

/** Bilet miesięczny: skąd się bierze, kiedy się kończy i komu oddać pieniądze. Zasady są w docs/BILET.md. */

const HOUR = 60 * 60_000
const DAY = 24 * HOUR
/** Tuż przed odnowieniem Stripe mógłby już nie zdążyć z rezygnacją na koniec miesiąca, więc kończymy umowę od ręki */
const LAST_MINUTE_MS = 15 * 60_000

const save = (g: Game, b: Bilet): void => g.world.touch('bilet', b)

function biletOf(g: Game, player: number): Bilet {
  const b = g.world.bilety.get(player) ?? {id: player, czas: []}
  g.world.bilety.set(player, b)
  return b
}

/** Coś się zmieniło: gracz widzi nowy stan w panelu, a inni znaczek przy jego imieniu */
export function pokaz(g: Game, player: number): void {
  const b = g.world.bilety.get(player)
  const p = g.world.players.get(player)
  const on = maBilet(g, player)
  const was = b?.on === true
  if (b) {
    if (on) b.on = true
    else delete b.on
    save(g, b)
  }
  if (!p) return
  g.tell(p, {bilet: mojBilet(g, player)})
  if (on !== was) g.showPlayer(p)
}

// --- Kto może kupić ---

const PAUSE_MS = 30 * DAY
/** Zwroty po usuniętych kontach: same skróty miejsca i sposobów logowania, bez numeru gracza */
const LEFT = 'bilety-po-kontach'
interface Slad {
  who: string[]
  at: number
}

/** Kto kupuje i odstępuje w kółko, kosztuje przy każdym obrocie. Usunięcie konta tego nie zeruje. */
function wavering(g: Game, p: Player, from: string): string | null {
  const recent = Date.now() - PAUSE_MS
  const own = [...g.world.zakupy.values()].filter(z => z.player === p.id && zaBilet(z) && z.why === 'odstapienie' && z.at > recent).length
  const who = signsOf(g, p, from)
  const left = g.world.noted<Slad[]>(LEFT, []).filter(s => s.at > recent && s.who.some(w => who.includes(w))).length
  return own + left >= LIMITY.odstapien ? 'Kasa z biletami ma teraz dla ciebie przerwę. Zapraszamy za parę tygodni.' : null
}

function notNow(g: Game, p: Player, from: string): string | null {
  if (!otwarte().bilet) return 'Biletów na razie nie sprzedajemy'
  if (!accountWith(g.world, p)) return 'Najpierw się zaloguj. Bilet jest na konto, żeby nie przepadł razem z przeglądarką.'
  return wavering(g, p, from)
}

onAsk('bilet', (g, p, _ref, from) => {
  const a = abonamentOf(g, g.world.bilety.get(p.id))
  if (a) return a.stop === undefined ? 'Masz już bilet, który odnawia się sam' : 'Ten bilet jeszcze działa. Zamiast kupować, wznów go.'
  return notNow(g, p, from)
})

onAsk('bilet-raz', (g, p, _ref, from) => {
  const b = g.world.bilety.get(p.id)
  if (abonamentOf(g, b)?.stop === undefined && b?.sub !== undefined) return 'Masz już bilet, który odnawia się sam'
  if (b && koniecBiletu(g, b) > zaMiesiecy(Date.now(), MIESIECY_MAX - 1)) return 'Dalej niż na rok naprzód się nie da'
  return notNow(g, p, from)
})

// --- Zapłacone i podarowane ---

function dodaj(g: Game, b: Bilet, k: Pick<Kawalek, 'nr' | 'rodzaj' | 'months'>): void {
  const now = Date.now()
  // Daty wyznaczy `uloz`, bo kawałek może dopiero stanąć w kolejce
  b.czas.push({...k, from: now, until: now, used: 0})
  uloz(b.czas, now)
  pokaz(g, b.id)
}

/** Czas za darmo, z kodu albo od nas */
export function podaruj(g: Game, player: number, rodzaj: 'kod' | 'dar', nr: string, months: number): void {
  dodaj(g, biletOf(g, player), {nr, rodzaj, months})
  krokSprzedazy('bilet', {gracz: player, co: rodzaj, ile: months})
}

/** Po wygranym sporze ta sama wpłata przychodzi drugi raz i oddaje to, co wtedy stanęło */
function znowu(g: Game, b: Bilet, nr: string): boolean {
  const k = b.czas.find(one => one.nr === nr)
  if (!k) return false
  if (k.stop !== undefined) pusc(b.czas, k, Date.now())
  pokaz(g, b.id)
  return true
}

onPaid('bilet-raz', (g, p, z) => {
  if (p.key.startsWith(ERASED)) return 'bez-gracza'
  const b = biletOf(g, p.id)
  if (!znowu(g, b, z.nr)) dodaj(g, b, {nr: z.nr, rodzaj: 'raz', months: 1})
  return
})

/** Po tych końcach wpłata jest czyjąś decyzją, a nie pomyłką: ktoś dopłacił zaległy rachunek albo bank oddał mu rację */
const SPOZNIONA: ReadonlySet<string> = new Set(['zalega', 'stripe', 'spor'])

onPaid('bilet', (g, p, z) => {
  if (p.key.startsWith(ERASED)) return 'bez-gracza'
  const a = z.sub === undefined ? undefined : findAbonament(g, z.sub)
  if (!a) return 'bez-abonamentu'
  const b = biletOf(g, p.id)
  if (znowu(g, b, z.nr)) return
  const now = Date.now()
  const month = {from: z.od ?? now, until: z.do ?? zaMiesiecy(now, 1)}
  if (a.shut !== undefined) {
    if (!SPOZNIONA.has(a.why ?? '')) return 'po-rezygnacji'
    dodaj(g, b, {nr: z.nr, rodzaj: 'raz', months: 1})
    return
  }
  if (b.sub !== undefined && b.sub !== a.id) {
    zamknij(g, a, 'drugi')
    return 'drugi-raz'
  }
  const paidTo = koniecStalych(b.czas)
  if (a.stop !== undefined && paidTo && month.from >= paidTo - HOUR) {
    // Gracz zrezygnował, zanim zaczął się ten miesiąc, a Stripe i tak go policzył
    zamknij(g, a, 'gracz')
    return 'po-rezygnacji'
  }
  b.sub = a.id
  a.player = p.id
  delete a.dlug
  saveAbonament(g, a)
  // Wiadomość szła tak długo, że miesiąc, za który zapłacono, już minął
  if (month.until <= now) dodaj(g, b, {nr: z.nr, rodzaj: 'raz', months: 1})
  else {
    b.czas.push({nr: z.nr, rodzaj: 'abonament', ...month, used: 0, stale: true})
    uloz(b.czas, now, month)
    pokaz(g, p.id)
  }
  return
})

/** Pierwsza wiadomość o zapłacie nie zna jeszcze dokładnych dat miesiąca; te przychodzą z rachunkiem */
export function poprawDaty(g: Game, z: Zakup): void {
  const b = g.world.bilety.get(z.player)
  const k = b?.czas.find(one => one.nr === z.nr)
  if (!b || !k?.stale || z.od === undefined || z.do === undefined || (k.from === z.od && k.until === z.do)) return
  k.from = z.od
  k.until = z.do
  uloz(b.czas, Date.now(), {from: z.od, until: z.do})
  pokaz(g, b.id)
}

/** Pieniądze wróciły albo bank się o nie spiera */
function take(g: Game, p: Player, z: Zakup): void {
  const b = g.world.bilety.get(p.id)
  const k = b?.czas.find(one => one.nr === z.nr)
  const a = z.sub === undefined ? undefined : findAbonament(g, z.sub)
  const now = Date.now()
  // Kto się spiera, tego nie obciążamy kolejnym miesiącem. Zwrot dawnego miesiąca z grzeczności niczego nie kończy.
  if (a && (z.status === 'spor' || !k || k.until > now)) zamknij(g, a, z.status === 'spor' ? 'spor' : 'zwrot')
  if (!b || !k) return
  if (z.status === 'spor') {
    if (k.stop === undefined) zatrzymaj(b.czas, k, now)
  } else drop(b, k, now)
  pokaz(g, p.id)
}
onBack('bilet', take)
onBack('bilet-raz', take)

function drop(b: Bilet, k: Kawalek, now: number): void {
  b.czas = b.czas.filter(one => one !== k)
  uloz(b.czas, now)
}

// --- Rezygnacja i odstąpienie ---

const NIC = 'Nie masz biletu, który odnawia się sam'

/**
 * Od tej chwili nikt nic nie pobierze: najpierw zapisuje się to u nas, a Stripe dowiaduje się zaraz potem. Bilet działa do
 * końca opłaconego miesiąca.
 */
export function zrezygnuj(g: Game, p: Player): string | null {
  const b = g.world.bilety.get(p.id)
  const a = abonamentOf(g, b)
  if (!a || !b) return NIC
  if (a.stop !== undefined) return null
  policzUmowe(a, 'rezygnacja')
  if (koniecStalych(b.czas) - Date.now() < LAST_MINUTE_MS) zamknij(g, a, 'gracz')
  else {
    a.stop = Date.now()
    a.powiedz = true
    saveAbonament(g, a)
    void powiedz(g, a)
  }
  pokaz(g, p.id)
  return null
}

/** Cofa rezygnację. Dopiero gdy Stripe potwierdzi, bo inaczej bilet skończyłby się komuś, kto liczy, że trwa. */
export async function wznow(g: Game, p: Player): Promise<string | null> {
  const a = abonamentOf(g, g.world.bilety.get(p.id))
  if (!a) return NIC
  const {stop} = a
  if (stop === undefined) return null
  delete a.stop
  a.powiedz = true
  await powiedz(g, a)
  const failed = a.shut === undefined && a.powiedz
  if (failed) a.stop = stop
  else if (a.shut === undefined) policzUmowe(a, 'powrot')
  saveAbonament(g, a)
  pokaz(g, p.id)
  return failed ? 'Kasa nie odpowiada. Spróbuj za chwilę.' : a.shut === undefined ? null : NIC
}

/** Odstąpienie od ostatniej wpłaty w ciągu 14 dni: bilet kończy się od razu, a za dni, które zostały, wracają pieniądze */
export function odstap(g: Game, p: Player): string | null {
  const b = g.world.bilety.get(p.id)
  const last = b && doCofniecia(g, b)
  if (!b || !last) return 'Od tej wpłaty nie da się już odstąpić'
  const a = last.z.sub === undefined ? undefined : findAbonament(g, last.z.sub)
  if (a) zamknij(g, a, 'gracz')
  drop(b, last.k, Date.now())
  krokSprzedazy('bilet', {gracz: p.id, co: 'odstapienie'}, last.z.test)
  giveBack(g, last.z, 'odstapienie', last.back)
  pokaz(g, p.id)
  return null
}

// --- Gdy gracz znika albo łączą się dwie postacie ---

/** Pieniądze za niewykorzystany czas wracają. Zwroty i koniec umowy czekają w bazie, więc nie gubi ich Stripe, który milczy. */
function oddaj(g: Game, b: Bilet | undefined, zakupy: Iterable<Zakup>, why: string): void {
  const now = Date.now()
  for (const z of zakupy) {
    const k = b?.czas.find(one => one.nr === z.nr)
    const back = k ? Math.ceil(z.amount * czesc(k, now)) : 0
    if (back && z.status === 'zaplacone') giveBack(g, z, why, back)
    if (z.status === 'spor') z.back = back
  }
}

/** `from` to skrót miejsca, z którego ktoś usuwa konto */
export function forgetBilet(g: Game, p: Player, from?: string): void {
  const w = g.world
  const mine = [...w.zakupy.values()].filter(z => z.player === p.id && zaBilet(z))
  const who = signsOf(g, p, from)
  for (const a of w.abonamenty.values()) {
    if (a.player !== p.id) continue
    zamknij(g, a, 'konto')
    a.player = 0
    saveAbonament(g, a)
  }
  oddaj(g, w.bilety.get(p.id), mine, 'usuniete-konto')
  w.bilety.delete(p.id)
  w.forget('bilet', p.id)
  for (const k of w.kody.values()) {
    if (!k.used.some(u => u.player === p.id)) continue
    for (const u of k.used) if (u.player === p.id) u.player = 0
    w.touch('kod', k)
  }
  const recent = Date.now() - PAUSE_MS
  const refunds = mine.filter(z => (z.status === 'do-zwrotu' || z.status === 'zwrot') && z.at > recent).length
  if (refunds && who.length)
    w.note(LEFT, [...w.noted<Slad[]>(LEFT, []), ...Array.from({length: refunds}, (): Slad => ({who, at: Date.now()}))])
}

/** Umowa, której gracza już nie ma: koniec i zwrot za resztę miesiąca */
export function bezGracza(g: Game, a: Abonament): void {
  zamknij(g, a, 'bez-gracza')
  const b = g.world.bilety.get(a.player)
  oddaj(
    g,
    b ?? {id: 0, czas: []},
    [...g.world.zakupy.values()].filter(z => z.sub === a.sub),
    'bez-gracza'
  )
}

/**
 * Z dwóch biletów robi się jeden i żaden dzień nie ginie. Z dwóch umów zostaje jedna, a miesiąc opłacony drugą czeka za nią.
 * Ten sam kod na obu postaciach liczy się raz. Oddaje to, co wszystko cofa.
 */
export function polaczBilety(g: Game, from: number, to: number): () => void {
  const w = g.world
  const umowy = [...w.abonamenty.values()].filter(a => a.player === from || a.player === to)
  const kody = [...w.kody.values()].filter(k => k.used.some(u => u.player === from))
  const [mine, his] = [w.bilety.get(to), w.bilety.get(from)]
  const before = structuredClone({umowy, kody, mine, his})
  const undo = (): void => {
    for (const a of before.umowy) w.abonamenty.set(a.id, a)
    for (const a of before.umowy) saveAbonament(g, a)
    for (const k of before.kody) w.kody.set(k.id, k)
    for (const k of before.kody) w.touch('kod', k)
    for (const [id, b] of [
      [to, before.mine],
      [from, before.his]
    ] as const) {
      if (b) w.bilety.set(id, b)
      else w.bilety.delete(id)
      if (b) save(g, b)
      else w.forget('bilet', id)
    }
  }
  for (const k of kody) {
    for (const u of k.used) if (u.player === from) u.player = to
    w.touch('kod', k)
  }
  const [a, other] = [abonamentOf(g, mine), abonamentOf(g, his)]
  for (const one of umowy) {
    one.player = to
    saveAbonament(g, one)
  }
  if (!his) return undo
  const b = biletOf(g, to)
  // Zostaje ta umowa, z której nikt nie zrezygnował
  const keep = a && (a.stop === undefined || other?.stop !== undefined || !other) ? a : other
  const codes = new Set(b.czas.filter(k => k.rodzaj === 'kod').map(k => k.nr))
  if (a && other) {
    for (const k of keep === a ? his.czas : b.czas) delete k.stale
    zamknij(g, keep === a ? other : a, 'drugi', true)
  }
  b.czas = [...b.czas, ...his.czas.filter(k => !codes.has(k.nr))]
  if (keep) b.sub = keep.id
  w.bilety.delete(from)
  w.forget('bilet', from)
  uloz(b.czas, Date.now())
  pokaz(g, to)
  return undo
}

/** Ślady po zwrotach znikają po miesiącu, a skończone kawałki po trzech: dłużej nikt już się o nie nie upomni */
export function sprzataj(g: Game, now: number): void {
  const w = g.world
  const left = w.noted<Slad[]>(LEFT, [])
  const fresh = left.filter(s => s.at > now - PAUSE_MS)
  if (fresh.length < left.length) w.note(LEFT, fresh)
  for (const b of w.bilety.values()) {
    const czas = b.czas.filter(k => k.stop !== undefined || k.until > now - 3 * PAUSE_MS)
    if (czas.length < b.czas.length) {
      b.czas = czas
      save(g, b)
    }
    if (b.czas.length || b.sub !== undefined) continue
    w.bilety.delete(b.id)
    w.forget('bilet', b.id)
  }
}

export function powiedzKoniec(g: Game, player: number, dlug: boolean): void {
  krokSprzedazy('bilet', {gracz: player, co: 'wygasl'})
  tell(
    g,
    player,
    dlug
      ? 'Nie udało się pobrać opłaty, więc bilet się skończył. Nic więcej nie pobierzemy, a wszystko, co masz, zostaje twoje.'
      : 'Bilet miesięczny się skończył. Wszystko, co masz, zostaje twoje.',
    dlug ? 'zle' : 'dobrze'
  )
}

/** Zakup za ten rachunek, jeśli już go znamy */
export const zaRachunek = (g: Game, invoice: string): Zakup | undefined => findPurchase(g, z => z.invoice === invoice)

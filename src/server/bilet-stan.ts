import type {Waluta} from '../shared/ceny.ts'
import {ODSTAPIENIE_DNI} from '../shared/banery.ts'
import {type MojBilet, ZWLOKA_DNI} from '../shared/moj-bilet.ts'
import {zaDni} from '../shared/terminy.ts'
import type {Abonament} from './abonament.ts'
import {czesc, type Kawalek, koniecCzasu, koniecStalych, zostalo} from './bilet-czas.ts'
import type {Game} from './game.ts'
import {findPurchase, type Zakup} from './zakupy.ts'

/** Bilet miesięczny jednego gracza: do czytania z każdego miejsca. Zmienia go tylko bilet.ts. */
export interface Bilet {
  /** Ten sam co numer gracza */
  id: number
  czas: Kawalek[]
  /** Umowa, która go odnawia; `id` z abonament.ts */
  sub?: number
  /** Ostatnio był ważny: po tym widać, że właśnie się skończył */
  on?: true
}

export const ZWLOKA_MS = ZWLOKA_DNI * 24 * 60 * 60_000

/** Umowa, która jeszcze trwa */
export const abonamentOf = (g: Game, b: Bilet | undefined): Abonament | undefined =>
  b?.sub === undefined ? undefined : g.world.abonamenty.get(b.sub)

/** Do kiedy działa. Gdy opłata za następny miesiąc jest w drodze albo bank ją odrzucił, jest na to parę dni zwłoki. */
export function koniecBiletu(g: Game, b: Bilet): number {
  const a = abonamentOf(g, b)
  const end = koniecCzasu(b.czas)
  return a && a.stop === undefined ? Math.max(end, koniecStalych(b.czas) + ZWLOKA_MS) : end
}

export function maBilet(g: Game, player: number): boolean {
  const b = g.world.bilety.get(player)
  return !!b && koniecBiletu(g, b) > Date.now()
}

/** Reklam nie widzi ktoś, kto wyłączył je na zawsze, i każdy z biletem */
export const bezReklam = (g: Game, p: {id: number; bezReklam?: true}): boolean => p.bezReklam === true || maBilet(g, p.id)

/** Ostatnia wpłata, od której można jeszcze odstąpić, i ile z niej wraca: za dni, które minęły, płaci się po równo */
export function doCofniecia(g: Game, b: Bilet, now = Date.now()): {z: Zakup; k: Kawalek; until: number; back: number} | null {
  let last: {z: Zakup; k: Kawalek; until: number; back: number} | null = null
  for (const k of b.czas) {
    if (k.stop !== undefined || (k.rodzaj !== 'abonament' && k.rodzaj !== 'raz')) continue
    const z = findPurchase(g, one => one.nr === k.nr)
    if (z?.status !== 'zaplacone' || (last && last.z.at > z.at)) continue
    const until = zaDni(z.at, ODSTAPIENIE_DNI)
    const back = Math.ceil(z.amount * czesc(k, now))
    if (back > 0 && now <= until) last = {z, k, until, back}
  }
  return last
}

export function mojBilet(g: Game, player: number): MojBilet | null {
  const b = g.world.bilety.get(player)
  const now = Date.now()
  if (!b || koniecBiletu(g, b) <= now) return null
  const a = abonamentOf(g, b)
  const next = koniecStalych(b.czas)
  const czeka = a && a.stop === undefined ? b.czas.filter(k => !k.stale && k.stop === undefined) : []
  const potem = czeka.reduce((ms, k) => ms + zostalo(k, now), 0)
  const undo = doCofniecia(g, b, now)
  return {
    until: a && a.stop === undefined ? next : koniecCzasu(b.czas),
    abonament: a
      ? {
          stan: a.stop !== undefined ? 'konczy' : a.dlug ? 'zalega' : 'trwa',
          next,
          amount: a.amount,
          currency: a.currency,
          ...(a.dlug?.url && {pay: a.dlug.url})
        }
      : null,
    ...(potem > 0 && {potem}),
    ...(undo && {undo: {until: undo.until, back: undo.back, currency: undo.z.currency, abonament: undo.k.rodzaj === 'abonament'}})
  }
}

/** Ile abonamenty przynoszą co miesiąc, po walutach: tylko te, które się odnowią, i osobno próbne */
export function miesiecznie(g: Game, proba = false): Partial<Record<Waluta, number>> {
  const out: Partial<Record<Waluta, number>> = {}
  for (const a of g.world.abonamenty.values())
    if (a.shut === undefined && a.stop === undefined && !!a.test === proba) out[a.currency] = (out[a.currency] ?? 0) + a.amount
  return out
}

/** Skąd jest bilet, który działa w tej chwili; null, gdy żaden */
export function skadBilet(g: Game, b: Bilet, now = Date.now()): Kawalek['rodzaj'] | null {
  if (koniecBiletu(g, b) <= now) return null
  if (abonamentOf(g, b)) return 'abonament'
  return b.czas.find(k => k.stop === undefined && k.from <= now && k.until > now)?.rodzaj ?? null
}

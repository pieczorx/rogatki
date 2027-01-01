import type {Waluta} from '../shared/ceny.ts'
import type {Game} from './game.ts'
import {krokSprzedazy} from './sprzedaz.ts'
import {stripe, StripeError} from './stripe.ts'

/** Dlaczego umowa się skończyła */
export type Koniec = 'gracz' | 'zalega' | 'stripe' | 'zwrot' | 'spor' | 'konto' | 'drugi' | 'bez-gracza'

/**
 * Umowa ze Stripe, która co miesiąc pobiera opłatę za bilet. Zostaje w bazie także po końcu: dopóki Stripe nie potwierdzi,
 * że ją skończył, powtarzamy mu to co minutę, a spóźnioną wpłatę da się po niej rozpoznać i oddać.
 */
export interface Abonament {
  id: number
  /** Numer w Stripe */
  sub: string
  player: number
  amount: number
  currency: Waluta
  since: number
  test?: boolean
  /** Kiedy gracz zrezygnował; bilet działa do końca opłaconego miesiąca */
  stop?: number
  /** Stripe jeszcze nie wie, że gracz zrezygnował albo zmienił zdanie */
  powiedz?: true
  /** Stripe mówił, że coś się zmieniło, i trzeba go zapytać co */
  sprawdz?: true
  asked?: number
  /** Nieudana opłata: od kiedy, za który rachunek i gdzie ją dokończyć */
  dlug?: {at: number; rachunek: string; url?: string}
  /** Koniec umowy, powód i czy Stripe go potwierdził */
  shut?: number
  why?: Koniec
  done?: true
  /** Co Stripe odpowiedział, gdy nie dało się go o czymś powiadomić */
  trouble?: string
}

export const saveAbonament = (g: Game, a: Abonament): void => g.world.touch('abonament', a)

export function findAbonament(g: Game, sub: string): Abonament | undefined {
  for (const a of g.world.abonamenty.values()) if (a.sub === sub) return a
  return undefined
}

/** Do statystyk: co się stało z umową */
export const policzUmowe = (a: Abonament, co: string): void => krokSprzedazy('bilet', {gracz: a.player || null, co}, a.test)

export function addAbonament(g: Game, a: Omit<Abonament, 'id'>): Abonament {
  const full = {id: g.world.newId(), ...a}
  g.world.abonamenty.set(full.id, full)
  saveAbonament(g, full)
  return full
}

/**
 * Kończy umowę od ręki: od tej chwili nikt już niczego nie pobierze. Opłacony czas zostaje graczowi. `later` tylko zapisuje,
 * bo łączenie postaci da się jeszcze cofnąć, a skończonej umowy w Stripe już nie.
 */
export function zamknij(g: Game, a: Abonament, why: Koniec, later = false): void {
  if (a.shut !== undefined) return
  a.shut = Date.now()
  a.why = why
  // Koniec z woli gracza policzyła już jego rezygnacja
  if (why !== 'gracz') policzUmowe(a, `koniec:${why}`)
  if (why === 'stripe') a.done = true
  delete a.dlug
  delete a.powiedz
  delete a.sprawdz
  saveAbonament(g, a)
  const b = g.world.bilety.get(a.player)
  if (b?.sub === a.id) {
    // Dat pilnuje tylko trwająca umowa. To, co z miesiąca zostało, ma ustąpić miejsca następnemu, a nie przepaść pod nim.
    for (const k of b.czas) delete k.stale
    delete b.sub
    g.world.touch('bilet', b)
  }
  if (!later) void powiedz(g, a)
}

const busy = new WeakSet<Abonament>()

/** Mówi Stripe to, co już postanowiono u nas. Gdy nie odpowiada, następna próba jest za minutę. */
export async function powiedz(g: Game, a: Abonament): Promise<void> {
  if (busy.has(a)) return
  busy.add(a)
  const path = `subscriptions/${a.sub}`
  try {
    // W trakcie pytania gracz mógł zmienić zdanie, więc liczy się stan po odpowiedzi
    while (a.shut === undefined ? a.powiedz : !a.done) {
      if (a.shut !== undefined) {
        await stripe(path, 'usun')
        a.done = true
      } else {
        const stop = a.stop !== undefined
        await stripe(path, {cancel_at_period_end: stop})
        if (stop === (a.stop !== undefined)) delete a.powiedz
      }
      delete a.trouble
      saveAbonament(g, a)
    }
  } catch (error) {
    if (nieMa(error) && a.shut !== undefined) {
      a.done = true
      delete a.trouble
    } else {
      const text = error instanceof Error ? error.message : String(error)
      if (a.trouble !== text) console.error('[bilet] Stripe nie przyjął zmiany', a.id, text)
      a.trouble = text
    }
    saveAbonament(g, a)
  } finally {
    busy.delete(a)
  }
}

/** Skończonej umowy Stripe już nie zna, a właśnie o to chodzi */
export const nieMa = (error: unknown): boolean => error instanceof StripeError && error.code === 'resource_missing'

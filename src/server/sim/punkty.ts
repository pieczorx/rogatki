import type {Punkty, ZrodloPunktow} from '../../shared/punkty.ts'
import {MINUTY_WYKRESU} from '../../shared/rady.ts'
import type {Game} from '../game.ts'
import type {Player, Train} from '../types.ts'

/**
 * Ostatnia godzina przy grze, minuta po minucie, do ekranu poziomu. Siedzi w samej pamięci: punkty wpadają co chwilę,
 * a po restarcie serwera ta godzina i tak zbierze się od nowa.
 */

interface Dziennik {
  /** Sekunda gry (`p.grane`), od której coś wiadomo */
  od: number
  minuty: {m: number; za: Punkty}[]
}
const dzienniki = new WeakMap<Player, Dziennik>()

/** Zegar, który stoi, gdy gracza nie ma; `p.grane` rośnie razem z czynszem, co kilkanaście sekund */
const zegar = (p: Player): number => p.grane ?? 0
const minutaGry = (p: Player): number => Math.floor(zegar(p) / 60)

function dziennik(g: Game, p: Player): Dziennik {
  let d = dzienniki.get(p)
  if (!d) {
    // Wpis powstaje przy pierwszym punkcie, ale minuty od wejścia do gry też już minęły, tylko puste
    const gra = (g.time - (g.sessions.get(p.id)?.since ?? g.time)) / 1000
    dzienniki.set(p, (d = {od: Math.max(0, zegar(p) - gra), minuty: []}))
  }
  return d
}

/** Woła to `g.experience`. Punkty pod nieobecność gracza nie liczą się do tempa, bo nikt wtedy nie gra. */
export function notuj(g: Game, p: Player, za: ZrodloPunktow, ile: number): void {
  if (!g.isOnline(p.id)) return
  const {minuty} = dziennik(g, p)
  const m = minutaGry(p)
  let teraz = minuty.at(-1)
  if (teraz?.m !== m) {
    minuty.push((teraz = {m, za: {}}))
    if (minuty.length > MINUTY_WYKRESU) minuty.shift()
  }
  teraz.za[za] = (teraz.za[za] ?? 0) + ile
}

export function ostatniaGodzina(g: Game, p: Player): {godzina: Punkty; minuty: number} {
  const d = dziennik(g, p)
  const od = minutaGry(p) - MINUTY_WYKRESU
  const godzina: Punkty = {}
  for (const {m, za} of d.minuty) {
    if (m <= od) continue
    for (const [co, n] of Object.entries(za) as [ZrodloPunktow, number][]) godzina[co] = (godzina[co] ?? 0) + n
  }
  return {godzina, minuty: Math.min(MINUTY_WYKRESU, Math.floor((zegar(p) - d.od) / 60))}
}

// --- Które pojazdy na to pracują ---

/** Od kiedy pojazd nic nie dał; `dal`, gdy przedtem dawał */
interface Praca {
  od: number
  dal: boolean
}
const praca = new WeakMap<Train, Praca>()

/** Ktoś z niego wysiadł albo towar dojechał */
export function dalPunkty(g: Game, t: Train): void {
  const ma = praca.get(t)
  if (ma) {
    ma.od = g.time
    ma.dal = true
  } else praca.set(t, {od: g.time, dal: true})
}

/** Raz na minutę: nowy pojazd, ten z garażu i ten, którego właściciel dawno wyszedł, zaczynają liczyć od teraz */
export function stepPraca(g: Game): void {
  for (const t of g.world.garaz.values()) praca.delete(t)
  for (const t of g.world.pojazdy()) if (!praca.has(t) || !g.isActive(t.owner)) praca.set(t, {od: g.time, dal: false})
}

const GODZINA = 60 * 60_000

/** `pracuje` dał coś w ostatniej godzinie, `stoi` przez godzinę nic, a o nowym jeszcze nic nie wiadomo */
export function stanPracy(g: Game, t: Train): 'pracuje' | 'stoi' | 'nowy' {
  const ma = praca.get(t)
  if (!ma) return 'nowy'
  if (g.time - ma.od >= GODZINA) return 'stoi'
  return ma.dal ? 'pracuje' : 'nowy'
}

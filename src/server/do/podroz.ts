import type {Point} from '../../shared/geo.ts'
import type {Podroz} from '../../shared/podroz.ts'
import type {Game, Session} from '../game.ts'
import {zaplanuj} from '../sim/podroz.ts'
import {type Doer, tile} from './wejscie.ts'

/**
 * Pytania o drogę do pineski. Gracz ma naraz najwyżej jedno, a wszystkie stoją w jednej kolejce i razem dostają w każdym takcie
 * tylko chwilę, więc choćby cała gra pytała naraz, świat od tego nie zwolni, tylko odpowiedzi przyjdą później.
 */
interface Zadanie {
  session: Session
  cel: Point
  unikaj: boolean
  praca: Generator<void, Podroz | null>
  /** Undefined, dopóki się liczy; null, gdy stąd nie da się prowadzić */
  wynik?: Podroz | null
  gotowe: number
}

/** Tyle milisekund dostaje kolejka w jednym takcie, a tyle, gdy czeka w niej kilka osób */
const NA_TAKT = 3
const W_TLOKU = 5
const TLOK = 4
/** Kto pyta częściej, dostaje poprzednią odpowiedź */
const SWIEZA_MS = 2500

const zadania = new WeakMap<Session, Zadanie>()
const kolejki = new WeakMap<Game, Set<Zadanie>>()

export function stepPodroze(g: Game): void {
  const kolejka = kolejki.get(g)
  if (!kolejka?.size) return
  const until = performance.now() + (kolejka.size > TLOK ? W_TLOKU : NA_TAKT)
  for (const z of kolejka) {
    // Wyszedł z gry albo pyta już o coś innego
    if (g.sessions.get(z.session.player.id) !== z.session || zadania.get(z.session) !== z) {
      kolejka.delete(z)
      continue
    }
    do {
      const krok = z.praca.next()
      if (!krok.done) continue
      z.wynik = krok.value
      z.gotowe = g.time
      kolejka.delete(z)
      break
    } while (performance.now() < until)
    if (performance.now() >= until) return
  }
}

export const doPodroz: Doer = (g, p, a) => {
  if (a.t !== 'podroz') return undefined
  const cel = tile(a.x, a.y)
  const unikaj = a.unikaj === true
  const session = g.sessions.get(p.id)
  if (!session) return {ok: true, pending: true}
  const old = zadania.get(session)
  if (old && old.cel.x === cel.x && old.cel.y === cel.y && old.unikaj === unikaj) {
    if (old.wynik === undefined) return {ok: true, pending: true}
    if (g.time - old.gotowe < SWIEZA_MS) return {ok: true, podroz: old.wynik}
  }
  const z: Zadanie = {session, cel, unikaj, praca: zaplanuj(g, p, cel, unikaj, Number.isInteger(a.czym) ? a.czym! : null), gotowe: 0}
  zadania.set(session, z)
  const kolejka = kolejki.get(g)
  if (kolejka) kolejka.add(z)
  else kolejki.set(g, new Set([z]))
  return {ok: true, pending: true}
}

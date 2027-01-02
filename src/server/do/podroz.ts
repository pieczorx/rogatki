import type {Point} from '../../shared/geo.ts'
import type {Podroz} from '../../shared/podroz.ts'
import type {Game, Session} from '../game.ts'
import {ulicaObok, ulicami, uprosc} from '../sim/drogami.ts'
import {mytaNaDrodze, objazdMyta} from '../sim/mytoNaDrodze.ts'
import {zaplanuj} from '../sim/podroz.ts'
import type {Player} from '../types.ts'
import {type Doer, tile} from './wejscie.ts'

/**
 * Pytania o drogę do pineski. Gracz ma naraz najwyżej jedno, a wszystkie stoją w jednej kolejce i razem dostają w każdym takcie
 * tylko chwilę, więc choćby cała gra pytała naraz, świat od tego nie zwolni, tylko odpowiedzi przyjdą później.
 */
interface Zadanie {
  session: Session
  cel: Point
  unikaj: boolean
  /** Auto, w którym siedział, gdy pytał: po wyjściu z niego ta odpowiedź jest do niczego */
  auto: number | null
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

/** Tyle pól od auta szuka się drogi, gdy ktoś właśnie jedzie przez pole */
const ZJECHAL = 30
/** Gdy droga kończy się tak daleko od celu, strzałka na wprost pomaga bardziej */
const DO_NICZEGO = 0.7

/** Za kierownicą liczy się tylko to, którędy biegną ulice: rozkłady jazdy i chodniki nic tu nie pomogą */
function* autem(g: Game, p: Player, cel: Point, unikaj: boolean): Generator<void, Podroz | null> {
  const a = g.world.autos.get(p.auto ?? -1)
  if (a?.driver?.kind !== 'gracz' || a.driver.id !== p.id || a.prom) return null
  const {explored} = g.sessions.get(p.id)!
  const from = yield* ulicaObok(g, explored, a, ZJECHAL)
  if (!from) return null
  const {path, reszta} = yield* ulicami(g, explored, from, cel, a.angle, unikaj ? objazdMyta(g, p) : null)
  if (path.length < 2 || reszta > Math.hypot(cel.x - a.x, cel.y - a.y) * DO_NICZEGO) return null
  const trasa = uprosc(
    path.map(q => q.x + 0.5),
    path.map(q => q.y + 0.5),
    0.75
  )
  let pola = 0
  for (let i = 2; i < trasa.length; i += 2) pola += Math.hypot(trasa[i]! - trasa[i - 2]!, trasa[i + 1]! - trasa[i - 1]!)
  const myta = mytaNaDrodze(g, p, trasa)
  return {kroki: [], s: 0, cena: 0, pieszo: null, autem: {trasa, pola: Math.round(pola), reszta: Math.round(reszta), myta}}
}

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
      let krok
      try {
        krok = z.praca.next()
      } catch (blad) {
        // Zostaje strzałka prosto do celu, a nie pytanie, na które nikt już nie odpowie
        console.error('[podroz]', blad)
        krok = {done: true, value: null} as const
      }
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
  if (old && old.cel.x === cel.x && old.cel.y === cel.y && old.unikaj === unikaj && old.auto === p.auto) {
    if (old.wynik === undefined) return {ok: true, pending: true}
    if (g.time - old.gotowe < SWIEZA_MS) return {ok: true, podroz: old.wynik}
  }
  const czym = Number.isInteger(a.czym) ? a.czym! : null
  const praca = p.auto === null ? zaplanuj(g, p, cel, unikaj, czym) : autem(g, p, cel, unikaj)
  const z: Zadanie = {session, cel, unikaj, auto: p.auto, praca, gotowe: 0}
  zadania.set(session, z)
  const kolejka = kolejki.get(g)
  if (kolejka) kolejka.add(z)
  else kolejki.set(g, new Set([z]))
  return {ok: true, pending: true}
}

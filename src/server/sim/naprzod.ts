import {stopTypeOf} from '../../shared/catalog/przystanki.ts'
import {type Dir, DX, DY} from '../../shared/geo.ts'
import {celZa} from '../../shared/kursy.ts'
import {headTile, type Motion, tileAt, tilesIn} from '../../shared/motion.ts'
import type {Game} from '../game.ts'
import type {Station, Train} from '../types.ts'
import {POCIAG} from '../znaki.ts'
import {bannedFrom, closedTo} from './kraksy.ts'
import {arrived, cabs, type Trip, trips} from './objazd.ts'
import {STOI} from './semafory.ts'
import {specOf} from './trains.ts'
import {naPeronie} from './tramwaje.ts'

/**
 * Przodem czy tyłem. Pociąg, który ma przed sobą pętlę, objeżdża ją, zamiast zmieniać kabinę i wracać tym samym torem
 * pod prąd. Nie wystarczy porównać dwóch dróg do następnego przystanku: na kole, na którym ktoś ustawił pociąg tyłem,
 * jeden nawrót na początku jest lepszy niż wieczna jazda w złą stronę. Dlatego liczy się od razu kilka przystanków naprzód.
 */

/** Tyle pól objazdu warto zrobić, żeby nie zmieniać kabiny. Tramwaj jedzie ulicą wolniej, więc krążyłby za długo. */
const ZAWROT = {rail: 120, tram: 70}
/** Kto jeździ w kółko, ten po to ma pętlę, więc zawraca jeszcze mniej chętnie */
const W_KOLKO = 1.6
/** Tyle postojów naprzód liczy się drogę */
const POSTOJOW = 12
/** Przystanek, na który już się nie dojedzie, jest gorszy niż każdy objazd */
const BEZ_DROGI = 100_000
/** Tyle pól torów wolno obejrzeć na jeden odjazd. Resztę doliczy się przy następnym, bo to, co znalezione, zostaje. */
const NAJWIECEJ_PRACY = 60_000
const NAJWIECEJ_ETAPOW = 20_000
/** Układ jezdni i zgody na cudze tory zmieniają się poza torami, więc taka odpowiedź starcza na chwilę */
const PAMIETA_MS = 60_000

/** Jedna z możliwości dojechania na przystanek */
interface Etap {
  koszt: number
  turned: boolean
  /** Jak pociąg na nim stanie */
  stan: Stan
}

interface Stan {
  klucz: string
  m: Motion
}

interface Pamiec {
  rev: number
  semafory: number
  until: number
  etapy: Etap[]
}
const pamiec = new WeakMap<Game, Map<string, Pamiec>>()

const stanOf = (m: Motion, length: number): Stan => ({
  klucz: cabs(m, length)
    .map(({at, heading}) => `${at.x} ${at.y} ${heading}`)
    .join(),
  m
})

/** Wszystkie rozsądne dojazdy z tego miejsca na przystanek, gdy tory są puste. Null, gdy na liczenie nie ma już czasu. */
function etapy(g: Game, t: Train, stan: Stan, to: Station, wolno: () => boolean): Etap[] | null {
  const {length, electric} = specOf(t)
  const closed = closedTo(g, t)
  const kto = closed ? `${t.owner} ${bannedFrom(g, t.owner)} ${[...g.track.closed].join()}` : ''
  const cel = `${to.id} ${stopTypeOf(to).id} ${to.x} ${to.y} ${to.side} ${t.perony?.[to.id] ?? ''}`
  const klucz = `${t.layer} ${stan.klucz} ${length} ${electric} ${kto} ${cel}`
  let znane = pamiec.get(g)
  if (!znane) pamiec.set(g, (znane = new Map()))
  const rev = g.network.rev(t.layer, to.x, to.y, null)
  const semafory = g.world.signalsVersion
  const old = znane.get(klucz)
  if (old && old.rev === rev && old.semafory === semafory && old.until > g.time) return old.etapy
  if (!wolno()) return null
  const out = trips(g, t, stan.m, to, {closed}, true).map(trip => ({
    koszt: trip.cost,
    turned: trip.turned,
    stan: stanOf(arrived(t, trip), length)
  }))
  if (znane.size > NAJWIECEJ_ETAPOW) znane.clear()
  znane.set(klucz, {rev, semafory, until: t.layer === 'rail' && !closed ? Infinity : g.time + PAMIETA_MS, etapy: out})
  return out
}

/** Stojące pociągi na trasie: ile kosztują razem i ile z tego te, które same nie ruszą */
function zator(g: Game, t: Train, {way, route}: Trip): {razem: number; naStale: number} {
  const out = {razem: 0, naStale: 0}
  const {znaki} = g.world
  let {x, y} = tileAt(way, tilesIn(way) - 1)
  for (const d of route) {
    x += DX[d]
    y += DY[d]
    if (!(znaki.at(x, y) & POCIAG)) continue
    const o = g.track.other(g.world.klucz(t.layer, x, y, d), t)
    if (!o || o.motion.v) continue
    out.razem += STOI
    if (!o.driver || o.status === 'bocznica' || o.status === 'brak-trasy' || o.status === 'brak-pradu') out.naStale += STOI
  }
  return out
}

/** Ktoś przed czołem zaraz pojedzie dalej, więc nie jest to powód, żeby przed nim uciekać w drugą stronę */
const CHWILOWO = 60

/** Prawy tor z pary jest zwykłym wyborem, dopóki pociągi nie przyzwyczają się do innego */
const PRAWY = 0.4

/** Gdy obok jest drugi tor, lepiej postać za kimś na swoim, niż wjechać na ten, którym wszyscy jadą naprzeciw */
const CUDZY_TOR = 220

/** Dopłata za tor, którym inni jeżdżą naprzeciw: na szlaku dwutorowym każdy kierunek sam znajduje sobie swój */
export const podPradem =
  (g: Game) =>
  (key: number, d: Dir, ile: number, lewy: number): number => {
    const jak = Math.max(0, g.track.naprzeciw(key, d) + PRAWY * lewy)
    return jak * (4 + 0.6 * Math.min(ile, 100)) + (Math.abs(lewy) > 0.3 && jak > 0.5 ? CUDZY_TOR : 0)
  }

/**
 * Najlepsza z dróg na następny przystanek, razem z tym, jak pociąg pojedzie potem po reszcie kursu. `wprost` to te same drogi
 * liczone tak, jakby nikt na nich nie stał: pyta się o nie, gdy objazd prowadzi tam, skąd długi skład już nie wyjedzie.
 */
export function wybierz(g: Game, t: Train, found: readonly Trip[], wprost: (() => Trip[]) | null): Trip {
  if (found.length < 2 && !wprost) return found[0]!
  const {length} = specOf(t)
  const {utknal} = g.track.trip(t)
  const zawrot = ZAWROT[t.layer === 'tram' ? 'tram' : 'rail'] * (t.tryb === 'wahadlo' ? 1 : W_KOLKO)
  const koniec = g.network.praca + NAJWIECEJ_PRACY
  const wolno = (): boolean => g.network.praca < koniec
  const znane = new Map<string, number>()
  /** Koszt reszty kursu od `o`-tego przystanku */
  const reszta = (stan: Stan, o: number): number => {
    if (o > POSTOJOW) return 0
    const to = g.world.stations.get(t.stops[celZa(t, o).next]!)
    if (!to || naPeronie(g, to, headTile(stan.m))) return reszta(stan, o + 1)
    const klucz = `${o} ${stan.klucz}`
    let koszt = znane.get(klucz)
    if (koszt !== undefined) return koszt
    const opcje = etapy(g, t, stan, to, wolno)
    if (!opcje) koszt = 0
    else {
      koszt = (POSTOJOW + 1 - o) * BEZ_DROGI
      for (const e of opcje) koszt = Math.min(koszt, e.koszt + (e.turned ? zawrot : 0) + reszta(e.stan, o + 1))
    }
    znane.set(klucz, koszt)
    return koszt
  }
  let best = found[0]!
  let tanio = Infinity
  const porownaj = (trip: Trip, pusto: boolean): void => {
    const {razem, naStale} = zator(g, t, trip)
    const chwilowo = razem - naStale
    const cost = trip.cost + (pusto ? razem : 0)
    const teraz = utknal ? cost : cost - chwilowo + Math.min(CHWILOWO, chwilowo) + (trip.turned ? zawrot : 0)
    const koszt = teraz + reszta(stanOf(arrived(t, trip), length), 1)
    if (koszt >= tanio) return
    tanio = koszt
    best = trip
  }
  for (const trip of found) porownaj(trip, false)
  if (tanio >= BEZ_DROGI && wprost) for (const trip of wprost()) porownaj(trip, true)
  return best
}

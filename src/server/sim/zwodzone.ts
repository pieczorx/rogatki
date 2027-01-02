import {alongBridge, type Placed} from '../../shared/catalog/mosty.ts'
import {type StatekType, statekType} from '../../shared/catalog/statki.ts'
import {autoType} from '../../shared/catalog/auta.ts'
import {DX, DY, type Point} from '../../shared/geo.ts'
import {msg} from '../../shared/i18n/tlumacz.ts'
import {farFromHull, needsLift, plywaNa} from '../../shared/zegluga.ts'
import {GATE, type Lift, LIFT_MS, pastGate, pojedzie, raised, ringMs} from '../../shared/zwodzone.ts'
import {showBridge} from '../do/mosty.ts'
import {tellLater} from '../do/ziemia.ts'
import type {Game} from '../game.ts'
import type {Auto, Bridge, Statek, Train} from '../types.ts'
import {crewOf, parkAt, parkingNear} from './auta.ts'
import {autobusyNa, osPojazdu, sprowadz} from './autobusy.ts'
import {doGarazu} from './garaz.ts'
import {zaznaczPrzeslo} from './przesla.ts'
import {afloat, armadaOf, idle, LONGEST, tow} from './statki.ts'
import {wolajace} from './ruchwodny.ts'
import {shore} from './seasons.ts'
import {ktoWisi, naGorze, wstaja, zlap} from './zwisanie.ts'

// Mosty zwodzone: kto płynie, ten je podnosi, a dzwonek daje czas, żeby zejść. Most nie czeka na nikogo bez końca: kto
// pieszo zostanie na przęśle, ten jedzie z nim w górę (`zwisanie.ts`), a pojazdy mostowy odstawia na brzeg.

/** Tyle sekund wcześniej statek daje znać, że płynie, i najdalej z tylu pól */
const LEAD = 9
const FAR = 48
/** Tyle most czeka na statek, który stanął przed nim i się namyśla */
const WAIT_MS = 12_000
/** Kto odbił się od przęsła, ten chwilę płynie wstecz, a wcale nie zawrócił */
const BOUNCE_MS = 1500
/** Gdy dzwonek już umilkł, tyle dostaje jeszcze ktoś, kto właśnie zjeżdża, i tyle autobus, który trudniej stąd ruszyć */
const ZJEZDZA_MS = 2500
const AUTOBUS_MS = 7000
/** Statek zostawiony pod uniesionym mostem trzyma całą ulicę, więc zabiera go holownik */
const PARKED_MS = 15_000
/** Flotylla nie może trzymać mostu bez końca: potem na dłuższą chwilę wracają kierowcy */
const SHUT_MS = 60_000
const REST_MS = 20_000
/** A tyle rogatki stoją otworem zawsze, choćby następny statek już trąbił */
const BREAK_MS = 6000

interface Watch {
  /** Statki, dla których most się podnosi, i kiedy ostatnio płynęły w jego stronę */
  calls: Map<number, number>
  /** Od kiedy ktoś stoi pod mostem bez ruchu */
  parked: Map<number, number>
  /** Od kiedy rogatki leżą i do kiedy most odpoczywa */
  since: number
  rest: number
}
const watches = new WeakMap<Game, Map<Bridge, Watch>>()

const middle = (b: Placed): Point => ({x: b.x + 0.5 + (DX[b.dir] * (b.n - 1)) / 2, y: b.y + 0.5 + (DY[b.dir] * (b.n - 1)) / 2})

function move(g: Game, b: Bridge, to: Lift['to'] | null, at = g.time): void {
  if (to) b.lift = {to, at}
  else delete b.lift
  zaznaczPrzeslo(g, b, to !== null)
  showBridge(g, b)
}

/** Ile pól przed dziobem jest środek mostu; null, gdy statek płynie gdzie indziej */
function course(s: Statek, b: Bridge): number | null {
  const c = middle(b)
  const way = s.v < -0.1 ? -1 : 1
  const [fx, fy] = [Math.cos(s.angle) * way, Math.sin(s.angle) * way]
  const [dx, dy] = [c.x - s.x, c.y - s.y]
  const ahead = dx * fx + dy * fy
  return Math.abs(dy * fx - dx * fy) < b.n / 2 + 1 + Math.max(0, ahead) * 0.4 ? ahead : null
}

/** Statki, nad którymi przęsło nie może teraz opaść */
function beneath(g: Game, b: Bridge): Statek[] {
  const c = middle(b)
  const out: Statek[] = []
  for (const id of g.world.statekGrid.near(c.x, c.y, LONGEST / 2 + b.n / 2 + 1)) {
    const s = g.world.statki.get(id)!
    const type = statekType(s.type)
    if (!afloat(s) || !needsLift(type, b)) continue
    for (let at = 0; at <= b.n - 1; at += 0.5)
      if (farFromHull(type, s, b.x + 0.5 + DX[b.dir] * at, b.y + 0.5 + DY[b.dir] * at) < 0.65) {
        out.push(s)
        break
      }
  }
  return out
}

const watchOf = (all: Map<Bridge, Watch>, b: Bridge): Watch => {
  let watch = all.get(b)
  if (!watch) all.set(b, (watch = {calls: new Map(), parked: new Map(), since: 0, rest: 0}))
  return watch
}

/** Statkowi, który i tak utknie na mieliźnie, przęsła się nie podnosi */
const plywaPod = (g: Game, type: StatekType, b: Bridge): boolean => {
  const c = middle(b)
  return plywaNa(armadaOf(g).view, type, Math.floor(c.x), Math.floor(c.y))
}

/** Sternik, który płynie na most, woła go z daleka, żeby nie musiał zwalniać */
function call(g: Game, all: Map<Bridge, Watch>, s: Statek): void {
  const w = g.world
  const type = statekType(s.type)
  const reach = Math.min(FAR, 5 + type.length / 2 + Math.abs(s.v) * LEAD)
  for (const id of w.bridgeGrid.near(s.x, s.y, reach)) {
    const b = w.bridges.get(id)!
    if (!needsLift(type, b)) continue
    const ahead = course(s, b)
    if (ahead === null || ahead < -type.length / 2 || ahead > reach || !plywaPod(g, type, b)) continue
    watchOf(all, b).calls.set(s.id, g.time)
  }
}

/** Oba brzegi, od bliższego temu, kto stoi na moście */
function brzegi(b: Bridge, p: Point): [Point, Point] {
  const brzeg = (at: number): Point => ({x: b.x + 0.5 + DX[b.dir] * at, y: b.y + 0.5 + DY[b.dir] * at})
  const [od, za] = [brzeg(-1), brzeg(b.n)]
  return alongBridge(b, p.x, p.y).at < (b.n - 1) / 2 ? [od, za] : [za, od]
}

/** Kto stoi na moście pieszo, łapie się przęsła albo, gdy stoi już przy brzegu, robi na niego ten jeden krok */
function piesi(g: Game, b: Bridge): void {
  const c = middle(b)
  // Spis z góry, bo sprowadzony na brzeg zmienia miejsce w tym, po czym idzie pętla
  for (const p of Array.from(g.playersNear(c.x, c.y, b.n / 2 + GATE))) {
    if (p.wisi || p.riding !== null || p.auto !== null || p.statek !== null || pastGate(b, p.x, p.y) <= 0) continue
    if (pojedzie(b, p.x, p.y) && zlap(g, b, p)) continue
    const [bank] = brzegi(b, p)
    const spot = g.canStand(bank.x, bank.y) && !g.world.blocked(Math.floor(bank.x), Math.floor(bank.y)) ? bank : shore(g, bank.x, bank.y)
    if (!spot || pastGate(b, spot.x, spot.y) > 0) continue
    g.teleport(p, spot.x, spot.y)
    g.toast(p, 'Mostowy poprosił na brzeg. Statek nie ma hamulca.')
  }
}

/** Auto staje przy krawężniku na bliższym brzegu, a gdy tam tłok, na dalszym. Bez wolnego miejsca po prostu stoi za rogatką. */
function naBrzeg(g: Game, b: Bridge, a: Auto): void {
  const [bliski, daleki] = brzegi(b, a)
  const suche = (q: Point): boolean => pastGate(b, q.x, q.y) <= 0
  const spot = parkingNear(g, bliski.x, bliski.y, a.type, a, suche) ??
    parkingNear(g, daleki.x, daleki.y, a.type, a, suche) ?? {...bliski, angle: a.angle}
  parkAt(g, a, spot)
  const crew = crewOf(g, a)
  const owner = g.world.players.get(a.owner)
  const text = msg('Most idzie w górę, więc {auto} stoi teraz na brzegu.', {auto: msg(autoType(a.type).name)})
  if (crew.size) for (const p of crew) g.toast(p, text)
  else if (owner) tellLater(g, owner, text)
}

/** Autobusy, które choć kawałkiem są za rogatką */
function autobusy(g: Game, b: Bridge): Train[] {
  const out: Train[] = []
  for (let i = -1; i <= b.n; i++)
    for (const t of autobusyNa(g, b.x + DX[b.dir] * i, b.y + DY[b.dir] * i))
      if (!out.includes(t) && osPojazdu(t).some(q => pastGate(b, q.x, q.y) > 0)) out.push(t)
  return out
}

/** Czy pojazdy zjechały już z mostu. Po `spoznione` milisekundach od ostatniego dzwonka mostowy bierze sprawę w swoje ręce. */
function pusty(g: Game, b: Bridge, spoznione: number): boolean {
  const c = middle(b)
  let pusto = true
  for (const id of Array.from(g.world.autoGrid.near(c.x, c.y, b.n / 2 + GATE))) {
    const a = g.world.autos.get(id)!
    if (pastGate(b, a.x, a.y) <= 0) continue
    if (a.driver && Math.abs(a.v) > 0.3 && spoznione < ZJEZDZA_MS) pusto = false
    else naBrzeg(g, b, a)
  }
  for (const t of autobusy(g, b)) {
    if (spoznione < AUTOBUS_MS) pusto = false
    else zMostu(g, b, t)
  }
  return pusto
}

/** Autobus najchętniej trafia na brzeg, na który jechał. Gdy na żadnym nie ma dla niego miejsca, czeka w garażu. */
function zMostu(g: Game, b: Bridge, t: Train): void {
  const glowa = osPojazdu(t)[0]!
  const [bliski, daleki] = brzegi(b, glowa)
  const naprzod = (daleki.x - glowa.x) * Math.cos(glowa.angle) + (daleki.y - glowa.y) * Math.sin(glowa.angle) > 0
  const ludzie = g.riders(t)
  if (sprowadz(g, t, naprzod ? [daleki, bliski] : [bliski, daleki], q => pastGate(b, q.x, q.y) > 0)) {
    for (const p of ludzie) g.toast(p, msg('Most idzie w górę, więc {auto} stoi teraz na brzegu.', {auto: t.name}))
  } else doGarazu(g, t, 'Most zwodzony szedł w górę, a na brzegu nie było wolnego miejsca.', true)
}

/** Kto stoi pod uniesionym mostem i nie odpływa, tego odholowują w bok */
function shoo(g: Game, b: Bridge, watch: Watch, under: readonly Statek[]): void {
  for (const id of watch.parked.keys()) if (!under.some(s => s.id === id)) watch.parked.delete(id)
  for (const s of under) {
    if (!idle(g, s)) watch.parked.delete(s.id)
    else if (!watch.parked.has(s.id)) watch.parked.set(s.id, g.time)
    else if (g.time - watch.parked.get(s.id)! > PARKED_MS) {
      const far = statekType(s.type).length / 2 + 1.5
      const c = middle(b)
      tow(g, s, at => Math.hypot(at.x - c.x, at.y - c.y) > far + b.n / 2)
      watch.parked.delete(s.id)
    }
  }
}

function work(g: Game, all: Map<Bridge, Watch>, b: Bridge, watch: Watch): void {
  if (g.world.bridges.get(b.id) !== b) {
    zaznaczPrzeslo(g, b, false)
    wstaja(g, b)
    return void all.delete(b)
  }
  const {calls} = watch
  const under = b.lift ? beneath(g, b) : []
  for (const [id, at] of calls) {
    const s = g.world.statki.get(id)
    const passed = s && !under.includes(s) && g.time - at > BOUNCE_MS && (course(s, b) ?? 0) < 0
    if (!s || !afloat(s) || passed || g.time - at > WAIT_MS) calls.delete(id)
  }
  const up = b.lift?.to === 'gora'
  if (up && !under.length && g.time - watch.since > SHUT_MS) watch.rest = g.time + REST_MS
  const wanted = under.length > 0 || (calls.size > 0 && g.time >= watch.rest)
  if (!b.lift) {
    if (wanted) {
      watch.since = g.time
      move(g, b, 'dzwoni')
    } else if (g.time >= watch.rest) all.delete(b)
    return
  }
  const open = raised(b, g.time)
  if (b.lift.to === 'dzwoni') {
    const spoznione = g.time - b.lift.at - ringMs(b.n)
    if (!wanted) move(g, b, null)
    else if (spoznione >= 0 && pusty(g, b, spoznione)) {
      move(g, b, 'gora')
      piesi(g, b)
    }
    return
  }
  // Gdyby ktoś mimo rogatek znalazł się na moście, i tak nie ma tam na czym stać
  pusty(g, b, Infinity)
  piesi(g, b)
  ktoWisi(g, b)
  if (up && open === 1) naGorze(g, b)
  shoo(g, b, watch, under)
  if (up && !wanted && open === 1) move(g, b, 'dol')
  else if (!up && wanted) move(g, b, 'gora', g.time - LIFT_MS * open)
  else if (!up && open === 0) {
    watch.rest = Math.max(watch.rest, g.time + BREAK_MS)
    move(g, b, null)
    wstaja(g, b)
  }
}

/** Co trzy takty: kto płynie, ten woła mosty przed sobą, a mosty w ruchu robią swoje */
export function stepZwodzone(g: Game): void {
  let all = watches.get(g)
  if (!all) watches.set(g, (all = new Map()))
  for (const id of armadaOf(g).helms.keys()) {
    const s = g.world.statki.get(id)
    if (s && afloat(s) && !idle(g, s)) call(g, all, s)
  }
  // Kapitan zna swoją trasę, więc sam mówi, który most będzie mu potrzebny
  for (const [b, kto] of wolajace(g)) for (const s of kto) watchOf(all, b).calls.set(s.id, g.time)
  for (const [b, watch] of all) work(g, all, b, watch)
}

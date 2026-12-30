import {alongBridge, type Placed} from '../../shared/catalog/mosty.ts'
import {type StatekType, statekType} from '../../shared/catalog/statki.ts'
import {autoType} from '../../shared/catalog/auta.ts'
import {DX, DY, type Point} from '../../shared/geo.ts'
import {msg} from '../../shared/i18n/tlumacz.ts'
import {farFromHull, needsLift, plywaNa} from '../../shared/zegluga.ts'
import {GATE, type Lift, LIFT_MS, pastGate, raised, ringMs} from '../../shared/zwodzone.ts'
import {showBridge} from '../do/mosty.ts'
import {tellLater} from '../do/ziemia.ts'
import type {Game} from '../game.ts'
import type {Bridge, Statek} from '../types.ts'
import {crewOf, parkAt, parkingNear} from './auta.ts'
import {afloat, armadaOf, idle, LONGEST, tow} from './statki.ts'
import {wolajace} from './ruchwodny.ts'
import {shore} from './seasons.ts'

// Mosty zwodzone: kto płynie, ten je podnosi, a kto stoi na przęśle, na tego most czeka

/** Tyle sekund wcześniej statek daje znać, że płynie, i najdalej z tylu pól */
const LEAD = 9
const FAR = 48
/** Tyle most czeka na statek, który stanął przed nim i się namyśla */
const WAIT_MS = 12_000
/** Kto odbił się od przęsła, ten chwilę płynie wstecz, a wcale nie zawrócił */
const BOUNCE_MS = 1500
/** Tyle dostają maruderzy na przęśle, zanim ktoś ich z niego sprowadzi */
const PATIENCE_MS = 14_000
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

/** Brzeg bliższy temu, kto stoi na moście */
function bankNear(b: Bridge, p: Point): Point {
  const at = alongBridge(b, p.x, p.y).at < (b.n - 1) / 2 ? -1 : b.n
  return {x: b.x + 0.5 + DX[b.dir] * at, y: b.y + 0.5 + DY[b.dir] * at}
}

/** Czy na moście jest pusto. Kto się zasiedział, tego `hurry` sprowadza na brzeg razem z autem. */
function empty(g: Game, b: Bridge, hurry: boolean): boolean {
  const c = middle(b)
  const reach = b.n / 2 + GATE
  let clear = true
  // Spisy z góry, bo sprowadzony na brzeg zmienia miejsce w tym, po czym idzie pętla
  const people = [...g.playersNear(c.x, c.y, reach)]
  const autos = [...g.world.autoGrid.near(c.x, c.y, reach)]
  for (const p of people) {
    if (p.riding !== null || p.auto !== null || p.statek !== null || pastGate(b, p.x, p.y) <= 0) continue
    clear = false
    if (!hurry) continue
    const bank = bankNear(b, p)
    const spot = g.canStand(bank.x, bank.y) && !g.world.blocked(Math.floor(bank.x), Math.floor(bank.y)) ? bank : shore(g, bank.x, bank.y)
    if (!spot || pastGate(b, spot.x, spot.y) > 0) continue
    g.teleport(p, spot.x, spot.y)
    g.toast(p, 'Mostowy poprosił na brzeg. Statek nie ma hamulca.')
  }
  for (const id of autos) {
    const a = g.world.autos.get(id)!
    if (pastGate(b, a.x, a.y) <= 0) continue
    clear = false
    const bank = hurry && bankNear(b, a)
    const spot = bank && parkingNear(g, bank.x, bank.y, a.type, a)
    if (!spot) continue
    parkAt(g, a, spot)
    const crew = crewOf(g, a)
    const owner = g.world.players.get(a.owner)
    const text = msg('Most idzie w górę, więc {auto} stoi teraz na brzegu.', {auto: msg(autoType(a.type).name)})
    if (crew.size) for (const p of crew) g.toast(p, text)
    else if (owner) tellLater(g, owner, text)
  }
  return clear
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
  if (g.world.bridges.get(b.id) !== b) return void all.delete(b)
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
    const rung = g.time - b.lift.at
    if (!wanted) move(g, b, null)
    else if (rung >= ringMs(b.n) && empty(g, b, rung >= PATIENCE_MS)) move(g, b, 'gora')
    return
  }
  // Gdyby ktoś mimo rogatek znalazł się na moście, i tak nie ma tam na czym stać
  empty(g, b, true)
  shoo(g, b, watch, under)
  if (up && !wanted && open === 1) move(g, b, 'dol')
  else if (!up && wanted) move(g, b, 'gora', g.time - LIFT_MS * open)
  else if (!up && open === 0) {
    watch.rest = Math.max(watch.rest, g.time + BREAK_MS)
    move(g, b, null)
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

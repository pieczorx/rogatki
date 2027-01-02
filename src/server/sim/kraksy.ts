import {PORZUCONY_MS} from '../../shared/balance.ts'
import {vehicle} from '../../shared/catalog/vehicles.ts'
import {UPGRADES, upgradePrice} from '../../shared/catalog/upgrades.ts'
import {chunkAt, type Dir, distance, DX, DY, type Point} from '../../shared/geo.ts'
import {type Msg, msg, type Params} from '../../shared/i18n/tlumacz.ts'
import type {Layer} from '../../shared/rail.ts'
import {headingAt, headTile, type Motion, poseAt, type Pose, posesBehind, segmentLength, tileAt, travel} from '../../shared/motion.ts'
import {BUMP_SPEED, repairCost, wreckMs} from '../../shared/semafory.ts'
import {trainCrashed} from '../do/orders.ts'
import {tellLater} from '../do/ziemia.ts'
import type {Game} from '../game.ts'
import {wolno} from '../zgody.ts'
import type {Player, Station, Train} from '../types.ts'
import {delayed} from './events.ts'
import {dajZnacWlascicielowi, doGarazu, uSiebie, wysadz} from './garaz.ts'
import {effectOf} from './skutki.ts'
import {freeSpot, keysUnder, relocate, specOf, tilesUnder} from './trains.ts'

/** Bliżej niż tyle od osi drugiego składu jest już blacha */
const TOUCH = 0.42
const STEP = 0.1
/** Tyle kraks z cudzymi pociągami w takim czasie zamyka cudze tory na taki czas */
const OFFENCES = 3
const OFFENCE_MS = 10 * 60_000
const BAN_MS = 15 * 60_000
/** Tyle przerwy między wieściami, że laweta znowu przestawiła ten sam pociąg */
const O_LAWECIE_MS = 10 * 60_000
/** Tyle czasu po kraksie maszynista jedzie jak na egzaminie */
const CAREFUL_MS = 4 * 60_000
const LEAST_WRECK_MS = 12_000

const wrap = (a: number): number => Math.abs(Math.atan2(Math.sin(a), Math.cos(a)))

interface Spine {
  x: number
  y: number
  seg: number
  d: number
  dirs: readonly Dir[]
  /** Wyjazd z pola, na którym jest czoło: przełożona zwrotnica zmienia łuk pod pociągiem */
  out: Dir | undefined
  cars: number
  length: number
  line: Point3[]
}
/** Punkt osi składu: `pietro` 1 jest na wiadukcie, -1 pod nim, a 0 tam, gdzie poziom jest tylko jeden */
type Point3 = Pose & {pietro: -1 | 0 | 1}
const spines = new WeakMap<Train, Spine>()

function pietro(g: Game, layer: Layer, {x, y, angle}: Pose): -1 | 0 | 1 {
  const [tx, ty] = [Math.floor(x), Math.floor(y)]
  if (!g.world.wiadukt(tx, ty)) return 0
  return g.world.wiadukty.poziom(layer, x, y, angle) === null ? -1 : 1
}

/** Oś składu co ćwierć pola, od czoła. O ten sam pociąg pytają wszyscy dookoła, więc liczy się raz na położenie. */
function spineOf(g: Game, t: Train): Spine {
  const {x, y, seg, d, dirs} = t.motion
  const old = spines.get(t)
  if (
    old &&
    old.d === d &&
    old.seg === seg &&
    old.x === x &&
    old.y === y &&
    old.dirs === dirs &&
    old.out === dirs[seg] &&
    old.cars === t.cars.length
  )
    return old
  const {length} = specOf(t)
  const line = posesBehind(t.motion, length, 0.25).map(p => ({...p, pietro: pietro(g, t.layer, p)}))
  const made = {x, y, seg, d, dirs, out: dirs[seg], cars: t.cars.length, length, line}
  spines.set(t, made)
  return made
}

function near(at: Point3, line: readonly Point3[]): number {
  for (let i = 0; i < line.length; i++) {
    const [dx, dy] = [line[i]!.x - at.x, line[i]!.y - at.y]
    // Pociąg na wiadukcie i pociąg pod nim mijają się o cały metr
    if (dx * dx + dy * dy < TOUCH * TOUCH && at.pietro * line[i]!.pietro >= 0) return i
  }
  return -1
}

/** Pociągi kupione dawno temu na jednej stacji stoją w sobie. Zderzą się dopiero, gdy raz się rozjadą. */
export function overlapped(g: Game, t: Train, o: Train): boolean {
  // Oś składu liczy się długo, a prawie każdy pociąg widoczny na torze jest po prostu daleko
  const [here, there] = [headTile(t.motion), headTile(o.motion)]
  if (distance(here.x, here.y, there.x, there.y) > specOf(t).length + specOf(o).length + 3) return false
  const [mine, his] = [spineOf(g, t), spineOf(g, o)]
  const [a, b] = [mine.line[0]!, his.line[0]!]
  if (distance(a.x, a.y, b.x, b.y) > mine.length + his.length + 1) return false
  return near(a, his.line) >= 0 || near(b, mine.line) >= 0
}

export interface Touch {
  foe: Train
  /** Ile czoło może jeszcze przejechać */
  at: number
  /** Prędkość zetknięcia */
  v: number
  how: 'czolo' | 'tyl' | 'bok'
  spot: Pose
}

/** W co wjedzie czoło pociągu, gdy przejedzie jeszcze `move` pól. Prawie zawsze kończy się na dwóch pytaniach do mapy. */
export function firstTouch(g: Game, t: Train, move: number): Touch | null {
  const m = t.motion
  let {x, y} = tileAt(m, m.seg)
  const foes: Train[] = []
  let left = m.d + move + 0.6
  for (let i = m.seg; left > 0; i++) {
    for (const o of g.track.on.get(g.world.klucz(t.layer, x, y, headingAt(m, i))) ?? [])
      if (o !== t && foes.length < 4 && !foes.includes(o)) foes.push(o)
    const d = m.dirs[i]
    if (d === undefined) break
    left -= segmentLength(m, i)
    x += DX[d]
    y += DY[d]
  }
  if (!foes.length) return null
  const at = (behind: number): Point3 => {
    const pose = poseAt(m, behind)
    return {...pose, pietro: pietro(g, t.layer, pose)}
  }
  const head = at(0)
  const bodies = foes.map(o => ({o, line: spineOf(g, o).line})).filter(({line}) => near(head, line) < 0)
  // Zawsze krok na zapas, żeby po zatrzymaniu między zderzakami został prześwit
  for (let i = 1; bodies.length && i <= Math.ceil(move / STEP) + 1; i++) {
    const pose = at(-i * STEP)
    for (const {o, line} of bodies) {
      const hit = near(pose, line)
      if (hit < 0) continue
      const other = line[hit]!
      const turn = wrap(pose.angle - other.angle)
      // Ogon, który ucieka szybciej, niż się za nim jedzie, nikogo nie uderzy, choćby jeszcze schodził z tego samego pola
      if (turn < 2 && o.motion.v * Math.cos(turn) >= m.v && o.motion.v > 0) continue
      const [vx, vy] = [m.v * Math.cos(pose.angle), m.v * Math.sin(pose.angle)]
      const [ox, oy] = [o.motion.v * Math.cos(other.angle), o.motion.v * Math.sin(other.angle)]
      return {
        foe: o,
        at: (i - 1) * STEP,
        v: Math.hypot(vx - ox, vy - oy),
        how: turn > 2 ? 'czolo' : turn < 0.9 ? 'tyl' : 'bok',
        spot: pose
      }
    }
  }
  return null
}

const halt = (g: Game, t: Train): void => {
  t.motion.v = 0
  t.motion.target = 0
  g.motionChanged.add(t)
}

/** Dwa pociągi w jednym miejscu: powoli to stuknięcie zderzakami, szybciej kraksa */
export function collide(g: Game, t: Train, touch: Touch): void {
  const {foe, spot, v} = touch
  travel(t.motion, touch.at)
  const key = chunkAt(Math.floor(spot.x), Math.floor(spot.y))
  g.out.chunk(key, 'efekt', {t: 'czolowka', x: spot.x, y: spot.y, angle: spot.angle, v, trains: [t.id, foe.id]})
  if (v < BUMP_SPEED) {
    for (const one of touch.how === 'czolo' ? [t, foe] : [t]) {
      halt(g, one)
      if (one.status === 'wykolejony') continue
      one.status = 'postoj'
      one.waitUntil = Math.max(one.waitUntil, g.time + 1500)
      g.trainsChanged.add(one)
    }
    return
  }
  crash(g, t, touch)
}

interface Verdict {
  guilty: Train | null
  why: string
}

/** Czyj tor jest pod czołem */
function gospodarz(g: Game, t: Train): number {
  const {x, y} = headTile(t.motion)
  return g.world.wlascicielToru(t.layer, x, y, headingAt(t.motion, t.motion.seg))
}

/** Kto zawinił. Winny płaci za oba składy, a gdy nie da się go wskazać, każdy płaci za swój. */
export function judge(g: Game, t: Train, {foe, how}: Touch): Verdict {
  const [mine, his] = [g.track.trip(t).guilty, g.track.trip(foe).guilty]
  if (mine !== his) return {guilty: mine ? t : foe, why: 'przejazd na czerwonym'}
  if (foe.status === 'wykolejony') return {guilty: t, why: 'wjazd we wrak'}
  if (how === 'tyl') return {guilty: t, why: 'wjazd w tył'}
  const host = gospodarz(g, t)
  const [home, away] = [t.owner === host, foe.owner === host]
  if (foe.motion.v < 0.3) {
    // Kto zaparkował na cudzym torze, ten sam się prosił
    if (home && !away) return {guilty: null, why: 'postój na cudzym torze'}
    return {guilty: t, why: 'wjazd w stojący skład'}
  }
  if (how === 'bok') return {guilty: t, why: 'wjazd w bok'}
  if (home !== away) return {guilty: home ? foe : t, why: 'jazda pod prąd cudzego toru'}
  return {guilty: null, why: 'nikt nie ustąpił'}
}

/** Ile wart jest skład razem z ulepszeniami */
const valueOf = (t: Train): number =>
  t.cars.reduce((sum, c) => {
    const {price} = vehicle(c.type)
    return (
      sum +
      price +
      (c.upgrades ?? []).reduce(
        (all, id) =>
          all +
          upgradePrice(
            UPGRADES.find(u => u.id === id)!,
            price
          ),
        0
      )
    )
  }, 0)

const billOf = (t: Train, v: number): number =>
  t.status === 'wykolejony' ? 0 : Math.round(repairCost(valueOf(t), v) * (t.cars[0]!.upgrades?.includes('zderzak') ? 0.5 : 1))

function crash(g: Game, t: Train, touch: Touch): void {
  const {foe, v} = touch
  const {guilty, why} = judge(g, t, touch)
  const host = gospodarz(g, t)
  const both = [t, foe]
  const bills = both.map(one => billOf(one, v))
  const owners = both.map(one => g.world.players.get(one.owner))
  const sum = bills[0]! + bills[1]!
  both.forEach((one, i) => {
    const owner = owners[i]
    if (!owner) return
    const bill = guilty ? (guilty === one ? sum : 0) : bills[i]!
    const paid = Math.min(bill, Math.max(0, owner.money))
    if (paid) g.earn(owner, -paid, 'kary')
    // Kto rozbił dwa własne pociągi, temu wystarczy jeden napis
    if (guilty && guilty !== one && owners[0] === owners[1]) return
    const tell = (text: string, more?: Params): void =>
      g.toast(owner, msg(text, {pociag: (guilty ?? t).name, powod: msg(why), koszt: paid, ...more}), 'zle')
    if (guilty === one)
      tell(paid ? 'Kraksa. Winny pojazd: {pociag}, {powod}. Naprawa: {koszt:zl}.' : 'Kraksa. Winny pojazd: {pociag}, {powod}.')
    else if (guilty) tell('Kraksa. Winny pojazd: {pociag} ({kto}), {powod}. Za naprawę płaci winny.', {kto: g.nameOf(guilty.owner)})
    else if (owners[0] !== owners[1])
      tell(
        paid
          ? 'Kraksa bez winnego: {powod}. Każdy płaci za swoje. Naprawa: {koszt:zl}.'
          : 'Kraksa bez winnego: {powod}. Każdy płaci za swoje.'
      )
    else if (i) tell('Kraksa: {pociag} i {drugi} na jednym torze. Pomogą mijanka i semafory.', {drugi: foe.name})
  })
  // Dwa własne pociągi to jedna kraksa, a nie dwie
  for (const owner of new Set(owners)) if (owner) g.bump(owner, 'zderzenia')
  for (const one of both) if (one.status !== 'wykolejony') wreck(g, one, v)
  if (t.owner === foe.owner) return
  const culprit = guilty ? guilty.owner : t.owner === host ? foe.owner : foe.owner === host ? t.owner : null
  const p = culprit === null ? undefined : g.world.players.get(culprit)
  if (p) offence(g, p)
}

function wreck(g: Game, t: Train, v: number): void {
  halt(g, t)
  g.track.letGo(t)
  g.track.waits(t, null, g.time)
  trainCrashed(g, t)
  const owner = g.world.players.get(t.owner)
  if (owner) delayed(g, owner)
  for (const rider of g.riders(t)) {
    g.stepOff(rider)
    g.toast(rider, 'Kraksa! Wychodzisz z otarciami. Bilet przepada na twoją korzyść.', 'zle')
  }
  t.status = 'wykolejony'
  const {x, y} = headTile(t.motion)
  // Dźwig i tak musi dojechać i podnieść wagony, więc szybciej się nie da
  t.waitUntil = g.time + Math.max(LEAST_WRECK_MS, wreckMs(v) * (1 - effectOf(g, 'sprzatanie', x + 0.5, y + 0.5)))
  // Bilety płaci się przy wysiadaniu, więc zwrot to po prostu puste wagony
  t.groups = []
  t.route = []
  g.track.trip(t).yields = null
  g.track.trip(t).guilty = false
  g.trainsChanged.add(t)
  g.world.touch('pociag', t)
}

/** Tornado kładzie stojący skład na bok. To niczyja wina, więc nikt za nic nie płaci, a dźwig przyjeżdża sam. */
export function przewroc(g: Game, t: Train, ms: number): void {
  halt(g, t)
  g.track.letGo(t)
  g.track.waits(t, null, g.time)
  t.status = 'wykolejony'
  t.waitUntil = g.time + ms
  t.route = []
  g.track.trip(t).yields = null
  g.trainsChanged.add(t)
  g.world.touch('pociag', t)
}

/** Kto w kółko rozbija cudze pociągi, przez jakiś czas pojeździ tylko po swoich torach */
function offence(g: Game, p: Player): void {
  p.crashes = [...(p.crashes ?? []).filter(at => g.time - at < OFFENCE_MS), g.time]
  if (p.crashes.length >= OFFENCES) {
    p.crashes = []
    p.bannedUntil = g.time + BAN_MS
    g.toast(p, 'Za dużo kraks. Przez kwadrans cudze tory są dla ciebie zamknięte.', 'zle')
  }
  g.world.touch('gracz', p)
}

/** Tyle pól od miejsca kraksy dźwig szuka wolnego toru, zanim odstawi pociąg do garażu */
const OBOK_KRAKSY = 12

/** Wolny tor tuż obok, o ile właścicielowi wolno po nim jeździć: stąd maszynista po prostu rusza dalej */
function obok(g: Game, t: Train): Motion | null {
  if (t.layer === 'bus') return null
  const axis = headingAt(t.motion, t.motion.seg) ?? 0
  const motion = freeSpot(g, t.layer, headTile(t.motion), axis, specOf(t).length, OBOK_KRAKSY, {t})
  const closed = closedTo(g, t)
  return motion && closed && tilesUnder({...t, motion}).some(q => closed(q.x, q.y, null)) ? null : motion
}

/** Rozstawia pociągi, które stoją w jednym miejscu */
export function spread(g: Game, t: Train): void {
  const motion = uSiebie(g, t)?.motion ?? obok(g, t)
  if (motion) relocate(g, t, motion)
  else doGarazu(g, t, 'Stał w tym samym miejscu co inny pojazd, a obok nie było wolnego toru.', true)
}

/** Maszynista stoi, bo nie ma dokąd jechać, i sam z siebie nie ruszy */
const bezradny = (t: Train): boolean => t.status === 'brak-trasy' || t.status === 'brak-pradu' || t.status === 'bocznica'

/** Kiedy laweta ostatnio przestawiała ten pojazd */
const holowany = new WeakMap<Train, number>()

/**
 * Pociąg, który nigdzie się nie wybiera, zagradza komuś drogę: laweta zabiera go na wolny tor przy przystanku właściciela,
 * a gdy takiego nie ma, do garażu.
 */
export function tow(g: Game, t: Train, avoid: ReadonlySet<number>): boolean {
  if ((t.driver && !bezradny(t)) || t.motion.v > 0 || t.status === 'wykolejony' || t.garaz) return false
  // Między dwoma ruchliwymi przystankami woziłaby go w kółko, więc drugi raz szuka już tylko tam, gdzie nikt nie staje
  const niedawno = g.time - (holowany.get(t) ?? -Infinity) < O_LAWECIE_MS
  holowany.set(t, g.time)
  const cel = uSiebie(g, t, {avoid, naUboczu: niedawno})
  const owner = g.world.players.get(t.owner)
  if (!cel) {
    doGarazu(g, t, 'Zagradzał tor, a przy twoich przystankach nie było wolnego miejsca.', true)
    if (owner)
      tellLater(
        g,
        owner,
        msg('Pojazd {pociag} zagradzał tor, a przy twoich przystankach nie ma miejsca. Czeka w garażu, dowóz jest za darmo.', {
          pociag: t.name
        })
      )
    return true
  }
  wysadz(g, t)
  relocate(g, t, cel.motion)
  dajZnacWlascicielowi(g, t)
  // Wystarczy, że właściciel dowie się raz na jakiś czas
  if (owner && g.ready(owner, `laweta ${t.id}`, O_LAWECIE_MS))
    g.toast(
      owner,
      msg('Pojazd {pociag} zagradza tor, więc laweta przestawia go na przystanek {stacja}.', {pociag: t.name, stacja: cel.stacja.name})
    )
  return true
}

/** Od ilu milisekund pojazd się nie rusza. Po restarcie serwera liczy się od nowa. */
export function stoiOd(g: Game, t: Train): number {
  const trip = g.track.trip(t)
  if (t.motion.v > 0) return 0
  return g.time - (trip.ruch ??= g.time)
}

/** Czyj tor zajmuje pojazd, który nie ma tam zgody na postój; null, gdy stoi u siebie, u znajomego albo na niczyim */
export function uKogo(g: Game, t: Train): Player | null {
  // Autobus stoi na ulicy, a ulice są wspólne, choćby biegł nimi czyjś tramwaj
  if (t.layer === 'bus') return null
  const owner = g.world.players.get(t.owner)
  for (const key of keysUnder(g, t)) {
    const host = g.world.wlascicielKlucza(key)
    if (host && host !== t.owner && !(owner && wolno(g, owner, host))) return g.world.players.get(host) ?? null
  }
  return null
}

/** Laweta zabiera pojazd z cudzego toru na przystanek jego właściciela, a gdy tam wszędzie tłok, do garażu. Null oznacza garaż. */
export function odwiez(g: Game, t: Train, powod: Msg): Station | null {
  const cel = uSiebie(g, t)
  if (!cel) {
    doGarazu(g, t, powod, true)
    return null
  }
  wysadz(g, t)
  t.waitUntil = 0
  relocate(g, t, cel.motion)
  dajZnacWlascicielowi(g, t)
  return cel.stacja
}

/** Co kilka sekund: porzucone pojazdy znikają z cudzych torów, żeby nikt nie blokował nikogo na pół wieczoru */
export function stepPorzucone(g: Game): void {
  for (const t of g.world.trains.values()) {
    // Drezyna bez załogi stoi obok toru, więc nikomu nie wadzi
    if (t.motion.v > 0 || t.status === 'wykolejony' || !g.track.under(t).length || stoiOd(g, t) < PORZUCONY_MS) continue
    const host = uKogo(g, t)
    if (!host) continue
    g.track.trip(t).ruch = g.time
    const cel = odwiez(g, t, msg('Długo stał na cudzym torze. Gospodarz: {kto}.', {kto: host.name}))
    const owner = g.world.players.get(t.owner)
    if (!owner) continue
    tellLater(
      g,
      owner,
      cel
        ? msg('Pojazd {pociag} długo stał na cudzym torze, więc laweta odwozi go na przystanek {stacja}.', {
            pociag: t.name,
            stacja: cel.name
          })
        : msg('Pojazd {pociag} długo stał na cudzym torze i jedzie do garażu. Dowóz stamtąd jest za darmo.', {pociag: t.name})
    )
  }
}

/** Dźwig skończył: pociąg znowu stoi na szynach, a gdy nie ma na nich miejsca, czeka w garażu */
export function rescue(g: Game, t: Train): void {
  const motion = uSiebie(g, t)?.motion ?? obok(g, t)
  if (!motion) {
    doGarazu(g, t, 'Po kraksie nie było go gdzie postawić.', true)
    const owner = g.world.players.get(t.owner)
    const co = msg('{pociag} jest po kraksie w garażu, bo na torze nie było miejsca. Dowóz jest za darmo.', {pociag: t.name})
    if (owner) tellLater(g, owner, co)
    return
  }
  t.waitUntil = 0
  t.throttle = t.driver ? 1 : 0
  g.track.trip(t).careful = g.time + CAREFUL_MS
  relocate(g, t, motion)
}

// --- Cudze tory ---

export const bannedFrom = (g: Game, owner: number): boolean => (g.world.players.get(owner)?.bannedUntil ?? 0) > g.time

/** Pola, na które właściciel toru nie wpuści tego pociągu. Null, gdy nikt nikomu niczego nie zabrania. */
export function closedTo(g: Game, t: Train): ((x: number, y: number, d: Dir | null) => boolean) | null {
  const out = bannedFrom(g, t.owner)
  if (!out && !g.track.closed.size) return null
  return (x, y, d) => {
    const host = g.world.wlascicielToru(t.layer, x, y, d)
    return host !== 0 && host !== t.owner && (out || (g.track.closed.has(host) && !g.world.zgoda(host, t.owner)))
  }
}

/** Czy pociąg może wjechać na sąsiednie pole. Kto już stoi na zamkniętym torze, z niego wyjedzie. */
export function barred(g: Game, t: Train, at: Point, d: Dir): boolean {
  const closed = closedTo(g, t)
  if (!closed?.(at.x + DX[d], at.y + DY[d], d) || closed(at.x, at.y, d)) return false
  if (t.driver?.kind === 'gracz') {
    const p = g.world.players.get(t.driver.id)
    if (p && g.ready(p, 'cudzy-tor', 8000)) {
      const host = g.nameOf(g.world.wlascicielToru(t.layer, at.x + DX[d], at.y + DY[d], d))
      g.toast(
        p,
        bannedFrom(g, t.owner)
          ? 'Cudze tory są na razie zamknięte. Trochę dużo kraks.'
          : msg('Dalej tor prywatny: {kto} wpuszcza tylko swoje pociągi i znajomych ze zgodą.', {kto: host})
      )
    }
  }
  return true
}

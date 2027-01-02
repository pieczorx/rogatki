import {stajeDo, stopTypeOf} from '../../shared/catalog/przystanki.ts'
import {BRAKE, COAST, type Consist, consistOf, liftedOff} from '../../shared/consist.ts'
import {PIGEON_SPEED} from '../../shared/events.ts'
import {chunkAt, type Dir, DX, DY, opposite, type Point, stepLength, tileKey} from '../../shared/geo.ts'
import {dalej, przesiej} from '../../shared/kursy.ts'
import {
  advance,
  brakingDistance,
  headTile,
  headingAt,
  type Motion,
  reverse,
  reaches,
  roomAhead,
  segmentLength,
  tileAt,
  tilesIn,
  trimTail
} from '../../shared/motion.ts'
import {cenaTorow} from '../../shared/oplaty.ts'
import {polaPeronu} from '../../shared/przystanki.ts'
import {exits, type Layer} from '../../shared/rail.ts'
import {railState, troubleAt} from '../../shared/seasons.ts'
import {defaultExit, RIDE_FEE} from '../../shared/semafory.ts'
import type {Game} from '../game.ts'
import type {Player, Station, Train} from '../types.ts'
import {MOST, POCIAG, PRZEJAZD, semaforNa, TLOK, USZKODZONE} from '../znaki.ts'
import {miejscePrzy, polaPod, stepBus, zajmij} from './autobusy.ts'
import {bump, forget, lookAhead} from './crossings.ts'
import {flock} from './events.ts'
import {przezCzapke} from './hamulec.ts'
import {barred, closedTo, collide, firstTouch, rescue} from './kraksy.ts'
import {zaplac, zaTory} from './ksiega.ts'
import {dopilnuj} from './kurs.ts'
import {lukLimit} from './luki.ts'
import {odjazd, przedJednymTorem, zamierza} from './mijanie.ts'
import {podPradem, wybierz} from './naprzod.ts'
import {podjazdem, trips} from './objazd.ts'
import {stawkaPociagu} from './oplaty.ts'
import {stationOf} from './passengers.ts'
import {trzymaOdstep} from './odstepy.ts'
import {omija} from './perony.ts'
import {bezDrogi, CHWILA_MS, naBocznicy, niePojedzie, wKorku} from './postoj.ts'
import {przedZwierzem} from './sekrety/zwierzeta.ts'
import {crowded, depart, drogaHamowania, miejscePostoju, nextRed, nextTrain, passed, viewOf, zPrzeciwka} from './semafory.ts'
import {doliczZajete, zmienTor} from './torStacji.ts'
import {limitTorowiska, naPeronie, peronyAt, przedCzolem} from './tramwaje.ts'
import {brakToru, zapamietajSzlak} from './wyrwa.ts'
import {naTorach} from './wypadki.ts'
import {zrealizuj} from './zamowienia.ts'

/** Pociąg stojący i jadący bez zmian też przypomina o sobie, żeby klient nie rozjechał się z serwerem */
const RESYNC_TICKS = 30

const specs = new WeakMap<Train, Consist>()
/** O ten sam pociąg pyta się wiele razy z rzędu */
let last: Train | null = null
let lastSpec: Consist | null = null

export function specOf(t: Train): Consist {
  if (t === last) return lastSpec!
  let spec = specs.get(t)
  if (!spec) specs.set(t, (spec = consistOf(t.cars, t.layer)))
  last = t
  lastSpec = spec
  return spec
}

/** Po zmianie składu trzeba policzyć pociąg od nowa */
export function refit(t: Train): void {
  specs.delete(t)
  last = null
}

/** Pola, na których stoi pociąg, od czoła do ogona */
export function tilesUnder(t: Train): Point[] {
  if (t.motion.szlak) return polaPod(t)
  const m = t.motion
  const out = [headTile(m)]
  let rest = specOf(t).length - m.d
  for (let i = m.seg - 1; i >= 0 && rest > 0; i--) {
    out.push(tileAt(m, i))
    rest -= segmentLength(m, i)
  }
  return out
}

/** Klucze torów na polach z `tilesUnder` */
export function keysUnder(g: Game, t: Train): number[] {
  if (t.motion.szlak) return polaPod(t).map(p => tileKey(p.x, p.y))
  const m = t.motion
  let {x, y} = headTile(m)
  const out = [g.world.klucz(t.layer, x, y, headingAt(m, m.seg))]
  let rest = specOf(t).length - m.d
  for (let i = m.seg - 1; i >= 0 && rest > 0; i--) {
    x -= DX[m.dirs[i]!]
    y -= DY[m.dirs[i]!]
    out.push(g.world.klucz(t.layer, x, y, m.dirs[i]!))
    rest -= segmentLength(m, i)
  }
  return out
}

/** Zapisuje na mapach, że pociąg stoi tam, gdzie teraz stoi */
export function stand(g: Game, t: Train): void {
  if (t.layer === 'bus') zajmij(g, t)
  else g.track.stand(t, keysUnder(g, t))
  g.world.placeTrain(t)
}

/** Dopisuje do mapy zajętych torów pociąg, który się pojawił, a zdejmuje z niej drezynę bez załogi */
function settle(g: Game, t: Train): void {
  const off = t.driver === null && t.motion.v === 0 && liftedOff(specOf(t).lead, false, 0)
  if (g.track.fits(t, off)) return
  g.track.stand(t, off ? [] : keysUnder(g, t))
  g.world.placeTrain(t)
}

export interface Berth {
  /** Ten pociąg sam sobie nie przeszkadza */
  t: Train | null
  /** Pola, na których ma nie stanąć, choć są wolne */
  avoid?: ReadonlySet<number>
}

/**
 * Wolne miejsce na cały skład najbliżej podanego pola: czoło stanie najdalej `reach` pól od niego.
 * Null, gdy wszystko zajęte albo tor jest za krótki.
 */
export function freeSpot(g: Game, layer: Layer, at: Point, axis: Dir, length: number, reach: number, {t, avoid}: Berth): Motion | null {
  const view = viewOf(g, layer)
  const empty = (x: number, y: number, d: Dir): boolean => {
    const key = g.world.klucz(layer, x, y, d)
    return g.track.free(key, t) && !avoid?.has(key)
  }
  const way = (heading: Dir): Dir[] => {
    const out: Dir[] = []
    let {x, y} = at
    let far = 0
    for (let d: Dir | null = heading; far < reach + length + 2; d = defaultExit(view, x, y, d, 0)) {
      if (d === null || !(view.mask(x, y) & (1 << d))) break
      out.push(d)
      x += DX[d]
      y += DY[d]
      far += stepLength(d)
    }
    return out
  }
  const fore = way(axis)
  const back = way(opposite(axis))
  // Ten sam odcinek toru w obie strony: czoło może patrzeć tu albo tam
  const lines = [
    {start: back, ahead: fore},
    {start: fore, ahead: back}
  ].map(({start, ahead}) => {
    let {x, y} = at
    for (const d of start) {
      x += DX[d]
      y += DY[d]
    }
    const dirs = [...start.toReversed().map(opposite), ...ahead]
    const first = {x, y}
    const free = [empty(x, y, dirs[0] ?? axis)]
    for (const d of dirs) {
      x += DX[d]
      y += DY[d]
      free.push(empty(x, y, d))
    }
    return {first, dirs, free, zero: start.length}
  })
  for (let k = 0; k <= reach; k++) {
    for (const by of k ? [k, -k] : [0]) {
      for (const {first, dirs, free, zero} of lines) {
        const head = zero + by
        if (head < 0 || head > dirs.length) continue
        let tail = head
        let covered = 0
        while (tail > 0 && covered < length && free[tail]) covered += stepLength(dirs[--tail]!)
        if (covered < length || !free[tail]) continue
        const from = Math.max(0, tail - 1)
        const m: Motion = {...first, dirs: dirs.slice(from, head), seg: head - from, d: 0, v: 0, target: 0, acc: 1, brake: BRAKE}
        for (let i = 0; i < from; i++) {
          m.x += DX[dirs[i]!]
          m.y += DY[dirs[i]!]
        }
        m.d = segmentLength(m, m.seg)
        return m
      }
    }
  }
  return null
}

/** Wolne miejsce na cały skład przy przystanku. Przy długim peronie środek składu staje przy środku peronu. */
export function przyPeronie(g: Game, s: Station, length: number, who: Berth): Motion | null {
  if (s.layer === 'bus') return miejscePrzy(g, s, length, who.t)
  const kind = stopTypeOf(s)
  // Na skos jedno pole toru jest dłuższe, więc przy tym samym peronie jest ich mniej
  const pole = stepLength(s.axis)
  const half = Math.min(polaPeronu(kind, s.axis).at(-1)!, Math.floor(length / 2 / pole))
  const reach = Math.floor(stajeDo(kind) / pole) - half
  return freeSpot(g, s.layer, {x: s.x + DX[s.axis] * half, y: s.y + DY[s.axis] * half}, s.axis, length, reach, who)
}

/** Miejsce przy peronie: takie, żeby na nikim nie stanąć. Null, gdy przy stacji nie ma wolnego toru. */
export function placeAt(g: Game, s: Station, length: number, t: Train | null): Motion | null {
  const spot = przyPeronie(g, s, length, {t})
  if (spot || s.layer === 'bus') return spot
  // Tor krótszy niż skład też się liczy, byle był pusty
  const m = squeezeIn(g, s, length)
  for (let i = 0; i < tilesIn(m); i++) {
    const p = tileAt(m, i)
    if (!g.track.free(g.world.klucz(s.layer, p.x, p.y, headingAt(m, i)), t)) return null
  }
  return m
}

/** Przestawia pociąg w inne miejsce i mówi o tym okolicy starego i nowego */
export function relocate(g: Game, t: Train, motion: Motion): void {
  const from = headTile(t.motion)
  const to = headTile(motion)
  g.out.chunk(chunkAt(from.x, from.y), 'bez-pociagu', t.id)
  g.track.letGo(t)
  g.track.waits(t, null, g.time)
  g.track.trip(t).yields = null
  t.motion = motion
  t.route = []
  stand(g, t)
  t.status = stationOf(g, t) ? 'stacja' : 'postoj'
  g.world.touch('pociag', t)
  g.out.chunk(chunkAt(to.x, to.y), 'pociagi', [g.trainInfo(t)])
  g.motionChanged.add(t)
}

/** Ustawia pociąg czołem przy peronie, a wagony cofa po torze za nim, ile się da */
function squeezeIn(g: Game, s: Station, length: number): Motion {
  const tryFrom = (back: Dir): {dirs: Dir[]; at: Point; covered: number} => {
    const dirs: Dir[] = []
    let at: Point = {x: s.x, y: s.y}
    let covered = 0
    let heading = back
    let options = exits(g.world.mask(s.layer, at.x, at.y), heading)
    while (covered < length + 1 && options.length) {
      heading = options[0]!
      at = {x: at.x + DX[heading], y: at.y + DY[heading]}
      dirs.push(heading)
      covered += heading & 1 ? Math.SQRT2 : 1
      options = exits(g.world.mask(s.layer, at.x, at.y, heading), heading)
    }
    return {dirs, at, covered}
  }
  const a = tryFrom(s.axis)
  const b = tryFrom(opposite(s.axis))
  const best = a.covered >= b.covered ? a : b
  const m: Motion = {
    x: best.at.x,
    y: best.at.y,
    dirs: best.dirs.reverse().map(opposite),
    seg: best.dirs.length,
    d: 0,
    v: 0,
    target: 0,
    acc: 1,
    brake: BRAKE
  }
  m.d = segmentLength(m, m.seg)
  return m
}

const setTarget = (g: Game, t: Train, target: number, brake: number): void => {
  const m = t.motion
  if (m.target === target && Math.abs(m.brake - brake) < 0.02) return
  m.target = target
  m.brake = brake
  g.motionChanged.add(t)
}

/** Dokłada przed pociągiem kolejne pole. False, gdy tor się skończył albo dalej nie ma prądu. */
function extend(g: Game, t: Train): boolean {
  const m = t.motion
  const last = tilesIn(m) - 1
  const at = tileAt(m, last)
  const heading = headingAt(m, last)
  let next: Dir | null
  if (t.driver?.kind === 'maszynista') {
    next = t.route[0] ?? null
    if (next !== null && !(g.world.mask(t.layer, at.x, at.y) & (1 << next))) {
      // Ktoś rozebrał tor na trasie: do następnego postoju poszuka nowej
      t.route = []
      g.track.porzuca(t)
      next = null
    }
  } else {
    next = heading === null ? null : defaultExit(viewOf(g, t.layer), at.x, at.y, heading, t.steer)
  }
  if (next === null || barred(g, t, at, next)) return false
  const to = {x: at.x + DX[next], y: at.y + DY[next]}
  if (specOf(t).electric && !g.world.drut(t.layer, to.x, to.y, next)) return false
  if (t.driver?.kind === 'maszynista') t.route.shift()
  m.dirs.push(next)
  g.motionChanged.add(t)
  return true
}

/** Tyle sekund przed pociągiem kierowca wjeżdża pod szlaban */
const WARNING = 6.5

/** Za ile sekund pociąg, który dalej się rozpędza, będzie o `far` pól stąd */
function secondsTo(far: number, v: number, acc: number, top: number): number {
  const ramp = Math.max(0, (top * top - v * v) / (2 * acc))
  return far <= ramp ? (Math.sqrt(v * v + 2 * acc * far) - v) / acc : Math.max(0, top - v) / acc + (far - ramp) / top
}

/** Szuka przejazdów dalej, niż sięga ustalona trasa: zwrotnice zostają otwarte, a na trąbienie jest czas */
function scout(g: Game, t: Train, speed: number): void {
  const {znaki} = g.world
  const m = t.motion
  const reach = Math.max(8, speed * WARNING)
  let {x, y} = headTile(m)
  let heading = headingAt(m, m.seg)
  let planned = 0
  for (let i = m.seg, far = 0; far < reach; i++) {
    let next: Dir | null | undefined = m.dirs[i]
    if (next === undefined && t.driver?.kind === 'maszynista') next = t.route[planned++]
    else if (next === undefined && heading !== null) next = defaultExit(viewOf(g, t.layer), x, y, heading, t.steer)
    if (next === undefined || next === null) return
    x += DX[next]
    y += DY[next]
    far += stepLength(next)
    heading = next
    // Wiadukt przechodzi nad drogą, więc przejazd pod nim to nie jego sprawa
    if (znaki.at(x, y) & PRZEJAZD && !g.world.gora(t.layer, x, y, next))
      lookAhead(g, t, {x, y}, far, secondsTo(far, m.v, m.acc, speed), speed)
  }
}

const SEMAFOR = semaforNa(0)

/** Kto prowadzi sam, przed tym znakiem nie staje: dowiaduje się tylko, że z przeciwka może ktoś jechać */
function podPrad(g: Game, id: number): void {
  const p = g.world.players.get(id)
  if (p && g.ready(p, 'pod-znak', 20_000)) g.toast(p, 'Jedziesz pod prąd: znak kierunku puszcza tędy tylko z przeciwka.', 'zle')
}

/**
 * Co jest na znanej drodze pociągu: most pod nim albo dalej, a przed czołem semafor i cudzy pociąg. Zwykle nie ma nic
 * i wtedy cały takt obywa się bez dokładnych pytań o każdą z tych rzeczy.
 */
function signsOn(g: Game, m: Motion): number {
  const {znaki} = g.world
  let {x, y} = m
  let seen = 0
  for (let i = 0; ; i++) {
    const here = znaki.at(x, y)
    seen |= here & (MOST | USZKODZONE)
    // Pod czołem zawsze stoi ten pociąg, więc liczy się dopiero drugi
    if (i === m.seg) seen |= here & TLOK
    else if (i > m.seg) seen |= here & (POCIAG | TLOK)
    const d = m.dirs[i]
    if (d === undefined) return seen
    if (i >= m.seg && here & semaforNa(d)) seen |= SEMAFOR
    x += DX[d]
    y += DY[d]
  }
}

/**
 * Najszybciej, jak wolno przez mosty pod składem i tuż przed nim; bez mostów Infinity.
 * Zwalnia się przed mostem, a rozpędza dopiero, gdy zjedzie z niego ostatni wagon.
 */
function bridgeLimit(g: Game, t: Train, brake: number, dt: number): number {
  const m = t.motion
  const {length, speed} = specOf(t)
  const reach = brakingDistance(m.v, brake) + m.v * dt + 0.5
  let limit = Infinity
  let {x, y} = m
  // Początek pola względem czoła: ujemny jest za nim
  let from = -m.d
  for (let i = 0; i < m.seg; i++) from -= segmentLength(m, i)
  for (let i = 0; i < tilesIn(m) && from < reach; i++) {
    const size = segmentLength(m, i)
    const slow = from + size > -length ? speed * g.world.tempoMostu(t.layer, x, y, headingAt(m, i)) : speed
    if (slow < speed && from <= Math.max(0, brakingDistance(m.v, brake) - brakingDistance(slow, brake)) + m.v * dt + 0.3)
      limit = Math.min(limit, slow)
    from += size
    const d = m.dirs[i]
    if (d === undefined) break
    x += DX[d]
    y += DY[d]
  }
  return limit
}

const NOTHING: readonly number[] = []
/** Co tyle taktów pociąg sprawdza, czy tor, na który jedzie, jest jeszcze wolny */
const CO_TOR = 8

export function stepTrain(g: Game, t: Train, dt: number): void {
  if (t.layer === 'bus') return stepBus(g, t, dt)
  const m = t.motion
  settle(g, t)
  if (t.status === 'wykolejony') {
    if (t.waitUntil <= g.time) rescue(g, t)
    return
  }
  if (t.driver === null && m.v === 0) return
  if (t.waitUntil > g.time) return

  const auto = t.driver?.kind === 'maszynista'
  if (auto && m.v === 0 && !dispatch(g, t)) return

  const spec = specOf(t)
  const wants = t.driver !== null && t.throttle > 0
  // Śnieg, liście i upał zmieniają liczby w Motion, więc klient jedzie z nimi tak samo jak serwer
  const state = railState(troubleAt(g.time), spec.plow)
  const brake = BRAKE * state.brake
  let speed = 0
  let room = Infinity
  let by: Train | null = null
  let red = false
  let open = true
  if (wants) {
    m.acc = spec.acc * state.acc
    const head = headTile(m)
    speed = g.eventOn && flock(g, head.x, head.y) ? Math.min(PIGEON_SPEED, spec.speed) : spec.speed * state.speed
    if (auto && g.track.trip(t).careful > g.time) speed = Math.min(speed, CAREFUL)
    if (auto) speed = Math.min(speed, przezCzapke(g, t))
    // Zapas, żeby zdążyć wyhamować i żeby klient znał drogę na kilka sekund naprzód
    const need = brakingDistance(spec.speed, brake) + 5
    while (open && !reaches(m, need)) open = extend(g, t)
    if (!open) room = roomAhead(m)
  }
  const tram = t.layer === 'tram'
  // Po zmianie kabiny `m` to jeszcze stare położenie, a pytać trzeba już o nową drogę
  const signs = signsOn(g, t.motion)
  const limit = Math.min(
    signs & (MOST | USZKODZONE) ? bridgeLimit(g, t, brake, dt) : Infinity,
    tram ? limitTorowiska(g, t, brake, dt) : lukLimit(t.motion, spec.length, spec.speed, brake, dt)
  )
  speed = Math.min(speed, limit)
  const stop = signs & SEMAFOR ? nextRed(g, t, brake) : null
  if (!(signs & SEMAFOR) && g.world.signals.size) passed(g, t, NOTHING)
  if (stop && stop.room < room) {
    ;({room, by} = stop)
    red = true
  }
  const company = (signs & (POCIAG | TLOK)) !== 0
  const near = auto && company ? nextTrain(g, t, brake) : null
  if (near) {
    // Za kimś, kto odjeżdża, jedzie się w odstępie; przed kimś, kto stoi albo jedzie z przeciwka, trzeba stanąć
    if (near.v > 1) speed = Math.min(speed, Math.max(1, Math.floor(Math.sqrt(near.v ** 2 + 1.6 * brake * near.room))))
    else if (near.room < room) {
      ;({room, by} = near)
      red = false
    }
  }
  const przed = wants && (m.v > 0 || room > 0.6) ? drogaHamowania(g, t, brake, dt) : null
  if (przed && przed.room < room) {
    ;({room, by} = przed)
    red = false
  }
  if (auto && by && room < Infinity) room = miejscePostoju(g, t, room, brakingDistance(m.v, brake * 1.6))
  // Mijanka jest wybrana na długość składu, więc stamtąd już się nie cofa przed zwrotnicę
  const jeden = auto && wants ? przedJednymTorem(g, t, brake) : null
  if (jeden && jeden.room < room) {
    ;({room, by} = jeden)
    red = false
  }
  // Na końcu linii oba tory są tak samo dobre, więc kto zastał swój zajęty, wjeżdża na drugi
  if (auto && wants && (g.tick + t.id) % CO_TOR === 0) zmienTor(g, t, g.world.stations.get(t.stops[t.next] ?? -1), brake)
  // W ulicy tramwaj staje też przed światłami, autem na szynach i pieszym na pasach
  const street = tram && (wants || m.v > 0) ? przedCzolem(g, t, brake, naTorach) : null
  let held = false
  if (street) {
    speed = Math.min(speed, street.tempo)
    if (street.room < room) {
      ;({room, red} = street)
      by = null
      held = true
    }
  }
  const zwierz = wants || m.v > 0 ? przedZwierzem(g, t, brake) : Infinity
  if (zwierz < room) {
    room = zwierz
    by = null
    red = held = false
  }
  const stoi = by !== null || held || (zwierz < Infinity && room === zwierz)
  const slack = stoi && m.v === 0 ? 0.6 : 0.05
  if (room <= brakingDistance(m.v, brake) + m.v * dt + slack) {
    // Hamulec dobrany tak, żeby stanąć równo przed przeszkodą, a nie pół pola przed nią
    const hard = Math.max(0.5, (m.v * m.v) / (2 * Math.max(0.05, room)))
    const most = by ? Math.min(hard, brake * 1.6) : hard
    if (m.v === 0) setTarget(g, t, 0, brake)
    else if (m.target > 0 || most > m.brake + 0.4) setTarget(g, t, 0, most)
  } else if (wants) {
    // Ten przed nami mógł właśnie zahamować awaryjnie; zwykłym hamulcem wjechałoby mu się w tył
    setTarget(g, t, speed, near && near.v > 1 && m.v > speed ? brake * 1.6 : brake)
  } else {
    setTarget(g, t, 0, t.throttle < 0 || t.driver === null || m.v > limit + 0.05 ? brake : COAST)
  }

  if (m.v === 0 && m.target === 0) {
    g.track.zastrzez(t, NOTHING)
    g.track.waits(t, by, g.time)
    if (stoi) halted(g, t, red)
    else if (t.status === 'jazda') arrive(g, t)
    if (held && g.time - (g.track.trip(t).ruch ?? 0) > CHWILA_MS) wKorku(g, t, red)
    // Gaz do dechy, a przed czołem nie ma dokąd jechać: gracz ma wiedzieć, czego brakuje
    if (!auto && !open && !stoi && !g.track.trip(t).powod) niePojedzie(g, t)
    return
  }
  if (m.v > 1) g.track.waits(t, null, g.time)
  const trip = g.track.trip(t)
  trip.ruch = g.time
  if (t.status !== 'jazda') {
    t.status = 'jazda'
    g.trainsChanged.add(t)
    // Kto właśnie ustępuje, cofa się z powodem, a nie bez
    if (!trip.yields) trip.powod = null
  }

  const from = m.seg
  const touch = company ? firstTouch(g, t, (m.v + m.acc * dt) * dt) : null
  if (touch) {
    collide(g, t, touch)
    stand(g, t)
    return
  }
  const moved = advance(m, dt)
  if (moved) g.track.minal(t, moved)
  for (let i = from + 1; i <= from + moved; i++) {
    const tile = tileAt(m, i)
    const d = headingAt(m, i)
    const obstacle = g.world.obstacles.get(g.world.klucz(t.layer, tile.x, tile.y, d))
    if (obstacle) {
      m.seg = i
      m.d = 0
      stand(g, t)
      bump(g, t, obstacle)
      return
    }
    forget(t, tileKey(tile.x, tile.y))
    if (d !== null) g.track.przejechal(g.world.klucz(t.layer, tile.x, tile.y, d), d)
    if (t.driver?.kind === 'gracz' && g.world.podZnak(t.layer, tile.x, tile.y, d)) podPrad(g, t.driver.id)
    payForTrack(g, t, tile, d)
  }
  // Kilka razy na sekundę wystarczy, bo zapas jest dużo dłuższy
  if (wants && (g.tick + t.id) % 3 === 0) scout(g, t, spec.speed)
  if (moved) {
    trimTail(m, spec.length)
    stand(g, t)
  }
  if ((g.tick + t.id) % RESYNC_TICKS === 0) {
    g.motionChanged.add(t)
    g.world.moved('pociag', t)
  }
  if (m.v === 0 && !stoi) arrive(g, t)
  wozLudzi(g, t, moved)
}

/** Kto siedzi w środku, ten jedzie razem ze składem, a po `moved` polach rozgląda się i płaci za bilet */
export function wozLudzi(g: Game, t: Train, moved: number): void {
  if (!g.hasRiders(t)) return
  const spot = g.trainSpot(t)
  for (const p of g.riders(t)) {
    g.carry(p, spot.x, spot.y)
    if (!moved) continue
    g.explore(p)
    if (p.id !== t.owner) payForRide(g, t, p, moved)
  }
}

/** Stoi, bo ktoś zajmuje tor. Przy peronie i tak wymienia ludzi. */
export function halted(g: Game, t: Train, red: boolean): void {
  if (t.status === 'stacja') return
  const status = t.status === 'jazda' && t.driver?.kind === 'gracz' && stationOf(g, t) ? 'stacja' : red ? 'czerwone' : 'postoj'
  if (t.status === status) return
  t.status = status
  g.trainsChanged.add(t)
  g.motionChanged.add(t)
  g.world.moved('pociag', t)
}

export function arrive(g: Game, t: Train): void {
  forget(t)
  g.track.porzuca(t)
  const s = stationOf(g, t)
  t.status = s ? 'stacja' : 'postoj'
  const trip = g.track.trip(t)
  trip.postoj = null
  if (t.driver?.kind === 'maszynista') {
    if (s && s.id === t.stops[t.next]) {
      dalej(t)
      trip.postoj = {s, do: null}
      trip.cofki = 0
      trip.utknal = false
    }
    // Chwila na otwarcie drzwi; resztę postoju przedłuża wsiadanie
    t.waitUntil = g.time + 1800
    dopilnuj(g, t)
  }
  if (s && t.zamowienia) zrealizuj(g, t, s)
  g.trainsChanged.add(t)
  g.motionChanged.add(t)
  g.world.moved('pociag', t)
}

/** Tyle pól torów oglądają w jednym takcie maszyniści szukający trasy. Gdy ruszają wszyscy naraz, część rusza chwilę później. */
const POLA_NA_TAKT = 200_000
const szukanie = new WeakMap<Game, {tick: number; od: number}>()

function dosycSzukania(g: Game): boolean {
  const {praca} = g.network
  let takt = szukanie.get(g)
  if (takt?.tick !== g.tick) szukanie.set(g, (takt = {tick: g.tick, od: praca}))
  return praca - takt.od > POLA_NA_TAKT
}

const PLAN_TRIES = 6
/** Przy tej prędkości maszynista zdąży stanąć nawet przed kimś, kto jedzie z przeciwka */
const CAREFUL = 6

/** Maszynista rusza ze stacji: szuka trasy, w razie potrzeby zmienia kabinę. False, gdy nie ma dokąd jechać albo tor jest zajęty. */
function dispatch(g: Game, t: Train): boolean {
  if (t.route.length || roomAhead(t.motion) > 0.6) return true
  const trip = g.track.trip(t)
  const idle = (status: Train['status']): false => {
    if (t.status !== status) {
      t.status = status
      g.trainsChanged.add(t)
    }
    g.track.waits(t, null, g.time)
    t.waitUntil = g.time + 4000
    return false
  }
  if (!g.isActive(t.owner)) {
    naBocznicy(g, t)
    return idle('bocznica')
  }
  przesiej(t, id => g.world.stations.has(id))
  let goal = g.world.stations.get(t.stops[(t.next %= Math.max(1, t.stops.length))] ?? -1)
  if (!goal || t.stops.length < 2) {
    dopilnuj(g, t, true)
    bezDrogi(g, t, undefined)
    return idle('brak-trasy')
  }
  // Dwa przystanki zostają zawsze, inaczej maszynista nie miałby dokąd jechać
  for (let left = t.stops.length - 2; left > 0 && omija(g, t, goal); left--) {
    dalej(t)
    goal = g.world.stations.get(t.stops[t.next]!)!
  }
  const head = headTile(t.motion)
  // Peron pod wagonem też się liczy: przodem ani tyłem do niego nie dojedzie, bo już na nim stoi
  if (naPeronie(g, goal, head) || (t.status !== 'jazda' && peronyAt(g, goal).some(p => g.track.under(t).includes(tileKey(p.x, p.y))))) {
    dalej(t)
    return false
  }
  if (trip.postoj && t.status === 'stacja' && trzymaOdstep(g, t)) return false
  // Plan z poprzedniej próby jest dobry, dopóki tory są te same; co kilka prób szukamy objazdu
  const rev = g.network.rev(t.layer, head.x, head.y, headingAt(t.motion, t.motion.seg))
  let plan = trip.plan?.rev === rev && trip.plan.tries < PLAN_TRIES ? trip.plan : null
  if (!plan) {
    if (dosycSzukania(g)) return false
    const found = findWay(g, t, goal, rev)
    if (typeof found === 'string') {
      dopilnuj(g, t, true)
      bezDrogi(g, t, goal)
      return idle(found)
    }
    plan = trip.plan = {...found, rev, tries: 0}
  }
  plan.tries++
  const m = plan.motion ?? t.motion
  // Inni mają wiedzieć, dokąd się wybiera, także wtedy, gdy na razie tylko czeka
  g.track.letGo(t)
  zamierza(g, t, m, plan.route)
  const foe = yielding(g, t, m, plan.route) ?? zPrzeciwka(g, t, m, plan.route) ?? odjazd(g, t, m, plan.route) ?? depart(g, t, m, plan.route)
  if (foe) {
    // Kto czeka na peronie, ten niczego innym nie zajmuje
    g.track.puszcza(t)
    trip.plan = plan
    g.track.waits(t, foe, g.time)
    halted(g, t, true)
    t.waitUntil = g.time + 700
    return false
  }
  g.track.waits(t, null, g.time)
  trip.plan = null
  if (plan.motion) {
    t.motion = plan.motion
    stand(g, t)
  }
  t.route = plan.route
  t.throttle = 1
  if (t.status === 'stacja') zapamietajSzlak(g, t, m, goal, plan.route, rev)
  g.motionChanged.add(t)
  return true
}

/** Najkrótsza droga do celu, przodem albo tyłem, z omijaniem zajętych torów */
function findWay(g: Game, t: Train, goal: Station, rev: number): {motion: Motion | null; route: Dir[]} | 'brak-trasy' | 'brak-pradu' {
  const tlok = crowded(g, t)
  let zajete = false
  const extra = (key: number): number => {
    const more = tlok(key)
    zajete ||= more > 0
    return more
  }
  const closed = closedTo(g, t)
  const prad = podPradem(g)
  const rules = {extra, closed, prad}
  let found = doliczZajete(g, t, goal, trips(g, t, t.motion, goal, rules, true))
  if (!found.length && t.layer !== 'tram') found = podjazdem(g, t, t.motion, goal, rules)
  if (!found.length) {
    // Trasa bez drutu to inny kłopot niż brak torów i inaczej się go naprawia
    const possible = specOf(t).electric && g.network.route(t.layer, headTile(t.motion), null, goal, false)
    if (!possible) brakToru(g, t, goal, null, rev)
    return possible ? 'brak-pradu' : 'brak-trasy'
  }
  const {turned, way, route} = wybierz(g, t, found, zajete ? () => trips(g, t, t.motion, goal, {closed, prad}, true) : null)
  if (brakToru(g, t, goal, found[0]!.route, rev)) return 'brak-trasy'
  return {motion: turned ? way : null, route}
}

/** Po zejściu komuś z drogi czeka, aż tamten naprawdę przejedzie */
function yielding(g: Game, t: Train, m: Motion, route: readonly Dir[]): Train | null {
  const {yields} = g.track.trip(t)
  if (!yields) return null
  if (g.time < yields.until && g.world.trains.has(yields.to.id)) {
    let {x, y} = tileAt(m, m.seg)
    for (const d of [...m.dirs.slice(m.seg), ...route.slice(0, 200)]) {
      x += DX[d]
      y += DY[d]
      if (g.track.on.get(g.world.klucz(t.layer, x, y, d))?.includes(yields.to)) return yields.to
    }
  }
  g.track.trip(t).yields = null
  return null
}

/** Zmiana kabiny: tylko na postoju */
export function turnAround(g: Game, t: Train): void {
  reverse(t.motion, specOf(t).length)
  g.world.placeTrain(t)
  t.route = []
  g.motionChanged.add(t)
  g.world.touch('pociag', t)
}

const fees = new WeakMap<Train, Map<number, number>>()

/** Opłata za cudzy tor zbiera się po trochu i schodzi z konta, gdy uzbiera się cała złotówka */
function payForTrack(g: Game, t: Train, tile: Point, d: Dir | null): void {
  const owner = g.world.wlascicielToru(t.layer, tile.x, tile.y, d)
  if (!owner || owner === t.owner) return
  const razy = stawkaPociagu(g, t, owner)
  if (!razy) return
  let due = fees.get(t)
  if (!due) fees.set(t, (due = new Map()))
  const sum = (due.get(owner) ?? 0) + cenaTorow(1, specOf(t).length, razy)
  const whole = Math.floor(sum)
  due.set(owner, sum - whole)
  const payer = g.world.players.get(t.owner)
  const taker = g.world.players.get(owner)
  if (!whole || !payer || !taker) return
  // Bez pieniędzy jedzie się na gapę: dług zatrzymałby pociąg na cudzym torze i zablokował go innym
  const paid = Math.min(whole, Math.max(0, payer.money))
  if (!paid) return
  zaplac(g, payer, taker, paid, 'oplaty')
  g.track.pay(owner, 'tory', paid)
  zaTory(g, t, payer, taker, paid)
}

const tickets = new WeakMap<Player, number>()

/** Pasażer z innego konta płaci właścicielowi pociągu za każde pole; bez pieniędzy jedzie na gapę */
function payForRide(g: Game, t: Train, p: Player, passed: number): void {
  const sum = (tickets.get(p) ?? 0) + RIDE_FEE * passed
  const whole = Math.floor(sum)
  tickets.set(p, sum - whole)
  const owner = g.world.players.get(t.owner)
  if (!whole || !owner || p.money < whole) return
  g.earn(p, -whole, 'bilety')
  g.earn(owner, whole, 'bilety')
  g.track.pay(owner.id, 'bilety', whole)
}

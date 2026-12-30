import {chunkAt, countDirs, type Dir, DX, DY, hasDir, opposite, type Point, tileKey, tileOf, turnBetween} from '../../shared/geo.ts'
import {msg} from '../../shared/i18n/tlumacz.ts'
import {celZa, odpusc} from '../../shared/kursy.ts'
import {brakingDistance, headingAt, headTile, type Motion, segmentLength, tileAt} from '../../shared/motion.ts'
import type {SignalInfo} from '../../shared/protocol.ts'
import {exits, type Layer} from '../../shared/rail.ts'
import {defaultExit, signalKey, type SignalView} from '../../shared/semafory.ts'
import type {Game} from '../game.ts'
import type {Signal, Train} from '../types.ts'
import {POCIAG, PRZEJAZD, semaforNa, STRZALKA} from '../znaki.ts'
import {firstTouch, overlapped, spread, tow} from './kraksy.ts'
import {dalejJedenTor, zamierza} from './mijanie.ts'
import {kabinyDla} from './objazd.ts'
import {CHWILA_MS, czekaNa, tlumacz} from './postoj.ts'
import {odswiezStrzalki} from './strzalki.ts'
import {keysUnder, specOf, stand} from './trains.ts'

export const signalInfo = ({x, y, dir, owner, red, strzalka}: Signal): SignalInfo => ({x, y, dir, owner, red, ...(strzalka && {strzalka})})

/** Dalej niż tyle pól nie sięga ani rezerwacja, ani odcinek jednego semafora */
const FAR = 400
/** Tyle pól za stacją końcową sprawdza maszynista: ktoś może stamtąd właśnie ruszać */
const BEYOND = 500
/** Po takim czekaniu ktoś z dwóch czekających na siebie ustępuje */
const PATIENCE_MS = 5000
const NAG_MS = 120_000
/** Tyle zostaje do pola, na którym ktoś stoi. Po zmianie kabiny czoło bywa na samej jego krawędzi, a blacha styka się wcześniej. */
const ODSTEP = 0.65
/** Wolniej niż tyle to już właściwie postój */
const BRISK = 0.5
/** Tak daleko przed odjazdem patrzy maszynista, czy ktoś nie jedzie z przeciwka po torze bez semaforów */
const PRZED_ODJAZDEM = 240
/** Dłużej nie czeka na peronie, bo z przeciwka może jechać cały sznur */
const NA_PERONIE_MS = 45_000
/** O tyle pól wcześniej może stanąć, żeby nie zasłaniać przejazdu ani zwrotnicy */
const WCZESNIEJ = 14
/** Tyle razy z rzędu ten sam pociąg schodzi innym z drogi, zanim gra uzna, że to nic nie daje */
const MAX_COFEK = 3

const views = new WeakMap<Game, Record<Layer, SignalView>>()
export function viewOf(g: Game, layer: Layer): SignalView {
  let both = views.get(g)
  if (!both) {
    const {znaki} = g.world
    const signal = (x: number, y: number, d: Dir): boolean => (znaki.at(x, y) & semaforNa(d)) !== 0
    const strzalka = (x: number, y: number, d: Dir): boolean =>
      (znaki.at(x, y) & STRZALKA) !== 0 && g.world.signals.get(signalKey(x, y, d))?.strzalka === true
    both = {
      rail: {mask: (x, y, d) => g.world.mask('rail', x, y, d), signal, strzalka},
      tram: {mask: (x, y, d) => g.world.mask('tram', x, y, d), signal, strzalka},
      // Autobus patrzy na światła i znaki, a nie na semafory
      bus: {mask: (x, y) => g.world.mask('bus', x, y), signal: () => false},
      woda: {mask: () => 0, signal: () => false}
    }
    views.set(g, both)
  }
  return both[layer]
}

// --- Rezerwacje ---

/** Kto nie pozwala wjechać na pole: stoi na nim albo je zarezerwował */
function blocker(g: Game, t: Train, key: number): Train | null {
  for (const o of g.track.on.get(key) ?? []) if (o !== t && !overlapped(g, t, o)) return o
  const holder = g.track.held.get(key)
  return holder !== undefined && holder !== t ? holder : null
}

/** Pola, o które prosi pociąg */
interface Way {
  keys: number[]
  /** Pola za stacją końcową, z których ktoś mógłby zaraz wyjechać z przeciwka */
  dalej: number[]
  /** Czy po drodze był choć jeden semafor. Bez semaforów jeździ się na wzrok. */
  signalled: boolean
}

interface Znana extends Way {
  id: number
  route: readonly Dir[]
  /** Ile pól zostało do końca trasy: pociąg może mijać ten sam semafor drugi raz */
  reszta: number
  tory: number
  semafory: number
}
/** Zależą tylko od torów i semaforów, więc maszynista, który czeka, nie szuka ich za każdym razem od nowa */
const znane = new WeakMap<Train, Znana>()

/** To samo co `wayFrom`. `id` to semafor, który pilnuje tej drogi, albo zero przy odjeździe. */
function drogaZa(g: Game, t: Train, id: number, m: Motion, route: readonly Dir[], from: number): Way {
  if (t.driver?.kind !== 'maszynista') return wayFrom(g, t, m, route, from)
  const {x, y} = headTile(t.motion)
  const tory = g.network.rev(t.layer, x, y, headingAt(t.motion, t.motion.seg))
  const semafory = g.world.signalsVersion
  const reszta = m.dirs.length - from + route.length
  const old = znane.get(t)
  if (old?.id === id && old.route === route && old.reszta === reszta && old.tory === tory && old.semafory === semafory) return old
  const way = {...wayFrom(g, t, m, route, from), id, route, reszta, tory, semafory}
  znane.set(t, way)
  return way
}

/** Droga od pola nr `from` do następnego semafora w tę stronę, a u maszynisty bez semafora także to, co za jego stacją */
function wayFrom(g: Game, t: Train, m: Motion, route: readonly Dir[], from: number): Way {
  const view = viewOf(g, t.layer)
  const auto = t.driver?.kind === 'maszynista'
  const way: Way = {keys: [], dalej: [], signalled: false}
  let {x, y} = tileAt(m, from)
  let heading = headingAt(m, from)
  for (let n = 0; n < FAR; n++) {
    const known = m.dirs[from + n]
    const d = known ?? (auto ? route[from + n - m.dirs.length] : heading === null ? undefined : defaultExit(view, x, y, heading, t.steer))
    if (d === undefined || d === null) break
    if (n > 0 && view.signal(x, y, d)) {
      way.signalled = true
      return way
    }
    x += DX[d]
    y += DY[d]
    if (view.signal(x, y, opposite(d))) way.signalled = true
    way.keys.push(g.world.klucz(t.layer, x, y, d))
    heading = d
  }
  if (auto && heading !== null) beyond(g, t, view, {x, y}, heading, way)
  return way
}

/** Kto nie pozwala wjechać na tę drogę, a gdy nikt, to pola do zarezerwowania */
function zajmujacy(g: Game, t: Train, {keys, dalej}: Way): Train | number[] {
  for (const key of keys) {
    const foe = blocker(g, t, key)
    if (foe) return foe
  }
  const wolne = [...keys]
  for (const key of dalej) {
    const foe = blocker(g, t, key)
    if (!foe) wolne.push(key)
    // Odstawiony pociąg bez maszynisty nigdzie się nie wybiera
    else if (foe.driver || foe.motion.v > 0) return foe
  }
  return wolne
}

/** Za stacją bez semafora może stać ktoś, kto zaraz ruszy z przeciwka, więc droga kończy się dopiero na semaforach */
function beyond(g: Game, t: Train, view: SignalView, from: Point, heading: Dir, way: Way): void {
  const seen = new Set<number>()
  const stack: [number, number, Dir][] = [[from.x, from.y, heading]]
  while (stack.length && seen.size < BEYOND) {
    const [x, y, into] = stack.pop()!
    for (const d of exits(view.mask(x, y, into), into)) {
      if (view.signal(x, y, d)) {
        way.signalled = true
        continue
      }
      const [nx, ny] = [x + DX[d], y + DY[d]]
      const id = signalKey(nx, ny, d)
      if (seen.has(id)) continue
      seen.add(id)
      if (view.signal(nx, ny, opposite(d))) {
        way.signalled = true
        continue
      }
      way.dalej.push(g.world.klucz(t.layer, nx, ny, d))
      stack.push([nx, ny, d])
    }
  }
}

/** Odjazd ze stacji między semaforami: rezerwuje drogę do najbliższego z nich. Zwraca tego, kto ją zajmuje. */
export function depart(g: Game, t: Train, m: Motion, route: readonly Dir[]): Train | null {
  if (!g.world.signals.size) return null
  const way = drogaZa(g, t, 0, m, route, m.seg)
  if (!way.signalled) return null
  const kto = zajmujacy(g, t, way)
  if (!Array.isArray(kto)) return kto
  g.track.hold(t, kto)
  return null
}

/**
 * Gracz jedzie z przeciwka tym samym torem, a miejsce, w którym stoi `t`, leży poza jego drogą: lepiej przepuścić go tutaj
 * niż stanąć z nim nos w nos w szczerym polu i cofać się do mijanki. Dokąd jadą maszyniści, wiadomo z góry (`mijanie.ts`).
 */
export function zPrzeciwka(g: Game, t: Train, m: Motion, route: readonly Dir[]): Train | null {
  const {wait} = g.track.trip(t)
  if (wait && g.time - wait.since > NA_PERONIE_MS) return null
  const {znaki} = g.world
  const pod = g.track.under(t)
  let {x, y} = tileAt(m, m.seg)
  const droga = [...m.dirs.slice(m.seg), ...route.slice(0, PRZED_ODJAZDEM)]
  for (const d of droga) {
    x += DX[d]
    y += DY[d]
    if (!(znaki.at(x, y) & POCIAG)) continue
    const key = g.world.klucz(t.layer, x, y, d)
    for (const o of g.track.on.get(key) ?? []) {
      if (o === t || o.motion.v < BRISK || o.driver?.kind !== 'gracz' || along(g, o, key, d)) continue
      const jego = new Set(course(g, o, PRZED_ODJAZDEM * 2))
      if (!pod.some(key => jego.has(key))) return o
    }
  }
  return null
}

/**
 * Gdzie stanąć przed przeszkodą, która jest o `room` pól dalej: najlepiej tak, żeby skład nie zasłaniał przejazdu ani
 * zwrotnicy. Gdy inaczej się nie da, staje tuż przed przeszkodą, jak dawniej. `least` to najkrótsza droga hamowania.
 */
export function miejscePostoju(g: Game, t: Train, room: number, least: number): number {
  const m = t.motion
  const {length} = specOf(t)
  const zle: {od: number; koniec: number; przejazd: boolean}[] = []
  let {x, y} = m
  let far = -m.d
  for (let i = 0; i < m.seg; i++) far -= segmentLength(m, i)
  for (let i = 0; far < room; i++) {
    const size = segmentLength(m, i)
    if (far + size > -length) {
      const heading = headingAt(m, i)
      const przejazd = naPrzejezdzie(g, t.layer, x, y, heading)
      if (przejazd || isSwitch(g.world.mask(t.layer, x, y, heading))) zle.push({od: far, koniec: far + size, przejazd})
    }
    far += size
    const d = m.dirs[i]
    if (d === undefined) break
    x += DX[d]
    y += DY[d]
  }
  // Auta na przejeździe czekają dłużej niż pociąg na zwrotnicy, więc jeśli nie da się ominąć obu, to chociaż przejazd
  for (const lista of [zle, zle.filter(one => one.przejazd)]) {
    let stop = room
    for (let one = zly(lista, stop, length); one && stop >= least; one = zly(lista, stop, length)) stop = one.od - 0.4
    if (stop >= least && stop >= room - WCZESNIEJ) return stop
  }
  return room
}

/** Czy pociąg zagradza tu drogę. Z wiaduktu nikomu nie wadzi, choćby pod spodem był przejazd. */
const naPrzejezdzie = (g: Game, layer: Layer, x: number, y: number, d: Dir | null): boolean =>
  (g.world.znaki.at(x, y) & PRZEJAZD) !== 0 && !g.world.gora(layer, x, y, d)

/** Najdalsze z miejsc, które zasłoniłby skład z czołem w `stop` */
const zly = <T extends {od: number; koniec: number}>(lista: readonly T[], stop: number, length: number): T | undefined =>
  lista.findLast(({od, koniec}) => od < stop + 0.2 && koniec > stop - length)

export interface Halt {
  /** Ile wolno jeszcze przejechać */
  room: number
  by: Train
}

/** Najbliższy semafor, który nie wpuszcza pociągu dalej. Po drodze rezerwuje odcinki za tymi, które wpuszczają. */
export function nextRed(g: Game, t: Train, brake: number): Halt | null {
  const {signals, znaki} = g.world
  if (!signals.size) return null
  const m = t.motion
  const ahead: number[] = []
  let {x, y} = headTile(m)
  let far = -m.d
  let halt: Halt | null = null
  for (let i = m.seg; i < m.dirs.length; i++) {
    const d = m.dirs[i]!
    const length = segmentLength(m, i)
    const room = far + (i === 0 ? 0 : length / 2)
    // Na polach bez semafora, czyli prawie na wszystkich, kończy się na zajrzeniu do tablicy
    if (znaki.at(x, y) & semaforNa(d) && room > -0.05) {
      const id = signalKey(x, y, d)
      ahead.push(id)
      // Kto już przed nim czeka, mógł stanąć trochę wcześniej, żeby nie zasłaniać przejazdu
      const reach = brakingDistance(m.v, brake) + m.v * 0.4 + 2 + (g.track.trip(t).red ? WCZESNIEJ : 0)
      if (!halt && room < reach && g.track.granted.get(id) !== t && g.track.trip(t).defy !== id) {
        const by = ask(g, t, id, i)
        if (by) halt = {room: Math.max(0, room - 0.1), by}
      }
    }
    far += length
    x += DX[d]
    y += DY[d]
  }
  passed(g, t, ahead)
  return halt
}

/** Semafory, które czoło właśnie minęło; `ahead` to te, które ma jeszcze przed sobą */
export function passed(g: Game, t: Train, ahead: readonly number[]): void {
  const trip = g.track.trip(t)
  const grants = g.track.grants(t)
  if (grants.length) {
    for (const id of grants.filter(one => !ahead.includes(one))) {
      g.track.revoke(t, id)
      trip.guilty = false
    }
  }
  if (trip.defy === null || ahead.includes(trip.defy)) return
  trip.guilty = true
  trip.defy = null
}

/** Prosi semafor o wolną drogę. Zwraca tego, kto ją zajmuje, albo null, gdy światło jest zielone. */
function ask(g: Game, t: Train, id: number, at: number): Train | null {
  const trip = g.track.trip(t)
  // Odcinek rzadko zwalnia się co do dziesiątej części sekundy
  if (trip.red?.id === id && (g.tick + t.id) % 4) return trip.red.by
  const way = drogaZa(g, t, id, t.motion, t.route, at)
  const wolne = zajmujacy(g, t, way)
  // Za semafor wjeżdża się tylko wtedy, gdy zaraz za nim nie trzeba by stanąć przed jednym torem z zajętą połową drogi
  const kto = Array.isArray(wolne) ? (dalejJedenTor(g, t, at - t.motion.seg, way.keys.length) ?? wolne) : wolne
  if (!Array.isArray(kto)) {
    if (trip.red?.id !== id) g.track.refresh(id)
    trip.red = {id, by: kto}
    return kto
  }
  trip.red = null
  g.track.hold(t, kto)
  g.track.grant(t, id)
  return null
}

/** Prowadzący przejeżdża czerwone, przed którym stoi albo hamuje */
export function defy(g: Game, t: Train): boolean {
  const trip = g.track.trip(t)
  if (!trip.red) return false
  trip.defy = trip.red.id
  trip.red = null
  return true
}

/** Zapomina wszystko, co pociąg sobie zarezerwował */
export function releaseTrack(g: Game, t: Train): void {
  g.track.forget(t)
}

// --- Jazda na wzrok ---

/**
 * Pociąg przed maszynistą, a im szybciej jedzie, tym dalej patrzy. Zakręt mu nie przeszkadza: kto hamuje za nim przed
 * stacją, w tego wjechałoby się bez ostrzeżenia, a `drogaHamowania` za odjeżdżającym nie patrzy, bo to robi ta funkcja.
 * Przed jadącym z przeciwka `room` zostawia miejsce także na jego hamowanie. Przy dużych prędkościach i tak go zabraknie.
 */
export function nextTrain(g: Game, t: Train, brake: number): (Halt & {v: number}) | null {
  const m = t.motion
  const waits = g.track.trip(t).wait !== null
  const sight = brakingDistance(m.v, brake) * 1.15 + 4 + (waits ? WCZESNIEJ : 0)
  const {znaki} = g.world
  let {x, y} = headTile(m)
  let far = -m.d
  // Skład na dziesięć pól pojawia się na dziesięciu polach, a pytać o niego wystarczy raz
  let through: Set<Train> | null = null
  for (let i = m.seg; far < sight; i++) {
    if (znaki.at(x, y) & POCIAG) {
      const heading = headingAt(m, i)
      const key = g.world.klucz(t.layer, x, y, heading)
      for (const o of g.track.on.get(key) ?? []) {
        if (o === t || through?.has(o)) continue
        if (overlapped(g, t, o)) {
          ;(through ??= new Set()).add(o)
          continue
        }
        const v = odjezdza(g, t, o, key, heading ?? 0, m.dirs[i])
        // Kto odbija w bok, ten już nie zahamuje mi naprzeciw
        const his = v || along(g, o, key, heading ?? 0) ? 0 : brakingDistance(o.motion.v, brake)
        if (i > m.seg) return {room: Math.max(0, far - ODSTEP - his), by: o, v}
        const touch = firstTouch(g, t, 1)
        if (touch?.foe === o) return {room: Math.max(0, touch.at - 0.2 - his), by: o, v}
      }
    }
    const d = m.dirs[i]
    if (d === undefined) return null
    far += segmentLength(m, i)
    x += DX[d]
    y += DY[d]
  }
  return null
}

/**
 * Każdy pociąg w ruchu rezerwuje drogę, na której zdążyłby jeszcze wyhamować, a maszynista nie wjeżdża na cudzą.
 * Dzięki temu dwa pociągi nie zderzą się na zwrotnicy ani za zakrętem, za którym się nie widzą. Zwraca, przed kim stanąć.
 */
export function drogaHamowania(g: Game, t: Train, brake: number, dt: number): Halt | null {
  const m = t.motion
  const {znaki} = g.world
  const v = m.v + m.acc * dt * 2
  const need = m.d + brakingDistance(v, brake) + v * dt
  let {x, y} = headTile(m)
  const od = tileKey(x, y)
  if (g.track.hamujeZ(t, od, need)) return null
  const auto = t.driver?.kind === 'maszynista'
  const keys: number[] = []
  let halt: Halt | null = null
  let far = 0
  /** Za nim jedzie, więc pola pod nim nie zatrzymują, ale ktoś z boku też nie może się na nie wepchnąć */
  let lider: Train | null = null
  for (let i = m.seg; far < need + 1; i++) {
    const d = m.dirs[i]
    if (d === undefined) break
    far += segmentLength(m, i)
    x += DX[d]
    y += DY[d]
    const key = g.world.klucz(t.layer, x, y, d)
    const stoi = znaki.at(x, y) & POCIAG ? g.track.other(key, t) : undefined
    // Za kimś, kto odjeżdża, jedzie się w odstępie, a tego pilnuje już `nextTrain`
    if (stoi && stoi !== lider) {
      if (!auto || overlapped(g, t, stoi)) break
      if (odjezdza(g, t, stoi, key, d, m.dirs[i + 1])) lider = stoi
    }
    const kto: Train | undefined = stoi && stoi !== lider ? stoi : g.track.hamuje.get(key)
    if (kto && kto === lider) continue
    if (auto && kto && kto !== t && (kto === stoi || kto.motion.v > 0)) {
      halt = {room: Math.max(0, far - m.d - ODSTEP), by: kto}
      break
    }
    keys.push(key)
  }
  // Kto przed kimś hamuje albo za kimś jedzie, pyta co takt od nowa: tamten zaraz zwolni tor, a z boku może już ktoś nadjeżdżać
  g.track.zastrzez(t, keys, halt || lider ? -1 : od, far)
  return halt
}

/**
 * Prędkość pociągu, którego ogon widać na tym torze. Kto wjeżdża tu z boku, przez zwrotnicę, ma jeszcze za sobą cały skład,
 * a kto na tym polu odbija albo przecina tor, zostawi je dopiero ostatnim wagonem, więc oba to 0. `dokad` to moja dalsza droga.
 */
function odjezdza(g: Game, t: Train, o: Train, key: number, d: Dir, dokad: Dir | undefined): number {
  if (o.layer !== t.layer || g.track.under(o).at(-1) !== key) return 0
  return along(g, o, key, d, dokad)
}

/** Jak szybko pociąg `o`, który zajmuje tor `key`, oddala się w kierunku `d`; stojący i jadący z przeciwka to 0. Z `dokad` także ten, kto stąd jedzie gdzie indziej. */
function along(g: Game, o: Train, key: number, d: Dir, dokad?: Dir): number {
  const m = o.motion
  if (!m.v) return 0
  const {x, y} = tileOf(key)
  let p = tileAt(m, 0)
  for (let i = 0; i < m.dirs.length; i++) {
    const out = m.dirs[i]!
    // Długi skład bywa na tym polu dwa razy: raz na wiadukcie i raz pod nim
    if (p.x === x && p.y === y && g.world.klucz(o.layer, x, y, out) === key)
      return Math.abs(turnBetween(out, d)) <= 1 && (dokad === undefined || out === dokad) ? m.v : 0
    p = {x: p.x + DX[out], y: p.y + DY[out]}
  }
  return Math.abs(turnBetween(headingAt(m, m.dirs.length) ?? d, d)) <= 1 ? m.v : 0
}

// --- Światła ---

/** Pola, których pilnuje semafor: do następnego w tę samą stronę */
function survey(g: Game, s: Signal): void {
  if (s.strzalka) return
  forgetSection(g, s.id)
  const layer = hasDir(g.world.rail(s.x, s.y), s.dir) ? 'rail' : 'tram'
  const view = viewOf(g, layer)
  const own = tileKey(s.x, s.y)
  const keys: number[] = []
  let {x, y} = s
  let heading = s.dir
  for (let n = 0; n < FAR && hasDir(view.mask(x, y), heading); n++) {
    x += DX[heading]
    y += DY[heading]
    keys.push(g.world.klucz(layer, x, y, heading))
    const next = defaultExit(view, x, y, heading, 0)
    if (next === null || view.signal(x, y, next)) break
    heading = next
  }
  g.track.sections.set(s.id, keys)
  for (const key of [own, ...keys]) {
    const kto = g.track.watch.get(key)
    if (!kto) g.track.watch.set(key, [s.id])
    else if (!kto.includes(s.id)) kto.push(s.id)
  }
  g.track.changed.add(own)
}

function forgetSection(g: Game, id: number): void {
  for (const key of [Math.floor(id / 8), ...(g.track.sections.get(id) ?? [])]) {
    const kto = g.track.watch.get(key)
    if (!kto?.includes(id)) continue
    if (kto.length === 1) g.track.watch.delete(key)
    else kto.splice(kto.indexOf(id), 1)
  }
  g.track.sections.delete(id)
  g.track.blocked.delete(id)
}

/** `asked` to semafory, przed którymi ktoś właśnie czeka */
function isRed(g: Game, id: number, asked: ReadonlySet<number>): boolean {
  if (g.track.granted.has(id)) return false
  if (asked.has(id)) return true
  const {sections, on, held, blocked} = g.track
  // Kto wjechał na odcinek, stoi na tym samym polu przez kilka pytań z rzędu
  const known = blocked.get(id)
  if (known !== undefined && (on.has(known) || held.has(known))) return true
  const key = sections.get(id)?.find(k => on.has(k) || held.has(k))
  if (key === undefined) blocked.delete(id)
  else blocked.set(id, key)
  return key !== undefined
}

function relight(g: Game): void {
  const {changed, watch} = g.track
  if (!changed.size) return
  const dirty = new Set<number>()
  for (const key of changed) for (const id of watch.get(key) ?? []) dirty.add(id)
  changed.clear()
  if (!dirty.size) return
  const asked = new Set<number>()
  for (const t of g.track.waiting) {
    const {red} = g.track.trip(t)
    if (red) asked.add(red.id)
  }
  for (const id of dirty) {
    const s = g.world.signals.get(id)
    const red = isRed(g, id, asked)
    if (!s || s.red === red) continue
    s.red = red
    g.out.chunk(chunkAt(s.x, s.y), 'semafor', signalInfo(s))
  }
}

/** Nowy albo zdjęty semafor zmienia też odcinki sąsiadów i to, jak układają się zwrotnice */
export function signalsChanged(g: Game, x: number, y: number): void {
  for (const id of g.world.signalGrid.near(x, y, 48)) survey(g, g.world.signals.get(id)!)
}

export function dropSignal(g: Game, s: Signal): void {
  const t = g.track.granted.get(s.id)
  if (t) g.track.revoke(t, s.id)
  forgetSection(g, s.id)
  g.world.removeSignal(s)
  g.out.chunk(chunkAt(s.x, s.y), 'bez-semafora', s.x, s.y, s.dir)
}

function start(g: Game): void {
  g.track.started = true
  for (const p of g.world.players.values()) if (p.closed) g.track.closed.add(p.id)
  for (const t of g.world.trains.values()) {
    if (g.track.knows(t)) continue
    const keys = keysUnder(g, t)
    // Dawniej kilka pociągów mogło stać w sobie. Teraz drugi dostaje własny kawałek toru.
    if (t.motion.v === 0 && keys.some(key => g.track.other(key, t))) spread(g, t)
    if (!t.garaz && !g.track.knows(t)) stand(g, t)
  }
  odswiezStrzalki(g)
  for (const s of g.world.signals.values()) survey(g, s)
  g.network.touched.clear()
}

// --- Zakleszczenia ---

/** Droga, którą pociąg chce teraz jechać */
export function course(g: Game, t: Train, limit: number): number[] {
  const plan = g.track.trip(t).plan
  const m = plan?.motion ?? t.motion
  const route = plan?.route ?? t.route
  const auto = t.driver?.kind === 'maszynista'
  const view = viewOf(g, t.layer)
  let {x, y} = tileAt(m, m.seg)
  let heading = headingAt(m, m.seg)
  const out = [g.world.klucz(t.layer, x, y, heading)]
  for (let i = m.seg; out.length < limit; i++) {
    const d = m.dirs[i] ?? (auto ? route[i - m.dirs.length] : heading === null ? undefined : defaultExit(view, x, y, heading, t.steer))
    if (d === undefined || d === null) break
    x += DX[d]
    y += DY[d]
    out.push(g.world.klucz(t.layer, x, y, d))
    heading = d
  }
  return out
}

/** Dłuższych kółek z czekających nikt nie szuka: tyle pociągów naraz staje najwyżej w pełnej pętli */
const NAJDLUZSZE_KOLKO = 16

/** Czekający jeden na drugiego w kółko: `t`, potem `foe` i tak dalej aż do tego, kto czeka na `t`. Null, gdy `foe` sam ustąpi. */
function kolko(g: Game, t: Train, foe: Train): Train[] | null {
  const out = [t]
  for (let o: Train | undefined = foe; o && out.length < NAJDLUZSZE_KOLKO; o = g.track.trip(o).wait?.by) {
    if (o === t) return out
    if (out.includes(o)) break
    out.push(o)
  }
  if (foe.driver?.kind === 'maszynista' || foe.motion.v > BRISK) return null
  // Gracz stoi nos w nos z maszynistą: ktoś musi być mądrzejszy
  const mine = new Set(g.track.under(t))
  return foe.driver !== null && course(g, foe, 12).some(key => mine.has(key)) ? [t, foe] : null
}

interface Node {
  x: number
  y: number
  d: Dir
  far: number
  from: Node | null
  /** Zaczął pod prąd znaku kierunku, więc musi jakoś stamtąd wyjechać */
  pod: boolean
}

interface Zejscie {
  /** Skład gotowy do drogi: tak, jak stoi, albo po zmianie kabiny */
  way: Motion
  node: Node
  /** Ile traci ten, kto ustępuje */
  strata: number
}

/** Tyle dalszych pól warto przejechać, żeby na mijance nie stanąć na przejeździe */
const BEZ_PRZEJAZDU = 24

/** Pola, którymi drugi pojedzie teraz, i te, którymi pojedzie zaraz potem, z następnego przystanku na kolejny */
function drogaDalej(g: Game, foe: Train): number[] {
  if (foe.driver?.kind !== 'maszynista' || foe.stops.length < 2) return []
  const [goal, then] = [0, 1].map(o => g.world.stations.get(foe.stops[celZa(foe, o).next]!))
  const dirs = goal && then && g.network.route(foe.layer, goal, null, then, specOf(foe).electric)
  if (!dirs) return []
  let {x, y} = goal
  return dirs.map(d => g.world.klucz(foe.layer, (x += DX[d]), (y += DY[d]), d))
}

/** Szuka miejsca, w którym pociąg zejdzie drugiemu z drogi: mijanki, bocznicy, innego toru stacji */
function zejscie(g: Game, t: Train, foe: Train): Zejscie | null {
  if (g.track.trip(t).cofki >= MAX_COFEK) return null
  const teraz = [...course(g, foe, FAR), ...g.track.under(foe)]
  const potem = drogaDalej(g, foe)
  // Najlepiej tam, gdzie nie będzie zawadzał także wtedy, gdy drugi ruszy z następnego przystanku
  return (potem.length ? szukajZejscia(g, t, new Set([...teraz, ...potem])) : null) ?? szukajZejscia(g, t, new Set(teraz))
}

function szukajZejscia(g: Game, t: Train, avoid: ReadonlySet<number>): Zejscie | null {
  const {length, electric} = specOf(t)
  // Po poprzednim cofaniu czoło patrzy już w tamtą stronę, więc szuka się od obu końców składu
  const kabiny = kabinyDla(g, t, t.motion)
  const pod = kabiny.map(({at, heading}) => g.world.podZnak(t.layer, at.x, at.y, heading))
  const queue: Node[] = kabiny.map(({at, heading}, i) => ({...at, d: heading ?? 0, far: i ? length : 0, from: null, pod: pod[i]!}))
  const korzenie = [...queue]
  const seen = new Set<number>()
  let found: Node | null = null
  for (let i = 0; i < queue.length && i < 3000; i++) {
    const node = queue[i]!
    if (found && node.far > found.far + BEZ_PRZEJAZDU) break
    if (clears(g, t.layer, node, length, avoid)) {
      const czysto = !zaslania(g, t.layer, node, length)
      if (czysto) found = node
      found ??= node
      if (czysto) break
    }
    if (node.far > FAR) continue
    for (const d of exits(g.world.mask(t.layer, node.x, node.y, node.d), node.d)) {
      const [x, y] = [node.x + DX[d], node.y + DY[d]]
      const id = signalKey(x, y, d)
      if (!node.pod && g.world.zakaz(t.layer, node.x, node.y, d) !== null) continue
      if (seen.has(id) || (electric && !g.world.drut(t.layer, x, y, d)) || !g.track.free(g.world.klucz(t.layer, x, y, d), t)) continue
      seen.add(id)
      queue.push({x, y, d, far: node.far + (d & 1 ? Math.SQRT2 : 1), from: node, pod: node.pod})
    }
  }
  if (!found) return null
  // Pełny pociąg i gospodarz toru cofają się w drugiej kolejności
  const people = t.groups.reduce((sum, group) => sum + group.count, 0)
  const {x, y} = headTile(t.motion)
  const host = g.world.wlascicielToru(t.layer, x, y, headingAt(t.motion, t.motion.seg)) === t.owner
  let korzen = found
  while (korzen.from) korzen = korzen.from
  const {way} = kabiny[korzenie.indexOf(korzen)]!
  way.d = Math.min(way.d, segmentLength(way, way.seg))
  return {way, node: found, strata: (found.far + 1) * (1 + people / 60) * (host ? 1 : 0.7)}
}

/** Pociąg cofa się w znalezione miejsce i czeka, aż drugi przejedzie */
function cofnij(g: Game, t: Train, foe: Train, {way, node}: Zejscie): void {
  const route: Dir[] = []
  const keys: number[] = []
  for (let n: Node = node; n.from; n = n.from) {
    route.push(n.d)
    keys.push(g.world.klucz(t.layer, n.x, n.y, n.d))
  }
  g.track.letGo(t)
  g.track.waits(t, null, g.time)
  t.motion = way
  t.route = route.reverse()
  t.throttle = 1
  t.waitUntil = 0
  stand(g, t)
  g.track.hold(t, keys)
  zamierza(g, t)
  const trip = g.track.trip(t)
  trip.yields = {to: foe, until: g.time + 90_000}
  trip.cofki++
  // Cofnął się, więc patrzy w złą stronę: dalej pojedzie tam, dokąd jechał, a nie dookoła
  trip.utknal = true
  tlumacz(g, t, {text: msg('Ustępuje: cofa się, żeby przepuścić {drugi}.', {drugi: foe.name}), x: node.x, y: node.y})
  g.motionChanged.add(t)
}

/** Czy skład z czołem na tym polu stanąłby na przejeździe */
function zaslania(g: Game, layer: Layer, node: Node, length: number): boolean {
  let left = length + 0.3
  for (let n: Node | null = node; n && left > 0; n = n.from) {
    if (naPrzejezdzie(g, layer, n.x, n.y, n.d)) return true
    left -= n === node ? 0.5 : 1
  }
  return false
}
/** Czy cały skład z czołem na tym polu stoi poza drogą drugiego pociągu */
function clears(g: Game, layer: Layer, node: Node, length: number, avoid: ReadonlySet<number>): boolean {
  // Z zapasem, bo ogon na samej zwrotnicy zagradza ją tak samo jak cały skład
  let left = length + 0.9
  for (let n: Node | null = node; n; n = n.from) {
    if (avoid.has(g.world.klucz(layer, n.x, n.y, n.d))) return false
    left -= n === node ? 0.5 : 1
    if (left <= 0) return true
  }
  return false
}

/** Pociągi stoją jeden przed drugim w kółko, zwykle dwa: cofa się ten, kto ma bliżej do mijanki i mniej na tym traci */
function rozminij(g: Game, stoja: readonly Train[]): boolean {
  let best: {kto: Train; foe: Train; dokad: Zejscie} | null = null
  for (const [i, kto] of stoja.entries()) {
    if (kto.driver?.kind !== 'maszynista' || kto.motion.v > 0) continue
    // Schodzi z drogi temu, kto na niego czeka, a nie temu, na kogo czeka sam
    const foe = stoja.at(i - 1)!
    const dokad = zejscie(g, kto, foe)
    if (dokad && (!best || dokad.strata < best.dokad.strata)) best = {kto, foe, dokad}
  }
  if (best) cofnij(g, best.kto, best.foe, best.dokad)
  return best !== null
}

/** Ma kurs i zaraz pojedzie dalej, tylko chwilowo sam na kogoś czeka albo zabiera ludzi */
const jedzie = (g: Game, t: Train): boolean => t.driver?.kind === 'maszynista' && (t.status === 'stacja' || g.track.przed(t) !== null)
/** Po tylu sekundach bez ruchu nawet taki uchodzi za zaparkowanego */
const NIERUCHOMY_MS = 90_000

/** Kto czeka na kogoś, kto czeka na niego, ten ustępuje. Każdy zagląda tu raz na sekundę, ale nie wszyscy w tym samym takcie. */
function untangle(g: Game): void {
  for (const t of g.track.waiting) {
    if ((g.tick + t.id) % 10) continue
    const trip = g.track.trip(t)
    if (!trip.wait || !g.world.trains.has(t.id)) {
      g.track.waiting.delete(t)
      continue
    }
    const late = g.time - trip.wait.since
    const foe = trip.wait.by
    if (late >= CHWILA_MS && t.motion.v === 0) tlumacz(g, t, czekaNa(g, t, foe))
    if (late < PATIENCE_MS || t.driver?.kind !== 'maszynista' || t.motion.v > 0) continue
    const owner = g.world.players.get(t.owner)
    const stoja = kolko(g, t, foe)
    if (stoja) {
      if (rozminij(g, stoja)) continue
      if (late < PATIENCE_MS * 3) continue
      // Nie ma gdzie się minąć: ten kurs przepada, a pociąg wraca tam, skąd przyjechał
      odpusc(t)
      trip.cofki = 0
      trip.utknal = true
      redirect(g, t)
      if (owner && g.ready(owner, 'mijanka', NAG_MS))
        g.toast(
          owner,
          msg('{pociag} i {drugi} stoją nos w nos i nie mają gdzie się minąć. Pomoże mijanka.', {pociag: t.name, drugi: foe.name}),
          'zle'
        )
    } else if (
      late > 4 * PATIENCE_MS &&
      !foe.motion.v &&
      g.time - (g.track.trip(foe).ruch ?? 0) > (jedzie(g, foe) ? NIERUCHOMY_MS : 4 * PATIENCE_MS)
    ) {
      // Ktoś po prostu tu zaparkował: laweta, a jak nie ma gdzie, to może da się objechać
      if (tow(g, foe, new Set([...course(g, t, FAR), ...g.track.under(t)]))) continue
      trip.utknal = true
      redirect(g, t)
      if (owner && g.ready(owner, 'zawalidroga', NAG_MS))
        g.toast(owner, msg('{pociag} czeka, bo tor zajmuje {drugi} ({kto}).', {pociag: t.name, drugi: foe.name, kto: g.nameOf(foe.owner)}))
    }
  }
}
/** Zapomina trasę, żeby przy odjeździe poszukać nowej */
export function redirect(g: Game, t: Train): void {
  const m = t.motion
  m.dirs.length = Math.min(m.dirs.length, m.seg)
  m.d = Math.min(m.d, segmentLength(m, m.seg))
  t.route = []
  g.track.letGo(t)
  g.track.waits(t, null, g.time)
  g.motionChanged.add(t)
}

/** Tyle kosztuje pole, na którym ktoś stoi: trasa omija je innym torem, o ile jakiś jest */
export const STOI = 30
/** Kto tylko przepuszcza kogoś na mijance, zaraz pojedzie dalej: objechać go znaczyłoby zająć drugi tor tym z przeciwka */
const CZEKA = 1
/** Dopłata do pola, na którym ktoś teraz stoi */
export const crowded =
  (g: Game, t: Train) =>
  (key: number): number => {
    const o = g.track.other(key, t)
    if (!o || o.motion.v) return 0
    return !g.track.trip(t).utknal && g.track.przed(o) && o.status !== 'stacja' ? CZEKA : STOI
  }

/** Zwrotnica w tym miejscu? Semafor na niej nie stanie, bo nie wiadomo, którego toru by pilnował */
export const isSwitch = (mask: number): boolean => countDirs(mask) > 2

/** Napis „+120 zł za tory” co jakiś czas, a nie za każde pole */
function payday(g: Game): void {
  for (const [id, {tory, bilety}] of g.track.income) {
    const p = g.world.players.get(id)
    if (!p || !g.isOnline(id)) continue
    if (tory >= 1) g.toast(p, msg('+{ile:zl} za twoje tory', {ile: tory}), 'dobrze')
    if (bilety >= 1) g.toast(p, msg('+{ile:zl} z biletów innych graczy', {ile: bilety}), 'dobrze')
  }
  g.track.income.clear()
}

/** Co takt: który odcinek jest zajęty, a który semafor świeci na czerwono */
export function stepSignals(g: Game): void {
  if (!g.track.started) start(g)
  odswiezStrzalki(g)
  if (g.network.touched.size) {
    const stale = new Set<number>()
    for (const key of g.network.touched) for (const id of g.track.watch.get(key) ?? []) stale.add(id)
    g.network.touched.clear()
    for (const id of stale) {
      const s = g.world.signals.get(id)
      if (s) survey(g, s)
    }
  }
  if (g.tick % 2 === 0) relight(g)
  untangle(g)
  if (g.tick % 250 === 0 && g.track.income.size) payday(g)
}

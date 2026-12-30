import {type Dir, DX, DY, type Point, stepLength, tileOf, turnBetween} from '../../shared/geo.ts'
import {brakingDistance, headingAt, type Motion, segmentLength, tileAt} from '../../shared/motion.ts'
import type {Szyny} from '../../shared/rail.ts'
import type {Game} from '../game.ts'
import type {Train} from '../types.ts'
import {overlapped} from './kraksy.ts'
import type {Halt} from './semafory.ts'
import {specOf} from './trains.ts'
import type {Droga} from './zajetosc.ts'

/**
 * Mijanie na jednym torze bez semaforów. Każdy maszynista mówi z góry, którędy pojedzie (`Occupancy.zamierza`), więc wiadomo,
 * na których polach ktoś zechce jechać naprzeciw. Taki kawałek to jeden tor na dwóch: wjeżdża na niego ten, kto ma go
 * całego dla siebie aż do miejsca, w którym cały jego skład zmieści się poza drogą innych. Reszta czeka na mijance albo
 * na stacji, tak samo jak przed semaforem. Gdzie każdy kierunek ma swój tor, nikt nikogo o nic nie pyta.
 */

/** Tyle zostaje do pola, na które nie wolno wjechać: czoło stoi jeszcze przed zwrotnicą */
const ODSTEP = 0.65
/** Skład mieści się na mijance z takim zapasem, żeby ogon nie zasłaniał zwrotnicy */
const ZAPAS = 0.9
/** Dalej niż tyle pól nikt nie szuka mijanki */
const DALEKO = 400
/** Tyle wolnych pól między zwrotnicami to już mijanka, tylko że za krótka */
const JUZ_MIJANKA = 3
/** Kto z przeciwka czeka tyle dłużej, ten jedzie pierwszy, żeby sznur z jednej strony nie zablokował drugiej */
const STARSZY_MS = 3000
/** Tyle pól za jednym torem wystarczy każdemu sznurowi */
const SZNUR = 60
/** Po takim czekaniu jedzie się na wzrok, jak dawniej: nic nie może stać wiecznie przez czyjś plan */
const DOSC_MS = 120_000

/** Mijanka, na której skład by się nie zmieścił, więc nie może na niej nikogo przepuścić */
export interface ZaKrotka {
  at: Point
  /** Ile ma pól */
  pol: number
}
const krotkie = new WeakMap<Train, ZaKrotka>()
export const zaKrotka = (g: Game, t: Train): ZaKrotka | null => (g.track.trip(t).strefa ? (krotkie.get(t) ?? null) : null)

/** Tyle pól musi mieć mijanka dla tego składu */
export const ileNaMijanke = (length: number): number => Math.ceil(length + ZAPAS)

/** Długość najdłuższego składu, który jeździ po tych samych przystankach */
export function najdluzszy(g: Game, t: Train): number {
  let most = specOf(t).length
  for (const o of g.world.trains.values())
    if (o.layer === t.layer && o.stops.filter(id => t.stops.includes(id)).length > 1) most = Math.max(most, specOf(o).length)
  return most
}

/** Kto chce przejechać przez to pole naprzeciw jadącemu w kierunku `d`. Tor, który je przecina, też się liczy. */
function naprzeciw(g: Game, t: Train, key: number, d: Dir): Train | null {
  const kto = g.track.zamiary.get(key)
  if (!kto || (kto.length === 1 && kto[0]!.t === t)) return null
  for (const o of kto) if (o.t !== t && o.t.layer === t.layer && Math.abs(turnBetween(o.d, d)) > 1) return o.t
  return null
}

/** Czy na polu nr `i` tej drogi ktoś chce jechać naprzeciw */
const sporny = (g: Game, t: Train, {keys, dirs}: Droga, i: number): Train | null => naprzeciw(g, t, keys[i]!, dirs[i]!)

interface Strefa {
  /** Pierwsze pole za jednym torem */
  wolno: number
  /** Do tego pola (bez niego) sięga miejsce, w którym zmieści się cały skład */
  koniec: number
  krotka: ZaKrotka | null
}

/** Od pierwszego spornego pola do miejsca, w którym skład zmieści się już poza drogą innych, albo do końca trasy */
function strefa(g: Game, t: Train, droga: Droga, od: number): Strefa {
  const trzeba = specOf(t).length + ZAPAS
  const {keys, dirs} = droga
  let wolne = 0
  let wolno = od
  let krotka: ZaKrotka | null = null
  const last = Math.min(keys.length, od + DALEKO)
  for (let i = od; i < last; i++) {
    if (sporny(g, t, droga, i)) {
      const pol = i - wolno
      if (pol >= JUZ_MIJANKA && (!krotka || pol > krotka.pol)) krotka = {at: tileOf(keys[i - (pol >> 1) - 1]!), pol}
      wolne = 0
      wolno = i + 1
      continue
    }
    wolne += stepLength(dirs[i]!)
    if (wolne >= trzeba) return {wolno, koniec: i + 1, krotka}
  }
  return {wolno, koniec: last, krotka}
}

/** Czy za jednym torem zmieści się i ten skład, i wszyscy, którzy już tam jadą */
function zmiesciSie(g: Game, t: Train, droga: Droga, {wolno}: Strefa, przede: ReadonlySet<Train>): boolean {
  const razem = new Set(przede)
  let miejsca = 0
  for (let i = wolno; i < droga.keys.length && miejsca < SZNUR && !sporny(g, t, droga, i); i++) {
    for (const o of g.track.on.get(droga.keys[i]!) ?? []) if (o !== t) razem.add(o)
    miejsca += stepLength(droga.dirs[i]!)
  }
  for (const o of razem) miejsca -= specOf(o).length + ZAPAS
  return miejsca >= specOf(t).length + ZAPAS
}

/** Czy `o` jedzie tym samym torem w tę samą stronę i nie zatrzyma się na nim */
function razemZe(g: Game, o: Train, {keys, dirs, od}: Droga, wolno: number): boolean {
  const at = keys.indexOf(g.track.under(o)[0]!, od)
  if (!o.motion.v || at < 0 || Math.abs(turnBetween(headingAt(o.motion, o.motion.seg) ?? 0, dirs[at]!)) > 1) return false
  return at >= wolno || g.track.zamiary.get(keys[wolno - 1]!)?.some(one => one.t === o && one.d === dirs[wolno - 1]) === true
}

/** Kto nie pozwala wjechać na jeden tor od pola nr `od` */
function zajmuje(g: Game, t: Train, droga: Droga, od: number, s: Strefa): Train | null {
  const {on, held, hamuje} = g.track
  const czeka = g.track.trip(t).wait?.since ?? g.time
  const przede = new Set<Train>()
  let starszy: Train | null = null
  for (let i = od; i < s.koniec; i++) {
    const key = droga.keys[i]!
    const p = hamuje.get(key)
    const kto = [...(on.get(key) ?? []).filter(o => !overlapped(g, t, o)), held.get(key), p?.layer === t.layer && p.motion.v > 0 ? p : null]
    for (const o of kto) {
      if (!o || o === t || przede.has(o)) continue
      if (!razemZe(g, o, droga, s.wolno)) return o
      przede.add(o)
    }
    const o: Train | null = starszy ? null : sporny(g, t, droga, i)
    const jego = o && g.track.trip(o)
    if (o && jego?.strefa && jego.wait && jego.wait.since < czeka - STARSZY_MS) starszy = o
  }
  // Za kimś, kto jedzie w tę samą stronę, wolno wjechać od razu, chyba że z przeciwka ktoś czeka już dłużej
  const [pierwszy] = przede
  if (pierwszy && (starszy || !zmiesciSie(g, t, droga, s, przede))) return pierwszy
  return starszy && g.time - czeka < 2 * STARSZY_MS ? starszy : null
}

/** Prosi o wszystko od spornego pola nr `od` do następnego bezpiecznego miejsca. Zwraca tego, kto nie pozwala. */
function prosi(g: Game, t: Train, droga: Droga, od: number): Train | null {
  const s = strefa(g, t, droga, od)
  if (s.krotka) krotkie.set(t, s.krotka)
  else krotkie.delete(t)
  const foe = zajmuje(g, t, droga, od, s)
  if (foe) return foe
  g.track.hold(t, droga.keys.slice(od, s.koniec))
  droga.wolne = s.koniec
  return null
}
const zaDlugo = (g: Game, t: Train): boolean => {
  const {wait} = g.track.trip(t)
  return wait !== null && g.time - wait.since > DOSC_MS
}

/** Czy skład, który stoi tam, gdzie teraz, zawadza komuś z przeciwka */
function wDrodze(g: Game, t: Train): boolean {
  const m = t.motion
  return g.track.under(t).some((key, i) => naprzeciw(g, t, key, headingAt(m, m.seg - i) ?? 0) !== null)
}

/** Czy z miejsca postoju da się ruszyć. Zwraca tego, na kogo trzeba poczekać. */
export function odjazd(g: Game, t: Train, m: Motion, route: readonly Dir[]): Train | null {
  const droga = zamierza(g, t, m, route)
  const trip = g.track.trip(t)
  trip.strefa = null
  if (zaDlugo(g, t)) {
    droga.wolne = droga.keys.length
    return null
  }
  const od = pierwszySporny(g, t, droga, 0, droga.keys.length)
  if (od < 0) return null
  // Zanim zacznie się jeden tor, skład zmieści się jeszcze poza drogą innych: tam poczeka, zamiast blokować peron
  let przed = 0
  for (let i = 0; i < od; i++) przed += stepLength(droga.dirs[i]!)
  if (przed >= specOf(t).length + ZAPAS) return null
  const foe = prosi(g, t, droga, od)
  if (foe) trip.strefa = {at: od, by: foe}
  return foe
}

/** Mówi innym, którędy pojedzie. Ta sama droga zapisana drugi raz nic nie zmienia: maszynista pyta o odjazd co chwilę. */
export function zamierza(g: Game, t: Train, m: Motion = t.motion, route: readonly Dir[] = t.route): Droga {
  const dirs = [...m.dirs.slice(m.seg), ...route]
  const old = g.track.przed(t)
  if (old && !old.od && old.dirs.length === dirs.length && old.dirs.every((d, i) => d === dirs[i])) return old
  let {x, y} = tileAt(m, m.seg)
  const keys = dirs.map(d => g.world.klucz(t.layer, (x += DX[d]), (y += DY[d]), d))
  g.track.zamierza(t, keys, dirs)
  return g.track.przed(t)!
}

/** O tyle pól obok prostej między przystankami tor jeszcze zwykle należy do tej samej linii */
const OBOK_LINII = 20

/** Ile pól potrzebuje mijanka w tym miejscu, żeby zmieścił się każdy skład, który tędy jeździ; zero, gdy nie jeździ nic */
export function trzebaTu(g: Game, layer: Szyny, x: number, y: number): number {
  const siec = g.network.component(layer, x, y)
  let most = 0
  for (const t of g.world.trains.values()) {
    if (t.layer !== layer || t.stops.length < 2) continue
    const {length} = specOf(t)
    if (length <= most) continue
    const stops = t.stops.flatMap(id => g.world.stations.get(id) ?? [])
    const miedzy = (a: number[], v: number): boolean => v >= Math.min(...a) - OBOK_LINII && v <= Math.max(...a) + OBOK_LINII
    if (
      stops.length < 2 ||
      !miedzy(
        stops.map(s => s.x),
        x
      ) ||
      !miedzy(
        stops.map(s => s.y),
        y
      )
    )
      continue
    if (g.network.component(layer, stops[0]!.x, stops[0]!.y) === siec) most = length
  }
  return most && ileNaMijanke(most)
}

/** Semafor pilnuje `ile` pól od pola nr `od` przed czołem: czy na jeden tor, który się tam zaczyna, wolno już wjechać */
export function dalejJedenTor(g: Game, t: Train, od: number, ile: number): Train | null {
  const droga = g.track.przed(t)
  if (!droga || zaDlugo(g, t)) return null
  const at = pierwszySporny(g, t, droga, Math.max(droga.wolne, droga.od + od), Math.min(droga.keys.length, droga.od + od + ile))
  return at < 0 ? null : prosi(g, t, droga, at)
}

function pierwszySporny(g: Game, t: Train, droga: Droga, od: number, koniec: number): number {
  for (let i = od; i < koniec; i++) if (sporny(g, t, droga, i)) return i
  return -1
}

/** W biegu: ile miejsca zostało do jednego toru, na który jeszcze nie wolno wjechać. Pyta się o niego dopiero tuż przed hamowaniem. */
export function przedJednymTorem(g: Game, t: Train, brake: number): Halt | null {
  const m = t.motion
  // Po starcie serwera pociągi jadą dalej, a nikt jeszcze nie wie dokąd
  if (!g.track.przed(t) && m.dirs.length > m.seg) zamierza(g, t)
  const droga = g.track.przed(t)
  if (!droga) return null
  const trip = g.track.trip(t)
  // Między pytaniami obowiązuje poprzednia odpowiedź
  if ((g.tick + t.id) % 3 === 0) {
    trip.strefa = null
    const widac = brakingDistance(m.v, brake) + m.v * 0.6 + 3
    let far = segmentLength(m, m.seg) - m.d
    for (let i = droga.od; i < droga.keys.length && far < widac; i++) {
      if (i >= droga.wolne && sporny(g, t, droga, i)) {
        const foe = zaDlugo(g, t) ? null : prosi(g, t, droga, i)
        // Kto i tak już stoi komuś na drodze, ten nie ma na co czekać: rozminą się dopiero, gdy się spotkają
        if (foe && !(i === droga.od && wDrodze(g, t))) trip.strefa = {at: i, by: foe}
        break
      }
      far += stepLength(droga.dirs[i]!)
    }
  }
  if (!trip.strefa) return null
  let room = segmentLength(m, m.seg) - m.d - ODSTEP
  for (let i = droga.od; i < trip.strefa.at; i++) room += stepLength(droga.dirs[i]!)
  return room > -ODSTEP ? {room: Math.max(0, room), by: trip.strefa.by} : null
}

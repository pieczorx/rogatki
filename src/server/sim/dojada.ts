import {stopTypeOf} from '../../shared/catalog/przystanki.ts'
import {statekType} from '../../shared/catalog/statki.ts'
import {vehicle} from '../../shared/catalog/vehicles.ts'
import {chunkAt, dirsOf, distance, opposite, type Point, tileKey} from '../../shared/geo.ts'
import {type Msg, msg} from '../../shared/i18n/tlumacz.ts'
import {headingAt, headTile} from '../../shared/motion.ts'
import type {Odcinek} from '../../shared/pasy.ts'
import type {Dojazd, Dojazdy} from '../../shared/protocol.ts'
import {exits, type Layer, type Szyny} from '../../shared/rail.ts'
import {fold} from '../../shared/slownictwo.ts'
import {stajePrzy} from '../../shared/surowce.ts'
import {type Game, refuse} from '../game.ts'
import type {Player, Station, Statek, Train} from '../types.ts'
import {celeNa, czemuNie, ruchOf as ruchUlic, skad, wersjaDrutow, zasiegBezDrutu} from './autobusy.ts'
import {bannedFrom, closedTo} from './kraksy.ts'
import {nawroty} from './nawrot.ts'
import type {Start} from './network.ts'
import {trips} from './objazd.ts'
import {stationOf} from './passengers.ts'
import {doplynie, przyPrzystani, zmiesci} from './promy.ts'
import {afloat} from './statki.ts'
import {specOf} from './trains.ts'
import {naPeronie, peronyAt} from './tramwaje.ts'
import {dlaczegoNie, peronyW, zKabin} from './zasieg.ts'

/**
 * Kto może dojechać na ten przystanek. Pytanie jest odwrotne niż w `zasieg.ts`, więc i liczy się od drugiej strony: raz od
 * przystanku, a nie osobno dla każdego z setek pojazdów. Reguły są te same, co przy szukaniu trasy: tor albo pas, drut,
 * znaki kierunku i to, kto kogo wpuszcza. Wynik jest wspólny dla wszystkich pytających, a co z niego widać, zależy od gracza.
 */

/** Tyle milisekund wolno liczyć w jednej odpowiedzi, a tyle wszystkim pytającym razem w jednym takcie */
const NA_PYTANIE = 6
const NA_TAKT = 10
/** Tyle pojazdów przegląda się między przerwami */
const PORCJA = 60
/** Pojazdy jadą dalej, więc wynik starzeje się sam */
const SWIEZY_MS = 8000
const NAJWIECEJ_ROBOT = 30
/** Tyle pól toru obejrzy najwyżej jeden przegląd, tyle samo co szukanie trasy */
const MAX_POL = 400_000
const NA_STRONIE = 40
const MAX_WIERSZY = 400
/** Tyle rodzajów może podać ten, kto szuka po nazwie w swoim języku */
const MAX_TYPOW = 80

/** 'czekaj' znaczy, że dalej ruszy dopiero w następnym takcie */
type Raty<T> = Generator<void | 'czekaj', T>
type Pola = Map<number, number>
type Zamkniete = ReturnType<typeof closedTo>

// --- Po torach ---

/** Tak samo jak `peronyW`, tylko od strony pociągu: czy w ogóle stoi na torach, które dochodzą do przystanku */
function naTychTorach(g: Game, s: Station, t: Train): boolean {
  const {x, y} = headTile(t.motion)
  return peronyW(g, s, g.network.component(t.layer, x, y, headingAt(t.motion, t.motion.seg))).length > 0
}

/** Jeden przegląd wstecz od peronów. Pociąg dojedzie, gdy przegląd wjechał od przodu w którąś z jego kabin. */
function* zPeronu(
  g: Game,
  s: Station,
  kto: readonly Train[],
  electric: boolean,
  closed: Zamkniete,
  zwroty: ReadonlySet<number>
): Raty<Pola> {
  const layer = s.layer as Szyny
  const out: Pola = new Map()
  if (!kto.length) return out
  const wyjazdy = ({x, y, heading, far}: Start): [stan: number, far: number][] => {
    const mask = g.world.mask(layer, x, y, heading)
    return (heading === null ? dirsOf(mask) : exits(mask, heading)).map(d => [tileKey(x, y) * 8 + opposite(d), far])
  }
  const starty = new Map(kto.map(t => [t, zKabin(g, t, t.motion).flatMap(wyjazdy)]))
  const czeka = new Map<number, Train[]>()
  for (const [t, list] of starty) for (const [stan] of list) czeka.set(stan, [...(czeka.get(stan) ?? []), t])
  const znane = new Set<Train>()
  let kres = 0
  const dosc = (stan: number, cost: number): boolean => {
    for (const t of czeka.get(stan) ?? []) {
      if (znane.has(t)) continue
      znane.add(t)
      kres = Math.max(kres, cost + starty.get(t)!.find(([one]) => one === stan)![1])
    }
    // Druga kabina bywa bliżej, więc szuka się jeszcze tak daleko, jak ma najdalszy
    return znane.size === starty.size && cost >= kres
  }
  const perony = peronyAt(g, s).map(({x, y}) => ({x, y, heading: null, far: 0}))
  const {stany} = yield* g.network.przeglad(layer, perony, zwroty, electric, {closed, back: true, enough: Infinity, most: MAX_POL, dosc})
  const najblizej = (list: readonly [number, number][]): number =>
    Math.min(...list.map(([stan, far]) => far + (stany.get(stan) ?? Infinity)))
  for (const [t, list] of starty) {
    let far = najblizej(list)
    if (far === Infinity) {
      yield
      // Zwrotnica schowana pod składem albo znak, pod prąd którego już stoi: wtedy wyjeżdża się manewrem
      const wolno = closedTo(g, t)
      const {motion} = t
      far = najblizej(nawroty(g, t, motion, wolno).flatMap(one => wyjazdy(one.start)))
      if (far === Infinity && zKabin(g, t, motion).some(({x, y, heading}) => g.world.podZnak(layer, x, y, heading)))
        far = trips(g, t, motion, s, {closed: wolno})[0]?.cost ?? Infinity
    }
    if (far < Infinity) out.set(t.id, far)
  }
  return out
}

function* torami(g: Game, s: Station): Raty<Pola> {
  const out: Pola = new Map()
  const layer = s.layer as Szyny
  const chetni: Train[] = []
  let n = 0
  for (const t of g.world.trains.values()) {
    if (++n % PORCJA === 0) yield
    if (t.layer !== layer || !stajePrzy(specOf(t).lead, stopTypeOf(s)) || !naTychTorach(g, s, t)) continue
    if (naPeronie(g, s, headTile(t.motion)) || stoiNa(g, t, s)) out.set(t.id, 0)
    else chetni.push(t)
  }
  // Na każdym przystanku po drodze można zmienić kabinę, tak samo jak w kursie
  const zwroty = new Set<number>()
  for (const o of g.world.stations.values()) if (o.layer === layer) for (const p of peronyAt(g, o)) zwroty.add(tileKey(p.x, p.y))
  yield
  for (const electric of [false, true]) {
    const razem = chetni.filter(t => specOf(t).electric === electric)
    const osobno = new Map<string, Train[]>()
    const oddziel = (key: string, t: Train): void => void osobno.set(key, [...(osobno.get(key) ?? []), t])
    /** Gospodarze, którzy zamknęli swój tor, a przegląd na nich trafił: tylko oni mogą komuś zmienić wynik */
    const spotkani = new Set<number>()
    const {closed} = g.track
    const kogo = closed.size
      ? (x: number, y: number, d: Parameters<typeof g.world.wlascicielToru>[3]): boolean => {
          const host = g.world.wlascicielToru(layer, x, y, d)
          if (closed.has(host)) spotkani.add(host)
          return false
        }
      : null
    const wolni = razem.filter(t => !bannedFrom(g, t.owner))
    for (const t of razem) if (bannedFrom(g, t.owner)) oddziel(`za kraksy ${t.owner}`, t)
    const far = yield* zPeronu(g, s, wolni, electric, kogo, zwroty)
    for (const t of wolni) {
      const pol = far.get(t.id)
      if (pol === undefined) continue
      const mur = [...spotkani].filter(host => host !== t.owner && !g.world.zgoda(host, t.owner)).sort((a, b) => a - b)
      if (mur.length) oddziel(mur.join(), t)
      else out.set(t.id, pol)
    }
    for (const list of osobno.values())
      for (const [id, pol] of yield* zPeronu(g, s, list, electric, closedTo(g, list[0]!), zwroty)) out.set(id, pol)
  }
  return out
}

// --- Po ulicach ---

function* ulicami(g: Game, s: Station): Raty<Pola> {
  const out: Pola = new Map()
  const {nawi} = ruchUlic(g)
  const cele = celeNa(g, s)
  const jada: {id: number; o: Odcinek; s: number; zasieg: number}[] = []
  let n = 0
  for (const t of g.world.trains.values()) {
    if (++n % PORCJA === 0) yield
    if (t.layer !== 'bus' || !stajePrzy(specOf(t).lead, stopTypeOf(s))) continue
    if (stoiNa(g, t, s)) {
      out.set(t.id, 0)
      continue
    }
    const zasieg = zasiegBezDrutu(t)
    // Bez baterii trolejbus nie dojedzie tam, gdzie nad przystankiem nic nie wisi
    if (zasieg || cele.some(c => nawi.podDrutem(c.o))) jada.push({id: t.id, ...skad(g, t.motion), zasieg})
  }
  yield
  for (const [id, pol] of yield* nawi.zbiega(jada, cele)) out.set(id, pol)
  return out
}

// --- Po wodzie ---

const plywa = (b: Statek): boolean => afloat(b) && !b.lent

function* woda(g: Game, s: Station): Raty<Pola> {
  const out: Pola = new Map()
  const mieszczaSie = new Map<string, boolean>()
  for (const b of [...g.world.statki.values()].filter(plywa)) {
    if (przyPrzystani(g, b) === s) {
      out.set(b.id, 0)
      continue
    }
    if (!mieszczaSie.has(b.type)) mieszczaSie.set(b.type, zmiesci(g, statekType(b.type), s))
    if (!mieszczaSie.get(b.type)) continue
    let jest = doplynie(g, b, s)
    while (jest === null) {
      yield 'czekaj'
      jest = doplynie(g, b, s)
    }
    if (jest) out.set(b.id, distance(b.x, b.y, s.x + 0.5, s.y + 0.5))
    yield
  }
  return out
}

// --- Praca na raty ---

const stoiNa = (g: Game, t: Train, s: Station): boolean => !t.motion.v && daleko(g, t, s) < specOf(t).length + 20 && stationOf(g, t) === s

function daleko(g: Game, t: Train, s: Point): number {
  const {x, y} = g.trainSpot(t)
  return distance(x, y, s.x + 0.5, s.y + 0.5)
}

interface Praca<T> {
  kroki: Raty<T>
  wynik: T | null
}
interface Robota extends Praca<Pola> {
  stamp: string
  /** Do kiedy wynik jest dobry; dopiero gotowy zaczyna się starzeć */
  until: number
  /** Dlaczego nie ma tu żadnego pojazdu tego gracza */
  braki: Map<number, Praca<NonNullable<Dojazdy['brak']>>>
}
interface Spis {
  roboty: Map<number, Robota>
  tick: number
  ms: number
}
const spisy = new WeakMap<Game, Spis>()

/** Zmienia się, gdy na sieci tego przystanku ktoś coś zbuduje, zburzy albo powiesi */
function stampOf(g: Game, s: Station): string {
  const siec = s.layer === 'bus' ? `${g.world.mapa.wersja} ${wersjaDrutow(g)}` : g.network.stamp(s.layer, s.x, s.y, null)
  return `${siec} ${s.type ?? ''} ${g.world.stationsVersion} ${g.track.closed.size}`
}

function robotaDla(g: Game, {roboty}: Spis, s: Station): Robota {
  const stamp = stampOf(g, s)
  let r = roboty.get(s.id)
  // Praca w toku idzie do końca: na ruchliwej budowie nikt by się inaczej nie doczekał
  if (!r || (r.wynik && (r.stamp !== stamp || r.until < g.time))) {
    const kroki = s.layer === 'woda' ? woda(g, s) : s.layer === 'bus' ? ulicami(g, s) : torami(g, s)
    r = {stamp, until: Infinity, kroki, wynik: null, braki: new Map()}
  }
  roboty.delete(s.id)
  roboty.set(s.id, r)
  for (const old of roboty.keys()) if (roboty.size > NAJWIECEJ_ROBOT) roboty.delete(old)
  return r
}

/** Liczy dalej najwyżej do chwili `until`; false, gdy to jeszcze nie koniec */
function licz<T>(p: Praca<T>, until: number): boolean {
  while (p.wynik === null) {
    if (performance.now() > until) return false
    const krok = p.kroki.next()
    if (krok.done) p.wynik = krok.value
    else if (krok.value === 'czekaj') return false
  }
  return true
}

// --- Czego brakuje ---

const NIE_MASZ: Record<Layer, Msg> = {
  rail: 'Nie masz na torach żadnego pociągu.',
  tram: 'Nie masz na torach żadnego tramwaju.',
  bus: 'Nie masz na ulicach żadnego autobusu.',
  woda: 'Nie masz na wodzie żadnego statku.'
}

/**
 * Rampa na sam towar wygląda jak miejsce dla ciężarówek, także ta na torach i ta na wodzie. Kto nie ma czym tu dojechać,
 * ma się dowiedzieć, po czym się tu jedzie i co zrobić z ciężarówką.
 */
const SAMA_RAMPA: Record<Layer, Msg> = {
  ...NIE_MASZ,
  rail: 'To stacja na torach, a ty nie masz żadnego pociągu. Ciężarówki stają przy rampie na ulicy. Postaw ją obok, a tragarze przeniosą towar.',
  bus: 'Nie masz na ulicach żadnej ciężarówki, a na tę rampę wjeżdżają tylko one.',
  woda: 'To przystań, a ty nie masz żadnego statku. Ciężarówki stają przy rampie na ulicy. Postaw ją obok, a tragarze przeniosą towar.'
}

function* czegoBrak(g: Game, p: Player, s: Station): Raty<NonNullable<Dojazdy['brak']>> {
  const tu = {x: s.x, y: s.y}
  const nieMasz = (stopTypeOf(s).rampa?.tylko ? SAMA_RAMPA : NIE_MASZ)[s.layer]
  if (s.layer === 'woda') {
    const moje = [...g.world.statki.values()].filter(b => b.owner === p.id && plywa(b))
    const b = moje.toSorted((a, c) => distance(a.x, a.y, s.x, s.y) - distance(c.x, c.y, s.x, s.y))[0]
    if (!b) return {text: nieMasz, ...tu}
    const text = zmiesci(g, statekType(b.type), s)
      ? msg('Do przystani {stacja} nie ma stąd drogi wodą.', {stacja: s.name})
      : msg('Przy przystani {stacja} jest za płytko albo za ciasno dla tego statku.', {stacja: s.name})
    return {text, ...tu, kto: b.name}
  }
  const pasuje = (t: Train): boolean => t.owner === p.id && t.layer === s.layer && stajePrzy(specOf(t).lead, stopTypeOf(s))
  const moje = [...g.world.trains.values()].filter(pasuje)
  if (!moje.length) {
    const wGarazu = [...g.world.garaz.values()].find(pasuje)
    if (wGarazu)
      return {text: msg('Pojazd {pociag} stoi w garażu. Wyprowadź go, a pojawi się na tej liście.', {pociag: wGarazu.name}), ...tu}
    return {text: nieMasz, ...tu}
  }
  const od = new Map(moje.map(t => [t, daleko(g, t, s)]))
  const t = moje.reduce((a, b) => (od.get(b)! < od.get(a)! ? b : a))
  yield
  if (s.layer !== 'bus') return {...dlaczegoNie(g, t, s), kto: t.name}
  const start = skad(g, t.motion)
  // Trolejbus bez drutu i tak dojechałby tam jako autobus: wtedy brakuje tylko sieci
  const jakAutobus =
    zasiegBezDrutu(t) < Infinity && (yield* ruchUlic(g).nawi.zbiega([{id: t.id, ...start, zasieg: Infinity}], celeNa(g, s))).size > 0
  return {...czemuNie(g, t, start.o, start.s, s, jakAutobus ? 'brak-pradu' : 'brak-trasy'), kto: t.name}
}

// --- Odpowiedź ---

/** Pojazd z listy: pociąg z kursem albo statek, który kapitana może jeszcze nie mieć */
interface Ktos {
  t: Train | null
  b: Statek | null
  id: number
  owner: number
  name: string
  type: string
  far: number
  kurs: boolean
}

export interface Pytanie {
  ile?: unknown
  szukaj?: unknown
  typy?: unknown
  moje?: unknown
}

/** Lista dla tego gracza; null = liczy się na raty i trzeba zapytać jeszcze raz */
export function ktoDojedzie(g: Game, p: Player, id: number, {ile, szukaj, typy, moje}: Pytanie): Dojazdy | null {
  const s = g.world.stations.get(id)
  const odkryte = g.sessions.get(p.id)?.explored
  const widac = (x: number, y: number): boolean => odkryte?.has(chunkAt(Math.floor(x), Math.floor(y))) ?? false
  if (!s || (s.owner !== p.id && !widac(s.x, s.y))) return refuse('Nie ma takiego przystanku')

  let spis = spisy.get(g)
  if (!spis) spisy.set(g, (spis = {roboty: new Map(), tick: -1, ms: 0}))
  if (spis.tick !== g.tick) Object.assign(spis, {tick: g.tick, ms: 0})
  const r = robotaDla(g, spis, s)
  const until = performance.now() + Math.min(NA_PYTANIE, NA_TAKT - spis.ms)
  const policz = <T>(praca: Praca<T>): boolean => {
    const od = performance.now()
    const jest = licz(praca, until)
    spis.ms += performance.now() - od
    return jest
  }
  if (!policz(r)) return null
  if (r.until === Infinity) r.until = g.time + SWIEZY_MS

  // O cudzym pojeździe poza odkrytą okolicą nie mówi się nawet, że jest
  const widoczne: Ktos[] = []
  for (const [nr, far] of r.wynik!) {
    const t = s.layer === 'woda' ? null : g.world.trains.get(nr)
    const b = s.layer === 'woda' ? g.world.statki.get(nr) : null
    const co = t ?? b
    if (!co) continue
    const {x, y} = t ? g.trainSpot(t) : b!
    if (co.owner !== p.id && !widac(x, y)) continue
    const kurs = t ?? b!.kurs ?? null
    const type = t ? t.cars[0]!.type : b!.type
    widoczne.push({t: kurs, b: b ?? null, id: nr, owner: co.owner, name: co.name, type, far, kurs: kurs?.stops.includes(s.id) ?? false})
  }
  const moich = widoczne.reduce((n, w) => n + Number(w.owner === p.id), 0)
  let brak: Dojazdy['brak']
  if (!moich) {
    let praca = r.braki.get(p.id)
    if (!praca) r.braki.set(p.id, (praca = {kroki: czegoBrak(g, p, s), wynik: null}))
    if (!policz(praca)) return null
    brak = praca.wynik!
  }

  const nazwa = typeof szukaj === 'string' ? fold(szukaj.slice(0, 40)) : ''
  const rodzaje = new Set(Array.isArray(typy) ? typy.slice(0, MAX_TYPOW).filter(one => typeof one === 'string') : [])
  const pasuje = widoczne.filter(
    w => (!moje || w.owner === p.id) && (!nazwa || fold(w.name).includes(nazwa) || (rodzaje.has(w.type) && w.name === nazwaRodzaju(w)))
  )
  const ja = (w: Ktos): number => Number(w.owner === p.id)
  pasuje.sort((a, b) => ja(b) - ja(a) || Number(b.kurs) - Number(a.kurs) || a.far - b.far || a.id - b.id)
  const strona = Math.min(MAX_WIERSZY, Math.max(1, typeof ile === 'number' && Number.isInteger(ile) ? ile : NA_STRONIE))
  return {
    lista: pasuje.slice(0, strona).map(w => opis(g, s, w)),
    pasuje: pasuje.length,
    razem: widoczne.length,
    moich,
    ...(brak && {brak})
  }
}

/** Taką nazwę ma pojazd, dopóki właściciel nie wymyśli własnej, a każdy gracz widzi ją w swoim języku */
const nazwaRodzaju = ({type, b}: Ktos): string => (b ? statekType(type) : vehicle(type)).name

function opis(g: Game, s: Station, {t, b, id, owner, name, type, far, kurs}: Ktos): Dojazd {
  const stoi = far === 0 && (b ? przyPrzystani(g, b) === s : stoiNa(g, t!, s))
  const paint = b ? undefined : t!.cars[0]!.paint
  const jedzie = !stoi && t?.driver?.kind === 'maszynista' && t.stops[t.next] === s.id
  return {
    id,
    ...(b && {statek: b.color}),
    type,
    name,
    owner,
    ownerName: g.nameOf(owner),
    far: Math.round(far),
    ...(paint && {paint}),
    ...(t?.linia !== undefined && {linia: t.linia}),
    ...(t?.driver ? {status: t.status} : {}),
    ...(kurs && {kurs}),
    ...(jedzie && {jedzie}),
    ...(stoi && {stoi})
  }
}

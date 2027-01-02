import {DRIVER_SHARE, fare, STATION_SHARE} from '../../shared/balance.ts'
import {stopTypeOf} from '../../shared/catalog/przystanki.ts'
import {countDirs, type Dir, DIRS, distance, hasDir, DX, DY, isDiagonal, type Point, tileKey, tileOf, turn} from '../../shared/geo.ts'
import {type Msg, msg} from '../../shared/i18n/tlumacz.ts'
import {miejsce, obieg, type Tryb} from '../../shared/kursy.ts'
import {headingAt, headTile, type Motion} from '../../shared/motion.ts'
import type {Powod, Reach, ReachStop} from '../../shared/protocol.ts'
import type {Szyny} from '../../shared/rail.ts'
import {fold} from '../../shared/slownictwo.ts'
import {stajePrzy} from '../../shared/surowce.ts'
import type {Game} from '../game.ts'
import type {Signal, Station, Train} from '../types.ts'
import {dalekoDo, naJezdni, pierwszyPrzystanek, probaKursu, zasiegBezDrutu} from './autobusy.ts'
import {bannedFrom, closedTo} from './kraksy.ts'
import type {Start} from './network.ts'
import type {RouteRules} from './rozjazdy.ts'
import {nawroty} from './nawrot.ts'
import {cabs, drive, kabinyDla, type Trip, trips} from './objazd.ts'
import {opisOplat, sumaDojazdu, zaDojazdy} from './oplaty.ts'
import {pierwszaPrzystan, probaRejsu, zasiegPromu} from './promy.ts'
import {przerwaDo, slowaPrzerwy} from './przerwa.ts'
import {ostrzez} from './ostrzezenia.ts'
import {ktoryZnak} from './strzalki.ts'
import {szkicKursu} from './szkic.ts'
import {keysUnder, specOf} from './trains.ts'
import {naPeronie, peronyAt} from './tramwaje.ts'

/** Tak daleko od końca toru szukamy stacji, do której warto go dociągnąć */
const WORTH = 600
/** Na wielkiej sieci końców toru są setki, a do podpowiedzi wystarczą najbliższe */
const MAX_ENDS = 200
/** Po tylu polach szukanie końca toru daje spokój: podpowiada się to, co blisko */
const MAX_LOOK = 4000
/** Tyle stacji mieści lista i mapa kursu, dalsze szuka się po nazwie */
const NEAREST = 40
/** Tyle nazw pasujących do wpisanej sprawdzamy na torach */
const MATCHES = 6
/** Tyle milisekund wolno liczyć w jednej odpowiedzi, bo w tym czasie stoi cały świat */
const PATIENCE = 3
/** Za pierwszym razem trzeba obejrzeć każde skrzyżowanie w okolicy, a wielkie miasto ma ich tysiące */
const ULICE = 10

/** Skąd rusza przodem i tyłem. Od czoła, bo to odległość między peronami ma się zgadzać, a nie droga ostatniego wagonu. */
export const zKabin = (g: Game, t: Train, m: Motion): Start[] =>
  kabinyDla(g, t, m).map(({way, at, heading, turned}) => ({...at, heading, far: turned ? g.network.costOf(way.dirs) : 0}))

export function startsOf(g: Game, t: Train, m: Motion): Start[] {
  const out = zKabin(g, t, m)
  return t.layer === 'tram' ? [...out, ...nawroty(g, t, m, closedTo(g, t)).map(one => one.start)] : out
}

/**
 * Od którego przystanku zacznie. Do stacji pod własnymi kołami nie da się dojechać, a z bocznego toru zwrotnice puszczają
 * czasem tylko w jedną stronę: wtedy kurs zaczyna się od pierwszego przystanku, na który pojazd naprawdę trafi.
 */
export function firstStop(g: Game, t: Train, stops: readonly Station[]): number {
  if (t.layer === 'woda') return pierwszaPrzystan(g, t, stops)
  if (t.layer === 'bus') return pierwszyPrzystanek(g, t, stops)
  const under = new Set(keysUnder(g, t))
  const head = headTile(t.motion)
  const away = stops.flatMap((s, i) => (naPeronie(g, s, head) || peronyAt(g, s).some(p => under.has(keyOf(p))) ? [] : [i]))
  return away.find(i => drive(g, t, t.motion, stops[i]!)) ?? away[0] ?? 0
}

export interface Fault {
  text: Msg
  at: Point
  /** Psuje się dopiero powrót na początek, więc wystarczy dodać coś po drodze */
  closing: boolean
  /** Przystanek, do którego nie dojedzie, i czy to przez znak kierunku */
  do?: Station
  znak?: true
  rada?: Powod['rada']
}

export const powodZ = ({text, at, rada}: Fault): Powod => ({text, x: at.x, y: at.y, ...(rada && {rada})})

/**
 * Przejeżdża cały kurs na sucho, z powrotem na początek, tak samo jak potem maszynista. Sama odległość między stacjami
 * nie wystarczy: długi skład potrafi stanąć na peronie z ogonem za zwrotnicą i już z niej nie skorzystać.
 * `first` to miejsce w obiegu, od którego zacznie.
 * Po czasie `until` przerywa (`done`), a policzone odcinki zostają w pamięci, więc następne pytanie rusza dalej.
 */
export function rehearse(
  g: Game,
  t: Train,
  stops: readonly Station[],
  tryb: Tryb,
  first: number,
  until = Infinity
): {last: Motion; fault: Fault | null; done: boolean} {
  if (t.layer === 'woda') return {last: t.motion, ...probaRejsu(g, t, stops, tryb, first, until)}
  const kolej = obieg(stops.length, tryb)
  let m = t.motion
  let last = m
  if (t.layer === 'bus') {
    const zle = probaKursu(g, t, stops, tryb, first, until)
    if (zle === 'liczy') return {last, fault: null, done: false}
    return {last, fault: zle && {...zle.powod, at: {x: zle.powod.x, y: zle.powod.y}, closing: zle.closing, do: zle.do}, done: true}
  }
  const head = headTile(m)
  const home = g.network.component(t.layer, head.x, head.y, headingAt(m, m.seg))
  const apart = stops.find(s => !peronyW(g, s, home).length)
  if (apart) {
    const {text, x, y, rada} = bezToru(g, t, m, apart)
    return {last, fault: {text, at: {x, y}, closing: false, do: apart, ...(rada && {rada})}, done: true}
  }
  // Pociąg w ruchu co chwilę ma inny pierwszy odcinek, więc przerwa dopiero po drugim, inaczej nigdy by nie skończył
  let counted = 0
  for (let i = first; i <= kolej.length + first; i++) {
    if (counted > 1 && performance.now() > until) return {last, fault: null, done: false}
    const to = stops[kolej[i % kolej.length]!]!
    const next = drive(g, t, m, to, () => counted++)
    const closing = i >= stops.length
    if (!next) {
      const {text, at, kind, rada} = describe(g, t, m, i === first ? null : stops[kolej[(i - 1) % kolej.length]!]!, to)
      return {last, fault: {text, at, closing, do: to, ...(kind === 'znak' && {znak: true as const}), ...(rada && {rada})}, done: true}
    }
    m = next
    if (!closing) last = m
  }
  return {last, fault: null, done: true}
}

/** Pole, po którym poznaje się sieć pojazdu: autobus z zajezdni liczy się od ulicy za bramą */
export const wSieci = (g: Game, t: Train): Point => (t.layer === 'bus' ? naJezdni(g, t) : headTile(t.motion))

const keyOf = (p: Point): number => tileKey(p.x, p.y)

/** Perony stacji leżące w tej samej sieci: tramwaj stanie na dowolnym z dwóch torów przystanku */
export const peronyW = (g: Game, s: Station, home: number): Point[] =>
  peronyAt(g, s).filter(p => g.network.component(s.layer, p.x, p.y) === home)

/** Pole trasy i kierunek, w którym się na nie wjeżdża */
type Krok = Point & {d: Dir}

/** Pola trasy po kolei, od pierwszego za startem; null, gdy trasy nie ma */
export function way(g: Game, t: Train, starts: readonly Start[], to: Station, electric: boolean, rules: RouteRules): Krok[] | null {
  for (const start of starts) {
    for (const q of peronyAt(g, to)) {
      const dirs = g.network.route(t.layer, start, start.heading, q, electric, rules)
      if (!dirs) continue
      let {x, y} = start
      return dirs.map(d => ({x: (x += DX[d]), y: (y += DY[d]), d}))
    }
  }
  return null
}

/** Drugi tor pary, gdy przystanek ma peron tylko przy jednym z nich */
function torObok(g: Game, s: Station): Point | null {
  if (s.layer !== 'rail' || peronyAt(g, s).length > 1) return null
  const obok = isDiagonal(s.axis) ? 1 : 2
  const boki = [turn(s.axis, obok), turn(s.axis, -obok)].map(d => ({x: s.x + DX[d], y: s.y + DY[d]}))
  return boki.find(p => hasDir(g.world.mask('rail', p.x, p.y, s.axis), s.axis)) ?? null
}

interface Block {
  kind: 'drut' | 'zamkniete' | 'znak' | 'obok' | 'luk'
  /** Pierwsze pole, którego pociąg nie przejedzie */
  at: Point
  /** Ile takich pól jest po drodze */
  n: number
  /** Kto zamknął swój tor */
  kto?: string
}

/** Co stoi na przeszkodzie między miejscami połączonymi torem. Null, gdy da się przejechać. */
function blockade(g: Game, t: Train, starts: readonly Start[], to: Station): Block | null {
  const {electric} = specOf(t)
  const closed = closedTo(g, t)
  if (way(g, t, starts, to, electric, {closed})) return null
  if (electric) {
    const bare = way(g, t, starts, to, false, {closed})?.filter(p => !g.world.drut(t.layer, p.x, p.y, p.d))
    if (bare?.length) return {kind: 'drut', at: bare[0]!, n: bare.length}
  }
  const shut = closed && way(g, t, starts, to, false, {})?.filter(p => closed(p.x, p.y, p.d))
  if (shut?.length) {
    const [at] = shut
    return {kind: 'zamkniete', at: at!, n: shut.length, kto: g.nameOf(g.world.wlascicielToru(t.layer, at!.x, at!.y, at!.d))}
  }
  // Znak stoi gdzieś na odcinku, a gracz ma dostać miejsce, w którym go zobaczy
  const [znak] = g.world.strzalki.size ? pokrywy(g, t, starts, to, electric, closed) : []
  if (znak) return {kind: 'znak', at: znak, n: 1}
  const obok = torObok(g, to)
  const wjedzie = obok && starts.some(s => g.network.route(t.layer, s, s.heading, obok, electric, {closed}))
  return {kind: wjedzie ? 'obok' : 'luk', at: to, n: 0}
}

/** Znaki kierunku, pod prąd których pojechałby, gdyby ich nie było */
function pokrywy(
  g: Game,
  t: Train,
  starts: readonly Start[],
  to: Station,
  electric: boolean,
  closed: NonNullable<RouteRules['closed']> | null
): Signal[] {
  // Tor ze znakiem w drugą stronę bywa krótszy od drogi, która też by się nadała, więc zawracanie sprawdza się osobno
  const kabiny: Start[] = [...starts, ...cabs(t.motion, specOf(t).length).map(({at, heading}) => ({...at, heading, far: 0}))]
  const droga = way(g, t, kabiny, to, electric, {closed, bezZnakow: true}) ?? []
  const layer = t.layer as Szyny
  const out = new Set<Signal>()
  for (const {x, y, d} of droga) {
    const znak = ktoryZnak(g, layer, x - DX[d], y - DY[d], d)
    if (znak) out.add(znak)
  }
  return [...out]
}

const TYLKO_OBOK = (s: Station): Msg =>
  msg('Pociąg wjeżdża tu tylko na tor obok przystanku {stacja}. Postaw przystanek po drugiej stronie albo zbuduj kładkę nad torami.', {
    stacja: s.name
  })

const ZNAK_NIE_PUSZCZA = (s: Station): Msg =>
  msg('Do przystanku {stacja} nie puszcza ten znak kierunku. Obróć go, zburz albo dołóż drugi tor.', {stacja: s.name})

/** Przystanek leży przy innych torach: pokazuje miejsce przerwy, a nie sam przystanek, przy którym niczego nie widać */
function bezToru(g: Game, t: Train, m: Motion, to: Station): Powod {
  const przerwa = przerwaDo(g, t.layer as Szyny, {...headTile(m), d: headingAt(m, m.seg)}, to, peronyAt(g, to))
  if (!przerwa) return {text: msg('Brak torów do przystanku {stacja}', {stacja: to.name}), x: to.x, y: to.y, rada: 'tor'}
  return {text: slowaPrzerwy(to, przerwa), ...przerwa.at, rada: 'tor'}
}

/** Dlaczego pociąg, który już jeździ, nie dojedzie do przystanku, i co trzeba dobudować */
export function dlaczegoNie(g: Game, t: Train, to: Station): Powod {
  const head = headTile(t.motion)
  if (!peronyW(g, to, g.network.component(t.layer, head.x, head.y, headingAt(t.motion, t.motion.seg))).length)
    return bezToru(g, t, t.motion, to)
  const {text, at, kind} = describe(g, t, t.motion, null, to)
  return {text, ...at, ...(kind === 'drut' && {rada: 'drut' as const})}
}

/** Dlaczego nie przejedzie tego odcinka i w którym miejscu to widać */
function describe(
  g: Game,
  t: Train,
  m: Motion,
  from: Station | null,
  to: Station
): {text: Msg; at: Point; kind?: Block['kind']; rada?: Powod['rada']} {
  const block = blockade(g, t, startsOf(g, t, m), to)
  const at = {x: (block?.at ?? to).x, y: (block?.at ?? to).y}
  if (block?.kind === 'drut')
    return {
      text: msg('Do przystanku {stacja} brakuje drutu na {n} {n|polu|polach|polach}', {stacja: to.name, n: block.n}),
      at,
      kind: 'drut'
    }
  if (block?.kind === 'zamkniete') {
    const text = bannedFrom(g, t.owner)
      ? msg('Droga do przystanku {stacja} prowadzi cudzym torem, a te są dla ciebie zamknięte. Za dużo kraks.', {stacja: to.name})
      : msg('Do przystanku {stacja} prowadzi prywatny tor: {kto} wpuszcza tylko swoje pociągi i znajomych ze zgodą', {
          stacja: to.name,
          kto: block.kto!
        })
    return {text, at}
  }
  // Na końcu dwóch torów każdy jest w jedną stronę, więc bez rozjazdu pociąg tylko tam wjedzie
  if (block?.kind === 'znak' && from && torObok(g, from))
    return {
      text: msg('Z przystanku {skad} nie ma jak wrócić: brakuje rozjazdu na drugi tor. Połącz oba tory przed stacją.', {
        skad: from.name
      }),
      at: {x: from.x, y: from.y},
      kind: 'znak',
      rada: 'tor'
    }
  if (block?.kind === 'znak') return {text: ZNAK_NIE_PUSZCZA(to), at, kind: 'znak'}
  if (block?.kind === 'obok') return {text: TYLKO_OBOK(to), at}
  const text = from
    ? msg('Z przystanku {skad} nie wjedzie się prosto na przystanek {stacja}. Dodaj między nimi taki, na którym pociąg zawróci.', {
        skad: from.name,
        stacja: to.name
      })
    : msg('Stąd zwrotnice nie puszczą do przystanku {stacja}. Zacznij kurs od innego.', {stacja: to.name})
  return {text, at}
}

/** Przystanek na liście i na mapie kursu; `far` to droga do niego po torach od miejsca `from`, a `tory` to opłaty na niej */
export function opisStacji(g: Game, t: Train, s: Station, from: Point, far: number, tory = 0): ReachStop {
  const {id, name, x, y, owner} = s
  const {comfort, seats} = specOf(t)
  const gross = fare(distance(from.x, from.y, x, y), comfort) * seats * (1 - DRIVER_SHARE)
  const zaTory = Math.round(tory)
  return {
    id,
    name,
    x,
    y,
    owner,
    ownerName: g.nameOf(owner),
    far: Math.round(far),
    waiting: Object.values(s.waiting).reduce((a, b) => a + b, 0),
    pay: far && gross ? Math.round(gross * (owner === t.owner ? 1 : 1 - STATION_SHARE)) - zaTory : 0,
    ...(zaTory > 0 && {tory: zaTory})
  }
}

const przeglady = new WeakMap<Train, {klucz: string; praca: ReturnType<typeof dalekoDo>}>()

/** Jak daleko ulicami jest do przystanków; null = jeszcze się liczy, a następne takie samo pytanie ruszy dalej */
function ulicami(g: Game, t: Train, last: Station | undefined, stops: readonly Station[], until: number): Map<number, number> | null {
  const {x, y} = last ?? headTile(t.motion)
  const klucz = `${x} ${y} ${stops.map(s => s.id).join()}`
  let p = przeglady.get(t)
  if (p?.klucz !== klucz) przeglady.set(t, (p = {klucz, praca: dalekoDo(g, t, last ?? null, stops)}))
  let step = p.praca.next()
  while (!step.done && performance.now() < until) step = p.praca.next()
  if (!step.done) return null
  przeglady.delete(t)
  return step.value
}

/** Czy pojazd już teraz jeździ dokładnie tym kursem */
export const jezdziTak = (t: Train, stops: readonly number[], tryb: Tryb): boolean =>
  t.driver?.kind === 'maszynista' &&
  (t.tryb ?? 'petla') === tryb &&
  t.stops.length === stops.length &&
  stops.every((id, i) => id === t.stops[i])

/** Zasięg kursu, a przy przerwanym kursie przystanek, na którym to widać */
export type Zbadane = Reach & {zly?: Station | undefined}
/** Tylu przystanków, do których nie dojedzie, szuka się naraz; następne wyjdą, gdy gracz upora się z tymi */
const MAX_ZLYCH = 5
/** Tyle milisekund wolno szukać dróg na mapę: odświeżą się przy następnym pytaniu */
const NA_MAPE = 4

/**
 * Dokąd dojedzie pojazd z takim kursem. Jeden przystanek, do którego nie ma drogi, nie psuje całej listy: reszta liczy się bez
 * niego, a on trafia do `zle` razem z powodem.
 */
export function reachOf(g: Game, t: Train, stops: readonly Station[], tryb: Tryb, name = ''): Reach {
  const zle: NonNullable<Reach['zle']> = []
  let dobre = stops
  for (;;) {
    const {zly, ...co} = zbadaj(g, t, dobre, tryb, name)
    if (zly && co.why && !co.pending) {
      zle.push({id: zly.id, why: co.why})
      // Dwa razy ten sam przystanek z rzędu to żaden kurs, a zostałby po tym między nimi
      const bez = dobre.filter(s => s !== zly)
      dobre = zle.length < MAX_ZLYCH ? bez.filter((s, i) => s !== bez[i - 1]) : []
      continue
    }
    if (co.pending || name) return co
    const trasy = szkicKursu(g, t, stops, tryb, performance.now() + NA_MAPE)
    return {
      ...co,
      ...(zle.length && {zle, why: zle[0]!.why}),
      ...(stops.length && {kurs: stops.map(s => opisStacji(g, t, s, s, 0))}),
      ...(trasy && {trasy})
    }
  }
}

/** Najbliższe stacje, do których ten pociąg dojedzie i z których wróci, a z `name` te o podobnej nazwie, choćby daleko */
function zbadaj(g: Game, t: Train, stops: readonly Station[], tryb: Tryb, name: string): Zbadane {
  if (t.layer === 'woda') return zasiegPromu(g, t, stops, tryb, name)
  const doKiedy = performance.now() + ULICE
  const head = headTile(t.motion)
  const dom = wSieci(g, t)
  const last = stops.at(-1)
  // Kurs, który już jeździ, trwa od następnego przystanku, a nowy zacznie się tak, jak go zacznie zatrudnienie
  const running = jezdziTak(
    t,
    stops.map(s => s.id),
    tryb
  )
  const first = running ? miejsce(t) : firstStop(g, t, stops)
  const {
    last: parked,
    fault,
    done
  } = last ? rehearse(g, t, stops, tryb, first, performance.now() + PATIENCE) : {last: t.motion, fault: null, done: true}
  const liczy: Reach = {stops: [], why: null, pending: true}
  if (!done) return liczy
  if (fault && !fault.closing) return {stops: [], why: powodZ(fault), zly: fault.do}

  const home = g.network.component(t.layer, dom.x, dom.y, headingAt(t.motion, t.motion.seg))
  const all = [...g.world.stations.values()].filter(s => s.layer === t.layer && stajePrzy(specOf(t).lead, stopTypeOf(s)))
  const joined = all.filter(s => s !== last && peronyW(g, s, home).length)
  while (t.layer === 'bus' && g.network.poznajUlice()) if (performance.now() > doKiedy) return liczy
  const origin: Point = last ?? head
  const stopAt = (s: Station, far: number, tory = 0): ReachStop => opisStacji(g, t, s, origin, far, tory)
  if (name && t.layer === 'bus') {
    const like = joined.filter(s => fold(s.name).includes(name)).slice(0, MATCHES)
    const far = ulicami(g, t, last, like, doKiedy)
    if (!far) return liczy
    return {stops: like.flatMap(s => (far.has(s.id) ? [stopAt(s, far.get(s.id)!)] : [])), why: null}
  }
  if (name) return {stops: named(g, t, parked, last, joined, name).map(([s, far, tory]) => stopAt(s, far, tory)), why: null}

  if (t.layer === 'bus') {
    const near = joined
      .toSorted((a, b) => distance(a.x, a.y, origin.x, origin.y) - distance(b.x, b.y, origin.x, origin.y))
      .slice(0, NEAREST)
    const far = ulicami(g, t, last, near, doKiedy)
    if (!far) return liczy
    const out = near.flatMap(s => (far.has(s.id) ? [stopAt(s, far.get(s.id)!)] : [])).sort((a, b) => a.far - b.far)
    if (out.length) return {stops: out, why: fault && stops.length > 1 ? powodZ(fault) : null}
    const text =
      zasiegBezDrutu(t) < Infinity && near.length
        ? 'Nad tą ulicą nie ma sieci, a bez niej trolejbus stoi.'
        : specOf(t).lead.class === 'ciezarowka'
          ? 'Tą drogą nie dojedzie się do żadnej innej rampy. Postaw drugą i będzie dokąd wozić.'
          : 'Tą drogą nie dojedzie się do żadnego innego przystanku. Postaw drugi i będzie dokąd jeździć.'
    return {stops: out, why: {text, ...head, ...(zasiegBezDrutu(t) < Infinity && near.length && {rada: 'siec' as const})}}
  }
  const starts = startsOf(g, t, parked)
  const {near, whole, stany} = nearest(g, t, starts, last, joined)
  // Peron pod kołami to też stacja na trasie, choć pociąg nie jedzie do niej ani przodem, ani tyłem
  if (!last) {
    const under = new Set(keysUnder(g, t))
    for (const s of joined) if (peronyAt(g, s).some(p => under.has(keyOf(p)))) near.set(s, 0)
  }
  const tory = zaDojazdy(g, t, stany)
  const out = [...near].map(([s, far]) => stopAt(s, far, far && tory(peronyAt(g, s)))).sort((a, b) => a.far - b.far)
  const ostrzezenie = fault || stops.length < 2 ? null : ostrzez(g, t, stops, tryb, performance.now() + PATIENCE)
  if (ostrzezenie === 'liczy') return liczy
  const oplaty = fault ? null : opisOplat(g, t, stops, tryb, first, running)
  if (whole && out.length < (last ? 1 : 2)) {
    const why = fault?.rada ? powodZ(fault) : whyNot(g, t, starts, [...near.keys()], joined, all)
    return {stops: out, why, ...(ostrzezenie && {ostrzezenie}), ...(oplaty && {oplaty})}
  }
  return {
    stops: out,
    why: fault && stops.length > 1 ? powodZ(fault) : null,
    ...(ostrzezenie && {ostrzezenie}),
    ...(!whole && {more: true as const}),
    ...(oplaty && {oplaty})
  }
}

/** Najbliższe stacje, do których da się wjechać i wyjechać, z odległością po torach */
export function nearest(
  g: Game,
  t: Train,
  starts: readonly Start[],
  last: Station | undefined,
  joined: readonly Station[]
): {near: Map<Station, number>; whole: boolean; stany: ReadonlyMap<number, number>} {
  const {electric} = specOf(t)
  const closed = closedTo(g, t)
  const perony = new Map(joined.map(s => [s, peronyAt(g, s).map(keyOf)]))
  const wanted = new Set([...perony.values()].flat())
  const {far, whole, stany} = g.network.survey(t.layer, starts, wanted, electric, {closed, enough: Math.min(NEAREST, wanted.size)})
  let good = joined.filter(s => perony.get(s)!.some(key => far.has(key)))
  if (last && (closed || g.world.strzalki.size)) {
    // Tą samą drogą zawsze da się wrócić, chyba że ktoś wypuszcza ze swoich torów, a już na nie nie wpuszcza
    const begin = peronyAt(g, last).map(({x, y}) => ({x, y, heading: null, far: 0}))
    const back = g.network.survey(t.layer, begin, new Set(good.flatMap(s => perony.get(s)!)), electric, {closed, back: true})
    good = good.filter(s => perony.get(s)!.some(key => back.far.has(key)))
  }
  return {near: new Map(good.map(s => [s, Math.min(...perony.get(s)!.map(key => far.get(key) ?? Infinity))])), whole, stany}
}

/** Stacje o nazwie podobnej do wpisanej, od najbliższej, sprawdzone na torach: odległość i opłaty za cudze tory */
function named(
  g: Game,
  t: Train,
  parked: Motion,
  last: Station | undefined,
  joined: readonly Station[],
  name: string
): [s: Station, far: number, tory: number][] {
  const {electric} = specOf(t)
  const closed = closedTo(g, t)
  const from: Point = last ?? headTile(parked)
  const like = joined
    .filter(s => fold(s.name).includes(name))
    .sort((a, b) => distance(a.x, a.y, from.x, from.y) - distance(b.x, b.y, from.x, from.y))
    .slice(0, MATCHES)
  const out: [Station, number, number][] = []
  const until = performance.now() + PATIENCE
  for (const s of like) {
    if (out.length && performance.now() > until) break
    const [trip] = trips(g, t, parked, s, {closed})
    const home = peronyAt(g, s).map(({x, y}) => ({x, y, heading: null, far: 0}))
    if (!trip || (last && (closed || g.world.strzalki.size) && !way(g, t, home, last, electric, {closed}))) continue
    const long = ({route, turned, way: from}: Trip): number => g.network.costOf(route) + (turned ? g.network.costOf(from.dirs) : 0)
    out.push([s, long(trip) + (trip.potem ? long(trip.potem) : 0), sumaDojazdu(g, t, trip)])
  }
  return out
}

/** Jedno zdanie i jedno miejsce na mapie: co dobudować, żeby było dokąd jeździć */
function whyNot(
  g: Game,
  t: Train,
  starts: readonly Start[],
  good: readonly Station[],
  joined: readonly Station[],
  all: readonly Station[]
): Reach['why'] {
  const head = headTile(t.motion)
  const near = (list: readonly Station[], p: Point): Station | undefined =>
    list.toSorted((a, b) => distance(a.x, a.y, p.x, p.y) - distance(b.x, b.y, p.x, p.y))[0]
  const cut = near(
    joined.filter(s => !good.includes(s)),
    head
  )
  const block = cut && blockade(g, t, starts, cut)
  if (cut && block) {
    const {n, kind} = block
    const at = {x: block.at.x, y: block.at.y}
    const where = {stacja: cut.name, n}
    if (kind === 'drut')
      return {text: msg('Brakuje drutu na {n} {n|polu|polach|polach} przed przystankiem {stacja}.', where), ...at, rada: 'drut'}
    if (kind === 'zamkniete')
      return {
        text: bannedFrom(g, t.owner)
          ? 'Dalej jest cudzy tor, a cudze tory są na razie zamknięte. Za dużo kraks.'
          : msg('Dalej tor prywatny: {kto} wpuszcza tylko swoje pociągi i znajomych ze zgodą.', {kto: block.kto!}),
        ...at
      }
    if (kind === 'znak') return {text: ZNAK_NIE_PUSZCZA(cut), ...at}
    if (kind === 'obok') return {text: TYLKO_OBOK(cut), ...at}
    return {text: msg('Do przystanku {stacja} jest tor, ale zwrotnice nie puszczają w tę stronę.', where), ...at}
  }

  const {electric} = specOf(t)
  // Pole spoza mapy na liście szukanych każe obejść całą sieć, a nie tylko drogę do stacji
  const {far: seen} = g.network.survey(t.layer, starts, new Set([-1]), electric, {closed: closedTo(g, t), most: MAX_LOOK})
  const ends: Point[] = []
  for (const key of seen.keys()) {
    const p = tileOf(key)
    if (countDirs(g.world.mask(t.layer, p.x, p.y)) === 1 && ends.push(p) >= MAX_ENDS) break
  }
  const mine = new Set(joined)
  let best: {end: Point; to: Station | null; gap: number} | null = null
  for (const s of all) {
    if (mine.has(s) || distance(s.x, s.y, head.x, head.y) > WORTH * 2) continue
    for (const end of ends) {
      const gap = distance(s.x, s.y, end.x, end.y)
      if (gap < Math.min(WORTH, best?.gap ?? Infinity)) best = {end, to: s, gap}
    }
  }
  const lone = near(good, head)
  if (!best) {
    const text = lone
      ? msg('Przy tym torze jest tylko przystanek {stacja}. Postaw drugi i będzie dokąd jeździć.', {stacja: lone.name})
      : 'Przy tym torze nie ma żadnego przystanku. Postaw dwa i będzie dokąd jeździć.'
    return {text, ...((lone ? farthest(ends, lone) : undefined) ?? head)}
  }
  const {end, to, gap} = best
  const weak = DIRS.filter(d => !hasDir(g.world.mask(t.layer, end.x, end.y), d))
    .map(d => ({x: end.x + DX[d], y: end.y + DY[d]}))
    .find(p => g.world.bridge(p.x, p.y)?.type.carries.includes('pociag') === false)
  if (weak)
    return {text: msg('Dalej jest {most}, ale pociągu nie utrzyma.', {most: msg(g.world.bridge(weak.x, weak.y)!.type.name)}), ...weak}
  const anchor = near(good, end)
  const past = anchor ? Math.round(distance(anchor.x, anchor.y, end.x, end.y)) : 0
  const params = {stacja: anchor?.name ?? '', dalej: to!.name, n: past, m: Math.round(gap)}
  if (!anchor) return {text: msg('Tor kończy się tutaj, a do przystanku {dalej} brakuje {m} {m|pola|pól|pól}.', params), ...end}
  return {
    text:
      past > 2
        ? msg('Tor kończy się {n} {n|pole|pola|pól} za przystankiem {stacja}, a do przystanku {dalej} brakuje {m}.', params)
        : msg('Tor kończy się tuż za przystankiem {stacja}, a do przystanku {dalej} brakuje {m} {m|pola|pól|pól}.', params),
    ...end
  }
}

const farthest = (list: readonly Point[], p: Point): Point | undefined =>
  list.toSorted((a, b) => distance(b.x, b.y, p.x, p.y) - distance(a.x, a.y, p.x, p.y))[0]

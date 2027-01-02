import {statekType, type StatekType} from '../../shared/catalog/statki.ts'
import {jakoPojazd} from '../../shared/catalog/vehicles.ts'
import {chunkAt, distance, DX, DY} from '../../shared/geo.ts'
import {type Msg, msg} from '../../shared/i18n/tlumacz.ts'
import {dalej, obieg, type Odcinek, przesiej, type Tryb} from '../../shared/kursy.ts'
import type {Powod, Reach, TrainStatus} from '../../shared/protocol.ts'
import {czemuNieStanieW} from '../../shared/postoj.ts'
import {przerzedz, type Tor} from '../../shared/rejs.ts'
import {RIDE_FEE} from '../../shared/semafory.ts'
import {fold} from '../../shared/slownictwo.ts'
import {farFromHull} from '../../shared/zegluga.ts'
import type {Game} from '../game.ts'
import type {Station, Statek, Train} from '../types.ts'
import {dopilnuj} from './kurs.ts'
import {ponaglony, przycumowal} from './odplyw.ts'
import {omija} from './perony.ts'
import {rampaZajeta, zaAuta} from './poklad.ts'
import {bezDrogi, CHWILA_MS, naBocznicy, tlumacz} from './postoj.ts'
import {
  dalekoOd,
  dziobem,
  holuj,
  type Kurs,
  liczTrasy,
  miejsceDla,
  type Przystan,
  ruchOf,
  stepRuch,
  trasaWodna,
  wypiszKurs,
  wyrusz,
  zapiszKurs
} from './ruchwodny.ts'
import {afloat, crewOn, naWode} from './statki.ts'
import {NAJDALEJ, polaczone} from './torwodny.ts'
import type {Noga} from './szkic.ts'
import {type Fault, opisStacji, type Zbadane} from './zasieg.ts'

/**
 * Statek z kapitanem jest linią jak każda inna: ma przystanki, pasażerów, bilety i powody postoju. Dlatego jego kurs to zwykły
 * `Train` z warstwą `woda`, schowany w statku. Nie ma go w `world.trains`, bo tam wszystko zakłada szyny: kraksy, semafory
 * i przejazdy. Jak statek płynie, wie `ruchwodny.ts`, a tu jest to, po co płynie.
 */

/** Tyle od pomostu burta uchodzi jeszcze za przycumowaną */
const CUMUJE = 1.4
/** Statek na środku wody szuka przystani najdalej w tylu polach */
const OKOLICA = 220
/** Tyle przystani mieści lista i mapa kursu, a tyle nazw pasuje do wpisanej */
const NAJBLIZEJ = 40
const PASUJACYCH = 6
/** Tyle milisekund wolno liczyć w jednej odpowiedzi, bo w tym czasie stoi cały świat */
const PATIENCE = 3
/** Otwarcie furty i rzucenie trapu; na prom z autami trzeba jeszcze opuścić rampę */
const POSTOJ_MS = 1800
const RAMPA_MS = 3200

export const statekKursu = (g: Game, t: Train): Statek => g.world.promy.get(t.id)!
export const jakoPrzystan = ({id, x, y, side}: Station): Przystan => ({id, x, y, lx: DX[side], ly: DY[side]})

const szkice = new WeakMap<Tor, number[]>()

/** Odcinki kursu na mapę; null, dopóki któryś się liczy. Tam i z powrotem płynie się tą samą wodą, więc liczy się go raz. */
export function szkicWody(g: Game, t: Train, kolej: readonly Station[]): Noga[] | null {
  const type = statekType(statekKursu(g, t).type)
  const out: Noga[] = []
  for (const [i, z] of kolej.entries()) {
    const na = kolej[(i + 1) % kolej.length]!
    if (z === na) continue
    const tam = out.find(o => o.z === na && o.na === z)
    if (tam) {
      out.push({z, na, xy: tam.xy})
      continue
    }
    const trasa = trasaWodna(g, type, jakoPrzystan(z), jakoPrzystan(na))
    if (!trasa) return null
    const tor = trasa.droga?.tor
    let szkic = tor && szkice.get(tor)
    if (tor && !szkic) szkice.set(tor, (szkic = przerzedz(tor.punkty(), 0.7).flatMap(p => [Math.round(p.x), Math.round(p.y)])))
    out.push({z, na, xy: szkic ?? null})
  }
  return out
}
/** Kurs statku; powstaje dopiero wtedy, gdy ktoś go potrzebuje */
export function kursStatku(g: Game, s: Statek): Train {
  if (s.kurs) return s.kurs
  s.kurs = {
    id: g.world.newId(),
    name: s.name,
    owner: s.owner,
    layer: 'woda',
    cars: [{type: jakoPojazd(s.type)}],
    motion: {x: Math.floor(s.x), y: Math.floor(s.y), dirs: [], seg: 0, d: 0, v: 0, target: 0, acc: 1, brake: 1},
    groups: [],
    driver: null,
    throttle: 0,
    steer: 0,
    stops: [],
    next: 0,
    route: [],
    status: 'postoj',
    waitUntil: 0,
    earned: 0
  }
  g.world.promy.set(s.kurs.id, s)
  g.world.touch('statek', s)
  g.statkiChanged.add(s)
  return s.kurs
}

/** Przystań, przy której statek stoi, choćby bez kapitana */
export function przyPrzystani(g: Game, s: Statek): Station | null {
  const k = ruchOf(g).kursy.get(s.id)
  if (k) return g.world.stations.get(k.przy ?? -1) ?? null
  if (!afloat(s)) return null
  const type = statekType(s.type)
  let best: Station | null = null
  let near = CUMUJE
  for (const id of g.world.stationGrid.near(s.x, s.y, type.length / 2 + 2)) {
    const o = g.world.stations.get(id)!
    const far = o.layer === 'woda' ? farFromHull(type, s, o.x + 0.5, o.y + 0.5) : Infinity
    if (far >= near) continue
    best = o
    near = far
  }
  return best
}

// --- Kapitan ---

/** Kapitan bierze ster: statek przy pomoście staje przy nim jak należy, a z wody popłynie stamtąd, gdzie jest */
export function obejmij(g: Game, s: Statek): Kurs {
  // Kapitan trzyma się wody, więc poduszkowiec z plaży najpierw na nią zjeżdża
  naWode(g, s)
  const przy = przyPrzystani(g, s)
  const k = zapiszKurs(g, s, null)
  if (przy) holuj(g, k, jakoPrzystan(przy))
  // Zanim odbije, opuszcza rampę: ktoś może już czekać z autem
  if (przy && k.type.auta) s.kurs!.waitUntil = Math.max(s.kurs!.waitUntil, g.time + RAMPA_MS)
  s.kurs!.motion.v = 0
  status(g, s.kurs!, k.przy === null ? 'postoj' : 'stacja')
  return k
}

export function zejdzZeSteru(g: Game, s: Statek): void {
  const przy = przyPrzystani(g, s)
  wypiszKurs(g, s)
  s.kurs!.motion.v = 0
  status(g, s.kurs!, przy ? 'stacja' : 'postoj')
}

function status(g: Game, t: Train, now: TrainStatus): void {
  if (t.status === now) return
  t.status = now
  g.trainsChanged.add(t)
}

function dobil(g: Game, k: Kurs): void {
  const t = k.s.kurs!
  const s = g.world.stations.get(k.przy ?? -1)
  t.motion.v = 0
  tlumacz(g, t, null)
  if (!s) k.przy = null
  else if (s.id === t.stops[t.next]) dalej(t)
  status(g, t, s ? 'stacja' : 'postoj')
  t.waitUntil = g.time + (k.type.auta ? RAMPA_MS : POSTOJ_MS)
  przycumowal(g, k.s)
  dopilnuj(g, t)
  g.trainsChanged.add(t)
  g.world.touch('statek', k.s)
}

/** Pasażer z innego konta płaci armatorowi za rejs tak samo jak za pociąg; bez pieniędzy płynie na gapę */
function zaRejs(g: Game, k: Kurs, z: Station | undefined, d: Station): void {
  if (!z) return
  const owner = g.world.players.get(k.s.owner)
  const cena = Math.round(distance(z.x, z.y, d.x, d.y) * RIDE_FEE)
  if (!owner || !cena) return
  // Kto wysiadł z auta, żeby popatrzeć na wodę, ma bilet w cenie przeprawy
  const zAutem = zaAuta(g, k.s, z, d)
  for (const p of crewOn(g, k.s)) {
    if (p === owner || zAutem.has(p) || p.money < cena) continue
    g.earn(p, -cena, 'bilety')
    g.earn(owner, cena, 'bilety')
    g.track.pay(owner.id, 'bilety', cena)
    g.toast(p, msg('Bilet na prom: {ile:zl}', {ile: cena}))
  }
}

/** Następny rejs: sprawdza kurs, a gdy nie ma jak ruszyć, mówi dlaczego */
function odpraw(g: Game, t: Train, k: Kurs): void {
  const {stations} = g.world
  const stoi = (now: TrainStatus): void => {
    status(g, t, now)
    t.waitUntil = g.time + 4000
  }
  const przy = stations.get(k.przy ?? -1)
  if (!przy) k.przy = null
  if (!g.isActive(t.owner)) {
    naBocznicy(g, t)
    return stoi('bocznica')
  }
  przesiej(t, id => stations.has(id))
  let goal = stations.get(t.stops[(t.next %= Math.max(1, t.stops.length))] ?? -1)
  if (!goal || t.stops.length < 2) {
    dopilnuj(g, t, true)
    bezDrogi(g, t, undefined)
    return stoi('brak-trasy')
  }
  for (let left = t.stops.length - 2; left > 0 && omija(g, t, goal); left--) {
    dalej(t)
    goal = stations.get(t.stops[t.next]!)!
  }
  if (goal === przy) return dalej(t)
  const co = wyrusz(g, k, przy ? jakoPrzystan(przy) : null, jakoPrzystan(goal))
  if (typeof co === 'object') {
    dopilnuj(g, t, true)
    tlumacz(g, t, co)
    return stoi('brak-trasy')
  }
  if (co === 'dobil') {
    zaRejs(g, k, przy, goal)
    return dobil(g, k)
  }
  if (co !== 'plynie') {
    // W przystani czeka się na wolną wodę tak samo jak pociąg na zielone: drzwi są dalej otwarte
    if (co === 'czeka') tlumacz(g, t, dlaczegoStoi(g, k))
    t.waitUntil = g.time + (co === 'liczy' ? 150 : 600)
    return
  }
  t.motion.v = 1
  // Przy ruchliwej przystani syrena za każdym razem byłaby nie do zniesienia
  if (przy && g.random() < 0.35) g.out.chunk(chunkAt(k.s.x, k.s.y), 'efekt', {t: 'syrena', statek: k.s.id, x: k.s.x, y: k.s.y})
  // Kto po drodze czekał na boku, ten nadal płynie z tej samej przystani
  if (przy) skad.set(k, przy)
  tlumacz(g, t, null)
  status(g, t, 'jazda')
  g.world.touch('statek', k.s)
}
const skad = new WeakMap<Kurs, Station | undefined>()

/** Krótkiego postoju nikt nie musi tłumaczyć */
function dlaczegoStoi(g: Game, k: Kurs): Powod | null {
  if (k.stoi === null || g.time - k.stoi < CHWILA_MS) return null
  const tutaj = {x: Math.floor(k.s.x), y: Math.floor(k.s.y)}
  if (!k.rejs && rampaZajeta(g, k.s)) return {text: 'Czeka, aż auto zjedzie z rampy.', ...tutaj}
  if (k.most !== null) {
    const b = g.world.bridges.get(k.most)
    return {text: 'Czeka, aż most się podniesie.', ...(b ? {x: b.x, y: b.y} : tutaj)}
  }
  const drugi = g.world.statki.get(k.obcy ?? k.czekaNa ?? -1)
  if (!drugi) return k.reda === null ? null : {text: 'Czeka na redzie, aż zwolni się przystań.', ...tutaj}
  const at = {x: Math.floor(drugi.x), y: Math.floor(drugi.y)}
  if (k.obcy !== null) return {text: msg('Na trasie kotwiczy {drugi}. Zaraz zabierze go holownik.', {drugi: drugi.name}), ...at}
  const inny = ruchOf(g).kursy.get(drugi.id)
  if (inny && inny.przy !== null && inny.przy === k.cel)
    return {text: msg('Czeka na wolne miejsce: przy przystani stoi {drugi}.', {drugi: drugi.name}), ...at}
  if (k.reda !== null)
    return {text: msg('Tu nie ma gdzie się minąć, więc zszedł na bok i przepuszcza {drugi}.', {drugi: drugi.name}), ...at}
  return {text: msg('Czeka, aż przepłynie {drugi}.', {drugi: drugi.name}), ...at}
}

/** Co takt: ruch na wodzie, a potem ci, którzy mają odbić od brzegu */
export function stepPromy(g: Game): void {
  const {kursy} = ruchOf(g)
  stepRuch(g, k => {
    const d = g.world.stations.get(k.przy ?? -1)
    if (d) zaRejs(g, k, skad.get(k), d)
    dobil(g, k)
  })
  for (const s of g.world.promy.values()) {
    const t = s.kurs!
    t.motion.x = Math.floor(s.x)
    t.motion.y = Math.floor(s.y)
    if (t.driver?.kind !== 'maszynista') continue
    // Po starcie serwera kapitanowie wracają na mostek tam, gdzie zastała ich przerwa
    const k = kursy.get(s.id) ?? obejmij(g, s)
    if (!k.rejs) {
      if (g.time >= t.waitUntil || ponaglony(g, s)) odpraw(g, t, k)
    } else if ((g.tick + s.id) % 10 === 0) {
      const powod = dlaczegoStoi(g, k)
      tlumacz(g, t, powod)
      status(g, t, powod ? 'czerwone' : 'jazda')
    }
  }
}

// --- Dokąd można popłynąć ---

const domy = new WeakMap<Statek, {x: number; y: number; wersja: number; dom: Station | null}>()

/** Przystań, od której zaczyna się sieć tego statku; undefined = jeszcze się liczy */
function domSieci(g: Game, s: Statek): Station | null | undefined {
  const przy = przyPrzystani(g, s)
  if (przy) return przy
  const wersja = g.world.stationsVersion
  const known = domy.get(s)
  if (known?.wersja === wersja && distance(known.x, known.y, s.x, s.y) < 8) return known.dom
  const blisko = [...g.world.stationGrid.near(s.x, s.y, OKOLICA)]
    .map(id => g.world.stations.get(id)!)
    .filter(o => o.layer === 'woda')
    .sort((a, b) => dalekoOd(s, jakoPrzystan(a)) - dalekoOd(s, jakoPrzystan(b)))
    .slice(0, 4)
  let dom: Station | null = null
  const at = {x: Math.floor(s.x), y: Math.floor(s.y)}
  for (const o of blisko) {
    const jest = polaczone(g.world, o, at)
    if (jest === null) return undefined
    if (!jest) continue
    dom = o
    break
  }
  domy.set(s, {x: s.x, y: s.y, wersja, dom})
  return dom
}

/** Numer sieci w spisie pojazdów: kurs da się skopiować tylko na tej samej wodzie */
export function siecWodna(g: Game, t: Train): number {
  const dom = domSieci(g, statekKursu(g, t))
  return dom ? g.network.component('woda', dom.x, dom.y) : 0
}

/** Po tym poznaje się, że dla tego statku przybyło albo ubyło przystani */
export function stampWody(g: Game, t: Train): string {
  const dom = domSieci(g, statekKursu(g, t))
  return dom ? g.network.stamp('woda', dom.x, dom.y, null) : 'nigdzie'
}

/** Przystanie, do których ten statek dopłynie i przy których się zmieści, od najbliższej; null = jeszcze się liczy */
export function przystanieDla(g: Game, t: Train): Station[] | null {
  const s = statekKursu(g, t)
  const dom = domSieci(g, s)
  if (!dom) return dom === null ? [] : null
  const home = g.network.component('woda', dom.x, dom.y)
  const type = statekType(s.type)
  const wodne = [...g.world.stations.values()].filter(o => o.layer === 'woda')
  // Ujemny numer ma przystań, której sieć dopiero szuka sąsiadów
  if (wodne.some(o => g.network.component('woda', o.x, o.y) < 0 && distance(o.x, o.y, dom.x, dom.y) < NAJDALEJ)) return null
  return wodne
    .filter(o => g.network.component('woda', o.x, o.y) === home && zmiesci(g, type, o))
    .sort((a, b) => distance(a.x, a.y, s.x, s.y) - distance(b.x, b.y, s.x, s.y))
}

export const zmiesci = (g: Game, type: StatekType, o: Station): boolean =>
  miejsceDla(ruchOf(g).view, type, jakoPrzystan(o), dziobem(type)) !== null
export const czemuNieZmiesci = (g: Game, type: StatekType, o: Station): Msg =>
  czemuNieStanieW(ruchOf(g).view, type, jakoPrzystan(o), o.name)

/** Czy stąd, gdzie jest, statek ma wodną drogę do przystani; null = jeszcze się liczy. Czy się przy niej zmieści, mówi `zmiesci`. */
export function doplynie(g: Game, s: Statek, o: Station): boolean | null {
  const dom = domSieci(g, s)
  if (!dom) return dom === null ? false : null
  if (dom === o) return true
  const [stad, tam] = [g.network.component('woda', dom.x, dom.y), g.network.component('woda', o.x, o.y)]
  // Ujemny numer ma przystań, której sieć dopiero szuka sąsiadów
  return stad === tam || (stad < 0 || tam < 0 ? null : false)
}

/** Od której przystani zacznie: płynący od tej, do której płynie, a stojący od pierwszej innej niż ta pod burtą */
export function pierwszaPrzystan(g: Game, t: Train, stops: readonly Station[]): number {
  const s = statekKursu(g, t)
  const k = ruchOf(g).kursy.get(s.id)
  const plynie = k?.rejs ? stops.findIndex(o => o.id === k.cel) : -1
  if (plynie >= 0) return plynie
  const przy = przyPrzystani(g, s)
  return Math.max(
    0,
    stops.findIndex(o => o !== przy)
  )
}

/** Sprawdza po kolei wszystkie odcinki kursu. Trasy zostają w pamięci, więc następne pytanie rusza dalej. */
export function probaRejsu(
  g: Game,
  t: Train,
  stops: readonly Station[],
  tryb: Tryb,
  first: number,
  until: number
): {fault: Fault | null; done: boolean} {
  const type = statekType(statekKursu(g, t).type)
  const kolej = obieg(stops.length, tryb).map(i => stops[i]!)
  const przy = przyPrzystani(g, statekKursu(g, t))
  const pary: [Station, Station, boolean][] = kolej.map((a, i) => [a, kolej[(i + 1) % kolej.length]!, i === stops.length - 1])
  if (przy && stops.length && !stops.includes(przy)) pary.unshift([przy, stops[first]!, false])
  for (const [a, b, closing] of pary) {
    if (a === b) continue
    let wynik = trasaWodna(g, type, jakoPrzystan(a), jakoPrzystan(b))
    while (!wynik) {
      if (performance.now() > until) return {fault: null, done: false}
      liczTrasy(g, until)
      wynik = trasaWodna(g, type, jakoPrzystan(a), jakoPrzystan(b))
    }
    if (wynik.droga) continue
    const {text, x, y} = wynik.brak
    return {fault: {text, at: {x: Math.floor(x), y: Math.floor(y)}, closing, do: b}, done: true}
  }
  return {fault: null, done: true}
}

export function zasiegPromu(g: Game, t: Train, stops: readonly Station[], tryb: Tryb, name: string): Zbadane {
  const liczy: Reach = {stops: [], why: null, pending: true}
  const s = statekKursu(g, t)
  const all = przystanieDla(g, t)
  if (!all) return liczy
  const {fault, done} = probaRejsu(g, t, stops, tryb, pierwszaPrzystan(g, t, stops), performance.now() + PATIENCE)
  if (!done) return liczy
  if (fault && !fault.closing) return {stops: [], why: {text: fault.text, ...fault.at}, zly: fault.do}
  const last = stops.at(-1)
  const od = last ?? {x: Math.floor(s.x), y: Math.floor(s.y)}
  const type = statekType(s.type)
  const far = (o: Station): number =>
    (last && ruchOf(g).pary.has(`${type.id} ${Math.min(last.id, o.id)} ${Math.max(last.id, o.id)}`)
      ? trasaWodna(g, type, jakoPrzystan(last), jakoPrzystan(o))?.droga?.tor.dlugosc
      : undefined) ?? distance(od.x, od.y, o.x, o.y)
  const inne = all.filter(o => o !== last && (!name || fold(o.name).includes(name)))
  const out = inne
    .map(o => opisStacji(g, t, o, od, far(o)))
    .sort((a, b) => a.far - b.far)
    .slice(0, name ? PASUJACYCH : NAJBLIZEJ)
  if (name) return {stops: out, why: null}
  if (out.length < (last ? 1 : 2)) return {stops: out, why: czemuNigdzie(g, s, all)}
  return {
    stops: out,
    why: fault && stops.length > 1 ? {text: fault.text, ...fault.at} : null,
    ...(inne.length > out.length && {more: true as const})
  }
}

/** Co zbudować, żeby było dokąd pływać */
function czemuNigdzie(g: Game, s: Statek, all: readonly Station[]): Reach['why'] {
  const at = {x: Math.floor(s.x), y: Math.floor(s.y)}
  const type = statekType(s.type)
  const ciasna = [...g.world.stationGrid.near(s.x, s.y, OKOLICA)]
    .map(id => g.world.stations.get(id)!)
    .find(o => o.layer === 'woda' && !zmiesci(g, type, o))
  const [jedna] = all
  const text: Msg = ciasna
    ? czemuNieZmiesci(g, type, ciasna)
    : jedna
      ? msg('Nad tą wodą jest tylko przystań {stacja}. Postaw drugą i będzie dokąd pływać.', {stacja: jedna.name})
      : 'Nad tą wodą nie ma żadnej przystani. Postaw dwie i będzie dokąd pływać.'
  const gdzie = ciasna ?? jedna
  return {text, ...(gdzie ? {x: gdzie.x, y: gdzie.y} : at)}
}

/**
 * Które przystanie ze sobą sąsiadują. Na wodzie każda widzi każdą, więc liczą się tylko te pary, między którymi żadna trzecia
 * nie leży bliżej obu: tak samo pływałby ktoś, kto zawija po drodze.
 */
export function mapaWody(stacje: readonly Station[]): Odcinek[] {
  const far = (a: Station, b: Station): number => distance(a.x, a.y, b.x, b.y)
  // Kto płynie dalej wzdłuż brzegu, nie zawraca, a kto odpływa w stronę, z której przypłynął, musi się obrócić
  const strona = (a: Station, b: Station): 0 | 1 => ((b.x - a.x) * DX[a.axis] + (b.y - a.y) * DY[a.axis] >= 0 ? 0 : 1)
  const out: Odcinek[] = []
  for (const [i, a] of stacje.entries())
    for (let j = i + 1; j < stacje.length; j++) {
      const b = stacje[j]!
      const d = far(a, b)
      if (stacje.some(c => c !== a && c !== b && Math.max(far(a, c), far(b, c)) < d)) continue
      out.push({a: i, b: j, zA: strona(a, b), zB: strona(b, a), tam: d * 1.15, nazad: d * 1.15})
    }
  return out
}

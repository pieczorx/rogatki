import {BOARD_RATE, DRIVER_SHARE, fare, STATION_SHARE, TRAVEL_RATE, XP_PER_PASSENGER} from '../../shared/balance.ts'
import {NAJDALSZY_POSTOJ, stajeDo, stopTypeOf} from '../../shared/catalog/przystanki.ts'
import {type Cecha, mnoznikBiletu, PRZY_KOLEI} from '../../shared/cechy.ts'
import {hourAt, yearAt} from '../../shared/climate.ts'
import {chunkAt, clamp, distance} from '../../shared/geo.ts'
import {chetnych, MARUDERZY, ROZCHODZA_S, tylkoTowar} from '../../shared/kolejka.ts'
import {keenness, MAYOR_FEE} from '../../shared/miasta.ts'
import {WANDERLUST} from '../../shared/seasons.ts'
import {TOURIST_FARE} from '../../shared/semafory.ts'
import {skutek} from '../../shared/skutki.ts'
import {ruszyl, stanal, turysciNaMiejscu, wysiedli} from '../cele/linie.ts'
import {guestsArrived, trainStopped} from '../do/orders.ts'
import type {Game} from '../game.ts'
import type {Station, Town, Train} from '../types.ts'
import {bonus, eventNow} from './events.ts'
import {exchangeCargo, nowyPobyt} from './ladunki.ts'
import {type Area, areaOf, pullOf, sourceOf} from './okolica.ts'
import {
  dochodzi,
  dodatek,
  idaTu,
  peronyOf,
  postaw,
  przedNim,
  przesiadka,
  stronaCelu,
  stronaKolejki,
  stronaPojazdu,
  uczStrony,
  utarg
} from './perony.ts'
import {przyPrzystani, statekKursu} from './promy.ts'
import {dalPunkty} from './punkty.ts'
import {odjechal, przyjechal} from './rozklad.ts'
import {odjazdZSekretem, przyjazdZSekretem} from './sekrety-ruch.ts'
import {effectOf} from './skutki.ts'
import {welcomeArrivals} from './towns.ts'
import {nadzor} from './ziemia.ts'
import {specOf, tilesUnder} from './trains.ts'
import {przystanekAutobusu} from './autobusy.ts'
import {sightseers, wanderlust, wonders} from './turysci.ts'
import {wymienWozy} from './wozy.ts'

/** Stacja, przy której stoi pociąg: ta, od której dzieli go najmniej pól */
export function stationOf(g: Game, t: Train): Station | null {
  if (t.layer === 'woda') return przyPrzystani(g, statekKursu(g, t))
  if (t.layer === 'bus') return przystanekAutobusu(g, t)
  let best: Station | null = null
  let bestDistance = Infinity
  const tiles = tilesUnder(t)
  const head = tiles[0]!
  for (const id of g.world.stationGrid.near(head.x, head.y, specOf(t).length + NAJDALSZY_POSTOJ)) {
    const s = g.world.stations.get(id)!
    if (s.layer !== t.layer) continue
    const reach = stajeDo(stopTypeOf(s))
    for (const p of tiles) {
      const d = Math.max(Math.abs(p.x - s.x), Math.abs(p.y - s.y))
      if (d <= reach && d < bestDistance) {
        best = s
        bestDistance = d
      }
    }
  }
  return best
}

/** Dokąd niedawno ktoś stąd dojechał. Tam chce więcej ludzi, więc peronu nie zapychają cele, do których nic nie jeździ. */
const served = new WeakMap<Station, Map<number, number>>()
const SERVED_MS = 10 * 60_000
const HABIT = 5
const habit = (g: Game, s: Station, to: number): number => (g.time - (served.get(s)?.get(to) ?? -Infinity) < SERVED_MS ? HABIT : 1)

/** Tyle różnych kierunków mieści tablica odjazdów po jednej stronie, i tylu celom przygląda się naraz jedna stacja */
const BOARD = 12
const LOOK = 120
/** Tyle stacji obsługuje jedna sekunda; w większym świecie każda czeka na swoją kolej i nadrabia za cały ten czas */
const TURN = 400
/** Tyle stacji ogląda naraz jeden takt; gdy jest ich więcej, rozkładają się na całą sekundę */
const NA_TAKT = 40

/** Ile wart jest wyjazd z tej stacji: po tym ludzie, którzy mają pod domem i pociąg, i tramwaj, wybierają peron */
const worth = new WeakMap<Station, {total: number; until: number}>()
const WORTH_MS = 20_000
/** Zero, gdy nic stamtąd nie jeździ albo peron od dawna pęka w szwach */
function worthOf(g: Game, id: number): number {
  const s = g.world.stations.get(id)
  const known = s && worth.get(s)
  return known && known.until > g.time ? known.total : 0
}

interface Node {
  s: Station
  area: Area
  pull: number
  wonder: number
}

/** Przystanki według sieci, do której należą */
type Sieci = Map<string, Node[]>
interface Spis {
  /** Na ile taktów rozkłada się jedna sekunda i co ile sekund przystanek ma swoją kolej */
  raty: number
  tury: number
  gotowe: Sieci
  /** Układa się po trochu i zastępuje gotowe, gdy są w nim już wszystkie przystanki */
  nowe: Sieci
}
const spisy = new WeakMap<Game, Spis>()

/** Przesiadający się nie są stąd, więc nie liczą się do tych, których wystawia okolica. Po restarcie są już zwykłymi czekającymi. */
const przesiada = new WeakMap<Station, number>()

/** Ilu czeka ze zwykłej okolicy: bez przesiadających się i bez gości ze zleceń, którzy mają numer miejscowości */
function tutejsi(g: Game, s: Station): number {
  let n = 0
  for (const [to, ile] of Object.entries(s.waiting)) if (!g.world.towns.has(Number(to))) n += ile
  return Math.max(0, n - (przesiada.get(s) ?? 0))
}

/** Ilu najwyżej wystawi ta okolica; to samo pokazuje panel przystanku */
export const najwyzej = (g: Game, s: Station): number => chetnych(stopTypeOf(s), areaOf(g, s), wonders(g, s))

/** Kolejka większa niż okolica, na przykład ze starego zapisu albo po wyburzeniu bloku, topnieje po trochu, a nie znika */
function rozejdz(g: Game, s: Station): void {
  const stoi = tutejsi(g, s)
  if (stoi <= MARUDERZY) return
  const nadmiar = stoi - najwyzej(g, s) - MARUDERZY
  if (nadmiar <= 0) return
  let n = Math.floor(nadmiar * (1 - 0.5 ** (1 / ROZCHODZA_S)) + g.random())
  if (!n) return
  // Rezygnują ci z najdłuższych kolejek, bo do nich i tak nie wszyscy by wsiedli
  for (const [to, ile] of Object.entries(s.waiting).toSorted((a, b) => b[1] - a[1])) {
    if (g.world.towns.has(Number(to))) continue
    const out = Math.min(n, Math.ceil(ile / 2))
    if (out === ile) delete s.waiting[to]
    else s.waiting[to] = ile - out
    if (!(n -= out)) break
  }
  g.stationsChanged.add(s)
  g.world.touch('stacja', s)
}

/** Co sekundę: ludzie wychodzą na przystanki. Każdy jest z okolicy swojego i chce do okolicy innego, z którym łączy go tor. */
export function spawnPassengers(g: Game, rata: number): void {
  let spis = spisy.get(g)
  if (rata === 0) {
    const n = g.world.stations.size
    const raty = clamp(Math.ceil(n / NA_TAKT), 1, 10)
    spisy.set(g, (spis = {raty, tury: Math.ceil(n / TURN), gotowe: spis?.gotowe ?? new Map(), nowe: new Map()}))
  }
  if (!spis || rata >= spis.raty) return
  const {raty, tury} = spis
  for (const s of g.world.stations.values()) {
    if (s.id % raty !== rata) continue
    rozejdz(g, s)
    dopisz(g, spis.nowe, s)
  }
  if (rata === raty - 1) spis.gotowe = spis.nowe
  const teraz = rata + raty * (Math.floor(g.tick / 10) % tury)
  for (const net of spis.gotowe.values()) {
    if (net.length < 2) continue
    for (const node of net) if (node.s.id % (raty * tury) === teraz && g.world.stations.has(node.s.id)) crowd(g, node, net, tury)
  }
}

function dopisz(g: Game, sieci: Sieci, s: Station): void {
  // Na rampę nikt nie przychodzi i nikt nie chce tam jechać
  if (tylkoTowar(stopTypeOf(s))) return
  const area = areaOf(g, s)
  const wonder = wonders(g, s)
  let pull = pullOf(area)
  // Na festyn chce każdy, choćby miał tam trzy przesiadki
  if (pull && s.town !== null && s.town === eventNow(g, 'festyn')?.town) pull = pull * 4 + 60
  // Na peron bez domów w okolicy też ktoś przyjdzie, jeśli obok się przesiada
  if (!pull && !wonder && !idaTu(s)) return
  const key = `${s.layer}${g.network.component(s.layer, s.x, s.y)}`
  const node = {s, area, pull, wonder}
  const net = sieci.get(key)
  if (net) net.push(node)
  else sieci.set(key, [node])
}

function crowd(g: Game, {s, area, wonder}: Node, net: readonly Node[], dt: number): void {
  const kind = stopTypeOf(s)
  const perony = peronyOf(g, s)
  const free = perony.map(() => kind.room)
  const goals = perony.map(() => 0)
  for (const [to, n] of Object.entries(s.waiting)) {
    const strona = stronaKolejki(s, Number(to), perony)
    free[strona]! -= n
    goals[strona]!++
  }
  if (free.every(n => n <= 0)) return
  const full = goals.some(n => n >= BOARD)
  const targets: number[] = []
  const weights: number[] = []
  let total = 0
  /** Ilu wybrałoby się w drogę, gdyby nikt nie mógł dojść pieszo */
  let wish = 0
  const step = Math.ceil(net.length / LOOK)
  for (let i = step > 1 ? Math.floor(g.random() * step) : 0; i < net.length; i += step) {
    const to = net[i]!
    if (to.s === s || !g.world.stations.has(to.s.id)) continue
    const far = distance(s.x, s.y, to.s.x, to.s.y)
    const keen = keenness(far, s.layer)
    const add = (key: number, wanted: number): void => {
      wish += wanted
      if (full && !(key in s.waiting) && goals[stronaCelu(g, s, key, perony)]! >= BOARD) return
      targets.push(key)
      weights.push(wanted * keen * habit(g, s, key))
      total += wanted * keen * step
    }
    // Pod cudem świata stoją ci, którzy już go widzieli i chcą do domu, najlepiej daleko
    if (to.pull) add(to.s.id, (to.pull / (1 + far / 250)) * (wonder ? wanderlust(far) : 1))
    if (to.wonder && !wonder) add(sightseers(to.s), to.wonder * 2.5 * wanderlust(far))
  }
  worth.set(s, {total, until: g.time + dt * 1000 + WORTH_MS})
  const sum = weights.reduce((a, b) => a + b, 0)
  if (!sum) return
  // Kto ma pod domem i stację, i przystanek, idzie na jeden z nich, a nie na oba naraz
  const wszyscy = sourceOf(area)
  let gdzieIndziej = 0
  for (const [id, many] of area.shared) {
    const there = worthOf(g, id)
    if (there) gdzieIndziej += (many * there) / (total + there)
  }
  const source = wszyscy * (1 + (kind.perk?.przyciaga ?? 0)) - gdzieIndziej
  // Kurort na końcu linii sam wyciąga ludzi z domów, a za róg mało komu chce się czekać na pociąg
  const lure = Math.min(3, 1 + total / 120) * Math.min(1, total / (wish * step))
  // W zamieć z domu wychodzą tylko ci, którzy muszą
  const sky = WANDERLUST[yearAt(g.time).season] * skutek('turysci', g.world.biome(s.x, s.y), g.time)
  const mood = kind.perk?.dach ? Math.max(1, sky) : sky
  const chce = (((source * TRAVEL_RATE * lure + wonder) * mood) / 60) * dt
  // Z domów wychodzi najwyżej tylu, ilu ich tam jest, a przesiadający się przyjechali skądinąd i mają własny rachunek
  const zostalo = chetnych(kind, area, wonder, wszyscy && 1 - gdzieIndziej / wszyscy) - tutejsi(g, s)
  const obcy = Math.floor(dochodzi(s) + g.random())
  let n = Math.min(Math.floor(chce + g.random()), Math.max(0, zostalo)) + obcy
  if (!n) return
  let przyszlo = 0
  for (let i = 0; i < 3 && n > 0; i++) {
    let roll = g.random() * sum
    let at = 0
    while (at < targets.length - 1 && (roll -= weights[at]!) > 0) at++
    const part = i === 2 ? n : Math.ceil(n / 2)
    n -= part
    const to = targets[at]!
    const strona = stronaCelu(g, s, to, perony)
    // Na pełny peron nikt się już nie wciśnie, choćby po drugiej stronie torów było pusto
    const come = Math.min(part, free[strona]!)
    if (come <= 0) continue
    if (strona && !(to in s.waiting)) postaw(s, to, strona)
    s.waiting[to] = (s.waiting[to] ?? 0) + come
    free[strona]! -= come
    przyszlo += come
  }
  if (obcy) przesiada.set(s, (przesiada.get(s) ?? 0) + Math.min(obcy, przyszlo))
  g.stationsChanged.add(s)
  g.world.touch('stacja', s)
}

interface Stop {
  station: Station
  /** Po której stronie przystanku stoi */
  strona: 0 | 1
  earned: number
  people: number
}
const stopping = new WeakMap<Train, Stop>()

/** Zarobek z kursu dla właściciela pociągu, po udziałach maszynisty i stacji */
export function payOut(g: Game, t: Train, s: Station, gross: number, co: 'bilety' | 'towary' = 'bilety'): number {
  const owner = g.world.players.get(t.owner)
  if (!owner) return 0
  let net = gross * bonus(g, owner.id, s.town, specOf(t).lead.traction === 'para')
  if (t.driver?.kind === 'maszynista') net *= 1 - DRIVER_SHARE * (1 - effectOf(g, 'maszynisci', s.x + 0.5, s.y + 0.5, t.owner))
  // Bez nadzoru większość jedzie na gapę
  net *= nadzor(g, owner)
  const host = s.owner === t.owner ? undefined : g.world.players.get(s.owner)
  if (host) {
    g.earn(host, net * STATION_SHARE * nadzor(g, host), 'oplaty')
    net *= 1 - STATION_SHARE
  }
  net = Math.round(net)
  g.earn(owner, net, co)
  g.bump(owner, 'zarobek', net)
  t.earned += net
  return net
}

/** Gmina oddaje burmistrzowi część każdego biletu do jego miejscowości */
function payMayor(g: Game, town: Town, gross: number): void {
  const mayor = town.owner === null ? undefined : g.world.players.get(town.owner)
  if (!mayor) return
  const before = Math.floor(town.fees ?? 0)
  town.fees = (town.fees ?? 0) + gross * MAYOR_FEE * nadzor(g, mayor)
  const whole = Math.floor(town.fees) - before
  if (whole) g.earn(mayor, whole, 'oplaty')
  g.world.touch('miasto', town)
}

/** Celu nie ma już na mapie: przystanek zburzono, a miejscowość, do której ktoś jechał, znikła */
const isLost = (g: Game, to: number): boolean => !g.world.stations.has(Math.abs(to)) && (to < 0 || !g.world.towns.has(to))

/** Wsiadanie i wysiadanie na postoju, po trochu, żeby było je widać */
export function exchange(g: Game, t: Train, dt: number): void {
  if (t.motion.v > 0 || !t.driver || t.status === 'zderzenie') {
    finish(g, t)
    return
  }
  if (t.status !== 'stacja') return
  let stop = stopping.get(t)
  if (!stop) {
    const station = stationOf(g, t)
    if (!station) return
    const strona = stronaPojazdu(t, station, peronyOf(g, station)[1])
    stop = {station, strona, earned: 0, people: 0}
    if (t.driver.kind === 'maszynista') uczStrony(g, t, station, strona)
    stopping.set(t, stop)
    nowyPobyt(g, t, station)
    przyjechal(g, t, station, strona)
    stanal(g, t, station)
    trainStopped(g, t, station)
    przyjazdZSekretem(g, t, station)
  }
  const s = stop.station
  if (!g.world.stations.has(s.id)) {
    stopping.delete(t)
    return
  }
  const spec = specOf(t)
  let doors = Math.ceil(spec.doors * BOARD_RATE * dt)
  let moved = 0

  // Rampa jest dla towaru: ludzie jadą dalej, do przystanku z peronem
  const peron = !tylkoTowar(stopTypeOf(s))
  for (const group of peron ? t.groups : []) {
    const tourist = group.to < 0
    // Kto jechał do stacji, którą w międzyczasie zburzono, wysiada, gdzie popadnie. Numer miejscowości mają goście ze zleceń.
    const lost = isLost(g, group.to)
    if ((group.to !== s.id && group.to !== s.town && group.to !== sightseers(s) && !lost) || doors <= 0) continue
    const n = Math.min(group.count, doors)
    const from = g.world.stations.get(group.from)
    const far = from ? distance(from.x, from.y, s.x, s.y) : 10
    const holiday = !lost && (tourist || (from !== undefined && wonders(g, from) > 0))
    const extra = spec.lead.cechy ? mnoznik(g, spec.lead.cechy, from ?? s, s, far, holiday) : 1
    const razy = (1 + (from ? dodatek(from, 'bilet') : 0)) * extra
    const gross = lost ? 0 : fare(far, spec.comfort) * n * (holiday ? TOURIST_FARE : 1) * razy
    if (gross) stop.earned += payOut(g, t, s, gross)
    if (!lost) przesiadka(g, s, n)
    if (from && !lost) served.set(from, (served.get(from) ?? new Map<number, number>()).set(group.to, g.time))
    group.count -= n
    doors -= n
    moved += n
    stop.people += n
    wysiedli(s)
    const owner = g.world.players.get(t.owner)
    if (owner) {
      g.experience(owner, n * XP_PER_PASSENGER, 'pasazerowie')
      dalPunkty(g, t)
      g.bump(owner, 'pasazerowie', n)
      if (tourist && !lost) turysciNaMiejscu(g, owner, s, n)
      if (!tourist && s.town !== null) guestsArrived(g, owner, s.town, n)
    }
    const town = g.world.towns.get(s.town ?? -1)
    if (!town || lost) continue
    payMayor(g, town, gross)
    // Kto przejechał dwie ulice, nikogo miejscowości nie przysporzył
    if (!tourist && from?.town !== town.id) welcomeArrivals(g, town, n)
  }
  if (moved) t.groups = t.groups.filter(group => group.count > 0)

  if (!moved && peron) {
    report(g, t, stop)
    let free = spec.seats - t.groups.reduce((sum, group) => sum + group.count, 0)
    const route = t.driver.kind === 'maszynista' ? new Set(t.stops.flatMap(id => [id, g.world.stations.get(id)?.town, -id])) : null
    const perony = peronyOf(g, s)
    const far = (to: number): boolean => stronaKolejki(s, to, perony) !== stop.strona
    // Z drugiej strony peronu przechodzi się do maszynisty, gdy zawiezie prosto na miejsce. Inaczej lepiej poczekać na kurs w swoją stronę.
    const prosto = route && perony.length > 1 ? new Set(przedNim(t, s).flatMap(id => [id, g.world.stations.get(id)?.town, -id])) : null
    const queue = Object.entries(s.waiting)
      .map(([to, n]) => ({to: Number(to), n, far: far(Number(to))}))
      .filter(q => !route || (route.has(q.to) && (!q.far || prosto?.has(q.to))))
      .sort((a, b) => Number(a.far) - Number(b.far) || b.n - a.n)
    for (const {to, n} of queue) {
      const take = Math.min(n, free, doors)
      if (take <= 0) break
      const same = t.groups.find(group => group.from === s.id && group.to === to)
      if (same) same.count += take
      else t.groups.push({from: s.id, to, count: take})
      if (n === take) delete s.waiting[to]
      else s.waiting[to] = n - take
      free -= take
      doors -= take
      moved += take
    }
    if (moved) {
      g.stationsChanged.add(s)
      // W jednej kolejce stoją i tutejsi, i przesiadający się, więc ubywa jednych i drugich po równo
      const obcy = przesiada.get(s)
      const zostalo = Object.values(s.waiting).reduce((a, b) => a + b, 0)
      if (obcy) przesiada.set(s, (obcy * zostalo) / (zostalo + moved))
    }
  }

  if (moved) utarg(g, s, moved)
  const cargo = exchangeCargo(g, t, s, dt)
  const wozy = t.layer === 'woda' ? wymienWozy(g, t, s, dt) : null
  stop.earned += cargo.earned + (wozy?.earned ?? 0)
  if (cargo.czeka && t.driver.kind === 'maszynista') t.waitUntil = Math.max(t.waitUntil, g.time + 900)
  if (!moved && !cargo.moved && !wozy?.moved) {
    finish(g, t)
    return
  }
  // Maszynista czeka, aż wszyscy wsiądą
  if (t.driver.kind === 'maszynista') t.waitUntil = Math.max(t.waitUntil, g.time + 900)
  g.trainsChanged.add(t)
  g.world.touch('pociag', t)
  s.served = (s.served ?? 0) + moved
  g.world.touch('stacja', s)
}

/** Co do biletu dokładają dodatki autobusu */
function mnoznik(g: Game, cechy: readonly Cecha[], from: Station, s: Station, far: number, turysta: boolean): number {
  const przyKolei = ({x, y}: Station): boolean => {
    for (const id of g.world.stationGrid.near(x, y, PRZY_KOLEI)) {
      const o = g.world.stations.get(id)!
      if (o.layer === 'rail' && distance(o.x, o.y, x, y) <= PRZY_KOLEI) return true
    }
    return false
  }
  return mnoznikBiletu(cechy, {hour: hourAt(g.time), far, turysta, kolej: cechy.includes('zastepczy') && (przyKolei(from) || przyKolei(s))})
}

function finish(g: Game, t: Train): void {
  const stop = stopping.get(t)
  if (!stop) return
  if (t.motion.v > 0 || !t.driver) stopping.delete(t)
  if (t.motion.v > 0) {
    odjechal(g, t, stop.station)
    odjazdZSekretem(g, t, stop.station)
    ruszyl(g, t)
  }
  report(g, t, stop)
}

/** Jeden napis z zarobkiem, gdy wszyscy wysiądą, zamiast kilkunastu małych */
function report(g: Game, t: Train, stop: Stop): void {
  if (!stop.earned) return
  const {x, y} = stop.station
  g.out.chunk(chunkAt(x, y), 'efekt', {t: 'zarobek', x, y, amount: stop.earned, people: stop.people, player: t.owner})
  stop.earned = 0
  stop.people = 0
}

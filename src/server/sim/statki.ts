import {gotowy} from '../../shared/budowy.ts'
import {buildingType} from '../../shared/catalog/buildings.ts'
import {statekType, type StatekType} from '../../shared/catalog/statki.ts'
import {yearAt} from '../../shared/climate.ts'
import {chunkAt, clamp, distance, inWorld, type Point} from '../../shared/geo.ts'
import {msg} from '../../shared/i18n/tlumacz.ts'
import {farFrom, marginFor} from '../../shared/jazda.ts'
import {dosun, type NaPokladzie, wSwiecie, zeSwiata} from '../../shared/poklady.ts'
import {planksAt} from '../../shared/pomosty.ts'
import {WANDERLUST} from '../../shared/seasons.ts'
import {skutek} from '../../shared/skutki.ts'
import {windAt} from '../../shared/wiatr.ts'
import {plotAt} from '../../shared/ziemia.ts'
import {
  BREAKS,
  breaksIce,
  burnOf,
  farFromHull,
  gangway,
  HARBOUR,
  heavy,
  hullGap,
  hullOf,
  isPort,
  mayMove,
  naLadzie,
  reefAt,
  offWind,
  plywaNa,
  type Pose,
  RAIL_REACH,
  refuelCost,
  seaAt,
  type SeaView,
  SHORT_TRIP,
  SINK_MS,
  topAt,
  touches,
  tripFare
} from '../../shared/zegluga.ts'
import {LAG} from '../../shared/zwodzone.ts'
import {tellLater} from '../do/ziemia.ts'
import type {Game} from '../game.ts'
import type {Building, Player, Station, Statek} from '../types.ts'
import type {World} from '../world.ts'
import {zaTankowanie} from './auta.ts'
import {nalej, SUCHO} from './paliwo.ts'
import {oddajAuta, podniesRampe, przewiez} from './poklad.ts'
import {wypiszKurs} from './ruchwodny.ts'
import {shore} from './seasons.ts'
import {pytaniaOf} from './torwodny.ts'
import {nearestTile} from './trasa.ts'
import {homeOf} from './wypadki.ts'

/** Statek w rękach gracza: ile wolno mu przepłynąć i jak szybko naprawdę płynie */
interface Helm {
  player: Player
  at: number
  stride: number
  most: number
  pace: number
  gone: number
  measured: number
  told: number
}

interface Pump {
  statek: Statek
  stand: Building
  /** Ułamki złotówek, które jeszcze się nie uzbierały */
  owed: number
  share: number
  paid: number
}

interface Pool {
  n: number
  at: number
}

/** Ktoś napiera na statek na kotwicy: od kiedy i gdzie ten wtedy stał */
interface Jam {
  since: number
  x: number
  y: number
  last: number
  /** Kiedy właściciel ostatnio słyszał o holowniku */
  told: number
}

export interface Armada {
  crew: Map<number, Set<Player>>
  helms: Map<number, Helm>
  owned: Map<number, Set<Statek>>
  hauls: Set<Statek>
  sinking: Set<Statek>
  pumps: Map<number, Pump>
  /** `rodzaj|nabrzeże` -> ilu ludzi albo ile towaru czeka; po restarcie nabrzeża są znowu pełne */
  pools: Map<string, Pool>
  jams: Map<number, Jam>
  /** Statki, które prowadzi kapitan z kursem */
  zKapitanem: Set<number>
  /** Poduszkowce zostawione na plaży: gdy ktoś coś tam zbuduje, holownik spycha je na wodę */
  naPlazy: Set<Statek>
  view: SeaView
}

const seaOf = (w: World): SeaView => ({
  kind: (x, y) => w.kind(x, y),
  road: (x, y) => w.road(x, y),
  rail: (x, y) => w.rail(x, y),
  tram: (x, y) => w.tram(x, y),
  wiadukt: (x, y) => w.wiadukt(x, y),
  blocked: (x, y) => w.blocked(x, y),
  bridgeInfo: (x, y) => w.bridgeInfo(x, y),
  biome: (x, y) => w.biome(x, y),
  pier: (x, y) => planksAt(w, x + 0.5, y + 0.5),
  floor: (px, py) => w.gen.height(px, py),
  swiatlo: (px, py) => w.wSwietle(px, py),
  broken: (px, py) =>
    [...w.statekGrid.near(px, py, BREAKS + 1)].some(id => {
      const s = w.statki.get(id)!
      return afloat(s) && breaksIce(statekType(s.type)) && Math.hypot(s.x - px, s.y - py) < BREAKS + 1
    }),
  spis: w.spis,
  dno: pytaniaOf(w).view,
  // Sternik widzi przęsło w górze o ułamek sekundy wcześniej, niż dowie się o nim serwer
  get now() {
    return (w.now ?? 0) + LAG
  }
})

const armadas = new WeakMap<Game, Armada>()

export function armadaOf(g: Game): Armada {
  let a = armadas.get(g)
  if (a) return a
  a = {
    crew: new Map(),
    helms: new Map(),
    owned: new Map(),
    hauls: new Set(),
    sinking: new Set(),
    pumps: new Map(),
    pools: new Map(),
    jams: new Map(),
    zKapitanem: new Set(),
    naPlazy: new Set(),
    view: seaOf(g.world)
  }
  armadas.set(g, a)
  for (const s of g.world.statki.values()) {
    ownStatek(a, s)
    if (s.hauled) a.hauls.add(s)
    if (naLadzie(a.view, statekType(s.type), s)) a.naPlazy.add(s)
    // Serwer zgasł, gdy orkiestra jeszcze grała: statek dotonie teraz
    if (s.sunk !== undefined && (s.guests || s.cargo || s.sunk + SINK_MS > g.time)) a.sinking.add(s)
  }
  return a
}

export function ownStatek(a: Armada, s: Statek): void {
  const set = a.owned.get(s.owner)
  if (set) set.add(s)
  else a.owned.set(s.owner, new Set([s]))
}

export const showStatek = (g: Game, s: Statek): void => g.out.chunk(chunkAt(s.x, s.y), 'statki', [g.statekInfo(s)])

/** Przestawia statek razem ze wszystkim, co na nim stoi; w starym kawałku też muszą zobaczyć, że odpłynął */
export function placeStatek(g: Game, s: Statek, x: number, y: number, angle = s.angle): void {
  const before = chunkAt(s.x, s.y)
  if (x !== s.x || y !== s.y || angle !== s.angle) podniesRampe(g, s)
  s.angle = angle
  g.world.moveStatek(s, x, y)
  przewiez(g, s)
  for (const p of crewOn(g, s)) {
    const plot = plotAt(p.x, p.y)
    zajmijMiejsce(g, p, s)
    if (plot !== plotAt(p.x, p.y)) g.explore(p)
  }
  if (before !== chunkAt(x, y)) g.out.chunk(before, 'statki', [g.statekInfo(s)])
}

/** Gracz jest w świecie tam, gdzie stoi na pokładzie */
function zajmijMiejsce(g: Game, p: Player, s: Statek): void {
  const at = p.na ? wSwiecie(s, p.na.u, p.na.v) : s
  g.carry(p, at.x, at.y)
}

export function dropStatek(g: Game, s: Statek): void {
  const a = armadaOf(g)
  oddajAuta(g, s)
  for (const p of crewOn(g, s)) getOff(g, p)
  wypiszKurs(g, s)
  a.owned.get(s.owner)?.delete(s)
  a.hauls.delete(s)
  a.sinking.delete(s)
  a.jams.delete(s.id)
  a.naPlazy.delete(s)
  g.statkiMoved.delete(s)
  g.statkiChanged.delete(s)
  g.world.removeStatek(s)
  g.out.chunk(chunkAt(s.x, s.y), 'bez-statku', s.id)
}

/** Czy statek jest na wodzie, a nie na lawecie ani na dnie */
export const afloat = (s: Statek): boolean => !s.hauled && s.sunk === undefined

// --- Miejsce na wodzie ---

/** Dłuższych statków nie ma, więc dalej nie trzeba szukać sąsiadów */
export const LONGEST = 14

/** Statki, które na wodzie leżą bliżej niż `gap` od takiego kadłuba */
function crowd(g: Game, type: StatekType, at: Pose, me: Statek | null, gap = 0.25): Statek[] {
  const out: Statek[] = []
  for (const id of g.world.statekGrid.near(at.x, at.y, (LONGEST + type.length) / 2 + 1)) {
    const s = g.world.statki.get(id)!
    if (s === me || !afloat(s)) continue
    const other = statekType(s.type)
    if (Math.hypot(s.x - at.x, s.y - at.y) > (other.length + type.length) / 2 + 0.6) continue
    const near = (a: StatekType, pa: Pose, b: StatekType, pb: Pose): boolean => {
      const [c, n] = [Math.cos(pa.angle), Math.sin(pa.angle)]
      return hullOf(a).some(([u, v]) => farFromHull(b, pb, pa.x + c * u - n * v, pa.y + n * u + c * v) < gap)
    }
    if (near(type, at, other, s) || near(other, s, type, at)) out.push(s)
  }
  return out
}

/** Statek bez sternika albo ze sternikiem, który zasnął: ustępuje miejsca i nie zajmuje portu na zawsze */
const DOZE_MS = 5000
export function idle(g: Game, s: Statek): boolean {
  const {helms, zKapitanem} = armadaOf(g)
  return !zKapitanem.has(s.id) && (s.helm === null || g.time - (helms.get(s.id)?.at ?? 0) > DOZE_MS)
}

interface Search {
  me?: Statek | null
  /** Statki na kotwicy nie liczą się, bo w razie czego odsunie je holownik */
  tug?: boolean
  ok?: (at: Pose) => boolean
}

const HEADINGS = [0, 2, 4, 6, 1, 3, 5, 7].map(n => (n * Math.PI) / 4)

/** Najbliższe wolne miejsce, w którym ten statek naprawdę się zmieści, licząc od nabrzeża */
export function mooringNear(g: Game, from: Point, type: StatekType, reach: number, o: Search = {}): Pose | null {
  // Najpierw z zapasem od brzegu i dziobem na wodę, żeby odpłynąć samym „naprzód”, a dopiero w ciasnocie na styk
  const out = type.length + 2
  return moor(g, from, type, reach, o, 0.6, out) ?? moor(g, from, type, reach, o, 0, out) ?? moor(g, from, type, reach, o, 0, 0)
}

function moor(g: Game, from: Point, type: StatekType, reach: number, o: Search, spare: number, out: number): Pose | null {
  const {view} = armadaOf(g)
  const {me = null, tug = false, ok = () => true} = o
  const alone = (at: Pose): boolean => crowd(g, type, at, me).every(s => tug && idle(g, s))
  const roomy = {...type, id: `${type.id}+${spare}`, length: type.length + spare * 2, width: type.width + spare * 2}
  let spot: Pose | null = null
  nearestTile(from, reach, (x, y) => {
    if (!inWorld(x, y)) return false
    if (!plywaNa(view, type, x, y)) return false
    for (const angle of HEADINGS) {
      const at = {x: x + 0.5, y: y + 0.5, angle}
      if (touches(view, roomy, at).n || !ok(at) || !alone(at)) continue
      const [c, s] = [Math.cos(angle), Math.sin(angle)]
      let free = 1
      const open = (ahead: Pose): boolean => !touches(view, type, ahead).n && alone(ahead)
      while (free <= out && open({x: at.x + c * free, y: at.y + s * free, angle})) free++
      if (free <= out) continue
      spot = at
      return true
    }
    return false
  })
  return spot
}

const middle = (b: Building): Point => {
  const half = buildingType(b.type).size / 2
  return {x: b.x + half, y: b.y + half}
}

const berthReach = (b: Building, type: StatekType): number => Math.ceil(buildingType(b.type).size / 2 + type.length / 2 + 10)

const berth = (g: Game, at: Point, type: StatekType, reach: number, me: Statek | null): Pose | null =>
  mooringNear(g, at, type, reach, {me}) ?? mooringNear(g, at, type, reach, {me, tug: true})

/** Miejsce do cumowania przy budynku portu. Gdy ktoś zastawił cały port, to i tak się znajdzie, a resztę robi `makeRoom`. */
export const berthAt = (g: Game, b: Building, type: StatekType, me: Statek | null = null): Pose | null =>
  berth(g, middle(b), type, berthReach(b, type), me)

/** Miejsce dla statku kupionego na przystani: przy samym pomoście, a gdy ktoś tam stoi, to zaraz obok */
export function berthBy(g: Game, s: Station, type: StatekType, przy: Pose | null): Pose | null {
  if (przy && !crowd(g, type, przy, null).length) return przy
  return berth(g, {x: s.x + 0.5, y: s.y + 0.5}, type, Math.ceil(type.length / 2 + 10), null)
}

const waters = new WeakMap<Building, Map<string, boolean>>()

/** Czy przy tym porcie jest woda dla takiego statku. Teren się nie zmienia, więc wystarczy sprawdzić raz. */
export function hasWater(g: Game, b: Building, type: StatekType): boolean {
  const known = waters.get(b) ?? new Map<string, boolean>()
  waters.set(b, known)
  let has = known.get(type.id)
  if (has === undefined) {
    const {view} = armadaOf(g)
    const wet = (x: number, y: number): boolean => inWorld(x, y) && plywaNa(view, type, x, y)
    known.set(type.id, (has = nearestTile(middle(b), berthReach(b, type), wet) !== null))
  }
  return has
}

// --- Ciasnota ---

/** Pól na sekundę: równy z równym, a mniejszy większego wolniej, ale zawsze choć trochę */
const SHOVE = 0.9
const TOUCH = 0.12
/** Tyle od miejsca, w którym właściciel zostawił statek, wolno go odsunąć */
const LEASH = 10
const TOW = 28
/** Kto przez tyle czasu nie ustąpił ani o tyle pól, ten nie ma dokąd i przychodzi holownik */
const TUG_MS = 4000
const GIVES = 0.6
const TUG_NEWS_MS = 10 * 60_000

const bulk = (t: StatekType): number => t.length * t.width

/** Przestawia statek z całą załogą, także wtedy, gdy sternik śpi */
function shift(g: Game, s: Statek, at: Pose): void {
  placeStatek(g, s, at.x, at.y, at.angle)
  const h = armadaOf(g).helms.get(s.id)
  if (h) g.tell(h.player, {x: at.x, y: at.y})
  g.statkiMoved.add(s)
}

/** Kto opiera się o statek na kotwicy, ten go powoli odsuwa */
function shove(g: Game, s: Statek, type: StatekType, dt: number): void {
  const {view} = armadaOf(g)
  for (const id of g.world.statekGrid.near(s.x, s.y, (LONGEST + type.length) / 2 + 1)) {
    const o = g.world.statki.get(id)!
    if (o === s || !afloat(o) || !idle(g, o)) continue
    const other = statekType(o.type)
    if (Math.hypot(s.x - o.x, s.y - o.y) > (other.length + type.length) / 2 + 1) continue
    const {gap, nx, ny} = hullGap(other, o, type, s)
    if (gap > TOUCH) continue
    o.left ??= [o.x, o.y]
    const step = SHOVE * clamp(Math.sqrt(bulk(type) / bulk(other)), 0.2, 1.4) * dt
    const [stuck, jammed] = [touches(view, other, o).n, crowd(g, other, o, o, 0).filter(q => q !== s).length]
    // Najpierw prosto od burty, potem coraz bardziej w tę stronę, w którą i tak już wystaje
    const side = Math.cos(s.angle) * (o.y - s.y) - Math.sin(s.angle) * (o.x - s.x) < 0 ? -1 : 1
    ;[0, 0.5, 1.1, 1.5, -0.5, -1.1, -1.5].some(a => {
      const [c, n] = [Math.cos(a), Math.sin(a) * side]
      const at = {x: o.x + (nx * c - ny * n) * step, y: o.y + (nx * n + ny * c) * step, angle: o.angle}
      if (Math.hypot(at.x - o.left![0], at.y - o.left![1]) > LEASH || touches(view, other, at).n > stuck) return false
      if (crowd(g, other, at, o, 0).filter(q => q !== s).length > jammed) return false
      shift(g, o, at)
      return true
    })
    press(g, s, type, o, other)
  }
}

/** Kto przez dłuższą chwilę nie ustąpił, tego holownik stawia tam, gdzie nikomu nie wadzi */
function press(g: Game, s: Statek, type: StatekType, o: Statek, other: StatekType): void {
  const {jams} = armadaOf(g)
  const now = {since: g.time, x: o.x, y: o.y, last: g.time}
  const jam = jams.get(o.id)
  if (!jam || g.time - jam.last > 1500 || Math.hypot(o.x - jam.x, o.y - jam.y) > GIVES) {
    jams.set(o.id, {told: -Infinity, ...jam, ...now})
    return
  }
  jam.last = g.time
  if (g.time - jam.since < TUG_MS) return
  Object.assign(jam, now)
  const [c, n] = [Math.cos(s.angle), Math.sin(s.angle)].map(v => v * (s.v < 0 ? -1 : 1)) as [number, number]
  // Za rufą tego, kto napiera, albo dość daleko w bok od jego kursu
  tow(g, o, at => {
    const [dx, dy] = [at.x - s.x, at.y - s.y]
    const behind = dx * c + dy * n < -(type.length + other.length) / 2 - 0.3
    return behind || Math.abs(dy * c - dx * n) > (type.width + other.length) / 2 + 0.6
  })
}

export function tow(g: Game, o: Statek, ok: (at: Pose) => boolean): boolean {
  const {jams} = armadaOf(g)
  const [x, y] = (o.left ??= [o.x, o.y])
  const spot = mooringNear(g, o, statekType(o.type), TOW, {me: o, ok: at => Math.hypot(at.x - x, at.y - y) < TOW && ok(at)})
  if (!spot) return false
  shift(g, o, spot)
  showStatek(g, o)
  g.out.chunk(chunkAt(o.x, o.y), 'efekt', {t: 'chlup', x: o.x, y: o.y})
  const jam = jams.get(o.id)
  if (jam && g.time - jam.told < TUG_NEWS_MS) return true
  jams.set(o.id, {since: g.time, x: o.x, y: o.y, last: g.time, told: g.time})
  const owner = g.world.players.get(o.owner)
  if (owner) tellLater(g, owner, msg('Holownik przestawił {statek} kawałek dalej. Mandatu nie wypisał.', {statek: o.name}))
  return true
}

/** Odholowuje statki na kotwicy, które stoją tam, gdzie zaraz stanie inny */
export function makeRoom(g: Game, type: StatekType, at: Pose, me: Statek | null = null): void {
  const [c, n] = [Math.cos(at.angle), Math.sin(at.angle)]
  for (const o of crowd(g, type, at, me)) {
    const other = statekType(o.type)
    // Nie tam, gdzie stanie nowy, i nie przed jego dziób
    tow(g, o, q => [0, 1, 2].every(k => hullGap(other, q, type, {...at, x: at.x + c * k * 2, y: at.y + n * k * 2}).gap > 0.3))
  }
}

/** Od burty do ściany budynku */
export function quayFar(b: Building, s: Statek): number {
  const type = statekType(s.type)
  const [c, n] = [Math.cos(s.angle), Math.sin(s.angle)]
  let best = Infinity
  for (const [u, v] of hullOf(type)) best = Math.min(best, farFrom(buildingType(b.type), b, s.x + c * u - n * v, s.y + n * u + c * v))
  return best
}

export const docked = (b: Building, s: Statek): boolean => quayFar(b, s) <= HARBOUR

// --- Załoga ---

export const crewOn = (g: Game, s: Statek): Player[] => [...(armadaOf(g).crew.get(s.id) ?? [])]

/** `na` to miejsce na pokładzie kogoś, kto wszedł na prom jako pasażer; armator bez niego staje za sterem */
export function getOn(g: Game, p: Player, s: Statek, na: NaPokladzie | null = null): void {
  const a = armadaOf(g)
  const crew = a.crew.get(s.id)
  if (crew) crew.add(p)
  else a.crew.set(s.id, new Set([p]))
  p.statek = s.id
  // Przy kapitanie z kursem armator jest gościem na mostku
  const type = statekType(s.type)
  if (!na && s.helm === null && s.owner === p.id && !a.zKapitanem.has(s.id)) {
    s.helm = p.id
    s.v = 0
    delete s.left
    a.helms.set(s.id, {player: p, at: g.time, stride: 0.5, most: 0, pace: 0, gone: 0, measured: g.time, told: s.fuel})
  } else if (type.poklad) p.na = na ?? dosun(type, zeSwiata(s, p.x, p.y))
  const ashore = chunkAt(p.x, p.y)
  zajmijMiejsce(g, p, s)
  g.tell(p, {statek: s.id, na: p.na ?? null})
  g.showPlayer(p)
  // Paczki z kawałków mapy przychodzą w dowolnej kolejności: spóźniona wieść z brzegu zdejmowała gracza z pokładu
  if (ashore !== chunkAt(p.x, p.y)) g.out.chunk(ashore, 'gracze', [g.playerInfo(p)])
  showStatek(g, s)
}

/** Gdzie zejść: najpierw suchą nogą, a gdy nie ma jak, to do wody przy burcie */
function exit(g: Game, s: Statek, dry: boolean): Point | null {
  let wet: Point | null = null
  for (const {side, ...q} of gangway(statekType(s.type), s)) {
    if (g.world.blocked(Math.floor(q.x), Math.floor(q.y))) continue
    if (g.canStand(q.x, q.y)) return q
    if (!dry && !wet && side && g.canSwim(q.x, q.y)) wet = q
  }
  return wet
}

/** Schodzi sternik albo pasażer; statek bez sternika rzuca kotwicę */
export function getOff(g: Game, p: Player, to: Point | null = null): void {
  const a = armadaOf(g)
  const s = g.world.statki.get(p.statek ?? -1)
  stopPump(g, p)
  zejdz(g, p)
  if (!s) return
  // Kogo kapitan zostawił samego na środku morza, tego szalupa odwozi na brzeg
  const lost = s.helm === null && s.owner !== p.id && !a.zKapitanem.has(s.id)
  if (s.helm === p.id) anchor(g, s)
  const near = to ?? exit(g, s, lost)
  const spot = near ?? shore(g, s.x, s.y) ?? homeOf(g, p)
  g.teleport(p, spot.x, spot.y)
  if (lost && !near) g.toast(p, 'Kapitan zniknął, więc szalupa odwiozła na brzeg.')
}

/** Przestaje być na pokładzie, ale nigdzie go to nie przenosi */
export function zejdz(g: Game, p: Player): void {
  armadaOf(g)
    .crew.get(p.statek ?? -1)
    ?.delete(p)
  p.statek = null
  delete p.na
  g.tell(p, {statek: null, na: null})
}

function anchor(g: Game, s: Statek): void {
  s.helm = null
  s.v = 0
  s.left = [s.x, s.y]
  g.world.touch('statek', s)
  const a = armadaOf(g)
  a.helms.delete(s.id)
  if (naLadzie(a.view, statekType(s.type), s)) a.naPlazy.add(s)
  showStatek(g, s)
}

/** Kto wychodzi z gry na pokładzie, ten schodzi, a statek zostaje na kotwicy */
export function leaveStatek(g: Game, p: Player): void {
  const {statek} = p
  getOff(g, p)
  if (statek !== null) p.deck = statek
}

/** Zerwane połączenie na środku morza to nie skok za burtę */
export function returnToDeck(g: Game, p: Player): void {
  const s = g.world.statki.get(p.deck ?? -1)
  delete p.deck
  if (!s || !afloat(s) || p.statek !== null) return
  // Zaraz po starcie serwera kapitan ma już kurs, a za sterem stanie dopiero w pierwszym takcie
  const mine = s.owner === p.id || s.kurs?.driver?.kind === 'maszynista'
  if (!mine && (!g.world.players.get(s.owner)?.friends.includes(p.id) || crewOn(g, s).length >= statekType(s.type).seats)) return
  getOn(g, p, s)
}

// --- Ster ---

function sendBack(g: Game, p: Player, s: Statek, h: Helm): void {
  s.v = 0
  h.stride = 0.5
  h.pace = h.gone = 0
  h.measured = g.time
  g.tell(p, {x: s.x, y: s.y})
}

/** Położenie statku z przeglądarki tego, kto stoi za sterem */
export function steerStatek(g: Game, p: Player, x: number, y: number, angle: number, v: number): void {
  const {helms, view} = armadaOf(g)
  const s = g.world.statki.get(p.statek!)
  const h = s && helms.get(s.id)
  if (!s || !h || h.player !== p || !afloat(s)) return
  const type = statekType(s.type)
  const dt = Math.min(1.5, (g.time - h.at) / 1000)
  h.at = g.time
  if (!inWorld(Math.floor(x), Math.floor(y))) return sendBack(g, p, s, h)
  const to: Pose = {x, y, angle: Math.atan2(Math.sin(angle), Math.cos(angle))}
  const wind = windAt(g.time)
  const off = offWind(to.angle, wind)
  const {pace} = seaAt(view, type, s.x, s.y, g.time)
  // Wiatr przeglądarka liczy z tego samego zegara, ale ułamek sekundy później, stąd zapas na kurs
  const top = Math.max(...[-0.3, 0, 0.3].map(d => topAt(type, s.sail, clamp(off + d, 0, Math.PI), wind, s.fuel <= 0, pace)))
  // Rozpędzony kadłub jeszcze długo sunie, więc limit opada tak wolno jak on sam
  h.most = Math.max(top, top + (h.most - top) * Math.exp(-dt / (heavy(type) * 2.4)))
  h.stride = Math.min(h.most * 1.5 + 0.5, h.stride + (h.most * 1.15 + 0.25) * dt)
  const move = Math.hypot(x - s.x, y - s.y)
  if (move > h.stride) return sendBack(g, p, s, h)
  const steps = Math.max(1, Math.ceil(move / 0.5))
  const bend = Math.atan2(Math.sin(to.angle - s.angle), Math.cos(to.angle - s.angle))
  let from: Pose = {x: s.x, y: s.y, angle: s.angle}
  for (let i = 1; i <= steps; i++) {
    const t = i / steps
    const next = {x: s.x + (x - s.x) * t, y: s.y + (y - s.y) * t, angle: s.angle + bend * t}
    if (!mayMove(view, type, from, next, g.time)) return sendBack(g, p, s, h)
    from = next
  }
  h.stride -= move
  h.gone += move
  const span = (g.time - h.measured) / 1000
  if (span >= 0.3) {
    h.pace += (h.gone / span - h.pace) * 0.6
    h.gone = 0
    h.measured = g.time
  }
  placeStatek(g, s, x, y, to.angle)
  s.v = clamp(v, -h.most, h.most)
  s.fuel = Math.max(0, s.fuel - burnOf(type, move, h.pace))
  g.statkiMoved.add(s)
  shove(g, s, type, Math.min(dt, 0.25))
  if (Math.abs(h.told - s.fuel) > 0.02 || (s.fuel === 0 && h.told > 0)) {
    h.told = s.fuel
    g.statkiChanged.add(s)
  }
  if (move > 0.05) {
    delete s.left
    stopPump(g, p)
  }
}

export const paceOf = (g: Game, s: Statek): number => armadaOf(g).helms.get(s.id)?.pace ?? 0

/** Syrena; każdy statek ma swoją, a którą, wie klient */
export function hornStatek(g: Game, p: Player): void {
  const s = g.world.statki.get(p.statek ?? -1)
  if (s?.helm !== p.id || !g.ready(p, 'syrena', 900)) return
  g.out.chunk(chunkAt(s.x, s.y), 'efekt', {t: 'syrena', statek: s.id, x: s.x, y: s.y})
}

// --- Nabrzeże ---

/** Ile czeka na nabrzeżu: przybywa z czasem do pełna. `take` od razu zabiera. */
export function pool(g: Game, what: 'turysci' | 'mieszkancy' | 'towar', b: Building, take = 0): number {
  const {pools} = armadaOf(g)
  const town = b.town === null ? g.world.townNear(b.x, b.y, 24) : g.world.towns.get(b.town)
  const people = 8 + Math.sqrt(town?.population ?? 0) * 1.6
  const season = WANDERLUST[yearAt(g.time).season]
  const full = Math.round(
    what === 'towar'
      ? 40
      : what === 'turysci'
        ? Math.min(80, people) * season * skutek('turysci', g.world.biome(b.x, b.y), g.time)
        : Math.min(100, people * 1.2)
  )
  const key = `${what}|${b.id}`
  const was = pools.get(key)
  const n = Math.min(full, was ? was.n + ((g.time - was.at) / 60_000) * (full / 3) : full * 0.7)
  if (take) pools.set(key, {n: n - take, at: g.time})
  return Math.floor(n)
}

/** Najbliższe pasujące nabrzeże, przy którym statek właśnie stoi */
export function portBy(g: Game, s: Statek, ok: (b: Building) => boolean = () => true): Building | null {
  let best: Building | null = null
  let near = HARBOUR
  for (const id of g.world.buildingGrid.near(s.x, s.y, LONGEST)) {
    const b = g.world.buildings.get(id)!
    if (!isPort(b.type) || !gotowy(b) || !ok(b)) continue
    const far = quayFar(b, s)
    if (far > near) continue
    near = far
    best = b
  }
  return best
}

/** Goście schodzą sami, gdy statek stanie tam, dokąd chcieli */
function disembark(g: Game, s: Statek, p: Player): void {
  const {guests} = s
  if (!guests) return
  // Pomost, do którego płynęli, mógł zniknąć: wtedy wysiądą byle gdzie i nie będą wybrzydzać
  if (guests.to !== null && !g.world.buildings.has(guests.to)) guests.to = null
  const b = portBy(g, s, one =>
    guests.to === null ? one.id !== guests.from && distance(one.x, one.y, guests.x, guests.y) >= SHORT_TRIP : one.id === guests.to
  )
  if (!b) return
  const far = distance(b.x, b.y, guests.x, guests.y)
  const pay = tripFare(statekType(s.type), far, guests.to !== null) * guests.n
  delete s.guests
  g.world.touch('statek', s)
  showStatek(g, s)
  g.earn(p, pay, 'bilety')
  g.experience(p, Math.round(guests.n * (0.4 + far / 200)), 'pasazerowie')
  g.bump(p, 'rejsy')
  g.out.chunk(chunkAt(s.x, s.y), 'efekt', {t: 'zarobek', x: b.x, y: b.y, amount: pay, people: guests.n, player: p.id})
}

// --- Tankowanie ---

const PUMP_TICKS = 5
/** Pełny bak od zera; wielki statek ma też grubszy wąż */
const FILL_SECONDS = 14

/** Koniec tankowania: właściciel stanowiska dostaje swoją część; false = nikt nie tankował */
export function stopPump(g: Game, p: Player): boolean {
  const {pumps} = armadaOf(g)
  const pump = pumps.get(p.id)
  if (!pump) return false
  pumps.delete(p.id)
  payStand(g, p, pump)
  return true
}

function payStand(g: Game, p: Player, pump: Pump): void {
  const {stand: b} = pump
  const owner = b.owner === null || b.owner === p.id ? undefined : g.world.players.get(b.owner)
  const share = Math.round(pump.share)
  if (!owner || !share) return
  g.earn(owner, share, 'sklepy')
  g.out.chunk(chunkAt(b.x, b.y), 'efekt', {t: 'zarobek', x: b.x, y: b.y, amount: share, people: 1, player: owner.id})
}

function stepPumps(g: Game): void {
  const {pumps} = armadaOf(g)
  for (const [id, pump] of pumps) {
    const {statek: s, stand: b} = pump
    const p = g.sessions.get(id)?.player
    const type = statekType(s.type)
    if (!p || p.statek !== s.id || !g.world.buildings.has(b.id) || !docked(b, s)) {
      pumps.delete(id)
      if (p) payStand(g, p, pump)
      continue
    }
    const part = Math.min(1 - s.fuel, (PUMP_TICKS / 10 / FILL_SECONDS) * (buildingType(b.type).fast ?? 1))
    const nalane = nalej(
      g,
      b,
      p.id,
      s.fuel,
      part,
      ile => refuelCost(type, ile),
      marginFor(b, p.id),
      cena => p.money >= pump.owed + cena
    )
    if (nalane === 'brak-pieniedzy') {
      stopPump(g, p)
      g.toast(p, 'Karta odrzucona. Brakuje pieniędzy.', 'zle')
      continue
    }
    s.fuel = Math.min(1, s.fuel + nalane.part)
    pump.owed += nalane.cena
    pump.share += nalane.zysk
    const pay = Math.floor(pump.owed)
    if (pay) {
      pump.owed -= pay
      pump.paid += pay
      g.earn(p, -pay, 'pojazdy')
    }
    g.world.touch('statek', s)
    showStatek(g, s)
    if (s.fuel < 1 && !nalane.koniec) continue
    stopPump(g, p)
    if (s.fuel < 1) g.toast(p, SUCHO, 'info')
    else g.toast(p, zaTankowanie(b, p.id, pump.paid), 'dobrze')
  }
}

// --- Przewóz ---

/** Czy własne tory łączą okolice obu miejsc: stacja tu, stacja tam i ciągła linia między nimi */
export function railLink(g: Game, p: Player, from: Point, to: Point): boolean {
  const lines = (at: Point): Set<number> => {
    const out = new Set<number>()
    for (const id of g.world.stationGrid.near(at.x, at.y, RAIL_REACH)) {
      const s = g.world.stations.get(id)!
      if (s.owner === p.id && s.layer === 'rail' && distance(s.x, s.y, at.x, at.y) <= RAIL_REACH)
        out.add(g.network.component('rail', s.x, s.y))
    }
    return out
  }
  const here = lines(from)
  if (!here.size) return false
  for (const line of lines(to)) if (here.has(line)) return true
  return false
}

function arrive(g: Game, s: Statek): void {
  const {to, at} = s.hauled!
  const type = statekType(s.type)
  const b = g.world.buildings.get(to)
  const spot = (b && berthAt(g, b, type, s)) ?? mooringNear(g, {x: at[0], y: at[1]}, type, 30, {me: s})
  delete s.hauled
  armadaOf(g).hauls.delete(s)
  // Port zniknął razem z wodą wokół niego: statek nigdy nie odjechał
  if (spot) {
    makeRoom(g, type, spot, s)
    s.angle = spot.angle
    placeStatek(g, s, spot.x, spot.y)
    s.left = [spot.x, spot.y]
  }
  g.world.touch('statek', s)
  showStatek(g, s)
  const owner = g.world.players.get(s.owner)
  if (!owner) return
  const town = g.world.townNear(s.x, s.y, 40)
  const text = !spot
    ? 'Laweta nie znalazła portu. {statek} czeka tam, skąd ruszył.'
    : town
      ? '{statek} już na wodzie. Miejsce: {miasto}.'
      : '{statek} już na wodzie, przy samym pomoście.'
  tellLater(g, owner, msg(text, {statek: s.name, ...(town && {miasto: town.name})}))
  // Dalekiego statku właściciel nie widzi, a panel i mapa mają wiedzieć, że już dojechał
  g.out.player(owner.id, 'statki', [g.statekInfo(s)])
}

// --- Zatonięcie ---

/** Orkiestra skończyła grać: szalupy odstawiają wszystkich na brzeg */
function goDown(g: Game, s: Statek): void {
  armadaOf(g).sinking.delete(s)
  oddajAuta(g, s)
  const crew = crewOn(g, s)
  const land = shore(g, s.x, s.y)
  for (const p of crew) {
    getOff(g, p, land ?? homeOf(g, p))
    g.toast(p, 'Szalupa dowiozła. Kanapki były dla pierwszej klasy.')
  }
  delete s.guests
  delete s.cargo
  g.world.touch('statek', s)
  showStatek(g, s)
  const owner = g.world.players.get(s.owner)
  if (owner) tellLater(g, owner, msg('{statek} leży na dnie. W stoczni już grzeją spawarkę.', {statek: s.name}))
}

// --- Plaża ---

/** Spycha poduszkowiec z plaży na najbliższą wodę; na wodzie nic nie robi */
export function naWode(g: Game, s: Statek): boolean {
  const {view, naPlazy} = armadaOf(g)
  naPlazy.delete(s)
  const type = statekType(s.type)
  if (!naLadzie(view, type, s)) return true
  const spot = mooringNear(g, s, type, TOW, {me: s}) ?? mooringNear(g, s, type, TOW, {me: s, tug: true})
  if (!spot) return false
  shift(g, s, spot)
  showStatek(g, s)
  return true
}

/** Plaża należy do gracza, który tam buduje, a nie do tego, kto zostawił na niej poduszkowiec */
const PLAZA_TICKS = 50
/** Miejsca na osi kadłuba: to, co ktoś zbudował pod samym środkiem, burty mogą ominąć */
const OS = [-0.3, -0.15, 0, 0.15, 0.3] as const
const zajete = (view: SeaView, type: StatekType, {x, y, angle}: Pose, u: number, time: number): boolean =>
  reefAt(view, type, x + Math.cos(angle) * u, y + Math.sin(angle) * u, time) !== null
function stepPlaze(g: Game): void {
  const {view, naPlazy} = armadaOf(g)
  for (const s of naPlazy) {
    const type = statekType(s.type)
    if (!afloat(s) || s.helm !== null || !naLadzie(view, type, s)) naPlazy.delete(s)
    else if (touches(view, type, s, g.time).n || OS.some(k => zajete(view, type, s, k * type.length, g.time))) naWode(g, s)
  }
}

// --- Zegar ---

/** Kogo z pokładu zabrało coś innego, tego statek nie może ciągnąć za sobą */
function stepCrews(g: Game): void {
  const {crew, helms} = armadaOf(g)
  for (const [id, all] of crew) {
    for (const p of all) {
      if (p.statek === id) continue
      all.delete(p)
      if (p.statek === null) delete p.na
    }
    if (!all.size) crew.delete(id)
    const h = helms.get(id)
    if (!h || h.player.statek === id) continue
    const s = g.world.statki.get(id)
    helms.delete(id)
    if (s) anchor(g, s)
  }
}

export function stepStatki(g: Game, _dt: number): void {
  const a = armadaOf(g)
  stepCrews(g)
  if (a.pumps.size && g.tick % PUMP_TICKS === 0) stepPumps(g)
  if (a.naPlazy.size && g.tick % PLAZA_TICKS === 0) stepPlaze(g)
  if (g.tick % 10) return
  for (const s of a.hauls) if (s.hauled!.until <= g.time) arrive(g, s)
  for (const s of a.sinking) if (s.sunk! + SINK_MS <= g.time) goDown(g, s)
  for (const [id, h] of a.helms) {
    const s = g.world.statki.get(id)
    if (s?.guests && h.pace < 0.5 && Math.abs(s.v) < 0.5) disembark(g, s, h.player)
  }
}

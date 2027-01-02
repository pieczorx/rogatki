import {autoType} from '../../shared/catalog/auta.ts'
import {chunkAt, clamp, DIRS, DX, DY, hasDir, type Point} from '../../shared/geo.ts'
import {msg} from '../../shared/i18n/tlumacz.ts'
import {CRIMES, fineFor} from '../../shared/jazda.ts'
import type {Crime, Wanted} from '../../shared/protocol.ts'
import {skutek} from '../../shared/skutki.ts'
import {isRock, isWater, Terrain} from '../../shared/worldgen.ts'
import type {Game} from '../game.ts'
import type {Auto, Player} from '../types.ts'
import {type Wheel, bringBack, dropAuto, fleetOf, placeAuto, putRobot, sendHome} from './auta.ts'
import type {Patrol} from './radiowozy.ts'
import {driveRoute, nearestRoad, roadAway, tedy} from './trasa.ts'
/** Tyle sekund trzeba stać przy radiowozie. Po stłuczce ma być czas wrzucić wsteczny. */
const HELD = 4
/** Z ulicy pod wiaduktem nikogo na wiadukcie się nie złapie: radiowóz musi stać na tej samej jezdni */
const TA_SAMA_JEZDNIA = 0.5
/** Po tylu sekundach nikt już nie uwierzy, że to była pomyłka */
const RUNNING = 20
const MOST_CARS = 4
/** Naraz tyle pościgów; dalsze czekają, aż wróci jakiś radiowóz */
const MOST_CHASES = 60

// --- Zgubienie pościgu ---

/** Tyle sekund bez jednego radiowozu w zasięgu wzroku gubi pościg za jedno przewinienie */
export const HIDDEN = 11
/** Każde następne przewinienie i każde pół minuty pościgu dokładają po tyle */
const HARDER = 1.5
const HIDDEN_MOST = 22
/** Z tak daleka radiowóz widzi auto, jeśli nic go nie zasłania; kogoś w lesie, gdy prawie na niego wejdzie */
const SIGHT = 12
const SIGHT_WOODS = 3
/** Mignięcie z daleka to jeszcze nie pościg: tyle sekund muszą go widzieć, zanim jest co gubić */
const CONTACT = 4
/** Tyle sekund po zniknięciu dyspozytor jeszcze dobrze zgaduje, gdzie ścigany jest */
const RADIO = 3
/** Szansa na sekundę, że ktoś doniesie na auto, które dalej łamie ograniczenie */
const WITNESS = 0.3
/** O tyle wolniej gubi się pościg, pędząc: silnik na pełnych obrotach słychać z trzech ulic */
const LOUD = 0.3
/** Tyle pól lasu na drodze wzroku to już ściana */
const THICKET = 1.6
/** Po takim czasie numery ma każdy patrol w kraju i zostaje poczta */
const LONGEST = 180
/** Tyle sekund szuka się radiowozu, który dojedzie; na wyspę bez mostu mandat przypływa listem */
const NOBODY = 30
/** Szybciej niż tyle pól na sekundę podróżuje się tylko karetką */
const TELEPORT = 25

export interface Chase {
  p: Player
  crimes: Set<Crime>
  since: number
  cars: Auto[]
  /** Ile sekund ścigany stoi z radiowozem przy zderzaku */
  held: number
  /** Czy właśnie teraz go trzymają; pasek na ekranie rośnie od razu, a nie dopiero za sekundę */
  trzymaja: boolean
  /** Jak blisko jest zgubienia pościgu, od 0 do 1 */
  zguba: number
  /** Czy właśnie teraz widzi go któryś radiowóz */
  widac: boolean
  /** Czy w ogóle go już widzieli: kto odjeżdża, zanim przyjadą, ten jeszcze nikogo nie zgubił */
  kontakt: boolean
  /** Ile sekund razem go widzieli */
  patrzyli: number
  /** Ile sekund go nie widzą */
  slepo: number
  /** Gdzie był widziany ostatnio i dokąd jechał */
  slad: Point
  kurs: number
  tempo: number
  /** Gdzie był sekundę temu */
  gdzie: Point
  /** Ile sekund nie ma czym gonić */
  pusto: number
}

const all = new WeakMap<Game, Map<number, Chase>>()
export function chasesOf(g: Game): Map<number, Chase> {
  let map = all.get(g)
  if (!map) all.set(g, (map = new Map()))
  return map
}

/** Ile sekund trzeba zniknąć z oczu: im dłuższy pościg i im więcej na sumieniu, tym dłużej szukają */
export const hideFor = (crimes: number, passed: number, onFoot: boolean): number =>
  Math.min(HIDDEN_MOST, (HIDDEN + (crimes - 1 + passed / 30) * HARDER) * (onFoot ? 1.4 : 1))

function tellWanted(g: Game, c: Chase): void {
  const {p} = c
  const crime = CRIMES.find(one => c.crimes.has(one))!
  const late = c.cars.some(a => fleetOf(g).trips.get(a.id)?.patrol?.rola === 'zajazd' && Math.hypot(a.x - p.x, a.y - p.y) < 6)
  const now: Wanted = {
    crime,
    since: c.since,
    cars: c.cars.length,
    ...(late && {late}),
    ...(c.held > 0 && {lapie: Math.min(1, (c.held + (c.trzymaja ? 1 : 0)) / HELD)}),
    ...(c.zguba > 0 && {gubi: Math.round(c.zguba * 50) / 50}),
    ...(c.widac && {widza: true})
  }
  const was = p.wanted
  if (
    was?.crime === crime &&
    was.cars === now.cars &&
    was.late === now.late &&
    was.lapie === now.lapie &&
    was.gubi === now.gubi &&
    was.widza === now.widza &&
    was.since === now.since
  )
    return
  p.wanted = now
  g.tell(p, {wanted: now})
}

/** Ktoś widział przestępstwo: zaczyna się pościg */
export function accuse(g: Game, p: Player, crime: Crime): void {
  const chases = chasesOf(g)
  const known = chases.get(p.id)
  if (known) {
    known.crimes.add(crime)
    tellWanted(g, known)
    return
  }
  if (!g.isOnline(p.id) || chases.size >= MOST_CHASES) return
  const at = {x: p.x, y: p.y}
  const c: Chase = {
    p,
    crimes: new Set([crime]),
    since: g.time,
    cars: [],
    held: 0,
    trzymaja: false,
    zguba: 0,
    widac: false,
    kontakt: false,
    patrzyli: 0,
    slepo: 0,
    slad: at,
    kurs: g.world.autos.get(p.auto ?? -1)?.angle ?? 0,
    tempo: 0,
    gdzie: at,
    pusto: 0
  }
  chases.set(p.id, c)
  callCar(g, c)
  tellWanted(g, c)
}

/** Pierwszy nadjeżdża z tyłu, co drugi następny z naprzeciwka; zgubionego szuka się tam, gdzie go ostatnio widziano */
function callCar(g: Game, c: Chase): void {
  const kurs = g.world.autos.get(c.p.auto ?? -1)?.angle ?? null
  const ahead = kurs === null ? null : c.cars.length % 2 ? kurs + Math.PI : kurs
  const cel = c.kontakt && !c.widac ? c.slad : c.p
  const from = roadAway(g.world, cel, 15 + c.cars.length * 3, g.random, ahead)
  const path = from && driveRoute(g.world, from, cel, 2500)
  if (path) c.cars.push(putRobot(g, 'radiowoz', 'policja', path, null, c.p))
}

/** Stojące auto milczy, więc ostatnia zmierzona prędkość szybko przestaje być prawdą */
const drives = (g: Game, w: Wheel | undefined): w is Wheel => w !== undefined && g.time - w.at < 900

/** Czy z tego radiowozu widać ściganego: dom i skała zasłaniają od razu, las po kawałku, a mgła skraca wzrok */
export function sees(g: Game, a: Auto, p: Player): boolean {
  const w = g.world
  const las = (x: number, y: number): boolean => w.kind(x, y) === Terrain.FOREST && !w.road(x, y)
  const [tx, ty] = [Math.floor(p.x), Math.floor(p.y)]
  const far = Math.hypot(p.x - a.x, p.y - a.y)
  const reach = p.auto === null && las(tx, ty) ? SIGHT_WOODS : SIGHT * Math.max(0.5, skutek('policja', w.biome(tx, ty), g.time))
  if (far > reach) return false
  // Estakada wystaje ponad dachy
  if ((p.z ?? 0) > 0.3 || (a.z ?? 0) > 0.3) return true
  const n = Math.ceil(far / 0.4)
  let gaj = 0
  for (let i = 1; i < n; i++) {
    const [x, y] = [Math.floor(a.x + ((p.x - a.x) * i) / n), Math.floor(a.y + ((p.y - a.y) * i) / n)]
    if (x === tx && y === ty) break
    const kind = w.kind(x, y)
    if (w.road(x, y)) continue
    if (isRock(kind) || (w.blocked(x, y) && !isWater(kind))) return false
    if (kind === Terrain.FOREST && (gaj += far / n) > THICKET) return false
  }
  return true
}

/** Dwa razy na sekundę: kto kogo widzi. Zajmuje się tym każdy radiowóz, który akurat nie stoi z rozbitą chłodnicą. */
function look(g: Game, c: Chase, dt: number): void {
  const {p} = c
  const {trips} = fleetOf(g)
  let widac = false
  for (const a of c.cars) {
    const patrol = trips.get(a.id)?.patrol
    if (!patrol) continue
    patrol.widzi = patrol.ogluszony <= g.time && sees(g, a, p)
    widac ||= patrol.widzi
  }
  c.widac = widac
  if (widac) {
    c.patrzyli += dt
    c.kontakt ||= c.patrzyli >= CONTACT || c.cars.some(a => trips.get(a.id)?.patrol?.widzi && Math.hypot(a.x - p.x, a.y - p.y) < 5)
    c.slepo = 0
    c.slad = {x: p.x, y: p.y}
    const mine = g.world.autos.get(p.auto ?? -1)
    if (mine) c.kurs = mine.angle
    c.tempo = mine ? (fleetOf(g).wheels.get(mine.id)?.pace ?? 0) : 2.5
    // Jedno mignięcie między domami nie kasuje wszystkiego
    c.zguba = Math.max(0, c.zguba - dt / 5)
    return
  }
  c.slepo += dt
  const passed = (g.time - c.since) / 1000
  const w = p.auto === null ? undefined : fleetOf(g).wheels.get(p.auto)
  const pedzi = drives(g, w) && w.excess > 0
  if (c.kontakt && c.slepo > RADIO && pedzi && g.random() < WITNESS * dt) {
    // Kto po zgubieniu patrolu dalej pędzi, tego ktoś zaraz usłyszy i zadzwoni. Trzeba zwolnić i się schować.
    Object.assign(c, {slad: {x: p.x, y: p.y}, kurs: g.world.autos.get(p.auto!)?.angle ?? c.kurs, tempo: w.pace, slepo: RADIO})
    c.zguba = Math.max(0, c.zguba - 0.2)
    for (const a of c.cars) if (trips.get(a.id)?.patrol) trips.get(a.id)!.patrol!.szuka = null
  }
  // Przez pierwsze sekundy dyspozytor zgaduje: skoro jechał prosto, to pewnie dalej jedzie
  if (c.kontakt && c.slepo <= RADIO) c.slad = przedNim(g, c.slad, c.kurs, Math.round(c.tempo * dt)) ?? c.slad
  if (!c.kontakt && passed < RUNNING) c.slad = {x: p.x, y: p.y}
  else if (c.cars.length) {
    c.kontakt = true
    c.zguba = Math.min(1, c.zguba + (dt * (pedzi ? LOUD : 1)) / hideFor(c.crimes.size, passed, p.auto === null))
  }
}

/** Pole drogi, na którym ścigany będzie za chwilę, jeśli nigdzie nie skręci: tam wyjeżdża ten, kto ma zajechać drogę */
function przedNim(g: Game, skad: Point, kurs: number, daleko: number): Point | null {
  let at = nearestRoad(g.world, skad, 3)
  if (!at) return null
  for (let i = 0; i < daleko; i++) {
    let best: Point | null = null
    let skos = 1.9
    for (const d of DIRS) {
      if (!hasDir(g.world.road(at.x, at.y), d) || !tedy(g.world, at.x, at.y, d)) continue
      const kat = Math.atan2(DY[d], DX[d])
      const off = Math.abs(Math.atan2(Math.sin(kat - kurs), Math.cos(kat - kurs)))
      if (off < skos) [skos, best] = [off, {x: at.x + DX[d], y: at.y + DY[d]}]
    }
    if (!best) break
    kurs = Math.atan2(best.y - at.y, best.x - at.x)
    at = best
  }
  return at
}

/** Gdzie radiowóz ma sprawdzić, gdy nikt już ściganego nie widzi: najpierw tam, gdzie zniknął, potem coraz szerzej */
function gdzieSzukac(g: Game, c: Chase, a: Auto, patrol: Patrol, i: number): Point {
  if (patrol.szuka && Math.hypot(patrol.szuka.x - a.x, patrol.szuka.y - a.y) > 2) return patrol.szuka
  if (!patrol.szuka && i === 0) return (patrol.szuka = {...c.slad})
  const far = 3 + Math.min(12, c.slepo * 1.1)
  const kat = c.kurs + (g.random() - 0.5) * (i ? 4.2 : 1.8)
  const at = {x: c.slad.x + Math.cos(kat) * far, y: c.slad.y + Math.sin(kat) * far}
  return (patrol.szuka = nearestRoad(g.world, at, 6) ?? c.slad)
}

/** Co sekundę dyspozytor mówi każdemu radiowozowi, kim jest, dokąd jedzie i jak szybko mu wolno */
function rozkazy(g: Game, c: Chase, pace: number, passed: number): void {
  const {p} = c
  const {trips} = fleetOf(g)
  const cel = c.kontakt && !c.widac ? c.slad : p
  for (const a of c.cars) {
    const t = trips.get(a.id)
    // Kto został daleko z tyłu albo utknął na dobre, ten nadjeżdża z innej strony
    if (t?.patrol && (Math.hypot(a.x - cel.x, a.y - cel.y) > 45 || t.patrol.proby > 6)) dropAuto(g, a)
  }
  c.cars = c.cars.filter(a => trips.has(a.id))
  const daleko = (a: Auto): number => Math.hypot(a.x - cel.x, a.y - cel.y)
  // Zmiana ról tylko wtedy, gdy ktoś jest wyraźnie bliżej: inaczej dwa radiowozy ciągle zamieniałyby się miejscami
  const ogon = c.cars.find(a => trips.get(a.id)!.patrol?.rola === 'ogon')
  const blizej = c.cars.toSorted((a, b) => daleko(a) - (a === ogon ? 1.5 : 0) - daleko(b) + (b === ogon ? 1.5 : 0))
  for (const [i, a] of blizej.entries()) {
    const t = trips.get(a.id)!
    const patrol = t.patrol
    if (!patrol) continue
    const far = daleko(a)
    const zajezdza = i === 1 ? passed > RUNNING || c.cars.length > 2 : i === 3
    patrol.rola = i === 0 ? 'ogon' : zajezdza ? 'zajazd' : 'wsparcie'
    let dokad: Point
    if (c.widac || !c.kontakt) {
      patrol.szuka = null
      dokad = (patrol.rola === 'zajazd' && far > 3 && przedNim(g, p, c.kurs, Math.round(3 + pace * 1.6))) || p
      // Trochę szybciej niż ścigany; dopiero kto został z tyłu, dostaje pozwolenie na więcej
      const zapas = patrol.rola === 'zajazd' ? 1.35 : 1.15
      patrol.szybko = clamp(pace * zapas + 1 + Math.max(0, far - 4) * 0.35, 4, c.kontakt ? clamp(pace * 1.25 + 2.5, 5, 12) : 14)
    } else {
      dokad = gdzieSzukac(g, c, a, patrol, i)
      // Najpierw pędzi tam, gdzie go widziano, a dopiero potem zagląda w bramy
      patrol.szybko = c.slepo < 5 ? 12 : c.slepo < 10 ? 9 : 7
    }
    const path = trasa(g, a, dokad)
    if (!path) continue
    t.path = path
    t.i = wjazd(g, a, path)
  }
}

/** Droga do celu, najlepiej bez zawracania: kto jedzie ósemką, ten woli objechać kwartał, niż kręcić się na środku ulicy */
function trasa(g: Game, a: Auto, dokad: Point): Point[] | null {
  const path = driveRoute(g.world, a, dokad, 2500)
  const [o, q] = [path?.[0], path?.[1]]
  const [c, s] = [Math.cos(a.angle), Math.sin(a.angle)]
  if (!path || !o || !q || a.v < 1 || (q.x - o.x) * c + (q.y - o.y) * s > -0.3) return path
  const przed = nearestRoad(g.world, {x: a.x + c * 1.2, y: a.y + s * 1.2}, 1)
  const naokolo = przed && driveRoute(g.world, przed, dokad, 1500)
  const [m, n] = [naokolo?.[0], naokolo?.[1]]
  const wprost = m && n && (n.x - m.x) * c + (n.y - m.y) * s > -0.3
  return naokolo && wprost && naokolo.length < path.length + 4 + a.v * 1.5 ? naokolo : path
}

/** Od którego pola trasy zacząć, żeby nie zawracać po to, na którym się właśnie stoi */
function wjazd(g: Game, a: Auto, path: Point[]): number {
  const [o, q] = [path[0]!, path[1]]
  if (!q) return 0
  const przed = (a.x - o.x - 0.5) * (q.x - o.x) + (a.y - o.y - 0.5) * (q.y - o.y)
  return przed > -0.1 ? 1 : 0
}

function stepChase(g: Game, c: Chase): void {
  const {p} = c
  if (!g.isOnline(p.id)) return caught(g, c, true)
  const passed = (g.time - c.since) / 1000
  if (passed > RUNNING) c.crimes.add('ucieczka')
  const gone = Math.hypot(p.x - c.gdzie.x, p.y - c.gdzie.y)
  c.gdzie = {x: p.x, y: p.y}
  // Szpital, laweta, taksówka na drugi koniec mapy: to nie jest jazda, więc i nie ucieczka
  if (gone > TELEPORT) return caught(g, c, true)
  const w = p.auto === null ? undefined : fleetOf(g).wheels.get(p.auto)
  const pace = p.auto === null ? gone : drives(g, w) ? w.pace : 0
  if (c.cars.length < Math.min(MOST_CARS, (onlySpeed(c) ? 1 : 2) + Math.floor(passed / 18))) callCar(g, c)
  rozkazy(g, c, pace, passed)
  c.pusto = c.cars.length ? 0 : c.pusto + 1
  const obok = c.cars
    .filter(a => fleetOf(g).trips.get(a.id)?.patrol?.widzi && Math.abs((a.z ?? 0) - (p.z ?? 0)) < TA_SAMA_JEZDNIA)
    .map(a => Math.hypot(a.x - p.x, a.y - p.y))
  const near = Math.min(Infinity, ...obok)
  // Na piechotę łapie się za kołnierz, a nie czeka, aż ktoś stanie; wziętemu w kleszcze nie pomoże i to, że się jeszcze toczy
  const kleszcze = obok.filter(far => far < 1.6).length > 1
  c.trzymaja = p.auto === null ? near < 1.1 : near < 1.5 && pace < (kleszcze ? 2.2 : 1)
  c.held = c.trzymaja ? c.held + 1 : Math.max(0, c.held - 0.5)
  tellWanted(g, c)
  if (c.held >= HELD) return caught(g, c, false)
  if (c.zguba >= 1) return escaped(g, c)
  if (c.pusto > NOBODY || (passed > LONGEST && c.zguba < 0.5)) caught(g, c, true)
}

const onlySpeed = (c: Chase): boolean => c.crimes.has('predkosc') && [...c.crimes].every(one => one === 'predkosc' || one === 'ucieczka')

function close(g: Game, c: Chase): void {
  chasesOf(g).delete(c.p.id)
  c.p.wanted = null
  g.tell(c.p, {wanted: null})
  g.sessions.get(c.p.id)?.ready.set('radar', g.time + 25_000)
}

/** Kto wjechał do jeziora, ten już nie ucieka: patrol czeka przy lawecie */
export function wylowiony(g: Game, p: Player): void {
  const c = chasesOf(g).get(p.id)
  if (c) caught(g, c, false)
}

/** Złapanie: mandat, a skradzione auto wraca do właściciela z zadośćuczynieniem wypłaconym z tego mandatu */
function caught(g: Game, c: Chase, byPost: boolean): void {
  const {p} = c
  const amount = fineFor(c.crimes, p.money)
  if (amount) g.earn(p, -amount, 'kary')
  const crime = CRIMES.find(one => c.crimes.has(one))!
  g.out.chunk(chunkAt(p.x, p.y), 'efekt', {t: 'mandat', player: p.id, x: p.x, y: p.y, amount, crime, escaped: false})
  if (byPost) g.toast(p, msg('Mandat przyszedł pocztą: {ile:zl}', {ile: amount}), 'zle')
  g.bump(p, 'mandaty')
  for (const a of fleetOf(g).stolen) {
    if (a.stolen?.by !== p.id) continue
    const owner = g.world.players.get(a.owner)
    const sorry = Math.min(Math.round(amount / 2), 100 + Math.round((autoType(a.type).price ?? 0) * 0.05))
    if (owner && sorry) g.earn(owner, sorry, 'kary')
    bringBack(g, a, sorry ? 'Odzyskane: {auto}. Zadośćuczynienie: {ile:zl}.' : undefined, sorry)
  }
  const mine = p.auto === null ? undefined : g.world.autos.get(p.auto)
  const w = mine && fleetOf(g).wheels.get(mine.id)
  if (mine && w?.player === p) {
    mine.v = 0
    w.pace = w.over = 0
    placeAuto(g, mine, mine.x, mine.y)
    g.tell(p, {x: mine.x, y: mine.y})
  }
  close(g, c)
  for (const a of c.cars) sendHome(g, a, 4000)
}

/** Zgubili go: żadnego mandatu, także pocztą, za to jest się czym chwalić */
function escaped(g: Game, c: Chase): void {
  const {p} = c
  const crime = CRIMES.find(one => c.crimes.has(one))!
  g.out.chunk(chunkAt(p.x, p.y), 'efekt', {t: 'mandat', player: p.id, x: p.x, y: p.y, amount: 0, crime, escaped: true})
  g.bump(p, 'ucieczki')
  g.experience(p, 60, 'przygody')
  // Świat słucha o tym raz na jakiś czas, a nie po każdej rundzie wokół rynku
  if (g.ready(p, 'megafon-ucieczka', 10 * 60_000))
    g.out.all('megafon', msg('Policja przyznaje: {imie} przepada bez śladu. Radiowozy szukają teraz drogi do bazy.', {imie: p.name}))
  close(g, c)
  for (const a of c.cars) sendHome(g, a, 9000)
}
/** Zdjęcie z fotoradaru zamiast pościgu: mandat bez rozmowy */
function snapshot(g: Game, p: Player): void {
  const amount = Math.round(fineFor(['predkosc'], p.money) / 2)
  if (amount) g.earn(p, -amount, 'kary')
  g.out.chunk(chunkAt(p.x, p.y), 'efekt', {t: 'mandat', player: p.id, x: p.x, y: p.y, amount, crime: 'predkosc', escaped: false})
  g.bump(p, 'mandaty')
  g.sessions.get(p.id)?.ready.set('radar', g.time + 20_000)
}

/** Szansa na sekundę, że ktoś zauważy: rośnie z nadwyżką prędkości i bliskością miasta */
export const noticeOdds = (excess: number, inTown: boolean): number => Math.min(0.5, (0.03 + excess * 0.16) * (inTown ? 1.6 : 0.6))

/** Tyle sekund jazdy pod prąd to jeszcze pomyłka */
const POD_PRAD = 4

function watchRoads(g: Game): void {
  for (const w of fleetOf(g).wheels.values()) {
    const p = w.player
    if (
      (w.over < 3 && w.prad < POD_PRAD) ||
      !drives(g, w) ||
      chasesOf(g).has(p.id) ||
      (g.sessions.get(p.id)?.ready.get('radar') ?? 0) > g.time
    )
      continue
    // Tego nie trzeba mierzyć radarem: z naprzeciwka dzwonią wszyscy naraz
    if (w.prad >= POD_PRAD) {
      accuse(g, p, 'podprad')
      continue
    }
    const [x, y] = [Math.floor(p.x), Math.floor(p.y)]
    // W śnieżycę i we mgle patrol widzi głównie własną maskę
    if (g.random() >= noticeOdds(w.excess, g.world.townAt(x, y) !== null) * skutek('policja', g.world.biome(x, y), g.time)) continue
    if (w.excess < 0.4 && g.random() < 0.4) snapshot(g, p)
    else accuse(g, p, 'predkosc')
  }
}

/** Co sekundę: radiowozy, mandaty i ci, którym się udaje. Każdy pościg w swoim takcie, bo radiowozy szukają drogi. */
export function stepPolice(g: Game): void {
  if (g.tick % 10 === 0) watchRoads(g)
  for (const c of chasesOf(g).values()) {
    const takt = (g.tick + c.p.id) % 10
    if (takt % 5 === 0) look(g, c, 0.5)
    if (takt === 0) stepChase(g, c)
  }
}

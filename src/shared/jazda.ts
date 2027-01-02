import type {BiomeId} from './biomy.ts'
import {AUTO_LIST, type AutoType, type Fuel} from './catalog/auta.ts'
import type {BuildingType} from './catalog/buildings.ts'
import type {GearId} from './characters.ts'
import {DAY_MS} from './climate.ts'
import {type BridgeType, bridgeType, bridgeUnder, type Placed} from './catalog/mosty.ts'
import {SHELVES} from './catalog/rzeczy.ts'
import {doSkosu, drogaPod, FIELD_ROAD, OFF_ROAD, poleDrogi, przyJezdni, roadType} from './drogi.ts'
import {clamp, countDirs, inWorld, tileKey} from './geo.ts'
import type {Przody} from './naSkosie.ts'
import {cellsOf} from './obrys.ts'
import type {Crime} from './protocol.ts'
import type {Rampy} from './poklady.ts'
import type {TileView} from './rail.ts'
import {zLicznika} from './licznik.ts'
import type {MapaPasow} from './pasy.ts'
import {odPni, type Pien} from './pnie.ts'
import {prowadz, wspomagaj} from './prowadzenie.ts'
import type {SpisWezlow} from './wezly.ts'
import {wScianieTunelu} from './tunele.ts'
import {hash} from './random.ts'
import {type Jazda, jazdaPo} from './skutki.ts'
import {isRock, isWater, Terrain} from './worldgen.ts'
import {barred} from './zwodzone.ts'

/** Reguły jazdy autem. Liczy je klient, który prowadzi, i serwer, który mu nie wierzy. */

export interface DriveView extends Pick<TileView, 'kind' | 'road' | 'blocked'> {
  surface(x: number, y: number): number
  bridgeInfo(x: number, y: number): Placed | undefined
  pasy?(x: number, y: number): number
  /** Pasy ruchu: z nich wynika, gdzie jest krawędź jezdni i dokąd prowadzi łuk. Bez nich auto jedzie samą fizyką. */
  readonly mapa?: MapaPasow
  /** Estakady: bez nich świat jest płaski */
  readonly spis?: SpisWezlow
  /** Pnie drzew na polu lasu. Kto je zna, ten jeździ między drzewami; bez nich cały las jest ścianą. */
  pnie?(x: number, y: number): readonly Pien[] | undefined
  /** Kraina, zegar i odśnieżone pola: z nich wynika pogoda pod kołami. Bez zegara jest zwykły, suchy dzień. */
  biome?(x: number, y: number): BiomeId
  readonly now?: number
  readonly plowed?: ReadonlyMap<number, number>
  /** Rampa przystani promowej, po której zjeżdża się na prom */
  najazd?(x: number, y: number): 'pieszo' | 'auto' | undefined
  /** Promy z opuszczoną rampą: ich pokład jest przedłużeniem drogi */
  readonly rampy?: Rampy
  /** Przody domów stojących na skos: wchodzą na pola, które poza tym są wolne */
  readonly przody?: Przody
  /** Miejscowość na tym polu, jeśli jakaś jest */
  townAt?(x: number, y: number): object | null | undefined
}

function bridgeOn(view: DriveView, px: number, py: number): BridgeType | undefined {
  if (!isWater(view.kind(Math.floor(px), Math.floor(py)))) return undefined
  const b = bridgeUnder(view, px, py)
  return b && bridgeType(b.type)
}

// --- Nawierzchnia ---

export interface Pace {
  road: boolean
  limit: number
  grip: number
  /** Na wątłym moście każde auto jedzie na palcach */
  slow?: number
  sky?: Jazda
}
const FIELD: Pace = {road: false, ...OFF_ROAD}
/** Nawierzchnie bez nawierzchni: polna, szutrowa i dylówka z bali */
const GRUNTOWE: ReadonlySet<number> = new Set([0, 2, 7])

/** Czy ktoś niedawno przejechał tędy z pługiem */
export const odsniezone = (view: DriveView, x: number, y: number): boolean =>
  !!view.plowed?.size && (view.plowed.get(tileKey(x, y)) ?? 0) > (view.now ?? 0)

/** Pogoda pod kołami na tym polu */
function skyAt(view: DriveView, x: number, y: number, surface: number | null): Jazda | undefined {
  if (view.now === undefined || !view.biome) return undefined
  return jazdaPo(view.biome(x, y), view.now, surface === null ? 2 : GRUNTOWE.has(surface) ? 1 : 0, odsniezone(view, x, y))
}

export const W_MIEJSCOWOSCI = zLicznika(50)
/** Po rampie i po blasze jedzie się powoli, ale równo */
const NA_PROM: Pace = {road: true, limit: W_MIEJSCOWOSCI, grip: 1, slow: 0.35}
const NA_LACZNICY = zLicznika(60)
const NA_WEZLE = zLicznika(110)
/**
 * Ile tu wolno: od tablicy z nazwą miejscowości pięćdziesiąt, choćby droga była nowa i równa. `lacznica` mówi, czy na węźle
 * jedzie się łącznicą, czy na wprost; poza węzłem null.
 */
export const ograniczenie = (
  view: Pick<DriveView, 'townAt'>,
  x: number,
  y: number,
  surface: number,
  lacznica: boolean | null = null
): number =>
  Math.min(
    roadType(surface).limit,
    view.townAt?.(x, y) ? W_MIEJSCOWOSCI : Infinity,
    lacznica === null ? Infinity : lacznica ? NA_LACZNICY : NA_WEZLE
  )

export function paceAt(view: DriveView, px: number, py: number, z = 0): Pace {
  const {x, y} = poleDrogi(view, px, py)
  const deck = z > 0.03 ? view.spis?.na(x, y)[0] : undefined
  const lacznica = view.spis?.lacznica(px, py, z) ?? null
  if (deck) return {road: true, limit: ograniczenie(view, x, y, deck.kind, lacznica), grip: roadType(deck.kind).grip}
  const bridge = bridgeOn(view, px, py)
  const road = view.road(x, y) !== 0
  if (!road && !bridge) {
    if (view.rampy?.pod(px, py) || view.najazd?.(Math.floor(px), Math.floor(py)) === 'auto') return NA_PROM
    const sky = skyAt(view, x, y, null)
    return sky ? {...FIELD, sky} : FIELD
  }
  const surface = road ? view.surface(x, y) : FIELD_ROAD
  return {
    road: true,
    limit: ograniczenie(view, x, y, surface, lacznica),
    grip: roadType(surface).grip,
    slow: bridge?.speed ?? 1,
    sky: skyAt(view, x, y, surface)
  }
}

/** Bez tego dodatku maluch na polnej drodze przegrywałby z biegaczem, a wtedy po co komu auto */
const BOOST = {road: 2.4, field: 1.2}
/** Im gorsza droga, tym więcej z tego dodatku: na polnej około 14%, na asfalcie już prawie nic, żeby dalej było po co budować */
const WYBOJE = 0.36
/** Chodniki są dla kół gorsze od trawy. One dodatku nie mają, bo po chodniku auto ma się wlec. */
const jezdnia = (pace: Pace): boolean => pace.road && pace.grip > OFF_ROAD.grip

/** Najszybciej, jak to auto pojedzie po takiej nawierzchni */
export const topAt = (type: AutoType, pace: Pace): number =>
  (type.speed * pace.grip + (1 - pace.grip) * (pace.road ? BOOST.road : BOOST.field)) *
  (jezdnia(pace) ? 1 + WYBOJE * (1 - pace.grip) ** 2 : 1) *
  (pace.slow ?? 1) *
  (pace.sky?.predkosc ?? 1)

/**
 * Czy auto może tu wjechać. Woda go nie zatrzyma, ale i nie utrzyma, a przed kładką dla pieszych stoją słupki. `las` mówi,
 * czy da się jechać między drzewami: gracz potrafi, a kto jedzie sam albo szuka miejsca do parkowania, ten trzyma się z dala.
 */
export function footing(view: DriveView, px: number, py: number, z = 0, las = view.pnie !== undefined): 'jedzie' | 'woda' | 'stop' {
  const [x, y] = [Math.floor(px), Math.floor(py)]
  // Pół auta wystaje poza oś pasa, dlatego jezdnia jest tu o tyle szersza
  const h = z || view.spis?.na(x, y).length ? view.spis!.stopy(px, py, z, 0.3, 0.11) : 0
  if (h === null) return 'stop'
  if (h > 0.03) return 'jedzie'
  if (!inWorld(x, y)) return 'stop'
  if (view.blocked(x, y)) return view.najazd?.(x, y) === 'auto' ? 'jedzie' : 'stop'
  if (view.przody?.sciana(px, py) || wScianieTunelu(view, px, py)) return 'stop'
  const kind = view.kind(x, y)
  if (isWater(kind)) {
    if (view.rampy?.pod(px, py)) return 'jedzie'
    const bridge = bridgeOn(view, px, py)
    return !bridge ? 'woda' : bridge.carries.includes('auto') ? 'jedzie' : 'stop'
  }
  if (drogaPod(view, px, py)) return 'jedzie'
  // Przy drodze jest wycięty pas pobocza
  return isRock(kind) || (!las && kind === Terrain.FOREST && !przyJezdni(view, x, y)) ? 'stop' : 'jedzie'
}

/** Pasy są na skrzyżowaniach. Na nich nikt nie ginie. */
export function onZebra(view: Pick<TileView, 'road'>, px: number, py: number): boolean {
  const q = drogaPod(view, px, py)
  return q !== null && countDirs(view.road(q.x, q.y)) > 2
}

// --- Prowadzenie ---

export interface Rig {
  x: number
  y: number
  angle: number
  /** Wzdłuż maski; ujemna = wstecz */
  v: number
  /** Poślizg w prawo */
  side: number
  /** Gdzie są koła, a nie gdzie chce ich kierowca */
  wheel: number
  /** Wysokość nad gruntem na estakadzie */
  z?: number
  /** Od 0 do 1: na ile kierowca skręca po swojemu, a nie tak, jak biegnie droga. Liczy to wspomaganie. */
  wola?: number
  /** Od -1 do 1: w którą stronę kierowca skręcał przed chwilą; kto puścił strzałkę w połowie zakrętu, ten dalej w niego wjeżdża */
  zamiar?: number
}

export interface Pedals {
  gas: number
  brake: number
  /** -1 w lewo, 1 w prawo */
  wheel: number
  hand: boolean
  /** Wspomaganie skręcania z ustawień gracza */
  pomoc?: boolean
}

export interface Rolled {
  moved: number
  /** Z jaką prędkością auto wjechało w ścianę; 0 = nie wjechało */
  hit: number
  water: boolean
  /** Koła jadą bokiem: dym i pisk */
  skid: boolean
  /** Jak mocno trzyma krawędź jezdni, od 0 do 1 */
  brzeg: number
}

/** Koło, a nie prostokąt: auto obracające się przy ścianie nie może w niej utknąć */
export const AUTO_RADIUS = 0.17
/** Tyle od środka auta do rogatki, żeby zderzak został po dobrej stronie */
export const BUMPER = 0.3
const BRAKE = 8.5
const REVERSE = 2.4
/** Jak ciasno skręca powoli i jak mocno trzyma się w szybkim łuku */
const TIGHT = 0.32
const CORNER = 12
const SPIN = 3.6

/** Tyle radianów na sekundę skręca auto przy tej prędkości, z kołami do oporu */
export const zwrotnosc = (speed: number, hold = 1): number => Math.min(speed / TIGHT, (CORNER * hold) / Math.max(speed, 0.1), SPIN)

/** O ile auto samo odsunie się od rogu */
const DODGE = [0.04, -0.04, 0.09, -0.09, 0.15, -0.15]

const towards = (from: number, to: number, by: number): number => (from < to ? Math.min(to, from + by) : Math.max(to, from - by))

const fits = (view: DriveView, x: number, y: number, rails: boolean, z = 0): boolean => {
  const open = (px: number, py: number): boolean => {
    const on = footing(view, px, py, z)
    return on === 'jedzie' || (on === 'woda' && !rails)
  }
  return open(x - AUTO_RADIUS, y) && open(x + AUTO_RADIUS, y) && open(x, y - AUTO_RADIUS) && open(x, y + AUTO_RADIUS)
}

/** Czy auto odepchnięte w to miejsce ma się na czym zatrzymać: balustrada mostu trzyma, a ściana nie wpuszcza */
export const shoveable = (view: DriveView, x: number, y: number, z = 0): boolean => fits(view, x, y, true, z)

/** Nadwozie liczone od środka auta; `back` jest ujemny */
export interface Body {
  front: number
  back: number
  half: number
}
/** O tyle przed ścianą zatrzymuje się zderzak: okapy i schodki wystają trochę poza pole budynku */
const ZAPAS = 0.04
/** Tak szybko, w radianach na sekundę, obraca się auto oparte zderzakiem o ścianę */
const PRZY_SCIANIE = 2

/**
 * Wyjmuje zderzaki ze ściany i mówi, z jaką prędkością w nią weszły. Samo auto jest kołem, żeby nigdzie nie utknęło, więc
 * bez tego w dom wjeżdżałaby maska, a ciężarówka po kabinę. Gdy nie ma dokąd się odsunąć, wszystko zostaje tak, jak było:
 * lepszy zderzak w ścianie niż kierowca w pułapce.
 */
export function odsunOdSciany(r: Rig, body: Body, view: DriveView, most: number): number {
  let hit = 0
  for (const along of [body.front + ZAPAS, body.back - ZAPAS]) {
    for (const side of [-body.half, body.half]) {
      const [c, s] = [Math.cos(r.angle), Math.sin(r.angle)]
      const [px, py] = [r.x + c * along - s * side, r.y + s * along + c * side]
      const [tx, ty] = [Math.floor(px), Math.floor(py)]
      const wall = (x: number, y: number): boolean => !view.spis?.na(x, y).length && footing(view, x + 0.5, y + 0.5) === 'stop'
      if (!wall(tx, ty) || drogaPod(view, px, py)) continue
      // Najkrótsza droga na wolne pole albo na jezdnię, która ścina róg tego pola, zawsze w stronę środka auta
      const [ox, oy] = [r.x < px ? tx - px : tx + 1 - px, r.y < py ? ty - py : ty + 1 - py]
      const ways: [number, number][] = []
      if (Math.floor(r.x) !== tx && !wall(tx + Math.sign(ox), ty)) ways.push([ox, 0])
      if (Math.floor(r.y) !== ty && !wall(tx, ty + Math.sign(oy))) ways.push([0, oy])
      const skos = doSkosu(view, px, py)
      if (skos && skos.x * (r.x - px) + skos.y * (r.y - py) > 0) ways.push([skos.x, skos.y])
      const [way, obok] = ways.toSorted((a, b) => Math.hypot(a[0], a[1]) - Math.hypot(b[0], b[1]))
      if (!way) continue
      const far = Math.hypot(way[0], way[1])
      const push = ([wx, wy]: (typeof ways)[0], len: number, by: number): boolean => {
        const [nx, ny] = [r.x + (wx * by) / (len || 1), r.y + (wy * by) / (len || 1)]
        if (!shoveable(view, nx, ny)) return false
        r.x = nx
        r.y = ny
        return true
      }
      if (!push(way, far, Math.min(far + 1e-4, most))) continue
      // Zahaczony tylko róg domu: auto zsuwa się na bok, zamiast stać przed nim z gazem w podłodze
      const bok = obok ? Math.hypot(obok[0], obok[1]) : Infinity
      if (obok && bok < body.half * 1.5) push(obok, bok, Math.min(bok + 1e-4, most / 2))
      const [ux, uy] = [way[0] / (far || 1), way[1] / (far || 1)]
      const speed = -((c * r.v - s * r.side) * ux + (s * r.v + c * r.side) * uy)
      if (speed > 0) hit = Math.max(hit, speed)
      // Kto otarł się rogiem, tego ściana ustawia wzdłuż siebie
      const across = uy * c - ux * s
      r.angle += Math.sign(along) * across * Math.min(0.05, (far * 0.5) / Math.abs(along))
    }
  }
  return hit
}

/** Jedna klatka jazdy; zmienia `r`. Bez `body` auto jest samym kołem. */
export function roll(r: Rig, p: Pedals, type: AutoType, view: DriveView, dt: number, empty = false, body?: Body): Rolled {
  // Zburzona estakada stawia auto na ziemi
  const z = view.spis?.poziom(r.x, r.y, r.z ?? 0) ?? 0
  const pace = paceAt(view, r.x, r.y, z)
  const top = topAt(type, pace)
  const hold = pace.sky?.przyczepnosc ?? 1
  const brake = BRAKE * (pace.sky?.hamulec ?? 1)
  let mocniej = 1
  if (p.pomoc) {
    const pomoc = wspomagaj(view, r, p, z, zwrotnosc(Math.abs(r.v), hold), dt)
    mocniej = pomoc.mocniej
    p = {...p, gas: pomoc.gas, brake: pomoc.brake, wheel: pomoc.wheel}
  }
  r.wheel = towards(r.wheel, p.wheel, dt * (Math.abs(p.wheel) < Math.abs(r.wheel) ? 9 : 5.5))

  if (p.gas > 0 && !empty) {
    if (r.v < 0) r.v = Math.min(0, r.v + brake * p.gas * dt)
    else if (r.v < top) r.v = Math.min(top, r.v + type.acc * p.gas * (1.25 - (r.v / top) * 0.85) * dt)
  }
  if (p.brake > 0) {
    if (r.v > 0.05) r.v = Math.max(0, r.v - brake * p.brake * dt)
    else if (!empty) r.v = Math.max(-Math.min(REVERSE, top * 0.6), r.v - Math.max(2, type.acc * 0.7) * p.brake * dt)
  }
  if (!p.gas && !p.brake) r.v = towards(r.v, 0, (0.9 + Math.abs(r.v) * 0.12) * dt)
  // Z autostrady w pole: trawa hamuje sama
  if (r.v > top) r.v = Math.max(top, r.v - (2.5 + (r.v - top) * 2) * dt)
  if (p.hand) r.v = towards(r.v, 0, 3.6 * dt)

  const speed = Math.abs(r.v)
  const rate = zwrotnosc(speed, hold) * (p.hand ? 1.4 : mocniej)
  const by = r.wheel * rate * Math.sign(r.v) * dt
  r.angle += by
  // Pęd zostaje tam, gdzie był, a dopiero opony ciągną go za maską
  const [c, s] = [Math.cos(by), Math.sin(by)]
  ;[r.v, r.side] = [r.v * c + r.side * s, r.side * c - r.v * s]
  // Na lodzie bok ucieka dalej: opony łapią drogę dopiero po chwili
  r.side *= Math.exp(-dt * (p.hand ? 2.2 : pace.road ? 13 : 7) * hold ** 1.6)

  const [fx, fy] = [Math.cos(r.angle), Math.sin(r.angle)]
  let dx = (fx * r.v - fy * r.side) * dt
  let dy = (fy * r.v + fx * r.side) * dt
  const out: Rolled = {moved: 0, hit: 0, water: false, skid: Math.abs(r.side) > 0.9 || (p.brake > 0.8 && r.v > 5), brzeg: 0}
  const [x, y] = [r.x, r.y]
  const mur = view.spis?.barierka(x, y, x + dx, y + dy, z, !!view.townAt?.(Math.floor(x), Math.floor(y)))
  if (mur) {
    // Barierka jest po to, żeby po niej jechać dalej: auto szoruje bokiem, a maska sama ustawia się wzdłuż
    const wzdluz = Math.cos(mur.angle - r.angle) < 0 ? mur.angle + Math.PI : mur.angle
    const skos = Math.sin(wzdluz - r.angle)
    ;[dx, dy] = [mur.x - x, mur.y - y]
    out.hit = Math.abs(r.v * skos) > 1 ? Math.abs(r.v * skos) : 0
    out.skid = true
    r.angle += skos * Math.min(1, dt * 7)
    r.v *= Math.max(0, 1 - (0.5 + 5 * Math.abs(skos)) * dt)
    r.side *= 0.5
  } else {
    const brzeg = prowadz(view, r, z, dx, dy, dt, body?.half)
    if (brzeg) {
      ;[dx, dy] = [brzeg.dx, brzeg.dy]
      out.brzeg = brzeg.sila
    }
  }
  // Z brzegu wjeżdża się do wody samemu, ale z mostu nie, bo ma balustradę
  const rails = z < 0.03 && isWater(view.kind(Math.floor(x), Math.floor(y)))
  // Ktoś mógł postawić dom na aucie: wtedy wolno wyjechać w każdą stronę
  const free = !fits(view, x, y, rails, z)
  const ok = (nx: number, ny: number): boolean => {
    if (barred(view, {x, y}, {x: nx, y: ny}, view.now ?? 0, BUMPER)) return false
    if (fits(view, nx, ny, rails, z)) return true
    const on = free ? footing(view, nx, ny, z) : 'stop'
    return on === 'jedzie' || (on === 'woda' && !rails)
  }
  // Róg domu zahaczony lusterkiem odsuwa auto, zamiast stawiać je dęba
  const dodge = ok(x + dx, y + dy) ? 0 : DODGE.find(s => ok(x + dx * 2 - fy * s, y + dy * 2 + fx * s) && ok(x - fy * s, y + fx * s))
  if (dodge === 0) {
    r.x += dx
    r.y += dy
  } else if (dodge !== undefined && !free) {
    const by = Math.sign(dodge) * Math.min(Math.abs(dodge), 1.5 * dt)
    if (ok(x - fy * by, y + fx * by)) {
      r.x -= fy * by
      r.y += fx * by
    }
    r.v *= Math.exp(-dt * 2)
  } else {
    out.hit = Math.hypot(r.v, r.side)
    const along = ok(x + dx, y) ? 'x' : ok(x, y + dy) ? 'y' : null
    // O ścianę auto się szoruje, a czołem odbija
    const kept = along === 'x' ? Math.abs(dx) : along === 'y' ? Math.abs(dy) : 0
    const part = kept / Math.max(1e-6, Math.hypot(dx, dy))
    if (along === 'x') r.x += dx
    else if (along === 'y') r.y += dy
    out.hit *= 1 - part
    r.v = part > 0.35 ? r.v * (1 - (1 - part) * Math.min(1, dt * 9)) : -r.v * 0.22
    r.side *= 0.5
  }
  if (body && z < 0.03) {
    const speed = Math.hypot(r.v, r.side)
    const hit = odsunOdSciany(r, body, view, (speed + 2) * dt)
    if (hit) {
      // Czołem auto się odbija, a kto skręca, ten szoruje zderzakiem po ścianie i zakręt jednak bierze
      const part = hit / Math.max(speed, 1e-6)
      const skreca = Math.abs(r.wheel) > 0.3
      out.hit = Math.max(out.hit, hit * part)
      if (part > 0.75 && !skreca) r.v *= -0.22
      else r.v *= 1 - part * Math.min(1, dt * 6)
      r.angle += r.wheel * Math.sign(r.v) * PRZY_SCIANIE * dt
      r.side *= 0.5
    }
    out.hit = Math.max(out.hit, odPni(r, body, view, (px, py) => shoveable(view, px, py), (speed + 2) * dt))
  }
  out.moved = Math.hypot(r.x - x, r.y - y)
  r.z = view.spis?.krok(x, y, z, r.x, r.y, 0.3, 0.11) ?? z
  out.water = footing(view, r.x, r.y, r.z) === 'woda'
  return out
}

// --- Paliwo ---

export interface FuelInfo {
  name: string
  /** Co przynosi się na piechotę, gdy zabraknie */
  can: string
  /** Złotych za tyle paliwa, ile wystarcza na jedno pole */
  per: number
  /** Ile sekund trwa napełnienie od zera. Prąd liczy się w godzinach i ma swoją tabelę w ladowanie.ts. */
  seconds?: number
  verb: string
}

export const FUELS: Readonly<Record<Fuel, FuelInfo>> = {
  benzyna: {name: 'Benzyna', can: 'kanister', per: 0.05, seconds: 12, verb: 'Zatankuj'},
  prad: {name: 'Prąd', can: 'powerbank', per: 0.02, verb: 'Podłącz'},
  wodor: {name: 'Wodór', can: 'butla', per: 0.09, seconds: 5, verb: 'Zatankuj'}
}
/** Tyle baku daje jeden kanister */
export const CAN_FILLS = 0.15

/** Jaka część baku poszła na przejechane pola. But w podłodze i orane pole piją więcej. */
export const burn = (type: AutoType, moved: number, v: number, pace: Pace): number =>
  (moved / type.range) *
  (0.85 + clamp(Math.abs(v) / type.speed, 0, 1) ** 2 * 0.95) *
  (pace.road ? 1 : 1.4) *
  (pace.sky?.spalanie[type.fuel] ?? 1)

export const fillCost = (type: AutoType, part: number, margin = 0): number => type.range * FUELS[type.fuel].per * part * (1 + margin)

// --- Kupno i laweta ---

/** Prowizja, gdy właściciel budynku jeszcze żadnej nie ustawił */
export const MARGIN = 0.15
/** Kto kupuje u siebie albo od gminy, prowizji nie płaci */
export const marginFor = (b: {owner: number | null; margin?: number}, me: number): number =>
  b.owner === null || b.owner === me ? 0 : clamp(b.margin ?? MARGIN, 0, 0.6)

export type ForSale = AutoType & {price: number}
interface Dealer {
  cars: (a: ForSale) => boolean
  /** Ile razy drożej niż w katalogu. Nigdy poniżej 0.7, bo wtedy opłacałoby się kupować i od razu oddawać. */
  rate?: number
  /** Tyle aut stoi na raz, a co dzień są to inne auta po innych cenach */
  daily?: number
  /** Ile jest w baku; zwykle trochę ponad połowę, bo handlarz też musi z czegoś żyć */
  fuel?: number
}

/** Tego nie postawi u siebie nikt, kto ma dywan w salonie */
const ODD = new Set('wanna bananowoz hotrod foodtruck lodziarka karawan karetka monster limuzyna buggy bolid'.split(' '))
const heavy = (a: AutoType): boolean => a.body === 'ciezarowka' || a.body === 'maszyna'
const plain = (a: AutoType): boolean => !heavy(a) && !ODD.has(a.id)

/** Kto sprzedaje które auta. Każde musi stać na którymś placu. */
const DEALERS: Readonly<Record<string, Dealer>> = {
  komis: {cars: a => a.fuel === 'benzyna' && a.price <= 12_000},
  'komis-mietka': {cars: a => a.fuel === 'benzyna' && a.price <= 30_000, rate: 0.9, fuel: 0.06},
  gielda: {cars: a => a.price <= 70_000, daily: 9},
  // Auta po firmach: większe i droższe niż w komisie, taniej niż nowe, a w baku zostało tyle, co na dojazd
  salon: {cars: a => a.fuel === 'benzyna' && a.price > 12_000 && a.price <= 130_000 && plain(a), rate: 0.88, fuel: 0.25},
  'salon-popularny': {
    cars: a => ['maluch', 'kompakt', 'sedan', 'kombi'].includes(a.body) && a.price > 3000 && a.price <= 90_000 && plain(a),
    rate: 0.96
  },
  'salon-rolniczy': {cars: a => (a.body === 'maszyna' && a.id !== 'monster') || a.id === 'kombajn' || a.id === 'tarpan'},
  'salon-dostawczy': {cars: a => a.body === 'van' || a.body === 'pickup' || (a.body === 'ciezarowka' && a.id !== 'kombajn'), rate: 0.95},
  'salon-teren': {cars: a => a.body === 'suv' || a.body === 'pickup' || a.id === 'buggy' || a.id === 'monster', rate: 0.97},
  'salon-dziwny': {cars: a => ODD.has(a.id) || ['multipla', 'cyberklocek', 'delorean', 'wodnik', 'kaczka'].includes(a.id)},
  'salon-klasyk': {
    cars: a => a.body === 'klasyk' || 'maluch duzyfiat lada nyska polonez kamper ogorek mini'.split(' ').includes(a.id),
    rate: 1.05,
    fuel: 0.9
  },
  'salon-prad': {cars: a => a.fuel !== 'benzyna' && a.body !== 'maszyna'},
  'salon-teslunia': {cars: a => a.id.startsWith('teslunia') || a.id === 'cyberklocek', rate: 0.94, fuel: 1},
  'salon-sport': {cars: a => a.body === 'sportowe' || a.body === 'hiper', rate: 0.97},
  'salon-lux': {cars: a => a.price > 60_000 && !heavy(a)},
  'salon-premium': {cars: a => a.price >= 105_000 && plain(a) && a.body !== 'kanciak', rate: 0.95, fuel: 1}
}

const gears = new Map(
  Object.entries(SHELVES).map(([id, list]) => [id, list.filter(i => i.startsWith('gear:')).map(i => i.slice(5) as GearId)])
)
/** Osobiste pojazdy sprzedawane w tym budynku */
export const gearsAt = (building: string): readonly GearId[] => gears.get(building) ?? []
/** Czy kupuje się tu coś, na czym albo w czym się jeździ */
export const isDealer = (building: string): boolean => Object.hasOwn(DEALERS, building) || gearsAt(building).length > 0
/** Salon z obrotnicą i jazdą próbną. Sklep sportowy też ma rowery, ale między piłkami a dresami. */
export const isSalon = (type: BuildingType): boolean => type.shelf === 'motoryzacja' && isDealer(type.id)

/** Gdzie właściciel sam ustala prowizję od zakupów */
export const hasMargin = (type: BuildingType): boolean =>
  type.group === 'sklep' || type.group === 'paliwo' || type.shelf === 'motoryzacja'
/** Prowizja na start: przy pojazdach i paliwie jakaś jest, zwykły sklep zaczyna bez niej */
export const startMargin = (type: BuildingType): number => (type.fuel || type.shelf === 'motoryzacja' ? MARGIN : 0)

/** Co dzień na giełdzie stoi co innego, a na każdej z nich jeszcze co innego */
export const marketDay = (shop: number, time: number): number => hash(shop, Math.floor(time / DAY_MS))

/**
 * Auta stojące na placu tego budynku, od najtańszego, z ceną tego placu. Pusta lista = tu aut nie sprzedają.
 * `day` to `marketDay`; bez niego giełda pokazuje wszystko, co się na niej trafia.
 */
export function carsAt(building: string, day?: number): ForSale[] {
  const dealer = DEALERS[building]
  if (!dealer) return []
  let list = AUTO_LIST.filter((a): a is ForSale => a.price !== null).filter(dealer.cars)
  let rate = (_i: number): number => dealer.rate ?? 1
  if (dealer.daily && day !== undefined) {
    const luck = new Map(list.map((a, i) => [a, hash(day, i)]))
    list = list.sort((a, b) => luck.get(a)! - luck.get(b)!).slice(0, dealer.daily)
    rate = i => 0.78 + (hash(day, i, 5) % 28) / 100
  }
  return list.map((a, i) => ({...a, price: Math.round((a.price * rate(i)) / 10) * 10})).sort((a, b) => a.price - b.price)
}
/** Ile paliwa zostawia w baku ten handlarz */
export const fuelAt = (building: string): number => DEALERS[building]?.fuel ?? 0.6

export const resale = (type: AutoType): number => Math.round((type.price ?? 0) * 0.5)
/** Salon daje za stare auto więcej niż ogłoszenie, bo sprzedaje przy tym nowe */
export const tradeIn = (type: AutoType): number => Math.round((type.price ?? 0) * 0.6)
/** Tak blisko salonu musi stać auto oddawane w rozliczeniu */
export const TRADE_REACH = 9

/** Jazda próbna: ile trwa i jak daleko od salonu wolno odjechać */
export const TRIAL_MS = 60_000
export const TRIAL_REACH = 26
/** Bez względu na odległość, żeby cenę dało się pokazać przed wezwaniem */
export const towPrice = (type: AutoType): number => Math.round(Math.min(600, 50 + (type.price ?? 0) * 0.02))

/** Ile miejsca przy krawężniku zajmuje auto razem z odstępem */
export const placeFor = (type: AutoType): number => (type.body === 'ciezarowka' || type.body === 'limuzyna' ? 1.4 : 0.72)

/** Od środka auta do ściany budynku; 0 = auto stoi pod jego dachem */
export function farFrom(type: BuildingType, b: {x: number; y: number; turn?: number}, px: number, py: number): number {
  let best = Infinity
  for (const c of cellsOf(type, b.turn)) {
    const dx = px - clamp(px, b.x + c.x, b.x + c.x + 1)
    const dy = py - clamp(py, b.y + c.y, b.y + c.y + 1)
    best = Math.min(best, Math.hypot(dx, dy))
  }
  return best
}
/** Tak daleko sięga wąż dystrybutora */
export const HOSE = 1.3
/** Tak blisko trzeba podejść, żeby wsiąść albo dolać z kanistra */
export const DOOR = 1.5

/** Wyróżnik i ciąg dalszy, które razem coś znaczą, a na końcu numer, żeby się nie powtarzały */
const PLATES = [
  'KR OWA',
  'PO RSZE',
  'BI DA',
  'SK LEP',
  'GD ZIE',
  'KT OTO',
  'LU ZIK',
  'RZ ESZA',
  'WE SELE',
  'ZS YP',
  'OP ONA',
  'EL EGANT',
  'TK ACZ',
  'CB RADIO',
  'PO TOP',
  'KL APEK',
  'ST OP',
  'GR UZ',
  'GR ZYB',
  'SZ ROT',
  'BO LID',
  'KO NIEC',
  'FU RA',
  'BR UM',
  'WJ AZD',
  'ZA KRET',
  'PI EROG',
  'KO GUT',
  'RD ZA',
  'SM OK',
  'DY MEK',
  'NO GI',
  'SW OJ',
  'CH RUP',
  'OL EJ',
  'ZG RZYT'
] as const
export const plateOf = (n: number): string => `${PLATES[hash(n, 7) % PLATES.length]!} ${10 + (hash(n, 13) % 90)}`

// --- Przewinienia ---

/** Od tej prędkości spotkanie z pieszym kończy się szpitalem */
export const RUN_OVER = 3
/** O ile szybciej niż na znaku; policjant też człowiek, więc trochę wolno */
export const overLimit = (v: number, limit: number): number => Math.max(0, v - limit * 1.1 - 0.4)

export const PICK_MS = 4000
/** Skradzione auto wraca samo, żeby nikt niczego nie stracił na zawsze */
export const STOLEN_MS = 10 * 60_000
/** Tyle spokoju ma ktoś, komu właśnie coś ukradziono */
export const THEFT_PAUSE_MS = 45 * 60_000

const FINES: Readonly<Record<Crime, {base: number; part: number; most: number}>> = {
  predkosc: {base: 100, part: 0.015, most: 1500},
  kradziez: {base: 400, part: 0.05, most: 8000},
  potracenie: {base: 600, part: 0.06, most: 10_000},
  ucieczka: {base: 200, part: 0.03, most: 4000},
  wymuszenie: {base: 150, part: 0.02, most: 2500},
  podprad: {base: 200, part: 0.025, most: 3000},
  staranowanie: {base: 300, part: 0.035, most: 5000}
}
/** Mandat boli bogatego tak samo jak biednego, ale nigdy nie bierze więcej, niż jest w portfelu */
export function fineFor(crimes: Iterable<Crime>, money: number): number {
  const purse = Math.max(0, Math.floor(money))
  let sum = 0
  for (const c of crimes) sum += Math.min(FINES[c].most, FINES[c].base + purse * FINES[c].part)
  return Math.min(purse, Math.round(sum))
}

/** Najcięższe przewinienie trafia na ekran */
export const CRIMES: readonly Crime[] = ['potracenie', 'kradziez', 'staranowanie', 'ucieczka', 'podprad', 'wymuszenie', 'predkosc']

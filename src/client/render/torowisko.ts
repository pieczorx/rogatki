import {countDirs, type Dir, dirsOf, DX, DY, isDiagonal, opposite, tileKey, turnBetween} from '../../shared/geo.ts'
import {carAt, carMask} from '../../shared/drogi.ts'
import {hash} from '../../shared/random.ts'
import {stopTypeOf} from '../../shared/catalog/przystanki.ts'
import {czytaj} from '../../shared/pasy.ts'
import {naWysepce, type Uklad, ukladAt} from '../../shared/pierwszenstwo.ts'
import {naPrzeciw, polaDrugiego, polaToru, type Stojacy} from '../../shared/przystanki.ts'
import type {StationInfo} from '../../shared/protocol.ts'
import {isWater} from '../../shared/worldgen.ts'
import {world} from '../world.ts'
import {Shape, shade, type Vec} from './kit.ts'
import {beside, cut, evenly, type Knot, knotAt, lengthOf, sweep} from './line.ts'
import {ASPHALT} from './models/nawierzchnie.ts'
import {KRAWEZNIK} from './models/stations-autobus.ts'
import {PERON, TOP} from './models/stations-czesci.ts'
import type {Czesc} from './models/stations.ts'
import {NABRZEZE} from './models/stations-woda.ts'
import {CARRIER, GAUGE, RAIL_TOP, WIRE_LEVEL} from './models/rails.ts'
import {stick} from './models/tools.ts'
import {levelOf, type Pen} from './tracks.ts'

/**
 * Tramwaj w ulicy. Szyny leżą równo z jezdnią, więc cały tramwaj jedzie niżej niż po własnym torowisku.
 * Zjazd z jednego na drugie mieści się w całości na polu poza ulicą, dlatego w asfalcie nic nie wystaje.
 */

/** Główka szyny w jezdni: tyle nad asfaltem, żeby nie zlała się z farbą na pasach */
const SZYNA = ASPHALT + 0.007
/** O tyle niżej jedzie się ulicą */
export const ZANURZENIE = RAIL_TOP - SZYNA

export const ulica = (x: number, y: number): Uklad | null => ukladAt(world, x, y)
const dol = (x: number, y: number): number => {
  const u = ulica(x, y)
  return u && u !== 'wydzielone' ? -ZANURZENIE : 0
}

/** Obniżenie toru na krawędzi `d` tego pola */
const naKrawedzi = (x: number, y: number, d: Dir): number => Math.min(dol(x, y), dol(x + DX[d], y + DY[d]))

/** Obniżenie toru pod kołem */
export function obnizenieW(px: number, py: number, angle: number): number {
  const [x, y] = [Math.floor(px), Math.floor(py)]
  const here = dol(x, y)
  if (here) return here
  let along = (px - x - 0.5) * Math.cos(angle) + (py - y - 0.5) * Math.sin(angle)
  let d = Math.round((angle * 4) / Math.PI) + 2
  if (along < 0) {
    along = -along
    d += 4
  }
  d = ((d % 8) + 8) % 8
  return naKrawedzi(x, y, d as Dir) * Math.min(1, along / (d & 1 ? Math.SQRT1_2 : 0.5))
}

/** Ta sama linia na wysokości, na której naprawdę leżą szyny */
export function obnizona(line: readonly Knot[], x: number, y: number, a: Dir | null, b: Dir): Knot[] {
  const here = dol(x, y)
  const [ea, eb] = [a === null ? here : naKrawedzi(x, y, a), naKrawedzi(x, y, b)]
  if (ea === here && eb === here) return here ? line.map(k => ({...k, y: k.y + here})) : [...line]
  const fine = cut(line, 6)
  return fine.map((k, i) => {
    const t = i / 6
    const down = a === null ? here + (eb - here) * t : t < 0.5 ? ea + (here - ea) * t * 2 : here + (eb - here) * (t - 0.5) * 2
    return {...k, y: k.y + down}
  })
}

/** O ile dalej niż na zwykłej ulicy leży krawężnik. W alei skrajny pas kończy się przed krawędzią pola, więc przystanek podchodzi do niego. */
function doKraweznika(s: Stojacy): number {
  const z = s.layer === 'bus' ? czytaj(world.pasy(s.x, s.y)) : null
  return z?.rola === 'prosta' ? z.przekroj.half - (z.przekroj.wide - 1) / 2 - KRAWEZNIK : 0
}

/** Jak daleko w stronę peronu leży drugi tor albo drugi krawężnik; ujemnie, gdy po przeciwnej stronie */
function dalej(s: Stojacy): number | null {
  const twin = naPrzeciw(world, s)
  return twin && ((twin.x - s.x) * DX[s.side] + (twin.y - s.y) * DY[s.side]) / Math.hypot(DX[s.side], DY[s.side])
}

export interface Ustawiony {
  /** Która część modelu stoi po stronie peronu */
  part?: Czesc | undefined
  /** Wysokość toru albo jezdni, od której liczy się model */
  up: number
  /** Przesunięcie w stronę peronu */
  bok: number
  /** To, co stoi po drugiej stronie; `obrot` stawia je tyłem do przodu */
  drugi: {part: Czesc; bok: number; up: number; obrot: boolean} | null
}

/** Z jakich części składa się przystanek w tym miejscu i gdzie one stoją */
export function modelNa(s: Stojacy): Ustawiony {
  // Brzeg jest płaski, a pomost przystani leży na jego wysokości
  if (s.layer === 'woda') return {up: 0, bok: 0, drugi: null}
  const level = levelOf(s.x, s.y)
  // Wąskie modele stoją na jezdni, a własne torowisko leży od niej wyżej
  const lift = s.layer === 'tram' && ulica(s.x, s.y) === 'wydzielone' ? ZANURZENIE : 0
  const far = dalej(s)
  const kind = stopTypeOf(s)
  if (s.layer === 'bus') {
    const bok = doKraweznika(s)
    return {up: level, bok, drugi: far === null ? null : {part: 'naprzeciw', bok: far - bok, up: 0, obrot: true}}
  }
  if (s.layer === 'rail' && kind.uklad === 'dwa' && isDiagonal(s.axis)) return {part: 'skos', up: level, bok: 0, drugi: null}
  if (s.layer === 'rail')
    return {up: level, bok: 0, drugi: far !== null && kind.uklad === 'wyspa' ? {part: 'naprzeciw', bok: 0, up: 0, obrot: false} : null}
  const drugi = far !== null && far < 0 ? {part: 'drugi' as const, bok: far, up: s.waski ? 0 : lift, obrot: true} : null
  if (!s.waski) return {up: level, bok: 0, drugi}
  return {part: naWysepce(world, s) ? 'wyspa' : far === null ? 'jeden' : 'para', up: level + lift, bok: 0, drugi}
}

interface Peron {
  /** Wysokość nad torem i odległość od niego, na której stoją ludzie, oraz ile miejsca mają w głąb */
  up: number
  od: number
  gleb: number
  /** Połowa pasa pośrodku, którym na prom wjeżdżają auta: nikt na nim nie czeka */
  wolne?: number
}
/** Gdzie stoją ludzie po jednej i po drugiej stronie; `far` to odległość drugiego toru w stronę peronu */
export function perony(s: Stojacy): {pierwszy: Peron; drugi: (Peron & {far: number}) | null} {
  const kind = stopTypeOf(s)
  if (s.layer === 'woda') return {pierwszy: {up: NABRZEZE, od: 0.58, gleb: 0.28, wolne: kind.auta ? 0.55 : 0}, drugi: null}
  const far = dalej(s)
  const waski = {up: PERON + (s.layer === 'bus' || dol(s.x, s.y) ? 0 : ZANURZENIE), od: 0.36, gleb: 0.1}
  if (s.layer === 'bus') {
    const bok = doKraweznika(s)
    const [od, gleb] = kind.zatoka ? [0.8, 0.22] : kind.deep ? [0.36, 0.26] : [0.36, 0.1]
    return {pierwszy: {up: PERON, od: od + bok, gleb}, drugi: far === null ? null : {up: PERON, od: 0.36 + bok, gleb: 0.1, far}}
  }
  const pierwszy = s.waski ? waski : {up: TOP, od: 0.42, gleb: 0.3}
  return {pierwszy, drugi: far === null ? null : {...(s.layer === 'tram' ? waski : pierwszy), far}}
}

/** Pola ulic, na których chodnik zajmuje przystanek: drzewa i słupy ogłoszeniowe muszą poszukać innego miejsca */
export function chodnikiPrzystankow(): ReadonlySet<number> {
  const out = new Set<number>()
  for (const s of world.stations.values()) {
    if (s.layer === 'rail') continue
    const twin = naPrzeciw(world, s)
    if (s.waski || s.layer === 'bus') for (const p of polaToru(s)) out.add(tileKey(p.x, p.y))
    if (twin) for (const p of polaDrugiego(s, twin)) out.add(tileKey(p.x, p.y))
  }
  return out
}

/** Przystanek tramwajowy na wysepce w alei */
export function wysepkaNa(x: number, y: number): StationInfo | undefined {
  const s = world.stationOn(x, y)
  return s?.waski && s.layer === 'tram' ? s : undefined
}

const near = (v: number): number => Math.round(v * 64)

/** Szyny w asfalcie albo w kostce: zalewa, rowek na obrzeże koła i wypolerowana główka. Żadnych podkładów ani tłucznia. */
export function szynyWJezdni(s: Shape, line: readonly Knot[], kostka: boolean, lift: number): void {
  const bend = line.length > 4
  const knots = bend ? cut(line, 8) : [...line]
  const up = ASPHALT + lift
  const strip = (from: number, to: number, high: number, color: string): void =>
    sweep(
      s,
      knots,
      [
        [from, up + high],
        [to, up + high]
      ],
      color
    )
  s.look({season: 'odsniezany', gloss: 0.15})
  if (kostka) {
    // Bruk między szynami układał ktoś inny niż resztę ulicy
    const n = Math.max(3, Math.round(lengthOf(line) / 0.09))
    const rows = cut(line, n)
    for (const [k, [from, to]] of (
      [
        [-GAUGE + 0.03, -0.045],
        [-0.04, 0.04],
        [0.045, GAUGE - 0.03]
      ] as const
    ).entries())
      for (let i = 1; i < rows.length; i++) {
        const [p, q] = [rows[i - 1]!, rows[i]!]
        const h = hash(near(p.x) + k, near(p.z), 44)
        const gap = 0.006
        const at = (o: Knot, side: number, ahead: number): Vec => beside(o, side, up + 0.0025, ahead)
        s.quad(at(p, from, gap), at(p, to, gap), at(q, to, 0), at(q, from, 0), shade('#8f8a86', 0.86 + (h % 7) * 0.045))
      }
  } else {
    // Pas po ostatnim remoncie torów i poprzeczne szwy
    strip(-0.215, 0.215, 0.0018, '#565964')
    if (!bend)
      for (const k of evenly(line, 0.5)) {
        const at = (side: number, ahead: number): Vec => beside(k, side, up + 0.0026, ahead)
        s.quad(at(-0.215, -0.005), at(0.215, -0.005), at(0.215, 0.005), at(-0.215, 0.005), '#3d404a')
      }
  }
  for (const k of [-1, 1]) {
    const rail = k * GAUGE
    const band = (from: number, to: number, high: number, color: string): void =>
      strip(Math.min(rail + k * from, rail + k * to), Math.max(rail + k * from, rail + k * to), high, color)
    band(-0.036, 0.022, 0.0034, '#33353e')
    band(-0.027, -0.0125, 0.0046, '#17181d')
    s.look({season: 'czysty', gloss: 0.95})
    band(-0.012, 0.012, SZYNA - ASPHALT, '#dfe5ec')
    band(-0.034, -0.028, 0.0058, '#a7aeb8')
    s.look({season: 'odsniezany', gloss: 0.15})
  }
  s.look()
}

/** Zwrotnica w bruku: skrzynka z klapą między szynami i iglica przy jednej z nich */
export function zwrotnicaWBruku(s: Shape, line: readonly Knot[], fromEnd: boolean): void {
  const l = lengthOf(line)
  const k = knotAt(line, fromEnd ? l - 0.14 : 0.14)
  const up = ASPHALT + 0.0085
  const plate = (side: number, w: number, long: number, high: number, color: string): void => {
    const at = (z: number, ahead: number): Vec => beside(k, side + z, up + high, ahead)
    s.quad(at(-w, -long), at(w, -long), at(w, long), at(-w, long), color)
  }
  s.look({season: 'odsniezany', gloss: 0.6})
  plate(0, 0.06, 0.075, 0, '#4a4e59')
  plate(0, 0.05, 0.065, 0.0012, '#7d8490')
  for (const z of [-0.03, 0, 0.03]) plate(z, 0.004, 0.05, 0.0024, '#4a4e59')
  plate(GAUGE - 0.024, 0.005, 0.12, 0.001, '#c9d0d9')
  s.look()
}

// --- Drut nad ulicą ---

/** Poprzeczna lina: na niej wisi drut, gdy na środku ulicy nie ma gdzie wkopać słupa */
export function wisiNadUlica(x: number, y: number, mask: number): boolean {
  // Przy torze w poprzek drogi lina biegłaby wzdłuż niej, a słupy stanęłyby na pasach
  if (!world.road(x, y) || isWater(world.kind(x, y)) || world.naZiemi('rail', x, y) || ulica(x, y) !== 'jezdnia') return false
  if (countDirs(carMask(world, x, y)) > 2) return false
  const dirs = dirsOf(mask)
  if (dirs.length !== 2) return false
  const [a, b] = dirs as [Dir, Dir]
  if (opposite(a) !== b) return Math.abs(turnBetween(opposite(a), b)) < 3
  return !isDiagonal(a) && ((a === 0 ? y : x) & 1) === 0
}

const LINA = '#2e3138'
const SLUP = '#2f5d4a'
/** Tu przy zwykłej kamienicy zaczyna się mur */
const MUR = 0.53
const CHODNIK = 0.47

/** Rozeta na murze: żeliwny kwiatek, za który trzyma się cała trakcja */
function rozeta(s: Shape, k: Knot, side: number, up: number): void {
  s.look({season: 'odsniezany'})
  const at = (r: number, i: number, out: number): Vec =>
    beside(k, side - Math.sign(side) * out, up + Math.sin((i / 8) * Math.PI * 2) * r, Math.cos((i / 8) * Math.PI * 2) * r)
  for (const [r, out, color] of [
    [0.05, 0.002, '#39424e'],
    [0.034, 0.008, '#c9a24a']
  ] as const)
    for (let i = 0; i < 8; i++) {
      const [p, q, c] = [at(r, i, out), at(r, i + 1, out), at(0, 0, out)]
      s.tri(p, q, c, color).tri(q, p, c, color)
    }
  s.look()
}

function slup(s: Shape, k: Knot, side: number): void {
  const [x, y, z] = beside(k, side, 0)
  s.look({season: 'odsniezany'})
  s.cylinder(x, y - 0.3, z, 0.026, CARRIER.high + 0.42, SLUP, {r2: 0.016, sides: 6})
  s.cylinder(x, y + 0.04, z, 0.038, 0.17, shade(SLUP, 0.8), {r2: 0.029, sides: 6})
  s.ico(x, y + CARRIER.high + 0.14, z, 0.026, '#e0b04a')
  s.look()
}

/** Lina od muru do muru i wieszak nad osią toru. Przy parze torów każde pole rysuje swoją połowę. */
export function zawies(pen: Pen, x: number, y: number, line: readonly Knot[]): void {
  const {s} = pen
  const k = knotAt(line, lengthOf(line) / 2)
  const up = CARRIER.high + 0.06
  const [dx, dy] = [Math.round(k.nx), Math.round(k.nz)]
  const ground = {...k, y: k.y + ZANURZENIE}
  const straight = Math.abs(k.nx * k.nz) < 0.01
  for (const side of [-1, 1]) {
    let far = 0
    // W szerokiej alei lina sięga aż do chodnika
    while (straight && far < 4 && carAt(world, x + dx * side * (far + 1), y + dy * side * (far + 1))) {
      if (world.naZiemi('tram', x + dx * side * (far + 1), y + dy * side * (far + 1))) {
        far = -far - 1
        break
      }
      far++
    }
    s.look({season: 'czysty'})
    if (far < 0) {
      stick(s, beside(k, 0, up - 0.03), beside(k, side * (-far - 0.5), up - 0.03), 0.004, LINA)
      continue
    }
    const wall = straight && world.occupied(x + dx * side * (far + 1), y + dy * side * (far + 1))
    const end = side * (far + (wall ? MUR : CHODNIK))
    stick(s, beside(k, 0, up - 0.03), beside(k, end, up + 0.05), 0.004, LINA)
    s.look()
    if (wall) rozeta(s, k, end, up + 0.05)
    else slup(s, ground, end)
  }
  s.look({season: 'czysty'})
  stick(s, beside(k, 0, up - 0.03), beside(k, 0, WIRE_LEVEL), 0.005, '#7d8794')
  for (const z of [-0.09, 0.09]) stick(s, beside(k, z, up - 0.028), beside(k, 0, CARRIER.low), 0.003, LINA)
  s.look()
}

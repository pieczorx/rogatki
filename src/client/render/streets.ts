import {Mesh, type Object3D} from 'three'
import {townRank} from '../../shared/balance.ts'
import {CHUNK, countDirs, type Dir, dirsOf, DX, DY, hasDir, opposite, SIDES, tileKey, turn} from '../../shared/geo.ts'
import {hash} from '../../shared/random.ts'
import {isWater} from '../../shared/worldgen.ts'
import {type ClientChunk, world} from '../world.ts'
import {Batch} from './batch.ts'
import type {Built} from './ground.ts'
import {Shape, shade, type Vec, WORLD} from './kit.ts'
import type {Lamp} from './lamps.ts'
import {along, centreLine, type Knot, levelOf, ways} from './line.ts'
import {parkedShape} from './models/cars.ts'
import {nth} from './models/miasto/klocki.ts'
import * as U from './models/miasto/ulica.ts'

/** Pół jezdni; chodnik sięga stąd do krawędzi pola */
export const HALF = 0.29
/** Wysokość asfaltu nad poziomem pola */
export const ASPHALT = 0.03
const WALK = 0.055
const CURB = 0.026
/** Wysokość żwirowego pobocza */
const GRAVEL = 0.018

const ROAD = '#696d7a'
const SLABS = '#d0c9bc'
const PAINT = '#f6f3ea'
const STONE = '#e2dccf'

/** Jakość ustawia ruch uliczny, bo to on dostaje co klatkę ustawienia sceny */
export const detail = {high: true}
/** Ozdoby, które widać tylko przy śniegu */
export const festive = new Set<Object3D>()

const roads = (x: number, y: number): number => world.road(x, y) & 0b01010101
const people = (x: number, y: number): number => world.townAt(x, y)?.population ?? 0
const plain = (x: number, y: number): boolean => !world.rail(x, y) && !world.tram(x, y)
/** Wieś nie ma chodników, pasów ani rzędu latarni: na to trzeba urosnąć do miasteczka */
const inVillage = (x: number, y: number): boolean => {
  const town = world.townAt(x, y)
  return town !== undefined && townRank(town.population) < 2
}
/** Na czym stoi przechodzień: na chodniku albo na wiejskim poboczu */
export const footing = (x: number, y: number): number => (inVillage(x, y) ? GRAVEL : WALK)

/** Skrzyżowanie ze światłami: cztery ramiona w mieście, w którym jest komu na nich stać */
export const signalled = (x: number, y: number): boolean =>
  roads(x, y) === 0b01010101 && !world.rail(x, y) && people(x, y) >= 500 && !isWater(world.kind(x, y))

export type Light = 'czerwone' | 'zolte' | 'zielone'
const CYCLE = 15_000

/** Światło dla auta jadącego w stronę `d`; liczone z zegara serwera, więc u wszystkich jest takie samo */
export function lightFor(x: number, y: number, d: Dir, time: number): Light {
  const at = (((time + hash(x, y, 71)) % CYCLE) + CYCLE + (d === 0 || d === 4 ? 0 : CYCLE / 2)) % CYCLE
  return at < 5400 ? 'zielone' : at < 6500 ? 'zolte' : 'czerwone'
}

/** Gdzie stoją sygnalizatory: `d` to kierunek jazdy tych, którzy na nie patrzą */
export const signalSpot = (d: Dir): {x: number; z: number} => {
  const r = turn(d, 2)
  return {x: 0.5 - DX[d] * 0.41 + DX[r] * 0.37, z: 0.5 - DY[d] * 0.41 + DY[r] * 0.37}
}

const straight = (mask: number): boolean => mask === 0b00010001 || mask === 0b01000100
const junction = (x: number, y: number): boolean => countDirs(roads(x, y)) > 2

/** Przystanek: kierunek jazdy, po którego prawej stronie stoi wiata */
export function busStopAt(x: number, y: number): Dir | null {
  const mask = roads(x, y)
  if (!straight(mask) || !plain(x, y) || people(x, y) < 150 || isWater(world.kind(x, y))) return null
  const h = hash(x, y, 77)
  if (h % 19) return null
  const d = dirsOf(mask)[(h >>> 8) & 1]!
  for (const k of dirsOf(mask)) if (junction(x + DX[k], y + DY[k]) || world.rail(x + DX[k], y + DY[k])) return null
  return d
}

/** Czy pas przy krawężniku po stronie `d` jest zatoką do parkowania */
function bayAt(x: number, y: number, d: Dir): boolean {
  const mask = roads(x, y)
  if (!straight(mask) || hasDir(mask, d) || !plain(x, y) || people(x, y) < 300 || isWater(world.kind(x, y))) return false
  if (busStopAt(x, y) !== null || !world.occupied(x + DX[d], y + DY[d])) return false
  for (const k of dirsOf(mask)) if (junction(x + DX[k], y + DY[k]) || world.rail(x + DX[k], y + DY[k])) return false
  const run = mask & 1 ? y : x
  return hash(Math.floor(run / 3), (mask & 1 ? x : y) * 4 + (d >> 1), 53) % 5 < 2
}

/** Pole drogi w trakcie rysowania */
interface Tile {
  s: Shape
  batch: Batch
  lamps: Lamp[]
  party: Shape
  x: number
  y: number
  mask: number
  level: number
  /** O ile krawędź pola w danym kierunku jest wyżej niż środek */
  rise: readonly number[]
}

type P2 = readonly [number, number]

const heightAt = (t: Tile, u: number, v: number): number =>
  t.level + 2 * (Math.abs(u) * t.rise[u > 0 ? 2 : 6]! + Math.abs(v) * t.rise[v > 0 ? 4 : 0]!)
const point = (t: Tile, [u, v]: P2, up: number): Vec => [t.x + 0.5 + u, heightAt(t, u, v) + up, t.y + 0.5 + v]

/** Wypukły wielokąt leżący na polu, zawsze licem do góry */
function flat(t: Tile, points: readonly P2[], up: number, color: string): void {
  let area = 0
  for (let i = 0; i < points.length; i++) {
    const [a, b] = [points[i]!, points[(i + 1) % points.length]!]
    area += a[0] * b[1] - b[0] * a[1]
  }
  const list = (area > 0 ? points.toReversed() : points).map(p => point(t, p, up))
  for (let i = 2; i < list.length; i++) t.s.tri(list[0]!, list[i - 1]!, list[i]!, color)
}

/** Pionowa ścianka między dwoma punktami, licem w stronę (nu, nv) */
function face(t: Tile, a: P2, b: P2, low: number, high: number, color: string, nu: number, nv: number): void {
  const flip = (b[1] - a[1]) * nu - (b[0] - a[0]) * nv > 0
  const [p, q] = flip ? [b, a] : [a, b]
  t.s.quad(point(t, p, low), point(t, q, low), point(t, q, high), point(t, p, high), color)
}

/** Krawężnik wzdłuż łamanej: `inner` leży od strony chodnika */
function curb(t: Tile, edge: readonly P2[], inner: readonly P2[]): void {
  for (let i = 1; i < edge.length; i++) {
    const [a, b, c, d] = [edge[i - 1]!, edge[i]!, inner[i]!, inner[i - 1]!]
    flat(t, [a, b, c, d], WALK + 0.004, STONE)
    face(t, a, b, ASPHALT - 0.01, WALK + 0.004, shade(STONE, 0.82), a[0] + b[0] - c[0] - d[0], a[1] + b[1] - c[1] - d[1])
  }
}

/** Prostokąt w układzie strony: `a` wzdłuż krawędzi, `o` od środka pola na zewnątrz */
const sideRect = (d: Dir, a0: number, a1: number, o0: number, o1: number): P2[] => {
  const at = (a: number, o: number): P2 => [DX[d] * o - DY[d] * a, DY[d] * o + DX[d] * a]
  return [at(a0, o0), at(a1, o0), at(a1, o1), at(a0, o1)]
}
const sideAt = (d: Dir, a: number, o: number): P2 => [DX[d] * o - DY[d] * a, DY[d] * o + DX[d] * a]

/** Płyty chodnikowe w prostokącie; każda trochę inna, a czasem jedna zapadnięta */
function slabs(t: Tile, d: Dir, a0: number, a1: number, o0: number, o1: number, color: string): void {
  if (!detail.high) {
    flat(t, sideRect(d, a0, a1, o0, o1), WALK, color)
    return
  }
  flat(t, sideRect(d, a0, a1, o0, o1), WALK - 0.005, shade(color, 0.72))
  const [na, no] = [Math.max(1, Math.round((a1 - a0) / 0.115)), Math.max(1, Math.round((o1 - o0) / 0.1))]
  const g = 0.0035
  for (let i = 0; i < na; i++)
    for (let j = 0; j < no; j++) {
      const h = hash(t.x * 16 + i, t.y * 16 + j, d + 91)
      const [p, q] = [a0 + ((a1 - a0) * i) / na + g, a0 + ((a1 - a0) * (i + 1)) / na - g]
      const [m, n] = [o0 + ((o1 - o0) * j) / no + g, o0 + ((o1 - o0) * (j + 1)) / no - g]
      flat(t, sideRect(d, p, q, m, n), h % 53 ? WALK : WALK - 0.004, shade(color, 0.93 + (h % 7) * 0.02))
    }
}

/** Kształt na polu: (u, v) od środka, lokalne +Z w stronę (fu, fv) */
function put(t: Tile, shape: Shape, u: number, v: number, fu: number, fv: number, up = WALK, scale = 1): void {
  t.batch.add(shape, t.x + 0.5 + u, heightAt(t, u, v) + up, t.y + 0.5 + v, Math.atan2(fu, fv), scale)
}

// --- Oznaczenia ---

const PAINT_UP = ASPHALT + 0.005
const line = (t: Tile, d: Dir, a0: number, a1: number, o0: number, o1: number, color = PAINT, up = PAINT_UP): void =>
  flat(t, sideRect(d, a0, a1, o0, o1), up, color)

/** Strzałka na pasie dla jadących w stronę `d` */
function arrow(t: Tile, d: Dir, options: readonly Dir[]): void {
  // W układzie strony `d` prawy pas ma dodatnie `a`
  const [m, o] = [0.145, -0.2]
  const head = (p: P2, q: P2, r: P2): void =>
    flat(
      t,
      [p, q, r].map(([a, b]) => sideAt(d, a, b)),
      PAINT_UP,
      PAINT
    )
  line(t, d, m - 0.011, m + 0.011, o, o + 0.17)
  if (options.includes(d)) head([m - 0.034, o + 0.17], [m + 0.034, o + 0.17], [m, o + 0.25])
  for (const [k, side] of [
    [1, turn(d, 2)],
    [-1, turn(d, -2)]
  ] as const) {
    if (!options.includes(side)) continue
    line(t, d, Math.min(m, m + k * 0.05), Math.max(m, m + k * 0.05), o + 0.08, o + 0.102)
    head([m + k * 0.05, o + 0.057], [m + k * 0.05, o + 0.125], [m + k * 0.1, o + 0.091])
  }
}

function markings(t: Tile, kind: 'miasto' | 'szosa' | 'wies'): void {
  const {x, y, mask} = t
  const h = hash(x, y, 31)
  const town = kind === 'miasto'
  if (kind === 'wies') {
    // Linii nikt tu nie malował, a łaty są tak samo
  } else if (straight(mask)) {
    for (const d of dirsOf(mask)) {
      const [nx, ny] = [x + DX[d], y + DY[d]]
      const cross = town && junction(nx, ny) && plain(nx, ny)
      const rails = world.rail(nx, ny) !== 0 && world.crossings.get(tileKey(nx, ny))?.category !== 'W'
      if (cross) {
        // Zebra, linia zatrzymania, ciągła między pasami i strzałka
        for (let i = 0; i < 5; i++) line(t, d, -0.253 + i * 0.112, -0.195 + i * 0.112, 0.29, 0.45)
        line(t, d, 0.015, 0.28, 0.205, 0.235)
        line(t, d, -0.011, 0.011, 0, 0.235)
        arrow(
          t,
          d,
          dirsOf(roads(nx, ny)).filter(k => k !== opposite(d))
        )
      } else if (rails) {
        line(t, d, 0.015, 0.28, 0.36, 0.4)
        line(t, d, -0.011, 0.011, 0, 0.4)
      } else {
        line(t, d, -0.011, 0.011, 0.11, 0.37)
      }
    }
  } else if (countDirs(mask) === 2) {
    const [a, b] = dirsOf(mask) as [Dir, Dir]
    // Zakręt: linia biegnie po łuku wokół narożnika
    const [cu, cv] = [(DX[a] + DX[b]) / 2, (DY[a] + DY[b]) / 2]
    const from = Math.atan2(DY[a] / 2 - cv, DX[a] / 2 - cu)
    let sweep = Math.atan2(DY[b] / 2 - cv, DX[b] / 2 - cu) - from
    if (sweep > Math.PI) sweep -= Math.PI * 2
    if (sweep < -Math.PI) sweep += Math.PI * 2
    for (const [k0, k1] of [
      [0.08, 0.24],
      [0.26, 0.42],
      [0.58, 0.74],
      [0.76, 0.92]
    ] as const) {
      const at = (k: number, r: number): P2 => [cu + Math.cos(from + sweep * k) * r, cv + Math.sin(from + sweep * k) * r]
      flat(t, [at(k0, 0.489), at(k1, 0.489), at(k1, 0.511), at(k0, 0.511)], PAINT_UP, PAINT)
    }
  }
  if (!detail.high) return
  // Łaty: każda kolejna ekipa miała inny odcień asfaltu
  const n = h % 7 === 0 ? 3 : h % 3 === 0 ? 1 : 0
  for (let i = 0; i < n; i++) {
    const q = hash(x * 5 + i, y, 37)
    const [u, v] = [((q % 100) / 100 - 0.5) * 0.36, (((q >>> 7) % 100) / 100 - 0.5) * 0.36]
    const [w, l, a] = [0.05 + ((q >>> 14) % 10) * 0.008, 0.04 + ((q >>> 18) % 10) * 0.007, ((q >>> 22) % 10) * 0.05 - 0.2]
    const [c, k] = [Math.cos(a), Math.sin(a)]
    const spot = (p: number, r: number): P2 => [u + p * w * c - r * l * k, v + p * w * k + r * l * c]
    flat(t, [spot(-1.1, -1.15), spot(1.1, -1.15), spot(1.1, 1.15), spot(-1.1, 1.15)], ASPHALT + 0.0015 + i * 0.001, '#3a3c46')
    flat(
      t,
      [spot(-1, -1), spot(1, -1), spot(1, 1), spot(-1, 1)],
      ASPHALT + 0.002 + i * 0.001,
      nth(['#4a4d58', '#656874', '#50525c'], q >>> 9)
    )
  }
  if (h % 5 === 2 && plain(x, y)) {
    // Studzienka
    const [u, v] = [((h >>> 5) & 1 ? 1 : -1) * 0.13, ((h >>> 6) & 1 ? 1 : -1) * 0.13]
    const ring = (r: number): P2[] =>
      Array.from({length: 8}, (_, i) => [u + Math.cos((i / 8) * Math.PI * 2) * r, v + Math.sin((i / 8) * Math.PI * 2) * r] as const)
    flat(t, ring(0.056), ASPHALT + 0.0045, '#80818a')
    flat(t, ring(0.045), ASPHALT + 0.0055, '#33353f')
    flat(t, ring(0.02), ASPHALT + 0.0065, '#5a5d69')
  }
  if (h % 61 === 7 && plain(x, y) && straight(mask)) {
    const side = turn(dirsOf(mask)[0]!, 2)
    put(t, U.pothole(h >>> 9), DX[side] * 0.14, DY[side] * 0.14, DX[side], DY[side], ASPHALT)
    if (h & 256) put(t, U.cone(0), DX[side] * 0.14 + DY[side] * 0.19, DY[side] * 0.14 + DX[side] * 0.19, 0, 1, ASPHALT)
  }
}

// --- Ulica w mieście ---

const ARC = 4

function corner(t: Tile, su: number, sv: number, color: string): number {
  const [hasU, hasV] = [hasDir(t.mask, su > 0 ? 2 : 6), hasDir(t.mask, sv > 0 ? 4 : 0)]
  const at = (u: number, v: number): P2 => [su * u, sv * v]
  if (hasU && hasV) {
    const r = 0.15
    const c = HALF + r
    const arc = (k: number): P2[] =>
      Array.from({length: ARC + 1}, (_, i) => at(c - k * Math.sin((i / ARC) * (Math.PI / 2)), c - k * Math.cos((i / ARC) * (Math.PI / 2))))
    const edge = [at(0.5, HALF), ...arc(r), at(HALF, 0.5)]
    const inner = [at(0.5, HALF + CURB), ...arc(r - CURB), at(HALF + CURB, 0.5)]
    flat(t, [at(HALF, HALF), ...arc(r)], ASPHALT, ROAD)
    flat(t, [at(0.5, 0.5), ...inner], WALK, color)
    // Żółte płyty z wypustkami przed pasami
    if (detail.high)
      for (const [a, b] of [
        [0.45, 0.34],
        [0.34, 0.45]
      ] as const)
        flat(
          t,
          [at(a - 0.035, b - 0.02), at(a + 0.035, b - 0.02), at(a + 0.035, b + 0.02), at(a - 0.035, b + 0.02)],
          WALK + 0.003,
          '#d9b45a'
        )
    curb(t, edge, inner)
    return 0
  }
  if (hasU || hasV) {
    // Ramię biegnie wzdłuż jednej osi, a krawężnik po jego boku
    const d: Dir = hasU ? (sv > 0 ? 4 : 0) : su > 0 ? 2 : 6
    if (bayAt(t.x, t.y, d)) return 0
    const sign = hasU ? su * (DX[d] - DY[d]) : sv * (DX[d] - DY[d])
    const [a0, a1] = sign > 0 ? [HALF, 0.5] : [-0.5, -HALF]
    slabs(t, d, a0, a1, HALF + CURB, 0.5, color)
    const [o, i] = [HALF, HALF + CURB]
    curb(t, [sideAt(d, a0, o), sideAt(d, a1, o)], [sideAt(d, a0, i), sideAt(d, a1, i)])
    return 0
  }
  flat(t, [at(HALF, HALF), at(0.5, HALF), at(0.5, 0.5), at(HALF, 0.5)], WALK, color)
  // Zewnętrzny łuk zakrętu albo zatoczka na końcu ślepej ulicy
  const R = countDirs(t.mask) === 2 ? 0.3 : 0.12
  const c = HALF - R
  const arc = (k: number): P2[] =>
    Array.from({length: ARC + 1}, (_, i) => at(c + k * Math.sin((i / ARC) * (Math.PI / 2)), c + k * Math.cos((i / ARC) * (Math.PI / 2))))
  const [edge, inner] = [arc(R), arc(R + CURB)]
  for (let i = 1; i <= ARC; i++) flat(t, [at(HALF + CURB, HALF + CURB), inner[i - 1]!, inner[i]!], WALK, color)
  curb(t, edge, inner)
  return R
}

const furniture = (t: Tile, d: Dir, shape: Shape, a: number, o = 0.42, scale = 1): void => {
  const [u, v] = sideAt(d, a, o)
  put(t, shape, u, v, -DX[d], -DY[d], WALK, scale)
}

function lamp(t: Tile, u: number, v: number, fu: number, fv: number, grand: boolean, up = WALK): void {
  const l = Math.hypot(fu, fv)
  put(t, U.streetLamp(grand ? 1 : 0), u, v, fu, fv, up)
  const reach = grand ? 0.05 : U.LAMP_REACH
  t.lamps.push({x: t.x + 0.5 + u + (fu / l) * reach, z: t.y + 0.5 + v + (fv / l) * reach, r: 1.95, color: '#ffb260', power: 1.5})
  const h = hash(t.x, t.y, 19)
  t.party.add(U.lampStar(h), t.x + 0.5 + u, heightAt(t, u, v) + WALK, t.y + 0.5 + v, Math.atan2(fu, fv))
}

/** Wszystko, co stoi na chodniku po stronie `d` */
function dress(t: Tile, d: Dir, side: number, pop: number, central: boolean): void {
  const {x, y} = t
  const h = hash(x * 2 + side, y * 2, 67)
  if (((x + y) & 1) === 0 && (((x + y) >> 1) & 1) === side) {
    const [u, v] = sideAt(d, 0.42, 0.335)
    lamp(t, u, v, -DX[d], -DY[d], central)
  }
  const stop = busStopAt(x, y)
  if (stop !== null && turn(stop, 2) === d) {
    furniture(t, d, U.busStop(h), -0.06, 0.415)
    t.lamps.push({x: x + 0.5 + DX[d] * 0.3, z: y + 0.5 + DY[d] * 0.3, r: 0.9, color: '#fff0cc', power: 0.6})
    return
  }
  if (!detail.high) return
  const k = (h >>> 4) % 100
  const v = h >>> 11
  // Drzwi domów wypadają w środku pola, więc meble stoją bliżej jego krawędzi
  const a = h & 1 ? 0.3 : -0.3
  if (pop < 500 || !world.occupied(x + DX[d], y + DY[d])) {
    if (k < 9) furniture(t, d, U.grateTree(v), a)
    else if (k < 15) furniture(t, d, U.benchAndBin(v), a * 0.6, 0.44)
    else if (k < 20) furniture(t, d, U.hydrant(v), a, 0.36)
    else if (k < 24) furniture(t, d, U.mailbox(v), a, 0.44)
    else if (k < 27) furniture(t, d, U.planter(v), a)
    return
  }
  if (k < 24) furniture(t, d, U.grateTree(v), a, 0.4)
  else if (k < 36) furniture(t, d, U.benchAndBin(v), a * 0.6, 0.44)
  else if (k < 46) furniture(t, d, U.planter(v), a, 0.4)
  else if (k < 50) furniture(t, d, U.hydrant(v), a, 0.35)
  else if (k < 54) furniture(t, d, U.mailbox(v), a, 0.44)
  else if (k < 59) furniture(t, d, U.adPillar(v), a, 0.4)
  else if (k < 65) furniture(t, d, U.bikeRack(v), a, 0.41)
  else if (k < 68) furniture(t, d, U.newsstand(v), a, 0.42)
  else if (k < 72) {
    const [p, q] = sideAt(d, a, 0.33)
    put(t, U.roadSign(v & 1 ? 'postoj' : 'trzydziesci'), p, q, -DY[d] * Math.sign(DX[d] - DY[d] || 1), DX[d], WALK)
  }
}

function townRoad(t: Tile): void {
  const {x, y, mask} = t
  const town = world.townAt(x, y)!
  const pop = town.population
  const central = pop >= 1500 && Math.hypot(x - town.x, y - town.y) < 9
  const color = central ? '#bcae98' : SLABS
  const h = hash(x, y, 23)
  t.s.look({season: 'odsniezany'})
  // Jezdnia: środek, a na wierzchu tylko te ramiona, które istnieją
  const tone = shade(ROAD, 0.97 + (h % 5) * 0.015)
  flat(
    t,
    [
      [-HALF, -HALF],
      [HALF, -HALF],
      [HALF, HALF],
      [-HALF, HALF]
    ],
    ASPHALT,
    tone
  )
  for (const d of dirsOf(mask)) flat(t, sideRect(d, -HALF, HALF, HALF, 0.5), ASPHALT, tone)
  const trims = new Map<string, number>()
  for (const su of [-1, 1]) for (const sv of [-1, 1]) trims.set(`${su},${sv}`, corner(t, su, sv, color))
  const near = SIDES.some(d => world.crossings.get(tileKey(x + DX[d], y + DY[d]))?.category === 'W')
  for (const [side, d] of SIDES.filter(k => !hasDir(mask, k)).entries()) {
    face(t, sideAt(d, -0.5, 0.5), sideAt(d, 0.5, 0.5), -0.3, WALK, '#8f887c', DX[d], DY[d])
    if (bayAt(x, y, d)) {
      flat(t, sideRect(d, -0.5, 0.5, HALF, 0.49), ASPHALT + 0.001, '#74727c')
      for (const a of [-0.48, 0.48]) line(t, d, a - 0.009, a + 0.009, HALF, 0.48)
      line(t, d, -0.5, 0.5, HALF - 0.004, HALF + 0.008)
      flat(t, sideRect(d, -0.5, 0.5, 0.48, 0.5), WALK, STONE)
      face(t, sideAt(d, -0.5, 0.48), sideAt(d, 0.5, 0.48), ASPHALT, WALK, shade(STONE, 0.82), -DX[d], -DY[d])
      for (const k of dirsOf(mask)) {
        if (bayAt(x + DX[k], y + DY[k], d)) continue
        const end = (o: number): P2 => [DX[d] * o + DX[k] * 0.5, DY[d] * o + DY[k] * 0.5]
        face(t, end(HALF), end(0.5), ASPHALT, WALK, shade(STONE, 0.8), -DX[k], -DY[k])
      }
      const q = hash(x, y, d + 5)
      if (q % 10 < 8) {
        const [u, v] = sideAt(d, 0, 0.392)
        // Prawa strona jezdni: auto stoi przodem w stronę jazdy
        const go = turn(d, -2)
        t.batch.add(
          parkedShape(nth([0, 1, 2, 3, 8, 9, 10, 11, 13, 19, 4, 21, 22, 23, 24, 25, 26, 27, 28, 29, 31, 33], q >>> 5)),
          x + 0.5 + u,
          heightAt(t, u, v) + ASPHALT,
          y + 0.5 + v,
          Math.atan2(-DY[go], DX[go])
        )
      }
      if (q % 10 > 7) furniture(t, d, U.parkMeter(0), 0.4, 0.485)
      continue
    }
    // Ile krawężnika zabiera łuk na każdym końcu
    const trim = (a: number): number => {
      const [u, v] = sideAt(d, a, HALF)
      return trims.get(`${Math.sign(u) || 1},${Math.sign(v) || 1}`) ?? 0
    }
    slabs(t, d, -HALF, HALF, HALF + CURB, 0.5, color)
    const [a0, a1] = [-HALF + trim(-HALF), HALF - trim(HALF)]
    if (a1 > a0) curb(t, [sideAt(d, a0, HALF), sideAt(d, a1, HALF)], [sideAt(d, a0, HALF + CURB), sideAt(d, a1, HALF + CURB)])
    if (straight(mask) && !near) dress(t, d, side, pop, central)
  }
  if (!world.tram(x, y)) markings(t, 'miasto')
  if (near) return
  const n = countDirs(mask)
  if (signalled(x, y)) {
    for (const d of SIDES) {
      const p = signalSpot(d)
      put(t, U.trafficLight(0), p.x - 0.5, p.z - 0.5, -DX[d], -DY[d])
    }
  } else if (n > 2) {
    for (const d of dirsOf(mask)) {
      // Podporządkowani są ci, którzy dojeżdżają z boku
      if (n === 3 && hasDir(mask, opposite(d))) continue
      if (n === 4 && (d === 0 || d === 4)) continue
      const go = opposite(d)
      const p = signalSpot(go)
      put(t, U.roadSign(h & 1 ? 'stop' : 'ustap'), p.x - 0.5, p.z - 0.5, -DX[go], -DY[go])
    }
    const [u, v] = [h & 2 ? 0.42 : -0.42, h & 4 ? 0.42 : -0.42]
    lamp(t, u, v, -u, -v, central)
  } else if (n < 2 || !straight(mask)) {
    const list = dirsOf(mask)
    const [u, v] = [-list.reduce<number>((a, d) => a + DX[d], 0), -list.reduce<number>((a, d) => a + DY[d], 0)]
    if (n === 2) lamp(t, u * 0.41, v * 0.41, -u, -v, central)
    else if (n === 1) lamp(t, u * 0.4, v * 0.4, -u, -v, false)
  }
  // Brama ze świateł co cztery pola śródmieścia
  if (central && straight(mask) && plain(x, y) && ((x + y) & 3) === 1 && busStopAt(x, y) === null)
    t.party.add(U.lightGate(h), x + 0.5, t.level + WALK, y + 0.5, mask & 1 ? 0 : Math.PI / 2)
}

// --- Szosa i most ---

/** Co stoi przy drodze przez wieś: latarnia na skrzyżowaniu, na końcu drogi i co osiem pól, czasem ławka albo skrzynka */
function villageSide(t: Tile, h: number): void {
  const {x, y, mask} = t
  const free = SIDES.filter(d => !hasDir(mask, d))
  if (countDirs(mask) > 2) {
    const [u, v] = [h & 2 ? 0.42 : -0.42, h & 4 ? 0.42 : -0.42]
    lamp(t, u, v, -u, -v, false, GRAVEL)
    return
  }
  const d = free[h % free.length]
  if (d === undefined || (countDirs(mask) === 2 && !straight(mask))) return
  if (countDirs(mask) === 1 || (x + y) % 8 === 0) {
    const [u, v] = sideAt(d, 0, 0.42)
    lamp(t, u, v, -DX[d], -DY[d], false, GRAVEL)
  } else if (detail.high && h % 11 < 2) {
    const [u, v] = sideAt(d, h & 1 ? 0.3 : -0.3, 0.42)
    put(t, h % 11 ? U.mailbox(h >>> 9) : U.benchAndBin(h >>> 9), u, v, -DX[d], -DY[d], GRAVEL)
  }
}

/** Pas wzdłuż linii, od `m` do `n` w bok od osi */
function strip(s: Shape, knots: readonly Knot[], m: number, n: number, a: number, b: number, color: string): void {
  const at = (k: Knot, off: number, up: number): Vec => [k.x + k.nx * off, k.y + up, k.z + k.nz * off]
  for (let i = 1; i < knots.length; i++)
    s.quad(at(knots[i - 1]!, m, a), at(knots[i - 1]!, n, b), at(knots[i]!, n, b), at(knots[i]!, m, a), color)
}

/** Szosa za miastem, most albo droga przez wieś: ta ma szersze pobocze do chodzenia i pojedyncze latarnie */
function openRoad(t: Tile, village = false): void {
  const {s, x, y, mask} = t
  const deck = isWater(world.kind(x, y))
  const h = hash(x, y, 23)
  const tone = shade('#646671', 0.97 + (h % 5) * 0.015)
  const [half, n] = [deck ? HALF : 0.27, countDirs(mask)]
  const near = SIDES.some(d => world.crossings.get(tileKey(x + DX[d], y + DY[d]))?.category === 'W')
  s.look({season: 'odsniezany'})
  if (village && !near) villageSide(t, h)
  if (n > 2 || !n) {
    // Rozjazd: plac z zaokrąglonymi rogami i poboczem na zewnątrz
    flat(
      t,
      [
        [-0.5, -0.5],
        [0.5, -0.5],
        [0.5, 0.5],
        [-0.5, 0.5]
      ],
      0.018,
      deck ? '#8d8a86' : '#a3957c'
    )
    for (const d of SIDES)
      if (!hasDir(mask, d)) face(t, sideAt(d, -0.5, 0.5), sideAt(d, 0.5, 0.5), deck ? -0.12 : -0.3, 0.018, '#8f8272', DX[d], DY[d])
    flat(
      t,
      [
        [-half, -half],
        [half, -half],
        [half, half],
        [-half, half]
      ],
      ASPHALT,
      tone
    )
    for (const d of dirsOf(mask)) flat(t, sideRect(d, -half, half, half, 0.5), ASPHALT, tone)
    for (const su of [-1, 1])
      for (const sv of [-1, 1]) {
        if (!hasDir(mask, su > 0 ? 2 : 6) || !hasDir(mask, sv > 0 ? 4 : 0)) continue
        const r = 0.5 - half
        const c = 0.5
        flat(
          t,
          [
            [su * half, sv * half],
            ...Array.from({length: ARC + 1}, (_, i): P2 => [
              su * (c - r * Math.sin((i / ARC) * (Math.PI / 2))),
              sv * (c - r * Math.cos((i / ARC) * (Math.PI / 2)))
            ])
          ],
          ASPHALT,
          tone
        )
      }
    if (!near && !deck) {
      for (const d of dirsOf(mask)) {
        if (n === 3 && hasDir(mask, opposite(d))) continue
        const go = opposite(d)
        const p = signalSpot(go)
        if (n === 3) put(t, U.roadSign('ustap'), p.x - 0.5, p.z - 0.5, -DX[go], -DY[go], 0)
      }
    }
    return
  }
  for (const [a, b] of ways(mask)) {
    const knots = centreLine(x, y, a, b, levelOf)
    if (deck) {
      // Most: płyta, chodniki, barierki i filar
      strip(s, knots, -0.5, -HALF, 0.05, 0.05, SLABS)
      strip(s, knots, HALF, 0.5, 0.05, 0.05, SLABS)
      strip(s, knots, -HALF, HALF, ASPHALT, ASPHALT, tone)
      strip(s, knots, -HALF - 0.0001, -HALF, 0.05, ASPHALT, STONE)
      strip(s, knots, HALF, HALF + 0.0001, ASPHALT, 0.05, STONE)
      strip(s, knots, 0.5, 0.5001, 0.05, -0.1, '#c2bbae')
      strip(s, knots, -0.5001, -0.5, -0.1, 0.05, '#c2bbae')
      strip(s, knots, 0.5, -0.5, -0.1, -0.1, '#7d7a76')
      for (const k of along(knots, 0.25))
        for (const m of [-0.48, 0.48]) s.box(k.x + k.nx * m, k.y + 0.05, k.z + k.nz * m, 0.022, 0.17, 0.022, '#4f6f68')
      for (const m of [-0.48, 0.48])
        for (const [up, r] of [
          [0.12, 0.006],
          [0.165, 0.006],
          [0.225, 0.014]
        ] as const)
          s.tube(
            knots.map(k => [k.x + k.nx * m, k.y + up, k.z + k.nz * m] as const),
            r,
            '#4f6f68',
            {sides: 4, caps: false}
          )
      const mid = knots[Math.floor(knots.length / 2)]!
      if ((x + y) % 2 === 0) {
        const pier = new Shape()
        pier
          .box(0, -1.1, 0, 0.7, 1, 0.16, '#a8a196', {taper: 0.92})
          .box(0, -0.2, 0, 0.86, 0.1, 0.24, '#b7b0a6', {bottom: true})
          .box(0, -0.42, 0, 0.8, 0.07, 0.22, '#8f8a82', {bottom: true})
        s.add(pier, mid.x, mid.y, mid.z, Math.atan2(-mid.nz, mid.nx))
        const m = ((x + y) >> 1) & 1 ? 0.44 : -0.44
        lamp(t, mid.x + mid.nx * m - x - 0.5, mid.z + mid.nz * m - y - 0.5, -mid.nx * m, -mid.nz * m, false)
      }
    } else {
      const depth = -0.3
      const verge = village ? 0.47 : 0.36
      strip(s, knots, -verge, verge, GRAVEL, GRAVEL, '#a3957c')
      strip(s, knots, verge, 0.5, GRAVEL, depth, '#8f8a62')
      strip(s, knots, -0.5, -verge, depth, GRAVEL, '#8f8a62')
      strip(s, knots, -half, half, ASPHALT, ASPHALT, tone)
      if (village) continue
      for (const m of [-0.245, 0.245]) strip(s, knots, m - 0.007, m + 0.007, PAINT_UP, PAINT_UP, PAINT)
      if (n === 2 && !straight(mask) && !near) {
        // Tablice na zewnątrz zakrętu, bo ktoś już kiedyś pojechał prosto
        const [p, q] = dirsOf(mask) as [Dir, Dir]
        const [u, v] = [-(DX[p] + DX[q]) * 0.33, -(DY[p] + DY[q]) * 0.33]
        put(t, U.chevron(0), u, v, -u, -v, 0)
      } else if (!near && (x + y) % 2 === 0)
        for (const m of [-0.4, 0.4]) {
          const k = knots[0]!
          t.batch.add(U.roadPost(0), k.x + k.nx * m, k.y + 0.02, k.z + k.nz * m, Math.atan2(k.nz, -k.nx))
        }
    }
  }
  markings(t, village ? 'wies' : 'szosa')
  if (deck || near || village) return
  // Tablica miejscowości tam, gdzie zaczyna się miasto
  for (const d of dirsOf(mask)) {
    const town = world.townAt(x + DX[d], y + DY[d])
    if (!town || !straight(mask) || world.rail(x, y)) continue
    const r = turn(d, 2)
    put(t, U.townSign(town.name), DX[r] * 0.62, DY[r] * 0.62, -DX[d], -DY[d], 0)
  }
}

/** Pole z torem: płyty i szyny kładzie tor, więc jezdnia musi leżeć płasko pod nimi */
function railRoad(t: Tile): void {
  if (world.crossings.get(tileKey(t.x, t.y))?.category === 'W') return
  t.s.look({season: 'odsniezany'})
  const w = 0.42
  for (const d of dirsOf(t.mask)) flat(t, sideRect(d, -w, w, 0, 0.5), 0.022, '#5b5d68')
}

/** Ulice, szosy i mosty kawałka razem z latarniami i wszystkim, co stoi na chodniku */
export function streetsLayer(c: ClientChunk): Built {
  const s = new Shape()
  const party = new Shape()
  const batch = new Batch()
  const lamps: Lamp[] = []
  const x0 = c.cx * CHUNK
  const y0 = c.cy * CHUNK
  for (let i = 0; i < CHUNK * CHUNK; i++) {
    const mask = c.road[i]! & 0b01010101
    if (!c.road[i]) continue
    const x = x0 + (i % CHUNK)
    const y = y0 + Math.floor(i / CHUNK)
    const level = levelOf(x, y)
    const rise = [0, 0, 0, 0, 0, 0, 0, 0]
    for (const d of dirsOf(mask)) rise[d] = (levelOf(x + DX[d], y + DY[d]) - level) / 2
    const t: Tile = {s, batch, lamps, party, x, y, mask, level, rise}
    if (world.rail(x, y)) railRoad(t)
    else if (isWater(world.kind(x, y))) openRoad(t)
    else if (inVillage(x, y)) openRoad(t, true)
    else if (world.townAt(x, y)) townRoad(t)
    else openRoad(t)
  }
  s.look()
  batch.add(s, 0, 0, 0)
  const extra: Object3D[] = []
  if (party.vertices) {
    const mesh = new Mesh(party.build(), WORLD)
    mesh.matrixAutoUpdate = false
    mesh.visible = false
    festive.add(mesh)
    extra.push(mesh)
  }
  return {geometry: batch.pieces(), lamps, extra}
}

import type {BufferGeometry} from 'three'
import {CHUNK, countDirs, type Dir, dirsOf, DX, DY, hasDir, isDiagonal, opposite, turnBetween} from '../../shared/geo.ts'
import {hash} from '../../shared/random.ts'
import {isRock, isWater, trackHeight} from '../../shared/worldgen.ts'
import {type ClientChunk, world} from '../world.ts'
import {Batch} from './batch.ts'
import {Shape, type Vec} from './kit.ts'
import {bridgeShape, portalShape} from './models/index.ts'

const GAUGE = 0.155
const BED = 0.05
const RAIL_TOP = 0.115
/** Na tej wysokości nad podsypką jadą koła */
export const RAIL_LEVEL = RAIL_TOP
const WIRE_LEVEL = 1.02

/** Poziom podtorza na polu; most i tunel trzymają równy poziom */
export function levelOf(x: number, y: number): number {
  const corner = Math.max(world.corner(x, y), world.corner(x + 1, y), world.corner(x, y + 1), world.corner(x + 1, y + 1))
  return trackHeight(world.kind(x, y), corner)
}

/** Poziom podtorza w dowolnym punkcie trasy, gdy znany jest kierunek jazdy */
export function levelAt(px: number, py: number, angle: number): number {
  const x = Math.floor(px)
  const y = Math.floor(py)
  const here = levelOf(x, y)
  let along = (px - x - 0.5) * Math.cos(angle) + (py - y - 0.5) * Math.sin(angle)
  let d = Math.round((angle * 4) / Math.PI) + 2
  if (along < 0) {
    along = -along
    d += 4
  }
  d = ((d % 8) + 8) % 8
  return here + (levelOf(x + DX[d]!, y + DY[d]!) - here) * Math.min(1, along / (d & 1 ? Math.SQRT2 : 1))
}

interface Knot {
  x: number
  y: number
  z: number
  /** Prostopadła do jazdy */
  nx: number
  nz: number
}

/** Linia środkowa toru przez pole: od krawędzi `from` do krawędzi `to`; null = od środka pola */
function centreLine(x: number, y: number, from: Dir | null, to: Dir, level: (x: number, y: number) => number): Knot[] {
  const here = level(x, y)
  const end = (d: Dir): Vec => [DX[d] / 2, (here + level(x + DX[d], y + DY[d])) / 2, DY[d] / 2]
  const b = end(to)
  const a: Vec = from === null ? [0, here, 0] : end(from)
  const bend = from !== null && opposite(from) !== to
  const steps = bend ? 6 : from === null || Math.abs(a[1] - here) + Math.abs(b[1] - here) < 0.004 ? 1 : 2
  const out: Knot[] = []
  for (let i = 0; i <= steps; i++) {
    const t = i / steps
    const u = 1 - t
    let px: number
    let pz: number
    let tx: number
    let tz: number
    if (bend) {
      px = u * u * a[0] + t * t * b[0]
      pz = u * u * a[2] + t * t * b[2]
      tx = -u * a[0] + t * b[0]
      tz = -u * a[2] + t * b[2]
    } else {
      px = a[0] + (b[0] - a[0]) * t
      pz = a[2] + (b[2] - a[2]) * t
      tx = b[0] - a[0]
      tz = b[2] - a[2]
    }
    const l = Math.hypot(tx, tz)
    const h = t < 0.5 ? a[1] + (here - a[1]) * t * 2 : here + (b[1] - here) * (t - 0.5) * 2
    out.push({x: x + 0.5 + px, y: from === null ? a[1] + (b[1] - a[1]) * t : h, z: y + 0.5 + pz, nx: -tz / l, nz: tx / l})
  }
  return out
}

/** Listwa wzdłuż linii: przekrój to trapez od `low` do `high`, przesunięty w bok o `shift` */
function ribbon(
  s: Shape,
  line: readonly Knot[],
  shift: number,
  wide: number,
  top: number,
  low: number,
  high: number,
  color: string,
  side = color
): void {
  const at = (k: Knot, off: number, h: number): Vec => [k.x + k.nx * (shift + off), k.y + h, k.z + k.nz * (shift + off)]
  for (let i = 1; i < line.length; i++) {
    const a = line[i - 1]!
    const b = line[i]!
    s.quad(at(a, -top, high), at(a, top, high), at(b, top, high), at(b, -top, high), color)
    s.quad(at(a, top, high), at(a, wide, low), at(b, wide, low), at(b, top, high), side)
    s.quad(at(b, -top, high), at(b, -wide, low), at(a, -wide, low), at(a, -top, high), side)
  }
}

/** Punkty co `gap`, od połowy odstępu */
function* along(line: readonly Knot[], gap: number): Generator<Knot> {
  let next = gap / 2
  let done = 0
  for (let i = 1; i < line.length; i++) {
    const a = line[i - 1]!
    const b = line[i]!
    const l = Math.hypot(b.x - a.x, b.z - a.z)
    while (next <= done + l) {
      const t = (next - done) / l
      yield {
        x: a.x + (b.x - a.x) * t,
        y: a.y + (b.y - a.y) * t,
        z: a.z + (b.z - a.z) * t,
        nx: a.nx + (b.nx - a.nx) * t,
        nz: a.nz + (b.nz - a.nz) * t
      }
      next += gap
    }
    done += l
  }
}

/** Przejazdy przez pole: wszystkie pary krawędzi, między którymi pociąg umie skręcić */
function ways(mask: number): [Dir | null, Dir][] {
  const dirs = dirsOf(mask)
  if (dirs.length === 1) return [[null, dirs[0]!]]
  const out: [Dir | null, Dir][] = []
  const used = new Set<Dir>()
  for (let i = 0; i < dirs.length; i++) {
    for (let j = i + 1; j < dirs.length; j++) {
      if (Math.abs(turnBetween(opposite(dirs[i]!), dirs[j]!)) > 2) continue
      out.push([dirs[i]!, dirs[j]!])
      used.add(dirs[i]!).add(dirs[j]!)
    }
  }
  for (const d of dirs) if (!used.has(d)) out.push([null, d])
  return out
}

const sleeper = (s: Shape, k: Knot, color: string): void => {
  const half = 0.235
  const w = 0.035
  const y = k.y + BED + 0.028
  const tx = k.nz * w
  const tz = -k.nx * w
  const a: Vec = [k.x - k.nx * half - tx, y, k.z - k.nz * half - tz]
  const b: Vec = [k.x + k.nx * half - tx, y, k.z + k.nz * half - tz]
  const c: Vec = [k.x + k.nx * half + tx, y, k.z + k.nz * half + tz]
  const d: Vec = [k.x - k.nx * half + tx, y, k.z - k.nz * half + tz]
  s.quad(a, b, c, d, color)
  const down = (p: Vec): Vec => [p[0], y - 0.03, p[2]]
  s.quad(d, c, down(c), down(d), color).quad(b, a, down(a), down(b), color)
}

const rails = (s: Shape, line: readonly Knot[], base: number): void => {
  for (const side of [-GAUGE, GAUGE]) ribbon(s, line, side, 0.02, 0.016, base, RAIL_TOP, '#c3c9d2', '#6f6a70')
}

function drawRail(s: Shape, x: number, y: number, mask: number, wire: boolean): void {
  const kind = world.kind(x, y)
  const deck = isWater(kind)
  const all = ways(mask).map(([a, b]) => centreLine(x, y, a, b, levelOf))
  const onRoad = world.road(x, y) !== 0
  if (!deck && !onRoad) {
    // Skarpa schodzi pod ziemię, żeby na wzgórzu nie było szpary między nasypem a stokiem
    for (const line of all) ribbon(s, line, 0, isRock(kind) ? 0.3 : 0.4, 0.28, -0.35, BED, '#a69a8c', '#8f8272')
  }
  for (const line of all) {
    if (!onRoad) for (const k of along(line, 0.19)) sleeper(s, k, hash(x, y, Math.round(k.x * 7)) % 5 ? '#6b4a33' : '#7d5a3f')
    rails(s, line, onRoad ? 0.02 : BED)
  }
  if (wire) for (const line of all) overhead(s, line, x, y, '#39424f')
}

/** Drut i słupy; słup co drugie pole i nie na drodze */
function overhead(s: Shape, line: readonly Knot[], x: number, y: number, color: string): void {
  ribbon(s, line, 0, 0.008, 0.008, WIRE_LEVEL, WIRE_LEVEL + 0.012, '#2c2f38')
  if ((x + y) % 2 || line.length < 2 || world.road(x, y) & world.rail(x, y)) return
  const k = line[Math.floor((line.length - 1) / 2)]!
  const px = k.x + k.nx * 0.42
  const pz = k.z + k.nz * 0.42
  if (world.occupied(Math.floor(px), Math.floor(pz))) return
  s.box(px, k.y - 0.1, pz, 0.045, WIRE_LEVEL + 0.24, 0.045, color)
  const a: Vec = [px, k.y + WIRE_LEVEL + 0.08, pz]
  const b: Vec = [k.x, k.y + WIRE_LEVEL + 0.08, k.z]
  const wx = k.nz * 0.016
  const wz = -k.nx * 0.016
  s.quad([a[0] - wx, a[1], a[2] - wz], [b[0] - wx, b[1], b[2] - wz], [b[0] + wx, b[1], b[2] + wz], [a[0] + wx, a[1], a[2] + wz], color)
}

function drawTram(s: Shape, x: number, y: number, mask: number): void {
  const street = world.road(x, y) !== 0
  for (const [a, b] of ways(mask)) {
    const line = centreLine(x, y, a, b, levelOf)
    // Poza ulicą tramwaj ma zielone torowisko, a w ulicy same szyny
    if (!street && !isWater(world.kind(x, y))) ribbon(s, line, 0, 0.36, 0.3, -0.3, 0.05, '#7fae45', '#8a7a68')
    for (const side of [-GAUGE, GAUGE]) ribbon(s, line, side, 0.018, 0.014, 0.03, street ? 0.062 : RAIL_TOP - 0.03, '#d6dae0', '#5c5f69')
    overhead(s, line, x, y, '#2f5d4a')
  }
}

const ROAD = 0.36
const ASPHALT = '#5d5f6b'

function drawRoad(s: Shape, x: number, y: number, mask: number, paved: boolean): void {
  const color = paved ? ASPHALT : '#777480'
  const deck = isWater(world.kind(x, y))
  const high = 0.035
  const low = deck ? -0.06 : -0.25
  const sides = mask & 0b01010101
  // Na skrzyżowaniu krawężniki łuków biegłyby przez środek, więc rysujemy same ramiona i pusty plac
  const square = countDirs(sides) > 2
  if (square) {
    const h = levelOf(x, y) + high
    const r = ROAD + 0.02
    s.quad(
      [x + 0.5 - r, h, y + 0.5 - r],
      [x + 0.5 - r, h, y + 0.5 + r],
      [x + 0.5 + r, h, y + 0.5 + r],
      [x + 0.5 + r, h, y + 0.5 - r],
      color
    )
  }
  for (const [a, b] of square ? dirsOf(sides).map((d): [null, Dir] => [null, d]) : ways(sides)) {
    const line = centreLine(x, y, a, b, levelOf)
    if (square)
      line[0] = {...line[0]!, x: line[0]!.x + (line.at(-1)!.x - line[0]!.x) * 0.72, z: line[0]!.z + (line.at(-1)!.z - line[0]!.z) * 0.72}
    ribbon(s, line, 0, ROAD + 0.05, ROAD, low, high, color, deck ? '#b7b0a6' : '#8f8272')
    if (paved) for (const side of [-1, 1]) ribbon(s, line, side * (ROAD + 0.055), 0.05, 0.05, low, high + 0.02, '#c9c3b8')
    if (countDirs(mask) === 2 && !world.rail(x, y)) {
      for (const k of along(line, 0.5)) {
        const tx = k.nz * 0.1
        const tz = -k.nx * 0.1
        const w = 0.014
        const h = k.y + high + 0.004
        s.quad(
          [k.x - k.nx * w - tx, h, k.z - k.nz * w - tz],
          [k.x + k.nx * w - tx, h, k.z + k.nz * w - tz],
          [k.x + k.nx * w + tx, h, k.z + k.nz * w + tz],
          [k.x - k.nx * w + tx, h, k.z - k.nz * w + tz],
          '#f1ede2'
        )
      }
    }
    if (deck) for (const side of [-1, 1]) ribbon(s, line, side * (ROAD + 0.08), 0.018, 0.018, high, 0.2, '#d8d2c6')
  }
}

const PORTAL_BODY = new Shape().box(0.55, -0.4, 0, 1, 1.5, 0.78, '#8a8093', {taper: 0.92})

/** Wszystko, co leży w kawałku i po czym się jeździ. Null, gdy nie ma niczego. */
export function trackGeometry(c: ClientChunk): BufferGeometry | null {
  const flat = new Shape()
  const batch = new Batch()
  const x0 = c.cx * CHUNK
  const y0 = c.cy * CHUNK
  for (let i = 0; i < CHUNK * CHUNK; i++) {
    const rail = c.rail[i]!
    const tram = c.tram[i]!
    const road = c.road[i]!
    if (!rail && !tram && !road) continue
    const x = x0 + (i % CHUNK)
    const y = y0 + Math.floor(i / CHUNK)
    if (road) drawRoad(flat, x, y, road, world.townAt(x, y) !== undefined)
    const kind = world.kind(x, y)
    if (rail) drawRail(flat, x, y, rail, c.wire[i] !== 0)
    if (tram) drawTram(flat, x, y, tram)
    const mask = rail || tram
    if (!mask) continue
    const dirs = dirsOf(mask)
    if (isWater(kind)) {
      const d = dirs[0]!
      batch.add(bridgeShape(isDiagonal(d)), x + 0.5, levelOf(x, y) + BED, y + 0.5, -Math.atan2(DY[d], DX[d]))
    }
    if (isRock(kind)) {
      for (const d of dirs) {
        if (isRock(world.kind(x + DX[d], y + DY[d])) || !hasDir(mask, d)) continue
        const level = (levelOf(x, y) + levelOf(x + DX[d], y + DY[d])) / 2
        const turn = -Math.atan2(-DY[d], -DX[d])
        const px = x + 0.5 + DX[d] / 2
        const pz = y + 0.5 + DY[d] / 2
        batch.add(PORTAL_BODY, px, level, pz, turn)
        batch.add(portalShape(), px, level, pz, turn)
      }
    }
  }
  batch.add(flat, 0, 0, 0)
  return batch.build()
}

import {type Dir, dirsOf, DX, DY, opposite, turnBetween} from '../../shared/geo.ts'
import {trackHeight} from '../../shared/worldgen.ts'
import {world} from '../world.ts'
import type {Shape, Vec} from './kit.ts'

// Wspólna geometria wszystkiego, co biegnie przez pola: torów, ulic i drutów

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

export interface Knot {
  x: number
  y: number
  z: number
  /** Prostopadła do jazdy */
  nx: number
  nz: number
}

/** Linia środkowa toru przez pole: od krawędzi `from` do krawędzi `to`; null = od środka pola */
export function centreLine(x: number, y: number, from: Dir | null, to: Dir, level: (x: number, y: number) => number): Knot[] {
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
export function ribbon(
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
export function* along(line: readonly Knot[], gap: number): Generator<Knot> {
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
export function ways(mask: number): [Dir | null, Dir][] {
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

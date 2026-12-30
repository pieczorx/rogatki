import {type Dir, dirsOf, dirTo, DX, DY, opposite, turnBetween} from '../../shared/geo.ts'
import {stopa, wysokosc} from '../../shared/wiadukty.ts'
import {world} from '../world.ts'
import type {Shape, Vec} from './kit.ts'

// Wspólna geometria wszystkiego, co biegnie przez pola: torów, ulic i drutów

/** Poziom podtorza na polu; tunel trzyma równy poziom, a most taki, jaki ma jego pomost */
export const levelOf = (x: number, y: number): number => world.level(x, y)

/**
 * Poziomy widziane z pola (x, y). Rampa wiaduktu zaczyna się od samej ziemi, więc to sąsiad zjeżdża do niej, a nie ona
 * do sąsiada.
 */
export const zPola =
  (x: number, y: number) =>
  (a: number, b: number): number => {
    const p = a === x && b === y ? undefined : world.wiadukt(a, b)
    if (!p?.rampa || !p.w.layer || !stopa(p, p.w.layer, dirTo(a, b, x, y)!)) return levelOf(a, b)
    // Krawędź pola leży w połowie drogi między oboma poziomami, a ma trafić dokładnie w początek rampy
    return 2 * wysokosc(p.w, p.i ? p.w.n : 0) - levelOf(x, y)
  }

/** Poziom podtorza w dowolnym punkcie trasy, gdy znany jest kierunek jazdy. Pole podaje ten, kto jedzie skosem przez cudzy róg. */
export function levelAt(px: number, py: number, angle: number, x = Math.floor(px), y = Math.floor(py)): number {
  const nad = world.wiadukty.poziom(null, px, py, angle)
  if (nad !== null) return nad
  const here = levelOf(x, y)
  let along = (px - x - 0.5) * Math.cos(angle) + (py - y - 0.5) * Math.sin(angle)
  let d = Math.round((angle * 4) / Math.PI) + 2
  if (along < 0) {
    along = -along
    d += 4
  }
  d = ((d % 8) + 8) % 8
  return here + (zPola(x, y)(x + DX[d]!, y + DY[d]!) - here) * Math.min(1, along / (d & 1 ? Math.SQRT2 : 1))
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

// --- Dopiski dla torów ---

/** Kąt, pod którym model z osią X wzdłuż toru i osią Z w stronę normalnej staje na linii */
export const turnOf = (k: Knot): number => Math.atan2(k.nx, k.nz)

export const lengthOf = (line: readonly Knot[]): number => {
  let sum = 0
  for (let i = 1; i < line.length; i++) sum += Math.hypot(line[i]!.x - line[i - 1]!.x, line[i]!.z - line[i - 1]!.z)
  return sum
}

/** Punkt linii w odległości `s` od początku; poza końcem przedłuża ją prosto */
export function knotAt(line: readonly Knot[], s: number): Knot {
  let left = s
  for (let i = 1; ; i++) {
    const a = line[i - 1]!
    const b = line[i]!
    const l = Math.hypot(b.x - a.x, b.z - a.z)
    if (left > l && i < line.length - 1) {
      left -= l
      continue
    }
    const t = left / l
    const k = Math.max(0, Math.min(1, t))
    const nx = a.nx + (b.nx - a.nx) * k
    const nz = a.nz + (b.nz - a.nz) * k
    const n = Math.hypot(nx, nz) || 1
    return {x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * k, z: a.z + (b.z - a.z) * t, nx: nx / n, nz: nz / n}
  }
}

/** Ta sama linia pocięta na `n` równych kawałków, od `from` do `to` */
export function cut(line: readonly Knot[], n: number, from = 0, to = lengthOf(line)): Knot[] {
  return Array.from({length: n + 1}, (_, i) => knotAt(line, from + ((to - from) * i) / n))
}

/** Równe odstępy, które na krawędzi pola schodzą się z sąsiadem: podkłady, żebra, słupki */
export function* evenly(line: readonly Knot[], gap: number): Generator<Knot> {
  const l = lengthOf(line)
  const n = Math.max(1, Math.round(l / gap))
  for (let i = 0; i < n; i++) yield knotAt(line, ((i + 0.5) / n) * l)
}

/** Punkt w układzie linii: `side` w bok, `up` nad podtorzem, `ahead` wzdłuż */
export const beside = (k: Knot, side: number, up: number, ahead = 0): Vec => [
  k.x + k.nx * side + k.nz * ahead,
  k.y + up,
  k.z + k.nz * side - k.nx * ahead
]

/**
 * Przeciąga przekrój przez linię: kolejne punkty przekroju to [w bok, w górę], od lewej do prawej, licem do góry.
 * `paint` dostaje numer odcinka i numer ścianki.
 */
export function sweep(
  s: Shape,
  line: readonly Knot[],
  profile: readonly (readonly [number, number])[],
  paint: string | ((segment: number, face: number) => string)
): void {
  for (let i = 1; i < line.length; i++) {
    const a = line[i - 1]!
    const b = line[i]!
    for (let f = 1; f < profile.length; f++) {
      const [l, lu] = profile[f - 1]!
      const [r, ru] = profile[f]!
      s.quad(
        beside(a, l, lu),
        beside(a, r, ru),
        beside(b, r, ru),
        beside(b, l, lu),
        typeof paint === 'string' ? paint : paint(i - 1, f - 1)
      )
    }
  }
}

import type {Point} from '../../shared/geo.ts'

/** Łamana jako kolejne x i y, tak jak przychodzi z serwera */
export type Kreska = readonly number[]

/** Najbliższe miejsce na łamanej: ile się od niej odeszło i ile jej jest do tego miejsca */
export function naTrasie(k: Kreska, p: Point): {obok: number; ile: number} {
  let best = {obok: Infinity, ile: 0}
  let przed = 0
  for (let i = 0; i < k.length; i += 2) {
    const [ax, ay] = [k[i]!, k[i + 1]!]
    const [bx, by] = [k[i + 2] ?? ax, k[i + 3] ?? ay]
    const [dx, dy] = [bx - ax, by - ay]
    const long = Math.hypot(dx, dy)
    const t = long ? Math.max(0, Math.min(1, ((p.x - ax) * dx + (p.y - ay) * dy) / long ** 2)) : 0
    const obok = Math.hypot(ax + dx * t - p.x, ay + dy * t - p.y)
    if (obok < best.obok) best = {obok, ile: przed + long * t}
    przed += long
  }
  return best
}

export function dlugosc(k: Kreska): number {
  let sum = 0
  for (let i = 0; i + 3 < k.length; i += 2) sum += Math.hypot(k[i + 2]! - k[i]!, k[i + 3]! - k[i + 1]!)
  return sum
}

/** To, co zostało z łamanej za pierwszymi `ile` polami */
export function odMiejsca(k: Kreska, ile: number): number[] {
  let przed = 0
  for (let i = 0; i + 3 < k.length; i += 2) {
    const [ax, ay, bx, by] = [k[i]!, k[i + 1]!, k[i + 2]!, k[i + 3]!]
    const long = Math.hypot(bx - ax, by - ay)
    if (przed + long > ile) {
      const t = (ile - przed) / long
      return [ax + (bx - ax) * t, ay + (by - ay) * t, ...k.slice(i + 2)]
    }
    przed += long
  }
  return k.slice(-2)
}

/** Punkt łamanej, który idący ma `naprzod` pól przed sobą; na końcu jest nim sam koniec */
export function przedSoba(k: Kreska, p: Point, naprzod: number): Point {
  const dalej = odMiejsca(k, naTrasie(k, p).ile + naprzod)
  return {x: dalej[0]!, y: dalej[1]!}
}

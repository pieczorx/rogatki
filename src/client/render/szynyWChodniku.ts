import {DX, DY, SIDES, SKOSY} from '../../shared/geo.ts'
import {world} from '../world.ts'
import {type Shape, shade, type Vec} from './kit.ts'
import {beside, centreLine, type Knot, levelOf, ways} from './line.ts'
import {ASPHALT} from './models/nawierzchnie.ts'
import {WYSTAJE} from './models/styk.ts'
import {wytnij} from './przetnij.ts'
import {ulica} from './torowisko.ts'

// Szyny w ulicy leżą równo z jezdnią, a chodnik wyżej, więc tam, gdzie tramwaj przez niego przechodzi, trzeba go wyciąć.

/** Pół pasa, który tramwaj zabiera chodnikowi: szyny z zalewą po obu stronach */
const PAS = 0.235
const SCIANA = '#b9b3a6'

/** Osie torów, które idą przez pole w poziomie jezdni, razem z tymi, które tylko ścinają jego róg */
export function szynyPrzez(x: number, y: number): Knot[][] {
  const out: Knot[][] = []
  const mask = world.naZiemi('tram', x, y)
  const tor = ulica(x, y)
  if (mask && tor && tor !== 'wydzielone') for (const [a, b] of ways(mask)) out.push(centreLine(x, y, a, b, levelOf))
  for (const d of SIDES) {
    const [nx, ny] = [x + DX[d], y + DY[d]]
    const obok = world.naZiemi('tram', nx, ny)
    if (!obok) continue
    // Chodnik ulicy na skos wychodzi poza jej pola, więc przykrywa też tor, który dopiero do niej dojeżdża
    const szeroko = (world.road(x, y) & SKOSY) !== 0
    for (const [a, b] of ways(obok)) {
      // Tor, który z sąsiada wychodzi na skos w naszą stronę, ścina nam róg
      const wNas = [a, b].some(k => k !== null && DX[k] * DX[d] + DY[k] * DY[d] < 0 && (k & 1 || szeroko))
      if (wNas) out.push(centreLine(nx, ny, a, b, levelOf))
    }
  }
  return out
}

/** Punkt (x, z) obok osi toru */
const na = (k: Knot, side: number): [number, number] => {
  const [x, , z] = beside(k, side, 0)
  return [x, z]
}

/** Czy w tym miejscu (x, z) jeździ tramwaj: latarnia ani drzewko tu nie stanie */
export const naSzynach = (linie: readonly (readonly Knot[])[], x: number, z: number): boolean =>
  linie.some(line =>
    line.some((q, i) => {
      const p = line[i - 1]
      if (!p) return false
      const [dx, dz] = [q.x - p.x, q.z - p.z]
      const t = Math.max(0, Math.min(1, ((x - p.x) * dx + (z - p.z) * dz) / (dx * dx + dz * dz)))
      return Math.hypot(x - p.x - dx * t, z - p.z - dz * t) < PAS
    })
  )

/**
 * Obniża do jezdni chodnik nad szynami. `od` to pierwszy wierzchołek pola, `grunt` jego poziom, a `kolor` nawierzchnia,
 * która zostaje w miejscu płyt.
 */
export function odslonSzyny(
  s: Shape,
  od: number,
  linie: readonly (readonly Knot[])[],
  grunt: (x: number, z: number) => number,
  kolor: string
): void {
  const {position: p} = s
  const wystaje = (i: number): boolean =>
    [0, 3, 6].some(k => p[i + k + 1]! > grunt(p[i + k]!, p[i + k + 2]!) + WYSTAJE && p[i + k + 1]! < grunt(p[i + k]!, p[i + k + 2]!) + 0.07)
  const dolozyc: (() => void)[] = []
  for (const line of linie)
    for (let i = 1; i < line.length; i++) {
      const [a, b] = [line[i - 1]!, line[i]!]
      const [l, r] = [-PAS, PAS]
      for (const {f, wyglad} of wytnij(s, od, [na(a, l), na(a, r), na(b, r), na(b, l)], wystaje)) {
        const nizej = (q: readonly number[]): Vec => [q[0]!, Math.min(q[1]!, grunt(q[0]!, q[2]!) + ASPHALT), q[2]!]
        const plasko = wyglad[1]! > 0.5
        dolozyc.push(() => {
          const od = s.vertices
          for (let j = 2; j < f.length; j++) s.tri(nizej(f[0]!), nizej(f[j - 1]!), nizej(f[j]!), kolor)
          // Pionowa ścianka zostaje w swoim kolorze, tylko niższa
          if (!plasko) for (let j = od * 3; j < p.length; j++) s.color[j] = wyglad[3 + (j % 3)]!
        })
        if (!plasko) continue
        // Przekrój płyty wzdłuż cięcia: bez niego chodnik wisiałby w powietrzu
        for (const side of [l, r]) {
          const [x0, z0] = na(a, side)
          const [x1, z1] = na(b, side)
          const long = Math.hypot(x1 - x0, z1 - z0)
          const obok = (q: readonly number[]): boolean => Math.abs((q[0]! - x0) * (z1 - z0) - (q[2]! - z0) * (x1 - x0)) / long < 1e-5
          for (const [j, q] of f.entries()) {
            const o = f[(j + 1) % f.length]!
            if (!obok(q) || !obok(o) || Math.hypot(q[0] - o[0], q[2] - o[2]) < 1e-5) continue
            const przod = (o[0] - q[0]) * (x1 - x0) + (o[2] - q[2]) * (z1 - z0) > 0 === side > 0
            const [m, n] = przod ? [o, q] : [q, o]
            dolozyc.push(() => void s.quad(nizej(m), nizej(n), n, m, shade(SCIANA, 0.94)))
          }
        }
      }
    }
  for (const f of dolozyc) f()
}
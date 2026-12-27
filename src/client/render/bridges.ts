import {type Dir, dirsOf, DX, DY, isDiagonal, opposite} from '../../shared/geo.ts'
import {hash} from '../../shared/random.ts'
import {isWater, Terrain} from '../../shared/worldgen.ts'
import {world} from '../world.ts'
import {shade, type Vec} from './kit.ts'
import type {Lamp} from './lamps.ts'
import {beside, centreLine, cut, type Knot, lengthOf, levelOf, sweep, ways} from './line.ts'
import {bridgeLights, bridgePiece, type BridgeKind, pillar, riprap} from './models/bridges.ts'
import {BED} from './models/rails.ts'
import {stick} from './models/tools.ts'
import type {Pen} from './tracks.ts'

export type {BridgeKind} from './models/bridges.ts'

interface Run {
  kind: BridgeKind
  /** Które to pole mostu i ile ich jest, licząc od strony kierunku `from` */
  i: number
  n: number
  from: Dir
  seed: number
}

const maskAt = (x: number, y: number): number => world.rail(x, y) || world.tram(x, y)

/** Prosty odcinek nad wodą, do którego należy pole */
function runOf(x: number, y: number, mask: number): Run {
  const dirs = dirsOf(mask)
  const [a, b] = dirs
  if (dirs.length !== 2 || a === undefined || b === undefined || opposite(a) !== b)
    return {kind: 'filary', i: 0, n: 1, from: dirs[0] ?? 0, seed: 0}
  const walk = (d: Dir): number => {
    let n = 0
    for (; n < 80; n++) {
      const [nx, ny] = [x + DX[d] * (n + 1), y + DY[d] * (n + 1)]
      if (!isWater(world.kind(nx, ny)) || maskAt(nx, ny) !== mask) break
    }
    return n
  }
  const i = walk(a)
  const n = i + walk(b) + 1
  const seed = hash(x + DX[a] * i, y + DY[a] * i, 37)
  const river = world.kind(x, y) === Terrain.RIVER
  const kind = n > 9 ? 'luki' : n <= 5 && river && seed % 5 < 3 ? 'kamienny' : n === 1 ? 'kamienny' : 'kratownica'
  return {kind, i, n, from: a, seed}
}

export const bridgeKind = (x: number, y: number, mask: number): BridgeKind => runOf(x, y, mask).kind

/** Pomost na łuku albo rozjeździe: płyta idzie za torem, a barierka omija drugi tor */
function curved(pen: Pen, x: number, y: number, mask: number): void {
  const {s} = pen
  const all = ways(mask)
  const lines = all.map(([a, b]) => centreLine(x, y, a, b, levelOf))
  const free = (p: Vec, own: readonly Knot[]): boolean =>
    lines.every(l => l === own || cut(l, 8).every(k => Math.hypot(k.x - p[0], k.z - p[2]) > 0.4))
  for (const [i, line] of lines.entries()) {
    const knots = cut(line, 6, all[i]![0] === null ? -0.3 : 0)
    const lift = -i * 0.002
    s.look({season: 'odsniezany'})
    sweep(
      s,
      knots,
      [
        [-0.52, -0.16],
        [-0.52, 0.045],
        [-0.42, 0.045],
        [-0.41, BED + lift],
        [0.41, BED + lift],
        [0.42, 0.045],
        [0.52, 0.045],
        [0.52, -0.16]
      ],
      (k, f) => (f === 3 ? shade('#a49b92', 0.96 + (k % 3) * 0.03) : f === 0 || f === 6 ? '#cfc6b6' : '#ddd4c4')
    )
    for (const side of [-0.475, 0.475])
      for (let k = 1; k < knots.length; k++) {
        const [a, b] = [knots[k - 1]!, knots[k]!]
        if (!free(beside(a, side, 0), line) || !free(beside(b, side, 0), line)) continue
        for (const h of [0.13, 0.225]) stick(s, beside(a, side, h), beside(b, side, h), h > 0.2 ? 0.011 : 0.007, '#5d93a4')
        const [px, py, pz] = beside(a, side, 0.04)
        s.box(px, py, pz, 0.018, 0.19, 0.018, '#4f7d8c')
      }
    s.look()
    if (lengthOf(line) > 0.4) pen.put(pillar(), x + 0.5, levelOf(x, y), y + 0.5)
  }
}

/** Most pod torem na polu z wodą */
export function bridge(pen: Pen, lamps: Lamp[], x: number, y: number, mask: number): void {
  const run = runOf(x, y, mask)
  if (run.kind === 'filary') {
    curved(pen, x, y, mask)
    return
  }
  const {kind, i, n, from, seed} = run
  const to = opposite(from)
  const turn = Math.atan2(-DY[to], DX[to])
  const diagonal = isDiagonal(to)
  const level = levelOf(x, y)
  pen.put(bridgePiece(kind, i, n, diagonal, seed), x + 0.5, level, y + 0.5, turn)
  const [cos, sin] = [Math.cos(turn), Math.sin(turn)]
  for (const [lx, , lz] of bridgeLights(kind, i, n, diagonal))
    lamps.push({x: x + 0.5 + lx * cos + lz * sin, z: y + 0.5 - lx * sin + lz * cos, r: 2.4, color: '#ffc978', power: 0.9})
  for (const [end, d] of [
    [i === 0, from],
    [i === n - 1, to]
  ] as const)
    if (end) pen.put(riprap(), x + 0.5 + DX[d] * 0.5, level, y + 0.5 + DY[d] * 0.5, turn)
}

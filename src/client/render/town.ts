import {type BufferGeometry, Mesh, type Object3D} from 'three'
import {buildingType} from '../../shared/catalog/buildings.ts'
import {CHUNK, type Dir, DX, DY, SIDES, turn as swing} from '../../shared/geo.ts'
import {hash} from '../../shared/random.ts'
import {isBuildable} from '../../shared/worldgen.ts'
import {type ClientChunk, world} from '../world.ts'
import {Batch} from './batch.ts'
import {env} from './env.ts'
import type {Built} from './ground.ts'
import {Shape, WORLD} from './kit.ts'
import type {Lamp} from './lamps.ts'
import {buildingModel, kamienicaRog, type Part, partsOf, spotsOf} from './models/index.ts'

const TOWN_COLORS = ['#d8322a', '#14284b', '#1f8f5f', '#e08a1c', '#7a4fa3', '#1f7fa8', '#b0386f']
export const ownerColor = (owner: number | null): string => (owner === null ? '#8a8a86' : TOWN_COLORS[owner % TOWN_COLORS.length]!)

/** Czy wzdłuż boku `d` budynku biegnie ulica */
function street(x: number, y: number, size: number, d: Dir): boolean {
  for (let i = 0; i < size; i++) {
    const tx = DX[d] ? (DX[d] > 0 ? x + size : x - 1) : x + i
    const ty = DY[d] ? (DY[d] > 0 ? y + size : y - 1) : y + i
    if (world.road(tx, ty)) return true
  }
  return false
}

/** W którą stronę budynek zwraca front: do ulicy, a jak jej nie ma, to na południe */
function facing(x: number, y: number, size: number, seed: number): Dir {
  const found = SIDES.filter(d => street(x, y, size, d))
  return found.length ? found[seed % found.length]! : 4
}

/** Kamienica na rogu dwóch ulic ma dwa fronty: +Z w stronę wyniku i +X w stronę następnej ulicy */
function cornerOf(x: number, y: number): Dir | null {
  return SIDES.find(d => street(x, y, 1, d) && street(x, y, 1, swing(d, -2))) ?? null
}

const solid = new WeakMap<Shape, BufferGeometry>()
const geometryOf = (s: Shape): BufferGeometry => {
  let g = solid.get(s)
  if (!g) solid.set(s, (g = s.build()))
  return g
}

/** Koło młyńskie, śmigła, karuzela: kręcą się same, bo kąt wynika z zegara świata */
function moving(p: Part, x: number, y: number, z: number, turn: number): Mesh {
  const mesh = new Mesh(geometryOf(p.shape), WORLD)
  mesh.userData.shared = true
  mesh.castShadow = mesh.receiveShadow = true
  mesh.position.set(x, y, z)
  mesh.rotation.set(0, turn, 0, 'YXZ')
  mesh.matrixAutoUpdate = false
  const start = (hash(Math.round(x * 8), Math.round(z * 8), 3) % 628) / 100
  const pose = (): void => {
    const a = start + (env.time.value / 1000) * p.spins * Math.PI * 2
    mesh.rotation[p.axis] = p.axis === 'y' ? turn + a : a
    mesh.updateMatrix()
    mesh.matrixWorld.copy(mesh.matrix)
  }
  pose()
  mesh.onBeforeRender = pose
  mesh.onBeforeShadow = pose
  return mesh
}

/** Najniższy i najwyższy punkt gruntu pod budynkiem: na stoku dom stoi na podmurówce równej z najwyższym rogiem */
export function footing(x: number, y: number, size: number): {low: number; high: number} {
  let [low, high] = [Infinity, -Infinity]
  for (const [u, v] of [
    [0.02, 0.02],
    [size - 0.02, 0.02],
    [0.02, size - 0.02],
    [size - 0.02, size - 0.02],
    [size / 2, size / 2]
  ] as const) {
    const h = world.ground(x + u, y + v)
    low = Math.min(low, h)
    high = Math.max(high, h)
  }
  return {low, high}
}

/** Budynki kawałka razem ze światłem witryn i ruchomymi częściami */
export function townLayer(c: ClientChunk): Built {
  const batch = new Batch()
  const base = new Shape()
  const lamps: Lamp[] = []
  const extra: Object3D[] = []
  const x0 = c.cx * CHUNK
  const y0 = c.cy * CHUNK
  for (const b of world.buildings.values()) {
    if (b.x < x0 || b.y < y0 || b.x >= x0 + CHUNK || b.y >= y0 + CHUNK) continue
    const {size} = buildingType(b.type)
    const seed = hash(b.x, b.y, 13)
    const mid = size / 2
    const corner = b.type === 'kamienica' && b.turn === undefined ? cornerOf(b.x, b.y) : null
    const shape = corner === null ? buildingModel(b.type, seed) : kamienicaRog(seed)
    // Obrót wybrany przez gracza wygrywa z ulicą
    const d = b.turn === undefined ? (corner ?? facing(b.x, b.y, size, seed)) : (((4 + 2 * b.turn) % 8) as Dir)
    const turn = Math.atan2(DX[d], DY[d])
    const {low, high} = footing(b.x, b.y, size)
    const [x, y, z] = [b.x + mid, high, b.y + mid]
    if (high - low > 0.03) base.box(x, low - 0.08, z, size - 0.01, high - low + 0.082, size - 0.01, '#a39c90')
    batch.add(shape, x, y, z, turn)
    const [cos, sin] = [Math.cos(turn), Math.sin(turn)]
    for (const p of spotsOf(shape))
      lamps.push({x: x + p.x * cos + p.z * sin, z: z - p.x * sin + p.z * cos, r: p.r, color: p.color, power: p.power})
    for (const p of partsOf(shape)) extra.push(moving(p, x + p.x * cos + p.z * sin, y + p.y, z - p.x * sin + p.z * cos, turn + p.turn))
  }
  batch.add(base, 0, 0, 0)
  return {geometry: batch.pieces(), lamps, extra}
}

/** Granice miast: słupki w kolorze właściciela, sznur i chorągiewki wzdłuż krawędzi działek */
export function borderLayer(c: ClientChunk): Built {
  const s = new Shape()
  const PLOT = 4
  const x0 = c.cx * CHUNK
  const y0 = c.cy * CHUNK
  for (let x = x0; x < x0 + CHUNK; x += PLOT) {
    for (let y = y0; y < y0 + CHUNK; y += PLOT) {
      const town = world.townAt(x, y)
      if (!town) continue
      const color = ownerColor(town.owner)
      for (const [dx, dy, ax, ay, bx, by] of [
        [0, -1, 0, 0, 1, 0],
        [0, 1, 0, 1, 1, 1],
        [-1, 0, 0, 0, 0, 1],
        [1, 0, 1, 0, 1, 1]
      ] as const) {
        if (world.townAt(x + dx * PLOT, y + dy * PLOT)?.id === town.id) continue
        for (let i = 0; i < PLOT; i++) {
          const px = x + ax * PLOT + (bx - ax) * i - dx * 0.06
          const pz = y + ay * PLOT + (by - ay) * i - dy * 0.06
          const qx = px + (bx - ax)
          const qz = pz + (by - ay)
          // Przez ulicę, tor i wodę granica jest otwarta
          const tx = Math.floor(px + (bx - ax) * 0.5 - dx * 0.2)
          const ty = Math.floor(pz + (by - ay) * 0.5 - dy * 0.2)
          if (!isBuildable(world.kind(tx, ty)) || world.road(tx, ty) || world.rail(tx, ty) || world.tram(tx, ty)) continue
          const h1 = world.ground(px, pz)
          const h2 = world.ground(qx, qz)
          if (i % 2 === 0) {
            for (let k = 0; k < 4; k++) s.box(px, h1 + k * 0.07, pz, 0.045, 0.07, 0.045, k % 2 ? '#f7f5ee' : color)
            s.box(px, h1 + 0.28, pz, 0.058, 0.018, 0.058, '#f7f5ee', {taper: 0.4, bottom: true})
          }
          const nx = (by - ay) * 0.007
          const nz = (bx - ax) * 0.007
          const middle = [(px + qx) / 2, (h1 + h2) / 2 + 0.2, (pz + qz) / 2] as const
          s.tube([[px, h1 + 0.24, pz], middle, [qx, h2 + 0.24, qz]], 0.006, '#e6dfcf', {sides: 3, caps: false})
          s.as({sway: 0.35, season: 'czysty'}, q => {
            for (let k = 0; k < 4; k++) {
              const t = (k + 0.5) / 4
              const [fx, fy, fz] = [px + (qx - px) * t, h1 + (h2 - h1) * t + 0.238 - Math.sin(t * Math.PI) * 0.034, pz + (qz - pz) * t]
              const [ux, uz] = [(bx - ax) * 0.045, (by - ay) * 0.045]
              const tone = k % 2 ? '#f7f5ee' : color
              q.tri([fx - ux + nx, fy, fz - uz - nz], [fx + nx, fy - 0.1, fz - nz], [fx + ux + nx, fy, fz + uz - nz], tone)
              q.tri([fx + ux - nx, fy, fz + uz + nz], [fx - nx, fy - 0.1, fz + nz], [fx - ux - nx, fy, fz - uz + nz], tone)
            }
          })
        }
      }
    }
  }
  return {geometry: s.vertices ? s.build() : null}
}

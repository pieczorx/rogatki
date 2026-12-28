import {type BufferGeometry, Mesh, type Object3D} from 'three'
import {PLOT} from '../../shared/balance.ts'
import {type BuildingType, buildingType} from '../../shared/catalog/buildings.ts'
import {CHUNK, type Dir, DX, DY, SIDES, turn as swing} from '../../shared/geo.ts'
import {angleOf, cellsOf} from '../../shared/obrys.ts'
import type {BuildingInfo} from '../../shared/protocol.ts'
import {hash} from '../../shared/random.ts'
import {isBuildable} from '../../shared/worldgen.ts'
import {type ClientChunk, world} from '../world.ts'
import {Batch} from './batch.ts'
import {env} from './env.ts'
import type {Built} from './ground.ts'
import {Shape, WORLD} from './kit.ts'
import type {Lamp} from './lamps.ts'
import {buildingModel, kamienicaRog, type Part, partsOf, spotsOf} from './models/index.ts'
import {chimneysOf} from './models/miasto/klocki.ts'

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

/** Najniższy i najwyższy punkt gruntu pod ścianami: na stoku budynek stoi na podmurówce równej z najwyższym rogiem */
export function footing(type: BuildingType, x: number, y: number, turn = 0): {low: number; high: number} {
  // Pomost stoi na palach: deski są równo z brzegiem, a nie z dnem
  if (type.onWater) return {low: 0, high: 0}
  const cells = cellsOf(type, turn)
  const walls = cells.filter(c => c.solid)
  let [low, high] = [Infinity, -Infinity]
  // Daszek stacji nie ma ścian, więc patrzy na wszystko, co ma pod sobą
  for (const c of walls.length ? walls : cells) {
    for (const [u, v] of [
      [0.02, 0.02],
      [0.98, 0.02],
      [0.02, 0.98],
      [0.98, 0.98]
    ] as const) {
      const h = world.ground(x + c.x + u, y + c.y + v)
      low = Math.min(low, h)
      high = Math.max(high, h)
    }
  }
  return {low, high}
}
export interface Komin {
  x: number
  y: number
  h: number
}
/** Skąd z tego budynku leci dym. Obrót liczy się tak samo jak w `townLayer` poniżej. */
export function kominyOf(b: BuildingInfo): Komin[] {
  const type = buildingType(b.type)
  const seed = hash(b.x, b.y, 13)
  const corner = b.type === 'kamienica' && b.turn === undefined ? cornerOf(b.x, b.y) : null
  const tips = chimneysOf(corner === null ? buildingModel(b.type, seed) : kamienicaRog(seed))
  if (!tips.length) return []
  const d = corner ?? facing(b.x, b.y, type.size, seed)
  const turn = b.turn === undefined && !type.plan ? Math.atan2(DX[d], DY[d]) : angleOf(b.turn ?? 0)
  const {high} = footing(type, b.x, b.y, b.turn)
  const [cos, sin] = [Math.cos(turn), Math.sin(turn)]
  const mid = type.size / 2
  return tips.map(([x, h, z]) => ({x: b.x + mid + x * cos + z * sin, y: b.y + mid - x * sin + z * cos, h: high + h}))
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
    const type = buildingType(b.type)
    const {size} = type
    const seed = hash(b.x, b.y, 13)
    const mid = size / 2
    const corner = b.type === 'kamienica' && b.turn === undefined ? cornerOf(b.x, b.y) : null
    const shape = corner === null ? buildingModel(b.type, seed) : kamienicaRog(seed)
    // Do ulicy obracają się tylko chaty z generatora. Reszta stoi dokładnie tak, jak jej pola, bo pod łukiem jedzie pociąg.
    const free = b.turn === undefined && !type.plan
    const d = corner ?? facing(b.x, b.y, size, seed)
    const turn = free ? Math.atan2(DX[d], DY[d]) : angleOf(b.turn ?? 0)
    const {low, high} = footing(type, b.x, b.y, b.turn)
    const [x, y, z] = [b.x + mid, high, b.y + mid]
    if (high - low > 0.03) {
      if (!type.plan) base.box(x, low - 0.08, z, size - 0.01, high - low + 0.082, size - 0.01, '#a39c90')
      else
        for (const q of cellsOf(type, b.turn))
          if (q.solid) base.box(b.x + q.x + 0.5, low - 0.08, b.y + q.y + 0.5, 1, high - low + 0.082, 1, '#a39c90')
    }
    batch.add(shape, x, y, z, turn)
    const [cos, sin] = [Math.cos(turn), Math.sin(turn)]
    for (const p of spotsOf(shape))
      lamps.push({x: x + p.x * cos + p.z * sin, z: z - p.x * sin + p.z * cos, r: p.r, color: p.color, power: p.power})
    for (const p of partsOf(shape)) extra.push(moving(p, x + p.x * cos + p.z * sin, y + p.y, z - p.x * sin + p.z * cos, turn + p.turn))
  }
  batch.add(base, 0, 0, 0)
  return {geometry: batch.pieces(), lamps, extra}
}

/** Granica miejscowości: zielono-białe słupki na zakrętach. Czyja jest ziemia, mówią krawężniki działek. */
export function borderLayer(c: ClientChunk): Built {
  const s = new Shape().look({season: 'odsniezany'})
  const x0 = c.cx * CHUNK
  const y0 = c.cy * CHUNK
  for (let x = x0; x < x0 + CHUNK; x += PLOT) {
    for (let y = y0; y < y0 + CHUNK; y += PLOT) {
      const id = world.townAt(x, y)?.id
      const west = world.townAt(x - PLOT, y)?.id
      const north = world.townAt(x, y - PLOT)?.id
      const across = world.townAt(x - PLOT, y - PLOT)?.id
      // Narożnik czterech działek stoi na granicy tylko tam, gdzie ona skręca
      if ((id === west && north === across) || (id === north && west === across)) continue
      if (world.road(x, y) || world.rail(x, y) || world.tram(x, y) || !isBuildable(world.kind(x, y))) continue
      const h = world.ground(x, y)
      for (let k = 0; k < 4; k++) s.box(x, h + k * 0.09, y, 0.07, 0.09, 0.07, k % 2 ? '#1c7f55' : '#f7f5ee')
      s.box(x, h + 0.36, y, 0.09, 0.025, 0.09, '#1c7f55', {taper: 0.5, bottom: true})
    }
  }
  return {geometry: s.vertices ? s.build() : null}
}

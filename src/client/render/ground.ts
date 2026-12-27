import {InstancedMesh, Matrix4, Mesh, type Object3D, Quaternion, type Scene, Vector3} from 'three'
import {CHUNK, chunkAt, chunkKey, chunkOf, inChunks, toChunk} from '../../shared/geo.ts'
import {chance, hash} from '../../shared/random.ts'
import {type ClientChunk, world} from '../world.ts'
import {borderGeometry, decorGeometry} from './decor.ts'
import {Shape, WORLD, worldMaterial} from './kit.ts'
import {terrainMeshes} from './terrain.ts'
import {trackGeometry} from './tracks.ts'

type Layer = 'tracks' | 'decor' | 'border'

interface Tile {
  chunk: ClientChunk
  terrain: Mesh[]
  layers: Partial<Record<Layer, Mesh>>
}

const TOWN_COLORS = ['#d8322a', '#14284b', '#1f8f5f', '#e08a1c', '#7a4fa3', '#1f7fa8', '#b0386f']
export const ownerColor = (owner: number | null): string => (owner === null ? '#8a8a86' : TOWN_COLORS[owner % TOWN_COLORS.length]!)

/** Kawałki mapy na scenie. Budowanie siatek rozkłada na klatki, żeby wejście w nowy teren nie szarpało obrazem. */
export class Ground {
  readonly #scene: Scene
  readonly #tiles = new Map<number, Tile>()
  /** Co jest do zrobienia: warstwa danego kawałka albo cały kawałek */
  readonly #todo = new Map<string, {key: number; layer: Layer | 'all'}>()

  constructor(scene: Scene) {
    this.#scene = scene
    world.on('chunk', c => {
      this.#ask(c.key, 'all')
      // Sąsiedzi mogli narysować tor i granicę do krawędzi, zanim znali ten kawałek
      for (const [dx, dy] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1]
      ] as const) {
        const near = chunkKey(c.cx + dx, c.cy + dy)
        if (this.#tiles.has(near)) for (const layer of ['tracks', 'border'] as const) this.#ask(near, layer)
      }
    })
    world.on('chunk-gone', key => this.#drop(key))
    world.on('tiles', tiles => {
      for (const {x, y} of tiles) {
        this.#ask(chunkAt(x, y), 'decor')
        for (const [dx, dy] of [
          [0, 0],
          [1, 0],
          [-1, 0],
          [0, 1],
          [0, -1]
        ] as const) {
          this.#ask(chunkAt(x + dx, y + dy), 'tracks')
        }
      }
    })
    const place = (b: {x: number; y: number}): void => this.#ask(chunkAt(b.x, b.y), 'decor')
    world.on('building', place)
    world.on('building-gone', place)
    world.on('station', s => {
      place(s)
      this.#ask(chunkAt(s.x, s.y), 'tracks')
    })
    world.on('station-gone', place)
    world.on('plots', () => {
      for (const key of this.#tiles.keys()) for (const layer of ['border', 'tracks'] as const) this.#ask(key, layer)
    })
  }

  #ask(key: number, layer: Layer | 'all'): void {
    if (layer === 'all' || this.#tiles.has(key)) this.#todo.set(`${key}${layer}`, {key, layer})
  }

  #drop(key: number): void {
    const tile = this.#tiles.get(key)
    if (!tile) return
    for (const m of [...tile.terrain, ...Object.values(tile.layers)]) {
      this.#scene.remove(m)
      m.geometry.dispose()
    }
    this.#tiles.delete(key)
  }

  /** Zwraca false, gdy nie ma już nic do zrobienia */
  work(focusX: number, focusY: number, budgetMs: number): boolean {
    const until = performance.now() + budgetMs
    while (this.#todo.size) {
      let next: {id: string; key: number; layer: Layer | 'all'; far: number} | null = null
      for (const [id, {key, layer}] of this.#todo) {
        const c = chunkOf(key)
        const far = Math.hypot((c.x + 0.5) * CHUNK - focusX, (c.y + 0.5) * CHUNK - focusY)
        if (!next || far < next.far) next = {id, key, layer, far}
      }
      this.#todo.delete(next!.id)
      this.#build(next!.key, next!.layer)
      if (performance.now() > until) return true
    }
    return false
  }

  get busy(): boolean {
    return this.#todo.size > 0
  }

  #build(key: number, layer: Layer | 'all'): void {
    const chunk = world.chunks.get(key)
    if (!chunk) return
    if (layer === 'all') {
      this.#drop(key)
      const terrain = terrainMeshes(chunk)
      this.#scene.add(...terrain)
      this.#tiles.set(key, {chunk, terrain, layers: {}})
      for (const l of ['tracks', 'decor', 'border'] as const) this.#ask(key, l)
      return
    }
    const tile = this.#tiles.get(key)
    if (!tile) return
    const old = tile.layers[layer]
    if (old) {
      this.#scene.remove(old)
      old.geometry.dispose()
      delete tile.layers[layer]
    }
    const geometry =
      layer === 'tracks'
        ? trackGeometry(chunk)
        : layer === 'decor'
          ? decorGeometry(chunk)
          : borderGeometry(chunk, id => ownerColor(world.towns.get(id)?.owner ?? null))
    if (!geometry) return
    const mesh = new Mesh(geometry, WORLD)
    mesh.castShadow = layer !== 'border'
    mesh.receiveShadow = true
    mesh.matrixAutoUpdate = false
    tile.layers[layer] = mesh
    this.#scene.add(mesh)
  }
}

const PUFF = new Shape()
  .lathe(
    0,
    0,
    0,
    [
      [0, -0.5],
      [0.8, -0.32],
      [1, 0.05],
      [0.62, 0.5],
      [0, 0.66]
    ],
    '#ffffff',
    7
  )
  .lathe(
    0.95,
    -0.1,
    0.25,
    [
      [0, -0.36],
      [0.6, -0.2],
      [0.7, 0.1],
      [0.36, 0.4],
      [0, 0.48]
    ],
    '#f4f8ff',
    6
  )
  .lathe(
    -0.85,
    -0.12,
    -0.2,
    [
      [0, -0.34],
      [0.56, -0.18],
      [0.64, 0.1],
      [0.3, 0.36],
      [0, 0.42]
    ],
    '#eef4fd',
    6
  )

const PUFFS = 13
/** Kawałki w tej odległości od środka obrazu dostają chmury, jeśli nikt ich nie odkrył */
const REACH = 4

/** Nieodkryty świat przykrywa kołdra z chmur; odkryty kawałek chmury zwijają */
export class Clouds {
  readonly #mesh: InstancedMesh
  #center = -1
  #count = -1
  readonly #fading = new Map<number, number>()
  #seen = new Set<number>()

  constructor(scene: Scene) {
    const material = worldMaterial({transparent: true, opacity: 0.96})
    this.#mesh = new InstancedMesh(PUFF.build(), material, (REACH * 2 + 1) ** 2 * PUFFS)
    this.#mesh.frustumCulled = false
    this.#mesh.renderOrder = 3
    scene.add(this.#mesh as Object3D)
    world.on('chunk', () => (this.#count = -1))
  }

  update(x: number, y: number, time: number): void {
    const center = chunkAt(x, y)
    const fresh = center !== this.#center || world.explored.size !== this.#count
    if (!fresh && !this.#fading.size) return
    if (world.explored.size !== this.#count) {
      for (const key of world.explored) if (!this.#seen.has(key) && this.#seen.size) this.#fading.set(key, time)
      this.#seen = new Set(world.explored)
    }
    this.#center = center
    this.#count = world.explored.size
    let n = 0
    const matrix = new Matrix4()
    const spot = new Vector3()
    const turn = new Quaternion()
    const size = new Vector3()
    const up = new Vector3(0, 1, 0)
    for (let cx = toChunk(x) - REACH; cx <= toChunk(x) + REACH; cx++) {
      for (let cy = toChunk(y) - REACH; cy <= toChunk(y) + REACH; cy++) {
        if (!inChunks(cx, cy)) continue
        const key = chunkKey(cx, cy)
        const since = this.#fading.get(key)
        const left = since === undefined ? (world.explored.has(key) ? 0 : 1) : 1 - (time - since) / 1400
        if (left <= 0) {
          this.#fading.delete(key)
          continue
        }
        for (let i = 0; i < PUFFS; i++) {
          const h = hash(cx, cy, i)
          spot.set(
            (cx + ((i % 4) + 0.2 + chance(h, 1) * 0.6) / 4) * CHUNK,
            3.4 + chance(h, 2) * 1.6 + (1 - left) * 3,
            (cy + (Math.floor(i / 4) + 0.2 + chance(h, 3) * 0.6) / 3.4) * CHUNK
          )
          turn.setFromAxisAngle(up, chance(h, 4) * 6.28)
          const s = (4.6 + chance(h, 5) * 3) * Math.sqrt(left)
          size.set(s * 1.15, s * 0.55, s)
          this.#mesh.setMatrixAt(n++, matrix.compose(spot, turn, size))
        }
      }
    }
    this.#mesh.count = n
    this.#mesh.instanceMatrix.needsUpdate = true
  }
}

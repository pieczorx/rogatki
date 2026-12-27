import {InstancedMesh, Matrix4, type Object3D, Quaternion, type Scene, Vector3} from 'three'
import {CHUNK, chunkAt, chunkKey, inChunks, toChunk} from '../../shared/geo.ts'
import {chance, hash} from '../../shared/random.ts'
import {world} from '../world.ts'
import {Shape, worldMaterial} from './kit.ts'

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

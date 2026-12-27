import {InstancedMesh, Matrix4, type Object3D, Quaternion, type Scene, Vector3} from 'three'
import {CHUNK, chunkAt, chunkKey, inChunks, smooth, toChunk} from '../../shared/geo.ts'
import {chance, hash} from '../../shared/random.ts'
import {world} from '../world.ts'
import type {Frame} from './diorama.ts'
import {env} from './env.ts'
import {Shape, worldMaterial} from './kit.ts'

const WHITE = ['#dfe8f3', '#d0dcea', '#eaf0f7', '#c5d3e4']

/** Kłąb z kilku kanciastych brył na płaskim spodzie, jak wycięty z papieru */
function puff(seed: number, blobs: number, flat: number): Shape {
  const s = new Shape().look({season: 'czysty'})
  for (let i = 0; i < blobs; i++) {
    const h = hash(seed, i, 21)
    const a = i * 2.4 + seed
    const far = i ? 0.55 + ((h & 255) / 255) * 0.42 : 0
    const r = i ? 0.62 - i * 0.05 + ((h >>> 8) & 255) / 1400 : 0.86
    s.ico(Math.cos(a) * far * 1.15, r * 0.2 - (i ? 0.1 : 0), Math.sin(a) * far * 0.8, r, WHITE, {
      detail: i < 2 ? 1 : 0,
      jag: 0.13,
      squash: 0.78,
      seed: seed * 7 + i,
      flat
    })
  }
  return s
}

const PUFFS = 16
/** Kawałki w tej odległości od środka obrazu dostają chmury, jeśli nikt ich nie odkrył */
const REACH = 4
const SHAPES = 3
const SKY = 26

/** Nieodkryty świat przykrywa kołdra z chmur; odkryty kawałek chmury zwijają */
export class Clouds {
  readonly #quilt: InstancedMesh[] = []
  #center = -1
  #count = -1
  readonly #fading = new Map<number, number>()
  #seen = new Set<number>()
  readonly #matrix = new Matrix4()
  readonly #spot = new Vector3()
  readonly #turn = new Quaternion()
  readonly #size = new Vector3()
  readonly #up = new Vector3(0, 1, 0)

  constructor(scene: Scene) {
    const material = worldMaterial()
    for (let i = 0; i < SHAPES; i++) {
      const quilt = new InstancedMesh(puff(i + 1, 5, 0.4).build(), material, Math.ceil(((REACH * 2 + 1) ** 2 * PUFFS) / SHAPES) + PUFFS)
      quilt.renderOrder = 3
      quilt.frustumCulled = false
      quilt.count = 0
      scene.add(quilt as Object3D)
      this.#quilt.push(quilt)
    }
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
    const counts = this.#quilt.map(() => 0)
    for (let cx = toChunk(x) - REACH; cx <= toChunk(x) + REACH; cx++) {
      for (let cy = toChunk(y) - REACH; cy <= toChunk(y) + REACH; cy++) {
        if (!inChunks(cx, cy)) continue
        const key = chunkKey(cx, cy)
        const since = this.#fading.get(key)
        const left = since === undefined ? (world.explored.has(key) ? 0 : 1) : 1 - (time - since) / 1600
        if (left <= 0) {
          this.#fading.delete(key)
          continue
        }
        for (let i = 0; i < PUFFS; i++) {
          const h = hash(cx, cy, i)
          // Każdy kłąb odpływa na zewnątrz i w górę we własnym tempie
          const gone = smooth(chance(h, 6) * 0.4, 1, 1 - left)
          const s = (3.9 + chance(h, 5) * 2.9) * (1 - gone)
          if (s < 0.05) continue
          const px = (cx + ((i % 4) + 0.15 + chance(h, 1) * 0.7) / 4) * CHUNK
          const pz = (cy + (Math.floor(i / 4) + 0.15 + chance(h, 3) * 0.7) / 4) * CHUNK
          this.#spot.set(px + (px - x) * gone * 0.14, 2.6 + chance(h, 2) * 1.9 + gone * 4, pz + (pz - y) * gone * 0.14)
          this.#turn.setFromAxisAngle(this.#up, chance(h, 4) * 6.28)
          this.#size.set(s * 1.1, s * (0.62 + chance(h, 7) * 0.3), s)
          const k = i % SHAPES
          this.#quilt[k]!.setMatrixAt(counts[k]!++, this.#matrix.compose(this.#spot, this.#turn, this.#size))
        }
      }
    }
    this.#quilt.forEach((mesh, k) => {
      mesh.count = counts[k]!
      mesh.instanceMatrix.needsUpdate = true
    })
  }
}

/** Obłoki na niebie, widoczne tylko z oczu: z góry kamera wisi nad nimi i zasłaniałyby mapę */
export class HighClouds {
  readonly #sky: InstancedMesh[] = []
  /** Obłok prześwieca słońcem, więc spód ma być jasny, a nie szary */
  readonly #material = worldMaterial()
  readonly #matrix = new Matrix4()
  readonly #spot = new Vector3()
  readonly #turn = new Quaternion()
  readonly #size = new Vector3()
  readonly #up = new Vector3(0, 1, 0)

  constructor(scene: Scene) {
    for (let i = 0; i < SHAPES; i++) {
      const mesh = new InstancedMesh(puff(i + 11, 7, 0.3).build(), this.#material, SKY)
      mesh.frustumCulled = false
      mesh.visible = false
      scene.add(mesh as Object3D)
      this.#sky.push(mesh)
    }
  }
  /** Obłoki płyną z wiatrem w wielkim kwadracie, który zawija się wokół oczu */
  update(f: Frame): void {
    const {inside, weather} = f.stage
    const show = inside > 0.02 && f.stage.high
    for (const mesh of this.#sky) mesh.visible = show
    if (!show) return
    this.#material.emissive
      .copy(env.skyLow.value)
      .lerp(env.sunColor.value, 0.45)
      .multiplyScalar(0.46 * (1 - env.night.value * 0.85) * (1 - weather.clouds * 0.45))
    const wide = 420
    const drift = f.time / 1000
    const [wx, wz] = [env.wind.value.x * 0.9, env.wind.value.z * 0.9]
    const many = 0.3 + weather.clouds * 0.7
    this.#sky.forEach((mesh, k) => {
      let n = 0
      for (let i = 0; i < SKY; i++) {
        const h = hash(i, k, 55)
        if (chance(h, 1) > many) continue
        const wrap = (v: number, mid: number): number => ((((v - mid) % wide) + wide * 1.5) % wide) - wide / 2 + mid
        const x = wrap(chance(h, 2) * wide + 0.02 * drift + wx * 12, f.x)
        const z = wrap(chance(h, 3) * wide + 0.35 * drift + wz * 12, f.y)
        const away = Math.hypot(x - f.x, z - f.y)
        const s = (6 + chance(h, 4) * 9) * smooth(0.02, 0.6, inside) * (1 - smooth(wide * 0.4, wide * 0.5, away)) * smooth(30, 70, away)
        if (s < 0.1) continue
        this.#spot.set(x, 36 + chance(h, 5) * 22, z)
        this.#turn.setFromAxisAngle(this.#up, chance(h, 6) * 6.28)
        this.#size.set(s * 1.5, s * 0.5, s)
        mesh.setMatrixAt(n++, this.#matrix.compose(this.#spot, this.#turn, this.#size))
      }
      mesh.count = n
      mesh.instanceMatrix.needsUpdate = true
    })
  }
}

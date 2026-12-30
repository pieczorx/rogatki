import {
  type BufferGeometry,
  BufferGeometry as Geometry,
  type Camera,
  DynamicDrawUsage,
  Frustum,
  InstancedBufferAttribute,
  InstancedMesh,
  Matrix4,
  type Scene,
  Sphere,
  Vector3
} from 'three'
import type {Baked} from './bryla.ts'
import {BEND_SIZE, CIEN_LADUNKU, MOOD_SIZE, RUN_SIZE, VEHICLE} from './material.ts'

/** Co shader musi wiedzieć o jednym członie; kolejność jak w material.ts: run, mood, bend */
export const STATE = RUN_SIZE + MOOD_SIZE + BEND_SIZE

const dynamic = (size: number, room: number): InstancedBufferAttribute => {
  const a = new InstancedBufferAttribute(new Float32Array(size * room), size)
  a.setUsage(DynamicDrawUsage)
  return a
}

/** Wszystkie kopie jednej siatki */
class Pool {
  readonly mesh: InstancedMesh
  readonly #geometry: BufferGeometry
  #room = 0
  #run!: InstancedBufferAttribute
  #mood!: InstancedBufferAttribute
  #bend!: InstancedBufferAttribute
  n = 0

  constructor(source: BufferGeometry, seen: (camera: Camera) => void, ladunek: boolean) {
    // Własna geometria na dane kopii, ale tablice wierzchołków wspólne
    this.#geometry = new Geometry()
    for (const [name, a] of Object.entries(source.attributes)) this.#geometry.setAttribute(name, a)
    this.#geometry.setDrawRange(source.drawRange.start, source.drawRange.count)
    this.mesh = new InstancedMesh(this.#geometry, VEHICLE, 1)
    this.mesh.frustumCulled = false
    this.mesh.castShadow = this.mesh.receiveShadow = true
    if (ladunek) this.mesh.customDepthMaterial = CIEN_LADUNKU
    this.mesh.onBeforeRender = (_renderer, _scene, camera) => seen(camera)
    this.#grow(4)
  }

  #grow(room: number): void {
    const old = this.#room ? [this.mesh.instanceMatrix, this.#run, this.#mood, this.#bend] : []
    this.#room = room
    this.mesh.instanceMatrix = dynamic(16, room)
    this.#run = dynamic(RUN_SIZE, room)
    this.#mood = dynamic(MOOD_SIZE, room)
    this.#bend = dynamic(BEND_SIZE, room)
    ;[this.mesh.instanceMatrix, this.#run, this.#mood, this.#bend].forEach((a, i) => {
      if (old[i]) (a.array as Float32Array).set(old[i].array as Float32Array)
    })
    this.#geometry.setAttribute('run', this.#run)
    this.#geometry.setAttribute('mood', this.#mood)
    this.#geometry.setAttribute('bend', this.#bend)
  }

  put(matrix: Matrix4, state: Float32Array): void {
    if (this.n >= this.#room) this.#grow(this.#room * 2)
    const i = this.n++
    matrix.toArray(this.mesh.instanceMatrix.array as Float32Array, i * 16)
    const run = this.#run.array as Float32Array
    const mood = this.#mood.array as Float32Array
    const bend = this.#bend.array as Float32Array
    for (let k = 0; k < 4; k++) {
      run[i * 4 + k] = state[k]!
      mood[i * 4 + k] = state[k + 4]!
    }
    for (let k = 0; k < BEND_SIZE; k++) bend[i * BEND_SIZE + k] = state[k + 8]!
  }

  flush(): void {
    this.mesh.count = this.n
    this.mesh.visible = this.n > 0
    if (!this.n) return
    for (const a of [this.mesh.instanceMatrix, this.#run, this.#mood, this.#bend]) {
      a.clearUpdateRanges()
      a.addUpdateRange(0, this.n * a.itemSize)
      a.needsUpdate = true
    }
  }
}

/**
 * Rysuje wszystkie człony wszystkich pociągów. Takie same człony idą jednym rysowaniem, więc sto węglarek
 * kosztuje tyle co jedna, a te poza kadrem nie idą wcale.
 */
export class Fleet {
  readonly #scene: Scene
  readonly #pools = new Map<BufferGeometry, Pool>()
  #camera: Camera | null = null
  readonly #frustum = new Frustum()
  readonly #view = new Matrix4()
  readonly #ball = new Sphere()
  readonly #eye = new Vector3()
  /** Od tej odległości kamery znikają drobiazgi; na słabym sprzęcie mniejsza */
  far = 40

  constructor(scene: Scene) {
    this.#scene = scene
  }

  begin(): void {
    for (const p of this.#pools.values()) p.n = 0
    const camera = this.#camera
    if (!camera) return
    this.#view.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
    this.#frustum.setFromProjectionMatrix(this.#view)
    this.#eye.setFromMatrixPosition(camera.matrixWorld)
  }

  /** Czy punkt z zapasem na cień mieści się w kadrze */
  sees(x: number, y: number, z: number, reach: number): boolean {
    if (!this.#camera) return true
    this.#ball.center.set(x, y, z)
    this.#ball.radius = reach
    return this.#frustum.intersectsSphere(this.#ball)
  }

  distance(x: number, y: number, z: number): number {
    return this.#camera ? Math.hypot(x - this.#eye.x, y - this.#eye.y, z - this.#eye.z) : 0
  }

  /** Skąd patrzy kamera względem tego miejsca, w poziomie: [x, z] */
  from(x: number, z: number): readonly [number, number] {
    return [this.#eye.x - x, this.#eye.z - z]
  }

  /** `napis` staje w miejscu fabrycznego; z daleka nie widać żadnego */
  put(model: Baked, matrix: Matrix4, state: Float32Array, away: number, napis?: Baked | null): void {
    model.used = performance.now()
    if (napis && away <= this.far) this.put(napis, matrix, state, away)
    const geometry = away > this.far ? model.lite : napis ? model.plain : model.full
    let pool = this.#pools.get(geometry)
    if (!pool) {
      pool = new Pool(geometry, camera => (this.#camera = camera), model.ladunek)
      this.#pools.set(geometry, pool)
      this.#scene.add(pool.mesh)
    }
    pool.put(matrix, state)
  }

  end(): void {
    for (const p of this.#pools.values()) p.flush()
  }

  /** Model, którego nikt już nie używa, oddaje pamięć karty graficznej */
  drop(model: Baked): void {
    for (const g of [model.full, model.plain, model.lite]) {
      const pool = this.#pools.get(g)
      if (!pool) continue
      this.#scene.remove(pool.mesh)
      pool.mesh.geometry.dispose()
      pool.mesh.dispose()
      this.#pools.delete(g)
    }
  }
}

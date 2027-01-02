import {DynamicDrawUsage, InstancedMesh, type Material, Matrix4, Quaternion, type Scene, Vector3} from 'three'
import type {Poza} from './ozdoby.ts'
import type {Shape} from './kit.ts'

/** Ten sam model w wielu miejscach naraz, na przykład płot, który dopiero stanie */
export interface Duchy {
  key: string
  shape: () => Shape
  at: readonly Poza[]
  bad: boolean
}

const UP = new Vector3(0, 1, 0)
const matrix = new Matrix4()
const spot = new Vector3()
const quaternion = new Quaternion()
const size = new Vector3()
/** Tyle milisekund nowy kawałek wyskakuje z ziemi i tyle później robi to następny */
const SKOK = 260
const PO_KOLEI = 28

interface Rzad {
  mesh: InstancedMesh
  room: number
  /** Kiedy pokazał się kawałek o tym numerze */
  since: number[]
}

/** Podgląd całego ciągu: każdy model to jedno rysowanie, a nowe kawałki wstają jeden za drugim */
export class Rzedy {
  readonly #scene: Scene
  readonly #rzedy = new Map<string, Rzad>()
  readonly #ok: Material
  readonly #zle: Material

  constructor(scene: Scene, ok: Material, zle: Material) {
    this.#scene = scene
    this.#ok = ok
    this.#zle = zle
  }

  show(list: readonly Duchy[], time: number): void {
    for (const [key, r] of this.#rzedy) {
      if (list.some(d => d.key === key)) continue
      this.#zdejmij(r)
      this.#rzedy.delete(key)
    }
    for (const d of list) this.#rzad(d, time)
  }

  #zdejmij(r: Rzad): void {
    this.#scene.remove(r.mesh)
    r.mesh.geometry.dispose()
    r.mesh.dispose()
  }

  #rzad(d: Duchy, time: number): void {
    let r = this.#rzedy.get(d.key)
    if (!r || r.room < d.at.length) {
      const room = Math.max(16, d.at.length * 2)
      if (r) this.#scene.remove(r.mesh)
      const mesh = new InstancedMesh(r?.mesh.geometry ?? d.shape().build(), this.#ok, room)
      r?.mesh.dispose()
      mesh.instanceMatrix.setUsage(DynamicDrawUsage)

      mesh.frustumCulled = false
      mesh.renderOrder = 4
      this.#scene.add(mesh)
      r = {mesh, room, since: r?.since ?? []}
      this.#rzedy.set(d.key, r)
    }
    r.mesh.material = d.bad ? this.#zle : this.#ok
    r.since.length = Math.min(r.since.length, d.at.length)
    while (r.since.length < d.at.length) r.since.push(Math.max(time, (r.since.at(-1) ?? -Infinity) + PO_KOLEI))
    for (const [i, p] of d.at.entries()) {
      const t = Math.min(1, Math.max(0, (time - r.since[i]!) / SKOK))
      const pop = t < 1 ? 1 + Math.sin(t * Math.PI * 1.5) * (1 - t) * 0.6 - (1 - t) ** 2 : 1
      // Fala płynie wzdłuż ciągu, więc widać, skąd i dokąd się go prowadzi
      const fala = d.bad ? 0 : Math.max(0, Math.sin(time / 260 - i * 0.55)) * 0.045
      matrix.compose(spot.set(p.x, p.y + 0.02 + fala, p.z), quaternion.setFromAxisAngle(UP, p.turn), size.set(1, Math.max(0.01, pop), 1))
      r.mesh.setMatrixAt(i, matrix)
    }
    r.mesh.count = d.at.length
    r.mesh.instanceMatrix.needsUpdate = true
  }
}

import {type BufferGeometry, InstancedMesh, type Material, type Matrix4, type Scene} from 'three'
import {WORLD} from './kit.ts'

/** Wszystkie kopie jednego kształtu to jedno rysowanie */
export class Kopie {
  readonly #scene: Scene
  readonly #geometry: BufferGeometry
  readonly #material: Material
  readonly #shadow: boolean
  #mesh: InstancedMesh
  #room: number
  #n = 0

  constructor(scene: Scene, geometry: BufferGeometry, room = 4, shadow = true, material: Material = WORLD) {
    this.#scene = scene
    this.#geometry = geometry
    this.#material = material
    this.#shadow = shadow
    this.#room = room
    this.#mesh = this.#make()
  }

  #make(): InstancedMesh {
    const mesh = new InstancedMesh(this.#geometry, this.#material, this.#room)
    mesh.castShadow = mesh.receiveShadow = this.#shadow
    mesh.frustumCulled = false
    this.#scene.add(mesh)
    return mesh
  }

  add(m: Matrix4): void {
    if (this.#n >= this.#room) {
      const old = this.#mesh
      this.#room *= 2
      this.#mesh = this.#make()
      this.#mesh.instanceMatrix.array.set(old.instanceMatrix.array)
      this.#scene.remove(old)
      old.dispose()
    }
    this.#mesh.setMatrixAt(this.#n++, m)
  }

  /** Oddaje pamięć; po tym nie wolno już nic dodawać */
  drop(): void {
    this.#scene.remove(this.#mesh)
    this.#mesh.dispose()
    this.#geometry.dispose()
  }

  flush(): void {
    this.#mesh.count = this.#n
    this.#mesh.visible = this.#n > 0
    this.#mesh.instanceMatrix.needsUpdate = true
    this.#n = 0
  }
}

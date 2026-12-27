import {Color, IcosahedronGeometry, InstancedMesh, Matrix4, MeshLambertMaterial, Quaternion, type Scene, Vector3} from 'three'

const MAX = 420

interface Puff {
  x: number
  y: number
  z: number
  vx: number
  vy: number
  vz: number
  /** Ciążenie: dodatnie ciągnie w dół */
  fall: number
  age: number
  life: number
  size: number
  grow: number
  color: Color
}

export interface PuffOptions {
  color?: string
  size?: number
  /** Ile razy urośnie, zanim zniknie; mniej niż 1 = maleje */
  grow?: number
  life?: number
  vx?: number
  vy?: number
  vz?: number
  fall?: number
}

/** Kłęby dymu, kurz, wióry i konfetti: jedna siatka na wszystko, co się na chwilę pojawia i znika */
export class Puffs {
  readonly #mesh: InstancedMesh
  readonly #list: Puff[] = []

  constructor(scene: Scene) {
    this.#mesh = new InstancedMesh(new IcosahedronGeometry(0.5, 0), new MeshLambertMaterial({flatShading: true}), MAX)
    this.#mesh.frustumCulled = false
    this.#mesh.castShadow = true
    this.#mesh.count = 0
    scene.add(this.#mesh)
  }

  add(x: number, y: number, z: number, o: PuffOptions = {}): void {
    if (this.#list.length >= MAX) this.#list.shift()
    const {color = '#f4f4f8', size = 0.2, grow = 2.4, life = 1.4, vx = 0, vy = 0.8, vz = 0, fall = 0} = o
    this.#list.push({x, y, z, vx, vy, vz, fall, age: 0, life, size, grow, color: new Color(color)})
  }

  /** Rozprysk we wszystkie strony */
  burst(x: number, y: number, z: number, count: number, force: number, colors: readonly string[], o: PuffOptions = {}): void {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2
      const f = force * (0.4 + Math.random() * 0.6)
      this.add(x, y, z, {
        ...o,
        color: colors[i % colors.length]!,
        vx: Math.cos(a) * f,
        vz: Math.sin(a) * f,
        vy: (o.vy ?? 1.6) * (0.5 + Math.random()),
        life: (o.life ?? 0.9) * (0.7 + Math.random() * 0.6)
      })
    }
  }

  update(dt: number): void {
    const matrix = new Matrix4()
    const turn = new Quaternion()
    const axis = new Vector3(0.5, 0.8, 0.3).normalize()
    const at = new Vector3()
    const size = new Vector3()
    let n = 0
    for (let i = this.#list.length - 1; i >= 0; i--) {
      const p = this.#list[i]!
      p.age += dt
      if (p.age >= p.life) {
        this.#list.splice(i, 1)
        continue
      }
      p.vy -= p.fall * dt
      p.x += p.vx * dt
      p.y += p.vy * dt
      p.z += p.vz * dt
      const t = p.age / p.life
      // Pod koniec kłąb kurczy się do zera, bo przezroczystość setek brył kosztowałaby sortowanie
      const s = p.size * (1 + (p.grow - 1) * t) * Math.min(1, (1 - t) * 3.2)
      matrix.compose(at.set(p.x, p.y, p.z), turn.setFromAxisAngle(axis, p.age * 2 + i), size.setScalar(s))
      this.#mesh.setMatrixAt(n, matrix)
      this.#mesh.setColorAt(n++, p.color)
    }
    this.#mesh.count = n
    this.#mesh.instanceMatrix.needsUpdate = true
    if (this.#mesh.instanceColor) this.#mesh.instanceColor.needsUpdate = true
  }
}

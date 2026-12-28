import {AdditiveBlending, BufferAttribute, BufferGeometry, Color, InstancedMesh, Matrix4, MeshBasicMaterial, type Scene} from 'three'
import {env} from '../env.ts'
import {WATER_LEVEL} from '../water.ts'

const MOST = 90
const SIDES = 8

/** Kanciasta obręcz o promieniu 1: okrągła nie pasowałaby do świata z płaskich ścianek */
function hoop(): BufferGeometry {
  const p: number[] = []
  for (let i = 0; i < SIDES; i++) {
    const [a, b] = [(i / SIDES) * Math.PI * 2, ((i + 1) / SIDES) * Math.PI * 2]
    const at = (r: number, q: number): number[] => [Math.cos(q) * r, 0, Math.sin(q) * r]
    p.push(...at(0.8, a), ...at(1, b), ...at(1, a), ...at(0.8, a), ...at(0.8, b), ...at(1, b))
  }
  return new BufferGeometry().setAttribute('position', new BufferAttribute(new Float32Array(p), 3))
}

/** Kręgi na wodzie po tym, kto pływa. Miejsca są stałe, a nowy krąg zajmuje najstarsze. */
export class Rings {
  readonly #mesh: InstancedMesh
  readonly #all = Array.from({length: MOST}, () => ({x: 0, y: 0, size: 0, age: 9}))
  #next = 0
  readonly #matrix = new Matrix4()
  readonly #tone = new Color()

  constructor(scene: Scene) {
    // Gasną do czerni, a przy dodawaniu światła czerń to nic
    const material = new MeshBasicMaterial({transparent: true, depthWrite: false, blending: AdditiveBlending})
    this.#mesh = new InstancedMesh(hoop(), material, MOST)
    this.#mesh.setColorAt(0, this.#tone)
    this.#mesh.frustumCulled = false
    this.#mesh.renderOrder = 2
    this.#mesh.count = 0
    scene.add(this.#mesh)
  }

  add(x: number, y: number, size: number): void {
    Object.assign(this.#all[this.#next]!, {x, y, size, age: 0})
    this.#next = (this.#next + 1) % MOST
  }

  update(dt: number): void {
    let n = 0
    const light = 0.42 * (1 - env.night.value * 0.6) * (1 - env.ice.value)
    for (const r of this.#all) {
      const u = (r.age += dt) / 1.5
      if (u >= 1) continue
      const s = r.size * (0.25 + 0.75 * (1 - (1 - u) ** 2))
      this.#matrix.makeScale(s, 1, s).setPosition(r.x, WATER_LEVEL + 0.025, r.y)
      this.#mesh.setMatrixAt(n, this.#matrix)
      this.#mesh.setColorAt(n++, this.#tone.setScalar(light * (1 - u)))
    }
    this.#mesh.count = n
    this.#mesh.visible = n > 0
    this.#mesh.instanceMatrix.needsUpdate = true
    this.#mesh.instanceColor!.needsUpdate = true
  }
}

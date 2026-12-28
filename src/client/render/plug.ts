import {InstancedMesh, Matrix4, Quaternion, type Scene, Vector3} from 'three'
import {Shape, shade, type Vec, WORLD} from './kit.ts'

const MOST = 24
const UP = new Vector3(0, 1, 0)
const at = new Vector3()
const size = new Vector3()
const turn = new Quaternion()
const m = new Matrix4()

const ORANGE = '#f08a1c'
const WHITE = '#f7f5ee'

/** Lemiesz: wygięta blacha w pasy, ustawiona lekko na skos, przodem do +X. Szerokość to jedno pole w osi Z. */
function blade(): Shape {
  const s = new Shape().look({season: 'czysty', gloss: 0.35})
  /** Przekrój: od dolnej krawędzi do zawiniętej góry */
  const curve: readonly (readonly [number, number])[] = [
    [0.05, 0.012],
    [0.012, 0.045],
    [0, 0.09],
    [0.016, 0.135],
    [0.05, 0.16]
  ]
  const N = 6
  const spot = (i: number, [x, y]: readonly [number, number]): Vec => {
    const z = i / N - 0.5
    return [x + z * 0.12, y, z]
  }
  for (let i = 0; i < N; i++) {
    const color = i % 2 ? WHITE : ORANGE
    for (let k = 0; k < curve.length - 1; k++) {
      const [a, b, c, d] = [spot(i, curve[k]!), spot(i + 1, curve[k]!), spot(i + 1, curve[k + 1]!), spot(i, curve[k + 1]!)]
      s.quad(b, a, d, c, shade(color, 0.82 + k * 0.07))
      s.quad(a, b, c, d, shade(color, 0.6 + k * 0.06))
    }
  }
  for (const z of [-0.18, 0.18]) s.box(-0.06, 0.05, z, 0.13, 0.03, 0.035, '#3a3f4a', {bottom: true})
  return s
}

/** Pługi na wszystkich ciężarówkach i pikapach w okolicy: jedno rysowanie, widoczne tylko zimą */
export class Plugi {
  readonly #mesh: InstancedMesh
  #n = 0

  constructor(scene: Scene) {
    this.#mesh = new InstancedMesh(blade().build(), WORLD, MOST)
    this.#mesh.castShadow = this.#mesh.receiveShadow = true
    this.#mesh.frustumCulled = false
    this.#mesh.count = 0
    this.#mesh.visible = false
    scene.add(this.#mesh)
  }

  /** `front` to odległość zderzaka od środka auta, a `half` jego pół szerokości */
  put(x: number, h: number, y: number, angle: number, front: number, half: number): void {
    if (this.#n >= MOST) return
    m.compose(
      at.set(x + Math.cos(angle) * (front + 0.05), h, y + Math.sin(angle) * (front + 0.05)),
      turn.setFromAxisAngle(UP, -angle),
      size.set(1, 1, half * 2 + 0.12)
    )
    this.#mesh.setMatrixAt(this.#n++, m)
  }

  show(): void {
    this.#mesh.count = this.#n
    this.#mesh.visible = this.#n > 0
    if (this.#n) this.#mesh.instanceMatrix.needsUpdate = true
    this.#n = 0
  }
}

import {InstancedMesh, Matrix4, Quaternion, type Scene, Vector3} from 'three'
import {drogaPod} from '../../shared/drogi.ts'
import {type ParkedAuto, world} from '../world.ts'
import {Shape, WORLD} from './kit.ts'
import {levelOf} from './line.ts'
import {driver} from './models/track.ts'
import {beam, stick} from './models/tools.ts'
import {ASPHALT} from './streets.ts'

const {atan2, cos, hypot, sin} = Math
const UP = new Vector3(0, 1, 0)
const SIDE = new Vector3(0, 0, 1)
const ONE = new Vector3(1, 1, 1)
const at = new Vector3()
const turn = new Quaternion()
const lean = new Quaternion()
const m = new Matrix4()

/** Futro i czapka jadącego; tyle różnych postaci umie `driver` */
const GOSCIE = 5
const MOST = 24
/** Sznurek między sankami, w polach */
export const SZNUREK = 0.52
/** Tyle sekund widać tego, kto wypadł w zaspę */
const W_ZASPIE = 7

/** Drewniane sanki z gościem, przodem do +X; sznurek sięga do tych przed nimi */
export function sledge(who: number): Shape {
  const s = new Shape().look({season: 'czysty'})
  for (const z of [-0.075, 0.075]) {
    beam(s, [-0.16, 0.012, z], [0.13, 0.012, z], 0.016, 0.016, '#b9c2cf')
    beam(s, [0.13, 0.012, z], [0.2, 0.075, z], 0.016, 0.016, '#b9c2cf')
    for (const x of [-0.1, 0.08]) stick(s, [x, 0.015, z], [x, 0.075, z * 0.9], 0.009, '#7d5433')
  }
  for (const z of [-0.055, 0, 0.055]) s.box(-0.015, 0.072, z, 0.29, 0.014, 0.042, z ? '#c99a5f' : '#e2543c', {bottom: true})
  stick(s, [0.2, 0.075, -0.075], [0.2, 0.075, 0.075], 0.008, '#7d5433')
  stick(s, [0.2, 0.075, 0], [SZNUREK - 0.14, 0.08, 0], 0.005, '#e9e2d0')
  // Koc na kolanach zakrywa to, że gość kończy się w pasie
  s.bevel(0.03, 0.086, 0, 0.17, 0.05, 0.13, ['#c4452f', '#3f7fb5', '#5f8f42', '#e0a92e', '#7a4aa0'][who]!, {r: 0.02})
  return s.add(driver(who), -0.05, 0.12, 0)
}

interface Punkt {
  x: number
  y: number
}
interface Zguba extends Punkt {
  who: number
  angle: number
  left: number
}

/** Kulig: sanki ciągną się za autem jedne za drugimi, a kto wypadł, siedzi chwilę w zaspie */
export class Sanki {
  readonly #meshes: InstancedMesh[]
  readonly #n = Array.from({length: GOSCIE}, () => 0)
  /** Gdzie są sanki za każdym autem */
  readonly #trails = new Map<number, Punkt[]>()
  readonly #lost: Zguba[] = []

  constructor(scene: Scene) {
    this.#meshes = Array.from({length: GOSCIE}, (_, who) => {
      const mesh = new InstancedMesh(sledge(who).build(), WORLD, MOST)
      mesh.castShadow = mesh.receiveShadow = true
      mesh.frustumCulled = false
      mesh.count = 0
      mesh.visible = false
      scene.add(mesh)
      return mesh
    })
  }

  /** `back` to odległość zderzaka od środka auta; `track` zostawia ślad płóz */
  pull(a: ParkedAuto, back: number, time: number, track: (who: object, x: number, y: number) => void): void {
    const {id, kulig = 0} = a.info
    let trail = this.#trails.get(id)
    if (!trail) this.#trails.set(id, (trail = []))
    trail.length = Math.min(trail.length, kulig)
    let [hx, hy] = [a.x + cos(a.angle) * back, a.y + sin(a.angle) * back]
    let ahead = a.angle
    for (let i = 0; i < kulig; i++) {
      const p = (trail[i] ??= {x: hx - cos(ahead) * SZNUREK, y: hy - sin(ahead) * SZNUREK})
      let far = hypot(hx - p.x, hy - p.y)
      // Auto przeskoczyło, na przykład na lawecie: sanki zjawiają się za nim od nowa
      if (far > 4) {
        p.x = hx - cos(ahead) * SZNUREK
        p.y = hy - sin(ahead) * SZNUREK
        far = SZNUREK
      }
      ahead = far > 0.01 ? atan2(hy - p.y, hx - p.x) : ahead
      if (far > SZNUREK) {
        p.x = hx - cos(ahead) * SZNUREK
        p.y = hy - sin(ahead) * SZNUREK
        track(p, p.x, p.y)
      }
      const jig = a.v ? sin(time * 13 + i * 2.1) * 0.05 * Math.min(1, Math.abs(a.v) / 4) : 0
      this.#put((id + i) % GOSCIE, p.x, p.y, ahead, jig)
      hx = p.x
      hy = p.y
    }
  }

  forget(id: number): void {
    this.#trails.delete(id)
  }

  /** Ostatnie sanki zostają w zaspie; zwraca miejsce, żeby było gdzie sypnąć śniegiem */
  lose(auto: number, index: number, near: Punkt): Punkt {
    const p = this.#trails.get(auto)?.[index] ?? near
    this.#lost.push({x: p.x, y: p.y, who: (auto + index) % GOSCIE, angle: index * 2.4, left: W_ZASPIE})
    return p
  }

  #put(who: number, x: number, y: number, angle: number, tilt: number): void {
    const n = this.#n[who]!
    if (n >= MOST) return
    const q = drogaPod(world, x, y)
    const h = q ? levelOf(q.x, q.y) + ASPHALT + 0.01 : world.ground(x, y) + 0.01
    turn.setFromAxisAngle(UP, -angle).multiply(lean.setFromAxisAngle(SIDE, tilt))
    this.#meshes[who]!.setMatrixAt(n, m.compose(at.set(x, h, y), turn, ONE))
    this.#n[who] = n + 1
  }

  show(dt: number): void {
    for (let i = this.#lost.length - 1; i >= 0; i--) {
      const z = this.#lost[i]!
      if ((z.left -= dt) <= 0) this.#lost.splice(i, 1)
      // Sanki stoją dęba, gość siedzi dalej i udaje, że tak miało być
      else this.#put(z.who, z.x, z.y, z.angle, 0.9)
    }
    this.#meshes.forEach((mesh, who) => {
      const n = this.#n[who]!
      mesh.count = n
      mesh.visible = n > 0
      if (n) mesh.instanceMatrix.needsUpdate = true
      this.#n[who] = 0
    })
  }
}

import {Color, InstancedMesh, type Material, Matrix4, Mesh, Quaternion, type Scene, Vector3} from 'three'
import {buildingType} from '../../../shared/catalog/buildings.ts'
import type {BuildingInfo} from '../../../shared/protocol.ts'
import {world} from '../../world.ts'
import {type Shape, WORLD} from '../kit.ts'
import {poseOf} from '../town.ts'

const UP = new Vector3(0, 1, 0)
const FRONT = new Vector3(0, 0, 1)
const BIALY = new Color('#ffffff')

/** Wiele kopii jednego kształtu w jednym rysowaniu. Co klatkę: `zacznij`, `daj` dla każdej i `koniec`. */
export class Kopie {
  readonly mesh: InstancedMesh
  readonly #most: number
  readonly #m = new Matrix4()
  readonly #at = new Vector3()
  readonly #q = new Quaternion()
  readonly #os = new Quaternion()
  readonly #size = new Vector3()
  readonly #axis = new Vector3()
  #n = 0

  constructor(scene: Scene, shape: Shape, most: number, o: {material?: Material; cien?: boolean} = {}) {
    this.#most = most
    this.mesh = new InstancedMesh(shape.build(), o.material ?? WORLD, most)
    this.mesh.setColorAt(0, BIALY)
    this.mesh.frustumCulled = false
    this.mesh.castShadow = o.cien ?? false
    this.mesh.receiveShadow = true
    this.mesh.count = 0
    this.mesh.visible = false
    scene.add(this.mesh)
  }

  zacznij(): void {
    this.#n = 0
  }

  /** `turn` wokół pionu; `sx, sy, sz` to wielkość w każdą stronę */
  daj(x: number, y: number, z: number, turn: number, sx: number, sy = sx, sz = sx, color: Color = BIALY): void {
    this.#q.setFromAxisAngle(UP, turn)
    this.#wpisz(x, y, z, sx, sy, sz, color)
  }

  /** Obrót wokół dowolnej osi: rzecz, która koziołkuje albo się toczy */
  rzuc(x: number, y: number, z: number, ax: number, ay: number, az: number, angle: number, size: number, color: Color = BIALY): void {
    this.#q.setFromAxisAngle(this.#axis.set(ax, ay, az).normalize(), angle)
    this.#wpisz(x, y, z, size, size, size, color)
  }

  /** Śmigło: zwrócone w stronę `turn` i obrócone wokół własnej osi */
  krec(x: number, y: number, z: number, turn: number, kat: number): void {
    this.#q.setFromAxisAngle(UP, turn).multiply(this.#os.setFromAxisAngle(FRONT, kat))
    this.#wpisz(x, y, z, 1, 1, 1, BIALY)
  }

  #wpisz(x: number, y: number, z: number, sx: number, sy: number, sz: number, color: Color): void {
    if (this.#n >= this.#most) return
    this.mesh.setMatrixAt(this.#n, this.#m.compose(this.#at.set(x, y, z), this.#q, this.#size.set(sx, sy, sz)))
    this.mesh.setColorAt(this.#n++, color)
  }

  koniec(): void {
    this.mesh.count = this.#n
    this.mesh.visible = this.#n > 0
    if (!this.#n) return
    this.mesh.instanceMatrix.needsUpdate = true
    this.mesh.instanceColor!.needsUpdate = true
  }

  schowaj(): void {
    this.#n = 0
    this.koniec()
  }
}

/** Pojedyncza rzecz, którą żywioł nosi ze sobą */
export function rekwizyt(scene: Scene, shape: Shape): Mesh {
  const mesh = new Mesh(shape.build(), WORLD)
  mesh.castShadow = mesh.receiveShadow = true
  mesh.visible = false
  scene.add(mesh)
  return mesh
}

/** Ile punktów dachu mierzy się na każdym polu budynku, w obie strony */
const GESTO = 4
interface Dachowka {
  n: number
  h: Float32Array
}
const zmierzone = new WeakMap<object, Dachowka>()

/** Wysokość dachu w siatce punktów: kominy, attyki i niższe skrzydła liczą się osobno. Każdy model mierzy się raz. */
function zmierz(shape: Shape, size: number): Dachowka {
  const znany = zmierzone.get(shape)
  if (znany) return znany
  const n = size * GESTO
  const h = new Float32Array(n * n)
  const p = shape.position
  const naSiatke = (v: number): number => (v / size + 0.5) * n - 0.5
  for (let i = 0; i < p.length; i += 9) {
    const [ax, ay, az] = [naSiatke(p[i]!), p[i + 1]!, naSiatke(p[i + 2]!)]
    const [bx, by, bz] = [naSiatke(p[i + 3]!), p[i + 4]!, naSiatke(p[i + 5]!)]
    const [cx, cy, cz] = [naSiatke(p[i + 6]!), p[i + 7]!, naSiatke(p[i + 8]!)]
    const pole = (bx - ax) * (cz - az) - (cx - ax) * (bz - az)
    // Ściana z góry nie ma żadnej szerokości
    if (Math.abs(pole) < 1e-6) continue
    for (let u = Math.max(0, Math.ceil(Math.min(ax, bx, cx))); u <= Math.min(n - 1, Math.max(ax, bx, cx)); u++)
      for (let v = Math.max(0, Math.ceil(Math.min(az, bz, cz))); v <= Math.min(n - 1, Math.max(az, bz, cz)); v++) {
        const s = ((u - ax) * (cz - az) - (cx - ax) * (v - az)) / pole
        const t = ((bx - ax) * (v - az) - (u - ax) * (bz - az)) / pole
        if (s < 0 || t < 0 || s + t > 1) continue
        const at = v * n + u
        h[at] = Math.max(h[at]!, ay + s * (by - ay) + t * (cy - ay))
      }
  }
  const nowy = {n, h}
  zmierzone.set(shape, nowy)
  return nowy
}

export interface Dach {
  x: number
  /** Dach nad samym środkiem i najwyższy punkt */
  y: number
  szczyt: number
  z: number
  grunt: number
  size: number
  /** Wysokość dachu w tym miejscu; `u, v` liczą się od środka budynku w świecie */
  nad: (u: number, v: number) => number
}

export function dach(b: BuildingInfo): Dach {
  const {shape, x, y, z, turn} = poseOf(b)
  const {size} = buildingType(b.type)
  const {n, h} = zmierz(shape, size)
  const [c, s] = [Math.cos(turn), Math.sin(turn)]
  const nad = (u: number, v: number): number => {
    const kratka = (w: number): number => Math.max(0, Math.min(n - 1, Math.floor((w / size + 0.5) * n)))
    return y + h[kratka(u * s + v * c) * n + kratka(u * c - v * s)]!
  }
  return {x, y: nad(0, 0), szczyt: y + h.reduce((a, q) => Math.max(a, q), 0), z, grunt: y, size, nad}
}
/** Budynek, który stoi na tym polu */
export function budynekNa(x: number, y: number): BuildingInfo | undefined {
  const [tx, ty] = [Math.floor(x), Math.floor(y)]
  for (const b of world.buildings.values()) {
    const {size} = buildingType(b.type)
    if (tx >= b.x && ty >= b.y && tx < b.x + size && ty < b.y + size) return b
  }
  return undefined
}

/** Stała „losowa” liczba 0–1 dla tej rzeczy: żeby płomień i kamień nie skakały co klatkę */
export const los = (a: number, b = 0): number => {
  const v = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453
  return v - Math.floor(v)
}
export const miedzy = (from: number, to: number, t: number): number => from + (to - from) * t
/** Od 0 do 1, łagodnie na obu końcach */
export const lagodnie = (from: number, to: number, t: number): number => {
  const k = Math.max(0, Math.min(1, (t - from) / (to - from)))
  return k * k * (3 - 2 * k)
}

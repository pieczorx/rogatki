import {Box3, Frustum, Group, Matrix4, type Object3D, type PerspectiveCamera, Plane, type Sphere, Vector3} from 'three'
import {env} from './env.ts'

/** Tyle wystaje poza swoje pudełko korona na wietrze i fala */
const LUZ = 1
/** Najniższe miejsce, na które może paść cień: dno jeziora */
const DNO = -3

/**
 * Kawałek świata, który stoi w miejscu. Scena nie liczy położenia rzeczy w środku co klatkę, a gdy kawałka nie widać,
 * pomija go w całości, zamiast pytać o każdą rzecz osobno przy obrazie, przy obu cieniach i przy napisach.
 */
export class Plat extends Group {
  readonly #box = new Box3()

  constructor() {
    super()
    this.matrixAutoUpdate = false
  }

  /** Rzecz nie może się już potem ruszyć z miejsca */
  postaw(...things: Object3D[]): void {
    for (const thing of things) {
      this.add(thing)
      thing.updateMatrixWorld(true)
      this.#box.expandByObject(thing)
    }
  }

  override updateMatrixWorld(): void {}

  widac(kadr: Frustum): boolean {
    const {min, max} = this.#box
    if (min.x > max.x) return false
    const down = max.y - DNO
    for (const {normal: n, constant} of kadr.planes) {
      const box = (n.x > 0 ? max.x : min.x) * n.x + (n.y > 0 ? max.y : min.y) * n.y + (n.z > 0 ? max.z : min.z) * n.z
      if (box + constant + LUZ + Math.max(0, n.dot(cien) * down) < 0) return false
    }
    return true
  }
}

/** Droga, którą cień schodzi na ziemię z wysokości jednego pola */
const cien = new Vector3()
const widok = new Matrix4()
const kadr = new Frustum()

function przymierz(camera: PerspectiveCamera): void {
  kadr.setFromProjectionMatrix(widok.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse))
  cien.copy(env.sun.value).multiplyScalar(-1 / Math.max(0.05, env.sun.value.y))
}

/**
 * Mapa cienia obejmuje kulę wokół kadru, a większa część tej kuli leży poza ekranem. Tu zostaje tylko to, czego cień może
 * paść w tę część kadru, którą ta mapa cieniuje.
 */
export class KadrCienia extends Frustum {
  readonly #kadr = Array.from({length: 6}, () => new Plane())

  ustaw(mapa: Frustum, camera: PerspectiveCamera, od: number, dokad: number): void {
    this.copy(mapa)
    przymierz(camera)
    for (const [i, p] of kadr.planes.entries()) this.#kadr[i]!.copy(p)
    // Dwie ostatnie ściany to głębokość, i ona dzieli kadr między mapy
    const [blisko, daleko] = [this.#kadr[4]!, this.#kadr[5]!]
    camera.getWorldDirection(blisko.normal)
    const tu = blisko.normal.dot(camera.position)
    blisko.constant = -tu - Math.max(0, od)
    daleko.normal.copy(blisko.normal).negate()
    daleko.constant = tu + dokad
  }

  override intersectsSphere(sphere: Sphere): boolean {
    if (!super.intersectsSphere(sphere)) return false
    const {center, radius} = sphere
    const down = Math.max(0, center.y + radius - DNO)
    for (const p of this.#kadr) if (p.distanceToPoint(center) + radius + LUZ + Math.max(0, p.normal.dot(cien) * down) < 0) return false
    return true
  }
}

/** Zostawia na scenie tylko te kawałki, które widać albo których cień pada w kadr. Bez kamery chowa wszystkie. */
export function przytnij(platy: Iterable<Plat>, camera: PerspectiveCamera | null): void {
  if (camera) przymierz(camera)
  for (const plat of platy) plat.visible = camera !== null && plat.widac(kadr)
}

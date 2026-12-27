import type {Scene} from 'three'
import type {Frame} from './diorama.ts'

/** Deszcz, śnieg, liście i pyłki wokół kamery */
export class Skyfall {
  readonly #scene: Scene

  constructor(scene: Scene) {
    this.#scene = scene
  }

  update(_f: Frame): void {
    void this.#scene
  }
}

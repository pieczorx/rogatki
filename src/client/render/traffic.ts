import type {Scene} from 'three'
import type {Frame} from './diorama.ts'

/** Auta na ulicach. Istnieją tylko na ekranie: serwer o nich nie wie. */
export class Traffic {
  readonly #scene: Scene

  constructor(scene: Scene) {
    this.#scene = scene
  }

  update(_f: Frame): void {
    void this.#scene
  }
}

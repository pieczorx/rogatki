import type {Scene} from 'three'
import type {Frame} from './diorama.ts'

/** Rzeczy do znalezienia: grzyby, bursztyny i inne skarby */
export class Finds {
  readonly #scene: Scene

  constructor(scene: Scene) {
    this.#scene = scene
  }

  update(_f: Frame): void {
    void this.#scene
  }
}

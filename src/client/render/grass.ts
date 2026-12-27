import type {Scene} from 'three'
import type {Frame} from './diorama.ts'

/** Źdźbła, kwiaty i kępy wokół kamery */
export class Grass {
  readonly #scene: Scene

  constructor(scene: Scene) {
    this.#scene = scene
  }

  update(_f: Frame): void {
    void this.#scene
  }
}

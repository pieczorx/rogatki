import type {Scene} from 'three'
import type {Frame} from './diorama.ts'

/** Daleki krajobraz poza wczytaną okolicą: góry i wybrzeża na horyzoncie, liczone z samego ziarna świata */
export class Far {
  readonly #scene: Scene

  constructor(scene: Scene) {
    this.#scene = scene
  }

  update(_f: Frame): void {
    void this.#scene
  }
}

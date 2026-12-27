import type {Scene} from 'three'
import type {Frame} from './diorama.ts'

export interface Animal {
  kind: string
  x: number
  y: number
}

/** Dzikie zwierzęta. Tylko na ekranie, ale położenie wynika z zegara i ziarna, więc wszyscy widzą to samo. */
export class Wildlife {
  readonly #scene: Scene

  constructor(scene: Scene) {
    this.#scene = scene
  }

  /** Zwierzęta w promieniu, do zdjęć i płoszenia */
  near(_x: number, _y: number, _reach: number): Animal[] {
    return []
  }

  update(_f: Frame): void {
    void this.#scene
  }
}

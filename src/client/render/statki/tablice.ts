import type {Matrix4, Scene} from 'three'
import {Kopie} from '../kopie.ts'
import {Bryla} from '../vehicles/bryla.ts'
import {type Kierunek, napisany, wkladana} from '../vehicles/napis.ts'
import {both, frame} from '../vehicles/parts.ts'
import {statekModel} from './index.ts'

/** Numer linii i cel na obu burtach statku, który pływa z kursem. Bez kursu tablic nie ma. */

/** Tyle różnych napisów trzymamy, zanim oddamy te, których nikt nie widzi */
const NAJWYZEJ = 24

interface Tablica {
  kopie: Kopie
  widac: boolean
}

export class TabliceKursu {
  readonly #scene: Scene
  readonly #tablice = new Map<string, Tablica>()
  /** Gdzie na śródokręciu kończy się burta: pół szerokości i wysokość */
  readonly #burty = new Map<string, readonly [z: number, y: number]>()

  constructor(scene: Scene) {
    this.#scene = scene
  }

  #burta(type: string, color: string): readonly [number, number] {
    let b = this.#burty.get(type)
    if (b) return b
    const {position: p} = statekModel(type, color)
    let [z, y] = [0, 0]
    for (let i = 0; i < p.length; i += 3)
      if (Math.abs(p[i]!) < 0.4 && p[i + 1]! > 0.04 && p[i + 1]! < 0.5) z = Math.max(z, Math.abs(p[i + 2]!))
    for (let i = 0; i < p.length; i += 3)
      if (Math.abs(p[i]!) < 0.4 && p[i + 1]! < 0.5 && Math.abs(p[i + 2]!) > z - 0.04) y = Math.max(y, p[i + 1]!)
    this.#burty.set(type, (b = [z, y]))
    return b
  }

  add(type: string, color: string, k: Kierunek, m: Matrix4): void {
    const key = `${type}|${k.linia}|${k.cel}`
    let t = this.#tablice.get(key)
    if (!t) {
      const [z, y] = this.#burta(type, color)
      const s = new Bryla()
      both(side => wkladana(s, frame([0, y + 0.035, side * (z + 0.004)], [0, 0.35, side]), 0.52, 0.066))
      t = {kopie: new Kopie(this.#scene, napisany(s.tabliczki, k).build(), 2, false), widac: true}
      this.#tablice.set(key, t)
    }
    t.widac = true
    t.kopie.add(m)
  }

  flush(): void {
    for (const [key, t] of this.#tablice) {
      t.kopie.flush()
      if (!t.widac && this.#tablice.size > NAJWYZEJ) {
        t.kopie.drop()
        this.#tablice.delete(key)
      }
      t.widac = false
    }
  }
}

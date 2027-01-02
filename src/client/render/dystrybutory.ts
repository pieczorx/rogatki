import type {Scene, Sprite} from 'three'
import {buildingType} from '../../shared/catalog/buildings.ts'
import {tr} from '../../shared/i18n/tlumacz.ts'
import {zbiornikU} from '../tankowanie.ts'
import {world} from '../world.ts'
import type {Frame} from './diorama.ts'
import {label, sizeLabel} from './labels.ts'

/** Z większej odległości i tak nikt nie skręci na tę stację */
const WIDAC = 20
const CO = 0.7

/** Tabliczka nad stacją, na której nie ma czym zatankować: bez niej kierowca dowiadywałby się o tym dopiero przy dystrybutorze */
export class PusteStacje {
  readonly #scene: Scene
  readonly #tabliczki = new Map<number, Sprite>()
  #nastepny = 0

  constructor(scene: Scene) {
    this.#scene = scene
  }

  update(f: Frame): void {
    this.#nastepny -= f.dt
    if (this.#nastepny <= 0) {
      this.#nastepny = CO
      this.#sprawdz(f.x, f.y)
    }
    for (const s of this.#tabliczki.values()) sizeLabel(s, f.grow * 0.7)
  }

  #sprawdz(x: number, y: number): void {
    const puste = new Set<number>()
    const znane = new Set<number>()
    for (const id of world.dystrybutory) {
      const b = world.buildings.get(id)
      if (!b || znane.has(id) || Math.hypot(b.x - x, b.y - y) > WIDAC) continue
      const z = zbiornikU(b)
      if (!z) continue
      for (const o of z.stanowiska) znane.add(o.id)
      if (z.jest >= 1) continue
      // Jedna tabliczka na stację, zawsze nad tym samym stanowiskiem
      puste.add(Math.min(...z.stanowiska.map(o => o.id)))
    }
    for (const id of puste) {
      if (this.#tabliczki.has(id)) continue
      const b = world.buildings.get(id)
      if (!b) continue
      const {size} = buildingType(b.type)
      const s = label(tr('Brak paliwa'), 'oferta')
      const [px, pz] = [b.x + size / 2, b.y + size / 2]
      s.position.set(px, world.ground(px, pz) + 1.3 + size * 0.12, pz)
      this.#tabliczki.set(id, s)
      this.#scene.add(s)
    }
    for (const [id, s] of this.#tabliczki) {
      if (puste.has(id)) continue
      this.#scene.remove(s)
      s.material.dispose()
      this.#tabliczki.delete(id)
    }
  }
}

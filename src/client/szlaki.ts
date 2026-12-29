import {isDiagonal, dirTo, DX, DY, type Point, tileKey, turn} from '../shared/geo.ts'
import {type Szczyt, szczytyIn, wytyczSzlak} from '../shared/szczyty.ts'
import {world} from './world.ts'

/** Szlak wytycza się, zanim góra pojawi się na ekranie */
const REACH = 100
/** Po tyle milisekund na klatkę: cały szlak to około dziesięciu */
const BUDGET = 1.2

export interface Szlak {
  szczyt: Szczyt
  /** Pola od szczytu do stóp; null, dopóki się liczy */
  pola: readonly Point[] | null
}

/** Szczyty i szlaki w okolicy. Wynikają z ziarna, więc każdy ma u siebie takie same. */
class Szlaki {
  readonly all = new Map<number, Szlak>()
  readonly #tiles = new Map<number, number>()
  #work: {szlak: Szlak; job: Generator<void, Point[]>} | null = null
  #seed = Number.NaN
  #at = {x: Infinity, y: Infinity}

  has(x: number, y: number): boolean {
    return this.#tiles.has(tileKey(x, y))
  }

  /** Czy w tym punkcie stoi schronisko: przez ścianę się nie wchodzi, wchodzi się pod drzwi */
  wall(px: number, py: number): boolean {
    for (const {szczyt: s} of this.all.values()) if (s.typ === 'schronisko' && Math.hypot(s.x - px, s.y - py) < 0.62) return true
    return false
  }

  /** Zwraca szlak, który właśnie powstał */
  update(x: number, y: number): Szlak | null {
    if (this.#seed !== world.gen.seed) {
      this.#seed = world.gen.seed
      this.all.clear()
      this.#tiles.clear()
      this.#work = null
      this.#at = {x: Infinity, y: Infinity}
    }
    if (Math.hypot(x - this.#at.x, y - this.#at.y) > 12) this.#look(x, y)
    if (!this.#work) {
      let next: Szlak | null = null
      for (const s of this.all.values())
        if (!s.pola && (!next || Math.hypot(s.szczyt.x - x, s.szczyt.y - y) < Math.hypot(next.szczyt.x - x, next.szczyt.y - y))) next = s
      if (!next) return null
      this.#work = {szlak: next, job: wytyczSzlak(world.gen, next.szczyt)}
    }
    const until = performance.now() + BUDGET
    const {szlak, job} = this.#work
    do {
      const step = job.next()
      if (!step.done) continue
      this.#work = null
      szlak.pola = step.value
      this.#mark(szlak, 1)
      return szlak
    } while (performance.now() < until)
    return null
  }

  #look(x: number, y: number): void {
    this.#at = {x, y}
    for (const s of szczytyIn(world.gen, x - REACH, y - REACH, x + REACH, y + REACH))
      if (!this.all.has(s.id)) this.all.set(s.id, {szczyt: s, pola: null})
    for (const [id, s] of this.all) {
      if (Math.max(Math.abs(s.szczyt.x - x), Math.abs(s.szczyt.y - y)) < REACH + 30) continue
      this.all.delete(id)
      this.#mark(s, -1)
      if (this.#work?.szlak === s) this.#work = null
    }
  }

  /** Dwa szlaki mogą mieć wspólny kawałek, więc pola się liczy */
  #mark({pola, szczyt}: Szlak, by: 1 | -1): void {
    const add = (x: number, y: number): void => {
      const key = tileKey(x, y)
      const n = (this.#tiles.get(key) ?? 0) + by
      if (n > 0) this.#tiles.set(key, n)
      else this.#tiles.delete(key)
    }
    // Pod krzyżem też niczego nie zasadzono
    if (pola) for (let k = 0; k < 4; k++) add(szczyt.x - (k & 1), szczyt.y - (k >> 1))
    for (const [i, p] of (pola ?? []).entries()) {
      add(p.x, p.y)
      const next = pola![i + 1]
      const d = next && dirTo(p.x, p.y, next.x, next.y)
      // Na skos idzie się też po rogach pól obok
      if (d != null && isDiagonal(d)) for (const by2 of [1, -1]) add(p.x + DX[turn(d, by2)], p.y + DY[turn(d, by2)])
    }
  }
}
export const szlaki = new Szlaki()

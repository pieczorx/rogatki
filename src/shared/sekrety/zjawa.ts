import type {Dir} from '../geo.ts'
import {type Motion, type Pose, posesBehind, segmentLength, tilesIn, travel} from '../motion.ts'

/**
 * Zjawy: sanie, złoty pociąg, lodówka z kaczką i reszta rzeczy, które jadą przez świat, ale nie ma ich na torach ani w wodzie.
 * Serwer mówi tylko, którędy i od kiedy, a miejsce każdy ekran liczy sam z zegara. Dlatego zjawa niczego nie zablokuje,
 * a wszyscy widzą ją w tym samym miejscu.
 */
export interface Droga {
  x: number
  y: number
  dirs: readonly Dir[]
}

const ruch = ({x, y, dirs}: Droga): Motion => ({x, y, dirs: [...dirs], seg: 0, d: 0, v: 0, target: 0, acc: 0, brake: 0})

/** Jedna zjawa w drodze: pamięta, gdzie była, więc pytanie co klatkę nic nie kosztuje */
export class Przejazd {
  /** Cała droga po łukach, w polach */
  readonly long: number
  readonly #droga: Droga
  #m: Motion
  #s = 0

  constructor(droga: Droga) {
    this.#droga = droga
    this.#m = ruch(droga)
    let long = 0
    for (let i = 0; i < tilesIn(this.#m); i++) long += segmentLength(this.#m, i)
    this.long = long
  }

  /** Czoło po przejechaniu `s` pól, a za nim kolejne punkty co `krok`, razem `ile` */
  w(s: number, ile = 1, krok = 1): Pose[] {
    const cel = Math.max(0, Math.min(this.long, s))
    if (cel < this.#s) {
      this.#m = ruch(this.#droga)
      this.#s = 0
    }
    travel(this.#m, cel - this.#s)
    this.#s = cel
    return posesBehind(this.#m, (ile - 1) * krok + 1e-6, krok)
  }
}

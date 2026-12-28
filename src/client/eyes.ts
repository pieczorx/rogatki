import {clamp} from '../shared/geo.ts'
import {PERSON_TALL} from '../shared/skala.ts'
import {isRock} from '../shared/worldgen.ts'
import {CADENCE} from './render/chars/actor.ts'
import type {Eyes} from './render/stage.ts'
import {world} from './world.ts'

/** Miejsce na głowę: w kabinie albo przy oknie wagonu. Kąt jak w `Spot`: 0 = wschód. */
export interface Seat {
  x: number
  y: number
  /** Wysokość oczu */
  z: number
  angle: number
  pitch: number
  roll: number
  /** O ile głowa sama pochyla się nad tym, co trzymają ręce */
  tilt?: number
  /** Jak daleko i jak wysoko staje kamera za plecami; bez tego tak, żeby zmieścił się pociąg */
  back?: readonly [number, number]
}

export type View = 'gora' | 'plecy' | 'oczy'

/** Oczy są trochę poniżej czubka głowy */
export const EYE_LEVEL = PERSON_TALL * 0.8

const LIMIT = 1.45
const FAR_TURN = Math.PI * 2

/** Kąt jazdy na kąt kamery: kamera przy zerze patrzy na północ, a pociąg na wschód */
export const facing = (angle: number): number => -angle - Math.PI / 2

/** Najkrótszy obrót z `a` do `b` */
export const shortest = (a: number, b: number): number => {
  const d = (b - a) % FAR_TURN
  return d > Math.PI ? d - FAR_TURN : d < -Math.PI ? d + FAR_TURN : d
}

interface Walker {
  x: number
  y: number
  z?: number
  moving: boolean
  run: boolean
}

/** Kamera w świecie, a nie nad nim: z oczu albo zza pleców postaci, maszynisty i pasażera */
export class FirstPerson {
  on = false
  /** Zza pleców widać siebie, więc gra nie chowa wtedy postaci ani pociągu */
  behind = false
  #far = 0
  /** Pieszo kierunek świata, a w pociągu odchylenie głowy od kierunku jazdy */
  #yaw = 0
  #pitch = 0
  #seated = false
  #height: number | null = null
  #stride = 0
  #sway = 0
  #lean = 0
  #last = 0

  enter(yaw: number, seated: boolean, behind: boolean): void {
    this.on = true
    this.behind = behind
    this.#far = 0
    this.#seated = seated
    this.#yaw = seated ? 0 : yaw
    this.#pitch = behind ? -0.2 : seated ? -0.06 : 0
    this.#height = null
  }

  leave(): void {
    this.on = false
  }

  turn(by: number, up = 0): void {
    this.#yaw += by
    // Głowa kręci się w kabinie do tyłu, ale nie w kółko
    if (this.#seated) this.#yaw = clamp(this.#yaw, -2.7, 2.7)
    this.#pitch = clamp(this.#pitch + up, -LIMIT, LIMIT)
  }

  /** Idąc do wskazanego miejsca, głowa sama odwraca się w tę stronę */
  face(angle: number, dt: number): void {
    this.#yaw += shortest(this.#yaw, facing(angle)) * Math.min(1, dt * 4)
  }

  /** Oczy w tej klatce */
  look(dt: number, self: Walker, seat: Seat | null, reduced: boolean): Eyes {
    const eyes = this.#head(dt, self, seat, reduced || this.behind)
    return this.behind ? this.#stepBack(dt, eyes, seat !== null, seat?.back) : eyes
  }

  /** Kamera cofa się od głowy, dopóki nie trafi na dom, i nigdy nie wchodzi w ziemię */
  #stepBack(dt: number, e: Eyes, seated: boolean, own?: readonly [number, number]): Eyes {
    const [far, up] = own ?? (seated ? [4.6, 1.15] : [1.45, 0.24])
    const back = Math.cos(e.pitch)
    const dx = Math.sin(e.yaw) * back
    const dz = Math.cos(e.yaw) * back
    const dy = -Math.sin(e.pitch)
    let free = far
    if (!seated || own)
      for (let d = 0.3; d < far; d += 0.12) {
        if (!world.occupied(Math.floor(e.x + dx * d), Math.floor(e.z + dz * d))) continue
        free = Math.max(0.35, d - 0.25)
        break
      }
    // Do przeszkody od razu, a z powrotem powoli, żeby kamera nie skakała między domami
    this.#far = free < this.#far ? free : this.#far + (free - this.#far) * Math.min(1, dt * 3)
    const x = e.x + dx * this.#far
    const z = e.z + dz * this.#far
    const y = Math.max(e.y + up + dy * this.#far, world.ground(x, z) + 0.16)
    return {...e, x, y, z, roll: (e.roll ?? 0) * 0.4}
  }

  #head(dt: number, self: Walker, seat: Seat | null, reduced: boolean): Eyes {
    if ((seat !== null) !== this.#seated) {
      // Wsiadając patrzymy przed siebie, a wysiadając tam, gdzie patrzyliśmy z okna
      this.#yaw = seat ? 0 : this.#last
      this.#pitch = 0
      this.#seated = seat !== null
      this.#height = null
    }
    if (seat) {
      // Za kierownicą nie ma ręki do ustawiania kamery, więc po rozejrzeniu się wraca ona sama
      if (seat.back) this.#yaw *= Math.exp(-dt * 0.7)
      const yaw = facing(seat.angle) + this.#yaw
      this.#last = yaw
      // Głowa kołysze się z pudłem, ale mniej, bo szyja to łagodzi
      return {
        x: seat.x,
        y: seat.z,
        z: seat.y,
        yaw,
        pitch: this.#pitch + seat.pitch * 0.6 + (this.behind ? 0 : (seat.tilt ?? 0)),
        roll: seat.roll * 0.5
      }
    }
    this.#last = this.#yaw
    // W wodzie wystaje sama głowa
    const ground = world.swims(self.x, self.y, self.z) ? -0.1 : world.ground(self.x, self.y, self.z) + EYE_LEVEL
    // Krawężnik i nasyp to dla oczu łagodny skłon, a nie schodek
    this.#height = this.#height === null ? ground : this.#height + (ground - this.#height) * Math.min(1, dt * 12)
    const pace = self.moving ? (self.run ? 1 : 0.62) : 0
    this.#sway += (pace - this.#sway) * Math.min(1, dt * 8)
    // Ten sam rytm, w którym stąpa postać i stuka dźwięk
    this.#stride += dt * Math.PI * (self.run ? CADENCE.run : CADENCE.walk)
    const bob = reduced ? 0 : this.#sway
    this.#lean += ((self.moving && self.run ? 0.02 : 0) - this.#lean) * Math.min(1, dt * 5)
    const side = Math.sin(this.#stride) * 0.007 * bob
    return {
      x: self.x + Math.cos(this.#yaw) * side,
      y: this.#height + Math.abs(Math.cos(this.#stride)) * 0.016 * bob - 0.008 * bob,
      z: self.y - Math.sin(this.#yaw) * side,
      yaw: this.#yaw,
      pitch: this.#pitch - this.#lean,
      roll: Math.sin(this.#stride) * 0.006 * bob,
      wide: self.moving && self.run ? 6 : 0
    }
  }
}

/** Czy w tym miejscu nad głową jest skała, czyli tunel */
export const underRock = (x: number, y: number): boolean => {
  const tx = Math.floor(x)
  const ty = Math.floor(y)
  return isRock(world.kind(tx, ty)) && (world.rail(tx, ty) !== 0 || world.tram(tx, ty) !== 0)
}

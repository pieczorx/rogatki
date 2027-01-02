import {clamp, dirsOf, DX, DY} from '../shared/geo.ts'
import {tunelPod} from '../shared/gory.ts'
import {PERSON_TALL} from '../shared/skala.ts'
import {isRock, isWater} from '../shared/worldgen.ts'
import {jezdnia} from './render/autobusy.ts'
import {CADENCE} from './render/chars/actor.ts'
import type {Eyes} from './render/stage.ts'
import {depthAt, WATER_LEVEL} from './render/water.ts'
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
  /** Chodzi po pokładzie: głowa kręci się dookoła, a ze statkiem obraca się tylko świat pod nogami */
  chodzi?: boolean
}

export type View = 'gora' | 'plecy' | 'oczy'

/**
 * Wysokość oczu dorosłego. Postać z wielką głową ma oczy w trzech czwartych wzrostu, a człowiek tuż pod czubkiem głowy:
 * patrząc z tamtej wysokości, widziało się auta od progu, jak dziecko.
 */
export const EYE_LEVEL = PERSON_TALL * 0.98
/** Na takiej wysokości ma oczy przeciętna postać z gry; bocian patrzy wyżej, a żaba niżej, ale nie aż tak, jak je narysowano */
const ZWYKLE_OKO = 0.247
export const oczyNa = (narysowane: number): number => EYE_LEVEL * (narysowane ? clamp(narysowane / ZWYKLE_OKO, 0.92, 1.12) : 1)

/** Pieszo patrzy się lekko w dół, na drogę, a zza pleców na postać */
const [PROSTO, NA_PLECY] = [-0.05, -0.2]

/** O tyle stopni szerzej patrzy się z fotela */
const W_FOTELU = 6

/** Pływak ma nad taflą samą głowę */
const NAD_WODA = 0.13
/** Bliżej niż tyle kamera nie podchodzi do ziemi, desek ani fal, bo przednia krawędź obrazu wycięłaby w nich dziurę */
const ZAPAS = 0.075
/** Skarpa obok twarzy też się liczy: sprawdzane są punkty w tej odległości dookoła */
const OBOK = 0.1
const DOOKOLA = [
  [0, 0],
  [OBOK, 0],
  [-OBOK, 0],
  [0, OBOK],
  [0, -OBOK]
] as const

/** Wierzch najwyższej fali */
const FALE = WATER_LEVEL + 0.045

/** Najwyższa narysowana ziemia albo tafla w tym miejscu i tuż obok */
function grunt(x: number, z: number): number {
  const naSkale = isRock(world.kind(Math.floor(x), Math.floor(z)))
  let high = -Infinity
  for (const [dx, dz] of DOOKOLA) {
    const [px, pz] = [x + dx, z + dz]
    const kind = world.kind(Math.floor(px), Math.floor(pz))
    // Przed wlotem tunelu góra jest nad głową, a nie pod nogami
    if (!naSkale && underRock(px, pz)) continue
    if (isWater(kind)) high = Math.max(high, FALE)
    // Ziemia, po której się chodzi, jest przy brzegu wygładzona, a skarpa stoi tak, jak ją narysowano
    high = Math.max(high, world.relief(px, pz) ?? (isWater(kind) ? FALE : world.surfaceLevel(px, pz)))
  }
  return high
}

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
  /** Wysokość oczu tej postaci */
  oczy = EYE_LEVEL
  /** Gdzie jest głowa, gdy kamera stoi za plecami */
  glowa: Eyes | null = null
  #far = 0
  /** Pieszo kierunek świata, a w pociągu odchylenie głowy od kierunku jazdy */
  #yaw = 0
  #pitch = 0
  #seated = false
  #chodzi = false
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
    this.#pitch = behind ? NA_PLECY : seated ? -0.06 : PROSTO
    this.#height = null
  }

  /** Zmiana między oczami a kamerą za plecami w trakcie patrzenia: każda ma swoje pochylenie */
  przestaw(behind: boolean): void {
    if (behind === this.behind) return
    this.behind = behind
    this.#pitch = behind ? NA_PLECY : this.#seated ? -0.06 : PROSTO
  }

  leave(): void {
    this.on = false
  }

  turn(by: number, up = 0): void {
    this.#yaw += by
    // Głowa kręci się w kabinie do tyłu, ale nie w kółko
    if (this.#seated && !this.#chodzi) this.#yaw = clamp(this.#yaw, -2.7, 2.7)
    this.#pitch = clamp(this.#pitch + up, -LIMIT, LIMIT)
  }

  /** Idąc do wskazanego miejsca, głowa sama odwraca się w tę stronę */
  face(angle: number, dt: number): void {
    this.#yaw += shortest(this.#yaw, facing(angle)) * Math.min(1, dt * 4)
  }

  /** Oczy w tej klatce */
  look(dt: number, self: Walker, seat: Seat | null, reduced: boolean): Eyes {
    const eyes = this.#head(dt, self, seat, reduced || this.behind)
    const under = underRock(eyes.x, eyes.z) && (seat ? eyes.y < CEILING + 0.4 : !self.z)
    this.glowa = this.behind ? eyes : null
    if (this.behind) return this.#stepBack(dt, eyes, under, seat !== null, seat?.back)
    // W tunelu ziemią nad głową jest cała góra, a podłogę rury zna już `#head`
    if (!under) eyes.y = Math.max(eyes.y, grunt(eyes.x, eyes.z) + ZAPAS)
    return eyes
  }

  /** Kamera cofa się od głowy, dopóki nie trafi na dom albo ścianę tunelu, i nigdy nie wchodzi w ziemię */
  #stepBack(dt: number, e: Eyes, under: boolean, seated: boolean, own?: readonly [number, number]): Eyes {
    const [far, up] = own ?? (seated ? [4.6, 1.15] : [1.45, 0.24])
    const back = Math.cos(e.pitch)
    const dx = Math.sin(e.yaw) * back
    const dz = Math.cos(e.yaw) * back
    const dy = -Math.sin(e.pitch)
    let free = far
    if (!seated || own || under)
      for (let d = 0.3; d < far; d += 0.12) {
        const [px, pz] = [e.x + dx * d, e.z + dz * d]
        const wall = isRock(world.kind(Math.floor(px), Math.floor(pz)))
          ? under && !inTube(px, pz)
          : (!seated || own) && world.occupied(Math.floor(px), Math.floor(pz))
        if (!wall) continue
        free = Math.max(0.35, d - 0.25)
        break
      }
    // Do przeszkody od razu, a z powrotem powoli, żeby kamera nie skakała między domami
    this.#far = free < this.#far ? free : this.#far + (free - this.#far) * Math.min(1, dt * 3)
    const x = e.x + dx * this.#far
    const z = e.z + dz * this.#far
    const low = under ? world.ground(x, z) : Math.max(world.surfaceLevel(x, z), grunt(x, z))
    const high = under && underRock(x, z) ? CEILING : Infinity
    // Auto zjechało już z wiaduktu nad torami, a kamera dopiero nad nim przelatuje. Pod spodem jeżdżą tylko pociągi.
    const wiadukt = own ? jezdnia.rise(x, z) : 0
    const y = Math.min(high, Math.max(e.y + up + dy * this.#far, low + 0.16 + wiadukt + Math.min(0.45, wiadukt)))
    return {...e, x, y, z, roll: (e.roll ?? 0) * 0.4}
  }

  /** Gdzie są stopy: pływakowi wystaje sama głowa, a kto przy brzegu brodzi po dnie, ten zanurza się powoli */
  #stopy({x, y, z}: Walker): number {
    if (!world.swims(x, y, z)) return world.ground(x, y, z)
    return Math.max(WATER_LEVEL - Math.max(0, depthAt(x, y)), WATER_LEVEL + NAD_WODA - this.oczy)
  }

  #head(dt: number, self: Walker, seat: Seat | null, reduced: boolean): Eyes {
    const chodzi = seat?.chodzi ?? false
    if ((seat !== null) !== this.#seated || chodzi !== this.#chodzi) {
      // Wsiadając patrzymy przed siebie, a wysiadając tam, gdzie patrzyliśmy z okna
      this.#yaw = chodzi ? this.#last - facing(seat!.angle) : seat ? 0 : this.#last
      if (!chodzi) this.#pitch = 0
      this.#seated = seat !== null
      this.#chodzi = chodzi
      this.#height = null
    }
    if (seat) {
      // Za kierownicą nie ma ręki do ustawiania kamery, więc po rozejrzeniu się wraca ona sama
      if (seat.back && !chodzi) this.#yaw *= Math.exp(-dt * 0.7)
      const yaw = facing(seat.angle) + this.#yaw
      this.#last = yaw
      // Głowa kołysze się z pudłem, ale mniej, bo szyja to łagodzi
      return {
        x: seat.x,
        y: seat.z,
        z: seat.y,
        yaw,
        pitch: this.#pitch + seat.pitch * 0.6 + (this.behind ? 0 : (seat.tilt ?? 0)),
        roll: seat.roll * 0.5,
        // Z fotela muszą być widać i świat, i własne dłonie na kierownicy
        wide: W_FOTELU
      }
    }
    this.#last = this.#yaw
    const ground = this.#stopy(self) + this.oczy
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

/** Tyle nad ziemią może być kamera, zanim wejdzie w sklepienie tunelu */
const CEILING = 0.7 + 1.02
/** Czy punkt leży w świetle rury, a nie w skale obok niej; rura biegnie od środka pola do krawędzi, na które prowadzi */
function inTube(px: number, py: number): boolean {
  const [x, y] = [Math.floor(px), Math.floor(py)]
  const [u, v] = [px - x - 0.5, py - y - 0.5]
  return dirsOf(world.rail(x, y) | world.tram(x, y) | world.road(x, y)).some(d => {
    const [ex, ey] = [DX[d] / 2, DY[d] / 2]
    const t = clamp((u * ex + v * ey) / (ex * ex + ey * ey), 0, 1)
    return Math.hypot(u - ex * t, v - ey * t) < 0.28
  })
}

/** Czy w tym miejscu nad głową jest skała, czyli tunel */
export const underRock = (x: number, y: number): boolean => tunelPod(world, Math.floor(x), Math.floor(y))

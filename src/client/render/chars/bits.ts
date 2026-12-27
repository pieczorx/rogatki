import type {Cast} from './cast.ts'
import {type BitKind, BITS, put} from './things.ts'

interface Bit {
  kind: BitKind
  x: number
  y: number
  z: number
  vx: number
  vy: number
  vz: number
  /** Ciążenie w polach na s²; ujemne unosi */
  fall: number
  age: number
  life: number
  size: number
  /** Obroty na sekundę */
  spin: number
  turn: number
  /** Znaczki stoją przodem do kamery, a grudki koziołkują */
  sign: boolean
  land?: () => void
}

const SIGNS = new Set<BitKind>(['zet', 'nuta', 'gwiazda', 'serce'])
const MOST = 220

/** Drobinki wokół postaci: śnieżki w locie, rozbryzgi, łzy, nutki */
export class Bits {
  readonly #all: Bit[] = []

  add(kind: BitKind, x: number, y: number, z: number, o: Partial<Omit<Bit, 'kind' | 'x' | 'y' | 'z' | 'age' | 'sign'>> = {}): void {
    if (this.#all.length >= MOST) this.#all.shift()
    this.#all.push({
      kind,
      x,
      y,
      z,
      vx: 0,
      vy: 0,
      vz: 0,
      fall: 0,
      life: 1,
      size: 1,
      spin: 0,
      turn: Math.random() * 6,
      ...o,
      age: 0,
      sign: SIGNS.has(kind)
    })
  }

  /** Rozbryzg w miejscu trafienia i plama, która po chwili wsiąka */
  splash(what: 'sniezka' | 'pomidor', x: number, y: number, z: number, ground: number): void {
    const snow = what === 'sniezka'
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2 + Math.random()
      const v = 0.5 + Math.random() * 1.1
      this.add(snow ? 'snieg' : 'sok', x, y, z, {
        vx: Math.cos(a) * v,
        vz: Math.sin(a) * v,
        vy: 1 + Math.random() * 1.4,
        fall: 6,
        life: 0.5 + Math.random() * 0.25,
        size: 0.7 + Math.random() * 0.9,
        spin: 6
      })
    }
    this.add(snow ? 'plamaSniegu' : 'plamaSoku', x, ground + 0.012, z, {life: 7, size: 0.9 + Math.random() * 0.3})
  }

  /** Lot łukiem: w połowie drogi najwyżej, na końcu rozbryzg */
  throwIt(
    what: 'sniezka' | 'pomidor',
    from: readonly [number, number, number],
    to: readonly [number, number, number],
    land: () => void
  ): void {
    const far = Math.hypot(to[0] - from[0], to[2] - from[2])
    const life = 0.22 + far / 12
    const fall = 7
    this.add(what, from[0], from[1], from[2], {
      vx: (to[0] - from[0]) / life,
      vz: (to[2] - from[2]) / life,
      vy: (to[1] - from[1]) / life + (fall * life) / 2,
      fall,
      life,
      spin: 9,
      land
    })
  }

  update(dt: number): void {
    const list = this.#all
    for (let i = list.length - 1; i >= 0; i--) {
      const b = list[i]!
      b.age += dt
      if (b.age >= b.life) {
        list.splice(i, 1)
        b.land?.()
        continue
      }
      b.vy -= b.fall * dt
      b.x += b.vx * dt
      b.y += b.vy * dt
      b.z += b.vz * dt
      b.turn += b.spin * dt
    }
  }

  draw(cast: Cast, yaw: number): void {
    for (const b of this.#all) {
      const u = b.age / b.life
      // Lecąca śnieżka ma stały rozmiar, a drobinki rosną na wejściu i maleją na koniec
      const scale = b.land ? 1 : b.size * Math.min(1, b.age * 14) * Math.min(1, (1 - u) * (b.life > 3 ? 6 : 3))
      if (b.sign)
        put(cast, BITS[b.kind](), {
          x: b.x + Math.sin(b.age * 4 + b.turn) * 0.02,
          y: b.y,
          z: b.z,
          yaw,
          roll: Math.sin(b.age * 5 + b.turn) * 0.25,
          scale
        })
      else
        put(cast, BITS[b.kind](), {
          x: b.x,
          y: b.y,
          z: b.z,
          yaw: b.life > 3 ? b.x * 7 : b.turn,
          pitch: b.life > 3 ? 0 : b.spin && b.turn,
          scale
        })
    }
  }
}

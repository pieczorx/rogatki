import {BufferAttribute, BufferGeometry} from 'three'
import {hash} from '../../shared/random.ts'
import type {Shape} from './kit.ts'

interface Baked {
  position: Float32Array
  normal: Float32Array
  color: Float32Array
  fx: Uint8Array
}

const baked = new WeakMap<Shape, Baked>()

const bake = (s: Shape): Baked => {
  let b = baked.get(s)
  if (!b) {
    b = {
      position: new Float32Array(s.position),
      normal: new Float32Array(s.normal),
      color: new Float32Array(s.color),
      fx: new Uint8Array(s.fx)
    }
    baked.set(s, b)
  }
  return b
}

interface Item {
  shape: Baked
  x: number
  y: number
  z: number
  cos: number
  sin: number
  scale: number
  tint: number
  vary: number
}

/**
 * Skleja setki modeli w jedną siatkę. Najpierw zbiera listę, potem wypełnia tablice o znanej wielkości:
 * las z jednego kawałka mapy to ponad sto tysięcy wierzchołków i zwykłe dopisywanie trwałoby zauważalną chwilę.
 */
export class Batch {
  readonly #items: Item[] = []
  #vertices = 0

  /** Każda kopia sama dostaje własną odmianę: drzewa żółkną o różnym czasie, a okna gasną w innej kolejności */
  add(shape: Shape, x: number, y: number, z: number, turn = 0, scale = 1, tint = 1): void {
    const b = bake(shape)
    if (!b.fx.length) return
    const vary = hash(Math.round(x * 8), Math.round(z * 8), 41) & 31
    this.#items.push({shape: b, x, y, z, cos: Math.cos(turn), sin: Math.sin(turn), scale, tint, vary})
    this.#vertices += b.fx.length / 4
  }

  build(): BufferGeometry | null {
    const n = this.#vertices
    if (!n) return null
    const position = new Float32Array(n * 3)
    const normal = new Int8Array(n * 3)
    const color = new Uint8Array(n * 3)
    const fx = new Uint8Array(n * 4)
    let at = 0
    for (const {shape, x, y, z, cos, sin, scale, tint, vary} of this.#items) {
      const {position: p, normal: m, color: c, fx: f} = shape
      const start = (at / 3) * 4
      fx.set(f, start)
      for (let i = start; i < start + f.length; i += 4) {
        const code = fx[i + 3]!
        const kind = code >> 5
        const window = fx[i]! > 0 && fx[i]! < 128
        if (window || kind === 1 || kind === 5) fx[i + 3] = (code & 0xe0) | ((code + vary) & 31)
      }
      for (let i = 0; i < p.length; i += 3, at += 3) {
        const px = p[i]! * scale
        const pz = p[i + 2]! * scale
        position[at] = x + px * cos + pz * sin
        position[at + 1] = y + p[i + 1]! * scale
        position[at + 2] = z - px * sin + pz * cos
        normal[at] = (m[i]! * cos + m[i + 2]! * sin) * 127
        normal[at + 1] = m[i + 1]! * 127
        normal[at + 2] = (m[i + 2]! * cos - m[i]! * sin) * 127
        color[at] = Math.min(255, c[i]! * tint * 255)
        color[at + 1] = Math.min(255, c[i + 1]! * tint * 255)
        color[at + 2] = Math.min(255, c[i + 2]! * tint * 255)
      }
    }
    const g = new BufferGeometry()
    g.setAttribute('position', new BufferAttribute(position, 3))
    g.setAttribute('normal', new BufferAttribute(normal, 3, true))
    g.setAttribute('color', new BufferAttribute(color, 3, true))
    g.setAttribute('fx', new BufferAttribute(fx, 4, true))
    g.computeBoundingSphere()
    return g
  }
}

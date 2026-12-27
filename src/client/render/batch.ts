import {BufferAttribute, BufferGeometry} from 'three'
import type {Shape} from './kit.ts'

interface Baked {
  position: Float32Array
  normal: Float32Array
  color: Float32Array
  glow: Uint8Array
}

const baked = new WeakMap<Shape, Baked>()

const bake = (s: Shape): Baked => {
  let b = baked.get(s)
  if (!b) {
    b = {
      position: new Float32Array(s.position),
      normal: new Float32Array(s.normal),
      color: new Float32Array(s.color),
      glow: new Uint8Array(s.glow)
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
}

/**
 * Skleja setki modeli w jedną siatkę. Najpierw zbiera listę, potem wypełnia tablice o znanej wielkości:
 * las z jednego kawałka mapy to ponad sto tysięcy wierzchołków i zwykłe dopisywanie trwałoby zauważalną chwilę.
 */
export class Batch {
  readonly #items: Item[] = []
  #vertices = 0

  add(shape: Shape, x: number, y: number, z: number, turn = 0, scale = 1, tint = 1): void {
    const b = bake(shape)
    if (!b.glow.length) return
    this.#items.push({shape: b, x, y, z, cos: Math.cos(turn), sin: Math.sin(turn), scale, tint})
    this.#vertices += b.glow.length
  }

  build(): BufferGeometry | null {
    const n = this.#vertices
    if (!n) return null
    const position = new Float32Array(n * 3)
    const normal = new Int8Array(n * 3)
    const color = new Uint8Array(n * 3)
    const glow = new Uint8Array(n)
    let at = 0
    for (const {shape, x, y, z, cos, sin, scale, tint} of this.#items) {
      const {position: p, normal: m, color: c} = shape
      glow.set(shape.glow, at / 3)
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
    g.setAttribute('glow', new BufferAttribute(glow, 1))
    g.computeBoundingSphere()
    return g
  }
}

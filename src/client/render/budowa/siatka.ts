import {BufferAttribute, BufferGeometry} from 'three'
import {rgb, type Shape} from '../kit.ts'

type Punkt = readonly [number, number, number]
interface Klocek {
  top?: string
  spod?: boolean
  fx?: ArrayLike<number>
}

/**
 * Siatka placu budowy. Budynek w budowie skleja się od nowa przy każdym piętrze, więc trójkąty trafiają prosto do gotowych tablic,
 * a nie do list liczb jak w `Shape`: dla wieżowca to różnica między jedną a kilkunastoma milisekundami.
 */
export class Siatka {
  #position = new Float32Array(9 * 2048)
  #normal = new Int8Array(9 * 2048)
  #color = new Uint8Array(9 * 2048)
  #fx = new Uint8Array(12 * 2048)
  #n = 0

  /** Ile jest wierzchołków */
  get n(): number {
    return this.#n
  }

  #room(more: number): void {
    const need = (this.#n + more) * 3
    if (need <= this.#position.length) return
    let size = this.#position.length
    while (size < need) size *= 2
    const grow = <T extends Float32Array | Int8Array | Uint8Array>(from: T, to: T): T => (to.set(from), to)
    this.#position = grow(this.#position, new Float32Array(size))
    this.#normal = grow(this.#normal, new Int8Array(size))
    this.#color = grow(this.#color, new Uint8Array(size))
    this.#fx = grow(this.#fx, new Uint8Array((size / 3) * 4))
  }

  /** Wierzchołek; kolor w liniowej przestrzeni 0-1, jak w `Shape` */
  punkt(
    x: number,
    y: number,
    z: number,
    nx: number,
    ny: number,
    nz: number,
    r: number,
    g: number,
    b: number,
    fx: ArrayLike<number>,
    at: number
  ): void {
    if ((this.#n + 1) * 3 > this.#position.length) this.#room(1)
    const i = this.#n * 3
    this.#position[i] = x
    this.#position[i + 1] = y
    this.#position[i + 2] = z
    this.#normal[i] = Math.round(nx * 127)
    this.#normal[i + 1] = Math.round(ny * 127)
    this.#normal[i + 2] = Math.round(nz * 127)
    this.#color[i] = Math.max(0, Math.min(255, Math.round(r * 255)))
    this.#color[i + 1] = Math.max(0, Math.min(255, Math.round(g * 255)))
    this.#color[i + 2] = Math.max(0, Math.min(255, Math.round(b * 255)))
    const f = this.#n * 4
    for (let k = 0; k < 4; k++) this.#fx[f + k] = fx[at + k]!
    this.#n++
  }

  /** Czworokąt o jednej normalnej, narożniki przeciwnie do ruchu wskazówek zegara, patrząc z zewnątrz */
  plyta(q: readonly Punkt[], n: Punkt, color: string, fx: ArrayLike<number> = ZWYKLE): void {
    const [r, g, b] = rgb(color)
    for (const i of [0, 1, 2, 0, 2, 3]) this.punkt(q[i]![0], q[i]![1], q[i]![2], n[0], n[1], n[2], r, g, b, fx, 0)
  }

  /** Prostopadłościan stojący na wysokości `y`: środek podstawy w (x, z). Spodu nie widać, więc go nie ma, chyba że `spod`. */
  klocek(x: number, y: number, z: number, w: number, h: number, d: number, color: string, o: Klocek = {}): void {
    const [a, b, c, e, t] = [x - w / 2, x + w / 2, z - d / 2, z + d / 2, y + h]
    const {fx = ZWYKLE} = o
    this.plyta(
      [
        [a, y, e],
        [b, y, e],
        [b, t, e],
        [a, t, e]
      ],
      [0, 0, 1],
      color,
      fx
    )
    this.plyta(
      [
        [b, y, c],
        [a, y, c],
        [a, t, c],
        [b, t, c]
      ],
      [0, 0, -1],
      color,
      fx
    )
    this.plyta(
      [
        [b, y, e],
        [b, y, c],
        [b, t, c],
        [b, t, e]
      ],
      [1, 0, 0],
      color,
      fx
    )
    this.plyta(
      [
        [a, y, c],
        [a, y, e],
        [a, t, e],
        [a, t, c]
      ],
      [-1, 0, 0],
      color,
      fx
    )
    this.plyta(
      [
        [a, t, e],
        [b, t, e],
        [b, t, c],
        [a, t, c]
      ],
      [0, 1, 0],
      o.top ?? color,
      fx
    )
    if (o.spod)
      this.plyta(
        [
          [a, y, c],
          [b, y, c],
          [b, y, e],
          [a, y, e]
        ],
        [0, -1, 0],
        color,
        fx
      )
  }

  /** Listwa między dwoma punktami: poprzeczka, sznurek, zastrzał */
  listwa(a: readonly [number, number, number], b: readonly [number, number, number], r: number, color: string): void {
    const [dx, dy, dz] = [b[0] - a[0], b[1] - a[1], b[2] - a[2]]
    const l = Math.hypot(dx, dy, dz) || 1
    // Dwie płaszczyzny przekroju: jedna pozioma w bok, druga prostopadła do obu
    const flat = Math.hypot(dx, dz)
    const [ux, uz] = flat > 0.001 ? [-dz / flat, dx / flat] : [1, 0]
    const [vx, vy, vz] = [(dy * uz) / l, (dz * ux - dx * uz) / l, (-dy * ux) / l]
    for (const [k, m] of [
      [1, 1],
      [-1, 1],
      [-1, -1],
      [1, -1]
    ] as const) {
      // Ściana listwy leży między dwoma sąsiednimi narożnikami przekroju
      const [k2, m2] = k === m ? [-k, m] : [k, -m]
      const p = (c: readonly [number, number, number], i: number, j: number): [number, number, number] => [
        c[0] + (ux * i + vx * j) * r,
        c[1] + vy * j * r,
        c[2] + (uz * i + vz * j) * r
      ]
      const [i, j] = [(k + k2) / 2, (m + m2) / 2]
      const n: [number, number, number] = [ux * i + vx * j, vy * j, uz * i + vz * j]
      const face = [p(a, k, m), p(a, k2, m2), p(b, k2, m2), p(b, k, m)] as const
      const [e, f] = [face[1], face[3]]
      const cross =
        ((e[1] - face[0][1]) * (f[2] - face[0][2]) - (e[2] - face[0][2]) * (f[1] - face[0][1])) * n[0] +
        ((e[2] - face[0][2]) * (f[0] - face[0][0]) - (e[0] - face[0][0]) * (f[2] - face[0][2])) * n[1] +
        ((e[0] - face[0][0]) * (f[1] - face[0][1]) - (e[1] - face[0][1]) * (f[0] - face[0][0])) * n[2]
      this.plyta(cross >= 0 ? face : [face[3], face[2], face[1], face[0]], n, color)
    }
  }

  /** Kopia gotowego kształtu, obrócona wokół pionu i przesunięta */
  dodaj(s: Shape, x = 0, y = 0, z = 0, turn = 0, scale = 1): void {
    const [cos, sin] = [Math.cos(turn), Math.sin(turn)]
    const {position: p, normal: n, color: c, fx} = s
    this.#room(s.vertices)
    for (let i = 0, f = 0; i < p.length; i += 3, f += 4)
      this.punkt(
        x + (p[i]! * cos + p[i + 2]! * sin) * scale,
        y + p[i + 1]! * scale,
        z + (p[i + 2]! * cos - p[i]! * sin) * scale,
        n[i]! * cos + n[i + 2]! * sin,
        n[i + 1]!,
        n[i + 2]! * cos - n[i]! * sin,
        c[i]!,
        c[i + 1]!,
        c[i + 2]!,
        fx,
        f
      )
  }

  build(): BufferGeometry {
    const g = new BufferGeometry()
    g.setAttribute('position', new BufferAttribute(this.#position.slice(0, this.#n * 3), 3))
    g.setAttribute('normal', new BufferAttribute(this.#normal.slice(0, this.#n * 3), 3, true))
    g.setAttribute('color', new BufferAttribute(this.#color.slice(0, this.#n * 3), 3, true))
    g.setAttribute('fx', new BufferAttribute(this.#fx.slice(0, this.#n * 4), 4, true))
    g.computeBoundingSphere()
    return g
  }

  /** Te same tablice służą następnemu placowi */
  czysc(): this {
    this.#n = 0
    return this
  }
}

/** Bajty `fx` z `kit.ts`: światło, połysk, wiatr, pora roku */
export const ZWYKLE = [0, 0, 0, 0]
/** Nigdy nie ma na tym śniegu: wnętrza i rzeczy, których ktoś właśnie używa */
export const CZYSTE = [0, 0, 0, 6 * 32]
/** Żarówka: świeci własnym kolorem */
export const ZAROWKA = [255, 0, 0, 6 * 32]

import {BufferAttribute, BufferGeometry, DataTexture, type Material, Mesh, RedIntegerFormat, Sphere, UnsignedIntType} from 'three'
import type {Model} from './cast.ts'

/** Co narysować w jednym przebiegu: które wierzchołki i z którego wiersza tekstury kości */
class Spis {
  starts = new Int32Array(16)
  counts = new Int32Array(16)
  size = 0
  rows = Spis.#texture(4)

  static #texture(side: number): DataTexture {
    return new DataTexture(new Uint32Array(side * side), side, side, RedIntegerFormat, UnsignedIntType)
  }

  add(start: number, count: number, row: number): void {
    if (this.size === this.starts.length) this.#grow()
    this.starts[this.size] = start
    this.counts[this.size] = count
    ;(this.rows.image.data as Uint32Array)[this.size++] = row
  }

  #grow(): void {
    const [starts, counts, rows] = [this.starts, this.counts, this.rows]
    this.rows = Spis.#texture(rows.image.width * 2)
    ;(this.rows.image.data as Uint32Array).set(rows.image.data as Uint32Array)
    rows.dispose()
    this.starts = new Int32Array(starts.length * 4)
    this.starts.set(starts)
    this.counts = new Int32Array(counts.length * 4)
    this.counts.set(counts)
  }
}

/**
 * Wiele różnych brył w jednej siatce i jednym rysowaniu. Sto osób ubranych w sto różnych strojów kosztuje dzięki temu
 * tyle rozkazów dla karty, ile jedna. Renderer rozpoznaje `isBatchedMesh` i sam rysuje zakresy z listy;
 * gotowa klasa z Three.js nie wystarcza, bo cień ma tu inną listę niż obraz, a postać ma kości zamiast macierzy.
 */
export class Paczka extends Mesh<BufferGeometry> {
  readonly isBatchedMesh = true
  readonly _colorsTexture = null
  _multiDrawStarts: Int32Array
  _multiDrawCounts: Int32Array
  _multiDrawCount = 0
  _indirectTexture: DataTexture
  readonly obraz = new Spis()
  readonly cien = new Spis()
  /** Wolne kawałki, od najwcześniejszego; sąsiednie są zawsze sklejone */
  readonly #free: {start: number; count: number}[]
  readonly #room: number

  constructor(room: number, like: Model, material: Material, depth: Material) {
    const geometry = new BufferGeometry()
    for (const [name, a] of Object.entries(like.geometry.attributes) as [string, BufferAttribute][]) {
      const Kind = a.array.constructor as new (n: number) => Float32Array
      geometry.setAttribute(name, new BufferAttribute(new Kind(room * a.itemSize), a.itemSize, a.normalized))
    }
    // Bez tego renderer policzyłby ją z setek tysięcy zer
    geometry.boundingSphere = new Sphere()
    super(geometry, material)
    this.#room = room
    this.#free = [{start: 0, count: room}]
    this.frustumCulled = false
    this.receiveShadow = true
    this.customDepthMaterial = depth
    this._multiDrawStarts = this.obraz.starts
    this._multiDrawCounts = this.obraz.counts
    this._indirectTexture = this.obraz.rows
    this.onBeforeShadow = () => this.#use(this.cien)
    this.onAfterShadow = () => this.#use(this.obraz)
  }

  #use(spis: Spis): void {
    this._multiDrawStarts = spis.starts
    this._multiDrawCounts = spis.counts
    this._multiDrawCount = spis.size
    this._indirectTexture = spis.rows
  }

  /** Jaka część miejsca jest zajęta, od 0 do 1 */
  get filled(): number {
    return 1 - this.#free.reduce((sum, f) => sum + f.count, 0) / this.#room
  }

  /** Wpisuje bryłę i zwraca jej pierwszy wierzchołek albo -1, gdy się nie mieści */
  take(model: Model): number {
    const {attributes} = model.geometry
    const {count} = attributes.position!
    const i = this.#free.findIndex(f => f.count >= count)
    if (i < 0) return -1
    const gap = this.#free[i]!
    const {start} = gap
    gap.start += count
    gap.count -= count
    if (!gap.count) this.#free.splice(i, 1)
    for (const [name, a] of Object.entries(this.geometry.attributes) as [string, BufferAttribute][]) {
      const from = attributes[name] as BufferAttribute
      a.array.set(from.array, start * a.itemSize)
      a.addUpdateRange(start * a.itemSize, count * a.itemSize)
      a.needsUpdate = true
    }
    return start
  }

  give(start: number, count: number): void {
    const free = this.#free
    let i = free.findIndex(f => f.start > start)
    if (i < 0) i = free.length
    free.splice(i, 0, {start, count})
    for (const k of [i, i - 1]) {
      const [a, b] = [free[k], free[k + 1]]
      if (!a || !b || a.start + a.count !== b.start) continue
      a.count += b.count
      free.splice(k + 1, 1)
    }
  }

  begin(): void {
    this.obraz.size = this.cien.size = 0
  }

  end(): void {
    this.visible = this.obraz.size + this.cien.size > 0
    this.castShadow = this.cien.size > 0
    if (this.obraz.size) this.obraz.rows.needsUpdate = true
    if (this.cien.size) this.cien.rows.needsUpdate = true
    this.#use(this.obraz)
  }

  override dispose(): void {
    super.dispose()
    this.geometry.dispose()
    this.obraz.rows.dispose()
    this.cien.rows.dispose()
  }
}

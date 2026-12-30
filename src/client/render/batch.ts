import {BufferAttribute, BufferGeometry, type Mesh, type OrthographicCamera, type PerspectiveCamera} from 'three'
import {hash} from '../../shared/random.ts'
import {Shape} from './kit.ts'

/**
 * Klasy wielkości trójkątów, liczone najdłuższym bokiem. W siatce leżą od największych, więc jednym zakresem pomija się
 * klamki i szczebelki, które z tej odległości są mniejsze niż piksel.
 */
const GRAINS = [0.4, 0.18, 0.09, 0.04, 0] as const

/** Ustawia je `Stage`: jak duży musi być trójkąt, żeby go rysować */
export const grain = {
  /** Na każdą jednostkę odległości od kamery */
  view: 0,
  /** W cieniu, na każdą jednostkę szerokości jego mapy */
  shadow: 0
}

interface Baked {
  position: Float32Array
  normal: Float32Array
  color: Float32Array
  fx: Uint8Array
  /** Od którego wierzchołka zaczyna się każda klasa, a na końcu ich liczba */
  cuts: number[]
}

const baked = new WeakMap<Shape, Baked>()

const bake = (s: Shape): Baked => {
  const known = baked.get(s)
  if (known) return known
  const {position: p, normal: m, color: c, fx: f} = s
  const triangles = f.length / 12
  const size = new Uint8Array(triangles)
  const count = [0, 0, 0, 0, 0]
  for (let t = 0; t < triangles; t++) {
    let longest = 0
    for (let k = 0; k < 3; k++) {
      const i = (t * 3 + k) * 3
      const j = (t * 3 + ((k + 1) % 3)) * 3
      longest = Math.max(longest, (p[i]! - p[j]!) ** 2 + (p[i + 1]! - p[j + 1]!) ** 2 + (p[i + 2]! - p[j + 2]!) ** 2)
    }
    const edge = Math.sqrt(longest)
    let g = 0
    while (edge < GRAINS[g]!) g++
    size[t] = g
    count[g]!++
  }
  const cuts = [0]
  for (const n of count) cuts.push(cuts.at(-1)! + n * 3)
  const next = cuts.slice(0, 5)
  const b: Baked = {
    position: new Float32Array(p.length),
    normal: new Float32Array(m.length),
    color: new Float32Array(c.length),
    fx: new Uint8Array(f.length),
    cuts
  }
  for (let t = 0; t < triangles; t++) {
    const to = next[size[t]!]!
    next[size[t]!] = to + 3
    for (let i = 0; i < 9; i++) {
      b.position[to * 3 + i] = p[t * 9 + i]!
      b.normal[to * 3 + i] = m[t * 9 + i]!
      b.color[to * 3 + i] = c[t * 9 + i]!
    }
    for (let i = 0; i < 12; i++) b.fx[to * 4 + i] = f[t * 12 + i]!
  }
  baked.set(s, b)
  // Zwykłe tablice liczb ważą trzy razy tyle, a tysiąc modeli miasta zostaje w pamięci do końca gry.
  // Roślina pamięta kolejność swoich trójkątów, więc jej się nie przestawia.
  if (s.constructor === Shape) Object.assign(s, {position: b.position, normal: b.normal, color: b.color, fx: b.fx})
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

/** Praca, którą można przerwać na `yield` i dokończyć w następnej klatce */
export type NaRaty<T> = Generator<void, T, void>

/** Cała praca od ręki, tam gdzie nikt nie patrzy na klatki */
export function odRazu<T>(praca: NaRaty<T>): T {
  for (;;) {
    const krok = praca.next()
    if (krok.done) return krok.value
  }
}

/** Tyle wierzchołków skleja się między przerwami: poniżej milisekundy */
export const PORCJA = 16_000

/** Ćwiartka kawałka mapy: tyle leży w jednej siatce, żeby karta pomijała to, czego nie ma w kadrze */
export const PIECE = 16

/**
 * Skleja setki modeli w jedną siatkę. Najpierw zbiera listę, potem wypełnia tablice o znanej wielkości:
 * las z jednego kawałka mapy to ponad sto tysięcy wierzchołków i zwykłe dopisywanie trwałoby zauważalną chwilę.
 */
export class Batch {
  readonly #items: Item[] = []

  /** Każda kopia sama dostaje własną odmianę: drzewa żółkną o różnym czasie, a okna gasną w innej kolejności */
  add(shape: Shape, x: number, y: number, z: number, turn = 0, scale = 1, tint = 1): void {
    const b = bake(shape)
    if (!b.fx.length) return
    const vary = hash(Math.round(x * 8), Math.round(z * 8), 41) & 31
    this.#items.push({shape: b, x, y, z, cos: Math.cos(turn), sin: Math.sin(turn), scale, tint, vary})
  }

  /** Wszystko w jednej siatce */
  build(): BufferGeometry | null {
    return this.#items.length ? odRazu(merge(this.#items)) : null
  }

  /** Osobna siatka na każdą ćwiartkę kawałka mapy */
  pieces(): BufferGeometry[] {
    return odRazu(this.naRaty())
  }

  /** To samo co `pieces`, z przerwami */
  *naRaty(): NaRaty<BufferGeometry[]> {
    const groups = new Map<string, Item[]>()
    for (const item of this.#items) {
      const key = `${Math.floor(item.x / PIECE)},${Math.floor(item.z / PIECE)}`
      const group = groups.get(key)
      if (group) group.push(item)
      else groups.set(key, [item])
    }
    const out: BufferGeometry[] = []
    for (const group of groups.values()) out.push(yield* merge(group))
    return out
  }
}

function* merge(items: readonly Item[]): NaRaty<BufferGeometry> {
  const count = [0, 0, 0, 0, 0]
  for (const {shape} of items) for (let g = 0; g < 5; g++) count[g]! += shape.cuts[g + 1]! - shape.cuts[g]!
  const cuts = [0]
  for (const n of count) cuts.push(cuts.at(-1)! + n)
  const next = cuts.slice(0, 5)
  const n = cuts[5]!
  const position = new Float32Array(n * 3)
  const normal = new Int8Array(n * 3)
  const color = new Uint8Array(n * 3)
  const fx = new Uint8Array(n * 4)
  let porcja = 0
  for (const {shape, x, y, z, cos, sin, scale, tint, vary} of items) {
    if ((porcja += shape.cuts[5]!) > PORCJA) {
      porcja = 0
      yield
    }
    const {position: p, normal: m, color: c, fx: f} = shape
    for (let g = 0; g < 5; g++) {
      const from = shape.cuts[g]!
      const to = shape.cuts[g + 1]!
      if (from === to) continue
      const start = next[g]!
      next[g] = start + to - from
      fx.set(f.subarray(from * 4, to * 4), start * 4)
      for (let i = start * 4; i < (start + to - from) * 4; i += 4) {
        const code = fx[i + 3]!
        const kind = code >> 5
        const window = fx[i]! > 0 && fx[i]! < 128
        if (window || kind === 1 || kind === 5) fx[i + 3] = (code & 0xe0) | ((code + vary) & 31)
      }
      let at = start * 3
      for (let i = from * 3; i < to * 3; i += 3, at += 3) {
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
  }
  const g = new BufferGeometry()
  g.setAttribute('position', new BufferAttribute(position, 3))
  g.setAttribute('normal', new BufferAttribute(normal, 3, true))
  g.setAttribute('color', new BufferAttribute(color, 3, true))
  g.setAttribute('fx', new BufferAttribute(fx, 4, true))
  yield
  g.computeBoundingBox()
  yield
  g.computeBoundingSphere()
  g.userData.cuts = cuts
  return g
}

/** Ile wierzchołków zostaje, gdy pominąć klasy, w których nawet największy trójkąt jest mniejszy niż `least` */
function upTo(cuts: readonly number[], least: number): number {
  let g = 5
  while (g > 1 && GRAINS[g - 2]! < least) g--
  return cuts[g]!
}

/** Nieruchoma siatka mapy: z daleka gubi drobiazgi, a po wysłaniu do karty nie zajmuje pamięci komputera */
export function settle(mesh: Mesh): Mesh {
  const g = mesh.geometry
  const cuts = g.userData.cuts as number[] | undefined
  mesh.matrixAutoUpdate = false
  if (cuts) {
    const {center, radius} = g.boundingSphere!
    mesh.onBeforeRender = (_r, _s, camera) => {
      const far = Math.max(0, center.distanceTo((camera as PerspectiveCamera).position) - radius)
      g.setDrawRange(0, upTo(cuts, far * grain.view))
    }
    mesh.onBeforeShadow = (_r, _s, _c, shadow) => {
      const {left, right} = shadow as OrthographicCamera
      g.setDrawRange(0, upTo(cuts, (right - left) * grain.shadow))
    }
  }
  if (!g.boundingBox) g.computeBoundingBox()
  for (const name of Object.keys(g.attributes)) (g.getAttribute(name) as BufferAttribute).onUpload(forget)
  return mesh
}

function forget(this: BufferAttribute): void {
  ;(this as {array: unknown}).array = null
}

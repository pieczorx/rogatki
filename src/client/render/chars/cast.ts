import {
  type BufferGeometry,
  Color,
  DataTexture,
  EqualDepth,
  FloatType,
  GreaterDepth,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  Mesh,
  MeshDepthMaterial,
  MeshStandardMaterial,
  NearestFilter,
  type Material,
  type Object3D,
  RGBAFormat,
  ShaderMaterial
} from 'three'
import {dress} from '../kit.ts'
import {zapowiedz} from '../shadery.ts'
import {BONES} from './bones.ts'
import {Paczka} from './paczka.ts'

/** Gotowa bryła z kośćmi: jeden wygląd postaci, pojazd albo rekwizyt */
export interface Model {
  geometry: BufferGeometry
  triangles: number
}

/** Tyle liczb zajmuje jedna postać: każda kość ma trzy wiersze macierzy */
export const STRIDE = BONES * 12
const WIDTH = BONES * 3

const SKIN_HEAD = /* glsl */ `
attribute vec4 bone;
#ifdef USE_BATCHING
float row;
#else
attribute float row;
#endif
uniform highp sampler2D uBones;
mat4 boneAt(float i) {
  int x = int(i + 0.5) * 3;
  int y = int(row + 0.5);
  vec4 a = texelFetch(uBones, ivec2(x, y), 0);
  vec4 b = texelFetch(uBones, ivec2(x + 1, y), 0);
  vec4 c = texelFetch(uBones, ivec2(x + 2, y), 0);
  return mat4(a.x, b.x, c.x, 0.0, a.y, b.y, c.y, 0.0, a.z, b.z, c.z, 0.0, a.w, b.w, c.w, 1.0);
}
`
const SKIN_BASE = /* glsl */ `
#ifdef USE_BATCHING
row = getIndirectIndex(gl_DrawID);
#endif
mat4 boneHere = boneAt(bone.x);
if (bone.z > 0.5) boneHere = boneHere * (1.0 - bone.z / 255.0) + boneAt(bone.y) * (bone.z / 255.0);
`

const inject = (source: string): string =>
  source
    .replace('#include <common>', `#include <common>\n${SKIN_HEAD}`)
    // Paczka nie ma macierzy na sztukę: całe ustawienie siedzi w kościach
    .replace('#include <batching_vertex>', '#ifdef USE_BATCHING\nmat4 batchingMatrix = mat4(1.0);\n#endif')
    .replace('#include <skinbase_vertex>', SKIN_BASE)
    .replace('#include <skinnormal_vertex>', 'objectNormal = normalize(mat3(boneHere) * objectNormal + vec3(0.0, 1e-5, 0.0));')
    .replace('#include <skinning_vertex>', 'transformed = (boneHere * vec4(transformed, 1.0)).xyz;')

/**
 * Sylwetka za ścianą. Głębokość liczymy tak, jakby postać stała trochę bliżej (`uAhead`): wtedy zasłania ją dom,
 * ale nie jej własna ręka. Pierwszy przebieg zapisuje głębokość, a drugi maluje dokładnie raz na piksel,
 * bo inaczej ręka na tle brzucha byłaby ciemniejsza od reszty.
 */
const TRACE_VERTEX = /* glsl */ `
uniform float uAhead;
${SKIN_HEAD}
void main() {
  ${SKIN_BASE}
  vec4 seen = modelViewMatrix * vec4((boneHere * vec4(position, 1.0)).xyz, 1.0);
  gl_Position = projectionMatrix * seen;
  vec4 closer = projectionMatrix * (seen + vec4(0.0, 0.0, uAhead, 0.0));
  gl_Position.z = closer.z / closer.w * gl_Position.w;
}
`
const TRACE_FRAGMENT = /* glsl */ `
uniform vec3 tone;
void main() {
  gl_FragColor = vec4(tone, 0.72);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`

/** O tyle pól bliżej musi być to, co zasłania: przy domu, i w stosie, w którym postać stoi po szyję */
const AHEAD = {wall: 0.55, heap: 0.14}

/** Zapamiętany występ: bryła i jej kości, do powtórzenia bez liczenia pozy */
export interface Block {
  model: Model
  shade: Model
  bones: Float32Array
}

interface Troupe {
  mesh: Mesh<InstancedBufferGeometry>
  rows: InstancedBufferAttribute
  count: number
  /** Sekundy bez występu; po dłuższej przerwie bryła znika z pamięci karty */
  idle: number
}

/** Miejsce bryły w paczce i kiedy ostatnio ktoś w niej wystąpił */
interface Slot {
  pack: Paczka
  start: number
  count: number
  seen: number
}

/** Tyle sekund bryła czeka w pamięci karty, aż ktoś znów w niej wystąpi */
const REST = 12
/** Pierwsza paczka jest mała, bo lustro w szafie rysuje jedną osobę; kolejne rosną do sześciu megabajtów */
const PACK = 32_768

/**
 * Teatr: rysuje dowolnie wiele postaci w dowolnych pozach. Kości wszystkich leżą w jednej teksturze, a bryły w kilku
 * wspólnych siatkach, więc stu ludzi to kilka rysowań, wszystko jedno, czy ubrali się tak samo, czy każdy inaczej.
 */
export class Cast {
  readonly #scene: Object3D
  readonly #slots = new Map<Model, Slot>()
  #packs: Paczka[] = []
  #clock = 0
  #swept = 0
  readonly #ghosts = new Map<Model, Troupe>()
  readonly #masks = new Map<Model, Troupe>()
  readonly #traces = new Map<Model, Troupe>()
  readonly #all = [this.#ghosts, this.#masks, this.#traces]
  readonly #material: MeshStandardMaterial
  readonly #depth: MeshDepthMaterial
  readonly #ghost: MeshStandardMaterial
  readonly #mask: ShaderMaterial
  readonly #trace: ShaderMaterial
  readonly #bones: {value: DataTexture}
  readonly #ahead = {value: AHEAD.wall}
  readonly #shadows: boolean
  /** Ile kopii w klatce może rzucać cień: na słabej karcie druga porcja trójkątów na każdą osobę to za dużo */
  shades = Infinity
  #shaded = 0
  /** Od teraz kopie wchodzą na scenę bez cienia, np. dalekie */
  dim = false
  #rows = 0
  #capacity = 64
  /** Macierze kości wszystkich postaci w tej klatce; aktor wpisuje się od miejsca, które dał mu `put` */
  data: Float32Array

  constructor(scene: Object3D, shadows = true) {
    this.#scene = scene
    this.#shadows = shadows
    this.data = new Float32Array(this.#capacity * STRIDE)
    this.#bones = {value: this.#texture()}
    const make = (): MeshStandardMaterial => {
      const m = dress(new MeshStandardMaterial({vertexColors: true, roughness: 0.88, metalness: 0}))
      const before = m.onBeforeCompile
      m.onBeforeCompile = (shader, renderer) => {
        shader.uniforms.uBones = this.#bones
        shader.vertexShader = inject(shader.vertexShader)
        before.call(m, shader, renderer)
      }
      m.customProgramCacheKey = () => 'swiat3d-postac'
      return m
    }
    this.#material = make()
    // Własna postać w widoku z oczu: nie widać jej, ale rzuca cień
    this.#ghost = make()
    this.#ghost.colorWrite = false
    this.#ghost.depthWrite = false
    this.#depth = new MeshDepthMaterial()
    this.#depth.onBeforeCompile = shader => {
      shader.uniforms.uBones = this.#bones
      shader.vertexShader = inject(shader.vertexShader)
    }
    this.#depth.customProgramCacheKey = () => 'cien-postaci'
    zapowiedz('postac', this.#material, 'paczka', this.#depth)
    const trace = (paint: boolean): ShaderMaterial =>
      new ShaderMaterial({
        uniforms: {uBones: this.#bones, uAhead: this.#ahead, tone: {value: new Color('#ffcf33').multiplyScalar(1.1)}},
        vertexShader: TRACE_VERTEX,
        fragmentShader: TRACE_FRAGMENT,
        transparent: true,
        colorWrite: paint,
        depthWrite: !paint,
        depthFunc: paint ? EqualDepth : GreaterDepth
      })
    this.#mask = trace(false)
    this.#trace = trace(true)
    zapowiedz('sylwetka', this.#mask)
  }

  #texture(): DataTexture {
    const t = new DataTexture(this.data, WIDTH, this.#capacity, RGBAFormat, FloatType)
    t.minFilter = t.magFilter = NearestFilter
    t.generateMipmaps = false
    t.needsUpdate = true
    return t
  }

  #resize(capacity: number): void {
    const old = this.data
    this.#capacity = capacity
    this.data = new Float32Array(capacity * STRIDE)
    this.data.set(old.subarray(0, Math.min(old.length, this.data.length)))
    this.#bones.value.dispose()
    this.#bones.value = this.#texture()
  }

  begin(): void {
    // Tekstura kurczy się z zapasem, żeby nie skakała tam i z powrotem przy każdej osobie
    if (this.#capacity > 64 && this.#rows < this.#capacity * 0.4) this.#resize(this.#capacity / 2)
    this.#rows = 0
    this.#shaded = 0
    this.dim = false
    for (const all of this.#all) for (const t of all.values()) t.count = 0
    // Tylko tu listy rysowania są puste, więc bryły mogą zmieniać miejsce
    if (this.#clock - this.#swept > 2) this.#sweep()
    for (const pack of this.#packs) pack.begin()
  }

  #troupe(model: Model, all: Map<Model, Troupe>, material: Material): Troupe {
    let t = all.get(model)
    if (!t) {
      const geometry = new InstancedBufferGeometry()
      for (const [name, a] of Object.entries(model.geometry.attributes)) geometry.setAttribute(name, a)
      const mesh = new Mesh(geometry, material)
      const lit = material instanceof MeshStandardMaterial
      mesh.frustumCulled = false
      mesh.castShadow = this.#shadows && lit
      mesh.customDepthMaterial = this.#depth
      // Sylwetka dopiero na gotowym świecie, najpierw głębokość, potem kolor
      if (!lit) mesh.renderOrder = material === this.#mask ? 90 : 91
      this.#scene.add(mesh)
      const made: Troupe = {mesh, rows: null as never, count: 0, idle: 0}
      this.#room(made, 1)
      all.set(model, made)
      t = made
    }
    return t
  }
  #room(t: Troupe, capacity: number): void {
    const rows = new InstancedBufferAttribute(new Float32Array(capacity), 1)
    if (t.rows) (rows.array as Float32Array).set(t.rows.array as Float32Array)
    t.rows = rows
    t.mesh.geometry.setAttribute('row', rows)
    // Three.js zapamiętuje pojemność z pierwszego rysowania i bez tego widać by było jedną osobę z każdego wyglądu
    ;(t.mesh.geometry as {_maxInstanceCount?: number})._maxInstanceCount = undefined
  }

  #slot(model: Model): Slot {
    let slot = this.#slots.get(model)
    if (!slot) {
      const {count} = model.geometry.getAttribute('position')
      let pack: Paczka | undefined
      let start = -1
      for (const p of this.#packs) {
        start = p.take(model)
        if (start < 0) continue
        pack = p
        break
      }
      if (!pack) {
        pack = new Paczka(Math.max(count, PACK * 2 ** Math.min(3, this.#packs.length)), model, this.#material, this.#depth)
        this.#packs.push(pack)
        this.#scene.add(pack)
        start = pack.take(model)
      }
      this.#slots.set(model, (slot = {pack, start, count, seen: 0}))
    }
    slot.seen = this.#clock
    return slot
  }

  /**
   * Dodaje jedną kopię bryły i zwraca miejsce w `data`, w które trzeba wpisać jej kości.
   * Cień może rzucać prostsza bryła o tych samych kościach.
   */
  put(model: Model, ghost = false, shade = model): number {
    if (this.#rows >= this.#capacity) this.#resize(this.#capacity * 2)
    if (ghost) {
      const t = this.#troupe(model, this.#ghosts, this.#ghost)
      if (t.count >= t.rows.count) this.#room(t, t.rows.count * 2)
      t.rows.setX(t.count++, this.#rows)
    } else {
      const {pack, start, count} = this.#slot(model)
      pack.obraz.add(start, count, this.#rows)
      if (this.#shadows && !this.dim && this.#shaded < this.shades) {
        const s = this.#slot(shade)
        s.pack.cien.add(s.start, s.count, this.#rows)
        this.#shaded++
      }
    }
    if (this.#tape) this.#taped.push([model, shade])
    return this.#rows++ * STRIDE
  }

  /** Czy ten, kogo sylwetka prześwituje, stoi w środku stosu drewna, węgla albo snopów */
  set heap(inside: boolean) {
    this.#ahead.value = inside ? AHEAD.heap : AHEAD.wall
  }

  /** Prześwitująca przez ściany sylwetka kopii, której `put` dał miejsce `at` */
  trace(model: Model, at: number): void {
    for (const t of [this.#troupe(model, this.#masks, this.#mask), this.#troupe(model, this.#traces, this.#trace)]) {
      if (t.count >= t.rows.count) this.#room(t, t.rows.count * 2)
      t.rows.setX(t.count++, at / STRIDE)
    }
  }

  // --- Powtórki ---

  #tape: Block[] | null = null
  #from = 0
  readonly #taped: (readonly [model: Model, shade: Model])[] = []

  /** Od tej chwili każde `put` trafia też na taśmę, aż do `stop` */
  record(tape: Block[]): void {
    this.#tape = tape
    this.#from = this.#rows
    this.#taped.length = 0
  }

  stop(): void {
    const tape = this.#tape
    if (!tape) return
    this.#tape = null
    tape.length = this.#taped.length
    this.#taped.forEach(([model, shade], i) => {
      const at = (this.#from + i) * STRIDE
      const block = (tape[i] ??= {model, shade, bones: new Float32Array(STRIDE)})
      block.model = model
      block.shade = shade
      block.bones.set(this.data.subarray(at, at + STRIDE))
    })
  }

  replay(tape: readonly Block[]): void {
    for (const {model, shade, bones} of tape) {
      // Najpierw miejsce, bo `put` może podmienić całą tablicę na większą
      const at = this.put(model, false, shade)
      this.data.set(bones, at)
    }
  }

  /** Ile postaci i rzeczy weszło na scenę w tej klatce */
  get size(): number {
    return this.#rows
  }

  end(dt: number): void {
    for (const all of this.#all) {
      for (const [model, t] of all) {
        t.mesh.visible = t.count > 0
        t.mesh.geometry.instanceCount = t.count
        if (t.count) {
          t.rows.needsUpdate = true
          t.idle = 0
        } else if ((t.idle += dt) > REST) {
          this.#scene.remove(t.mesh)
          t.mesh.geometry.dispose()
          all.delete(model)
        }
      }
    }
    for (const pack of this.#packs) pack.end()
    this.#clock += dt
    if (this.#rows) this.#bones.value.needsUpdate = true
  }

  /** Kto się przebrał albo wyszedł, ten zwalnia miejsce następnym */
  #sweep(): void {
    this.#swept = this.#clock
    for (const [model, {pack, start, count, seen}] of this.#slots) {
      if (this.#clock - seen < REST) continue
      pack.give(start, count)
      this.#slots.delete(model)
    }
    // Po wymianie strojów zostają same dziury: prawie pusta paczka oddaje resztę innym i znika
    const poor = this.#packs.length > 1 ? this.#packs.reduce((a, b) => (b.filled < a.filled ? b : a)) : null
    if (poor && poor.filled < 0.3)
      for (const [model, slot] of this.#slots) {
        if (slot.pack !== poor) continue
        for (const pack of this.#packs) {
          const start = pack === poor ? -1 : pack.take(model)
          if (start < 0) continue
          poor.give(slot.start, slot.count)
          Object.assign(slot, {pack, start})
          break
        }
      }
    this.#packs = this.#packs.filter(pack => {
      if (pack.filled) return true
      this.#scene.remove(pack)
      pack.dispose()
      return false
    })
  }

  /** Ile siatek i ile różnych brył trzyma teraz karta; do testów i pomiarów */
  get held(): {packs: number; models: number} {
    return {packs: this.#packs.length, models: this.#slots.size}
  }

  dispose(): void {
    for (const all of this.#all) {
      for (const t of all.values()) {
        this.#scene.remove(t.mesh)
        t.mesh.geometry.dispose()
      }
      all.clear()
    }
    for (const pack of this.#packs) {
      this.#scene.remove(pack)
      pack.dispose()
    }
    this.#packs = []
    this.#slots.clear()
    this.#bones.value.dispose()
    this.#material.dispose()
    this.#ghost.dispose()
    this.#mask.dispose()
    this.#trace.dispose()
    this.#depth.dispose()
  }
}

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
import {BONES} from './bones.ts'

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
attribute float row;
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
mat4 boneHere = boneAt(bone.x);
if (bone.z > 0.5) boneHere = boneHere * (1.0 - bone.z / 255.0) + boneAt(bone.y) * (bone.z / 255.0);
`

const inject = (source: string): string =>
  source
    .replace('#include <common>', `#include <common>\n${SKIN_HEAD}`)
    .replace('#include <skinbase_vertex>', SKIN_BASE)
    .replace('#include <skinnormal_vertex>', 'objectNormal = normalize(mat3(boneHere) * objectNormal + vec3(0.0, 1e-5, 0.0));')
    .replace('#include <skinning_vertex>', 'transformed = (boneHere * vec4(transformed, 1.0)).xyz;')

/**
 * Sylwetka za ścianą. Głębokość liczymy tak, jakby postać stała pół pola bliżej: wtedy zasłania ją dom,
 * ale nie jej własna ręka. Pierwszy przebieg zapisuje głębokość, a drugi maluje dokładnie raz na piksel,
 * bo inaczej ręka na tle brzucha byłaby ciemniejsza od reszty.
 */
const TRACE_VERTEX = /* glsl */ `
${SKIN_HEAD}
void main() {
  ${SKIN_BASE}
  vec4 seen = modelViewMatrix * vec4((boneHere * vec4(position, 1.0)).xyz, 1.0);
  gl_Position = projectionMatrix * seen;
  vec4 closer = projectionMatrix * (seen + vec4(0.0, 0.0, 0.55, 0.0));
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

/** Zapamiętany występ: bryła i jej kości, do powtórzenia bez liczenia pozy */
export interface Block {
  model: Model
  bones: Float32Array
}

interface Troupe {
  mesh: Mesh<InstancedBufferGeometry>
  rows: InstancedBufferAttribute
  count: number
  /** Tyle pierwszych kopii rzuca cień */
  shaded: number
  /** Sekundy bez występu; po dłuższej przerwie bryła znika z pamięci karty */
  idle: number
}

/**
 * Teatr: rysuje dowolnie wiele postaci w dowolnych pozach. Kości wszystkich leżą w jednej teksturze,
 * a każda kopia bryły wie tylko, z którego wiersza czytać, więc stu ludzi o tym samym wyglądzie to jedno rysowanie.
 */
export class Cast {
  readonly #scene: Object3D
  readonly #troupes = new Map<Model, Troupe>()
  readonly #ghosts = new Map<Model, Troupe>()
  readonly #masks = new Map<Model, Troupe>()
  readonly #traces = new Map<Model, Troupe>()
  readonly #all = [this.#troupes, this.#ghosts, this.#masks, this.#traces]
  readonly #material: MeshStandardMaterial
  readonly #depth: MeshDepthMaterial
  readonly #ghost: MeshStandardMaterial
  readonly #mask: ShaderMaterial
  readonly #trace: ShaderMaterial
  readonly #bones: {value: DataTexture}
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
    const trace = (paint: boolean): ShaderMaterial =>
      new ShaderMaterial({
        uniforms: {uBones: this.#bones, tone: {value: new Color('#ffcf33').multiplyScalar(1.1)}},
        vertexShader: TRACE_VERTEX,
        fragmentShader: TRACE_FRAGMENT,
        transparent: true,
        colorWrite: paint,
        depthWrite: !paint,
        depthFunc: paint ? EqualDepth : GreaterDepth
      })
    this.#mask = trace(false)
    this.#trace = trace(true)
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
    for (const all of this.#all) for (const t of all.values()) t.count = t.shaded = 0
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
      mesh.receiveShadow = material === this.#material
      mesh.customDepthMaterial = this.#depth
      // Sylwetka dopiero na gotowym świecie, najpierw głębokość, potem kolor
      if (!lit) mesh.renderOrder = material === this.#mask ? 90 : 91
      this.#scene.add(mesh)
      const made: Troupe = {mesh, rows: null as never, count: 0, shaded: 0, idle: 0}
      mesh.onBeforeShadow = () => void (geometry.instanceCount = made.shaded)
      mesh.onAfterShadow = () => void (geometry.instanceCount = made.count)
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

  /** Dodaje jedną kopię bryły i zwraca miejsce w `data`, w które trzeba wpisać jej kości */
  put(model: Model, ghost = false): number {
    if (this.#rows >= this.#capacity) this.#resize(this.#capacity * 2)
    const t = ghost ? this.#troupe(model, this.#ghosts, this.#ghost) : this.#troupe(model, this.#troupes, this.#material)
    if (t.count >= t.rows.count) this.#room(t, t.rows.count * 2)
    if (!this.dim && this.#shaded < this.shades) {
      // Kopie z cieniem stoją w szeregu pierwsze, bo mapa cieni rysuje tylko początek
      t.rows.setX(t.count++, t.rows.getX(t.shaded))
      t.rows.setX(t.shaded++, this.#rows)
      this.#shaded++
    } else t.rows.setX(t.count++, this.#rows)
    if (this.#tape) this.#taped.push(model)
    return this.#rows++ * STRIDE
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
  readonly #taped: Model[] = []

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
    this.#taped.forEach((model, i) => {
      const at = (this.#from + i) * STRIDE
      const block = (tape[i] ??= {model, bones: new Float32Array(STRIDE)})
      block.model = model
      block.bones.set(this.data.subarray(at, at + STRIDE))
    })
  }

  replay(tape: readonly Block[]): void {
    for (const {model, bones} of tape) {
      // Najpierw miejsce, bo `put` może podmienić całą tablicę na większą
      const at = this.put(model)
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
        } else if ((t.idle += dt) > 30) {
          this.#scene.remove(t.mesh)
          t.mesh.geometry.dispose()
          all.delete(model)
        }
      }
    }
    if (this.#rows) this.#bones.value.needsUpdate = true
  }

  dispose(): void {
    for (const all of this.#all) {
      for (const t of all.values()) {
        this.#scene.remove(t.mesh)
        t.mesh.geometry.dispose()
      }
      all.clear()
    }
    this.#bones.value.dispose()
    this.#material.dispose()
    this.#ghost.dispose()
    this.#mask.dispose()
    this.#trace.dispose()
    this.#depth.dispose()
  }
}

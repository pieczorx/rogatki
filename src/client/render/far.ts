import {BufferAttribute, BufferGeometry, Mesh, MeshStandardMaterial, type Scene, Vector4} from 'three'
import {BIOME_IDS} from '../../shared/biomy.ts'
import {CHUNK, chunkKey, chunkOf, clamp, inChunks, smooth} from '../../shared/geo.ts'
import {hash, noise2} from '../../shared/random.ts'
import {isRock, isWater, Terrain} from '../../shared/worldgen.ts'
import {world} from '../world.ts'
import type {Frame} from './diorama.ts'
import {dress, rgb} from './kit.ts'
import {blendAt, PAINTS, type Tone} from './paleta.ts'
import {zapowiedz} from './shadery.ts'
import {WATER_LEVEL} from './water.ts'

/** Bok płata w polach; trzy kawałki mapy */
const PATCH = CHUNK * 3
/** Co ile pól jest wierzchołek. Rzadziej góry gubią szczyty, gęściej liczenie trwa za długo. */
const STEP = 4
const N = PATCH / STEP
/** Dalej i tak wszystko znika we mgle */
const SIGHT = 290

type Pair = readonly [Tone, Tone]
const SHEEN: Partial<Record<Terrain, Pair>> = {
  [Terrain.OCEAN]: [rgb('#3f7f9c'), rgb('#4a8ba6')],
  [Terrain.SEA]: [rgb('#4f97ae'), rgb('#5aa3b8')],
  [Terrain.RIVER]: [rgb('#5a9bb0'), rgb('#66a6b8')],
  [Terrain.LAKE]: [rgb('#4c8ea6'), rgb('#5698ae')]
}
const CORN: Pair = [rgb('#c2a552'), rgb('#a98d55')]
const BLOSSOM: Pair = [rgb('#8f73d1'), rgb('#7a5cc0')]
const LAVENDER = BIOME_IDS.indexOf('lawenda')

/** Dwa odcienie, w których z daleka widać pole tej krainy */
function toneOf(kind: Terrain, biome: number): Pair {
  const p = PAINTS[biome]!
  if (isWater(kind)) return SHEEN[kind]!
  if (isRock(kind)) return [p.rock[0]!, p.rock[1]!]
  if (kind === Terrain.FOREST) return p.trees
  if (kind === Terrain.FIELD) return biome === LAVENDER ? BLOSSOM : CORN
  const [a, b] = p.land[kind]
  return [a, b]
}
const SNOW: Tone = rgb('#f1f4f9')
const MIST: readonly Tone[] = [rgb('#f4f7fb'), rgb('#e6edf5'), rgb('#dbe5ef')]

const rolling = noise2(8123)
/** Morze chmur nad nieodkrytymi krainami: wystają z niego tylko góry */
const deck = (x: number, y: number): number => 2.5 + rolling(x / 19, y / 19) * 1.5 + rolling(x / 7, y / 7) * 0.7

interface Patch {
  mesh: Mesh | null
  /** Ile kawałków było odkrytych, gdy powstawał */
  known: number
}

/** Daleki krajobraz poza wczytaną okolicą: góry i wybrzeża na horyzoncie, liczone z samego ziarna świata */
export class Far {
  readonly #scene: Scene
  readonly #material: MeshStandardMaterial
  /** Prostokąt wczytanej okolicy (x0, z0, x1, z1): tam rysuje prawdziwy teren, więc płat robi miejsce */
  readonly #hole = {value: new Vector4()}
  readonly #patches = new Map<number, Patch>()
  #seed = 0

  constructor(scene: Scene) {
    this.#scene = scene
    const material = dress(new MeshStandardMaterial({vertexColors: true, roughness: 0.95}))
    const dressed = material.onBeforeCompile
    material.onBeforeCompile = (shader, renderer) => {
      dressed.call(material, shader, renderer)
      shader.uniforms.uHole = this.#hole
      shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec4 uHole;').replace(
        '#include <clipping_planes_fragment>',
        `#include <clipping_planes_fragment>
          if (vSpot.x > uHole.x && vSpot.z > uHole.y && vSpot.x < uHole.z && vSpot.z < uHole.w) discard;`
      )
    }
    material.customProgramCacheKey = () => 'dal3d'
    zapowiedz('dal', material)
    this.#material = material
  }

  #known(px: number, py: number): number {
    let n = 0
    for (let y = 0; y < 3; y++) for (let x = 0; x < 3; x++) if (world.explored.has(chunkKey(px * 3 + x, py * 3 + y))) n++
    return n
  }

  #build(px: number, py: number): Mesh {
    const x0 = px * PATCH
    const y0 = py * PATCH
    const side = N + 1
    const xs = new Float32Array(side * side)
    const zs = new Float32Array(side * side)
    const high = new Float32Array(side * side)
    const kinds = new Uint8Array(side * side)
    const biomes = new Uint8Array(side * side)
    const mist = new Uint8Array(side * side)
    for (let j = 0; j < side; j++) {
      for (let i = 0; i < side; i++) {
        const at = j * side + i
        const [gx, gy] = [px * N + i, py * N + j]
        const h = hash(gx, gy, 61)
        // Rozchwiane narożniki; sąsiedni płat liczy je tak samo, więc szwów nie widać
        const x = gx * STEP + ((h & 255) / 255 - 0.5) * STEP * 0.62
        const y = gy * STEP + (((h >>> 8) & 255) / 255 - 0.5) * STEP * 0.62
        const kind = world.gen.kind(Math.floor(x), Math.floor(y))
        let z = isWater(kind) ? WATER_LEVEL : Math.max(0, world.gen.height(x, y))
        // Las z daleka to ciemna, poszarpana kołdra
        if (kind === Terrain.FOREST) z += 0.55 + ((h >>> 16) & 255) / 300
        const known = world.explored.has(chunkKey(Math.floor(x / CHUNK), Math.floor(y / CHUNK)))
        const cloud = known ? -1 : deck(x, y)
        mist[at] = cloud > z ? 1 : 0
        xs[at] = x - x0
        zs[at] = y - y0
        high[at] = Math.max(z, cloud)
        kinds[at] = kind
        const m = blendAt(Math.floor(x), Math.floor(y))
        biomes[at] = ((h >>> 24) & 255) / 255 < m.t ? m.b : m.a
      }
    }
    const count = N * N * 6
    const position = new Float32Array(count * 3)
    const normal = new Int8Array(count * 3)
    const color = new Uint8Array(count * 3)
    const fx = new Uint8Array(count * 4)
    let v = 0
    const face = (a: number, b: number, c: number): void => {
      const [ux, uy, uz] = [xs[b]! - xs[a]!, high[b]! - high[a]!, zs[b]! - zs[a]!]
      const [wx, wy, wz] = [xs[c]! - xs[a]!, high[c]! - high[a]!, zs[c]! - zs[a]!]
      const [nx, ny, nz] = [uy * wz - uz * wy, uz * wx - ux * wz, ux * wy - uy * wx]
      const l = Math.hypot(nx, ny, nz) || 1
      const h = hash(Math.round((x0 + xs[a]!) * 8), Math.round((y0 + zs[a]!) * 8), 5)
      const top = (high[a]! + high[b]! + high[c]!) / 3
      let tone: Tone
      let code = 0
      let gloss = 0
      if (mist[a]! + mist[b]! + mist[c]! > 1) {
        tone = MIST[h % 3]!
        code = 6 * 32
      } else {
        // O barwie decyduje większość, a przy remisie najwyższy
        const kind = (kinds[a] === kinds[b] || kinds[a] === kinds[c] ? kinds[a]! : kinds[b] === kinds[c] ? kinds[b]! : kinds[a]!) as Terrain
        const biome = biomes[a]!
        const {seasonal, capped} = PAINTS[biome]!
        const pair = toneOf(isRock(kind) || top < 1.4 ? kind : Terrain.MOUNTAIN, biome)
        const k = (h & 255) / 255
        tone = [
          pair[0][0] + (pair[1][0] - pair[0][0]) * k,
          pair[0][1] + (pair[1][1] - pair[0][1]) * k,
          pair[0][2] + (pair[1][2] - pair[0][2]) * k
        ]
        if (isWater(kind)) {
          gloss = 90
          code = 6 * 32
        } else if (!seasonal) code = 6 * 32
        else if (kind === Terrain.GRASS || kind === Terrain.HILL) code = 2 * 32
        else if (kind === Terrain.FOREST) code = (h & 3 ? 1 : 3) * 32 + ((h >>> 8) & 31)
        else if (kind === Terrain.FIELD) code = 4 * 32
        const white = smooth(5.2, 6.8, top + k) * smooth(0.3, 0.5, ny / l)
        if (white > 0.5 && capped) tone = SNOW
        else if (isRock(kind) && top < 2.6 && ny / l > 0.75) {
          tone = toneOf(Terrain.HILL, biome)[1]
          code = seasonal ? 2 * 32 : 6 * 32
        }
      }
      for (const i of [a, b, c]) {
        position.set([xs[i]!, high[i]! - 0.04, zs[i]!], v * 3)
        normal.set([(nx / l) * 127, (ny / l) * 127, (nz / l) * 127], v * 3)
        color.set([tone[0] * 255, tone[1] * 255, tone[2] * 255], v * 3)
        fx.set([0, gloss, 0, code], v * 4)
        v++
      }
    }
    for (let j = 0; j < N; j++) {
      for (let i = 0; i < N; i++) {
        const a = j * side + i
        const [b, c, d] = [a + 1, a + side, a + side + 1]
        if (hash(px * N + i, py * N + j, 9) & 1) {
          face(a, c, b)
          face(b, c, d)
        } else {
          face(a, c, d)
          face(a, d, b)
        }
      }
    }
    const g = new BufferGeometry()
    g.setAttribute('position', new BufferAttribute(position, 3))
    g.setAttribute('normal', new BufferAttribute(normal, 3, true))
    g.setAttribute('color', new BufferAttribute(color, 3, true))
    g.setAttribute('fx', new BufferAttribute(fx, 4, true))
    g.computeBoundingSphere()
    const mesh = new Mesh(g, this.#material)
    mesh.position.set(x0, 0, y0)
    mesh.updateMatrix()
    mesh.matrixAutoUpdate = false
    return mesh
  }

  #clear(): void {
    for (const p of this.#patches.values()) {
      if (!p.mesh) continue
      p.mesh.geometry.dispose()
      this.#scene.remove(p.mesh)
    }
    this.#patches.clear()
  }

  update(f: Frame): void {
    const {stage} = f
    // Z góry horyzontu nie widać, chyba że kamera odjedzie dalej, niż sięga wczytana okolica
    const reach = stage.inside > 0 || stage.eyes ? SIGHT : stage.high && stage.distance > 44 ? 150 : 0
    if (!reach || !world.chunks.size) {
      for (const p of this.#patches.values()) if (p.mesh) p.mesh.visible = false
      return
    }
    if (this.#seed !== world.gen.seed) {
      this.#clear()
      this.#seed = world.gen.seed
    }
    let [x0, y0, x1, y1] = [Infinity, Infinity, -Infinity, -Infinity]
    for (const key of world.chunks.keys()) {
      const {x, y} = chunkOf(key)
      x0 = Math.min(x0, x)
      y0 = Math.min(y0, y)
      x1 = Math.max(x1, x + 1)
      y1 = Math.max(y1, y + 1)
    }
    this.#hole.value.set(x0 * CHUNK + 0.7, y0 * CHUNK + 0.7, x1 * CHUNK - 0.7, y1 * CHUNK - 0.7)

    // Jeden płat na klatkę, od najbliższego: liczenie trwa parę milisekund
    let best = Infinity
    let next: [number, number] | null = null
    const [mx, my] = [Math.floor(f.x / PATCH), Math.floor(f.y / PATCH)]
    const wide = Math.ceil(reach / PATCH)
    for (let py = my - wide; py <= my + wide; py++) {
      for (let px = mx - wide; px <= mx + wide; px++) {
        const [dx, dy] = [clamp(f.x, px * PATCH, (px + 1) * PATCH) - f.x, clamp(f.y, py * PATCH, (py + 1) * PATCH) - f.y]
        const away = Math.hypot(dx, dy)
        const key = chunkKey(px, py)
        const patch = this.#patches.get(key)
        // Płat w całości przykryty prawdziwym terenem nie jest potrzebny
        const covered = px * 3 >= x0 && py * 3 >= y0 && px * 3 + 3 <= x1 && py * 3 + 3 <= y1
        if (patch?.mesh) patch.mesh.visible = away <= reach && !covered
        if (away > reach || covered || !inChunks(px * 3, py * 3) || away >= best) continue
        if (patch && patch.known === this.#known(px, py)) continue
        best = away
        next = [px, py]
      }
    }
    if (next) {
      const key = chunkKey(...next)
      const old = this.#patches.get(key)?.mesh
      if (old) {
        old.geometry.dispose()
        this.#scene.remove(old)
      }
      const mesh = this.#build(...next)
      this.#scene.add(mesh)
      this.#patches.set(key, {mesh, known: this.#known(...next)})
    }
    if (this.#patches.size < 90) return
    for (const [key, p] of this.#patches) {
      const {x, y} = chunkOf(key)
      if (Math.hypot(x - mx, y - my) <= wide + 2) continue
      p.mesh?.geometry.dispose()
      if (p.mesh) this.#scene.remove(p.mesh)
      this.#patches.delete(key)
    }
  }
}

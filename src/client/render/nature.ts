import {BufferAttribute, BufferGeometry, Mesh, MeshDepthMaterial, MeshStandardMaterial, RGBADepthPacking} from 'three'
import {carAt, przyJezdni, rogZajety} from '../../shared/drogi.ts'
import {CHUNK, DIRS, DX, DY, SIDES, tileKey} from '../../shared/geo.ts'
import type {Pien} from '../../shared/pnie.ts'
import {type Pier, pierOn, pierStands} from '../../shared/pomosty.ts'
import {hash, noise2} from '../../shared/random.ts'
import {isRock, isWater, Terrain} from '../../shared/worldgen.ts'
import {szlaki} from '../szlaki.ts'
import {type ClientChunk, world} from '../world.ts'
import {Batch, type NaRaty} from './batch.ts'
import {env} from './env.ts'
import {FLORA_OF, type Flora, growthShape, LINED, pickFrom} from './flora.ts'
import type {Built} from './ground.ts'
import {dress, type Shape} from './kit.ts'
import {przygasza} from './liscie.ts'
import {sightShape} from './models/cudanatury.ts'
import {
  boatShape,
  cragShape,
  cropShape,
  depositShape,
  lilyShape,
  midstreamShape,
  pierShape,
  Plant,
  reedShape,
  rockShape,
  screeShape,
  seabedShape,
  type TreeKind,
  treeShape
} from './models/nature.ts'
import {type PropKind, propShape} from './models/props.ts'
import {mingled} from './paleta.ts'
import {parcel} from './parcels.ts'
import {zapowiedz} from './shadery.ts'
import {GROUND_MATERIAL, refreshGround} from './terrain.ts'
import {depthAt, WATER_LEVEL} from './water.ts'
import type {Animal} from './wildlife.ts'

// --- Liście, które opadają, i zboże, które rośnie ---

/** `pull` to droga wierzchołka do środka jego kępy. Zimą liście kurczą się do gałęzi, a łan po żniwach do ścierniska. */
const SHRINK_HEAD = /* glsl */ `
attribute vec4 pull;
`
const SHRINK = /* glsl */ `
{
  float turn = fract(pull.w * 7.31 + 0.17);
  float drop = pull.w < -0.5 ? smoothstep(0.3, 0.9, uBare) : pull.w > 0.5
    ? 1.0 - mix(mix(mix(1.0, 0.4, uBloom), 0.3, uAutumn), 0.16, uBare)
    : smoothstep(turn * 0.35, turn * 0.35 + 0.65, uBare) * 0.8;
  transformed += pull.xyz * 1.6 * drop;
}
`

const PLANTS = dress(new MeshStandardMaterial({vertexColors: true, roughness: 0.92}))
const dressed = PLANTS.onBeforeCompile
PLANTS.onBeforeCompile = (shader, renderer) => {
  dressed.call(PLANTS, shader, renderer)
  shader.vertexShader = shader.vertexShader.replace('#include <common>', `#include <common>\n${SHRINK_HEAD}`).replace(
    '#include <begin_vertex>',
    // Kwitnący rzepak po żniwach jest zielony, a potem zostaje sama łodyga
    `#include <begin_vertex>
      ${SHRINK}
      if (pull.w > 0.5) vColor.rgb = mix(vColor.rgb, vec3(0.2, 0.3, 0.06) * (0.6 + dot(vColor.rgb, vec3(0.6))), max(uAutumn, uBare) * 0.8 * step(vColor.b * 2.0, vColor.g));`
  )
  przygasza(shader, true)
  // Śnieg kładzie się tylko na wierzchu łap świerka, żeby bór został zielony
  shader.vertexShader = shader.vertexShader.replace(
    /kind == 3\.0 \? smoothstep\([^)]*\) \* [\d.]+/,
    'kind == 3.0 ? smoothstep(0.24, 0.72, upNormal.y) * 0.8'
  )
  // Liść przepuszcza światło: spód korony świeci zielenią zamiast czernieć, co widać zwłaszcza z oczu
  shader.uniforms.uSunColor = env.sunColor
  shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uSunColor;').replace(
    '#include <emissivemap_fragment>',
    `#include <emissivemap_fragment>
      totalEmissiveRadiance += diffuseColor.rgb * uSunColor * vec3(1.05, 1.1, 0.5) * (0.1 + 0.34 * max(0.0, -vUp)) * (1.0 - uNight);`
  )
}
PLANTS.customProgramCacheKey = () => 'rosliny3d'

/** Ten sam ruch w cieniu, inaczej gołe drzewo rzucałoby cień pełnej korony */
const PLANTS_SHADOW = new MeshDepthMaterial({depthPacking: RGBADepthPacking})
PLANTS_SHADOW.onBeforeCompile = shader => {
  Object.assign(shader.uniforms, {uBloom: env.bloom, uAutumn: env.autumn, uBare: env.bare})
  shader.vertexShader = shader.vertexShader
    .replace('#include <common>', `#include <common>\nuniform float uBloom, uAutumn, uBare;\n${SHRINK_HEAD}`)
    .replace('#include <begin_vertex>', `#include <begin_vertex>\n${SHRINK}`)
}
zapowiedz('rosliny', PLANTS, 'sztuka', PLANTS_SHADOW)

interface Baked {
  position: Float32Array
  normal: Float32Array
  color: Float32Array
  fx: Uint8Array
  core: Float32Array
  /** 1 = gałązka, która wyrasta zimą */
  twig: Uint8Array
}
const baked = new WeakMap<Plant, Baked>()
const bake = (s: Plant): Baked => {
  let b = baked.get(s)
  if (!b) {
    b = {
      position: new Float32Array(s.position),
      normal: new Float32Array(s.normal),
      color: new Float32Array(s.color),
      fx: new Uint8Array(s.fx),
      core: new Float32Array(s.core),
      twig: new Uint8Array(s.vertices)
    }
    for (const [from, to] of s.twigs) b.twig.fill(1, from, to)
    // Kolejność jest ta sama, więc zwykłe tablice, trzy razy cięższe, mogą zniknąć
    Object.assign(s, {position: b.position, normal: b.normal, color: b.color, fx: b.fx, core: b.core})
    baked.set(s, b)
  }
  return b
}

interface Growth {
  plant: Plant
  x: number
  y: number
  z: number
  turn: number
  scale: number
  tint: number
}

/** Jak `Batch`, ale z drogą do środka kępy przy każdym wierzchołku */
class Grove {
  readonly #items: Growth[] = []
  #vertices = 0
  #crops = 0
  #twigs = 0

  add(plant: Plant, x: number, y: number, z: number, turn: number, scale: number, tint: number): void {
    this.#items.push({plant, x, y, z, turn, scale, tint})
    this.#vertices += plant.vertices
    if (plant.crop) this.#crops += plant.vertices
    for (const [from, to] of plant.twigs) this.#twigs += to - from
  }

  build(): Mesh | null {
    const n = this.#vertices
    if (!n) return null
    const position = new Float32Array(n * 3)
    const normal = new Int8Array(n * 3)
    const color = new Uint8Array(n * 3)
    const fx = new Uint8Array(n * 4)
    const pull = new Int16Array(n * 4)
    // Kolejność: uprawy, drzewa, gałązki. Dzięki niej jednym zakresem pomija się to, czego akurat nie widać.
    let crop = 0
    let tree = this.#crops
    let twig = n - this.#twigs
    for (const {plant, x, y, z, turn, scale, tint} of this.#items) {
      const b = bake(plant)
      const cos = Math.cos(turn)
      const sin = Math.sin(turn)
      const vary = hash(Math.round(x * 8), Math.round(z * 8), 41) & 31
      for (let i = 0; i < b.position.length; i += 3) {
        const v = plant.crop ? crop++ : b.twig[i / 3] ? twig++ : tree++
        const o = v * 3
        const q = v * 4
        const [px, py, pz] = [b.position[i]!, b.position[i + 1]!, b.position[i + 2]!]
        position[o] = x + (px * cos + pz * sin) * scale
        position[o + 1] = y + py * scale
        position[o + 2] = z + (pz * cos - px * sin) * scale
        const [nx, ny, nz] = [b.normal[i]!, b.normal[i + 1]!, b.normal[i + 2]!]
        normal[o] = (nx * cos + nz * sin) * 127
        normal[o + 1] = ny * 127
        normal[o + 2] = (nz * cos - nx * sin) * 127
        for (let c = 0; c < 3; c++) color[o + c] = Math.min(255, b.color[i + c]! * tint * 255)
        const f = (i / 3) * 4
        fx[q] = b.fx[f]!
        fx[q + 1] = b.fx[f + 1]!
        fx[q + 2] = b.fx[f + 2]!
        const code = b.fx[f + 3]!
        const kind = code >> 5
        fx[q + 3] = kind === 1 || kind === 5 ? (code & 0xe0) | ((code + vary) & 31) : code
        const k = (scale / 1.6) * 32767
        const [cx, cy, cz] = [b.core[i]! - px, b.core[i + 1]! - py, b.core[i + 2]! - pz]
        pull[q] = Math.max(-32767, Math.min(32767, (cx * cos + cz * sin) * k))
        pull[q + 1] = Math.max(-32767, Math.min(32767, cy * k))
        pull[q + 2] = Math.max(-32767, Math.min(32767, (cz * cos - cx * sin) * k))
        // Uprawa ma ponad pół, drzewo poniżej; reszta liczby to własna pora opadania liści
        pull[q + 3] = plant.crop ? 32767 : b.twig[i / 3] ? -32767 : (vary / 31) * 16000
      }
    }
    const g = new BufferGeometry()
    g.setAttribute('position', new BufferAttribute(position, 3))
    g.setAttribute('normal', new BufferAttribute(normal, 3, true))
    g.setAttribute('color', new BufferAttribute(color, 3, true))
    g.setAttribute('fx', new BufferAttribute(fx, 4, true))
    g.setAttribute('pull', new BufferAttribute(pull, 4, true))
    g.computeBoundingSphere()
    const mesh = new Mesh(g, PLANTS)
    mesh.customDepthMaterial = PLANTS_SHADOW
    mesh.castShadow = mesh.receiveShadow = true
    mesh.matrixAutoUpdate = false
    const [crops, leafy] = [this.#crops, n - this.#twigs]
    // Łan rzuca cień tylko na siebie, a gałązki latem są zwinięte do punktu: szkoda na nie karty
    const range = (from: number): void => g.setDrawRange(from, (env.bare.value > 0.28 ? n : leafy) - from)
    mesh.onBeforeRender = () => range(0)
    mesh.onBeforeShadow = () => range(crops)
    range(0)
    return mesh
  }
}

// --- Co gdzie rośnie ---

const free = (x: number, y: number): boolean =>
  !world.rail(x, y) &&
  !world.tram(x, y) &&
  !world.road(x, y) &&
  !world.blocked(x, y) &&
  !world.roofed(x, y) &&
  !world.tasma(x, y) &&
  world.spis.nad(x, y) === Infinity &&
  !rogZajety(world, x, y)
const around = (x: number, y: number, test: (x: number, y: number) => boolean): boolean => {
  for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if ((dx || dy) && test(x + dx, y + dy)) return true
  return false
}
const railed = (x: number, y: number): boolean => (world.rail(x, y) | world.tram(x, y)) !== 0

const groves = noise2(5231)
const kinds = noise2(733)

/** Gatunek w lesie zależy od miejsca, więc są bory, dąbrowy i brzeziny, a nie sałatka */
function forestTree(x: number, y: number, h: number): TreeKind {
  const k = kinds(x / 23, y / 23) + ((h & 255) / 255 - 0.5) * 0.5
  if (k > 0.32) return 'sosna'
  if (k > 0.04) return 'swierk'
  if (k > -0.1) return 'brzoza'
  return h % 6 === 0 ? 'brzoza' : h % 3 ? 'dab' : 'lipa'
}

/** Pola kawałka, na których stoi coś wyższego od człowieka. Kto stawia rzecz do oglądania, patrzy tu, czy jej nie zasłoni. */
export const wysokie = new Map<number, Uint8Array>()
const WYSOKO = 0.8
const wzrost = new WeakMap<Shape, number>()
function heightOf(s: Shape): number {
  let top = wzrost.get(s)
  if (top === undefined) {
    top = 0
    for (let i = 1; i < s.position.length; i += 3) top = Math.max(top, s.position[i]!)
    wzrost.set(s, top)
  }
  return top
}

const grubosci = new WeakMap<Shape, number>()
/** Promień pnia na wysokości zderzaka. Gałęzie świerka przy ziemi auto rozgarnia, więc gruby nie jest żaden. */
export function pienOf(s: Shape): number {
  let r = grubosci.get(s)
  if (r === undefined) {
    r = 0
    for (let i = 0; i < s.position.length; i += 3)
      if (s.position[i + 1]! < 0.2) r = Math.max(r, Math.hypot(s.position[i]!, s.position[i + 2]!))
    r = Math.min(0.11, Math.max(0.05, r))
    grubosci.set(s, r)
  }
  return r
}

/** Krowy, owce i kozy stoją w geometrii kawałka, ale do albumu też się liczą */
export const livestock = new Map<number, Animal[]>()

/** Drzewa, pola, skały, trzciny i drobiazgi kawałka. Liczone od nowa, gdy ktoś coś tu zbuduje. */
export function* natureLayer(c: ClientChunk): NaRaty<Built> {
  yield* refreshGround(c)
  const tame: Animal[] = []
  const tall = new Uint8Array(CHUNK * CHUNK)
  const pnie = new Map<number, Pien[]>()
  const batch = new Batch()
  const quarters = new Map<number, Grove>()
  const sunken = new Batch()
  const x0 = c.cx * CHUNK
  const y0 = c.cy * CHUNK

  const mark = (shape: Shape, x: number, z: number, scale: number): void => {
    const [i, j] = [Math.floor(x) - x0, Math.floor(z) - y0]
    if (i >= 0 && j >= 0 && i < CHUNK && j < CHUNK && heightOf(shape) * scale > WYSOKO) tall[j * CHUNK + i] = 1
  }
  const plant = (shape: Shape, x: number, y: number, z: number, turn: number, scale: number, tint: number): void => {
    mark(shape, x, z, scale)
    const [tx, ty] = [Math.floor(x), Math.floor(z)]
    if (heightOf(shape) * scale > WYSOKO && world.kind(tx, ty) === Terrain.FOREST) {
      const key = tileKey(tx, ty)
      const tu = pnie.get(key)
      const pien = {x, y: z, r: pienOf(shape) * scale}
      if (tu) tu.push(pien)
      else pnie.set(key, [pien])
    }
    if (shape instanceof Plant) {
      // Osobno na każdą ćwiartkę, żeby karta pomijała las spoza kadru
      const quarter = (x - x0 < CHUNK / 2 ? 0 : 1) + (z - y0 < CHUNK / 2 ? 0 : 2)
      let grove = quarters.get(quarter)
      if (!grove) quarters.set(quarter, (grove = new Grove()))
      grove.add(shape, x, y, z, turn, scale, tint)
    } else batch.add(shape, x, y, z, turn, scale, tint)
  }

  for (let i = 0; i < CHUNK * CHUNK; i++) {
    const kind = c.kind[i] as Terrain
    const x = x0 + (i % CHUNK)
    const y = y0 + (i >> 5)
    if (!(i % 8)) yield
    if (!free(x, y) || (szlaki.has(x, y) && !isRock(kind))) continue
    const pier = pierOn(world.gen, x, y)
    if (pier && pierStands(world, pier)) {
      // Przez deski nic nie przerasta, a wejście z brzegu zostaje wolne
      if (pier.x === x && pier.y === y) dock(pier)
      continue
    }
    const h = hash(x, y, 77)
    const roll = (h >>> 16) / 65536
    const px = x + 0.5 + ((h & 255) / 255 - 0.5) * 0.6
    const pz = y + 0.5 + (((h >>> 8) & 255) / 255 - 0.5) * 0.6
    const turn = ((h >>> 4) & 255) / 40
    const size = 0.86 + ((h >>> 12) & 63) / 200
    const tint = 0.93 + ((h >>> 6) & 31) / 230

    const flora = FLORA_OF[mingled(x, y, (hash(x, y, 83) & 1023) / 1024)]
    if (isWater(kind)) {
      waterside(x, y, px, pz, h, roll, turn, kind, flora)
      continue
    }
    const ground = world.ground(px, pz)
    const put = (shape: Shape, scale = size, spin = turn, sink = 0): void => plant(shape, px, ground - sink, pz, spin, scale, tint)
    /** Drugi, mniejszy lokator tego samego pola */
    const second = (shape: Shape, scale = size): void => {
      const q = hash(x, y, 191)
      const [ox, oz] = [x + 0.5 + ((q & 255) / 255 - 0.5) * 0.9, y + 0.5 + (((q >>> 8) & 255) / 255 - 0.5) * 0.9]
      if (Math.hypot(ox - px, oz - pz) > 0.3) plant(shape, ox, world.ground(ox, oz), oz, (q >>> 16) / 9000, scale, tint)
    }
    const prop = (what: PropKind, spin = turn): void => {
      const shape = propShape(what, h)
      mark(shape, px, pz, 1)
      batch.add(shape, px, ground, pz, spin)
    }
    const inTown = world.townAt(x, y) !== undefined
    const track = around(x, y, railed)
    if (kind === Terrain.FOREST && przyJezdni(world, x, y)) {
      pobocze(x, y, h, roll, turn, tint, flora)
      continue
    }
    if (flora) {
      foreign(flora, x, y, kind, h, roll, turn, size, tint, inTown, track)
      continue
    }

    switch (kind) {
      case Terrain.FOREST: {
        if (track) {
          if (roll < 0.35) put(treeShape('krzak', h))
          break
        }
        const edge = around(x, y, (tx, ty) => world.kind(tx, ty) !== Terrain.FOREST)
        if (roll < (edge ? 0.62 : 0.9)) put(treeShape(forestTree(x, y, h), h), size * (edge ? 0.86 : 1.02))
        else if (roll < 0.93) put(treeShape(h % 3 ? 'pien' : 'kloda', h), 1)
        else if (roll < 0.945) put(treeShape('suche', h), 1)
        const more = hash(x, y, 57) % 100
        if (more < 26) second(treeShape(kinds(x / 23, y / 23) > 0 ? 'choinka' : 'krzak', h >>> 3), size)
        else if (more < 36) second(treeShape(forestTree(x, y, h >>> 5), h >>> 5), size * 0.68)
        else if (more < 39) second(rockShape(h), 0.6)
        else if (edge && more < 62) second(treeShape('krzak', h >>> 2))
        break
      }
      case Terrain.FIELD: {
        if (inTown) {
          garden(roll, h, put, prop)
          break
        }
        const p = parcel(x, y)
        if (p.balk) {
          if (roadside(x, y, h, roll, put, prop)) break
          if (roll < 0.05) put(treeShape(h % 3 ? 'wierzba' : 'topola', h))
          else if (roll < 0.16) put(treeShape(h % 4 ? 'krzak' : 'kwitnacy', h))
          else if (roll < 0.18) put(rockShape(h), 0.7)
          break
        }
        if (p.crop === 'sad') {
          if ((p.u + p.v) % 2 === 0) plant(treeShape(p.seed & 1 ? 'jablon' : 'wisnia', h), x + 0.5, 0, y + 0.5, turn, size, tint)
          break
        }
        if (p.crop === 'laka') {
          if (p.u % 3 === 1 && p.v % 3 === 1 && roll < 0.8) prop(p.seed & 2 ? 'stog' : 'balot')
          break
        }
        plant(cropShape(p.crop, h), x + 0.5, ground, y + 0.5, p.along ? 0 : Math.PI / 2, 1, 0.97 + roll * 0.06)
        if (roll < 0.004) prop('strach')
        else if (roll < 0.008 && p.crop !== 'kukurydza') prop('traktor', p.along ? 0 : Math.PI / 2)
        break
      }
      case Terrain.GRASS: {
        if (inTown) {
          garden(roll, h, put, prop)
          break
        }
        if (track) {
          if (roll < 0.05) put(treeShape(h % 5 ? 'krzak' : 'kwitnacy', h))
          break
        }
        if (roadside(x, y, h, roll, put, prop)) break
        const wet = around(x, y, (tx, ty) => isWater(world.kind(tx, ty)))
        if (wet) {
          if (roll < 0.1) put(treeShape(h % 3 ? 'wierzba' : 'brzoza', h))
          else if (roll < 0.22) put(treeShape('krzak', h))
          else if (roll < 0.27) put(rockShape(h), 0.62)
          else if (roll < 0.5) batch.add(screeShape(h), px, ground, pz, turn, 0.75)
          break
        }
        const thick = groves(x / 8.5, y / 8.5)
        if (thick > 0.34) {
          // Zagajnik na środku łąki
          if (roll < 0.62) put(treeShape(kinds(x / 14, y / 14) > 0.12 ? 'brzoza' : h % 4 ? 'dab' : 'lipa', h), size * 0.96)
          else if (roll < 0.85) put(treeShape('krzak', h))
          break
        }
        if (thick > 0.24 && roll < 0.3) put(treeShape(h % 6 ? 'krzak' : 'kwitnacy', h))
        else if (roll < 0.012) put(treeShape((['dab', 'lipa', 'topola', 'brzoza'] as const)[h % 4]!, h))
        else if (roll < 0.03) put(treeShape('krzak', h))
        else if (roll < 0.036) put(rockShape(h), 0.72)
        else if (roll < 0.0385) prop('stog')
        else if (roll < 0.0405) prop('balot')
        else if (roll < 0.0455) herd(px, pz, h, 'krowa')
        else if (roll < 0.0475) put(treeShape('suche', h))
        break
      }
      case Terrain.HILL: {
        const cliff = around(x, y, (tx, ty) => isRock(world.kind(tx, ty)))
        if (track) {
          if (roll < 0.06) put(rockShape(h), 0.7)
        } else if (cliff && roll < 0.2) put(rockShape(h), size * 1.05, turn, 0.04)
        else if (cliff && roll < 0.42) batch.add(screeShape(h), px, ground, pz, turn, 1.2)
        else if (roll < 0.15 + Math.max(0, groves(x / 11, y / 11)) * 0.9) put(treeShape(h % 5 ? 'swierk' : 'sosna', h))
        else if (roll < 0.3 && h % 3 === 0) second(treeShape('choinka', h))
        else if (roll > 0.985) prop('koza')
        else if (roll > 0.978) put(treeShape('suche', h))
        else if (roll > 0.955) put(rockShape(h), 0.8)
        else if (roll > 0.95) herd(px, pz, h, 'owca')
        break
      }
      case Terrain.MOUNTAIN:
      case Terrain.PEAK:
        alpine(x, y, px, pz, h, roll, turn, size)
        break
      case Terrain.BEACH:
        if (around(x, y, (tx, ty) => isWater(world.kind(tx, ty)))) {
          if (roll < 0.05) put(rockShape(h), 0.5)
          else if (roll < 0.075) put(treeShape('kloda', h), 0.8)
        } else if (roll < 0.05 && !track) prop('parawan')
        else if (roll < 0.07) put(rockShape(h), 0.5)
        else if (roll < 0.1) put(treeShape('krzak', h), 0.75)
        break
    }
  }

  /** Las przy jezdni jest wycięty, bo tu się zjeżdża i staje. Zostają niskie krzaki po stronie drzew. */
  function pobocze(x: number, y: number, h: number, roll: number, turn: number, tint: number, flora: Flora | null | undefined): void {
    if (roll > 0.34) return
    const [ku, kv] = DIRS.reduce(([u, v], d) => (carAt(world, x + DX[d], y + DY[d]) ? [u + DX[d], v + DY[d]] : [u, v]), [0, 0])
    if (!ku && !kv) return
    const l = Math.hypot(ku, kv)
    const bok = ((h & 255) / 255 - 0.5) * 0.7
    const [px, pz] = [x + 0.5 - (ku * 0.4 + kv * bok) / l, y + 0.5 - (kv * 0.4 - ku * bok) / l]
    const krzak = flora ? growthShape(pickFrom(flora.under, ((h >>> 8) % 97) / 97), h >>> 5) : treeShape('krzak', h)
    if (heightOf(krzak) * 0.6 < WYSOKO) plant(krzak, px, world.ground(px, pz), pz, turn, 0.6, tint)
  }

  /** Pole w krainie innej niż łąki: wszystko bierze z jej tabeli */
  function foreign(
    f: Flora,
    x: number,
    y: number,
    kind: Terrain,
    h: number,
    roll: number,
    turn: number,
    size: number,
    tint: number,
    inTown: boolean,
    track: boolean
  ): void {
    const pick = hash(x, y, 89)
    const p = (pick & 1023) / 1024
    const [px, pz] = [x + 0.5 + ((h & 255) / 255 - 0.5) * 0.6, y + 0.5 + (((h >>> 8) & 255) / 255 - 0.5) * 0.6]
    const put = (mix: Flora['trees'], choice: number, scale: number, shift = 0): void => {
      const what = pickFrom(mix, choice)
      const lined = LINED.has(what)
      const [ox, oz] = lined ? [x + 0.5, y + 0.5] : [px + shift, pz - shift * 0.6]
      plant(
        growthShape(what, (h >>> 5) + (shift ? 77 : 0)),
        ox,
        world.ground(ox, oz),
        oz,
        lined ? 0 : turn + shift * 5,
        lined ? 1 : scale,
        tint
      )
    }
    if (isRock(kind)) {
      const corners = [world.corner(x, y), world.corner(x + 1, y), world.corner(x, y + 1), world.corner(x + 1, y + 1)]
      const slope = Math.max(...corners) - Math.min(...corners)
      if (slope > 1.3 || Math.min(...corners) < 1.8 || szlaki.has(x, y) || world.gen.lava(px, pz)) return
      const high = world.ground(px, pz)
      const mix = high < 5 ? (f.slope ?? f.crest ?? f.trees) : f.crest
      if (mix && roll < (high < 5 ? 0.2 : 0.09))
        plant(growthShape(pickFrom(mix, p), h >>> 5), px, high - 0.05 - slope * 0.12, pz, turn, size * 0.9, tint)
      return
    }
    if (inTown) {
      if (roll < 0.2) put(f.garden, p, size * 0.9)
      return
    }
    // Przy torze zostaje tylko to, co niskie, żeby było go widać
    if (track) {
      if (roll < 0.12 && (kind === Terrain.FOREST || f.sparse > 0.3)) put(f.under, p, size * 0.7)
      return
    }
    if (roll > 0.9975 && f.odd) return put(f.odd, p, 1)
    if (f.bank && around(x, y, (tx, ty) => isWater(world.kind(tx, ty)))) {
      if (roll < 0.34) put(f.bank, p, size)
      return
    }
    if (kind === Terrain.BEACH) {
      if (roll < 0.085) put(f.sand ?? f.open, p, size)
      return
    }
    if (kind === Terrain.FIELD) {
      if (!f.field) return cropField(x, y, h, roll, put, f)
      // Wąska ścieżka co dziewięć rzędów, żeby było którędy wejść z sekatorem
      if (x % 9) put(f.field, p, 1)
      return
    }
    if (kind === Terrain.FOREST) {
      const edge = around(x, y, (tx, ty) => world.kind(tx, ty) !== Terrain.FOREST)
      if (roll < f.wood * (edge ? 0.75 : 1)) put(f.trees, p, size * (edge ? 0.88 : 1.04))
      if (((pick >>> 10) & 1023) / 1024 < f.dense) put(f.under, ((pick >>> 20) & 1023) / 1024, size * 0.85, ((pick >>> 12) & 7) / 14 - 0.36)
      return
    }
    // Rośliny trzymają się w kępach, a między nimi jest gdzie położyć tor
    const lush = 0.45 + Math.max(0, 0.55 + groves(x / 8.5, y / 8.5) * 1.5)
    if (roll < f.sparse * lush) put(kind === Terrain.HILL && f.slope ? f.slope : f.open, p, size)
  }

  /** Zwykłe działki poza łąkami: step i jesienne wzgórza też coś sieją */
  function cropField(
    x: number,
    y: number,
    h: number,
    roll: number,
    put: (mix: Flora['trees'], choice: number, scale: number) => void,
    f: Flora
  ): void {
    const p = parcel(x, y)
    if (p.balk || p.crop === 'laka' || p.crop === 'sad') {
      if (roll < 0.14) put(f.open, (h & 255) / 256, 0.9)
      return
    }
    plant(cropShape(p.crop, h), x + 0.5, world.ground(x + 0.5, y + 0.5), y + 0.5, p.along ? 0 : Math.PI / 2, 1, 0.97 + roll * 0.06)
  }

  /** Kilka sztuk obok siebie, bo krowa nigdy nie jest sama */
  function herd(x: number, z: number, h: number, what: PropKind): void {
    const n = 2 + (h % 3)
    for (let k = 0; k < n; k++) {
      const a = k * 2.4 + (h % 7)
      const [ox, oz] = [x + Math.cos(a) * 0.62 * Math.sqrt(k), z + Math.sin(a) * 0.62 * Math.sqrt(k)]
      if (!free(Math.floor(ox), Math.floor(oz)) || isWater(world.kind(Math.floor(ox), Math.floor(oz)))) continue
      tame.push({kind: what, x: ox, y: oz})
      batch.add(propShape(what, h + k * 31), ox, world.ground(ox, oz), oz, a * 1.7)
    }
  }

  /** Woda: trzciny i lilie przy brzegu, głazy w nurcie, a na dnie kamienie i wodorosty */
  function waterside(
    x: number,
    y: number,
    px: number,
    pz: number,
    h: number,
    roll: number,
    turn: number,
    kind: Terrain,
    flora: Flora | null | undefined
  ): void {
    const depth = depthAt(px, pz)
    if (depth < 0.02) return
    // Trzcina przebiłaby deski, także na kładce, po której nie jeździ nic, i rampę promu przy przystani
    const spanned = (tx: number, ty: number): boolean =>
      railed(tx, ty) || world.road(tx, ty) !== 0 || world.bridgeInfo(tx, ty) !== undefined || world.najazd(tx, ty) !== undefined
    const bridge = spanned(x, y) || around(x, y, spanned)
    const floor = WATER_LEVEL - depth
    const calm = kind === Terrain.LAKE || kind === Terrain.RIVER
    if (depth < 1.5 && kind !== Terrain.OCEAN && roll < 0.62)
      sunken.add(seabedShape(h), px, floor, pz, turn, Math.min(0.8 + (h % 40) / 60, 0.28 + depth * 1.3))
    if (flora?.afloat && !bridge && kind !== Terrain.OCEAN && depth < 1.1 && ((h >>> 3) & 1023) / 1024 < (flora.drift ?? 0)) {
      plant(growthShape(pickFrom(flora.afloat, roll), h), px, WATER_LEVEL, pz, turn, 0.95, 1)
      return
    }
    if (!calm || bridge || (flora && !flora.reeds)) return
    if (depth < 0.42 && groves(x / 4.3 + 80, y / 4.3) > -0.05) {
      for (let k = 0; k < 2; k++) {
        const q = hash(x, y, 300 + k)
        const [ox, oz] = [x + (q & 255) / 255, y + ((q >>> 8) & 255) / 255]
        const d = depthAt(ox, oz)
        if (d > -0.06 && d < 0.4) batch.add(reedShape(q), ox, WATER_LEVEL, oz, (q >>> 16) / 9000, 0.72 + (q % 50) / 130)
      }
    } else if (kind === Terrain.LAKE && depth < 1.2 && groves(x / 4 + 30, y / 4) > 0.05)
      batch.add(lilyShape(h), px, WATER_LEVEL + 0.012, pz, turn, 1.15)
    else if (kind === Terrain.RIVER && depth > 0.25 && roll > 0.93)
      batch.add(midstreamShape(h), px, WATER_LEVEL, pz, turn, 0.8 + (h % 30) / 60)
    else if (kind === Terrain.RIVER && depth < 0.35 && roll > 0.86) batch.add(lilyShape(h), px, WATER_LEVEL + 0.012, pz, turn, 0.9)
  }

  /** Pomost stoi na brzegu jeziora i patrzy na wodę. Po jego deskach się chodzi, więc miejsce liczy `pomosty.ts`. */
  function dock({x, y, dir: d, seed}: Pier): void {
    const spin = Math.atan2(-DY[d], DX[d])
    const [mx, mz] = [x + 0.5 - DX[d] * 0.45, y + 0.5 - DY[d] * 0.45]
    batch.add(pierShape(seed), mx, 0.02, mz, spin)
    const [sx, sz] = [-DY[d], DX[d]]
    batch.add(boatShape(seed), mx + DX[d] * 1.1 + sx * 0.52, WATER_LEVEL + 0.03, mz + DY[d] * 1.1 + sz * 0.52, spin + 0.12)
  }

  /** Góry: świerki na niskich półkach, piargi w żlebach, iglice na graniach */
  function alpine(x: number, y: number, px: number, pz: number, h: number, roll: number, turn: number, size: number): void {
    const corners = [world.corner(x, y), world.corner(x + 1, y), world.corner(x, y + 1), world.corner(x + 1, y + 1)]
    const low = Math.min(...corners)
    const high = Math.max(...corners)
    if (low < 1.8 || szlaki.has(x, y)) return
    const slope = high - low
    const at = world.ground(px, pz) - 0.05 - slope * 0.12
    if (slope < 1.25 && at < 5.2) {
      const wood = 0.16 + Math.max(0, groves(x / 7, y / 7) + 0.1) * 1.1
      if (roll < wood * (at < 3.4 ? 1 : 0.55)) {
        plant(treeShape(h % 7 ? 'swierk' : 'sosna', h), px, at, pz, turn, size * (at < 3.4 ? 0.95 : 0.72), 0.95)
        return
      }
      if (roll < wood + 0.05) plant(treeShape(at > 3.6 ? 'krzak' : 'choinka', h), px, at, pz, turn, size, 0.92)
      else if (roll > 0.94) plant(rockShape(h), px, at, pz, turn, size * 0.95, 1)
      else if (roll > 0.9) batch.add(screeShape(h), px, at + 0.04, pz, turn, 1.1)
      return
    }
    if (slope < 2 && roll > 0.9 && at < 6.5) batch.add(screeShape(h), px, at + 0.06, pz, turn, 1.4)
    else if (at > 5.4 && slope > 1.1 && roll < 0.05) batch.add(cragShape(h), px, at - 0.2, pz, turn, 0.85 + size * 0.3)
  }

  for (const d of c.deposits)
    if (!world.occupied(d.x, d.y)) batch.add(depositShape(d.resource), d.x + 1, world.ground(d.x + 1, d.y + 1), d.y + 1)

  for (const d of c.ropa) if (!world.occupied(d.x, d.y)) batch.add(depositShape('ropa'), d.x + 1, WATER_LEVEL + 0.02, d.y + 1)

  // Cud natury rysuje ten kawałek, w którym jest jego środek
  for (const s of world.gen.sightsIn(x0, y0, x0 + CHUNK - 1, y0 + CHUNK - 1))
    batch.add(sightShape(s.kind, s.x), s.x + 0.5, s.kind === 'rafa' ? WATER_LEVEL : world.ground(s.x + 0.5, s.y + 0.5), s.y + 0.5)

  const extra: Mesh[] = []
  for (const grove of quarters.values()) {
    yield
    const plants = grove.build()
    if (plants) extra.push(plants)
  }
  const bed = sunken.build()
  if (bed) {
    const mesh = new Mesh(bed, GROUND_MATERIAL)
    mesh.receiveShadow = true
    mesh.matrixAutoUpdate = false
    extra.push(mesh)
  }
  const geometry = yield* batch.naRaty()
  livestock.set(c.key, tame)
  wysokie.set(c.key, tall)
  world.lasy.set(c.key, pnie)
  return {geometry, extra}
}

type Put = (shape: Shape, scale?: number, spin?: number) => void
type Prop = (what: PropKind, spin?: number) => void

/** Aleja przy szosie: wierzby, topole i kapliczka na rozstaju */
function roadside(x: number, y: number, h: number, roll: number, put: Put, prop: Prop): boolean {
  const side = SIDES.find(d => world.road(x + DX[d], y + DY[d]))
  if (side === undefined) return false
  if (roll < 0.2) put(treeShape(groves(x / 30, y / 30) > 0 ? 'wierzba' : 'topola', h), 0.95)
  else if (roll < 0.26) put(treeShape('krzak', h))
  else if (roll < 0.268) prop('kapliczka', Math.atan2(DX[side], DY[side]))
  return true
}

/** Ogródek w mieście: owoce, bzy i ławka z gołębiami */
function garden(roll: number, h: number, put: Put, prop: Prop): void {
  if (roll < 0.09) put(treeShape(h % 2 ? 'jablon' : 'wisnia', h))
  else if (roll < 0.14) put(treeShape((['lipa', 'dab', 'brzoza'] as const)[h % 3]!, h), 0.86)
  else if (roll < 0.2) put(treeShape('kwitnacy', h))
  else if (roll < 0.26) put(treeShape('krzak', h))
  else if (roll < 0.275) prop('lawka')
  else if (roll < 0.283) prop('ule')
}

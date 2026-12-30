import {
  BufferAttribute,
  type BufferGeometry,
  type CanvasTexture,
  Color,
  InstancedBufferAttribute,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshStandardMaterial,
  PlaneGeometry,
  Quaternion,
  type Scene,
  Texture,
  Vector3
} from 'three'
import {colorOf, type OzdobaType, ozdobaType} from '../../shared/catalog/ozdoby.ts'
import {drogaPod} from '../../shared/drogi.ts'
import {angleOfTurn} from '../../shared/ozdoby.ts'
import type {OzdobaInfo} from '../../shared/protocol.ts'
import {chance} from '../../shared/random.ts'
import {type Blask, blaskAt, type EfektId} from '../../shared/swiatlo.ts'
import {isWater} from '../../shared/worldgen.ts'
import {world} from '../world.ts'
import type {Frame} from './diorama.ts'
import {env} from './env.ts'
import {dress, worldMaterial} from './kit.ts'
import {zapowiedz} from './shadery.ts'
import {type Lamp, lamps} from './lamps.ts'
import {heightAt} from './models/nawierzchnie.ts'
import {type OzdobaModel, ozdobaModel} from './models/ozdoby/index.ts'
import {footing, poleUlicy} from './streets.ts'
import {type Ekran, namalowana, powierzchnia} from './tablice.ts'
import {poseOf} from './town.ts'

/** Dalej drobiazgów i tak nie widać, bo zakrywa je mgła */
const FAR = 62
/** Rzecz niższa niż pół człowieka znika z daleka, zanim stanie się jednym migającym pikselem */
const FAR_LOW = 34
/** Napisy z daleka to szare prostokąty, więc teksturę dostają tylko najbliższe tablice */
const READ = 30
const BOARDS = 40
/** Tyle milisekund z klatki wolno wydać na nowe napisy i tyle samo na rzeczy widziane pierwszy raz */
const NA_KLATKE = 3
/** W długiej klatce wolnego komputera wolno więcej, bo inaczej rzeczy schodziłyby się minutami */
const CZESC = 0.15
/** Na takiej wysokości wisi to, co wiesza się na ścianie, gdy model nie mówi inaczej */
const HOOK = 0.62

/** Gdzie naprawdę stoi rzecz: wysokość gruntu, ściana albo dach są już policzone */
export interface Poza {
  x: number
  y: number
  z: number
  turn: number
}

/** Wysokość chodnika, pobocza albo trawy pod drobiazgiem */
function floorAt(px: number, pz: number): number {
  const q = drogaPod(world, px, pz)
  if (!q || isWater(world.kind(q.x, q.y))) return world.ground(px, pz)
  return heightAt(poleUlicy(q.x, q.y), px - q.x - 0.5, pz - q.y - 0.5) + footing(q.x, q.y)
}

/** Najbliższe trafienie promienia w model budynku, w jego własnym układzie; null = pudło */
function hit(p: readonly number[], o: Vector3, d: Vector3, far: number): {t: number; nx: number; nz: number} | null {
  let best = far
  let [nx, nz] = [0, 0]
  for (let i = 0; i < p.length; i += 9) {
    const [ax, ay, az] = [p[i]!, p[i + 1]!, p[i + 2]!]
    const [ux, uy, uz] = [p[i + 3]! - ax, p[i + 4]! - ay, p[i + 5]! - az]
    const [vx, vy, vz] = [p[i + 6]! - ax, p[i + 7]! - ay, p[i + 8]! - az]
    const [hx, hy, hz] = [d.y * vz - d.z * vy, d.z * vx - d.x * vz, d.x * vy - d.y * vx]
    const det = ux * hx + uy * hy + uz * hz
    // Tylko lico: od środka ściana i tak nie istnieje
    if (det < 1e-7) continue
    const [sx, sy, sz] = [o.x - ax, o.y - ay, o.z - az]
    const u = (sx * hx + sy * hy + sz * hz) / det
    if (u < 0 || u > 1) continue
    const [qx, qy, qz] = [sy * uz - sz * uy, sz * ux - sx * uz, sx * uy - sy * ux]
    const v = (d.x * qx + d.y * qy + d.z * qz) / det
    if (v < 0 || u + v > 1) continue
    const t = (vx * qx + vy * qy + vz * qz) / det
    if (t < 0 || t >= best) continue
    best = t
    nx = uy * vz - uz * vy
    nz = ux * vy - uy * vx
  }
  return best < far ? {t: best, nx, nz} : null
}

const from = new Vector3()
const way = new Vector3()
const UP = new Vector3(0, 1, 0)

/** Przykleja rzecz do prawdziwej ściany albo dachu budynku, który stoi na tym polu */
function onBuilding(type: OzdobaType, x: number, z: number, angle: number): Poza {
  const [tx, tz] = [Math.floor(x), Math.floor(z)]
  const [ox, oz] = [Math.sin(angle), Math.cos(angle)]
  const flat = {x, y: world.ground(x, z) + (type.mount === 'dach' ? 0.8 : HOOK), z, turn: angle}
  const b = world.buildingsAt(tx, tz)[0]?.b
  if (!b) return flat
  const pose = poseOf(b)
  const local = (px: number, py: number, pz: number): Vector3 =>
    from.set(px - pose.x, py - pose.y, pz - pose.z).applyAxisAngle(UP, -pose.turn)
  if (type.mount === 'dach') {
    const top = hit(pose.shape.position, local(x, pose.y + 40, z), way.set(0, -1, 0), 41)
    return {...flat, y: top ? pose.y + 40 - top.t : pose.y}
  }
  // Promień rusza zza krawędzi pola, żeby nie zahaczyć o drugie skrzydło tego samego domu
  const edge = Math.min(
    ox > 0.1 ? (tx + 1 - x) / ox : ox < -0.1 ? (tx - x) / ox : 9,
    oz > 0.1 ? (tz + 1 - z) / oz : oz < -0.1 ? (tz - z) / oz : 9
  )
  const start = edge + 0.3
  const y = pose.y + (type.up ?? HOOK)
  const wall = hit(pose.shape.position, local(x + ox * start, y, z + oz * start), way.set(-ox, 0, -oz).applyAxisAngle(UP, -pose.turn), 1.6)
  if (!wall) return {x: x + ox * (edge - 0.1), y, z: z + oz * (edge - 0.1), turn: angle}
  const far = start - wall.t + 0.004
  // Szyld ma leżeć na murze płasko, nawet gdy ktoś celował trochę z ukosa
  const faced = Math.atan2(wall.nx, wall.nz) + pose.turn
  return {x: x + ox * far, y, z: z + oz * far, turn: Math.hypot(wall.nx, wall.nz) > 1e-6 ? faced : angle}
}

export function pozaOf(type: OzdobaType, x: number, y: number, turn: number): Poza {
  const angle = angleOfTurn(turn)
  return type.mount ? onBuilding(type, x, y, angle) : {x, y: floorAt(x, y), z: y, turn: angle}
}

// --- Materiał ---

/** Jeden model na wszystkie kolory: `dye` mówi, ile w wierzchołku jest farby gracza, a `tint` niesie farbę i jasność */
function tintable(): MeshStandardMaterial {
  const material = worldMaterial()
  const before = material.onBeforeCompile
  material.onBeforeCompile = (shader, renderer) => {
    before.call(material, shader, renderer)
    shader.vertexShader = shader.vertexShader
      .replace('attribute vec4 fx;', 'attribute vec4 fx;\nattribute float dye;\nattribute vec4 tint;')
      .replace('mat4 toWorld = modelMatrix;', 'vColor.rgb += dye * tint.rgb;\nmat4 toWorld = modelMatrix;')
      .replace(
        'vFx = fx;',
        `vFx = fx;
        if (fx.x > 0.501) {
          vFx.x = tint.a < 0.02 ? 0.0 : (128.0 + (fx.x * 255.0 - 128.0) * tint.a) / 255.0;
          vColor.rgb *= mix(0.42, 1.0, min(1.0, tint.a));
        }`
      )
  }
  material.customProgramCacheKey = () => 'swiat3d-ozdoby'
  return material
}

/** Siatka z osobną warstwą farby: różnica między modelem białym a czarnym to dokładnie to, co wolno przemalować */
function dyed(id: string): BufferGeometry {
  const white = ozdobaModel(id, '#ffffff').shape
  const black = ozdobaModel(id, '#000000').shape
  const geometry = black.build()
  const dye = new Uint8Array(black.vertices)
  for (let i = 0; i < dye.length; i++) {
    const k = i * 3
    const more =
      (white.color[k]! - black.color[k]! + white.color[k + 1]! - black.color[k + 1]! + white.color[k + 2]! - black.color[k + 2]!) / 3
    dye[i] = Math.max(0, Math.min(255, Math.round(more * 255)))
  }
  geometry.setAttribute('dye', new BufferAttribute(dye, 1, true))
  return geometry
}

const podNapis = (clear: boolean): MeshStandardMaterial =>
  dress(new MeshStandardMaterial({vertexColors: true, roughness: 0.85, transparent: clear, depthWrite: !clear}))
for (const clear of [false, true]) {
  const material = podNapis(clear)
  material.map = new Texture()
  zapowiedz(`tablica-${clear}`, material)
}

/** Kartka na napis: zwykła płaszczyzna z tym samym opisem powierzchni, który ma reszta świata */
function sheet(neon: number): PlaneGeometry {
  const g = new PlaneGeometry(1, 1)
  const n = g.getAttribute('position').count
  g.setAttribute('color', new BufferAttribute(new Uint8Array(n * 3).fill(255), 3, true))
  const fx = new Uint8Array(n * 4)
  for (let i = 0; i < n; i++) {
    fx[i * 4] = neon ? 128 + Math.round(neon * 127) : 0
    fx[i * 4 + 3] = 6 * 32
  }
  g.setAttribute('fx', new BufferAttribute(fx, 4, true))
  return g
}

// --- Warstwa ---

/** Wszystkie rzeczy jednego rodzaju: jedna siatka i jedno rysowanie */
interface Rodzaj {
  type: OzdobaType
  model: OzdobaModel
  mesh: InstancedMesh
  tint: InstancedBufferAttribute
  n: number
}

/** Lampka, która się mieni: co klatkę dostaje nowy kolor i jasność */
interface Zywa {
  o: OzdobaInfo
  effect: EfektId
  phase: number
  base: Color
  kind: Rodzaj
  at: number
  lamps: Lamp[]
  power: number
  /** Kąt, od którego zaczyna obrót reflektor */
  angle: number
  /** Rurki z napisem, które mienią się razem z lampką */
  boards: MeshStandardMaterial[]
}

export interface Postawiona {
  o: OzdobaInfo
  type: OzdobaType
  poza: Poza
  tall: number
}

/** Gaz i knot świecą, choćby burza zabrała prąd całej wsi */
const flame = (type: OzdobaType): boolean => type.light?.effect === 'swieca'

const calm = matchMedia('(prefers-reduced-motion: reduce)')
const matrix = new Matrix4()
const spot = new Vector3()
const quaternion = new Quaternion()
const ONE = new Vector3(1, 1, 1)
const glow: Blask = {k: 1, hue: null, spin: 0}

export class Ozdoby {
  readonly #scene: Scene
  readonly #material = tintable()
  readonly #kinds = new Map<string, Rodzaj>()
  readonly #poses = new Map<number, Poza>()
  readonly #sheets = new Map<number, PlaneGeometry>()
  readonly #boards: {mesh: Mesh<PlaneGeometry, MeshStandardMaterial>; clear: boolean}[] = []
  #live: Zywa[] = []
  /** Ekrany z napisami dość blisko, żeby je czytać, od najbliższego */
  #czytane: readonly {o: OzdobaInfo; e: Ekran; p: Poza; live: Zywa | null; off: boolean}[] = []
  /** Czy któryś z nich czeka jeszcze na farbę */
  #doMalowania = false
  #wolno = NA_KLATKE
  #dirty = true
  #x = Infinity
  #y = Infinity
  /** Czy w okolicy nie ma prądu */
  #out = false
  /** To, co stoi w pobliżu, w kolejności z mapy */
  shown: Postawiona[] = []

  constructor(scene: Scene) {
    this.#scene = scene
    zapowiedz('ozdoba', this.#material, 'kopie')
    const forget = (near: (x: number, y: number) => boolean): void => {
      for (const o of world.ozdoby.values()) if (near(o.x, o.y)) this.#poses.delete(o.id)
      this.#dirty = true
    }
    const beside =
      (x: number, y: number, r: number) =>
      (px: number, py: number): boolean =>
        Math.abs(px - x) < r && Math.abs(py - y) < r
    world.on('ozdoba', o => {
      this.#poses.delete(o.id)
      this.#dirty = true
    })
    world.on('ozdoba-gone', o => {
      this.#poses.delete(o.id)
      this.#dirty = true
    })
    // Budynek, droga i most zmieniają to, na czym rzecz stoi
    world.on('building', b => forget(beside(b.x + 2, b.y + 2, 6)))
    world.on('building-gone', b => forget(beside(b.x + 2, b.y + 2, 6)))
    world.on('tiles', tiles => {
      if (world.ozdoby.size) forget((x, y) => tiles.some(t => Math.abs(x - t.x - 0.5) < 1.6 && Math.abs(y - t.y - 0.5) < 1.6))
    })
    world.on('bridge', b => forget(beside(b.x, b.y, 24)))
    world.on('plots', () => forget(() => true))
  }

  pozaOf(o: OzdobaInfo): Poza {
    let p = this.#poses.get(o.id)
    if (!p) this.#poses.set(o.id, (p = pozaOf(ozdobaType(o.type), o.x, o.y, o.turn)))
    return p
  }

  update(f: Frame): void {
    this.#wolno = Math.max(NA_KLATKE, f.dt * 1000 * CZESC)
    if (Math.hypot(f.x - this.#x, f.y - this.#y) > 5) this.#dirty = true
    const out = env.brak.value > 0
    if (out !== this.#out) {
      this.#out = out
      this.#dirty = true
    }
    if (this.#dirty) this.#lay(f)
    else if (this.#doMalowania) this.#read()
    this.#shine(f.time / 1000)
  }

  #kind(type: OzdobaType, need: number): Rodzaj {
    let k = this.#kinds.get(type.id)
    const room = k?.tint.count ?? 0
    if (k && room >= need) return k
    const size = Math.max(8, need, room * 2)
    const geometry = k?.mesh.geometry ?? dyed(type.id)
    if (k) {
      this.#scene.remove(k.mesh)
      k.mesh.dispose()
    }
    const mesh = new InstancedMesh(geometry, this.#material, size)
    const tint = new InstancedBufferAttribute(new Float32Array(size * 4), 4)
    geometry.setAttribute('tint', tint)
    mesh.frustumCulled = false
    mesh.receiveShadow = true
    const model = k?.model ?? ozdobaModel(type.id)
    mesh.castShadow = model.tall > 0.12
    mesh.name = `ozdoba ${type.id}`
    this.#scene.add(mesh)
    k = {type, model, mesh, tint, n: 0}
    this.#kinds.set(type.id, k)
    return k
  }

  /** Rozkłada wszystko od nowa. Dzieje się po zmianie i po przejściu kilku pól, a nie co klatkę. */
  #lay(f: Frame): void {
    this.#dirty = false
    this.#x = f.x
    this.#y = f.y
    const far = new Map<number, number>()
    const count = new Map<string, number>()
    const list: OzdobaInfo[] = []
    for (const o of world.ozdoby.values()) {
      const d = Math.hypot(o.x - f.x, o.y - f.y)
      if (d > FAR) continue
      if (d > FAR_LOW && ozdobaModel(o.type).tall < 0.3 && !ozdobaType(o.type).light) continue
      far.set(o.id, d)
      count.set(o.type, (count.get(o.type) ?? 0) + 1)
      list.push(o)
    }
    for (const k of this.#kinds.values()) k.n = 0
    const until = performance.now() + this.#wolno
    for (const [id, n] of count) {
      // Pierwszy raz widziana rzecz to kilka milisekund, a w centrum bywa ich naraz sto rodzajów
      if (performance.now() > until && !this.#kinds.has(id)) this.#dirty = true
      else this.#kind(ozdobaType(id), n)
    }
    this.#live = []
    this.shown = []
    const light: Lamp[] = []
    const boards: {o: OzdobaInfo; e: Ekran; p: Poza; far: number; live: Zywa | null; off: boolean}[] = []
    for (const o of list) {
      const type = ozdobaType(o.type)
      const kind = this.#kinds.get(o.type)
      if (!kind) continue
      const p = this.pozaOf(o)
      const at = kind.n++
      const off = o.off || (this.#out && !flame(type))
      kind.mesh.setMatrixAt(at, matrix.compose(spot.set(p.x, p.y, p.z), quaternion.setFromAxisAngle(UP, p.turn), ONE))
      const base = new Color((type.tint ? o.color : undefined) ?? colorOf(type))
      kind.tint.setXYZW(at, base.r, base.g, base.b, off ? 0 : 1)
      this.shown.push({o, type, poza: p, tall: kind.model.tall})
      const effect = o.effect ?? type.light?.effect ?? 'brak'
      const shining = type.light && !off ? this.#lights(type, kind.model, p, base, effect === 'obrot') : []
      light.push(...shining)
      const live: Zywa | null =
        shining.length && effect !== 'brak'
          ? {
              o,
              effect,
              phase: phaseOf(o, effect),
              base,
              kind,
              at,
              lamps: shining,
              power: type.light!.power,
              angle: shining[0]!.angle ?? 0,
              boards: []
            }
          : null
      if (live) this.#live.push(live)
      if (far.get(o.id)! < READ) for (const e of kind.model.screens) boards.push({o, e, p, far: far.get(o.id)!, live, off})
    }
    for (const k of this.#kinds.values()) {
      k.mesh.count = k.n
      k.mesh.visible = k.n > 0
      k.mesh.instanceMatrix.needsUpdate = k.tint.needsUpdate = true
    }
    lamps.put('ozdoby', light)
    boards.sort((a, b) => a.far - b.far)
    this.#czytane = boards.slice(0, BOARDS)
    this.#read()
  }

  /** Jedna plama na ziemi i poświata przy każdej żarówce */
  #lights(type: OzdobaType, model: OzdobaModel, p: Poza, base: Color, spins: boolean): Lamp[] {
    const {light} = type
    if (!light) return []
    const [cos, sin] = [Math.cos(p.turn), Math.sin(p.turn)]
    const color = `#${base.getHexString()}`
    const n = Math.max(1, model.bulbs.length)
    let [mx, my, mz] = [0, 0, 0]
    const out: Lamp[] = []
    for (const b of model.bulbs) {
      const [x, y, z] = [p.x + b.x * cos + b.z * sin, p.y + b.y, p.z - b.x * sin + b.z * cos]
      mx += x / n
      my += y / n
      mz += z / n
      out.push({x, y, z, r: 0, color: b.color ?? color, power: light.power, halo: b.halo, own: flame(type)})
    }
    if (!model.bulbs.length) [mx, my, mz] = [p.x, p.y + 0.3, p.z]
    const pool: Lamp = {x: mx, y: my, z: mz, r: light.r, color, power: light.power, own: flame(type)}
    // Reflektor świeci przed siebie: kąt lampy liczy się od osi X, a model patrzy na +Z
    const cone = light.cone ?? (spins ? 0.55 : 0)
    if (cone) Object.assign(pool, {angle: Math.atan2(cos, sin), cone})
    if (out.length === 1 && !cone) return [{...out[0]!, r: light.r}]
    return [pool, ...out]
  }

  #read(): void {
    const until = performance.now() + this.#wolno
    for (const b of this.#boards) b.mesh.visible = false
    for (const l of this.#live) l.boards.length = 0
    this.#doMalowania = false
    for (const {o, e, p, live, off} of this.#czytane) {
      const barwa = live && live.effect === 'tecza' ? {...o, color: '#ffffff'} : o
      if (performance.now() > until && !namalowana(barwa, e)) {
        this.#doMalowania = true
        continue
      }
      const clear = !e.paper
      let board = this.#boards.find(b => !b.mesh.visible && b.clear === clear)
      if (!board) {
        const mesh = new Mesh(this.#sheet(0), podNapis(clear))
        mesh.receiveShadow = !clear
        mesh.rotation.order = 'YXZ'
        this.#scene.add(mesh)
        this.#boards.push((board = {mesh, clear}))
      }
      const {mesh} = board
      const {material} = mesh
      const map: CanvasTexture = powierzchnia(barwa, e)
      if (!material.map) material.needsUpdate = true
      material.map = map
      material.color.setScalar(off ? 0.35 : 1)
      if (live && e.ink === 'kolor') live.boards.push(material)
      mesh.geometry = this.#sheet(off ? 0 : (e.neon ?? 0))
      const [cos, sin] = [Math.cos(p.turn), Math.sin(p.turn)]
      mesh.position.set(p.x + e.x * cos + e.z * sin, p.y + e.y, p.z - e.x * sin + e.z * cos)
      mesh.rotation.set(-(e.lean ?? 0), p.turn + (e.turn ?? 0), 0)
      mesh.scale.set(e.w, e.h, 1)
      mesh.visible = true
    }
  }

  #sheet(neon: number): PlaneGeometry {
    let g = this.#sheets.get(neon)
    if (!g) this.#sheets.set(neon, (g = sheet(neon)))
    return g
  }

  /** Efekty: te same u wszystkich, bo wynikają z zegara serwera */
  #shine(time: number): void {
    for (const l of this.#live) {
      blaskAt(l.effect, time, l.phase, calm.matches, glow)
      const color = (l.lamps[0]!.live ??= new Color())
      if (glow.hue === null) color.copy(l.base)
      else color.setHSL(glow.hue, 1, 0.56)
      l.kind.tint.setXYZW(l.at, color.r, color.g, color.b, glow.k)
      l.kind.tint.needsUpdate = true
      for (const lamp of l.lamps) {
        lamp.live = color
        lamp.power = l.power * glow.k
      }
      if (glow.spin) l.lamps[0]!.angle = l.angle + glow.spin
      for (const m of l.boards) {
        if (glow.hue === null) m.color.setScalar(glow.k)
        else m.color.copy(color).multiplyScalar(glow.k)
      }
    }
  }
}

/** Tęcza i puls płyną falą przez okolicę, a świece migoczą każda po swojemu */
const phaseOf = (o: OzdobaInfo, effect: EfektId): number => {
  if (effect === 'swieca' || effect === 'iskry') return chance(o.id, 17)
  const v = (o.x + o.y * 0.7) * 0.11
  return v - Math.floor(v)
}

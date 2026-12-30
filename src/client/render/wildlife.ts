import {
  BufferAttribute,
  BufferGeometry,
  Color,
  Euler,
  InstancedMesh,
  Matrix4,
  MeshBasicMaterial,
  type MeshStandardMaterial,
  Quaternion,
  type Scene,
  Vector3
} from 'three'
import {BIOME_IDS, type BiomeId} from '../../shared/biomy.ts'
import {clamp, smooth, toChunk, chunkKey} from '../../shared/geo.ts'
import {RUN_OVER} from '../../shared/jazda.ts'
import {poseAt} from '../../shared/motion.ts'
import {pierOn} from '../../shared/pomosty.ts'
import {chance, hash} from '../../shared/random.ts'
import {isWater, Terrain} from '../../shared/worldgen.ts'
import {struck} from '../../shared/wypadek.ts'
import {world} from '../world.ts'
import {sizeOf} from './auta/flota.ts'
import type {Frame} from './diorama.ts'
import {env} from './env.ts'
import {type Shape, WORLD} from './kit.ts'
import {type FaunaPart, faunaShape} from './models/fauna.ts'
import {BODIES, type Body, type BodyKind, ZOO, type ZooPart} from './models/zwierzeta.ts'
import {livestock} from './nature.ts'
import {depthAt, flowAt, WATER_LEVEL} from './water.ts'

export interface Animal {
  kind: string
  x: number
  y: number
}

// --- Rysowanie ---

const spot = new Vector3()
const size = new Vector3()
const quat = new Quaternion()
const euler = new Euler()

type Part = FaunaPart | ZooPart
const shapes = new Map<ZooPart, Shape>()
/** Kształt części: krainy mają swoje zwierzęta w osobnym pliku */
export function partShape(name: Part): Shape {
  if (!(name in ZOO)) return faunaShape(name as FaunaPart)
  let s = shapes.get(name as ZooPart)
  if (!s) shapes.set(name as ZooPart, (s = ZOO[name as ZooPart]()))
  return s
}

/** Jedna siatka na część ciała, bez względu na to, ile zwierząt jej używa */
export class Cast {
  readonly #scene: Scene
  readonly #parts = new Map<Part, {mesh: InstancedMesh; n: number}>()
  readonly #body = new Matrix4()
  readonly #joint = new Matrix4()

  constructor(scene: Scene) {
    this.#scene = scene
  }

  begin(): void {
    for (const p of this.#parts.values()) p.n = 0
  }

  end(): void {
    for (const p of this.#parts.values()) {
      p.mesh.count = p.n
      p.mesh.visible = p.n > 0
      p.mesh.instanceMatrix.needsUpdate = true
      if (p.mesh.instanceColor) p.mesh.instanceColor.needsUpdate = true
    }
  }

  /** Ustawia całe zwierzę: obrót w poziomie, zadarcie nosa i przechył na bok */
  at(x: number, y: number, z: number, yaw: number, scale = 1, pitch = 0, roll = 0): this {
    this.#body.compose(spot.set(x, y, z), quat.setFromEuler(euler.set(roll, yaw, pitch, 'YZX')), size.setScalar(scale))
    return this
  }

  part(name: Part, x = 0, y = 0, z = 0, rx = 0, rz = 0, scale = 1, tint?: Color): this {
    let p = this.#parts.get(name)
    if (!p) {
      const mesh = new InstancedMesh(partShape(name).build(), WORLD as MeshStandardMaterial, 128)
      mesh.frustumCulled = false
      mesh.castShadow = mesh.receiveShadow = true
      this.#scene.add(mesh)
      this.#parts.set(name, (p = {mesh, n: 0}))
    }
    if (p.n >= 128) return this
    this.#joint.compose(spot.set(x, y, z), quat.setFromEuler(euler.set(rx, 0, rz, 'YZX')), size.setScalar(scale))
    this.#joint.premultiply(this.#body)
    p.mesh.setMatrixAt(p.n, this.#joint)
    if (tint) p.mesh.setColorAt(p.n, tint)
    p.n++
    return this
  }
}

// --- Kto gdzie mieszka ---

type Bird = 'sep' | 'papuga' | 'ara' | 'mewa'
type Hopper = 'pingwin' | 'foka' | 'zuraw' | 'flaming' | 'czapla' | 'strus' | 'krab' | 'zolw' | 'zaba' | 'malpa' | 'paw'
type Kind = 'sarna' | 'zajac' | 'lis' | 'dzik' | 'jez' | 'bocian' | 'kaczka' | 'lawica' | 'motyl' | BodyKind | Bird | Hopper

interface Species {
  kind: Kind
  /** Szansa na dom w kwadracie 12 na 12 pól */
  odds: number
  /** Ile sztuk mieszka razem */
  herd: readonly [number, number]
  on: readonly Terrain[]
  roam: number
  speed: number
  /** Z ilu pól czuje człowieka; 0 = nikogo się nie boi */
  shy: number
  /** W których krainach mieszka */
  home: readonly BiomeId[]
  /** Jedno większe od drugiego: słoń ma chodzić przy słoniątku */
  size?: number
}

/** Krainy, w których mieszka to, co na łąkach */
const MILD: readonly BiomeId[] = ['laki', 'puszcza', 'bor', 'lawenda', 'jesienny']

const CELL = 12
const {FOREST, GRASS, HILL, FIELD, RIVER, LAKE} = Terrain
const DRY: readonly Terrain[] = [GRASS, HILL, FOREST, FIELD, Terrain.BEACH]
const SPECIES: readonly Species[] = [
  {kind: 'sarna', odds: 0.13, herd: [2, 4], on: [GRASS, HILL, FOREST], roam: 4.5, speed: 0.55, shy: 4.6, home: MILD},
  {
    kind: 'zajac',
    odds: 0.26,
    herd: [1, 3],
    on: [GRASS, HILL, FIELD],
    roam: 3.4,
    speed: 0.95,
    shy: 3.2,
    home: [...MILD, 'wrzosowiska', 'step']
  },
  {
    kind: 'lis',
    odds: 0.12,
    herd: [1, 1],
    on: [GRASS, HILL, FOREST],
    roam: 5.5,
    speed: 0.7,
    shy: 3.8,
    home: [...MILD, 'wrzosowiska', 'tajga']
  },
  {kind: 'dzik', odds: 0.2, herd: [1, 1], on: [FOREST], roam: 4, speed: 0.42, shy: 3, home: ['laki', 'puszcza', 'jesienny']},
  {kind: 'jez', odds: 0.24, herd: [1, 1], on: [GRASS, FOREST], roam: 2, speed: 0.16, shy: 0, home: [...MILD, 'wrzosowiska']},
  {kind: 'bocian', odds: 0.09, herd: [1, 1], on: [GRASS, HILL], roam: 5, speed: 0.3, shy: 0, home: ['laki']},
  {
    kind: 'kaczka',
    odds: 0.55,
    herd: [1, 1],
    on: [RIVER, LAKE],
    roam: 0,
    speed: 0.24,
    shy: 0,
    home: [...MILD, 'bagna', 'wrzosowiska', 'step', 'sakura', 'bambus']
  },
  {kind: 'lawica', odds: 0.7, herd: [1, 1], on: [RIVER, LAKE, Terrain.SEA], roam: 0, speed: 0.4, shy: 0, home: BIOME_IDS},
  {
    kind: 'motyl',
    odds: 0.75,
    herd: [2, 4],
    on: [GRASS],
    roam: 0,
    speed: 0,
    shy: 0,
    home: [...MILD, 'sakura', 'dzungla', 'bambus', 'tropiki', 'step']
  },

  {kind: 'jelen', odds: 0.16, herd: [1, 3], on: DRY, roam: 6, speed: 0.6, shy: 5, home: ['puszcza', 'jesienny', 'bor', 'wrzosowiska']},
  {kind: 'niedzwiedz', odds: 0.1, herd: [1, 2], on: DRY, roam: 5, speed: 0.4, shy: 0, home: ['puszcza', 'tajga', 'jesienny']},
  {kind: 'los', odds: 0.14, herd: [1, 2], on: DRY, roam: 5, speed: 0.45, shy: 0, home: ['bagna', 'tajga', 'bor']},
  {kind: 'bobr', odds: 0.16, herd: [1, 3], on: DRY, roam: 2.6, speed: 0.28, shy: 2.5, home: ['bagna', 'puszcza']},
  {kind: 'zuraw', odds: 0.24, herd: [2, 4], on: DRY, roam: 3.4, speed: 0.3, shy: 3.4, home: ['bagna', 'sakura', 'step']},
  {kind: 'zaba', odds: 0.5, herd: [2, 4], on: DRY, roam: 1.6, speed: 0.5, shy: 1.8, home: ['bagna', 'dzungla']},
  {kind: 'czapla', odds: 0.2, herd: [1, 2], on: DRY, roam: 3, speed: 0.25, shy: 3, home: ['bagna', 'dzungla']},
  {kind: 'wilk', odds: 0.13, herd: [2, 4], on: DRY, roam: 7, speed: 0.85, shy: 0, home: ['tajga', 'puszcza', 'tundra']},
  {kind: 'renifer', odds: 0.2, herd: [3, 6], on: DRY, roam: 5, speed: 0.5, shy: 3.6, home: ['tundra', 'tajga']},
  {kind: 'lisPolarny', odds: 0.24, herd: [1, 2], on: DRY, roam: 5, speed: 0.75, shy: 3, home: ['tundra', 'lodowiec']},
  {kind: 'irbis', odds: 0.08, herd: [1, 1], on: DRY, roam: 6, speed: 0.6, shy: 4, home: ['tundra', 'lodowiec']},
  {kind: 'niedzwiedzPolarny', odds: 0.12, herd: [1, 2], on: DRY, roam: 5, speed: 0.4, shy: 0, home: ['lodowiec']},
  {kind: 'pingwin', odds: 0.34, herd: [4, 9], on: DRY, roam: 2.4, speed: 0.22, shy: 1.6, home: ['lodowiec']},
  {kind: 'foka', odds: 0.2, herd: [2, 4], on: DRY, roam: 1.4, speed: 0.12, shy: 0, home: ['lodowiec']},
  {kind: 'kon', odds: 0.2, herd: [3, 6], on: DRY, roam: 7, speed: 1.1, shy: 4.6, home: ['step', 'lawenda']},
  {kind: 'bizon', odds: 0.16, herd: [2, 5], on: DRY, roam: 4, speed: 0.35, shy: 0, home: ['step', 'puszcza']},
  {kind: 'zyrafa', odds: 0.15, herd: [2, 3], on: DRY, roam: 5, speed: 0.45, shy: 0, home: ['sawanna'], size: 1.3},
  {kind: 'slon', odds: 0.12, herd: [2, 4], on: DRY, roam: 5, speed: 0.38, shy: 0, home: ['sawanna'], size: 1.3},
  {kind: 'zebra', odds: 0.2, herd: [3, 6], on: DRY, roam: 6, speed: 0.8, shy: 4, home: ['sawanna']},
  {kind: 'antylopa', odds: 0.18, herd: [3, 6], on: DRY, roam: 6, speed: 0.95, shy: 4.6, home: ['sawanna']},
  {kind: 'lew', odds: 0.1, herd: [1, 3], on: DRY, roam: 4, speed: 0.35, shy: 0, home: ['sawanna']},
  {kind: 'strus', odds: 0.14, herd: [2, 4], on: DRY, roam: 7, speed: 1.2, shy: 4, home: ['sawanna', 'solnisko']},
  {kind: 'wielblad', odds: 0.17, herd: [2, 4], on: DRY, roam: 5, speed: 0.4, shy: 0, home: ['pustynia', 'solnisko'], size: 1.15},
  {kind: 'fenek', odds: 0.26, herd: [1, 3], on: DRY, roam: 4.5, speed: 0.85, shy: 3.4, home: ['pustynia']},
  {
    kind: 'jaszczurka',
    odds: 0.5,
    herd: [1, 3],
    on: DRY,
    roam: 2.6,
    speed: 0.75,
    shy: 2.4,
    home: ['pustynia', 'kanion', 'wulkan', 'solnisko']
  },
  {kind: 'puma', odds: 0.1, herd: [1, 1], on: DRY, roam: 6, speed: 0.6, shy: 4, home: ['kanion', 'wulkan']},
  {kind: 'panda', odds: 0.24, herd: [1, 3], on: DRY, roam: 2.4, speed: 0.2, shy: 0, home: ['bambus']},
  {kind: 'pandaRuda', odds: 0.24, herd: [1, 2], on: DRY, roam: 4, speed: 0.55, shy: 2.8, home: ['bambus']},
  {kind: 'sika', odds: 0.24, herd: [2, 5], on: DRY, roam: 4, speed: 0.5, shy: 2.4, home: ['sakura', 'bambus']},
  {kind: 'paw', odds: 0.16, herd: [1, 2], on: DRY, roam: 2.4, speed: 0.22, shy: 0, home: ['sakura', 'lawenda']},
  {kind: 'malpa', odds: 0.34, herd: [2, 5], on: DRY, roam: 3.4, speed: 0.75, shy: 2.8, home: ['dzungla', 'tropiki']},
  {kind: 'tygrys', odds: 0.1, herd: [1, 1], on: DRY, roam: 6, speed: 0.5, shy: 0, home: ['dzungla']},
  {kind: 'tapir', odds: 0.14, herd: [1, 2], on: DRY, roam: 3.6, speed: 0.32, shy: 3, home: ['dzungla']},
  {kind: 'flaming', odds: 0.3, herd: [4, 9], on: DRY, roam: 2.2, speed: 0.22, shy: 3, home: ['tropiki', 'solnisko']},
  {kind: 'krab', odds: 0.7, herd: [2, 5], on: [Terrain.BEACH], roam: 1.8, speed: 0.6, shy: 2, home: ['tropiki']},
  {kind: 'zolw', odds: 0.3, herd: [1, 2], on: [Terrain.BEACH], roam: 1.4, speed: 0.08, shy: 0, home: ['tropiki']},
  {
    kind: 'sep',
    odds: 0.12,
    herd: [2, 3],
    on: DRY,
    roam: 0,
    speed: 0,
    shy: 0,
    home: ['pustynia', 'kanion', 'sawanna', 'solnisko', 'wulkan']
  },
  {kind: 'papuga', odds: 0.3, herd: [2, 4], on: DRY, roam: 0, speed: 0, shy: 0, home: ['dzungla', 'tropiki']},
  {kind: 'ara', odds: 0.2, herd: [1, 3], on: DRY, roam: 0, speed: 0, shy: 0, home: ['dzungla', 'tropiki']},
  {kind: 'mewa', odds: 0.3, herd: [2, 4], on: DRY, roam: 0, speed: 0, shy: 0, home: ['tropiki', 'lodowiec']}
]
const BIRDS: ReadonlySet<Kind> = new Set<Kind>(['sep', 'papuga', 'ara', 'mewa'])
/** Kto w danej krainie mieszka i pod którym numerem: numer jest częścią losu, więc sarny zostają tam, gdzie były */
export const LOCALS = Object.fromEntries(
  BIOME_IDS.map(id => [id, [...SPECIES.entries()].filter(([, s]) => s.home.includes(id))])
) as Record<BiomeId, [number, Species][]>
/** Z wysoka widać tylko duże */
const LARGE: ReadonlySet<Kind> = new Set<Kind>([
  'sarna',
  'dzik',
  'los',
  'renifer',
  'jelen',
  'sika',
  'antylopa',
  'zyrafa',
  'slon',
  'zebra',
  'lew',
  'tygrys',
  'wielblad',
  'bizon',
  'kon',
  'niedzwiedz',
  'niedzwiedzPolarny',
  'panda',
  'strus',
  'flaming',
  'zuraw',
  'pingwin',
  'foka',
  'sep'
])

interface Creature {
  species: Species
  seed: number
  /** Dom */
  x: number
  y: number
  scale: number
  /** Promień kręgu na wodzie */
  ring: number
  /** Cel wyprawy w tym okresie; puste, gdy droga jest zajęta */
  slot: number
  out: boolean
  tx: number
  ty: number
  /** O ile uciekło od swojej trasy */
  fx: number
  fy: number
  calm: number
  // Ostatnio narysowane położenie, żeby nogi zgadzały się z drogą
  px: number
  py: number
  yaw: number
  pace: number
  step: number
  head: number
  animal: Animal
  /** Potrącone przez pociąg: skąd leci, z jakim pędem i od kiedy */
  hit: {x: number; y: number; h: number; vx: number; vy: number; at: number} | null
}

/** Z czego składa się zwierzę, które właśnie przestało być w całości */
const PIECES: Partial<Record<Kind, readonly Part[]>> = {
  zajac: ['zajac'],
  jez: ['jez'],
  sarna: ['sarna', 'sarnaGlowa', 'sarnaNoga', 'sarnaNoga', 'sarnaNoga', 'sarnaNoga'],
  lis: ['lis', 'lisNoga', 'lisNoga', 'lisNoga', 'lisNoga'],
  dzik: ['dzik', 'dzikNoga', 'dzikNoga', 'dzikNoga', 'dzikNoga']
}
const piecesOf = (kind: Kind): readonly Part[] => {
  if (kind in BODIES) return [kind as BodyKind, `${kind as BodyKind}Glowa`, ...Array<Part>(4).fill(`${kind as BodyKind}Noga`)]
  return PIECES[kind] ?? [kind as Hopper]
}
/** Po tylu sekundach z lasu wychodzi następne */
const NEXT = 40

const open = (x: number, y: number, on: readonly Terrain[]): boolean => {
  const tx = Math.floor(x)
  const ty = Math.floor(y)
  return (
    world.chunks.has(chunkKey(toChunk(tx), toChunk(ty))) &&
    on.includes(world.kind(tx, ty)) &&
    !world.rail(tx, ty) &&
    !world.tram(tx, ty) &&
    !world.road(tx, ty) &&
    !world.blocked(tx, ty) &&
    !world.townAt(tx, ty)
  )
}
const WATERS: readonly Terrain[] = [RIVER, LAKE, Terrain.SEA, Terrain.OCEAN]

/** Przez tory zwierzę przebiega, ale nigdy na nich nie staje */
const across = (x: number, y: number, on: readonly Terrain[]): boolean =>
  open(x, y, on) || (world.rail(Math.floor(x), Math.floor(y)) !== 0 && !world.blocked(Math.floor(x), Math.floor(y)))

const turnTo = (from: number, to: number, by: number): number => {
  const gap = ((to - from + Math.PI * 3) % (Math.PI * 2)) - Math.PI
  return from + gap * clamp(by, 0, 1)
}

/** Ściga się z nim tylko oko: położenie, kierunek i czy właśnie idzie */
interface Step {
  x: number
  y: number
  going: boolean
}
const now: Step = {x: 0, y: 0, going: false}

/** Smugi piany i jesienne liście niesione nurtem */
class Drift {
  readonly #mesh: InstancedMesh
  readonly #material = new MeshBasicMaterial({transparent: true, opacity: 0.5, depthWrite: false})
  readonly #bits: {x: number; y: number; age: number; life: number; long: number; leaf: boolean}[] = []
  readonly #matrix = new Matrix4()
  readonly #tint = new Color()

  constructor(scene: Scene) {
    const g = new BufferGeometry()
    g.setAttribute(
      'position',
      new BufferAttribute(new Float32Array([-0.5, 0, 0, 0.1, 0, 0.5, 0.5, 0, 0, -0.5, 0, 0, 0.5, 0, 0, -0.1, 0, -0.5]), 3)
    )
    this.#mesh = new InstancedMesh(g, this.#material, 150)
    this.#mesh.frustumCulled = false
    this.#mesh.renderOrder = 2
    scene.add(this.#mesh)
    for (let i = 0; i < 150; i++) this.#bits.push({x: 0, y: 0, age: 1, life: 0, long: 1, leaf: false})
  }

  update(f: Frame): void {
    const show = env.ice.value < 0.45 && (f.stage.distance < 40 || f.stage.inside > 0.5)
    this.#mesh.visible = show
    if (!show) return
    this.#material.opacity = 0.62 - env.night.value * 0.34
    const reach = f.stage.inside > 0.5 ? 14 : 8 + f.stage.distance * 0.6
    const autumn = f.stage.year.autumn * (1 - f.stage.year.snow)
    let n = 0
    let tries = 40
    for (const b of this.#bits) {
      b.age += f.dt
      if (b.age > b.life) {
        if (tries-- <= 0) continue
        const [x, y] = [f.x + (Math.random() * 2 - 1) * reach, f.y + (Math.random() * 2 - 1) * reach]
        const kind = world.kind(Math.floor(x), Math.floor(y))
        const leaf = Math.random() < autumn * 0.55
        if (!isWater(kind) || (!leaf && kind !== RIVER) || depthAt(x, y) < 0.06) continue
        Object.assign(b, {x, y, age: 0, life: 3.5 + Math.random() * 4, long: 0.25 + Math.random() * 0.4, leaf})
      }
      const flow = flowAt(b.x, b.y)
      const speed = 0.12 + flow.force * 0.62
      b.x += flow.x * speed * f.dt
      b.y += flow.y * speed * f.dt
      if (depthAt(b.x, b.y) < 0.03) {
        b.age = b.life
        continue
      }
      const shown = Math.sin(Math.min(1, b.age / b.life) * Math.PI)
      const yaw = b.leaf ? b.long * 40 + b.age * 0.4 : Math.atan2(-flow.y, flow.x)
      if (b.leaf) size.set(0.1, 1, 0.06).multiplyScalar(Math.min(1, shown * 3))
      else size.set(b.long * (0.4 + shown * 0.6), 1, 0.05 * shown)
      this.#matrix.compose(spot.set(b.x, WATER_LEVEL + 0.022, b.y), quat.setFromEuler(euler.set(0, yaw, 0)), size)
      this.#mesh.setMatrixAt(n, this.#matrix)
      const k = 1 - env.night.value * 0.55
      if (b.leaf) this.#tint.setRGB(0.85 * k, (0.28 + b.long * 0.3) * k, 0.05 * k)
      else this.#tint.setRGB(0.93 * k, 0.98 * k, k)
      this.#mesh.setColorAt(n++, this.#tint)
    }
    this.#mesh.count = n
    this.#mesh.instanceMatrix.needsUpdate = true
    if (this.#mesh.instanceColor) this.#mesh.instanceColor.needsUpdate = true
  }
}

const WINGS = ['#f4f0dc', '#f2c53a', '#6f9fe0', '#e2703a', '#d9a7d8'].map(c => new Color(c))

/** Dzikie zwierzęta. Tylko na ekranie, ale położenie wynika z zegara i ziarna, więc wszyscy widzą to samo. */
export class Wildlife {
  readonly #cast: Cast
  readonly #drift: Drift
  readonly #cells = new Map<string, Creature[]>()
  /** Zwierzęta z ostatniej klatki */
  readonly #seen: Animal[] = []
  /** Kogo się boją: x, y, promień */
  readonly #threats: [number, number, number][] = []
  /** Czoła jadących pociągów i aut; auto nie ma numeru, bo krew na masce spłukuje deszcz */
  readonly #fronts: {x: number; y: number; angle: number; v: number; id: number | null; reach: number}[] = []
  /** Pociąg albo auto trafiło zwierzę; `gore` mówi, czy leci w kawałkach, czy w całości */
  hit: (x: number, y: number, angle: number, v: number, train: number | null) => void = () => {}
  gore = true

  constructor(scene: Scene) {
    this.#cast = new Cast(scene)
    this.#drift = new Drift(scene)
    const forget = (): void => this.#cells.clear()
    for (const event of ['chunk', 'chunk-gone', 'tiles', 'building', 'building-gone', 'station', 'station-gone'] as const)
      world.on(event, forget)
    world.on('chunk-gone', key => void livestock.delete(key))
  }

  /** Zwierzęta w promieniu, do zdjęć i płoszenia */
  near(x: number, y: number, reach: number): Animal[] {
    const close = (a: Animal): boolean => Math.hypot(a.x - x, a.y - y) <= reach
    const out = this.#seen.filter(close)
    for (const herd of livestock.values()) out.push(...herd.filter(close))
    return out
  }

  #cell(cx: number, cy: number): Creature[] {
    const key = `${cx},${cy}`
    let list = this.#cells.get(key)
    if (list) return list
    if (this.#cells.size > 400) this.#cells.clear()
    list = []
    const biome = world.biome(Math.floor((cx + 0.5) * CELL), Math.floor((cy + 0.5) * CELL))
    for (const [k, species] of LOCALS[biome]) {
      const h = hash(cx, cy, 700 + k)
      if (chance(cx, cy, 720 + k) > species.odds) continue
      const herd = species.herd[0] + (h % (species.herd[1] - species.herd[0] + 1))
      let home: [number, number] | null = null
      for (let i = 0; i < 6 && !home; i++) {
        const [x, y] = [(cx + chance(h, i, 1)) * CELL, (cy + chance(h, i, 2)) * CELL]
        if (open(x, y, species.on)) home = [x, y]
      }
      if (!home) continue
      for (let i = 0; i < herd; i++) {
        const seed = hash(h, i, 3)
        const a = i * 2.4
        const x = home[0] + Math.cos(a) * 0.7 * Math.sqrt(i)
        const y = home[1] + Math.sin(a) * 0.7 * Math.sqrt(i)
        if (!open(x, y, species.on)) continue
        let ring = 0
        if (WATERS.includes(species.on[0]!)) {
          const clear = (r: number): boolean => {
            for (let s = 0; s < 8; s++) {
              const [wx, wy] = [x + Math.cos(s * 0.785) * r, y + Math.sin(s * 0.785) * r]
              if (!open(wx, wy, WATERS) || depthAt(wx, wy) < 0.12) return false
              // Kaczki krążą w kółko i przepływałyby przez deski
              if (pierOn(world.gen, Math.floor(wx), Math.floor(wy))) return false
            }
            return true
          }
          ring = [2.2, 1.5, 0.95, 0.55].find(clear) ?? 0
          if (!ring) continue
        }
        list.push({
          species,
          seed,
          x,
          y,
          scale: 0.9 + chance(seed, 4) * 0.25,
          ring,
          slot: -1,
          out: false,
          tx: x,
          ty: y,
          fx: 0,
          fy: 0,
          calm: 9,
          px: x,
          py: y,
          yaw: chance(seed, 5) * 6.28,
          pace: 0,
          step: 0,
          head: 0,
          animal: {kind: species.kind, x, y},
          hit: null
        })
      }
    }
    this.#cells.set(key, list)
    return list
  }

  /** Wyprawa: postój w domu, droga w wylosowane miejsce, postój, powrót */
  #stroll(c: Creature, time: number): Step {
    const {roam, speed, on} = c.species
    const walk = roam / speed
    const rest = 5 + chance(c.seed, 6) * 7
    const half = walk + rest
    const t = time / 1000 + chance(c.seed, 7) * half * 2
    const slot = Math.floor(t / (half * 2))
    if (slot !== c.slot) {
      c.slot = slot
      const a = chance(c.seed, slot, 8) * 6.283
      const r = roam * (0.45 + chance(c.seed, slot, 9) * 0.55)
      c.tx = c.x + Math.cos(a) * r
      c.ty = c.y + Math.sin(a) * r
      c.out = true
      for (let i = 1; i <= 8 && c.out; i++) c.out = (i < 8 ? across : open)(c.x + ((c.tx - c.x) * i) / 8, c.y + ((c.ty - c.y) * i) / 8, on)
    }
    if (!c.out) return Object.assign(now, {x: c.x, y: c.y, going: false})
    const u = t - slot * half * 2
    const need = Math.hypot(c.tx - c.x, c.ty - c.y) / speed
    const k = u < half ? clamp((u - rest) / need, 0, 1) : 1 - clamp((u - half - rest) / need, 0, 1)
    now.x = c.x + (c.tx - c.x) * k
    now.y = c.y + (c.ty - c.y) * k
    now.going = k > 0 && k < 1
    return now
  }

  /** Ucieczka jest własna dla każdego ekranu, ale wszyscy widzą te same osoby i pociągi, więc wychodzi niemal to samo */
  #flee(c: Creature, s: Step, dt: number): void {
    const {shy, on} = c.species
    const [x, y] = [s.x + c.fx, s.y + c.fy]
    let [ax, ay] = [0, 0]
    for (const [px, py, extra] of this.#threats) {
      const d = Math.hypot(x - px, y - py)
      const r = shy + extra
      if (d >= r) continue
      ax += ((x - px) / (d || 1)) * (1.2 - d / r)
      ay += ((y - py) / (d || 1)) * (1.2 - d / r)
    }
    const force = Math.hypot(ax, ay)
    if (force > 0.02) {
      c.calm = 0
      const stride = dt * (c.species.kind === 'zajac' ? 3.4 : 2.7)
      const way = Math.atan2(ay, ax)
      for (const bend of [0, 0.7, -0.7, 1.5, -1.5]) {
        const [nx, ny] = [x + Math.cos(way + bend) * stride, y + Math.sin(way + bend) * stride]
        if (!across(nx + Math.cos(way + bend) * 0.25, ny + Math.sin(way + bend) * 0.25, on)) continue
        c.fx = nx - s.x
        c.fy = ny - s.y
        break
      }
    } else {
      c.calm += dt
      const back = Math.hypot(c.fx, c.fy)
      if (c.calm > 5 && back > 0.01) {
        const k = Math.max(0, 1 - (dt * c.species.speed) / back)
        c.fx *= k
        c.fy *= k
      }
    }
  }

  /** Przesuwa zwierzę i liczy, jak szybko idzie i w którą stronę patrzy */
  #move(c: Creature, x: number, y: number, dt: number): void {
    const [dx, dy] = [x - c.px, y - c.py]
    const d = Math.hypot(dx, dy)
    c.px = x
    c.py = y
    if (d > 2 || dt <= 0) return
    c.pace += (d / dt - c.pace) * Math.min(1, dt * 8)
    c.step += d
    if (d / dt > 0.04) c.yaw = turnTo(c.yaw, Math.atan2(-dy, dx), dt * 7)
  }

  /** Lot po uderzeniu liczony z zegara: każdy kawałek po swoim łuku, a potem leży, aż zniknie */
  #scatter(c: Creature, f: Frame): void {
    const {x, y, h, vx, vy, at} = c.hit!
    const t = (f.time - at) / 1000
    if (t > NEXT || t < 0) c.hit = null
    if (t > 9 || t < 0) return
    const parts = piecesOf(c.species.kind)
    for (const [i, part] of (this.gore ? parts : parts.slice(0, 1)).entries()) {
      const up = 2 + chance(c.seed, i, 21) * 1.8
      const air = Math.min(t, up / 3)
      const [far, side] = [0.5 + chance(c.seed, i, 22) * 0.7, (chance(c.seed, i, 23) - 0.5) * 0.7]
      const [px, py] = [x + (vx * far - vy * side) * air, y + (vy * far + vx * side) * air]
      const turn = air * (6 + i * 2)
      this.#cast
        .at(
          px,
          Math.max(h, world.ground(px, py)) + 0.03 + up * air - 3 * air * air,
          py,
          c.yaw + turn * 0.3,
          c.scale * Math.min(1, (9 - t) * 2),
          turn,
          t > up / 3 ? 1.5 : turn * 0.6
        )
        .part(part)
    }
  }

  #land(c: Creature, f: Frame): void {
    const {kind, shy} = c.species
    const cast = this.#cast
    const seconds = f.time / 1000
    if (BIRDS.has(kind)) return this.#bird(c, f, kind as Bird)
    const asleep =
      kind === 'jez' ? env.night.value < 0.35 || f.stage.year.snow > 0.3 : kind === 'zajac' ? false : f.stage.weather.storm > 0.6
    if (asleep) return
    if (c.hit) {
      this.#scatter(c, f)
      return
    }
    const s = this.#stroll(c, f.time)
    if (shy) this.#flee(c, s, f.dt)
    const [x, y] = [s.x + c.fx, s.y + c.fy]
    this.#move(c, x, y, f.dt)
    const train = this.#fronts.find(t => struck(t, t.v, x, y, t.reach))
    if (train) {
      const force = 1 + Math.min(train.v, 12) * 0.32
      c.hit = {x, y, h: world.ground(x, y), vx: Math.cos(train.angle) * force, vy: Math.sin(train.angle) * force, at: f.time}
      c.fx = c.fy = 0
      this.hit(x, y, train.angle, train.v, train.id)
      return
    }
    this.#show(c.animal, x, y)
    const run = clamp(c.pace / 2, 0, 1)
    const swing = Math.min(0.75, c.pace * 0.55) * (c.pace > 0.05 ? 1 : 0)
    const ground = world.ground(x, y)
    const still = 1 - smooth(0.05, 0.25, c.pace)

    if (kind in BODIES) return this.#beast(c, x, ground, y, seconds, f.dt, run, swing, still)
    if (kind in ZOO) return this.#small(c, kind as Hopper, x, ground, y, seconds, run)
    if (kind === 'zajac') {
      const hop = Math.abs(Math.sin(c.step * 5.4))
      cast
        .at(x, ground + hop * 0.07 * Math.min(1, c.pace * 1.6), y, c.yaw, c.scale * 1.15, Math.cos(c.step * 5.4) * 0.28 * run)
        .part('zajac')
      return
    }
    if (kind === 'jez') {
      cast.at(x, ground + Math.abs(Math.sin(seconds * 9)) * 0.004, y, c.yaw, 1.15, 0, Math.sin(seconds * 9) * 0.05).part('jez')
      return
    }
    if (kind === 'sarna') {
      const male = c.seed % 3 === 0
      const graze = still * smooth(-0.2, 0.3, Math.sin(seconds / 2.6 + c.seed)) * (c.calm > 2 ? 1 : 0)
      c.head += (graze - c.head) * Math.min(1, f.dt * 3)
      const beat = c.step * 6.5
      cast.at(x, ground + Math.abs(Math.sin(beat * 0.5)) * 0.07 * run, y, c.yaw, c.scale, Math.sin(beat) * 0.09 * run).part('sarna')
      cast.part(male ? 'koziolGlowa' : 'sarnaGlowa', 0.14, 0.33, 0, 0, -c.head * 1.75 + Math.sin(beat) * 0.12 * run)
      for (const [i, lx] of [0.1, 0.1, -0.13, -0.13].entries())
        cast.part('sarnaNoga', lx, 0.26, i % 2 ? 0.038 : -0.038, 0, Math.sin(beat + (i === 0 || i === 3 ? 0 : 3.14)) * swing)
      return
    }
    if (kind === 'lis') {
      const beat = c.step * 11
      cast.at(x, ground + Math.abs(Math.sin(beat * 0.5)) * 0.03 * run, y, c.yaw, c.scale * 1.1, Math.sin(beat) * 0.08 * run).part('lis')
      for (const [i, lx] of [0.07, 0.07, -0.08, -0.08].entries())
        cast.part('lisNoga', lx, 0.11, i % 2 ? 0.024 : -0.024, 0, Math.sin(beat + (i === 0 || i === 3 ? 0 : 3.14)) * swing)
      return
    }
    // Dzik, a za nim sznureczek pasiastych
    const beat = c.step * 10
    const legs = (k: number): void => {
      for (const [i, lx] of [0.08, 0.08, -0.12, -0.12].entries())
        cast.part('dzikNoga', lx, 0.14, i % 2 ? 0.044 : -0.044, 0, Math.sin(beat * k + (i === 0 || i === 3 ? 0 : 3.14)) * swing)
    }
    cast.at(x, ground, y, c.yaw, c.scale * 1.2, -still * 0.13 * (0.5 + 0.5 * Math.sin(seconds * 1.3 + c.seed))).part('dzik')
    legs(1)
    const young = 3 + (c.seed % 3)
    for (let i = 0; i < young; i++) {
      const late = this.#stroll(c, f.time - 900 - i * 750)
      const a = c.seed + i * 1.9
      const px = late.x + c.fx + Math.cos(a) * 0.3
      const py = late.y + c.fy + Math.sin(a) * 0.3
      cast
        .at(
          px,
          world.ground(px, py) + Math.abs(Math.sin(seconds * 7 + i)) * 0.02 * Math.min(1, c.pace * 3),
          py,
          c.yaw + Math.sin(seconds * 0.6 + i * 2) * 0.5 * still,
          0.52
        )
        .part('warchlak')
      legs(2)
    }
  }

  /** Czworonóg z krainy: krok, bieg, a na postoju skubanie trawy */
  #beast(c: Creature, x: number, ground: number, y: number, seconds: number, dt: number, run: number, swing: number, still: number): void {
    const cast = this.#cast
    const kind = c.species.kind as BodyKind
    const b: Body = BODIES[kind]
    // Młode: co trzecie w stadzie jest o połowę mniejsze
    const scale = c.scale * (c.species.size ?? 1) * (c.species.herd[1] > 2 && c.seed % 3 === 1 ? 0.6 : 1)
    const beat = (c.step * 2) / Math.max(0.12, b.legs * scale)
    const eats = still * smooth(-0.1, 0.4, Math.sin(seconds / 3 + c.seed)) * (c.calm > 2 ? 1 : 0)
    c.head += (eats - c.head) * Math.min(1, dt * 2.5)
    const bounce = Math.abs(Math.sin(beat * 0.5)) * b.legs * 0.16 * run
    cast.at(x, ground + bounce * scale, y, c.yaw, scale, Math.sin(beat) * 0.07 * run).part(kind)
    const [nx, ny] = b.neck
    // Długa szyja schyla się wolniej i mniej, bo inaczej żyrafa robiłaby fikołka
    const bow = Math.min(1.5, (0.34 / Math.max(0.2, ny)) * 1.5)
    cast.part(
      `${kind}Glowa`,
      nx,
      ny,
      0,
      Math.sin(seconds * 0.6 + c.seed) * 0.12 * (1 - c.head),
      -c.head * bow + Math.sin(beat) * 0.08 * run
    )
    const [front, side] = [b.long * 0.62, b.wide * 0.6]
    for (let i = 0; i < 4; i++)
      cast.part(
        `${kind}Noga`,
        i < 2 ? front : -front,
        b.legs,
        i % 2 ? side : -side,
        0,
        Math.sin(beat + (i === 0 || i === 3 ? 0 : 3.14)) * swing
      )
  }

  /** Reszta menażerii w jednym kawałku: kołysze się, podskakuje albo drepcze bokiem */
  #small(c: Creature, kind: Hopper, x: number, ground: number, y: number, seconds: number, run: number): void {
    const cast = this.#cast
    const moving = Math.min(1, c.pace * 3)
    const idle = Math.sin(seconds * 0.7 + c.seed)
    let [up, pitch, roll, yaw] = [0, 0, 0, c.yaw]
    let scale = c.scale
    if (kind === 'pingwin') {
      roll = Math.sin(c.step * 26) * 0.16 * moving
      yaw += idle * 0.3 * (1 - moving)
      scale *= c.seed % 4 === 1 ? 0.7 : 1.1
    } else if (kind === 'foka') {
      pitch = Math.sin(c.step * 30) * 0.08 * moving + idle * 0.05
      scale *= 1.15
    } else if (kind === 'zaba' || kind === 'malpa') {
      const hop = Math.abs(Math.sin(c.step * (kind === 'zaba' ? 7 : 9)))
      up = hop * (kind === 'zaba' ? 0.13 : 0.07) * moving
      pitch = Math.cos(c.step * 9) * 0.2 * moving
      scale *= kind === 'zaba' ? 1.2 : 1.15
    } else if (kind === 'krab') {
      // Bokiem, bo przodem nie wypada
      yaw += Math.PI / 2
      up = Math.abs(Math.sin(c.step * 40)) * 0.012
    } else if (kind === 'zolw') roll = Math.sin(seconds * 2) * 0.05 * moving
    else {
      // Brodzące ptaki i struś: dziobią ziemię, gdy stoją
      pitch =
        -(Math.max(0, Math.sin(seconds * 0.8 + c.seed * 1.7)) ** 8) * (kind === 'paw' ? 0.25 : 0.62) * (1 - moving) +
        Math.sin(c.step * 12) * 0.05 * moving
      up = Math.abs(Math.sin(c.step * 9)) * 0.03 * run
    }
    cast.at(x, ground + up, y, yaw, scale, pitch, roll).part(kind)
  }

  /** Sępy i mewy krążą na jednym poziomie, papugi latają parami nisko nad koronami */
  #bird(c: Creature, f: Frame, kind: Bird): void {
    if (f.stage.weather.storm > 0.5 || env.night.value > 0.7) return
    const seconds = f.time / 1000 + chance(c.seed, 6) * 60
    const soar = kind === 'sep' || kind === 'mewa'
    const r = soar ? 4 + chance(c.seed, 7) * 3.5 : 3 + chance(c.seed, 7) * 3
    const w = ((soar ? 1.5 : 2.4) / r) * (c.seed & 1 ? 1 : -1)
    const a = seconds * w
    // Ósemka zamiast koła, żeby nie latały jak na karuzeli
    const [x, y] = [c.x + Math.cos(a) * r, c.y + Math.sin(a * (soar ? 1 : 2)) * r * (soar ? 1 : 0.55)]
    const next = a + 0.05 * Math.sign(w)
    const yaw = Math.atan2(
      -(Math.sin(next * (soar ? 1 : 2)) - Math.sin(a * (soar ? 1 : 2))) * (soar ? 1 : 0.55),
      Math.cos(next) - Math.cos(a)
    )
    const high =
      Math.max(0, world.ground(x, y)) + (kind === 'sep' ? 5.2 : kind === 'mewa' ? 3.4 : 2.5) + Math.sin(seconds * 0.5 + c.seed) * 0.35
    const beat = soar
      ? Math.sin(seconds * 3) * 0.18 * smooth(0.2, 0.8, Math.sin(seconds * 0.4 + c.seed)) + 0.1
      : Math.sin(seconds * 15) * 0.75
    this.#show(c.animal, x, y)
    this.#cast.at(x, high, y, yaw, c.scale * (soar ? 1.5 : 1.35), 0, w > 0 ? 0.22 : -0.22)
    this.#cast.part(kind).part(`${kind}Lewe`, 0.01, 0.01, -0.03, beat).part(`${kind}Prawe`, 0.01, 0.01, 0.03, -beat)
  }

  /** Bocian: stoi w gnieździe, leci na łąkę, brodzi za żabami i wraca */
  #stork(c: Creature, f: Frame): void {
    const cast = this.#cast
    const {season} = f.stage.year
    cast.at(c.x, world.ground(c.x, c.y), c.y, c.seed).part('gniazdo')
    if (season === 'jesien' || season === 'zima') return
    const T = 46
    const t = f.time / 1000 + chance(c.seed, 7) * T
    const slot = Math.floor(t / T)
    const u = t - slot * T
    let [mx, my] = [c.x, c.y]
    for (let i = 0; i < 5; i++) {
      const a = chance(c.seed, slot, i) * 6.283
      const r = 3 + chance(c.seed, slot, i + 9) * 3.5
      const [x, y] = [c.x + Math.cos(a) * r, c.y + Math.sin(a) * r]
      if (!open(x, y, [GRASS, HILL, FIELD])) continue
      ;[mx, my] = [x, y]
      break
    }
    const top = world.ground(c.x, c.y) + 1.3
    const stays = env.night.value > 0.5 || f.stage.weather.rain > 0.5 || mx === c.x
    const flight = u < 14 ? 0 : u < 19 ? (u - 14) / 5 : u < 38 ? 1 : u < 43 ? 1 - (u - 38) / 5 : 0
    if (stays || flight === 0) {
      cast
        .at(c.x, top, c.y, chance(c.seed, slot) * 6.28 + Math.sin(t * 0.3) * 0.3, 1.1, Math.max(0, Math.sin(t * 0.9)) ** 12 * 0.5)
        .part('bocian')
      this.#show(c.animal, c.x, c.y)
      return
    }
    if (flight === 1) {
      const wade = u - 19
      const a = c.seed + Math.floor(wade / 5) * 1.3
      const x = mx + Math.cos(a) * (wade % 5) * 0.05
      const y = my + Math.sin(a) * (wade % 5) * 0.05
      const peck = Math.max(0, Math.sin(wade * 1.4)) ** 6
      cast.at(x, world.ground(x, y), y, -a, 1.1, -peck * 0.75).part('bocian')
      this.#show(c.animal, x, y)
      return
    }
    // Łagodny łuk: nad gniazdem i nad łąką zwalnia
    const k = smooth(0, 1, flight)
    const side = Math.sin(flight * Math.PI) * 1.8
    const l = Math.hypot(mx - c.x, my - c.y) || 1
    const [nx, ny] = [-(my - c.y) / l, (mx - c.x) / l]
    const x = c.x + (mx - c.x) * k + nx * side
    const y = c.y + (my - c.y) * k + ny * side
    const high = top + (world.ground(mx, my) - top) * k + Math.sin(flight * Math.PI) * 1.5 + 0.1
    this.#move(c, x, y, f.dt)
    const beat = Math.sin(t * 9) * (0.45 + 0.35 * Math.sin(flight * Math.PI))
    cast.at(x, high, y, c.yaw, 1.15, u < 19 ? 0.16 - flight * 0.3 : 0.2 - (1 - flight) * 0.35)
    cast.part('bocianLot').part('bocianLewe', 0.01, 0.02, -0.03, beat).part('bocianPrawe', 0.01, 0.02, 0.03, -beat)
    this.#show(c.animal, x, y)
  }

  /** Krąg po wodzie, trochę nierówny; `late` w sekundach daje orszak płynący tym samym śladem */
  #circle(c: Creature, seconds: number): Step {
    const w = (c.species.speed / c.ring) * (c.seed & 1 ? 1 : -1)
    const a = seconds * w + chance(c.seed, 8) * 6.28
    const r = c.ring * (0.74 + 0.24 * Math.sin(a * 1.7 + c.seed))
    now.x = c.x + Math.cos(a) * r
    now.y = c.y + Math.sin(a) * r
    return now
  }

  #ducks(c: Creature, f: Frame): void {
    if (env.ice.value > 0.55) return
    const cast = this.#cast
    const seconds = f.time / 1000
    const family = c.seed % 4 === 0 ? 2 : 4 + (c.seed % 3)
    for (let i = 0; i < family; i++) {
      const late = i * (0.24 / c.species.speed) * (i ? 1.15 : 1)
      const {x, y} = this.#circle(c, seconds - late - 0.2)
      const ahead = this.#circle(c, seconds - late)
      const yaw = Math.atan2(-(ahead.y - y), ahead.x - x)
      if (!i) this.#show(c.animal, x, y)
      const old = i === 0 || family === 2
      // Kuper do góry: kaczka szuka obiadu
      const dive = old ? smooth(0.86, 0.95, Math.sin(seconds * 0.45 + c.seed + i * 2)) : 0
      const bob = Math.sin(seconds * 2.1 + i * 1.3) * 0.006
      cast.at(x, WATER_LEVEL + 0.012 + bob - dive * 0.03, y, yaw, old ? 1.25 : 0.68, -dive * 1.25, Math.sin(seconds * 1.7 + i) * 0.05)
      cast.part(i === 0 && family !== 2 ? 'kaczka' : old ? (i ? 'kaczka' : 'kaczor') : 'kaczatko')
    }
  }

  #shoal(c: Creature, f: Frame): void {
    const cast = this.#cast
    const seconds = f.time / 1000
    const carp = c.seed % 3 === 0
    const n = carp ? 4 : 8
    for (let i = 0; i < n; i++) {
      const late = i * 0.31
      const {x, y} = this.#circle(c, seconds - late - 0.15)
      const ahead = this.#circle(c, seconds - late)
      const yaw = Math.atan2(-(ahead.y - y), ahead.x - x)
      const a = c.seed + i * 2.4
      const r = Math.min(0.2, c.ring * 0.2) * Math.sqrt(i)
      const [px, py] = [x + Math.cos(a) * r, y + Math.sin(a) * r]
      const deep = depthAt(px, py)
      if (deep < 0.09) continue
      cast
        .at(px, WATER_LEVEL - Math.min(0.24, deep * 0.45), py, yaw + Math.sin(seconds * 7 + i * 2) * 0.2, carp ? 1.35 : 0.95)
        .part(carp ? 'karp' : 'ryba')
    }
    if (env.ice.value > 0.4) return
    // Raz na jakiś czas ryba wyskakuje, i to zawsze w tym samym miejscu u wszystkich
    const T = 9
    const t = seconds + chance(c.seed, 11) * T
    const slot = Math.floor(t / T)
    const u = (t - slot * T) / 0.85
    if (u > 1.5 || chance(c.seed, slot, 12) > 0.55) return
    const a = chance(c.seed, slot, 13) * 6.28
    const [x0, y0] = [c.x + Math.cos(a) * c.ring * 0.5, c.y + Math.sin(a) * c.ring * 0.5]
    const way = a + 2
    const long = 0.45
    if (u < 1) {
      cast.at(
        x0 + Math.cos(way) * long * (u - 0.5),
        WATER_LEVEL + Math.sin(u * Math.PI) * 0.42 - 0.03,
        y0 + Math.sin(way) * long * (u - 0.5),
        -way,
        1.7,
        Math.cos(u * Math.PI) * 1.1,
        Math.sin(u * 9) * 0.3
      )
      cast.part(carp ? 'karp' : 'ryba')
    }
    for (const [from, side] of [
      [0, -0.5],
      [0.92, 0.5]
    ] as const) {
      const v = (u - from) / 0.5
      if (v <= 0 || v >= 1) continue
      cast
        .at(x0 + Math.cos(way) * long * side, WATER_LEVEL - 0.01 - v * v * 0.09, y0 + Math.sin(way) * long * side, 0, 0.45 + v * 0.9)
        .part('plusk')
    }
  }

  #butterfly(c: Creature, f: Frame): void {
    const {year, weather} = f.stage
    const warm = 1 - year.autumn - year.bare
    if (warm < 0.5 || weather.rain > 0.1 || env.night.value > 0.4) return
    const t = f.time / 1000 + (c.seed % 100)
    const x = c.x + Math.sin(t * 0.43) * 1.6 + Math.sin(t * 1.7) * 0.25
    const y = c.y + Math.cos(t * 0.37) * 1.6 + Math.cos(t * 1.9) * 0.25
    const yaw = Math.atan2(Math.sin(t * 0.37) * 0.59, Math.cos(t * 0.43) * 0.69)
    const beat = 0.25 + Math.abs(Math.sin(t * 11)) * 1.15
    const tint = WINGS[c.seed % WINGS.length]
    this.#cast.at(x, world.ground(x, y) + 0.24 + Math.sin(t * 2.1) * 0.08 + Math.sin(t * 5) * 0.03, y, yaw, 1.05, 0.2)
    this.#cast.part('motylLewe', 0, 0, 0, beat, 0, 1, tint).part('motylPrawe', 0, 0, 0, -beat, 0, 1, tint)
  }

  /** Klucz ptaków krąży wysoko nad okolicą */
  #flocks(f: Frame): void {
    if (env.night.value > 0.5 || f.stage.weather.storm > 0.3 || f.stage.weather.rain > 0.6) return
    const cast = this.#cast
    const seconds = f.time / 1000
    const wide = 56
    for (let cx = Math.floor(f.x / wide) - 1; cx <= Math.floor(f.x / wide) + 1; cx++) {
      for (let cy = Math.floor(f.y / wide) - 1; cy <= Math.floor(f.y / wide) + 1; cy++) {
        const seed = hash(cx, cy, 900)
        if (seed % 100 > 62) continue
        const r = 15 + chance(seed, 1) * 13
        const w = (1.9 / r) * (seed & 1 ? 1 : -1)
        const a = seconds * w + chance(seed, 2) * 6.28
        const [ox, oy] = [(cx + 0.5) * wide, (cy + 0.5) * wide]
        const yaw = -(a + (w > 0 ? Math.PI / 2 : -Math.PI / 2))
        const [fx, fy] = [Math.cos(yaw), -Math.sin(yaw)]
        const n = 7 + (seed % 5)
        for (let i = 0; i < n; i++) {
          const row = Math.ceil(i / 2)
          const side = i % 2 ? -1 : 1
          const [back, out] = [row * 0.52 + chance(seed, i, 3) * 0.12, row * side * 0.46]
          const x = ox + Math.cos(a) * r - fx * back - fy * out
          const y = oy + Math.sin(a) * r - fy * back + fx * out
          if (Math.abs(x - f.x) > 60 || Math.abs(y - f.y) > 60) continue
          // Kilka machnięć, potem szybowanie
          const glide = smooth(-0.1, 0.5, Math.sin(seconds * 0.9 + i * 0.35))
          const beat = Math.sin(seconds * 10 + i * 1.7) * 0.75 * glide + 0.12
          cast.at(x, 7.4 + chance(seed, 4) * 1.6 + Math.sin(seconds * 0.8 + i) * 0.12, y, yaw, 1.7, 0, w > 0 ? 0.14 : -0.14)
          cast.part('ptak').part('ptakLewe', 0.01, 0.01, -0.016, beat).part('ptakPrawe', 0.01, 0.01, 0.016, -beat)
        }
      }
    }
  }

  #show(a: Animal, x: number, y: number): void {
    a.x = x
    a.y = y
    this.#seen.push(a)
  }

  update(f: Frame): void {
    const {stage} = f
    this.#seen.length = 0
    this.#cast.begin()
    this.#drift.update(f)
    const inside = stage.inside > 0.5
    this.#threats.length = this.#fronts.length = 0
    for (const p of world.players.values()) if (p.info.riding === null) this.#threats.push([p.x, p.y, p.run ? 1 : 0])
    if (inside && !world.players.size) this.#threats.push([f.x, f.y, 0])
    for (const t of world.moving.values()) {
      if (t.motion.v < 0.1) continue
      const p = poseAt(t.motion, t.lag)
      this.#threats.push([p.x, p.y, 0.8])
      if (t.motion.v > 1.5) this.#fronts.push({x: p.x, y: p.y, angle: p.angle, v: t.motion.v, id: t.id, reach: 0.32})
    }
    for (const a of world.autos.values()) {
      const v = Math.abs(a.v)
      if (!a.info.driver || v < 0.5 || Math.hypot(a.x - f.x, a.y - f.y) > 50) continue
      this.#threats.push([a.x, a.y, 0.3 + v * 0.1])
      if (v < RUN_OVER) continue
      const angle = a.v < 0 ? a.angle + Math.PI : a.angle
      const {front, half} = sizeOf(a.info.type)
      this.#fronts.push({x: a.x + Math.cos(angle) * front, y: a.y + Math.sin(angle) * front, angle, v, id: null, reach: half + 0.08})
    }
    const reach = inside ? 34 : Math.min(44, 12 + stage.distance * 0.85)
    // Z wysoka mały zwierzak ma dwa piksele
    const small = inside || stage.distance < 34
    if (stage.high || stage.distance < 40) {
      for (let cx = Math.floor((f.x - reach) / CELL); cx <= Math.floor((f.x + reach) / CELL); cx++) {
        for (let cy = Math.floor((f.y - reach) / CELL); cy <= Math.floor((f.y + reach) / CELL); cy++) {
          for (const c of this.#cell(cx, cy)) {
            const {kind} = c.species
            if (kind === 'kaczka') this.#ducks(c, f)
            else if (kind === 'bocian') this.#stork(c, f)
            else if (kind === 'lawica') {
              if (small) this.#shoal(c, f)
            } else if (kind === 'motyl') {
              if (inside || stage.distance < 24) this.#butterfly(c, f)
            } else if (small || LARGE.has(kind)) this.#land(c, f)
          }
        }
      }
    }
    this.#flocks(f)
    this.#cast.end()
  }
}

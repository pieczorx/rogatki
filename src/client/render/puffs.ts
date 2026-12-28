import {Color, InstancedMesh, Matrix4, Quaternion, type Scene, Vector3} from 'three'
import {env} from './env.ts'
import {Shape, WORLD} from './kit.ts'

/** kłąb = dym i kurz, iskra świeci i leci smugą, liść wiruje, płatek to sypki śnieg */
export type PuffKind = 'klab' | 'iskra' | 'lisc' | 'platek'

export interface PuffOptions {
  color?: string
  size?: number
  /** Ile razy urośnie, zanim zniknie; mniej niż 1 = maleje */
  grow?: number
  life?: number
  vx?: number
  vy?: number
  vz?: number
  fall?: number
  kind?: PuffKind
  /** Jak mocno niesie go wiatr, 0-1; bez podania dym leci z wiatrem, a odłamki nie */
  drift?: number
}

interface Puff {
  x: number
  y: number
  z: number
  vx: number
  vy: number
  vz: number
  /** Ciążenie: dodatnie ciągnie w dół */
  fall: number
  age: number
  life: number
  size: number
  grow: number
  drift: number
  turn: number
  kind: PuffKind
  pool: Pool
  color: Color
}

/** Jedna siatka na wszystkie kopie danego kształtu */
class Pool {
  readonly mesh: InstancedMesh
  readonly most: number
  n = 0
  alive = 0

  constructor(scene: Scene, shape: Shape, most: number, shadow: boolean) {
    this.most = most
    this.mesh = new InstancedMesh(shape.build(), WORLD, most)
    this.mesh.frustumCulled = false
    this.mesh.castShadow = shadow
    this.mesh.receiveShadow = shadow
    this.mesh.count = 0
    this.mesh.visible = false
    this.mesh.setColorAt(0, new Color('#fff'))
    scene.add(this.mesh)
  }
}

const blob = (detail: 0 | 1, jag: number): Shape =>
  new Shape().look({season: 'czysty'}).ico(0, 0, 0, 0.5, '#ffffff', {detail, jag, seed: 3})

/** Wydłużony romb: iskra leci w stronę +X i świeci także w dzień */
function spark(): Shape {
  const s = new Shape().look({season: 'czysty', neon: 1})
  const ring = [
    [0, 0.16, 0],
    [0, 0, 0.16],
    [0, -0.16, 0],
    [0, 0, -0.16]
  ] as const
  for (let i = 0; i < 4; i++) {
    const a = ring[i]!
    const b = ring[(i + 1) % 4]!
    s.tri([0.5, 0, 0], a, b, '#ffffff').tri([-0.7, 0, 0], b, a, '#ffffff')
  }
  return s
}

/** Listek złamany wzdłuż żyłki, dwustronny */
function leaf(): Shape {
  const s = new Shape().look({season: 'czysty'})
  for (const z of [0.26, -0.26]) {
    const q = [
      [-0.5, 0, 0],
      [0.02, 0.12, z],
      [0.5, 0, 0]
    ] as const
    s.tri(q[0], q[1], q[2], '#ffffff').tri(q[2], q[1], q[0], '#ffffff')
  }
  return s
}

const colors = new Map<string, Color>()
const paint = (c: string): Color => {
  let made = colors.get(c)
  if (!made) colors.set(c, (made = new Color(c)))
  return made
}

const AXIS = new Vector3(0.5, 0.8, 0.3).normalize()
const EAST = new Vector3(1, 0, 0)
/** Średnica kłębu najwyżej taka część odległości od kamery */
const NAJBLIZEJ = 0.2

/** Kłęby dymu, kurz, iskry, liście i konfetti: wszystko, co się na chwilę pojawia i znika */
export class Puffs {
  /** Skąd patrzy kamera: z oczu i zza pleców jeden kłąb potrafiłby zasłonić cały świat */
  readonly eye = new Vector3(0, 1e4, 0)
  readonly #big: Pool
  readonly #small: Pool
  readonly #sparks: Pool
  readonly #leaves: Pool
  readonly #list: Puff[] = []
  readonly #spare: Puff[] = []
  readonly #matrix = new Matrix4()
  readonly #turn = new Quaternion()
  readonly #at = new Vector3()
  readonly #size = new Vector3()
  readonly #way = new Vector3()
  readonly #tone = new Color()

  constructor(scene: Scene) {
    this.#big = new Pool(scene, blob(1, 0.16), 420, true)
    this.#small = new Pool(scene, blob(0, 0.1), 500, false)
    this.#sparks = new Pool(scene, spark(), 260, false)
    this.#leaves = new Pool(scene, leaf(), 220, false)
  }

  add(x: number, y: number, z: number, o: PuffOptions = {}): void {
    const {kind = 'klab', size = 0.2, grow = 2.4} = o
    // Z drobiny nikt nie zobaczy osiemdziesięciu ścianek
    const pool =
      kind === 'iskra' ? this.#sparks : kind === 'lisc' ? this.#leaves : size * Math.max(1, grow) > 0.24 ? this.#big : this.#small
    if (pool.alive >= pool.most) {
      const oldest = this.#list.findIndex(p => p.pool === pool)
      if (oldest >= 0) this.#drop(oldest)
    }
    const p = this.#spare.pop() ?? ({color: new Color()} as Puff)
    p.x = x
    p.y = y
    p.z = z
    p.vx = o.vx ?? 0
    p.vy = o.vy ?? 0.8
    p.vz = o.vz ?? 0
    p.fall = o.fall ?? 0
    p.age = 0
    p.life = o.life ?? 1.4
    p.size = size
    p.grow = grow
    p.kind = kind
    p.pool = pool
    p.turn = Math.random() * 6.28
    p.drift = o.drift ?? (kind === 'klab' && p.fall <= 0 ? 0.55 : kind === 'lisc' || kind === 'platek' ? 0.7 : 0)
    p.color.copy(paint(o.color ?? '#f4f4f8'))
    pool.alive++
    this.#list.push(p)
  }

  /** Rozprysk we wszystkie strony */
  burst(x: number, y: number, z: number, count: number, force: number, tones: readonly string[], o: PuffOptions = {}): void {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2
      const f = force * (0.4 + Math.random() * 0.6)
      this.add(x, y, z, {
        ...o,
        color: tones[i % tones.length]!,
        vx: Math.cos(a) * f + (o.vx ?? 0),
        vz: Math.sin(a) * f + (o.vz ?? 0),
        vy: (o.vy ?? 1.6) * (0.5 + Math.random()),
        life: (o.life ?? 0.9) * (0.7 + Math.random() * 0.6)
      })
    }
  }

  #drop(i: number): void {
    const p = this.#list[i]!
    p.pool.alive--
    this.#spare.push(p)
    // Kolejność jest ważna tylko przy wypychaniu najstarszych, a ta i tak zostaje mniej więcej zachowana
    const last = this.#list.pop()!
    if (last !== p) this.#list[i] = last
  }

  update(dt: number): void {
    const pools = [this.#big, this.#small, this.#sparks, this.#leaves]
    for (const p of pools) p.n = 0
    const wind = env.wind.value
    const blow = 0.35 + wind.y * 1.5
    const time = env.time.value
    for (let i = this.#list.length - 1; i >= 0; i--) {
      const p = this.#list[i]!
      p.age += dt
      if (p.age >= p.life) {
        this.#drop(i)
        continue
      }
      if (p.drift) {
        // Dym najpierw leci siłą komina, a dopiero potem przejmuje go wiatr
        const k = Math.min(1, dt * p.drift * 2.2)
        p.vx += (wind.x * blow - p.vx) * k
        p.vz += (wind.z * blow - p.vz) * k
        if (p.fall <= 0) p.vy += (0.32 - p.vy) * k * 0.8
      }
      p.vy -= p.fall * dt
      p.x += p.vx * dt
      p.y += p.vy * dt
      p.z += p.vz * dt
      const t = p.age / p.life
      let s = p.size
      this.#at.set(p.x, p.y, p.z)
      const most = Math.max(0, this.#at.distanceTo(this.eye) - 0.15) * NAJBLIZEJ
      if (p.kind === 'iskra') {
        s = Math.min(s * (1 - t * 0.7), most)
        this.#way.set(p.vx, p.vy, p.vz)
        const v = this.#way.length()
        if (v > 0.01) this.#turn.setFromUnitVectors(EAST, this.#way.divideScalar(v))
        this.#size.set(s * (1 + v * 0.35), s, s)
      } else if (p.kind === 'lisc') {
        s = Math.min(s * Math.min(1, (1 - t) * 5), most)
        this.#at.x += Math.sin(time * 3 + p.turn) * 0.05
        this.#turn.setFromAxisAngle(AXIS, p.turn + p.age * 5)
        this.#size.setScalar(s)
      } else {
        // Szybko puchnie, potem wolniej. Znika kurcząc się, bo przezroczystość setek brył kosztowałaby sortowanie.
        const swell = 1 + (p.grow - 1) * (1 - (1 - t) ** 2.2)
        s = Math.min(s * swell * Math.min(1, (1 - t) * 2.6) * Math.min(1, 0.35 + p.age * 9), most)
        this.#turn.setFromAxisAngle(AXIS, p.turn + p.age * 0.9)
        this.#size.setScalar(s)
      }
      const n = p.pool.n++
      this.#matrix.compose(this.#at, this.#turn, this.#size)
      p.pool.mesh.setMatrixAt(n, this.#matrix)
      this.#tone.copy(p.color)
      // Rozrzedzony kłąb bierze kolor nieba, więc wygląda, jakby prześwitywał
      if (p.kind === 'klab' && p.grow > 1) this.#tone.lerp(env.skyLow.value, t * 0.5 * (1 - env.night.value * 0.9))
      p.pool.mesh.setColorAt(n, this.#tone)
    }
    for (const p of pools) {
      p.mesh.count = p.n
      p.mesh.visible = p.n > 0
      if (!p.n) continue
      p.mesh.instanceMatrix.clearUpdateRanges()
      p.mesh.instanceMatrix.addUpdateRange(0, p.n * 16)
      p.mesh.instanceMatrix.needsUpdate = true
      const tint = p.mesh.instanceColor!
      tint.clearUpdateRanges()
      tint.addUpdateRange(0, p.n * 3)
      tint.needsUpdate = true
    }
  }
}

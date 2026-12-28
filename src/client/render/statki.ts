import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  Color,
  InstancedMesh,
  type Material,
  Matrix4,
  MeshBasicMaterial,
  Quaternion,
  type Scene,
  type Sprite,
  Vector3
} from 'three'
import {statekType} from '../../shared/catalog/statki.ts'
import {clamp, smooth} from '../../shared/geo.ts'
import {airOf, clearance, offWind, rows, SINK_MS} from '../../shared/zegluga.ts'
import {windAt} from '../../shared/wiatr.ts'
import {Terrain} from '../../shared/worldgen.ts'
import {morze} from '../morze.ts'
import {ui} from '../state.ts'
import {type Boat, world} from '../world.ts'
import type {Frame} from './diorama.ts'
import {env} from './env.ts'
import {Shape, WORLD} from './kit.ts'
import {label, setLabel, sizeLabel} from './labels.ts'
import {type Lamp, lamps} from './lamps.ts'
import type {Puffs} from './puffs.ts'
import {statekModel, type StatekPart, statekParts} from './statki/index.ts'
import {WATER_LEVEL} from './water.ts'

const {abs, atan2, cos, exp, hypot, max, min, PI, sin} = Math

const FAR = 80
const LIT = 44
/** Nowy model to kilka milisekund pracy, więc port pełen różnych statków wchodzi po kilka na klatkę */
const BUILDS = 2
const NAMES = 8
const FOAM = 1400
const DOTS = 300

const UP = new Vector3(0, 1, 0)
const SIDE = new Vector3(0, 0, 1)
const LONG = new Vector3(1, 0, 0)
const RED = new Color('#ff3b28')
const GREEN = new Color('#35ff7d')
const WHITE = new Color('#fff3d0')

const turnTo = (from: number, to: number): number => atan2(sin(to - from), cos(to - from))

// --- Woda pod kadłubem ---

/** Ta sama fala, którą rysuje water.ts, więc statek unosi się razem z taflą, a nie obok niej */
function waveAt(x: number, z: number): number {
  const wind = env.wind.value
  const t = env.time.value
  const l = hypot(wind.x, wind.z) || 1
  const [wx, wz] = [wind.x / l, wind.z / l]
  const a = x * wx + z * wz
  const b = z * wx - x * wz
  return (
    sin(a * 2.6 - t * 1.9 + sin(b * 1.7 + t * 0.6) * 1.3) * 0.5 +
    sin(a * 1.3 + b * 2.9 - t * 1.25) * 0.32 +
    sin(b * 4.1 - a * 3.3 + t * 2.1) * 0.18
  )
}
const swell = (kind: Terrain): number => (kind === Terrain.RIVER ? 0.012 : kind === Terrain.LAKE ? 0.026 : 0.036)

// --- Kształt statku ---

export interface Miara {
  front: number
  back: number
  half: number
  /** Najwyższy punkt kadłuba z nadbudówką, bez masztu */
  tall: number
  /** Najwyższy punkt razem z masztem */
  mast: number
  /** Miejsca na pokładzie: pierwsze jest dla sternika */
  seats: readonly (readonly [x: number, y: number, z: number])[]
  chimneys: readonly (readonly [x: number, y: number, z: number])[]
}

const miary = new Map<string, Miara>()

/** Wysokość pokładu na siatce: najwyższa płaska ścianka nad każdym punktem */
function decks(s: Shape, front: number, back: number, half: number): (x: number, z: number) => number | null {
  const [nx, nz] = [48, 16]
  const grid = new Float32Array(nx * nz).fill(-9)
  const [w, d] = [(front - back) / nx, (half * 2) / nz]
  const p = s.position
  for (let i = 0; i < p.length; i += 9) {
    if (s.normal[i + 1]! < 0.55) continue
    const [ax, ay, az, bx, by, bz, cx, cy, cz] = [p[i]!, p[i + 1]!, p[i + 2]!, p[i + 3]!, p[i + 4]!, p[i + 5]!, p[i + 6]!, p[i + 7]!, p[i + 8]!]
    const area = (bx - ax) * (cz - az) - (cx - ax) * (bz - az)
    if (abs(area) < 1e-6) continue
    const [u0, u1] = [Math.floor((min(ax, bx, cx) - back) / w), Math.ceil((max(ax, bx, cx) - back) / w)]
    const [v0, v1] = [Math.floor((min(az, bz, cz) + half) / d), Math.ceil((max(az, bz, cz) + half) / d)]
    for (let u = max(0, u0); u < min(nx, u1 + 1); u++) {
      for (let v = max(0, v0); v < min(nz, v1 + 1); v++) {
        const [x, z] = [back + (u + 0.5) * w, -half + (v + 0.5) * d]
        const m = ((bx - x) * (cz - z) - (cx - x) * (bz - z)) / area
        const n = ((cx - x) * (az - z) - (ax - x) * (cz - z)) / area
        if (m < 0 || n < 0 || m + n > 1) continue
        const at = u * nz + v
        grid[at] = max(grid[at]!, ay * m + by * n + cy * (1 - m - n))
      }
    }
  }
  return (x, z) => {
    const [u, v] = [Math.floor((x - back) / w), Math.floor((z + half) / d)]
    const y = u < 0 || v < 0 || u >= nx || v >= nz ? -9 : grid[u * nz + v]!
    return y > -5 ? y : null
  }
}

/** Gdzie na pokładzie da się stanąć: płasko, nie na samym brzegu i nie na dachu, jeśli jest coś niżej */
function placesOn(s: Shape, front: number, back: number, half: number, want: number): [number, number, number][] {
  const deck = decks(s, front, back, half)
  const all: {x: number; y: number; z: number}[] = []
  const foot = min(0.09, half * 0.4)
  for (let x = back + foot * 1.6; x < front - foot * 2; x += 0.06) {
    for (let z = -half + foot * 1.4; z <= half - foot * 1.4 + 1e-3; z += 0.05) {
      const y = deck(x, z)
      if (y === null) continue
      const around = [deck(x + foot, z), deck(x - foot, z), deck(x, z + foot), deck(x, z - foot)]
      if (around.every(o => o !== null && abs(o - y) < 0.04)) all.push({x, y, z})
    }
  }
  if (!all.length) return [[back * 0.4, 0.12, 0]]
  const low = min(...all.map(o => o.y))
  const helm = back * 0.45
  // Sternik stoi z tyłu na środku, a reszta tam, gdzie zostało miejsce, byle nie po drabinach
  const cost = (o: {x: number; y: number; z: number}): number => (o.y - low) * 1.6 + abs(o.z) * 0.7
  const out: [number, number, number][] = []
  const first = all.reduce((a, b) => (cost(b) + abs(b.x - helm) < cost(a) + abs(a.x - helm) ? b : a))
  out.push([first.x, first.y, first.z])
  while (out.length < want) {
    let best: (typeof all)[number] | null = null
    let score = -Infinity
    for (const o of all) {
      const near = min(...out.map(([x, , z]) => hypot(x - o.x, z - o.z)))
      if (near < 0.2) continue
      const value = min(near, 0.7) - cost(o)
      if (value > score) [best, score] = [o, value]
    }
    if (!best) break
    out.push([best.x, best.y, best.z])
  }
  return out
}

const CREW = 8

export function miaraOf(type: string): Miara {
  const old = miary.get(type)
  if (old) return old
  const info = statekType(type)
  const color = info.colors[0]!
  const s = statekModel(type, color)
  const out = {front: 0.1, back: -0.1, half: 0.05, tall: 0.1}
  for (let i = 0; i < s.position.length; i += 3) {
    out.front = max(out.front, s.position[i]!)
    out.back = min(out.back, s.position[i]!)
    out.tall = max(out.tall, s.position[i + 1]!)
    out.half = max(out.half, abs(s.position[i + 2]!))
  }
  let mast = out.tall
  for (const {shape, at} of statekParts(type, color))
    for (let i = 1; i < shape.position.length; i += 3) mast = max(mast, shape.position[i]! + at[1])
  const m: Miara = {...out, mast, seats: placesOn(s, out.front, out.back, out.half, min(CREW, info.seats)), chimneys: kominy(s, out)}
  miary.set(type, m)
  return m
}

/** Kominy to wysokie, wąskie rzeczy blisko osi; ich wyloty to skupiska najwyższych punktów */
function kominy(s: Shape, m: {tall: number; front: number; back: number}): [number, number, number][] {
  const out: [number, number, number][] = []
  for (let i = 0; i < s.position.length; i += 3) {
    const [x, y, z] = [s.position[i]!, s.position[i + 1]!, s.position[i + 2]!]
    if (y < m.tall * 0.88 || abs(z) > 0.25) continue
    const near = out.find(o => hypot(o[0] - x, o[2] - z) < (m.front - m.back) * 0.07 + 0.1)
    if (!near) out.push([x, y, z])
    else if (y > near[1]) near[1] = y
  }
  return out.slice(0, 4)
}

// --- Kopie ---

/** Wszystkie kopie jednego kształtu to jedno rysowanie */
class Kopie {
  readonly #scene: Scene
  readonly #geometry: BufferGeometry
  readonly #material: Material
  readonly #shadow: boolean
  #mesh: InstancedMesh
  #room: number
  n = 0

  constructor(scene: Scene, geometry: BufferGeometry, room = 8, material: Material = WORLD, shadow = true) {
    this.#scene = scene
    this.#geometry = geometry
    this.#material = material
    this.#shadow = shadow
    this.#room = room
    this.#mesh = this.#make()
  }

  #make(): InstancedMesh {
    const mesh = new InstancedMesh(this.#geometry, this.#material, this.#room)
    mesh.castShadow = mesh.receiveShadow = this.#shadow
    mesh.frustumCulled = false
    this.#scene.add(mesh)
    return mesh
  }

  add(m: Matrix4): void {
    if (this.n >= this.#room) {
      const old = this.#mesh
      this.#room *= 2
      this.#mesh = this.#make()
      this.#mesh.instanceMatrix.array.set(old.instanceMatrix.array)
      this.#scene.remove(old)
      old.dispose()
    }
    this.#mesh.setMatrixAt(this.n++, m)
  }

  flush(): void {
    this.#mesh.count = this.n
    this.#mesh.visible = this.n > 0
    this.#mesh.instanceMatrix.needsUpdate = true
    this.n = 0
  }
}

// --- Kilwater ---

/** Piana na wodzie: płaskie płatki, które rosną i gasną. Miejsca są stałe, a nowy płatek zajmuje najstarsze. */
class Kilwater {
  readonly #mesh: InstancedMesh
  readonly #all = Array.from({length: FOAM}, () => ({x: 0, z: 0, vx: 0, vz: 0, turn: 0, long: 0, wide: 0, life: 1, age: 9, tone: 1}))
  #next = 0
  readonly #m = new Matrix4()
  readonly #q = new Quaternion()
  readonly #at = new Vector3()
  readonly #size = new Vector3()
  readonly #tone = new Color()

  constructor(scene: Scene) {
    const p: number[] = []
    // Kanciasty, bo świat jest z płaskich ścianek
    const rim = [0, 1, 2, 3, 4, 5, 6].map(i => [cos((i / 7) * PI * 2) * (i % 2 ? 0.42 : 0.5), sin((i / 7) * PI * 2) * 0.5] as const)
    rim.forEach(([x, z], i) => {
      const [nx, nz] = rim[(i + 1) % 7]!
      p.push(0, 0, 0, nx, 0, nz, x, 0, z)
    })
    const geometry = new BufferGeometry().setAttribute('position', new BufferAttribute(new Float32Array(p), 3))
    // Gasną do czerni, a przy dodawaniu światła czerń to nic
    const material = new MeshBasicMaterial({transparent: true, depthWrite: false, blending: AdditiveBlending})
    this.#mesh = new InstancedMesh(geometry, material, FOAM)
    this.#mesh.setColorAt(0, this.#tone)
    this.#mesh.frustumCulled = false
    this.#mesh.renderOrder = 2
    this.#mesh.count = 0
    scene.add(this.#mesh)
  }

  add(x: number, z: number, vx: number, vz: number, turn: number, long: number, wide: number, life: number, tone = 1): void {
    Object.assign(this.#all[this.#next]!, {x, z, vx, vz, turn, long, wide, life, age: 0, tone})
    this.#next = (this.#next + 1) % FOAM
  }

  update(dt: number): void {
    let n = 0
    const light = 0.4 * (1 - env.night.value * 0.72)
    const high = 0.03 * (0.6 + env.wind.value.y * 1.3)
    const slow = exp(-dt * 0.9)
    for (const f of this.#all) {
      const u = (f.age += dt) / f.life
      if (u >= 1) continue
      f.x += f.vx * dt
      f.z += f.vz * dt
      f.vx *= slow
      f.vz *= slow
      const k = 0.55 + 1.15 * (1 - (1 - u) ** 2)
      this.#at.set(f.x, WATER_LEVEL + 0.024 + max(0, waveAt(f.x, f.z)) * high, f.z)
      this.#m.compose(this.#at, this.#q.setFromAxisAngle(UP, -f.turn), this.#size.set(f.long * k, 1, f.wide * k))
      this.#mesh.setMatrixAt(n, this.#m)
      this.#mesh.setColorAt(n++, this.#tone.setScalar(light * f.tone * min(1, u * 9) * (1 - u) ** 1.4))
    }
    this.#mesh.count = n
    this.#mesh.visible = n > 0
    this.#mesh.instanceMatrix.needsUpdate = true
    this.#mesh.instanceColor!.needsUpdate = true
  }
}

/** Biały wąs pod dziobem: skręcona płetwa wody po prawej burcie; na lewą odbija się w lustrze */
function was(): Shape {
  const s = new Shape().look({season: 'czysty', gloss: 0.5})
  const steps = 5
  for (let i = 0; i < steps; i++) {
    const [a, b] = [i / steps, (i + 1) / steps]
    const h = (t: number): number => sin(min(1, t * 1.25) * PI) * 0.9 + 0.1
    const out = (t: number): number => 0.1 + t * 0.9
    const p = (t: number, up: number, far: number): [number, number, number] => [-t, h(t) * up, out(t) * far]
    const quad = [p(a, 0, 1), p(b, 0, 1), p(b, 1, 0.72), p(a, 1, 0.72)] as const
    s.quad(quad[0], quad[1], quad[2], quad[3], '#ffffff').quad(quad[3], quad[2], quad[1], quad[0], '#e6f5fb')
    const lip = [p(a, 1, 0.72), p(b, 1, 0.72), p(b, 0.72, 1.18), p(a, 0.72, 1.18)] as const
    s.quad(lip[0], lip[1], lip[2], lip[3], '#ffffff').quad(lip[3], lip[2], lip[1], lip[0], '#d5edf6')
  }
  return s
}

// --- Statki ---

/** To, czego nie ma w wiadomościach: skąd statek płynie na ekranie i jak się kołysze */
export interface Wyglad {
  tx: number
  ty: number
  quiet: number
  y: number
  pitch: number
  roll: number
  v: number
  angle: number
  turn: number
  /** Żagiel, zanim wciągnie go załoga, i strona, na którą się wychylił */
  sail: number
  boom: number
  /** Faza wiosła i to, czy ktoś teraz wiosłuje */
  oar: number
  pull: number
  foam: number
  smoke: number
  fold: number
  readonly matrix: Matrix4
  deck: Lamp
  beam: Lamp
  left: Lamp
  right: Lamp
}

export interface Miejscowka {
  x: number
  y: number
  z: number
  yaw: number
  sits: boolean
}

interface Szkutnia {
  body: Kopie
  parts: {part: StatekPart; copies: Kopie}[]
}

/** Statki na wodzie: własny, cudze i te na kotwicy */
export class Statki {
  readonly #scene: Scene
  readonly #puffs: Puffs
  readonly #yard = new Map<string, Szkutnia>()
  readonly #looks = new Map<number, Wyglad>()
  readonly #foam: Kilwater
  readonly #bow: Kopie
  readonly #dots: InstancedMesh
  readonly #names: Sprite[] = []
  #dot = 0
  #builds = 0
  /** Statek pod moim sterem: prowadzi go cechy/sternik.ts, więc tutaj nikt go nie wygładza */
  mine: number | null = null
  /** Faza i siła moich wioseł, 0-1 */
  oar = {phase: 0, pull: 0}
  readonly #m = new Matrix4()
  readonly #part = new Matrix4()
  readonly #at = new Vector3()
  readonly #size = new Vector3()
  readonly #q = new Quaternion()
  readonly #tilt = new Quaternion()

  constructor(scene: Scene, puffs: Puffs) {
    this.#scene = scene
    this.#puffs = puffs
    this.#foam = new Kilwater(scene)
    this.#bow = new Kopie(scene, was().build(), 32, WORLD, false)
    const dot = new Shape().as({neon: 1, season: 'czysty'}, q => q.box(0, -0.5, 0, 1, 1, 1, '#ffffff', {bottom: true})).build()
    this.#dots = new InstancedMesh(dot, WORLD, DOTS)
    this.#dots.frustumCulled = false
    this.#dots.setColorAt(0, RED)
    this.#dots.count = 0
    scene.add(this.#dots)
    world.on('statek-gone', id => this.#looks.delete(id))
  }

  /** Do zdjęć i testów */
  get count(): {statki: number; rodzaje: number} {
    return {statki: this.#looks.size, rodzaje: this.#yard.size}
  }

  lookOf(id: number): Wyglad | undefined {
    return this.#looks.get(id)
  }

  #szkutnia(type: string, color: string): Szkutnia | null {
    const key = `${type}|${color}`
    const old = this.#yard.get(key)
    if (old || this.#builds >= BUILDS) return old ?? null
    this.#builds++
    const made = {
      body: new Kopie(this.#scene, statekModel(type, color).build(), 4),
      parts: statekParts(type, color).map(part => ({part, copies: new Kopie(this.#scene, part.shape.build(), 4)}))
    }
    this.#yard.set(key, made)
    return made
  }

  #look(b: Boat): Wyglad {
    let l = this.#looks.get(b.info.id)
    if (l) return l
    l = {
      tx: b.tx,
      ty: b.ty,
      quiet: 9,
      y: WATER_LEVEL,
      pitch: 0,
      roll: 0,
      v: 0,
      angle: b.angle,
      turn: 0,
      sail: b.info.sail ?? 0,
      boom: 0.4,
      oar: 0,
      pull: 0,
      foam: 0,
      smoke: 0,
      fold: 0,
      matrix: new Matrix4(),
      deck: {x: 0, z: 0, r: 2, color: '#ffd9a0', power: 0.7},
      beam: {x: 0, z: 0, r: 6, color: '#fff1d0', power: 1, angle: 0, cone: 0.36},
      left: {x: 0, z: 0, r: 1.3, color: '#ff3b28', power: 0.9},
      right: {x: 0, z: 0, r: 1.3, color: '#35ff7d', power: 0.8}
    }
    this.#looks.set(b.info.id, l)
    return l
  }

  /** Między wieściami statek płynie dalej tam, dokąd płynął, a różnica rozchodzi się po trochu */
  #follow(b: Boat, l: Wyglad, dt: number): void {
    if (b.tx !== l.tx || b.ty !== l.ty) l.quiet = 0
    else l.quiet += dt
    if (l.quiet > 0.4) b.v *= exp(-dt * 3)
    if (abs(b.v) > 0.02) {
      b.tx += cos(b.tangle) * b.v * dt
      b.ty += sin(b.tangle) * b.v * dt
    }
    l.tx = b.tx
    l.ty = b.ty
    // Laweta i stocznia przestawiają statek o pół świata: bez przejazdu przez las
    const ease = hypot(b.tx - b.x, b.ty - b.y) > 8 ? 1 : 1 - exp(-dt * 6)
    b.x += (b.tx - b.x) * ease
    b.y += (b.ty - b.y) * ease
    b.angle += turnTo(b.angle, b.tangle) * (ease === 1 ? 1 : 1 - exp(-dt * 5))
  }

  update(f: Frame): void {
    this.#builds = 0
    this.#dot = 0
    const wind = windAt(f.time)
    const near: {b: Boat; far: number; top: number}[] = []
    for (const b of world.statki.values()) {
      const l = this.#look(b)
      if (b.info.hauled) continue
      const sunk = b.info.sunk === undefined ? null : clamp((f.time - b.info.sunk) / SINK_MS, 0, 1)
      if (sunk === 1) continue
      if (b.info.id !== this.mine) this.#follow(b, l, f.dt)
      const m = miaraOf(b.info.type)
      const far = max(0, hypot(b.x - f.x, b.y - f.y) - m.front)
      if (far > FAR) continue
      this.#rock(b, l, m, f.dt, wind.angle, wind.force)
      if (sunk !== null) this.#sink(l, m, sunk)
      this.#draw(b, l, m, far, wind, f.dt)
      this.#wake(b, l, m, far, f.dt)
      if (far < LIT) this.#shine(b, l, m, far, f, sunk)
      if (far < 7 && (b.info.id !== ui.me?.statek || !ui.eyes)) near.push({b, far, top: l.y + m.tall})
    }
    for (const {body, parts} of this.#yard.values()) {
      body.flush()
      for (const p of parts) p.copies.flush()
    }
    this.#bow.flush()
    this.#foam.update(f.dt)
    this.#dots.count = this.#dot
    this.#dots.visible = this.#dot > 0
    this.#dots.instanceMatrix.needsUpdate = true
    this.#dots.instanceColor!.needsUpdate = true
    this.#tags(near, f)
  }

  /** Fala podnosi dziób, zakręt kładzie na burtę, a wiatr w żaglach pochyla */
  #rock(b: Boat, l: Wyglad, m: Miara, dt: number, blows: number, force: number): void {
    const type = statekType(b.info.type)
    const [c, s] = [cos(b.angle), sin(b.angle)]
    const kind = world.kind(Math.floor(b.x), Math.floor(b.y))
    const amp = swell(kind) * (0.6 + force * 1.3)
    // Długi kadłub leży na kilku falach naraz, więc prawie ich nie czuje
    const light = 1 / (0.75 + type.length * 0.32)
    const reach = min(type.length * 0.45, 1.1)
    const [bow, stern] = [waveAt(b.x + c * reach, b.y + s * reach), waveAt(b.x - c * reach, b.y - s * reach)]
    const [right, left] = [waveAt(b.x - s * m.half, b.y + c * m.half), waveAt(b.x + s * m.half, b.y - c * m.half)]
    if (dt) {
      l.turn += (turnTo(l.angle, b.angle) / dt - l.turn) * min(1, dt * 5)
      l.angle = b.angle
      const gain = (b.v - l.v) / max(dt, 0.008)
      l.v += (b.v - l.v) * min(1, dt * 8)
      const up = (abs(l.v) / max(1, type.speed)) * (type.fuel ? 0.07 : 0.025)
      const pitch = ((bow - stern) * amp * 1.3) / max(0.35, reach) + clamp(gain * 0.01, -0.05, 0.05) + up
      const press = sin(blows - b.angle) * force * l.sail * 0.32
      const roll = ((left - right) * amp * 1.5) / max(0.3, m.half) + (-l.turn * l.v * 0.045 + press) * min(1, light * 1.5)
      const ease = min(1, dt * (2.2 + 5 * light))
      l.pitch += (clamp(pitch * light * 1.5, -0.2, 0.22) - l.pitch) * ease
      l.roll += (clamp(roll, -0.42, 0.42) - l.roll) * ease
      l.y += (WATER_LEVEL + ((bow + stern) / 2) * amp * light - l.y) * min(1, dt * 9)
    }
    this.#pose(b, l)
  }

  #pose(b: Boat, l: Wyglad): void {
    this.#q.setFromAxisAngle(UP, -b.angle)
    this.#q.multiply(this.#tilt.setFromAxisAngle(SIDE, l.pitch)).multiply(this.#tilt.setFromAxisAngle(LONG, l.roll))
    l.matrix.compose(this.#at.set(b.x, l.y, b.y), this.#q, this.#size.set(1, 1, 1))
  }

  /** Dostojnie: najpierw lekki przechył, potem dziób pod wodę, a na końcu rufa staje i znika */
  #sink(l: Wyglad, m: Miara, t: number): void {
    const nose = smooth(0.05, 0.75, t) * 0.32 + smooth(0.7, 0.95, t) * 0.6
    const down = smooth(0.1, 0.8, t) * m.tall * 0.55 + smooth(0.78, 1, t) * (m.front * 1.3 + m.mast)
    this.#part.makeRotationZ(-nose)
    this.#m.makeRotationX(smooth(0, 0.4, t) * 0.13)
    l.matrix.multiply(this.#part).multiply(this.#m)
    l.matrix.elements[13]! -= down
  }

  #draw(b: Boat, l: Wyglad, m: Miara, far: number, wind: {angle: number; force: number}, dt: number): void {
    const {type, color} = b.info
    const made = this.#szkutnia(type, color)
    if (!made) return
    made.body.add(l.matrix)
    const kind = statekType(type)
    l.sail += clamp((b.info.sail ?? 0) - l.sail, -dt * 0.7, dt * 0.7)
    // Pod mostem maszt się kładzie, a za mostem wstaje
    const low = kind.sail && far < 40 && clearance(morze, b.x + cos(b.angle) * m.front, b.y + sin(b.angle) * m.front) < m.mast ? 1 : 0
    l.fold += (max(low, kind.sail && clearance(morze, b.x, b.y) < airOf(kind) + 0.6 ? 1 : 0) - l.fold) * min(1, dt * 3)
    const off = offWind(b.angle, wind)
    const side = sin(wind.angle - b.angle) >= 0 ? 1 : -1
    // Bom otwiera się tym szerzej, im bardziej z tyłu wieje, a pod wiatr żagiel łopocze
    const flap = off < 0.72 ? sin(env.time.value * 17 + b.info.id) * 0.16 : sin(env.time.value * 2.1) * 0.025
    const want = side * clamp((off - 0.5) * 0.52, 0.06, 1.25) * l.sail + flap * l.sail
    l.boom += (want - l.boom) * min(1, dt * 2.6)
    if (b.info.id === this.mine) {
      l.oar = this.oar.phase
      l.pull = this.oar.pull
    } else {
      l.pull += ((rows(kind) && abs(l.v) > 0.25 && l.sail < 0.1 ? 1 : 0) - l.pull) * min(1, dt * 4)
      l.oar = (l.oar + dt / 1.15) % 1
    }
    for (const {part, copies} of made.parts) {
      this.#at.set(part.at[0], part.at[1], part.at[2])
      this.#size.set(1, 1, 1)
      this.#q.identity()
      if (part.kind === 'zagiel') {
        this.#q.setFromAxisAngle(UP, -l.boom)
        if (l.fold > 0.01) this.#q.multiply(this.#tilt.setFromAxisAngle(SIDE, l.fold * 1.42))
        this.#size.set(1, 1, 1)
      } else if (part.kind === 'radar') this.#q.setFromAxisAngle(UP, env.time.value * 1.7)
      else if (part.kind === 'sruba') this.#q.setFromAxisAngle(LONG, env.time.value * l.v * 9)
      copies.add(this.#part.compose(this.#at, this.#q, this.#size).premultiply(l.matrix))
    }
  }

  #wake(b: Boat, l: Wyglad, m: Miara, far: number, dt: number): void {
    const v = abs(l.v)
    if (v < 0.3 || far > 50) return
    const [c, s] = [cos(b.angle), sin(b.angle)]
    const long = m.front - m.back
    const put = (along: number, side: number, out: number, size: number, wide: number, life: number, tone: number): void =>
      this.#foam.add(
        b.x + c * along - s * side + (Math.random() - 0.5) * 0.06,
        b.y + s * along + c * side + (Math.random() - 0.5) * 0.06,
        -s * out + c * l.v * 0.12,
        c * out + s * l.v * 0.12,
        b.angle + (Math.random() - 0.5) * 0.5,
        size,
        wide,
        life,
        tone
      )
    l.foam += v * dt
    const step = (0.13 + long * 0.045) * (far > 24 ? 2 : 1)
    if (l.foam > step) {
      l.foam %= step
      const way = l.v > 0 ? 1 : -1
      const force = min(1, v / 3.5)
      const [bow, stern] = way > 0 ? [m.front, m.back] : [m.back, m.front]
      // Za rufą woda się kotłuje, a od dziobu rozchodzą się dwa wąsy
      put(stern - way * 0.05, (Math.random() - 0.5) * m.half, 0, 0.24 + m.half * 0.7, 0.16 + m.half * 0.75, 1.5 + long * 0.35, 0.45 + force * 0.55)
      for (const side of [-1, 1])
        put(bow - way * long * 0.2, side * m.half * 0.85, side * (0.16 + v * 0.13), 0.24 + long * 0.045, 0.09 + long * 0.012, 1.3 + long * 0.22, 0.35 + force * 0.6)
    }
    if (v < 0.9 || l.v < 0 || far > 40) return
    const type = statekType(b.info.type)
    const k = min(1.25, v / max(2.2, type.speed)) * min(1, 0.32 + long * 0.11)
    for (const side of [1, -1]) {
      this.#at.set(b.x + c * m.front * 0.97, WATER_LEVEL - 0.01, b.y + s * m.front * 0.97)
      this.#q.setFromAxisAngle(UP, -b.angle)
      this.#size.set(k * 0.95, k * 0.26, side * k * 0.36 + side * m.half * 0.22)
      this.#bow.add(this.#part.compose(this.#at, this.#q, this.#size))
    }
  }

  /** Czerwone z lewej, zielone z prawej, białe na maszcie; do tego dym i pluski wioseł */
  #shine(b: Boat, l: Wyglad, m: Miara, far: number, f: Frame, sunk: number | null): void {
    const type = statekType(b.info.type)
    const [c, s] = [cos(b.angle), sin(b.angle)]
    if (env.night.value > 0.12 && (sunk === null || sunk < 0.7)) {
      const size = 0.032 + min(0.06, type.length * 0.007)
      const deck = min(m.tall * 0.6, 0.12 + type.length * 0.05)
      this.#light(l, m.front * 0.42, deck, -m.half * 0.92, size, RED)
      this.#light(l, m.front * 0.42, deck, m.half * 0.92, size, GREEN)
      this.#light(l, type.sail ? m.back * 0.94 : 0, type.sail ? deck : m.tall + 0.03, 0, size, WHITE)
      if (far < 34) {
        const glow = (lamp: Lamp, along: number, side: number): void => {
          lamp.x = b.x + c * along - s * side
          lamp.z = b.y + s * along + c * side
          lamps.flash(lamp)
        }
        l.deck.r = 1.6 + type.length * 0.42
        l.deck.power = 0.5 + min(0.6, type.length * 0.06)
        glow(l.deck, 0, 0)
        if (far < 20) {
          glow(l.left, m.front * 0.5, -m.half - 0.25)
          glow(l.right, m.front * 0.5, m.half + 0.25)
        }
        if (b.info.helm !== null && type.fuel) {
          l.beam.angle = b.angle
          l.beam.r = 5 + type.length * 0.4
          glow(l.beam, m.front * 0.8, 0)
        }
      }
    }
    const steams = type.fuel === 'benzyna' && type.length > 2.4 && (b.info.helm !== null || sunk !== null) && b.info.fuel > 0
    if (!steams || far > 38) return
    l.smoke += f.dt * (0.55 + min(1, abs(l.v) / type.speed)) * 2.6
    if (l.smoke < 1) return
    l.smoke = 0
    for (const [x, y, z] of m.chimneys) {
      this.#at.set(x, y + 0.04, z).applyMatrix4(l.matrix)
      if (this.#at.y < WATER_LEVEL) continue
      this.#puffs.add(this.#at.x, this.#at.y, this.#at.z, {
        color: type.length > 5 ? '#4b4d57' : '#8d9099',
        size: 0.07 + type.length * 0.014,
        grow: 3.2,
        life: 1.6 + type.length * 0.12,
        vy: 0.55,
        vx: c * l.v * 0.3,
        vz: s * l.v * 0.3
      })
    }
  }

  #light(l: Wyglad, along: number, up: number, side: number, size: number, color: Color): void {
    if (this.#dot >= DOTS) return
    this.#at.set(along, up, side)
    this.#part.compose(this.#at, this.#q.identity(), this.#size.set(size, size, size)).premultiply(l.matrix)
    this.#dots.setMatrixAt(this.#dot, this.#part)
    this.#dots.setColorAt(this.#dot++, color)
  }

  /** Imię statku i armatora, tylko nad najbliższymi */
  #tags(near: {b: Boat; far: number; top: number}[], f: Frame): void {
    near.sort((a, b) => a.far - b.far)
    const shown = ui.tool ? 0 : min(NAMES, near.length)
    for (let i = 0; i < shown; i++) {
      const {b, top} = near[i]!
      const text = b.info.owner === ui.me?.id || !b.info.ownerName ? b.info.name : `${b.info.name}  ${b.info.ownerName}`
      let tag = this.#names[i]
      if (!tag) {
        tag = label(text, 'gracz')
        this.#names.push(tag)
        this.#scene.add(tag)
      }
      setLabel(tag, text, 'gracz')
      sizeLabel(tag, f.grow * 0.85)
      tag.position.set(b.x, top + 0.42 * f.grow, b.y)
      tag.visible = true
    }
    for (let i = shown; i < this.#names.length; i++) this.#names[i]!.visible = false
  }

  // --- Pokład ---

  /** Miejsce `n`-tej osoby na pokładzie, już rozkołysane razem ze statkiem; komu zabrakło miejsca, ten siedzi pod pokładem */
  spotOn(id: number, n: number): Miejscowka | null {
    const b = world.statki.get(id)
    const l = this.#looks.get(id)
    if (!b || !l) return null
    const {seats} = miaraOf(b.info.type)
    const seat = seats[n]
    if (!seat) return null
    this.#at.set(seat[0], seat[1], seat[2]).applyMatrix4(l.matrix)
    const type = statekType(b.info.type)
    // W łódce się siedzi, bo kto wstaje, ten pływa
    return {x: this.#at.x, y: this.#at.y, z: this.#at.z, yaw: PI / 2 - b.angle + (n ? sin(n * 2.4) * 0.8 : 0), sits: type.length < 1.7}
  }

  /** Woda strzela w górę tam, gdzie coś wpadło */
  splash(x: number, y: number, force: number): void {
    this.#puffs.burst(x, WATER_LEVEL, y, Math.round(10 + force * 18), 0.8 + force, ['#ffffff', '#bfe6f5', '#7cc4e0'], {
      size: 0.09 + force * 0.05,
      grow: 0.9,
      vy: 1.8 + force * 2,
      fall: 8,
      life: 0.9
    })
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * PI * 2
      this.#foam.add(x + cos(a) * 0.1, y + sin(a) * 0.1, cos(a) * 0.6 * force, sin(a) * 0.6 * force, a, 0.3, 0.2, 1.6, 0.9)
    }
  }
}

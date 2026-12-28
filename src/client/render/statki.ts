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
import {type Gora, goryNear, offWind, rows, seaAt, SINK_MS} from '../../shared/zegluga.ts'
import {type Wiatr, windAt} from '../../shared/wiatr.ts'
import {Terrain} from '../../shared/worldgen.ts'
import {morze} from '../morze.ts'
import {serverNow, ui} from '../state.ts'
import {type Boat, world} from '../world.ts'
import type {Frame} from './diorama.ts'
import {env} from './env.ts'
import {Shape, WORLD} from './kit.ts'
import {label, setLabel, sizeLabel} from './labels.ts'
import {type Lamp, lamps} from './lamps.ts'
import type {Oars} from './chars/actor.ts'
import {peg} from './models/bits.ts'
import type {Puffs} from './puffs.ts'
import {statekModel, statekModelFar, type StatekPart, statekParts, statekSeats} from './statki/index.ts'
import {gripAt, hands, oarsOf, seenFrom, strokeOf} from './statki/wiosla.ts'
import {WATER_LEVEL} from './water.ts'

const {abs, atan2, cos, exp, hypot, max, min, PI, sin} = Math

const FAR = 90
const LIT = 44
/** Nowy model to kilka milisekund pracy, więc port pełen różnych statków wchodzi po jednym na klatkę */
const BUILDS = 1
const NAMES = 8
const FOAM = 1400
const UP = new Vector3(0, 1, 0)
const SIDE = new Vector3(0, 0, 1)
const LONG = new Vector3(1, 0, 0)

export const turnTo = (from: number, to: number): number => atan2(sin(to - from), cos(to - from))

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
  /** Najwyższy punkt kadłuba z nadbudówką */
  tall: number
}

const miary = new Map<string, Miara>()

export function miaraOf(type: string): Miara {
  let m = miary.get(type)
  if (m) return m
  const {position: p} = statekModel(type, statekType(type).colors[0]!)
  m = {front: 0.1, back: -0.1, half: 0.05, tall: 0.1}
  for (let i = 0; i < p.length; i += 3) {
    m.front = max(m.front, p[i]!)
    m.back = min(m.back, p[i]!)
    m.tall = max(m.tall, p[i + 1]!)
    m.half = max(m.half, abs(p[i + 2]!))
  }
  miary.set(type, m)
  return m
}

/** Odbicie przez oś statku. Sama skala -1 odwróciłaby też ścianki, a z nimi światło na żaglu. */
function mirrored(src: Shape): Shape {
  const s = new Shape()
  const flip = (from: readonly number[], to: number[], n: number, sign: number): void => {
    for (let t = 0; t < from.length; t += n * 3)
      for (const v of [0, 2, 1]) for (let k = 0; k < n; k++) to.push(from[t + v * n + k]! * (k === 2 ? sign : 1))
  }
  flip(src.position, s.position, 3, -1)
  flip(src.normal, s.normal, 3, -1)
  flip(src.color, s.color, 3, 1)
  flip(src.fx, s.fx, 4, 1)
  return s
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
  #n = 0

  constructor(scene: Scene, geometry: BufferGeometry, room = 4, shadow = true, material: Material = WORLD) {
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
    if (this.#n >= this.#room) {
      const old = this.#mesh
      this.#room *= 2
      this.#mesh = this.#make()
      this.#mesh.instanceMatrix.array.set(old.instanceMatrix.array)
      this.#scene.remove(old)
      old.dispose()
    }
    this.#mesh.setMatrixAt(this.#n++, m)
  }

  flush(): void {
    this.#mesh.count = this.#n
    this.#mesh.visible = this.#n > 0
    this.#mesh.instanceMatrix.needsUpdate = true
    this.#n = 0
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

/** Biały wąs pod dziobem: skręcona płetwa wody po prawej burcie */
function was(): Shape {
  const s = new Shape().look({season: 'czysty', gloss: 0.5})
  const steps = 5
  const up = (t: number): number => sin(min(1, t * 1.25) * PI) * 0.9 + 0.1
  const at = (t: number, h: number, far: number): [number, number, number] => [-t, up(t) * h, (0.1 + t * 0.9) * far]
  for (let i = 0; i < steps; i++) {
    const [a, b] = [i / steps, (i + 1) / steps]
    const wall = [at(a, 0, 1), at(b, 0, 1), at(b, 1, 0.72), at(a, 1, 0.72)] as const
    const lip = [at(a, 1, 0.72), at(b, 1, 0.72), at(b, 0.72, 1.18), at(a, 0.72, 1.18)] as const
    for (const [q, c] of [
      [wall, '#ffffff'],
      [lip, '#e6f5fb']
    ] as const)
      s.quad(q[0], q[1], q[2], q[3], c).quad(q[3], q[2], q[1], q[0], '#d5edf6')
  }
  return s
}

/** Góra lodowa; dziewięć dziesiątych jest pod wodą i tylko czeka */
function gora(seed: number): Shape {
  const s = new Shape().look({season: 'czysty', gloss: 0.7})
  const ice = ['#e4f5fb', '#c6e6f3', '#f4fcff', '#a9d6e9']
  s.ico(0, 0.1, 0, 0.8, ice, {jag: 0.3, seed: seed + 1, detail: 1})
  s.ico(0.28, 0.45, -0.16, 0.52, ice, {jag: 0.34, seed: seed + 5, detail: 1})
  s.ico(-0.42, 0.2, 0.3, 0.4, ice, {jag: 0.3, seed: seed + 9})
  return s.ico(0.34, 0.95, -0.14, 0.3, ice, {jag: 0.4, seed: seed + 13})
}

// --- Statki ---

/** To, czego nie ma w wiadomościach: skąd statek płynie na ekranie i jak się kołysze */
interface Wyglad {
  tx: number
  ty: number
  quiet: number
  y: number
  pitch: number
  roll: number
  v: number
  angle: number
  turn: number
  /** Żagiel, zanim wciągnie go załoga, i jego wychył: -1 lewa burta, 1 prawa */
  sail: number
  boom: number
  /** Faza wiosła i to, czy ktoś teraz wiosłuje */
  oar: number
  pull: number
  spin: number
  /** Dokąd patrzą działa względem dziobu, do kiedy i jak bardzo już się obróciły, 0-1 */
  turret: number
  aimed: number
  ready: number
  foam: number
  smoke: number
  far: number
  matrix: Matrix4
  deck: Lamp
  beam: Lamp
  left: Lamp
  right: Lamp
}

interface Czesc {
  part: StatekPart
  copies: Kopie
  /** Żagiel wybrzuszony w drugą stronę */
  other: Kopie | null
}

interface Szkutnia {
  near: Kopie
  parts: Czesc[]
}

export interface Miejscowka {
  x: number
  y: number
  z: number
  yaw: number
  sits: boolean
  /** Uchwyty wioseł dla tego, kto wiosłuje */
  oars?: Oars
}

const TOURISTS = [
  ['#e8743b', '#f0c39a'],
  ['#3f9fc7', '#c98a5a'],
  ['#f0bf2a', '#8d5a3a'],
  ['#8f5aa8', '#f3d2b0']
] as const
const TOURIST_TALL = 0.27

/** Statki na wodzie: własny, cudze i te na kotwicy */
export class Statki {
  readonly #scene: Scene
  readonly #puffs: Puffs
  readonly #yard = new Map<string, Szkutnia>()
  readonly #small = new Map<string, Kopie>()
  readonly #parts = new Map<Shape, {copies: Kopie; other: Kopie | null}>()
  readonly #looks = new Map<number, Wyglad>()
  readonly #foam: Kilwater
  readonly #bow: readonly [Kopie, Kopie]
  readonly #people: readonly Kopie[]
  readonly #ice: readonly Kopie[]
  #floes: Gora[] = []
  #floesAt = 0
  readonly #names: Sprite[] = []
  #builds = 0
  #ticked = false
  #x = 0
  #z = 0
  /** Kto stoi na którym pokładzie; sternik zawsze pierwszy */
  readonly #crews = new Map<number, number[]>()
  /** Statek pod moim sterem: prowadzi go cechy/sternik.ts, więc tutaj nikt go nie wygładza */
  mine: number | null = null
  /** Faza i siła moich wioseł, 0-1 */
  readonly oar = {phase: 0, pull: 0}
  readonly #part = new Matrix4()
  readonly #at = new Vector3()
  readonly #size = new Vector3()
  readonly #q = new Quaternion()
  readonly #tilt = new Quaternion()

  constructor(scene: Scene, puffs: Puffs) {
    this.#scene = scene
    this.#puffs = puffs
    this.#foam = new Kilwater(scene)
    const right = was()
    this.#bow = [new Kopie(scene, right.build(), 16, false), new Kopie(scene, mirrored(right).build(), 16, false)]
    this.#people = TOURISTS.map(([body, head]) => {
      const s = peg(new Shape().look({season: 'czysty'}), 0, 0, 0, TOURIST_TALL, body, head)
      return new Kopie(scene, s.build(), 8)
    })
    this.#ice = [0, 1, 2].map(i => new Kopie(scene, gora(i * 20).build(), 8))
    world.on('statek-gone', id => this.#looks.delete(id))
  }

  // --- Położenie ---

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
      boom: 0.3,
      oar: 0,
      pull: 0,
      spin: 0,
      turret: 0,
      aimed: 0,
      ready: 0,
      foam: 0,
      smoke: 0,
      far: Infinity,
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
    const jump = hypot(b.tx - b.x, b.ty - b.y) > 8
    const ease = jump ? 1 : 1 - exp(-dt * 6)
    b.x += (b.tx - b.x) * ease
    b.y += (b.ty - b.y) * ease
    b.angle += turnTo(b.angle, b.tangle) * (jump ? 1 : 1 - exp(-dt * 5))
  }

  /** Położenia na tę klatkę. Trzeba je znać przed ludźmi, bo inaczej załoga jechałaby klatkę za pokładem. */
  tick(dt: number): void {
    this.#ticked = true
    this.#crews.clear()
    for (const w of world.players.values()) {
      const id = w.info.statek
      if (id == null) continue
      const crew = this.#crews.get(id)
      const b = world.statki.get(id)
      const helm = b?.info.helm === w.info.id
      // Kroków na pokładzie nikt nie wysyła, a bez nich świat uznałby załogę za zgubioną daleko za rufą
      if (b) [w.tx, w.ty] = [b.tx, b.ty]
      if (!crew) this.#crews.set(id, [w.info.id])
      else if (helm) crew.unshift(w.info.id)
      else crew.push(w.info.id)
    }
    const time = serverNow()
    const wind = windAt(time)
    for (const b of world.statki.values()) {
      const l = this.#look(b)
      l.far = Infinity
      if (b.info.hauled) continue
      const sunk = b.info.sunk === undefined ? 0 : clamp((time - b.info.sunk) / SINK_MS, 0, 1)
      if (sunk === 1) continue
      if (b.info.id !== this.mine) this.#follow(b, l, dt)
      const far = hypot(b.x - this.#x, b.y - this.#z)
      if (far > FAR + 7) continue
      const m = miaraOf(b.info.type)
      l.far = max(0, far - m.front)
      this.#rock(b, l, m, dt, wind, time)
      if (sunk) this.#sink(l, m, sunk)
    }
  }

  /** Fala podnosi dziób, zakręt kładzie na burtę, a wiatr w żaglach pochyla */
  #rock(b: Boat, l: Wyglad, m: Miara, dt: number, wind: Wiatr, time: number): void {
    const type = statekType(b.info.type)
    const [c, s] = [cos(b.angle), sin(b.angle)]
    const amp = swell(world.kind(Math.floor(b.x), Math.floor(b.y))) * (0.6 + wind.force * 1.3)
    // Sama tafla na ekranie jest łagodna, więc sztorm widać dopiero po tym, jak rzuca statkiem
    const wild = 0.7 + seaAt(morze, type, b.x, b.y, time).waves * 1.9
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
      const pitch = ((bow - stern) * amp * wild * 1.3) / max(0.35, reach) + clamp(gain * 0.01, -0.05, 0.05) + up
      const press = sin(wind.angle - b.angle) * wind.force * l.sail * 0.34
      const roll = ((left - right) * amp * wild * 1.5) / max(0.3, m.half) + (press - l.turn * l.v * 0.045) * min(1, light * 1.5)
      const ease = min(1, dt * (2.2 + 5 * light))
      l.pitch += (clamp(pitch * light * 1.5, -0.2, 0.22) - l.pitch) * ease
      l.roll += (clamp(roll, -0.42, 0.42) - l.roll) * ease
      l.y += (WATER_LEVEL + ((bow + stern) / 2) * amp * light - l.y) * min(1, dt * 9)
    }
    this.#q.setFromAxisAngle(UP, -b.angle)
    this.#q.multiply(this.#tilt.setFromAxisAngle(SIDE, l.pitch)).multiply(this.#tilt.setFromAxisAngle(LONG, l.roll))
    l.matrix.compose(this.#at.set(b.x, l.y, b.y), this.#q, this.#size.set(1, 1, 1))
  }

  /** Dostojnie: najpierw lekki przechył, potem dziób pod wodę, a na końcu rufa staje i znika */
  #sink(l: Wyglad, m: Miara, t: number): void {
    const nose = smooth(0.05, 0.75, t) * 0.32 + smooth(0.7, 0.95, t) * 0.6
    const down = smooth(0.1, 0.8, t) * m.tall * 0.5 + smooth(0.78, 1, t) * (m.front * 1.3 + m.tall)
    l.matrix.multiply(this.#part.makeRotationZ(-nose)).multiply(this.#part.makeRotationX(smooth(0, 0.4, t) * 0.13))
    l.matrix.elements[13]! -= down
  }

  // --- Rysowanie ---

  update(f: Frame): void {
    if (!this.#ticked) this.tick(f.dt)
    this.#ticked = false
    this.#x = f.x
    this.#z = f.y
    this.#builds = 0
    const wind = windAt(f.time)
    const near: {b: Boat; far: number; top: number}[] = []
    for (const b of world.statki.values()) {
      const l = this.#look(b)
      if (l.far > FAR) continue
      const m = miaraOf(b.info.type)
      this.#draw(b, l, wind, f.dt)
      this.#wake(b, l, m, f.dt)
      if (l.far < LIT) this.#shine(b, l, m, f.dt)
      if (l.far < 24) this.#guests(b)
      // Własną nazwę widać na tabliczce pulpitu
      if (l.far < 7 && b.info.id !== ui.me?.statek) near.push({b, far: l.far, top: l.y + min(m.tall, 1.6)})
    }
    for (const c of this.#small.values()) c.flush()
    for (const y of this.#yard.values()) y.near.flush()
    for (const p of this.#parts.values()) {
      p.copies.flush()
      p.other?.flush()
    }
    this.#floating(f)
    for (const c of [...this.#bow, ...this.#people, ...this.#ice]) c.flush()
    this.#foam.update(f.dt)
    this.#tags(near, f)
  }

  /** Góry lodowe w okolicy. Stoją od pory roku do pory roku, więc wystarczy szukać ich co sekundę. */
  #floating(f: Frame): void {
    if (f.now > this.#floesAt) {
      this.#floesAt = f.now + 1000
      this.#floes = goryNear(morze, f.x, f.y, 70, f.time)
    }
    for (const {x, y, r, seed} of this.#floes) {
      this.#q.setFromAxisAngle(UP, seed * 6)
      this.#q.multiply(this.#tilt.setFromAxisAngle(SIDE, sin(env.time.value * 0.5 + seed * 9) * 0.035))
      this.#at.set(x, WATER_LEVEL + waveAt(x, y) * 0.02, y)
      this.#ice[Math.floor(seed * 2.99)]!.add(this.#part.compose(this.#at, this.#q, this.#size.set(r, r, r)))
      if (Math.random() < f.dt * 0.8) this.#foam.add(x, y, 0, 0, seed * 6, r * 2.1, r * 2.1, 3, 0.4)
    }
  }

  /** Z daleka sama sylwetka, a z bliska kadłub i jego ruchome części; `null` = jeszcze w budowie */
  #szkutnia(type: string, color: string): Szkutnia | null {
    const key = `${type}|${color}`
    const old = this.#yard.get(key)
    if (old || this.#builds >= BUILDS) return old ?? null
    this.#builds++
    const parts = statekParts(type, color).flatMap((part): Czesc[] => {
      if (!part.shape) return []
      let made = this.#parts.get(part.shape)
      if (!made) {
        made = {
          copies: new Kopie(this.#scene, part.shape.build()),
          other: part.belly ? new Kopie(this.#scene, mirrored(part.shape).build()) : null
        }
        this.#parts.set(part.shape, made)
      }
      return [{part, ...made}]
    })
    const made = {near: new Kopie(this.#scene, statekModel(type, color).build()), parts}
    this.#yard.set(key, made)
    return made
  }

  #draw(b: Boat, l: Wyglad, wind: Wiatr, dt: number): void {
    const {type, color} = b.info
    const kind = statekType(type)
    const close = l.far < 20 + kind.length * 1.5
    const made = close ? this.#szkutnia(type, color) : null
    if (!made) {
      const key = `${type}|${color}`
      let far = this.#small.get(key)
      if (!far) {
        if (this.#builds >= BUILDS) return
        this.#builds++
        this.#small.set(key, (far = new Kopie(this.#scene, statekModelFar(type, color).build())))
      }
      far.add(l.matrix)
      return
    }
    made.near.add(l.matrix)
    this.#animate(b, l, wind, dt)
    for (const {part, copies, other} of made.parts) {
      const flip = other !== null && l.boom < 0
      this.#pose(part, l, wind, b.angle)
      this.#part.compose(this.#at.set(part.x, part.y, part.z), this.#q, this.#size).premultiply(l.matrix)
      ;(flip ? other : copies).add(this.#part)
    }
  }

  #animate(b: Boat, l: Wyglad, wind: Wiatr, dt: number): void {
    const type = statekType(b.info.type)
    l.sail += clamp((b.info.sail ?? 0) - l.sail, -dt * 0.7, dt * 0.7)
    const off = offWind(b.angle, wind)
    // Bom otwiera się tym szerzej, im bardziej z tyłu wieje, a pod wiatr żagiel łopocze
    const flap = off < 0.72 ? sin(env.time.value * 17 + b.info.id) * 0.13 : sin(env.time.value * 2.1) * 0.02
    const want = (sin(wind.angle - b.angle) >= 0 ? 1 : -1) * clamp((off - 0.5) * 0.42, 0.05, 1) + flap
    l.boom += (want - l.boom) * min(1, dt * 2.6)
    l.spin += dt * (l.v / max(1, type.speed)) * PI * 2
    if (b.info.id === this.mine) {
      l.oar = this.oar.phase
      l.pull = this.oar.pull
    } else {
      l.pull += ((rows(type) && abs(l.v) > 0.25 && l.sail < 0.1 ? 1 : 0) - l.pull) * min(1, dt * 4)
      l.oar = (l.oar + dt / 1.15) % 1
    }
    l.ready += clamp((performance.now() < l.aimed ? 1 : 0) - l.ready, -dt * 0.7, dt * 5)
  }

  /** Obrót i skala ruchomej części na tę klatkę; oba zostają w polach roboczych */
  #pose(part: StatekPart, l: Wyglad, wind: Wiatr, angle: number): void {
    const swing = part.swing ?? 0
    this.#size.set(1, 1, 1)
    if (part.kind === 'zagiel') {
      // Bom ucieka na zawietrzną, a reja ustawia się w poprzek wiatru, czyli odwrotnie
      this.#q.setFromAxisAngle(UP, part.turn + l.boom * swing * (part.belly ? 1 : -1))
      this.#size.set(0.35 + 0.65 * l.sail, 0.1 + 0.9 * l.sail, part.belly ? 0.35 + 0.65 * l.sail : 1)
    } else if (part.kind === 'wioslo') {
      const [turn, tilt] = strokeOf(part, l.oar, l.pull)
      this.#q.setFromAxisAngle(UP, turn).multiply(this.#tilt.setFromAxisAngle(LONG, tilt))
    } else if (part.kind === 'wieza') {
      this.#q.setFromAxisAngle(UP, part.turn - clamp(turnTo(-part.turn, l.turret), -swing, swing) * l.ready)
    } else if (part.kind === 'bandera') {
      const [bx, bz] = [cos(wind.angle) * wind.force * 5 - cos(angle) * l.v, sin(wind.angle) * wind.force * 5 - sin(angle) * l.v]
      this.#q.setFromAxisAngle(UP, PI - turnTo(angle, atan2(bz, bx)))
    } else {
      const spin = part.kind === 'radar' ? env.time.value * PI * 2 : l.spin
      const axis = part.axis === 'x' ? LONG : part.axis === 'z' ? SIDE : UP
      this.#q.setFromAxisAngle(axis, (part.rate ?? 1) * spin * (part.axis === 'z' ? -1 : 1))
      if (part.turn) this.#q.premultiply(this.#tilt.setFromAxisAngle(UP, part.turn))
    }
  }

  #wake(b: Boat, l: Wyglad, m: Miara, dt: number): void {
    const v = abs(l.v)
    if (v < 0.3 || l.far > 50 || b.info.sunk !== undefined) return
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
    const step = (0.13 + long * 0.045) * (l.far > 24 ? 2 : 1)
    const force = min(1, v / 3.5)
    if (l.foam > step) {
      l.foam %= step
      const way = l.v > 0 ? 1 : -1
      const [bow, stern] = way > 0 ? [m.front, m.back] : [m.back, m.front]
      // Za rufą woda się kotłuje, a od dziobu rozchodzą się dwa wąsy
      put(
        stern - way * 0.05,
        (Math.random() - 0.5) * m.half,
        0,
        0.24 + m.half * 0.7,
        0.16 + m.half * 0.75,
        1.5 + long * 0.35,
        0.45 + force * 0.55
      )
      for (const side of [-1, 1])
        put(
          bow - way * long * 0.2,
          side * m.half * 0.85,
          side * (0.16 + v * 0.13),
          0.24 + long * 0.045,
          0.09 + long * 0.012,
          1.3 + long * 0.22,
          0.35 + force * 0.6
        )
    }
    if (v < 0.9 || l.v < 0 || l.far > 40) return
    const k = min(1.25, v / max(2.2, statekType(b.info.type).speed)) * min(1, 0.32 + long * 0.11)
    this.#at.set(b.x + c * m.front * 0.93, WATER_LEVEL - 0.01, b.y + s * m.front * 0.93)
    this.#q.setFromAxisAngle(UP, -b.angle)
    this.#size.set(k * 0.95, k * 0.26, k * 0.36 + m.half * 0.22)
    this.#part.compose(this.#at, this.#q, this.#size)
    for (const side of this.#bow) side.add(this.#part)
  }

  /** Nocą czerwone z lewej, zielone z prawej i reflektor na wodzie; do tego dym z kominów */
  #shine(b: Boat, l: Wyglad, m: Miara, dt: number): void {
    const type = statekType(b.info.type)
    const [c, s] = [cos(b.angle), sin(b.angle)]
    const sinking = b.info.sunk !== undefined
    if (env.night.value > 0.12 && l.far < 34 && !(sinking && l.matrix.elements[13]! < WATER_LEVEL - m.tall)) {
      const glow = (lamp: Lamp, along: number, side: number): void => {
        lamp.x = b.x + c * along - s * side
        lamp.z = b.y + s * along + c * side
        lamps.flash(lamp)
      }
      l.deck.r = 1.6 + type.length * 0.42
      l.deck.power = 0.5 + min(0.6, type.length * 0.06)
      glow(l.deck, 0, 0)
      if (l.far < 20) {
        glow(l.left, m.front * 0.5, -m.half - 0.25)
        glow(l.right, m.front * 0.5, m.half + 0.25)
      }
      if (b.info.helm !== null && type.fuel && !sinking) {
        l.beam.angle = b.angle
        l.beam.r = 5 + type.length * 0.4
        glow(l.beam, m.front * 0.8, 0)
      }
    }
    if ((b.info.helm === null && !sinking) || b.info.fuel <= 0 || l.far > 38) return
    l.smoke += dt * (0.55 + min(1, abs(l.v) / type.speed)) * 2.8
    if (l.smoke < 1) return
    l.smoke = 0
    for (const {kind, x, y, z, rate = 0.5} of statekParts(b.info.type, b.info.color)) {
      if (kind !== 'dym' || Math.random() > 0.3 + rate) continue
      this.#at.set(x, y + 0.04, z).applyMatrix4(l.matrix)
      if (this.#at.y < WATER_LEVEL) continue
      this.#puffs.add(this.#at.x, this.#at.y, this.#at.z, {
        color: rate > 0.6 ? '#8b8e97' : '#c3c7ce',
        size: 0.04 + rate * 0.06 + type.length * 0.004,
        grow: 2.6,
        life: 1.5 + type.length * 0.12,
        vy: 0.55,
        vx: c * l.v * 0.3,
        vz: s * l.v * 0.3
      })
    }
  }

  /** Turyści zajmują miejsca, na których nie ma nikogo z graczy */
  #guests(b: Boat): void {
    const n = b.info.guests?.n ?? 0
    if (!n) return
    const seats = statekSeats(b.info.type)
    const crew = this.#crews.get(b.info.id)?.length ?? 0
    for (let i = max(1, crew); i < min(seats.length, max(1, crew) + n); i++) {
      const spot = this.#spot(b.info.id, i)
      if (!spot) return
      const hop = max(0, sin(env.time.value * 2.6 + i * 1.7)) ** 6 * 0.05
      this.#q.setFromAxisAngle(UP, spot.yaw)
      this.#at.set(spot.x, spot.y - (spot.sits ? 0.06 : 0) + hop, spot.z)
      this.#people[(b.info.id + i) % TOURISTS.length]!.add(this.#part.compose(this.#at, this.#q, this.#size.set(1, 1, 1)))
    }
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
      tag.position.set(b.x, top + 0.5 * f.grow, b.y)
      tag.visible = true
    }
    for (let i = shown; i < this.#names.length; i++) this.#names[i]!.visible = false
  }

  // --- Dla reszty gry ---

  tiltOf(id: number): {y: number; pitch: number; roll: number} {
    return this.#looks.get(id) ?? {y: WATER_LEVEL, pitch: 0, roll: 0}
  }

  /** Czy statek jest dość blisko, żeby było go widać i słychać */
  farOf(id: number): number {
    return this.#looks.get(id)?.far ?? Infinity
  }

  #spot(id: number, n: number): Miejscowka | null {
    const b = world.statki.get(id)
    const l = this.#looks.get(id)
    const seat = b && statekSeats(b.info.type)[n]
    if (!b || !l || !seat || l.far > FAR) return null
    this.#at.set(seat.x, seat.y, seat.z).applyMatrix4(l.matrix)
    return {x: this.#at.x, y: this.#at.y, z: this.#at.z, yaw: PI / 2 - b.angle - seat.angle, sits: seat.sit}
  }

  /** Miejsce gracza na pokładzie, już rozkołysane razem ze statkiem; komu zabrakło miejsca, ten siedzi pod pokładem */
  spotOf(id: number, player: number): Miejscowka | null {
    const n = max(0, this.#crews.get(id)?.indexOf(player) ?? 0)
    const spot = this.#spot(id, n)
    if (spot && !n) spot.oars = this.#oars(id, spot)
    return spot
  }

  #oars(id: number, spot: Miejscowka): Oars | undefined {
    const l = this.#looks.get(id)!
    const [a, b] = oarsOf(world.statki.get(id)!.info.type)
    if (!a || !b) return undefined
    const seen = (part: StatekPart): [number, number, number] => {
      const {x, y, z} = this.#at.set(...gripAt(part, l.oar, l.pull)).applyMatrix4(l.matrix)
      return seenFrom(spot, spot.yaw, [x, y, z])
    }
    return hands(seen(a), seen(b))
  }

  /** Wieże obracają się do celu; oddaje wyloty luf w świecie */
  aim(id: number, tx: number, ty: number): Vector3[] {
    const b = world.statki.get(id)
    const l = this.#looks.get(id)
    if (!b || !l) return []
    const angle = atan2(ty - b.y, tx - b.x)
    l.aimed = performance.now() + 2600
    l.turret = turnTo(b.angle, angle)
    const out: Vector3[] = []
    for (const p of statekParts(b.info.type, b.info.color)) {
      if (p.kind !== 'wieza') continue
      const at = new Vector3(p.x, p.y + 0.1, p.z).applyMatrix4(l.matrix)
      out.push(at.add(new Vector3(cos(angle) * 0.4, 0, sin(angle) * 0.4)))
    }
    if (out.length) return out
    // Galeon nie ma wież, tylko armaty wzdłuż burty
    const m = miaraOf(b.info.type)
    const side = sin(angle - b.angle) >= 0 ? 1 : -1
    return [-0.3, 0, 0.3].map(k => new Vector3(k * (m.front - m.back), m.tall * 0.22, side * m.half).applyMatrix4(l.matrix))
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

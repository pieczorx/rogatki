import {Color, InstancedMesh, Matrix4, Quaternion, type Scene, Vector3} from 'three'
import {vehicle} from '../../shared/catalog/vehicles.ts'
import {isHuman, type Look} from '../../shared/characters.ts'
import {drogaPod} from '../../shared/drogi.ts'
import {dirsOf, DX, DY} from '../../shared/geo.ts'
import {world} from '../world.ts'
import {B, BONES} from './chars/bones.ts'
import {Cast, type Model} from './chars/cast.ts'
import {type Figure, figureOf, glassesOf} from './chars/figure.ts'
import {stump} from './chars/things.ts'
import {env} from './env.ts'
import {Shape, WORLD} from './kit.ts'
import {levelAt, levelOf} from './line.ts'
import {SLEEPER_TOP} from './models/rails.ts'
import {footing} from './streets.ts'
import {RAIL_LEVEL} from './tracks.ts'
import type {Trains} from './trains.ts'
import {vehicleSection} from './vehicles/index.ts'
import {WATER_LEVEL} from './water.ts'

const {hypot, sin, cos, min, max, abs, floor, random, PI} = Math

const FALL = 6
const PIECES = 88
const DROPS = 260
const STAINS = 220
/** Plamy schną minutę, a kawałki sprząta się wcześniej */
const DRY = 60
const TIDY = 11

type P3 = readonly [number, number, number]

/** Na co rozpada się postać: kości jednego kawałka, jego środek i miejsca, w których się urwał */
interface Part {
  bones: readonly number[]
  middle: (f: Figure, at: (bone: number) => P3) => P3
  r: number
  /** Kość, przy której widać zerwanie, zwrot (1 = w górę, -1 = w dół, 2 i -2 = na boki) i grubość */
  torn?: readonly (readonly [number, number, number])[]
  /** Buty zostają tam, gdzie stały */
  stays?: boolean
  /** Leci także wtedy, gdy krew jest wyłączona */
  clean?: boolean
}

const limb = (arm: number, hand: number, side: 1 | -1): Part => ({
  bones: [arm, hand, side > 0 ? B.FINGERS_L : B.FINGERS_R],
  middle: ({hold}, at) => [(at(arm)[0] + hold[0] * side) / 2, (at(arm)[1] + hold[1]) / 2, at(arm)[2]],
  r: 0.035,
  torn: [[arm, 1, 0.75]]
})
const leg = (bone: number): Part => ({
  bones: [bone],
  middle: (_, at) => [at(bone)[0], at(bone)[1] * 0.65, at(bone)[2]],
  r: 0.03,
  torn: [[bone, 1, 0.8]]
})
const foot = (bone: number): Part => ({
  bones: [bone],
  middle: (_, at) => [at(bone)[0], at(bone)[1] * 0.5, at(bone)[2] + 0.02],
  r: 0.02,
  torn: [[bone, 1, 0.7]],
  stays: true,
  clean: true
})
const HAT: Part = {bones: [B.HAT, B.SPIN, B.SPIN2], middle: (_, at) => [0, at(B.HAT)[1] + 0.03, at(B.HAT)[2]], r: 0.03, clean: true}
const GLASSES: Part = {bones: [B.HEAD], middle: ({eye}, at) => [0, eye, at(B.EYES)[2]], r: 0.02, clean: true}
const PARTS: readonly Part[] = [
  {
    bones: [B.HEAD, B.EAR_L, B.EAR_R, B.EYES, B.PUPILS, B.BROW_L, B.BROW_R, B.GAPE],
    middle: ({eye}) => [0, eye, 0],
    r: 0.1,
    torn: [[B.HEAD, -1, 1.25]]
  },
  HAT,
  {
    bones: [B.ROOT, B.CHEST, B.CAPE1, B.CAPE2, B.HEM],
    middle: (_, at) => [0, (at(B.ROOT)[1] + at(B.HEAD)[1]) / 2, 0],
    r: 0.08,
    torn: [
      [B.HEAD, 1, 1.3],
      [B.ARM_L, 2, 0.8],
      [B.ARM_R, -2, 0.8],
      [B.LEG_L, -1, 0.85],
      [B.LEG_R, -1, 0.85]
    ]
  },
  limb(B.ARM_L, B.HAND_L, 1),
  limb(B.ARM_R, B.HAND_R, -1),
  leg(B.LEG_L),
  leg(B.LEG_R),
  foot(B.FOOT_L),
  foot(B.FOOT_R),
  {bones: [B.TAIL1, B.TAIL2, B.TAIL3], middle: (_, at) => at(B.TAIL2), r: 0.04}
]

const TAIL = PARTS.at(-1)!
/** Człowiek nie ma ogona, tylko kucyk na tych samych kościach, więc leci razem z głową */
const HUMAN_PARTS = PARTS.filter(p => p !== TAIL).map((p, i) => (i ? p : {...p, bones: [...p.bones, ...TAIL.bones]}))
/** Bez krwi lecą buty, ale nikt nie gubi bosych stóp */
const barefoot = (look: Look): boolean => isHuman(look) && !look.wear.stopy && !look.wear.calosc?.startsWith('outfit:')

interface Piece {
  part: Part
  model: Model
  pivot: Float32Array
  middle: Vector3
  size: number
  at: Vector3
  v: Vector3
  turn: Quaternion
  axis: Vector3
  spin: number
  age: number
  /** Leży i już się nie rusza */
  lies: boolean
  bleeds: boolean
  gore: boolean
  next: number
}

interface Drop {
  at: Vector3
  v: Vector3
  size: number
  live: boolean
}

interface Stain {
  at: Vector3
  turn: Quaternion
  size: number
  age: number
  /** Plama na czole pociągu jedzie razem z nim; `at` liczy się wtedy od środka pierwszego członu */
  train: number | null
  half: number
}

/** Kleks o nierównym brzegu i trzech odpryskach, leży twarzą do góry */
function blot(): Shape {
  const s = new Shape().look({season: 'czysty', gloss: 0.75})
  const patch = (x: number, z: number, r: number, n: number, rough: number): void => {
    const rim = Array.from({length: n}, (_, i): P3 => {
      const a = (i / n) * PI * 2
      const k = r * (1 + (i % 2 ? rough : -rough) * (0.6 + ((i * 7) % 5) / 8))
      return [x + cos(a) * k, 0, z + sin(a) * k]
    })
    rim.forEach((p, i) => void s.tri([x, 0, z], rim[(i + 1) % n]!, p, '#ffffff'))
  }
  patch(0, 0, 0.42, 11, 0.24)
  patch(0.62, 0.12, 0.1, 5, 0.1)
  patch(-0.4, 0.5, 0.12, 6, 0.1)
  patch(-0.1, -0.66, 0.08, 5, 0.1)
  return s
}

const FRESH = new Color('#b90d17')
const DRIED = new Color('#5a0d12')
const UP = new Vector3(0, 1, 0)

/** Na czym leży plama: na podsypce, na chodniku, na wodzie albo na trawie */
export function floorAt(x: number, y: number): number {
  const tx = floor(x)
  const ty = floor(y)
  if (world.swims(x, y)) return WATER_LEVEL
  const ground = world.ground(x, y)
  const tracks = world.naZiemi('rail', tx, ty) | world.naZiemi('tram', tx, ty)
  if (tracks) {
    const [u, v] = [x - tx - 0.5, y - ty - 0.5]
    for (const d of dirsOf(tracks)) {
      const long = hypot(DX[d], DY[d])
      const along = max(0, (u * DX[d] + v * DY[d]) / long)
      if (hypot(u - (DX[d] / long) * along, v - (DY[d] / long) * along) < 0.24) return max(ground, levelOf(tx, ty) + SLEEPER_TOP - 0.004)
    }
  }
  const q = drogaPod(world, x, y)
  return q ? max(ground, levelOf(q.x, q.y)) + footing(q.x, q.y) : ground
}

/** Jak daleko od środka członu sięga jego czoło na danej wysokości i boku; liczone raz na typ */
const noses = new Map<string, (side: number, up: number) => number>()
function noseOf(type: string): (side: number, up: number) => number {
  let nose = noses.get(type)
  if (nose) return nose
  const {position} = vehicleSection(vehicle(type), 0)
  nose = (side, up) => {
    let far = -Infinity
    for (let i = 0; i < position.length; i += 9) {
      const [ax, ay, az, bx, by, bz, cx, cy, cz] = position.slice(i, i + 9) as [
        number,
        number,
        number,
        number,
        number,
        number,
        number,
        number,
        number
      ]
      if (max(ax, bx, cx) <= far) continue
      const area = (by - ay) * (cz - az) - (bz - az) * (cy - ay)
      if (abs(area) < 1e-7) continue
      const p = ((up - ay) * (cz - az) - (side - az) * (cy - ay)) / area
      const q = ((by - ay) * (side - az) - (bz - az) * (up - ay)) / area
      if (p < 0 || q < 0 || p + q > 1) continue
      far = max(far, ax + (bx - ax) * p + (cx - ax) * q)
    }
    return far
  }
  noses.set(type, nose)
  return nose
}

/** Rozjechani, odpryski i plamy. Wszystko z gotowych miejsc: nowy wypadek zajmuje najstarsze. */
export class Krew {
  readonly #cast: Cast
  readonly #pieces: Piece[] = []
  readonly #drops: Drop[] = Array.from({length: DROPS}, () => ({at: new Vector3(), v: new Vector3(), size: 0, live: false}))
  readonly #stains: Stain[] = Array.from({length: STAINS}, () => ({
    at: new Vector3(),
    turn: new Quaternion(),
    size: 0,
    age: Infinity,
    train: null,
    half: 0
  }))
  #drop = 0
  #stain = 0
  readonly #dropMesh: InstancedMesh
  readonly #stainMesh: InstancedMesh
  readonly #trains: Trains
  /** Własny wypadek ogląda się najpierw w zwolnionym tempie */
  pace = 1

  constructor(scene: Scene, trains: Trains) {
    this.#trains = trains
    this.#cast = new Cast(scene)
    const pool = (shape: Shape, most: number, shadow: boolean): InstancedMesh => {
      const mesh = new InstancedMesh(shape.build(), WORLD, most)
      mesh.setColorAt(0, FRESH)
      mesh.frustumCulled = false
      mesh.castShadow = shadow
      mesh.receiveShadow = true
      mesh.count = 0
      scene.add(mesh)
      return mesh
    }
    this.#dropMesh = pool(
      new Shape().look({season: 'czysty', gloss: 0.7}).ico(0, 0, 0, 0.5, '#ffffff', {detail: 0, jag: 0.2, seed: 5}),
      DROPS,
      true
    )
    this.#stainMesh = pool(blot(), STAINS, false)
  }

  // --- Co się dzieje ---

  /** Postać rozpada się na kawałki; bez krwi lecą tylko czapka, okulary i buty */
  crash(look: Look, at: {x: number; y: number; h: number; yaw: number; size: number}, angle: number, v: number, gore: boolean): void {
    const glasses = glassesOf(look)
    const figure = figureOf(glasses?.bare ?? look)
    const hat = isHuman(look) ? look.wear.glowa !== undefined : look.hat !== 'brak'
    const turn = new Quaternion().setFromAxisAngle(UP, at.yaw)
    const joint = (b: number): P3 => [figure.pivot[b * 3]!, figure.pivot[b * 3 + 1]!, figure.pivot[b * 3 + 2]!]
    const [dx, dz] = [cos(angle), sin(angle)]
    const push = min(v, 13)
    const throwOff = (part: Part, model: Model): void => {
      if (this.#pieces.length >= PIECES) this.#pieces.shift()
      const middle = new Vector3(...part.middle(figure, joint))
      const along = part.stays ? push * 0.03 : push * 0.21 * (0.35 + random() * 0.95)
      // Zawsze choć trochę w bok, bo inaczej pociąg połknąłby kawałki, zanim ktokolwiek je zobaczy
      const side = (random() < 0.5 ? -1 : 1) * (part.stays ? 0.8 : 0.9 + random() * (0.4 + push * 0.07))
      this.#pieces.push({
        part,
        model,
        pivot: figure.pivot,
        middle,
        size: at.size,
        at: middle
          .clone()
          .multiplyScalar(at.size)
          .applyQuaternion(turn)
          .add(new Vector3(at.x, at.h, at.y)),
        v: new Vector3(
          dx * along - dz * side,
          part.stays ? 0.7 + random() * 0.5 : 1.7 + random() * 1.9 + push * 0.05,
          dz * along + dx * side
        ),
        turn: turn.clone(),
        axis: new Vector3(-dz + random() - 0.5, (random() - 0.5) * 0.8, dx + random() - 0.5).normalize(),
        spin: (part.stays ? 2 : 7) + random() * 9,
        age: 0,
        lies: false,
        bleeds: gore && part.torn !== undefined && !part.stays,
        gore,
        next: random() * 0.05
      })
    }
    const bare = barefoot(look)
    for (const part of isHuman(look) ? HUMAN_PARTS : PARTS) {
      if (part.bones[0] === B.HAT && !hat) continue
      if (gore || (part.clean && !(bare && part.stays))) throwOff(part, figure.model)
    }
    if (glasses) throwOff(GLASSES, glasses.model)
    if (gore) this.spray(at.x, at.h + 0.5 * figure.top * at.size, at.y, angle, v, 1)
  }

  /** Krople z pędem pociągu, a pod spodem od razu kałuża; `much` 0-1 */
  spray(x: number, h: number, y: number, angle: number, v: number, much: number): void {
    const push = min(v, 13)
    const n = Math.round(95 * much)
    for (let i = 0; i < n; i++) {
      const a = angle + (random() + random() - 1) * 1.5
      const f = (0.3 + random() * 1.2) * (0.5 + push * 0.24)
      this.#splat(
        x,
        h + (random() - 0.4) * 0.12,
        y,
        cos(a) * f,
        0.6 + random() * 3,
        sin(a) * f,
        (0.024 + random() ** 2 * 0.06) * (0.6 + much * 0.4)
      )
    }
    for (let i = 0; i < 3 + much * 5; i++) {
      const far = random() * 0.32 * i * much
      const a = angle + (random() - 0.5) * 0.9
      this.#mark(x + cos(a) * far, y + sin(a) * far, (0.34 - i * 0.03) * (0.5 + much * 0.5))
    }
  }

  /** Ślady na czole pociągu, który to zrobił */
  smear(train: number, much: number): void {
    const info = world.trains.get(train)
    const {look} = vehicle(info?.cars[0]?.type ?? 'ty2')
    if (!info) return
    const nose = noseOf(info.cars[0]!.type)
    for (let i = 0; i < 10 * much; i++) {
      const side = (random() * 2 - 1) * 0.15
      const up = 0.06 + random() * 0.3
      const far = nose(side, up)
      if (far < look.length * 0.2) continue
      const s = this.#take()
      s.train = train
      s.half = look.length / 2
      s.at.set(far + 0.006, up, side)
      s.turn.setFromAxisAngle(new Vector3(0, 0, 1), -PI / 2).multiply(spin.setFromAxisAngle(UP, random() * 6))
      s.size = 0.05 + random() * 0.12
    }
  }

  #splat(x: number, h: number, y: number, vx: number, vy: number, vz: number, size: number): void {
    const d = this.#drops[this.#drop]!
    this.#drop = (this.#drop + 1) % DROPS
    d.at.set(x, h, y)
    d.v.set(vx, vy, vz)
    d.size = size
    d.live = true
  }

  #take(): Stain {
    const s = this.#stains[this.#stain]!
    this.#stain = (this.#stain + 1) % STAINS
    s.age = 0
    s.train = null
    return s
  }

  #mark(x: number, y: number, size: number): void {
    // Na wodzie plama od razu się rozpływa
    if (world.swims(x, y)) return
    const s = this.#take()
    const h = floorAt(x, y)
    const e = 0.12
    slope.set(world.ground(x - e, y) - world.ground(x + e, y), e * 2, world.ground(x, y - e) - world.ground(x, y + e)).normalize()
    s.at.set(x, h + 0.008 + (this.#stain % 8) * 0.0009, y)
    s.turn.setFromUnitVectors(UP, slope).multiply(spin.setFromAxisAngle(UP, random() * 6))
    s.size = size * (1 + env.snow.value * 0.35)
  }

  // --- Klatka ---

  update(dt: number): void {
    const slow = dt * this.pace
    this.#fly(slow)
    this.#rain(slow)
    this.#dry(dt)
  }

  #fly(dt: number): void {
    const cast = this.#cast
    cast.begin()
    const all = this.#pieces
    for (let i = all.length - 1; i >= 0; i--) {
      const p = all[i]!
      p.age += dt
      if (p.age > TIDY) {
        all.splice(i, 1)
        continue
      }
      if (!p.lies) this.#move(p, dt)
      this.#draw(p)
    }
    cast.end(dt)
  }

  #move(p: Piece, dt: number): void {
    p.v.y -= FALL * dt
    p.at.addScaledVector(p.v, dt)
    p.turn.premultiply(spin.setFromAxisAngle(p.axis, p.spin * dt))
    if (p.bleeds && (p.next -= dt) < 0) {
      p.next = 0.05 + random() * 0.07
      this.#splat(p.at.x, p.at.y, p.at.z, p.v.x * 0.5, random() * 0.6, p.v.z * 0.5, 0.02 + random() * 0.03)
    }
    const low = floorAt(p.at.x, p.at.z) + p.part.r * p.size
    if (p.at.y > low) return
    p.at.y = low
    if (p.bleeds && p.v.y < -0.8) this.#mark(p.at.x, p.at.z, 0.1 + random() * 0.14)
    // Każde odbicie zabiera pęd i kręci w inną stronę
    p.v.set(p.v.x * 0.6, -p.v.y * 0.42, p.v.z * 0.6)
    p.spin *= 0.62
    p.axis.set(p.v.z + random() * 0.4 - 0.2, random() * 0.6 - 0.3, -p.v.x + random() * 0.4 - 0.2).normalize()
    if (p.v.y < 0.28) p.lies = true
  }

  #draw(p: Piece): void {
    const {part, pivot, middle} = p
    const size = p.size * min(1, (TIDY - p.age) * 1.6)
    whole.compose(p.at, p.turn, scale.setScalar(size)).multiply(step.makeTranslation(-middle.x, -middle.y, -middle.z))
    const e = whole.elements
    const at = this.#cast.put(p.model)
    // Dopiero teraz, bo `put` może podmienić tablicę na większą
    const out = this.#cast.data
    for (let b = 0; b < BONES; b++) {
      const shown = part.bones.includes(b)
      const [x, y, z] = [pivot[b * 3]!, pivot[b * 3 + 1]!, pivot[b * 3 + 2]!]
      for (let r = 0; r < 3; r++) {
        const o = at + b * 12 + r * 4
        out[o] = shown ? e[r]! : 0
        out[o + 1] = shown ? e[r + 4]! : 0
        out[o + 2] = shown ? e[r + 8]! : 0
        // Reszta ciała zbiega się w stawie, więc skóra przy zerwaniu się zamyka, a nie ciągnie przez pół mapy
        out[o + 3] = shown ? e[r + 12]! : e[r]! * x + e[r + 4]! * y + e[r + 8]! * z + e[r + 12]!
      }
    }
    if (!p.gore || !part.torn) return
    for (const [bone, side, thick] of part.torn) {
      step.makeRotationZ(side === 1 ? 0 : side === -1 ? PI : side === 2 ? -PI / 2 : PI / 2)
      step.scale(scale.setScalar(thick)).setPosition(pivot[bone * 3]!, pivot[bone * 3 + 1]!, pivot[bone * 3 + 2]!)
      step.premultiply(whole)
      const m = step.elements
      const row = this.#cast.put(stump().model)
      for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) this.#cast.data[row + r * 4 + c] = m[r + c * 4]!
    }
  }

  #rain(dt: number): void {
    let n = 0
    for (const d of this.#drops) {
      if (!d.live) continue
      d.v.y -= FALL * dt
      d.at.addScaledVector(d.v, dt)
      if (d.v.y < 0 && d.at.y < floorAt(d.at.x, d.at.z) + 0.01) {
        d.live = false
        if (random() < 0.62) this.#mark(d.at.x, d.at.z, d.size * (1.6 + random() * 1.8))
        continue
      }
      // Kropla wyciąga się w stronę, w którą leci
      const v = d.v.length()
      if (v > 0.01) spin.setFromUnitVectors(UP, way.copy(d.v).divideScalar(v))
      step.compose(d.at, spin, scale.set(d.size, d.size * (1 + v * 0.22), d.size))
      this.#dropMesh.setMatrixAt(n, step)
      this.#dropMesh.setColorAt(n++, FRESH)
    }
    this.#show(this.#dropMesh, n)
  }

  #dry(dt: number): void {
    let n = 0
    for (const s of this.#stains) {
      if (s.age > DRY) continue
      s.age += dt
      const size = s.size * min(1, 0.35 + s.age * 5) * min(1, (DRY - s.age) / 9)
      if (size <= 0) continue
      if (s.train === null) step.compose(s.at, s.turn, scale.setScalar(size))
      else {
        const spot = this.#trains.spot(s.train, s.half)
        if (!spot) {
          s.age = Infinity
          continue
        }
        const h = levelAt(spot.x, spot.y, spot.angle) + RAIL_LEVEL
        whole.makeRotationY(-spot.angle).setPosition(spot.x, h, spot.y)
        step.compose(s.at, s.turn, scale.setScalar(size)).premultiply(whole)
      }
      this.#stainMesh.setMatrixAt(n, step)
      this.#stainMesh.setColorAt(n++, tone.copy(FRESH).lerp(DRIED, min(1, s.age / 30) * (1 - env.snow.value * 0.6)))
    }
    this.#show(this.#stainMesh, n)
  }

  #show(mesh: InstancedMesh, n: number): void {
    mesh.count = n
    mesh.visible = n > 0
    if (!n) return
    mesh.instanceMatrix.needsUpdate = true
    mesh.instanceColor!.needsUpdate = true
  }

  /** Ile czego leży i lata; do zdjęć i testów */
  get count(): {kawalki: number; krople: number; plamy: number} {
    return {
      kawalki: this.#pieces.length,
      krople: this.#drops.filter(d => d.live).length,
      plamy: this.#stains.filter(s => s.age < DRY).length
    }
  }
}

// Robocze, żeby klatka niczego nie tworzyła
const whole = new Matrix4()
const step = new Matrix4()
const scale = new Vector3()
const way = new Vector3()
const slope = new Vector3()
const spin = new Quaternion()
const tone = new Color()

import {BoxGeometry, type BufferGeometry, Group, Mesh, MeshBasicMaterial, type Scene, type Sprite} from 'three'
import {CHUNK, type Dir, dirsOf, DX, DY, hasDir, isDiagonal, tileKey} from '../../shared/geo.ts'
import {advance, type Motion, poseAt, segmentLength, tileAt, trimTail} from '../../shared/motion.ts'
import type {CrossingInfo, Effect, ObstacleInfo} from '../../shared/protocol.ts'
import {exits} from '../../shared/rail.ts'
import {trainNear} from '../net.ts'
import {world} from '../world.ts'
import type {Floats} from './floats.ts'
import {type Shape, WORLD} from './kit.ts'
import {label} from './labels.ts'
import {barrierArm, BARRIER_HEIGHT, BARRIERS, CAR_VARIANTS, carShape, CROSSING_LIGHTS, crossingShape, propShape} from './models/index.ts'
import type {Puffs} from './puffs.ts'
import {levelOf} from './tracks.ts'

/** Rogatki zamykają się, gdy pociąg jest tyle pól przed przejazdem */
const CLOSE_AT = 9
const RAISED = 1.42
const LANE = 0.17
const CAR_SPEED = 2.3
const MAX_CARS = 18

const STUCK = [
  'Szlabanu nie wyłamię!',
  'A kto za to zapłaci?',
  'Dzwonię do szwagra!',
  'Zaraz się podniesie…',
  'Mam zielone!',
  'Spokojnie, zdążę',
  'To nowy lakier!',
  'Nawigacja kazała!'
]
const FREED = ['Wyłamało się samo!', 'A jednak się dało', 'Szwagier miał rację', 'Ufff…']
const CRASHED = ['Mój maluszek!', 'Tylko lusterko…', 'Sprzedam, stan idealny', 'Z ubezpieczenia!', 'Kierunek działał!']
const COW_FREED = ['Muuu!', 'Mu.', 'No muuu już idę']

const from = <T>(list: readonly T[], n: number): T => list[n % list.length]!

const geometries = new Map<Shape, BufferGeometry>()
const built = (s: Shape): BufferGeometry => {
  let g = geometries.get(s)
  if (!g) geometries.set(s, (g = s.build()))
  return g
}

const solid = (s: Shape): Mesh => {
  const mesh = new Mesh(built(s), WORLD)
  mesh.castShadow = mesh.receiveShadow = true
  return mesh
}

const LAMP = new BoxGeometry(0.075, 0.075, 0.075)
const LAMP_ON = new MeshBasicMaterial({color: '#ff3b2e'})
const LAMP_OFF = new MeshBasicMaterial({color: '#5a1c1c'})

interface Arm {
  pivot: Group
  whole: Mesh
  broken: Mesh | null
  length: number
}

interface Post {
  info: CrossingInfo
  root: Group
  arms: Arm[]
  lamps: Mesh[]
  /** 0 = podniesione, 1 = opuszczone */
  down: number
  closed: boolean
  brokenUntil: number
  key: string
}

interface Stuck {
  info: ObstacleInfo
  mesh: Mesh
  bubble: Sprite
  level: number
  turn: number
  since: number
}

interface Car {
  motion: Motion
  mesh: Mesh
  variant: number
  /** Ucieka z przejazdu, więc na nic nie patrzy */
  fleeing: number
  waiting: number
}

interface Flyer {
  mesh: Mesh
  vx: number
  vy: number
  vz: number
  spin: number
  age: number
  landed: boolean
  floor: number
}

export type Cue = (name: 'szlaban' | 'klakson' | 'krowa' | 'pisk', x: number, y: number) => void

/** Przejazdy kolejowe i wszystko, co się na nich dzieje */
export class Crossings {
  readonly #scene: Scene
  readonly #floats: Floats
  readonly #puffs: Puffs
  readonly #cue: Cue
  readonly #posts = new Map<number, Post>()
  readonly #stuck = new Map<number, Stuck>()
  readonly #cars: Car[] = []
  readonly #flyers: Flyer[] = []
  readonly #lost = new Map<number, ObstacleInfo>()
  #clock = 0
  #checkAt = 0
  /** Przejazdy, na których teraz dzwoni dzwonek */
  ringing: {x: number; y: number}[] = []

  constructor(scene: Scene, floats: Floats, puffs: Puffs, cue: Cue) {
    this.#scene = scene
    this.#floats = floats
    this.#puffs = puffs
    this.#cue = cue
    world.on('crossing', c => this.#put(c))
    world.on('crossing-gone', (x, y) => this.#remove(tileKey(x, y)))
    world.on('obstacle', o => this.#block(o))
    world.on('obstacle-gone', (x, y) => this.#unblock(x, y))
    world.on('effect', e => this.#effect(e))
  }

  // --- Budka, światła i rogatki ---

  #remove(key: number): void {
    const p = this.#posts.get(key)
    if (!p) return
    this.#scene.remove(p.root)
    this.#posts.delete(key)
  }

  /** Oś Z modelu biegnie wzdłuż drogi */
  #turn(x: number, y: number): number {
    const d = dirsOf(world.road(x, y))[0]
    if (d !== undefined) return Math.atan2(DX[d], DY[d])
    const r = dirsOf(world.rail(x, y))[0] ?? 2
    return -Math.atan2(DY[r], DX[r])
  }

  #put(info: CrossingInfo): void {
    const id = tileKey(info.x, info.y)
    const old = this.#posts.get(id)
    const key = `${info.category}${info.sign}`
    if (old?.key === key) {
      old.info = info
      return
    }
    this.#remove(id)
    const root = new Group()
    root.position.set(info.x + 0.5, levelOf(info.x, info.y), info.y + 0.5)
    root.rotation.y = this.#turn(info.x, info.y)
    root.add(solid(crossingShape(info.category, info.sign)))
    const arms = BARRIERS[info.category].map((b): Arm => {
      const pivot = new Group()
      pivot.position.set(b.x, BARRIER_HEIGHT, b.z)
      pivot.rotation.set(0, b.turn, RAISED, 'YZX')
      const whole = solid(barrierArm(b.length))
      pivot.add(whole)
      root.add(pivot)
      return {pivot, whole, broken: null, length: b.length}
    })
    const lamps = CROSSING_LIGHTS[info.category].map(([x, y, z]) => {
      const lamp = new Mesh(LAMP, LAMP_OFF)
      lamp.position.set(x, y, z)
      root.add(lamp)
      return lamp
    })
    this.#scene.add(root)
    this.#posts.set(id, {info, root, arms, lamps, down: old?.down ?? 0, closed: old?.closed ?? false, brokenUntil: 0, key})
  }

  #breakArms(p: Post): void {
    p.brokenUntil = this.#clock + 7
    for (const a of p.arms) {
      if (!a.broken) a.pivot.add((a.broken = solid(barrierArm(a.length, true))))
      a.broken.visible = true
      a.whole.visible = false
    }
  }

  // --- Ten, co wjechał ---

  #block(info: ObstacleInfo): void {
    const id = tileKey(info.x, info.y)
    const known = this.#stuck.get(id)
    if (known) {
      if (info.nerve < known.info.nerve) known.since = this.#clock
      known.info = info
      return
    }
    const cow = info.kind === 'krowa'
    const mesh = solid(cow ? propShape('krowa', info.variant) : carShape(info.variant))
    const turn = this.#turn(info.x, info.y) - Math.PI / 2 + (cow ? 0 : info.variant % 2 ? Math.PI : 0)
    const level = levelOf(info.x, info.y) + 0.05
    mesh.position.set(info.x + 0.5, level, info.y + 0.5)
    mesh.rotation.y = turn
    const bubble = label(cow ? 'Mu?' : from(STUCK, info.variant), 'krzyk')
    bubble.position.set(info.x + 0.5, level + 1, info.y + 0.5)
    this.#scene.add(mesh, bubble)
    this.#stuck.set(id, {info, mesh, bubble, level, turn, since: this.#clock})
    this.#cue(cow ? 'krowa' : 'klakson', info.x + 0.5, info.y + 0.5)
  }

  #unblock(x: number, y: number): void {
    const id = tileKey(x, y)
    const s = this.#stuck.get(id)
    if (!s) return
    this.#scene.remove(s.mesh, s.bubble)
    this.#stuck.delete(id)
    // Co się z nim stało, mówi efekt, który przychodzi zaraz po tej wiadomości
    this.#lost.set(id, s.info)
  }

  #effect(e: Effect): void {
    if (e.t !== 'wylamany' && e.t !== 'bum') return
    const id = tileKey(e.x, e.y)
    const info = this.#lost.get(id)
    this.#lost.delete(id)
    const x = e.x + 0.5
    const y = e.y + 0.5
    const level = levelOf(e.x, e.y)
    if (e.t === 'bum') {
      const cow = e.kind === 'krowa'
      const mesh = solid(cow ? propShape('krowa', e.variant) : carShape(e.variant))
      mesh.position.set(x, level + 0.2, y)
      const push = world.moving.get(e.train)
      const a = push ? poseAt(push.motion).angle + (e.variant % 2 ? 0.7 : -0.7) : 0
      this.#scene.add(mesh)
      this.#flyers.push({mesh, vx: Math.cos(a) * 2.6, vy: 6.4, vz: Math.sin(a) * 2.6, spin: 7, age: 0, landed: false, floor: level})
      this.#puffs.burst(x, level + 0.3, y, 14, 2.2, ['#ffffff', '#f6c915', '#ff8a3c'], {size: 0.3, vy: 2, life: 0.7})
      if (!cow) this.#puffs.burst(x, level + 0.3, y, 8, 2.6, ['#aab0bd', '#6f7480'], {size: 0.12, grow: 1, vy: 4, fall: 9, life: 1.3})
      this.#floats.say(x, level + 1.5, y, cow ? 'MUUUUUU!' : from(CRASHED, e.variant), 2.8)
      return
    }
    if (e.how === 'zeszla') {
      this.#floats.say(x, level + 0.9, y, from(COW_FREED, info?.variant ?? 0), 2)
      this.#cue('krowa', x, y)
      return
    }
    if (e.how === 'wylamal') {
      const post = this.#posts.get(id)
      if (post) this.#breakArms(post)
      this.#puffs.burst(x, level + 0.5, y, 14, 2.4, ['#d8322a', '#ffffff'], {size: 0.14, grow: 1, vy: 3.4, fall: 9, life: 1.2})
      this.#cue('szlaban', x, y)
    }
    this.#floats.say(x, level + 1.2, y, e.how === 'wylamal' ? 'TRZASK!' : from(FREED, info?.variant ?? 0), 2)
    this.#flee(e.x, e.y, info?.variant ?? 0)
  }

  /** Uratowany kierowca odjeżdża z piskiem i dalej jest zwykłym autem na drodze */
  #flee(x: number, y: number, variant: number): void {
    const dirs = dirsOf(world.road(x, y)).filter(d => !isDiagonal(d))
    const out = dirs[variant % 2 ? 0 : dirs.length - 1]
    if (out === undefined) return
    const car = this.#car(x, y, out, variant)
    car.fleeing = 2.6
    car.motion.v = 3.4
    this.#cue('pisk', x + 0.5, y + 0.5)
  }

  // --- Ruch na drogach ---

  #car(x: number, y: number, out: Dir, variant: number): Car {
    const mesh = solid(carShape(variant))
    this.#scene.add(mesh)
    const car: Car = {
      motion: {x, y, dirs: [out], seg: 0, d: 0, v: 0, target: CAR_SPEED, acc: 3, brake: 6},
      mesh,
      variant,
      fleeing: 0,
      waiting: 0
    }
    this.#cars.push(car)
    return car
  }

  #spawn(fx: number, fy: number): void {
    for (let i = 0; i < 10; i++) {
      const a = Math.random() * Math.PI * 2
      const r = 9 + Math.random() * 20
      const x = Math.floor(fx + Math.cos(a) * r)
      const y = Math.floor(fy + Math.sin(a) * r)
      const mask = world.road(x, y)
      if (!mask || world.rail(x, y)) continue
      const dirs = dirsOf(mask)
      if (this.#cars.some(c => Math.hypot(c.mesh.position.x - x - 0.5, c.mesh.position.z - y - 0.5) < 1.6)) continue
      this.#car(x, y, dirs[Math.floor(Math.random() * dirs.length)]!, Math.floor(Math.random() * CAR_VARIANTS))
      return
    }
  }

  #drive(car: Car, dt: number, self: {x: number; y: number}): boolean {
    const m = car.motion
    while (m.dirs.length - m.seg < 3) {
      const end = tileAt(m, m.dirs.length)
      const heading = m.dirs.at(-1)!
      const options = exits(world.road(end.x, end.y), heading)
      if (!options.length) break
      m.dirs.push(options[Math.random() < 0.6 ? 0 : Math.floor(Math.random() * options.length)]!)
    }
    car.fleeing = Math.max(0, car.fleeing - dt)
    m.target = car.fleeing ? 3.8 : this.#blocked(car, self) ? 0 : CAR_SPEED
    car.waiting = m.v < 0.05 ? car.waiting + dt : 0
    if (car.waiting > 6 && Math.random() < dt * 0.12) this.#cue('klakson', car.mesh.position.x, car.mesh.position.z)
    advance(m, dt)
    if (m.seg > 3) trimTail(m, 1)
    const p = poseAt(m)
    const x = p.x - Math.sin(p.angle) * LANE
    const z = p.y + Math.cos(p.angle) * LANE
    const tx = Math.floor(p.x)
    const ty = Math.floor(p.y)
    car.mesh.position.set(x, Math.max(world.ground(x, z), levelOf(tx, ty)) + 0.04, z)
    car.mesh.rotation.y = -p.angle
    // Koniec drogi: auto znika za zakrętem, którego nie widać
    return m.seg < m.dirs.length || m.d < segmentLength(m, m.seg) - 0.02
  }

  #blocked(car: Car, self: {x: number; y: number}): boolean {
    const m = car.motion
    for (let i = m.seg + 1; i <= Math.min(m.seg + 2, m.dirs.length); i++) {
      const t = tileAt(m, i)
      const id = tileKey(t.x, t.y)
      const post = this.#posts.get(id)
      if ((post?.closed && post.info.category !== 'W') || this.#stuck.has(id)) {
        if (i === m.seg + 1 && m.d > 0.28) return true
      }
    }
    const p = car.mesh.position
    const a = -car.mesh.rotation.y
    const cos = Math.cos(a)
    const sin = Math.sin(a)
    const inWay = (x: number, z: number, reach: number): boolean => {
      const along = (x - p.x) * cos + (z - p.z) * sin
      return along > 0.1 && along < reach && Math.abs((z - p.z) * cos - (x - p.x) * sin) < 0.26
    }
    if (inWay(self.x, self.y, 0.95)) return true
    return this.#cars.some(o => o !== car && inWay(o.mesh.position.x, o.mesh.position.z, 1.1))
  }

  // --- Klatka ---

  update(dt: number, focusX: number, focusY: number, self: {x: number; y: number}, grow: number): void {
    this.#clock += dt
    const check = this.#clock >= this.#checkAt
    if (check) {
      this.#checkAt = this.#clock + 0.15
      this.ringing = []
    }
    const blink = Math.floor(this.#clock * 2.6) % 2
    for (const p of this.#posts.values()) {
      const {x, y, category} = p.info
      if (check) {
        p.closed = this.#stuck.get(tileKey(x, y))?.info.kind === 'auto' || trainNear(x, y) < CLOSE_AT
        if (p.closed && category !== 'D' && category !== 'W') this.ringing.push({x: x + 0.5, y: y + 0.5})
      }
      p.down += Math.max(-dt * 0.8, Math.min(dt * 0.9, (p.closed ? 1 : 0) - p.down))
      const smooth = p.down * p.down * (3 - 2 * p.down)
      const bounce = p.closed && p.down === 1 ? 0 : Math.sin(this.#clock * 30) * 0.006
      const mended = p.brokenUntil < this.#clock
      for (const a of p.arms) {
        a.pivot.rotation.z = RAISED * (1 - smooth) + bounce
        if (mended && a.broken?.visible) {
          a.broken.visible = false
          a.whole.visible = true
        }
      }
      p.lamps.forEach((lamp, i) => (lamp.material = p.closed && i % 2 === blink ? LAMP_ON : LAMP_OFF))
    }
    for (const s of this.#stuck.values()) this.#panic(s, grow)
    this.#traffic(dt, focusX, focusY, self)
    this.#fly(dt)
    for (const id of this.#lost.keys()) if (this.#lost.size > 20) this.#lost.delete(id)
  }

  /** Auto miota się między rogatkami: metr w przód, metr w tył */
  #panic(s: Stuck, grow: number): void {
    const t = this.#clock
    const {x, y, kind} = s.info
    const wide = kind === 'krowa' ? 0.02 : 0.11
    const go = Math.sin(t * 5.2 + s.info.variant) * wide
    s.mesh.position.set(x + 0.5 + Math.cos(s.turn) * go, s.level + Math.abs(Math.sin(t * 17)) * 0.018, y + 0.5 - Math.sin(s.turn) * go)
    const scared = Math.max(0, 1 - (t - s.since) * 2.2)
    s.mesh.rotation.z = Math.cos(t * 5.2 + s.info.variant) * 0.05
    s.mesh.scale.set(1, 1 + scared * 0.35, 1)
    const {ratio} = s.bubble.userData as {ratio: number}
    const tall = 0.62 * grow * (1 + scared * 0.4) * (1 + Math.sin(t * 8) * 0.03)
    s.bubble.scale.set(tall * ratio, tall, 1)
    s.bubble.position.y = s.level + 0.75 + tall / 2
  }

  #traffic(dt: number, fx: number, fy: number, self: {x: number; y: number}): void {
    if (this.#cars.length < MAX_CARS && Math.random() < dt * 3) this.#spawn(fx, fy)
    for (let i = this.#cars.length - 1; i >= 0; i--) {
      const car = this.#cars[i]!
      const tile = tileAt(car.motion, car.motion.seg)
      const next = car.motion.dirs[car.motion.seg]
      const gone = !world.road(tile.x, tile.y) || (next !== undefined && !hasDir(world.road(tile.x, tile.y), next))
      const far = Math.hypot(tile.x - fx, tile.y - fy) > CHUNK * 1.25
      if (!gone && !far && this.#drive(car, dt, self)) continue
      this.#scene.remove(car.mesh)
      this.#cars.splice(i, 1)
    }
  }

  #fly(dt: number): void {
    for (let i = this.#flyers.length - 1; i >= 0; i--) {
      const f = this.#flyers[i]!
      f.age += dt
      const {mesh} = f
      if (!f.landed) {
        f.vy -= 13 * dt
        mesh.position.x += f.vx * dt
        mesh.position.y += f.vy * dt
        mesh.position.z += f.vz * dt
        mesh.rotation.z += f.spin * dt
        mesh.rotation.y += f.spin * 0.4 * dt
        const floor = Math.max(f.floor, world.ground(mesh.position.x, mesh.position.z))
        if (mesh.position.y <= floor && f.vy < 0) {
          mesh.position.y = floor + 0.03
          f.landed = true
          mesh.rotation.z = 0
          this.#puffs.burst(mesh.position.x, floor + 0.1, mesh.position.z, 9, 1.4, ['#d9c9a8', '#efe5cf'], {size: 0.24, vy: 0.7})
        }
      } else {
        // Zgnieciony jak puszka, po czym powoli wraca do siebie
        const k = Math.exp(-(f.age % 100) * 1.1)
        mesh.scale.set(1 + k * 0.5, 1 - k * 0.8, 1 + k * 0.4)
      }
      if (f.age < 5.5) continue
      this.#puffs.burst(mesh.position.x, mesh.position.y + 0.2, mesh.position.z, 6, 0.7, ['#ffffff'], {size: 0.26, vy: 0.8})
      this.#scene.remove(mesh)
      this.#flyers.splice(i, 1)
    }
  }

  /** Najbliższe auto albo krowa na torach w zasięgu głosu */
  stuckNear(x: number, y: number, reach: number): ObstacleInfo | null {
    let best: ObstacleInfo | null = null
    let near = reach
    for (const {info} of this.#stuck.values()) {
      const far = Math.hypot(info.x + 0.5 - x, info.y + 0.5 - y)
      if (far >= near) continue
      near = far
      best = info
    }
    return best
  }
}

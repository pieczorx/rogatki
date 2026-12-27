import {type BufferGeometry, Group, Mesh, type Scene, type Sprite} from 'three'
import {GOODS} from '../../shared/catalog/types.ts'
import {vehicle} from '../../shared/catalog/vehicles.ts'
import {type Consist, consistOf, COUPLING} from '../../shared/consist.ts'
import {type Pose, poseAt} from '../../shared/motion.ts'
import type {CarInfo, TrainInfo} from '../../shared/protocol.ts'
import {type RailTrain, world} from '../world.ts'
import {WORLD} from './kit.ts'
import {label, setLabel, sizeLabel} from './labels.ts'
import type {Puffs} from './puffs.ts'
import {levelAt, RAIL_LEVEL} from './tracks.ts'
import {cargoLoad, vehicleSections} from './vehicles/index.ts'

interface Section {
  mesh: Mesh
  /** Odległość środka członu od czoła pociągu */
  behind: number
  length: number
  /** 0 = normalny, 1 = na wdechu */
  squeeze: number
  side: number
  x: number
  z: number
  angle: number
}

interface Drawn {
  root: Group
  info: TrainInfo
  consist: Consist
  sections: Section[]
  name: Sprite
  smoke: number
  /** Prędkość z poprzedniej klatki, żeby poznać ruszanie i hamowanie */
  speed: number
  tall: number
}

const models = new Map<string, BufferGeometry[]>()
const loads = new Map<string, BufferGeometry>()

function modelOf(car: CarInfo): BufferGeometry[] {
  const key = `${car.type}|${car.paint?.body ?? ''}|${car.paint?.accent ?? ''}`
  let made = models.get(key)
  if (!made) {
    made = vehicleSections(vehicle(car.type), car.paint).map(s => s.build())
    models.set(key, made)
  }
  return made
}

function loadOf(car: CarInfo): BufferGeometry | null {
  const {load} = car
  const v = vehicle(car.type)
  if (!load || !v.cargo) return null
  // Cztery stopnie zapełnienia, bo inaczej każda sztuka towaru byłaby nową siatką
  const fill = Math.ceil((Math.min(load.amount, v.cargo) / v.cargo) * 4) / 4
  if (!fill) return null
  const key = `${car.type}|${load.goods}|${fill}`
  let made = loads.get(key)
  if (!made) loads.set(key, (made = cargoLoad(v, GOODS[load.goods].color, fill).build()))
  return made
}

export interface Spot extends Pose {
  z: number
}

export class Trains {
  readonly #scene: Scene
  readonly #puffs: Puffs
  readonly #drawn = new Map<number, Drawn>()

  constructor(scene: Scene, puffs: Puffs) {
    this.#scene = scene
    this.#puffs = puffs
    world.on('train', info => this.#dress(info))
    world.on('train-gone', id => this.#remove(id))
  }

  #remove(id: number): void {
    const d = this.#drawn.get(id)
    if (!d) return
    this.#scene.remove(d.root)
    this.#drawn.delete(id)
  }

  #dress(info: TrainInfo): void {
    const old = this.#drawn.get(info.id)
    const same = old && JSON.stringify(old.info.cars) === JSON.stringify(info.cars)
    if (old && same) {
      old.info = info
      return
    }
    if (old) this.#scene.remove(old.root)
    const root = new Group()
    const sections: Section[] = []
    let behind = 0
    let tall = 0
    info.cars.forEach((car, i) => {
      const {look} = vehicle(car.type)
      const load = loadOf(car)
      if (i) behind += COUPLING
      for (const geometry of modelOf(car)) {
        const mesh = new Mesh(geometry, WORLD)
        mesh.castShadow = mesh.receiveShadow = true
        if (load) {
          const cargo = new Mesh(load, WORLD)
          cargo.castShadow = true
          mesh.add(cargo)
        }
        geometry.computeBoundingBox()
        if (!i) tall = Math.max(tall, geometry.boundingBox!.max.y)
        root.add(mesh)
        sections.push({mesh, behind: behind + look.length / 2, length: look.length, squeeze: 0, side: 1, x: 0, z: 0, angle: 0})
        behind += look.length
      }
    })
    const name = label(info.name, 'tablica')
    name.visible = false
    root.add(name)
    root.visible = false
    this.#scene.add(root)
    this.#drawn.set(info.id, {
      root,
      info,
      consist: consistOf(info.cars, info.layer),
      sections,
      name,
      smoke: 0,
      speed: 0,
      tall: Math.min(tall, 1.1)
    })
  }

  consist(id: number): Consist | undefined {
    return this.#drawn.get(id)?.consist
  }

  /** Miejsce w pociągu oddalone od czoła o `behind` */
  spot(id: number, behind = 0): Spot | null {
    const t = world.moving.get(id)
    if (!t) return null
    const p = poseAt(t.motion, behind + t.lag)
    return {...p, z: levelAt(p.x, p.y, p.angle) + RAIL_LEVEL}
  }

  roof(id: number): number {
    return this.#drawn.get(id)?.tall ?? 0.7
  }

  /** Pociąg pod wskazanym punktem gruntu */
  at(x: number, y: number, reach = 0.55): number | null {
    let best: number | null = null
    let near = reach
    for (const [id, d] of this.#drawn) {
      for (const s of d.sections) {
        const dx = x - s.x
        const dz = y - s.z
        const along = Math.abs(dx * Math.cos(s.angle) + dz * Math.sin(s.angle)) - s.length / 2
        const across = Math.abs(dz * Math.cos(s.angle) - dx * Math.sin(s.angle)) - 0.2
        const far = Math.hypot(Math.max(0, along), Math.max(0, across))
        if (far >= near) continue
        near = far
        best = id
      }
    }
    return best
  }

  /** Pociągi w zasięgu ręki, od najbliższego */
  near(x: number, y: number, reach: number): number[] {
    const out: {id: number; far: number}[] = []
    for (const [id, d] of this.#drawn) {
      if (!d.root.visible) continue
      const far = Math.min(...d.sections.map(s => Math.max(0, Math.hypot(s.x - x, s.z - y) - s.length / 2)))
      if (far <= reach) out.push({id, far})
    }
    return out.sort((a, b) => a.far - b.far).map(o => o.id)
  }

  update(dt: number, focusX: number, focusY: number, grow: number, riding: number | null): void {
    const cells = new Map<string, {id: number; s: Section}[]>()
    for (const [id, d] of this.#drawn) {
      const t = world.moving.get(id)
      d.root.visible = t !== undefined
      if (!t) continue
      for (const s of d.sections) {
        this.#place(t, s, dt)
        const cell = `${Math.floor(s.x)},${Math.floor(s.z)}`
        const list = cells.get(cell)
        if (list) list.push({id, s})
        else cells.set(cell, [{id, s}])
      }
    }
    for (const [id, d] of this.#drawn) {
      const t = world.moving.get(id)
      if (!t) continue
      for (const s of d.sections) this.#squeeze(id, s, cells, dt)
      const head = d.sections[0]!
      const far = Math.hypot(head.x - focusX, head.z - focusY)
      d.name.visible = far < 13 && id !== riding
      if (d.name.visible) {
        setLabel(d.name, d.info.name, 'tablica')
        sizeLabel(d.name, 0.72 * grow)
        d.name.position.set(head.x, head.mesh.position.y + d.tall + 0.45 * grow, head.z)
      }
      if (far < 45) this.#breathe(d, t, dt)
      d.speed = t.motion.v
    }
  }

  /** Człon stoi na dwóch wózkach, więc na łuku ścina zakręt jak prawdziwy wagon */
  #place(t: RailTrain, s: Section, dt: number): void {
    const bogie = s.length * 0.31
    const a = poseAt(t.motion, s.behind - bogie + t.lag)
    const b = poseAt(t.motion, s.behind + bogie + t.lag)
    const ha = levelAt(a.x, a.y, a.angle)
    const hb = levelAt(b.x, b.y, b.angle)
    const dx = a.x - b.x
    const dz = a.y - b.y
    const flat = Math.hypot(dx, dz)
    s.x = (a.x + b.x) / 2
    s.z = (a.y + b.y) / 2
    s.angle = flat > 0.01 ? Math.atan2(dz, dx) : a.angle
    s.mesh.rotation.set(0, -s.angle, flat > 0.01 ? Math.atan2(ha - hb, flat) : 0, 'YZX')
    // Leciutkie bujanie w biegu
    const sway = Math.sin(performance.now() / 170 + s.behind * 2.2) * Math.min(1, t.motion.v / 5) * 0.018
    s.mesh.rotation.x = sway
    s.mesh.position.set(s.x, (ha + hb) / 2 + RAIL_LEVEL, s.z)
    s.squeeze *= Math.exp(-dt * 6)
  }

  /** Dwa pociągi na jednym torze mijają się na wdechu: oba chudną i przytulają się do swojego boku */
  #squeeze(id: number, s: Section, cells: Map<string, {id: number; s: Section}[]>, dt: number): void {
    const cx = Math.floor(s.x)
    const cy = Math.floor(s.z)
    for (let x = cx - 1; x <= cx + 1; x++) {
      for (let y = cy - 1; y <= cy + 1; y++) {
        for (const o of cells.get(`${x},${y}`) ?? []) {
          if (o.id === id) continue
          const dx = o.s.x - s.x
          const dz = o.s.z - s.z
          const along = Math.abs(dx * Math.cos(s.angle) + dz * Math.sin(s.angle))
          const across = Math.abs(dz * Math.cos(s.angle) - dx * Math.sin(s.angle))
          if (across > 0.42 || along > (s.length + o.s.length) / 2 + 0.35) continue
          s.squeeze += (1 - s.squeeze) * (1 - Math.exp(-dt * 16))
          // Jadące z naprzeciwka trzymają się swojej prawej, a jadące w tę samą stronę dzielą się numerem
          s.side = Math.cos(s.angle - o.s.angle) < 0 || id < o.id ? 1 : -1
        }
      }
    }
    const k = s.squeeze < 0.02 ? 0 : s.squeeze
    s.mesh.scale.set(1, 1 + 0.12 * k, 1 - 0.7 * k)
    const off = 0.2 * k * s.side
    s.mesh.position.x -= Math.sin(s.angle) * off
    s.mesh.position.z += Math.cos(s.angle) * off
  }

  #breathe(d: Drawn, t: RailTrain, dt: number): void {
    const {lead} = d.consist
    const moving = t.motion.v > 0.1
    const pulling = t.motion.v > d.speed + 0.001
    const steam = lead.traction === 'para'
    if (!steam && lead.traction !== 'spalinowy') return
    const rate = steam ? (moving ? 3 + t.motion.v * 1.5 : 0.7) : pulling ? 7 : moving ? 0.8 : 0
    d.smoke += dt * rate
    if (d.smoke < 1) return
    d.smoke = 0
    const head = d.sections[0]!
    const ahead = head.length * (steam ? 0.3 : 0.12)
    const x = head.x + Math.cos(head.angle) * ahead
    const z = head.z + Math.sin(head.angle) * ahead
    const y = head.mesh.position.y + (steam ? 0.86 : 0.72)
    const drift = (Math.random() - 0.5) * 0.3
    if (steam)
      this.#puffs.add(x, y, z, {color: pulling ? '#8f8b96' : '#f3f1f4', size: 0.17, grow: 3.4, life: 2.1, vx: drift, vz: drift, vy: 0.95})
    else this.#puffs.add(x, y, z, {color: '#6d6872', size: 0.09, grow: 2.6, life: 0.9, vx: drift, vz: drift, vy: 0.7})
  }
}

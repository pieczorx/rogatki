import {Group, Matrix4, Mesh, type Object3D} from 'three'
import {weatherOf} from '../../shared/climate.ts'
import type {HumanLook} from '../../shared/ludzie.ts'
import {vehicle} from '../../shared/catalog/vehicles.ts'
import {clamp} from '../../shared/geo.ts'
import {hash, noise2} from '../../shared/random.ts'
import {randomAnimal} from '../profile.ts'
import {Batch} from '../render/batch.ts'
import {Actor, BODY, type Doing} from '../render/chars/actor.ts'
import {Cast} from '../render/chars/cast.ts'
import type {Trick} from '../render/chars/moves.ts'
import {seatOf} from '../render/chars/seating.ts'
import {Shape, WORLD} from '../render/kit.ts'
import type {Knot} from '../render/line.ts'
import {
  barrierArm,
  BARRIER_HEIGHT,
  BARRIERS,
  buildingShape,
  CROSSING_LIGHTS,
  crossingShape,
  propShape,
  type TreeKind,
  treeShape
} from '../render/models/index.ts'
import {crossingHut} from '../render/models/track.ts'
import {Stage} from '../render/stage.ts'
import {drawBed, drawRails, drawSleepers} from '../render/tracks.ts'
import {type Baked, bake} from '../render/vehicles/bryla.ts'
import {Fleet, STATE} from '../render/vehicles/fleet.ts'
import {vehicleSection, vehicleWhole} from '../render/vehicles/index.ts'
import {wywolaj} from './portrety.ts'

const {sin, cos, tan, abs, max, min, exp, PI, hypot, floor} = Math

/** Tor biegnie za plecami postaci, a droga prosto na kamerę */
const TRACK = -2.5
const RAIL = 0.115
const ROAD = 0.36
/** Co tyle sekund przejeżdża pociąg, a rogatki są opuszczone tyle przed nim */
const EVERY = 17
const SPAN = 26
/** Ziemia sięga za kamerę także na wysokim telefonie */
const NEAR = 11
/** Dotąd dobiega postać po „Graj” */
const FAR = TRACK - 2.6
/** Tyle świata mieści się w kadrze na wysokość: wysoka postać z irokezem i trochę powietrza */
const TALL = 0.86 * BODY

type Consist = readonly string[]
const TRAINS: readonly Consist[] = [
  ['ty2', 'wagon-120a', 'wagon-120a'],
  ['drezyna'],
  ['ep07p', 'wagon-111a', 'wagon-wars', 'wagon-111a'],
  ['en57'],
  ['drezyna'],
  ['ed250']
]

const relief = noise2(11)
/** Płasko przy drodze i torze, dalej pagórki, a na horyzoncie góry */
function land(x: number, z: number): number {
  const road = max(0, abs(x) - 1.1)
  const track = z < TRACK ? max(0, TRACK - z - 4.2) : 0
  const far = min(1, hypot(road * 0.16, track * 0.12))
  const hill = far * (0.5 + relief(x * 0.13, z * 0.13) * 1.5)
  const mountain = max(0, -z - 24) * 0.42 * (0.72 + relief(x * 0.09 + 9, z * 0.05) * 1.1) * min(1, abs(x) * 0.05 + 0.35)
  return max(-0.02, hill) + max(0, mountain)
}

/** Oczko siatki terenu: im dalej, tym większe */
const step = (v: number): number => (v < 14 ? 0.8 : v < 30 ? 1.7 : 4)

function ground(): Shape {
  const s = new Shape()
  const greens = ['#7fb04a', '#86b850', '#78a845', '#8dbd55']
  const rows: number[] = []
  for (let z = NEAR; z > -64; z -= step(-z)) rows.push(z)
  const cols: number[] = [0]
  for (let x = 0.8; x < 56; x += step(x)) cols.push(x, -x)
  cols.sort((a, b) => a - b)
  const at = (i: number, j: number): [number, number, number] => {
    const near = abs(cols[i]!) < 1 || rows[j]! > TRACK - 1.4
    const jog = near ? 0 : 0.28
    const x = cols[i]! + (((hash(i, j, 1) & 255) / 255) * 2 - 1) * jog
    const z = rows[j]! + (((hash(i, j, 2) & 255) / 255) * 2 - 1) * jog
    return [x, land(x, z) - 0.012, z]
  }
  for (let j = 1; j < rows.length; j++) {
    for (let i = 1; i < cols.length; i++) {
      const [a, b, c, d] = [at(i - 1, j - 1), at(i, j - 1), at(i, j), at(i - 1, j)]
      const high = (a[1] + b[1] + c[1] + d[1]) / 4
      const paint = (k: number): string => {
        const h = hash(i, j, k)
        if (high > 9.5) return ['#f4f8fc', '#e6eef6', '#ffffff'][h % 3]!
        if (high > 4.2) return ['#8f8a86', '#9b958f', '#837e7c'][h % 3]!
        return greens[h % 4]!
      }
      s.look({season: high > 4.2 ? 'czysty' : 'trawa', hue: hash(i >> 2, j >> 2) % 32})
      s.tri(a, b, c, paint(3)).tri(a, c, d, paint(4))
    }
  }
  return s
}

function road(): Shape {
  const s = new Shape().look({season: 'odsniezany'})
  const strip = (x0: number, x1: number, z0: number, z1: number, y: number, color: string): void =>
    void s.quad([x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0], color)
  const end = -21
  strip(-ROAD, ROAD, end, NEAR, 0.035, '#5d5f6b')
  for (const side of [-1, 1]) {
    const [a, b] = side > 0 ? [ROAD, ROAD + 0.12] : [-ROAD - 0.12, -ROAD]
    for (const [z0, z1] of [
      [end, TRACK - 0.62],
      [TRACK + 0.62, NEAR]
    ] as const) {
      strip(a, b, z0, z1, 0.06, '#c9c3b8')
      const x = side * ROAD
      if (side > 0) s.quad([x, 0.035, z0], [x, 0.035, z1], [x, 0.06, z1], [x, 0.06, z0], '#a9a398')
      else s.quad([x, 0.035, z1], [x, 0.035, z0], [x, 0.06, z0], [x, 0.06, z1], '#a9a398')
    }
  }
  for (let z = NEAR; z > end; z -= 0.62) if (abs(z - TRACK) > 0.7) strip(-0.016, 0.016, z - 0.2, z, 0.039, '#f1ede2')
  // Płyty na przejeździe między szynami
  for (const [z, w] of [
    [0, 0.24],
    [-0.3, 0.2],
    [0.3, 0.2]
  ] as const)
    s.box(0, 0.03, TRACK + z, ROAD * 2, 0.078, w, '#8d8f98', {top: '#9a9ca5'})
  return s
}

/** Świat za ekranem startowym: przejazd, po którym co chwilę coś jedzie, i postać przed rogatkami */
export class Scena {
  readonly #stage: Stage
  readonly #cast: Cast
  readonly #actor: Actor
  readonly #doing: Doing = {x: 0, y: 0.035, z: 0, speed: 0, yaw: 0, wait: 'jaskinia'}
  readonly #arms: Group[] = []
  readonly #lights: Mesh[] = []
  readonly #clouds: {mesh: Object3D; speed: number}[] = []
  readonly #trains = new Map<string, Group>()
  readonly #crew = [0, 1].map(i => ({
    actor: new Actor(randomAnimal(), 50 + i),
    doing: {x: 0, y: 0, z: 0, speed: 0} as Doing,
    place: seatOf([{type: 'drezyna'}], i)
  }))
  /** Drezynie musi chodzić wahacz, więc nie może być nieruchomą bryłą jak inne pociągi */
  readonly #fleet: Fleet
  readonly #cart = {model: null as Baked | null, matrix: new Matrix4(), state: new Float32Array(STATE)}
  #run = 0
  #pokes = 0
  #train: {group: Group; long: number; speed: number; cars: Consist} | null = null
  #clock = EVERY - 2.5
  #arm = 0
  #turn = 0
  #spin = 0
  #held = false
  #idle = 0
  #open = false
  #gone = 0
  #last = performance.now()
  #frame = 0
  #loose = true
  #room: {x: number; y: number; width: number; height: number} | null = null

  constructor(canvas: HTMLCanvasElement, look: HumanLook, high: boolean) {
    this.#stage = new Stage(canvas, high)
    const s = this.#stage
    s.labels = false
    s.blur = 0.55
    s.force.weather = weatherOf('slonce')
    // Pora roku jest ta sama co w grze, ale na wejściu zawsze trwa późne popołudnie, bo wtedy świat jest najładniejszy
    s.force.hour = 16.6
    s.distance = 3.1
    s.tilt = 0.45
    s.yaw = 0.24
    this.#cast = new Cast(s.scene)
    this.#fleet = new Fleet(s.scene)
    this.#actor = new Actor(look, 3)
    this.#build()
    window.addEventListener('resize', this.#resize)
    s.renderer.setAnimationLoop(this.#draw)
    this.#actor.gesture('macha')
  }

  readonly #resize = (): void => this.#stage.resize()

  #solid(shape: Shape, shadow = true): Mesh {
    const mesh = new Mesh(shape.build(), WORLD)
    mesh.castShadow = shadow
    mesh.receiveShadow = true
    return mesh
  }

  #build(): void {
    const {scene} = this.#stage
    scene.add(this.#solid(ground(), false), this.#solid(road(), false))

    const things = new Batch()
    const line: Knot[] = [-SPAN, SPAN].map(x => ({x, y: 0, z: TRACK, nx: 0, nz: 1}))
    const track = new Shape()
    drawBed(track, line, 0.2)
    drawSleepers({s: track, put: (shape, x, y, z, turn, scale) => things.add(shape, x, y, z, turn, scale)}, line, true, 5)
    drawRails(track, line)
    things.add(track, 0, 0, 0)
    things.add(crossingShape('A', true), 0, 0, TRACK)
    things.add(crossingHut(1), -1.7, 0, TRACK + 1.15)

    const put = (shape: Shape, x: number, z: number, turn = 0, scale = 1): void => things.add(shape, x, land(x, z), z, turn, scale)
    const homes = [
      'dom',
      'dom',
      'sklepik',
      'kamienica',
      'dom',
      'kamienica',
      'dom',
      'lodziarnia',
      'kosciol',
      'dom',
      'kamienica',
      'dom'
    ] as const
    homes.forEach((id, i) => {
      const side = i % 2 ? 1 : -1
      const z = TRACK - 2.1 - floor(i / 2) * 1.12
      put(buildingShape(id, i * 5 + 2), side * (id === 'kosciol' ? 1.6 : 1.04), z, side > 0 ? -PI / 2 : PI / 2)
    })
    const trees: TreeKind[] = ['lipa', 'dab', 'brzoza', 'jablon', 'swierk', 'wisnia', 'topola', 'krzak', 'kwitnacy']
    for (let i = 0; i < 130; i++) {
      const h = hash(i, 77)
      const side = i % 2 ? 1 : -1
      const x = side * (1.9 + ((h & 1023) / 1023) ** 1.4 * 24)
      const z = 2.4 - (((h >>> 10) & 1023) / 1023) * 32
      // Drzewo nie może wyrosnąć na torze, w budce ani zaraz przed kamerą
      if (abs(z - TRACK) < 0.9 || (z > TRACK && abs(x) < 3.2) || (z > 0.4 && abs(x) < 6)) continue
      const near = z > TRACK - 9 ? trees : (['swierk', 'sosna', 'dab', 'swierk'] as TreeKind[])
      put(treeShape(near[h % near.length]!, i), x, z, h % 7, 0.85 + ((h >>> 20) & 255) / 700)
    }
    put(propShape('latarnia', 1), 0.62, TRACK - 1.3)
    put(propShape('lawka', 0), 1.05, TRACK + 1.1, -0.35)
    put(propShape('bocian', 0), 2.6, TRACK - 1.7)
    put(propShape('krowa', 1), 3.4, TRACK - 3.2, 2.2)
    put(propShape('krowa', 2), 4.6, TRACK - 4.1, 0.6)
    put(propShape('stog', 0), -4.2, TRACK - 3.4)
    for (let i = 0; i < 34; i++) {
      const h = hash(i, 31)
      const x = (i % 2 ? 1 : -1) * (0.62 + ((h & 255) / 255) * 3.4)
      const z = TRACK + 0.75 + (((h >>> 8) & 255) / 255) * 2.1
      if (x < -1 && x > -2.4 && z < TRACK + 1.8) continue
      put(treeShape(h % 3 ? 'krzak' : 'kwitnacy', i), x, z, h % 6, 0.22 + ((h >>> 16) & 127) / 600)
    }
    const geometry = things.build()
    if (geometry) {
      const mesh = new Mesh(geometry, WORLD)
      mesh.castShadow = mesh.receiveShadow = true
      scene.add(mesh)
    }

    for (const b of BARRIERS.A) {
      const pivot = new Group()
      pivot.position.set(b.x, BARRIER_HEIGHT, TRACK + b.z)
      pivot.rotation.set(0, b.turn, 0, 'YZX')
      pivot.add(this.#solid(barrierArm(b.length)))
      scene.add(pivot)
      this.#arms.push(pivot)
    }
    for (const phase of [0, 1]) {
      const lit = new Shape().look({neon: 1, season: 'czysty'})
      CROSSING_LIGHTS.A.forEach(([x, y, z], i) => {
        if (i % 2 === phase) lit.barrel(x, y, z + Math.sign(z) * 0.004, 0.05, 0.026, '#ff4030', {along: 'z', sides: 9, cap: '#ff5a48'})
      })
      const mesh = this.#solid(lit, false)
      mesh.position.z = TRACK
      scene.add(mesh)
      this.#lights.push(mesh)
    }

    for (let i = 0; i < 9; i++) {
      const cloud = new Shape().look({season: 'czysty'})
      for (let k = 0; k < 5; k++) {
        const h = hash(i, k, 8)
        const r = (k ? 0.55 : 0.85) + (h & 63) / 260
        cloud.ico(
          (k - 2) * 0.72 + ((h >>> 6) & 63) / 160,
          k % 2 ? 0.06 : 0.2,
          (((h >>> 12) & 63) / 63 - 0.5) * 0.7,
          r,
          ['#f4f8fc', '#e4ecf5', '#ffffff'],
          {
            detail: 1,
            jag: 0.12,
            squash: 0.72,
            seed: i * 9 + k,
            flat: 0.35
          }
        )
      }
      const mesh = this.#solid(cloud, false)
      mesh.receiveShadow = false
      mesh.position.set(((i * 7.3) % 44) - 22, 5.4 + (i % 4) * 1.5, -17 - (i % 3) * 6)
      mesh.scale.setScalar(0.9 + (i % 4) * 0.35)
      scene.add(mesh)
      this.#clouds.push({mesh, speed: 0.12 + (i % 3) * 0.05})
    }
  }

  // --- To, co robi ekran ---

  /** Nowy wygląd od razu widać, a postać reaguje na to, co się zmieniło */
  dress(look: HumanLook, trick: Trick): void {
    this.#actor.dress(look)
    this.#actor.trick(trick)
    this.#idle = 0
  }

  /** Wolne miejsce na ekranie, w pikselach: postać staje w jego środku i wypełnia je na wysokość */
  frame(room: {x: number; y: number; width: number; height: number}): void {
    this.#room = room
  }

  #aim(dt: number): void {
    const s = this.#stage
    const {innerWidth: w, innerHeight: h} = window
    const {x, y, width, height} = this.#room ?? {x: 0, y: 0, width: w, height: h}
    // Po „Graj” panel odjeżdża, a kadr płynnie przechodzi na środek ekranu
    const k = this.#loose ? 1 : 1 - exp(-dt * 4)
    s.shift.x += (1 - (x + width / 2) / (w / 2) - s.shift.x) * k
    s.shift.y += (1 - (y + height / 2) / (h / 2) - s.shift.y) * k
    const tall = min(height, width * 1.35)
    s.distance = clamp((TALL * h) / (2 * tan((s.camera.fov * PI) / 360) * tall), 1, 9)
    s.follow(0, TALL * 0.45, 0, true)
  }

  grab(on: boolean): void {
    this.#held = on
    this.#idle = 0
  }

  turn(by: number): void {
    this.#spin = by
    this.#turn += by
    this.#idle = 0
  }

  /** Klepnięcie w postać */
  poke(): void {
    const all: Trick[] = ['podskok', 'taniec', 'obrot', 'salut']
    this.#actor.trick(all[this.#pokes++ % all.length]!)
  }

  /** „Graj”: szlaban w górę, a postać biegnie w świat */
  open(): void {
    this.#open = true
    this.#gone = 0
    this.#actor.trick('podskok')
  }

  // --- Klatka ---

  #next(): void {
    const cars = TRAINS[this.#run++ % TRAINS.length]!
    const key = cars.join()
    let group = this.#trains.get(key)
    let long = 0
    for (const id of cars) long += vehicle(id).look.length * vehicle(id).look.sections + 0.08
    if (!group) {
      group = new Group()
      let x = 0
      for (const id of cars) {
        const v = vehicle(id)
        if (v.look.body === 'drezyna') continue
        const l = v.look.length * v.look.sections
        const car = this.#solid(vehicleWhole(v))
        car.geometry.computeBoundingBox()
        const box = car.geometry.boundingBox!
        // Model bywa zaczepiony w środku pierwszego członu, więc ustawiamy go po obrysie
        car.position.x = x - (box.max.x + box.min.x) / 2 - l / 2
        x -= l + 0.08
        group.add(car)
      }
      group.position.set(0, RAIL, TRACK)
      this.#stage.scene.add(group)
      this.#trains.set(key, group)
    }
    group.visible = true
    this.#train = {group, long, speed: cars[0] === 'drezyna' ? 2.4 : 4.6, cars}
    group.position.x = -SPAN + 4
  }

  #rail(dt: number): boolean {
    this.#clock += dt
    if (!this.#train && this.#clock > EVERY && !this.#open) {
      this.#clock = 0
      this.#next()
    }
    const t = this.#train
    if (!t) return this.#clock > EVERY - 2.5 && !this.#open
    t.group.position.x += t.speed * dt
    const {x} = t.group.position
    if (x - t.long > SPAN) {
      t.group.visible = false
      this.#train = null
    }
    if (t.cars[0] === 'drezyna') this.#pump(dt, x, t.speed)
    return x - t.long < 1
  }

  #pump(dt: number, x: number, speed: number): void {
    const v = vehicle('drezyna')
    const {matrix, state} = this.#cart
    const model = (this.#cart.model ??= bake(vehicleSection(v, 0)))
    const road = x + SPAN
    matrix.setPosition(x - v.look.length / 2, RAIL, TRACK)
    // Droga, światła z obu stron, załoga i prąd
    state.set([road, 9, 0, 2, 0, 0, 1])
    this.#fleet.put(model, matrix, state, 0)
    for (const {actor, doing, place} of this.#crew) {
      actor.board(doing, place, matrix, road, speed)
      actor.update(dt, doing)
      actor.draw(this.#cast, doing)
    }
  }

  readonly #draw = (): void => {
    const now = performance.now()
    const dt = min(0.05, (now - this.#last) / 1000)
    this.#last = now
    const s = this.#stage
    this.#cast.begin()
    this.#fleet.begin()

    const closed = this.#rail(dt)
    this.#fleet.end()
    // Rogatki zamykają się przed pociągiem, a na „Graj” idą w górę
    this.#arm += ((closed ? 0 : 1) - this.#arm) * (1 - exp(-dt * (this.#open ? 5 : 2.6)))
    BARRIERS.A.forEach((b, i) => {
      const wobble = closed && this.#arm < 0.06 ? sin(now / 90) * 0.004 : 0
      this.#arms[i]!.rotation.set(0, b.turn, this.#arm * 1.42 + wobble, 'YZX')
    })
    const blink = floor(now / 480) % 2
    this.#lights.forEach((m, i) => (m.visible = closed && blink === i))

    for (const c of this.#clouds) {
      c.mesh.position.x += c.speed * dt
      if (c.mesh.position.x > 25) c.mesh.position.x = -25
    }

    this.#act(dt)
    this.#cast.end(dt)
    this.#aim(dt)
    // Pierwsza klatka dogania kamerę od razu, bez najazdu z daleka
    s.update(this.#loose ? 9 : dt, Date.now())
    this.#loose = false
    if (!s.gotowy([])) return
    wywolaj(s.renderer)
    s.render()
    this.#frame++
  }

  #act(dt: number): void {
    const d = this.#doing
    const a = this.#actor
    this.#idle += dt
    if (!this.#held) {
      this.#turn += this.#spin
      this.#spin *= exp(-dt * 4)
      // Po chwili postać sama odwraca się z powrotem do gracza
      if (this.#idle > 2.6) this.#turn -= Math.atan2(sin(this.#turn), cos(this.#turn)) * min(1, dt * 2.4)
    } else this.#spin = 0
    if (this.#open) {
      this.#gone += dt
      delete d.wait
      // Za torem postać ogląda się i macha, bo łączenie ze światem potrafi potrwać
      const there = d.z < FAR
      const goes = this.#gone > 0.75 && !there
      if (there && d.speed) this.#actor.gesture('macha')
      d.speed = goes ? 4.4 : 0
      d.run = goes
      if (this.#gone > 0.75) d.yaw = goes ? PI : 0.1
      if (goes) d.z -= dt * 3
      this.#turn = 0
    } else d.yaw = this.#stage.yaw * 0.5 + this.#turn
    if (this.#held || abs(this.#spin) > 0.001) a.yaw = d.yaw!
    a.update(dt, d)
    a.draw(this.#cast, d)
  }

  /** Do zdjęć i testów */
  get ready(): boolean {
    return this.#frame > 20
  }

  dispose(): void {
    const {renderer, scene} = this.#stage
    renderer.setAnimationLoop(null)
    window.removeEventListener('resize', this.#resize)
    this.#cast.dispose()
    scene.traverse(o => (o as Partial<Mesh>).geometry?.dispose())
    renderer.dispose()
    // Bez tego przeglądarka trzyma kontekst, a ma ich tylko kilkanaście
    renderer.forceContextLoss()
  }
}

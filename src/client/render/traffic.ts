import {type BufferGeometry, Color, InstancedMesh, Matrix4, MeshBasicMaterial, Quaternion, type Scene, Vector3} from 'three'
import {CHUNK, countDirs, type Dir, dirsOf, DX, DY, hasDir, opposite, SIDES, tileKey, turn} from '../../shared/geo.ts'
import {isShared} from '../../shared/catalog/mosty.ts'
import {carMask, OFF_ROAD, roadType} from '../../shared/drogi.ts'
import {bridgeTakes} from '../../shared/rail.ts'
import {hash} from '../../shared/random.ts'
import {isWater} from '../../shared/worldgen.ts'
import {trainNear} from '../net.ts'
import {type ClientChunk, world} from '../world.ts'
import type {Frame} from './diorama.ts'
import {env} from './env.ts'
import {Shape, WORLD} from './kit.ts'
import {type Lamp, lamps} from './lamps.ts'
import {levelAt, levelOf} from './line.ts'
import {CAR_VARIANTS, carShape} from './models/cars.ts'
import {LENS_OUT, LENSES} from './models/miasto/ulica.ts'
import {ASPHALT, busStopAt, detail, festive, type Light, signalled, signalSpot} from './streets.ts'
import {rysujKreske, ustepowanie} from './ustepowanie.ts'

/** Odległość toru jazdy auta od osi jezdni, w prawo */
const LANE = 0.138
/** O tyle dalej w prawo stoi auto, które wpuściło tramwaj: jednym bokiem na chodniku */
const KERB = 0.262
const NEAR = 36
const FAR = 44
const BRAKE = 2.6
/** Tyle przed krawędzią skrzyżowania leży linia zatrzymania */
const LINE = 0.31
/** Po tylu sekundach bez ruchu kierowca rezygnuje i znika */
const PATIENCE = 24
const SIREN_REACH = 7

const V = {bus: 15, sub: 6, garbage: 16, siren: 17, police: 18, taxi: 14, tractor: 5, scooter: 7, ice: 20} as const

/** Kto jeździ po mieście, a kto po wsi; powtórzenia to częstość */
const CITY = [
  0, 1, 2, 3, 4, 8, 9, 10, 11, 12, 13, 14, 14, 14, 15, 15, 15, 7, 19, 19, 16, 17, 18, 20, 21, 1, 3, 9, 11, 22, 24, 25, 25, 27, 28, 28, 29,
  30, 31, 33
]
const VILLAGE = [0, 1, 2, 3, 5, 5, 6, 8, 9, 10, 11, 13, 7, 21, 4, 19, 22, 23, 23, 24, 25, 26, 30, 32, 32, 33, 34, 34]
const PACE: Readonly<Record<number, number>> = {5: 0.7, 6: 1, 15: 1, 16: 0.8, 17: 1.75, 7: 1.15, 20: 0.85}

interface Size {
  front: number
  back: number
  half: number
  tall: number
}

interface Car {
  variant: number
  size: Size
  x: number
  y: number
  /** Kierunek, w którym auto wjechało na pole, i ten, w którym z niego wyjedzie; dalej plan */
  into: Dir
  route: Dir[]
  /** Przejechana droga na polu */
  s: number
  v: number
  pace: number
  px: number
  py: number
  pz: number
  angle: number
  pitch: number
  /** Rośnie od zera przy pojawianiu się, maleje przy znikaniu */
  show: number
  leaving: boolean
  idle: number
  /** Postój na przystanku albo przy śmietniku */
  wait: number
  braking: boolean
  /** Skrzyżowania, na które ma wjazd */
  held: number[]
  /** Ile jeszcze pól nie zatrzyma się znowu */
  rest: number
  uneven: boolean
  /** Jak bardzo zjechało na bok przed syreną, 0-1 */
  aside: number
  /** Jak bardzo wjechało na krawężnik przed tramwajem, 0-1 */
  kerb: number
  /** Kto jeszcze zdąży przed tramwajem, 0-1 */
  nerve: number
  beam: Lamp
}

const sizes: Size[] = []
function sizeOf(variant: number): Size {
  let made = sizes[variant]
  if (made) return made
  made = {front: 0, back: 0, half: 0, tall: 0}
  const {position} = carShape(variant)
  for (let i = 0; i < position.length; i += 3) {
    made.front = Math.max(made.front, position[i]!)
    made.back = Math.min(made.back, position[i]!)
    made.tall = Math.max(made.tall, position[i + 1]!)
    if (position[i + 1]! < 0.15) made.half = Math.max(made.half, position[i + 2]!)
  }
  sizes[variant] = made
  return made
}

const RIGHT = 0.5 - LANE
const LEFT = 0.5 + LANE
/** Przy zawracaniu auto dojeżdża tyle za środek pola */
const OVER = 0.02

function lengthOf(a: Dir, b: Dir): number {
  const k = (b - a + 8) & 7
  return k === 0 ? 1 : k === 2 ? (RIGHT * Math.PI) / 2 : k === 6 ? (LEFT * Math.PI) / 2 : 1 + OVER * 2 + LANE * Math.PI
}

const pose = {x: 0, z: 0, angle: 0}
/** Miejsce na polu: wjazd w stronę `a`, wyjazd w stronę `b`, `s` drogi od krawędzi */
function place(x: number, y: number, a: Dir, b: Dir, s: number): void {
  const [cx, cz] = [x + 0.5, y + 0.5]
  const r = turn(a, 2)
  const heading = Math.atan2(DY[a], DX[a])
  const k = (b - a + 8) & 7
  if (k === 0) {
    pose.x = cx + DX[a] * (s - 0.5) + DX[r] * LANE
    pose.z = cz + DY[a] * (s - 0.5) + DY[r] * LANE
    pose.angle = heading
  } else if (k === 2 || k === 6) {
    // Łuk wokół narożnika pola po stronie skrętu
    const [radius, side] = k === 2 ? [RIGHT, 1] : [LEFT, -1]
    const t = s / radius
    const [ox, oz] = [cx - DX[a] * 0.5 + DX[b] * 0.5, cz - DY[a] * 0.5 + DY[b] * 0.5]
    pose.x = ox - DX[b] * radius * Math.cos(t) + DX[a] * radius * Math.sin(t)
    pose.z = oz - DY[b] * radius * Math.cos(t) + DY[a] * radius * Math.sin(t)
    pose.angle = heading + side * t
  } else {
    const straight = 0.5 + OVER
    const bend = LANE * Math.PI
    if (s < straight) {
      pose.x = cx + DX[a] * (s - 0.5) + DX[r] * LANE
      pose.z = cz + DY[a] * (s - 0.5) + DY[r] * LANE
      pose.angle = heading
    } else if (s < straight + bend) {
      const t = (s - straight) / LANE
      pose.x = cx + DX[a] * (OVER + Math.sin(t) * LANE) + DX[r] * Math.cos(t) * LANE
      pose.z = cz + DY[a] * (OVER + Math.sin(t) * LANE) + DY[r] * Math.cos(t) * LANE
      pose.angle = heading - t
    } else {
      const left = s - straight - bend
      pose.x = cx + DX[a] * (OVER - left) - DX[r] * LANE
      pose.z = cz + DY[a] * (OVER - left) - DY[r] * LANE
      pose.angle = heading + Math.PI
    }
  }
}

const roads = (x: number, y: number): number => carMask(world, x, y)
const laneKey = (x: number, y: number, d: Dir): number => tileKey(x, y) * 4 + (d >> 1)
const skewed = (x: number, y: number): boolean => (world.rail(x, y) & 0b10101010) !== 0

const passable = (x: number, y: number, d: Dir): boolean => {
  const [nx, ny] = [x + DX[d], y + DY[d]]
  if (!hasDir(roads(x, y), d) || !hasDir(roads(nx, ny), opposite(d))) return false
  return !isWater(world.kind(nx, ny)) || bridgeTakes(world, nx, ny, d, 'auto')
}

/** Tor i droga razem na jednym moście: pociąg ma pierwszeństwo na całej długości */
const sharedAt = (x: number, y: number): boolean => {
  if (!world.rail(x, y) || !isWater(world.kind(x, y))) return false
  const b = world.bridge(x, y)
  return b !== undefined && isShared(b.type)
}
/** O tyle płyty między szynami leżą na moście wyżej niż sama jezdnia */
const TRACK_SLAB = 0.07
/** Tyle pól przed mostem pociąg zatrzymuje już auta */
const YIELD = 14

/** Ile z prędkości auta zostaje na tej nawierzchni; jedynka to asfalt w mieście */
function pull(x: number, y: number, town: boolean): number {
  const {limit} = world.road(x, y) ? roadType(world.surface(x, y)) : OFF_ROAD
  return (limit / 5.2) * (town ? 0.74 : 1) * (world.bridge(x, y)?.type.speed ?? 1)
}

/** Czy dwa przejazdy przez jedno skrzyżowanie się nie przecinają */
function apart(a0: Dir, a1: Dir, b0: Dir, b1: Dir): boolean {
  if (a0 === b0) return true
  const [ka, kb] = [(a1 - a0 + 8) & 7, (b1 - b0 + 8) & 7]
  if (opposite(a0) === b0) return ka !== 6 && kb !== 6 && ka !== 4 && kb !== 4
  return ka === 2 && kb === 2
}

const dot = (): BufferGeometry => {
  const s = new Shape()
  s.as({neon: 1, season: 'czysty'}, q => q.box(0, -0.5, 0, 1, 1, 1, '#ffffff', {bottom: true}))
  return s.build()
}

/** Małe świecące klocki: stopy, kierunkowskazy, koguty i lampy sygnalizatorów */
class Dots {
  readonly mesh: InstancedMesh
  count = 0
  readonly #m = new Matrix4()
  readonly #at = new Vector3()
  readonly #size = new Vector3()
  readonly #spin = new Quaternion()

  readonly most: number

  constructor(scene: Scene, most: number) {
    this.most = most
    this.mesh = new InstancedMesh(dot(), WORLD, most)
    this.mesh.frustumCulled = false
    this.mesh.count = 0
    this.mesh.setColorAt(0, WHITE)
    scene.add(this.mesh)
  }

  add(x: number, y: number, z: number, angle: number, w: number, h: number, d: number, color: Color): void {
    if (this.count >= this.most) return
    this.#spin.setFromAxisAngle(UP, -angle)
    this.#m.compose(this.#at.set(x, y, z), this.#spin, this.#size.set(w, h, d))
    this.mesh.setMatrixAt(this.count, this.#m)
    this.mesh.setColorAt(this.count++, color)
  }

  done(): void {
    this.mesh.count = this.count
    this.mesh.visible = this.count > 0
    this.mesh.instanceMatrix.needsUpdate = true
    if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true
    this.count = 0
  }
}

const UP = new Vector3(0, 1, 0)
const SIDE = new Vector3(0, 0, 1)
const WHITE = new Color('#ffffff')
const RED = new Color('#ff3b28')
const AMBER = new Color('#ffa31f')
const GREEN = new Color('#46e07a')
const BLUE = new Color('#4a8aff')
const LIGHTS: Readonly<Record<Light, [number, Color]>> = {czerwone: [0, RED], zolte: [1, AMBER], zielone: [2, GREEN]}

/** Cień rzuca za auto prosta bryła schowana w środku: jedno rysowanie zamiast dwudziestu */
const shade = (): BufferGeometry => {
  const s = new Shape()
  s.box(0.5, 0.12, 0, 0.94, 0.5, 0.9, '#000000', {bottom: true})
  s.box(0.44, 0.6, 0, 0.6, 0.36, 0.78, '#000000', {taper: 0.8})
  return s.build()
}

interface Fleet {
  mesh: InstancedMesh
  count: number
}

/** Auta na ulicach. Istnieją tylko na ekranie: serwer o nich nie wie. */
export class Traffic {
  readonly #scene: Scene
  readonly #cars: Car[] = []
  /** Auta z tła, żeby gracz za kierownicą nie przenikał przez nie jak duch */
  readonly cars: readonly Readonly<Pick<Car, 'px' | 'pz' | 'angle'>>[] = this.#cars
  readonly #fleets: (Fleet | undefined)[] = []
  readonly #dots: Dots
  readonly #signals: Dots
  readonly #shade: InstancedMesh
  /** Auta na pasie: pole i kierunek wjazdu */
  readonly #lanes = new Map<number, Car[]>()
  readonly #spare: Car[][] = []
  /** Kto i jak przejeżdża przez skrzyżowanie */
  readonly #inside = new Map<number, {car: Car; a: Dir; b: Dir}[]>()
  /** Proste kawałki ulic, na których można się pojawić, według kawałka mapy */
  readonly #spots = new Map<number, {x: number; y: number}[]>()
  readonly #lit: {x: number; y: number}[] = []
  #clock = 0
  #thinkAt = 0
  #target = 0
  #fx = Infinity
  #fy = Infinity
  #time = 0
  readonly #m = new Matrix4()
  readonly #at = new Vector3()
  readonly #size = new Vector3()
  readonly #q = new Quaternion()
  readonly #tilt = new Quaternion()

  /** Czy przed tym przejazdem trzeba stać. Podmienia je część od przejazdów, bo ona zna rogatki. */
  closed: (x: number, y: number) => boolean = (x, y) => {
    const key = tileKey(x, y)
    const crossing = world.crossings.get(key)
    return world.obstacles.has(key) || (crossing !== undefined && crossing.category !== 'W' && trainNear(x, y) < 9)
  }
  /** O ile jezdnia jest w punkcie wyżej niż poziom drogi: wiadukt i płyty między szynami */
  rise: (x: number, z: number) => number = () => 0

  constructor(scene: Scene) {
    this.#scene = scene
    this.#dots = new Dots(scene, 700)
    this.#signals = new Dots(scene, 900)
    this.#shade = new InstancedMesh(shade(), new MeshBasicMaterial({colorWrite: false, depthWrite: false}), 130)
    this.#shade.castShadow = true
    this.#shade.frustumCulled = false
    this.#shade.count = 0
    scene.add(this.#shade)
    world.on('chunk', c => this.#spots.delete(c.key))
    world.on('chunk-gone', key => this.#spots.delete(key))
    world.on('tiles', () => this.#spots.clear())
    world.on('plots', () => this.#spots.clear())
  }

  get count(): number {
    return this.#cars.length
  }

  update(f: Frame): void {
    detail.high = f.stage.high
    for (const o of festive) {
      if (!o.parent) festive.delete(o)
      else o.visible = env.snow.value > 0.2
    }
    const dt = Math.min(f.dt, 0.1)
    this.#clock += dt
    this.#time = f.time
    const jumped = Math.hypot(f.x - this.#fx, f.y - this.#fy) > 20
    this.#fx = f.x
    this.#fy = f.y
    ustepowanie.update(f.time, this.#clock, f.x, f.y)
    if (this.#clock >= this.#thinkAt || jumped) {
      this.#thinkAt = this.#clock + 0.25
      this.#populate(jumped || !this.#cars.length)
      this.#findSignals()
    }
    this.#sort()
    for (let i = this.#cars.length - 1; i >= 0; i--) {
      const car = this.#cars[i]!
      this.#drive(car, dt)
      if (car.show > 0) continue
      this.#release(car)
      this.#cars.splice(i, 1)
    }
    this.#draw(f)
  }

  // --- Kto i gdzie ---

  #spotsIn(c: ClientChunk): {x: number; y: number}[] {
    let list = this.#spots.get(c.key)
    if (list) return list
    list = []
    for (let i = 0; i < CHUNK * CHUNK; i++) {
      if (!c.road[i] || c.rail[i]) continue
      const [x, y] = [c.cx * CHUNK + (i % CHUNK), c.cy * CHUNK + Math.floor(i / CHUNK)]
      const mask = roads(x, y)
      if (mask === 0b00010001 || mask === 0b01000100) list.push({x, y})
    }
    this.#spots.set(c.key, list)
    return list
  }

  #populate(all: boolean): void {
    let want = 0
    const near: {x: number; y: number; town: boolean}[] = []
    for (const c of world.chunks.values()) {
      const [dx, dy] = [(c.cx + 0.5) * CHUNK - this.#fx, (c.cy + 0.5) * CHUNK - this.#fy]
      if (Math.abs(dx) > NEAR + CHUNK / 2 || Math.abs(dy) > NEAR + CHUNK / 2) continue
      for (const p of this.#spotsIn(c)) {
        const far = Math.hypot(p.x - this.#fx, p.y - this.#fy)
        if (far > NEAR) continue
        const town = world.townAt(p.x, p.y)
        want += town ? Math.min(0.24, 0.05 + Math.sqrt(town.population) / 500) : 0.035
        if (all || far > 17) near.push({...p, town: town !== undefined})
      }
    }
    // Nocą na ulicach jest luźniej
    this.#target = Math.min(detail.high ? 130 : 40, Math.round(want * (1 - env.night.value * 0.25)))
    if (!near.length) return
    if (all) this.#sort()
    const tries = all ? this.#target * 2 : 3
    for (let i = 0; i < tries && this.#cars.length < this.#target; i++) {
      const p = near[Math.floor(Math.random() * near.length)]!
      this.#spawn(p.x, p.y, p.town, all)
    }
  }

  #spawn(x: number, y: number, town: boolean, instant: boolean): void {
    const d = dirsOf(roads(x, y))[Math.random() < 0.5 ? 0 : 1]!
    if (this.#lanes.get(laneKey(x, y, d))?.length || !passable(x, y, d) || ustepowanie.zajete(x, y)) return
    const people = world.townAt(x, y)?.population ?? 0
    const list = town && people >= 400 ? CITY : VILLAGE
    const variant = list[Math.floor(Math.random() * list.length)]! % CAR_VARIANTS
    // Jedna karetka i jedna śmieciarka na widok wystarczą
    if (variant >= V.garbage && variant <= V.police && this.#cars.some(c => c.variant === variant)) return
    const car: Car = {
      variant,
      size: sizeOf(variant),
      x,
      y,
      into: d,
      route: [d],
      s: 0.5,
      v: instant ? 0.6 : 0,
      pace: (PACE[variant] ?? 1.2) * (0.9 + Math.random() * 0.2),
      px: 0,
      py: 0,
      pz: 0,
      angle: 0,
      pitch: 0,
      show: instant ? 1 : 0.02,
      leaving: false,
      idle: 0,
      wait: 0,
      braking: false,
      held: [],
      rest: 0,
      uneven: false,
      aside: 0,
      kerb: 0,
      nerve: Math.random(),
      beam: {x: 0, z: 0, r: 2.7, color: '#ffe3b0', power: 0.75, angle: 0, cone: 0.42}
    }
    this.#plan(car)
    this.#cars.push(car)
    this.#join(car)
  }

  /** Dopisuje drogę na kilka pól naprzód */
  #plan(car: Car): void {
    let [x, y, d] = [car.x, car.y, car.into]
    for (const k of car.route) {
      x += DX[k]
      y += DY[k]
      d = k
    }
    while (car.route.length < 4) {
      const mask = roads(x, y)
      if (!mask) return
      const ways = SIDES.filter(k => k !== opposite(d) && passable(x, y, k))
      let next = opposite(d)
      if (ways.length) {
        const ahead = ways.includes(d)
        const bus = car.variant === V.bus || car.variant === V.sub
        next = ahead && Math.random() < (bus ? 0.75 : 0.5) ? d : ways[Math.floor(Math.random() * ways.length)]!
      } else if (countDirs(mask) > 1 && !hasDir(mask, next)) return
      car.route.push(next)
      x += DX[next]
      y += DY[next]
      d = next
    }
  }

  // --- Pasy i skrzyżowania ---

  #sort(): void {
    for (const list of this.#lanes.values()) {
      list.length = 0
      this.#spare.push(list)
    }
    this.#lanes.clear()
    for (const car of this.#cars) this.#join(car)
  }

  #join(car: Car): void {
    const key = laneKey(car.x, car.y, car.into)
    let list = this.#lanes.get(key)
    if (!list) this.#lanes.set(key, (list = this.#spare.pop() ?? []))
    list.push(car)
  }

  #release(car: Car, keep = -1): void {
    for (let i = car.held.length - 1; i >= 0; i--) {
      const key = car.held[i]!
      if (key === keep) continue
      const list = this.#inside.get(key)
      const at = list?.findIndex(e => e.car === car) ?? -1
      if (at >= 0) list!.splice(at, 1)
      if (list && !list.length) this.#inside.delete(key)
      car.held.splice(i, 1)
    }
  }

  #enter(car: Car, x: number, y: number, a: Dir, b: Dir): boolean {
    const key = tileKey(x, y)
    if (car.held.includes(key)) return true
    const list = this.#inside.get(key) ?? []
    if (!list.every(e => apart(e.a, e.b, a, b))) return false
    list.push({car, a, b})
    this.#inside.set(key, list)
    car.held.push(key)
    return true
  }

  /** Czy za skrzyżowaniem zmieści się całe auto */
  #room(car: Car, x: number, y: number, d: Dir): boolean {
    const need = car.size.front - car.size.back + 0.12
    for (const other of this.#lanes.get(laneKey(x, y, d)) ?? [])
      if (other !== car && other.v < 0.35 && other.s + other.size.back < need) return false
    return true
  }

  // --- Jazda ---

  /** Ile może jeszcze przejechać przód auta, zanim coś mu stanie na drodze */
  #gap(car: Car): number {
    let best = Infinity
    let [x, y, a] = [car.x, car.y, car.into]
    let before = -car.s
    const stop = (at: number): void => {
      const left = at - car.size.front
      if (left < best) best = left
    }
    for (let i = 0; i < 3; i++) {
      const b = car.route[i]
      for (const other of this.#lanes.get(laneKey(x, y, a)) ?? []) {
        if (other === car) continue
        const at = before + other.s
        if (at > 0.01 && (i > 0 || other.s > car.s)) stop(at + other.size.back - 0.09)
      }
      if (b === undefined) {
        stop(before + 0.7)
        break
      }
      const [nx, ny] = [x + DX[b], y + DY[b]]
      const edge = before + lengthOf(a, b)
      if (edge > 3.4) break
      const next = car.route[i + 1]
      const shared = sharedAt(nx, ny)
      const crossing = !shared && world.rail(nx, ny) !== 0 && world.crossings.get(tileKey(nx, ny))?.category !== 'W'
      if (crossing) {
        const line = edge - (skewed(nx, ny) ? 0.78 : 0.16)
        const past = next === undefined || this.#room(car, nx + DX[next], ny + DY[next], next)
        if (line - car.size.front > -0.12 && (this.closed(nx, ny) || !past)) stop(line)
      } else if (shared) {
        if (!sharedAt(x, y) && edge - 0.12 - car.size.front > -0.1 && trainNear(nx, ny) < YIELD) stop(edge - 0.12)
      } else if (world.tram(nx, ny) && edge - LINE - car.size.front > -0.1 && ustepowanie.czeka(x, y, nx, ny, car.nerve)) stop(edge - LINE)
      else if (next !== undefined && countDirs(roads(nx, ny)) > 2) {
        const line = edge - LINE
        const left = line - car.size.front
        const key = tileKey(nx, ny)
        if (!car.held.includes(key) && left > -0.25) {
          const urgent = car.variant === V.siren
          const light = signalled(nx, ny) && !urgent ? ustepowanie.swiatlo(nx, ny, b, this.#time) : 'zielone'
          const late = light === 'zolte' && left < (car.v * car.v) / (2 * BRAKE)
          const go =
            (light === 'zielone' || late) && left < 0.5 + (car.v * car.v) / BRAKE && this.#room(car, nx + DX[next], ny + DY[next], next)
          if (!go || !this.#enter(car, nx, ny, b, next)) stop(line)
        }
      }
      x = nx
      y = ny
      a = b
      before = edge
    }
    return best
  }

  /** Gracz na jezdni: auto grzecznie czeka, ale nie w nieskończoność */
  #walker(car: Car): number {
    if (car.idle > 3.5) return Infinity
    const [c, n] = [Math.cos(car.angle), Math.sin(car.angle)]
    let best = Infinity
    for (const w of world.players.values()) {
      const [dx, dz] = [w.x - car.px, w.y - car.pz]
      const ahead = dx * c + dz * n
      if (ahead < 0 || ahead > 1.6 || Math.abs(dz * c - dx * n) > 0.24 || w.info.riding !== null) continue
      best = Math.min(best, ahead - car.size.front - 0.22)
    }
    for (const a of world.autos.values()) {
      const [dx, dz] = [a.x - car.px, a.y - car.pz]
      const ahead = dx * c + dz * n
      // Zaparkowane przy krawężniku nikomu nie przeszkadza, dlatego pas jest wąski
      if (ahead > 0 && ahead < 1.8 && Math.abs(dz * c - dx * n) < 0.17) best = Math.min(best, ahead - car.size.front - 0.36)
    }
    return best
  }

  /** Na sygnał robi się korytarz życia. Ucieka nim i policja, i ten, kogo goni. */
  #hears(car: Car): boolean {
    for (const a of world.autos.values()) if (a.info.siren && Math.hypot(a.x - car.px, a.y - car.pz) < SIREN_REACH) return true
    return false
  }

  #drive(car: Car, dt: number): void {
    const far = Math.max(Math.abs(car.px - this.#fx), Math.abs(car.pz - this.#fy))
    if (car.route.length && car.px && far > FAR) car.leaving = true
    car.show = car.leaving ? car.show - dt * 2.4 : Math.min(1, car.show + dt * 2.4)
    if (!roads(car.x, car.y) || !world.chunks.size) car.leaving = true
    const b = car.route[0]
    if (b === undefined) {
      car.leaving = true
      return
    }
    const long = lengthOf(car.into, b)
    const bend = b !== car.into
    const country = !world.townAt(car.x, car.y)
    let top = Math.min(3.4, car.pace * pull(car.x, car.y, !country)) * (bend ? 0.62 : 1)
    if (!bend && car.route[1] !== undefined && car.route[1] !== b && long - car.s < 0.45) top *= 0.75
    const alarmed = this.#hears(car)
    car.aside += ((alarmed ? 1 : 0) - car.aside) * Math.min(1, dt * 3)
    if (alarmed) top *= 0.4
    // Tramwaj nie ominie: przed nim się ucieka, a gdy jest tuż za zderzakiem, wjeżdża się na krawężnik
    const advice = ustepowanie.rada(car.x, car.y)
    const off = advice === 'zjedz' && !bend && countDirs(roads(car.x, car.y)) <= 2
    car.kerb += ((off ? 1 : 0) - car.kerb) * Math.min(1, dt * (off ? 5 : 2))
    if (off) top *= car.kerb > 0.85 ? 0 : 0.6
    else if (advice !== 'jedz') top *= 1.5
    let gap = Math.min(this.#gap(car), this.#walker(car))
    if (car.kerb < 0.8 && world.tram(car.x, car.y)) {
      const left = ustepowanie.miejsce(car.px, car.pz, car.angle) - car.size.front
      gap = Math.min(gap, left)
      // Na zakręcie i skrzyżowaniu nie ma krawężnika, a tramwaj nie zaczeka na auto z tła
      if (left < 0.1 && !off) car.leaving = true
    }
    if (car.wait > 0) {
      car.wait -= dt
      top = 0
    } else if (car.rest <= 0 && !bend) {
      const stops =
        car.variant === V.bus || car.variant === V.sub
          ? busStopAt(car.x, car.y) === car.into
          : car.variant === V.garbage && !country && hash(car.x, car.y, 5) % 5 === 0
      if (stops && car.s > 0.42 && car.s < 0.62) {
        car.wait = car.variant === V.garbage ? 2.6 : 4
        car.rest = 2
      }
    }
    top = Math.min(top, Math.sqrt(Math.max(0, 2 * BRAKE * (gap - 0.03))))
    const before = car.v
    car.v = car.v < top ? Math.min(top, car.v + 1.5 * dt) : Math.max(top, car.v - BRAKE * 1.6 * dt)
    if (gap < 0.02) car.v = 0
    car.braking = car.v < before - 0.004 || car.v < 0.05
    car.idle = car.v < 0.05 && car.wait <= 0 ? car.idle + dt : 0
    if (car.idle > PATIENCE) car.leaving = true
    car.s += car.v * dt
    if (car.s >= long) {
      car.s -= long
      car.x += DX[b]
      car.y += DY[b]
      car.into = b
      car.route.shift()
      car.rest--
      this.#plan(car)
      car.uneven = this.#unevenAt(car.x, car.y)
      // Skrzyżowanie zwalnia się dopiero, gdy zjedzie z niego cały ogon
      if (car.held.length > 1) this.#release(car, car.held.at(-1))
    }
    if (car.held.length && !car.held.includes(tileKey(car.x, car.y)) && car.s + car.size.back > -0.12) {
      const [nx, ny] = [car.x + DX[car.route[0] ?? car.into], car.y + DY[car.route[0] ?? car.into]]
      this.#release(car, tileKey(nx, ny))
    }
    this.#pose(car)
  }

  #unevenAt(x: number, y: number): boolean {
    if (isWater(world.kind(x, y))) return true
    const here = levelOf(x, y)
    for (const d of SIDES) {
      const [nx, ny] = [x + DX[d], y + DY[d]]
      if (roads(nx, ny) && Math.abs(levelOf(nx, ny) - here) > 0.01) return true
    }
    for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) if (world.crossings.has(tileKey(x + dx, y + dy))) return true
    return false
  }

  #pose(car: Car): void {
    place(car.x, car.y, car.into, car.route[0] ?? car.into, car.s)
    const side = Math.max(car.aside * 0.15, car.kerb * KERB)
    car.px = pose.x - Math.sin(pose.angle) * side
    car.pz = pose.z + Math.cos(pose.angle) * side
    car.angle = pose.angle
    if (!car.uneven) {
      car.py = levelOf(car.x, car.y) + ASPHALT + car.kerb * 0.025
      car.pitch = 0
      return
    }
    const [c, n] = [Math.cos(pose.angle) * 0.17, Math.sin(pose.angle) * 0.17]
    const high = (x: number, z: number): number =>
      levelAt(x, z, pose.angle) + this.rise(x, z) + (sharedAt(Math.floor(x), Math.floor(z)) ? TRACK_SLAB : 0)
    const [front, back] = [high(pose.x + c, pose.z + n), high(pose.x - c, pose.z - n)]
    car.py = (front + back) / 2 + ASPHALT
    car.pitch = Math.atan2(front - back, 0.34)
  }

  // --- Rysowanie ---

  #fleet(variant: number): Fleet {
    let made = this.#fleets[variant]
    if (made) return made
    const mesh = new InstancedMesh(carShape(variant).build(), WORLD, 24)
    mesh.receiveShadow = true
    mesh.frustumCulled = false
    this.#scene.add(mesh)
    made = {mesh, count: 0}
    this.#fleets[variant] = made
    return made
  }

  #findSignals(): void {
    this.#lit.length = 0
    for (const c of world.chunks.values()) {
      const [dx, dy] = [(c.cx + 0.5) * CHUNK - this.#fx, (c.cy + 0.5) * CHUNK - this.#fy]
      if (Math.abs(dx) > 48 || Math.abs(dy) > 48) continue
      for (const p of this.#crossroads(c)) this.#lit.push(p)
    }
  }

  readonly #squares = new Map<number, {at: number; list: {x: number; y: number}[]}>()
  #crossroads(c: ClientChunk): {x: number; y: number}[] {
    const known = this.#squares.get(c.key)
    if (known && known.at > this.#clock) return known.list
    const list: {x: number; y: number}[] = []
    for (let i = 0; i < CHUNK * CHUNK; i++) {
      if ((c.road[i]! & 0b01010101) !== 0b01010101) continue
      const [x, y] = [c.cx * CHUNK + (i % CHUNK), c.cy * CHUNK + Math.floor(i / CHUNK)]
      if (signalled(x, y)) list.push({x, y})
    }
    if (this.#squares.size > 60) this.#squares.clear()
    this.#squares.set(c.key, {at: this.#clock + 3, list})
    return list
  }

  #draw(f: Frame): void {
    for (const fleet of this.#fleets) if (fleet) fleet.count = 0
    const blink = (f.now / 380) % 1 < 0.5
    const flash = Math.floor(f.now / 130) % 4
    const night = env.night.value > 0.12
    let shades = 0
    for (const car of this.#cars) {
      const fleet = this.#fleet(car.variant)
      const k = Math.max(0.01, car.show)
      this.#q.setFromAxisAngle(UP, -car.angle)
      if (car.pitch) this.#q.multiply(this.#tilt.setFromAxisAngle(SIDE, car.pitch))
      this.#m.compose(this.#at.set(car.px, car.py, car.pz), this.#q, this.#size.set(k, k, k))
      if (fleet.count < 24) fleet.mesh.setMatrixAt(fleet.count++, this.#m)
      const {front, back, half, tall} = car.size
      this.#at.x += Math.cos(car.angle) * back * car.show
      this.#at.z += Math.sin(car.angle) * back * car.show
      this.#m.compose(this.#at, this.#q, this.#size.set((front - back) * car.show, tall * car.show, half * 2 * car.show))
      if (shades < 130) this.#shade.setMatrixAt(shades++, this.#m)
      if (car.show < 0.9) continue
      const far = Math.hypot(car.px - f.x, car.pz - f.y)
      if (night && far < 34) {
        const {beam, size} = car
        beam.x = car.px + Math.cos(car.angle) * size.front * 0.9
        beam.z = car.pz + Math.sin(car.angle) * size.front * 0.9
        beam.angle = car.angle
        lamps.flash(beam)
      }
      if (far > 30) continue
      this.#lamps(car, blink, flash)
    }
    for (const fleet of this.#fleets) {
      if (!fleet) continue
      fleet.mesh.count = fleet.count
      fleet.mesh.visible = fleet.count > 0
      fleet.mesh.instanceMatrix.needsUpdate = true
    }
    this.#shade.count = shades
    this.#shade.visible = shades > 0
    this.#shade.instanceMatrix.needsUpdate = true
    this.#dots.done()
    for (const {x, y} of this.#lit) {
      if (Math.abs(x - f.x) > 40 || Math.abs(y - f.y) > 40) continue
      const level = levelOf(x, y) + 0.055
      for (const d of SIDES) {
        const p = signalSpot(d)
        const [i, color] = LIGHTS[ustepowanie.swiatlo(x, y, d, f.time)]
        this.#signals.add(
          x + p.x - DX[d] * LENS_OUT,
          level + LENSES[i],
          y + p.z - DY[d] * LENS_OUT,
          0,
          DX[d] ? 0.008 : 0.032,
          0.032,
          DX[d] ? 0.032 : 0.008,
          color
        )
      }
      for (const {d, stan} of ustepowanie.kreski(x, y)) {
        const p = signalSpot(d)
        rysujKreske((...a) => this.#signals.add(...a), x + p.x, level, y + p.z, d, stan, blink)
      }
    }
    this.#signals.done()
  }

  #lamps(car: Car, blink: boolean, flash: number): void {
    const {size} = car
    const [c, n] = [Math.cos(car.angle), Math.sin(car.angle)]
    const put = (along: number, up: number, side: number, w: number, h: number, d: number, color: Color): void =>
      this.#dots.add(
        car.px + c * along - n * side,
        car.py + up + along * Math.sin(car.pitch),
        car.pz + n * along + c * side,
        car.angle,
        w,
        h,
        d,
        color
      )
    const edge = size.half * 0.8
    if (car.braking && car.variant !== V.tractor && car.variant !== V.scooter)
      for (const m of [-1, 1]) put(size.back - 0.003, 0.125, m * edge * 0.92, 0.012, 0.034, 0.05, RED)
    // Kierunkowskaz od połowy pola przed skrętem
    const [now, next] = [car.route[0], car.route[1]]
    const bend =
      now !== undefined && now !== car.into
        ? (now - car.into + 8) & 7
        : now !== undefined && next !== undefined && next !== now && car.s > 0.2
          ? (next - now + 8) & 7
          : 0
    const pulling = car.wait > 0 ? 2 : bend
    if (blink && pulling) {
      const m = pulling === 2 ? 1 : -1
      for (const at of [size.front - 0.02, size.back + 0.02]) put(at, 0.13, m * (size.half - 0.008), 0.045, 0.026, 0.014, AMBER)
      if (car.variant === V.garbage) put(0.337, 0.405, 0, 0.04, 0.03, 0.17, AMBER)
    }
    if (car.variant === V.siren)
      for (const m of [-1, 1]) if (flash % 2 === (m > 0 ? 0 : 1)) put(0.07, 0.412, m * 0.063, 0.04, 0.034, 0.08, BLUE)
  }
}

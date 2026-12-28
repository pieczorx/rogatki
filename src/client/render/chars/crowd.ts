import {type Camera, Frustum, Matrix4, Sphere} from 'three'
import {ANIMAL_IDS, FUR_COUNT, type GestureId, type GlassesId, type HatId, type Look, type OutfitId} from '../../../shared/characters.ts'
import {footAt, footMask, roadType} from '../../../shared/drogi.ts'
import {countDirs, DX, DY} from '../../../shared/geo.ts'
import {poseAt} from '../../../shared/motion.ts'
import {hash, pick, sequence} from '../../../shared/random.ts'
import {isWater} from '../../../shared/worldgen.ts'
import {struck} from '../../../shared/wypadek.ts'
import {world} from '../../world.ts'
import {env} from '../env.ts'
import {levelOf} from '../line.ts'
import {Actor, BODY, type Doing} from './actor.ts'
import type {Block, Cast} from './cast.ts'
import {known} from './figure.ts'
import type {Wait} from './moves.ts'
import {footing} from '../streets.ts'
import {type Corner, exits, pointOf, same} from './pavement.ts'
import {cases, put} from './things.ts'

const {hypot, max, min, atan2, PI, exp, floor, abs, sin, cos} = Math

/** Wysokość peronu nad torem */
const PLATFORM = 0.17
/** Rozmówcy stoją o tyle od siebie */
const CHAT = 0.46 * BODY

/** Zwykli podróżni: bez semaforów na głowach, za to z teczką i kapeluszem */
const HATS_WARM: HatId[] = [
  'brak',
  'brak',
  'brak',
  'slomkowy',
  'kaszkiet',
  'beret',
  'bejsbolowka',
  'smiglo',
  'wianek',
  'cylinder',
  'kask',
  'goralski'
]
const HATS_COLD: HatId[] = ['uszanka', 'uszanka', 'beret', 'kaszkiet', 'mikolaj', 'cylinder', 'uszanka', 'goralski']
const WEAR_WARM: OutfitId[] = [
  'brak',
  'maszynista',
  'garnitur',
  'dres',
  'muszka',
  'lancuch',
  'plecak',
  'goralski',
  'kamizelka',
  'pizama',
  'ponczo'
]
const WEAR_COLD: OutfitId[] = ['szalik', 'szalik', 'sweter', 'szalik', 'ponczo', 'plecak', 'sweter', 'garnitur']
const GLASSES_SOME: GlassesId[] = ['brak', 'brak', 'brak', 'babcia', 'sloneczne', 'monokl', 'brak']
const KINDS = 28

function wardrobe(seed: number, hats: HatId[], wear: OutfitId[]): Look[] {
  const random = sequence(seed)
  return Array.from({length: KINDS}, (_, i): Look => ({
    animal: ANIMAL_IDS[i % ANIMAL_IDS.length]!,
    fur: floor(random() * FUR_COUNT),
    hat: pick(hats, random),
    glasses: pick(GLASSES_SOME, random),
    outfit: pick(wear, random)
  }))
}
const WARM = wardrobe(77, HATS_WARM, WEAR_WARM)
const COLD = wardrobe(41, HATS_COLD, WEAR_COLD)

interface Person {
  actor: Actor
  doing: Doing
  kind: number
  /** Rośnie przy wejściu, maleje przy wyjściu */
  scale: number
  leaving: boolean
  cold: boolean
  /** Z daleka poza liczy się co kilka klatek, a w przerwach rysujemy ostatnią */
  tape: Block[]
  idle: number
  onTape: number
}

interface Waiting extends Person {
  case: number | null
}

interface Passer extends Person {
  at: Corner
  from: Corner
  to: [number, number]
  pace: number
  pause: number
  heights: number[]
  /** Stoi przed torami i patrzy, czy coś jedzie */
  wary: boolean
  /** Jedzie po ścieżce rowerowej, a nie idzie */
  bike: boolean
}

const PLAN: Wait[] = [
  'gada',
  'slucha',
  'telefon',
  'wyglada',
  'gazeta',
  'walizka',
  'zegarek',
  'kawa',
  'stoi',
  'walizka',
  'gada',
  'slucha',
  'stoi',
  'wyglada'
]
const PAUSES: Wait[] = ['telefon', 'zegarek', 'stoi', 'kawa', 'wyglada']

const streets = (x: number, y: number): number => {
  const mask = world.road(x, y)
  if (!mask || world.tram(x, y) || isWater(world.kind(x, y))) return 0
  // Po chodniku ludzie chodzą wszędzie, a wzdłuż jezdni tylko we wsi i w mieście
  return footAt(world, x, y) ? footMask(world, x, y) : world.townAt(x, y) ? mask : 0
}

/** Po samym chodniku chodzi się bliżej środka niż przy krawężniku ulicy */
const PATH = 0.17
const spotOf = (c: Corner): [number, number] =>
  footAt(world, c.x, c.y) ? [c.x + 0.5 + c.cx * PATH, c.y + 0.5 + c.cy * PATH] : pointOf(c, streets(c.x, c.y))
const bikeway = (x: number, y: number): boolean => footAt(world, x, y) && roadType(world.surface(x, y)).kolka !== undefined

/** Pociąg, który zaraz będzie na tym przejeździe */
function rushing(x: number, y: number): boolean {
  for (const t of world.moving.values()) {
    if (t.motion.v < 0.4) continue
    const p = poseAt(t.motion, t.lag)
    const [dx, dy] = [x + 0.5 - p.x, y + 0.5 - p.y]
    const ahead = dx * cos(p.angle) + dy * sin(p.angle)
    if (ahead > -7 && ahead < 1 + t.motion.v * 2.4 && abs(dy * cos(p.angle) - dx * sin(p.angle)) < 2) return true
  }
  return false
}

/** Ludzie bez nazwisk: czekający na peronach i przechodnie na chodnikach. Istnieją tylko na ekranie. */
export class Crowd {
  readonly #cast: Cast
  readonly #random = sequence(5)
  readonly #platforms = new Map<number, Waiting[]>()
  #passers: Passer[] = []
  #tiles: {x: number; y: number; weight: number}[] = []
  #want = 0
  #scanAt = 0
  #filled = false
  #frame = 0
  #seed = 1
  /** Nowe bryły budujemy po kilka na klatkę, żeby wejście do miasta nie szarpało */
  #builds = 0
  /** Ile osób wolno pokazać; maleje, gdy komputer nie wyrabia */
  #limit = 420
  #slow = 1 / 60
  /** Odległość, od której bryły tracą drobiazgi; na słabej karcie prawie od razu */
  detail = 15
  /** Odległość, od której człowiek nie rzuca cienia */
  shade = 60
  readonly #frustum = new Frustum()
  readonly #matrix = new Matrix4()
  readonly #ball = new Sphere()
  #camera: Camera | null = null
  readonly #eye = {x: 0, y: 99, z: 0}
  #big = 1
  /** Pociąg trafił przechodnia: kto patrzy w telefon, ten nie patrzy na tory */
  hit: (look: Look, at: Doing, yaw: number, angle: number, v: number, train: number) => void = () => {}

  constructor(cast: Cast) {
    this.#cast = cast
  }

  /** Kamera z poprzedniej klatki: wystarczy, żeby nie liczyć ludzi za plecami */
  watch(camera: Camera, high: boolean): void {
    this.#camera = camera
    this.detail = high ? 15 : 7
    this.shade = high ? 60 : 28
    this.#cast.shades = high ? Infinity : 40
  }

  /** `margin` to promień okolicy, która jeszcze się liczy: tuż za kadrem też chodzą ludzie */
  sees(x: number, y: number, z: number, margin = 0.8): boolean {
    if (!this.#camera) return true
    this.#ball.center.set(x, y + 0.2, z)
    this.#ball.radius = margin
    return this.#frustum.intersectsSphere(this.#ball)
  }

  /** Czy między kamerą a osobą nie stoi dom */
  clear(x: number, z: number): boolean {
    const {x: ex, z: ez} = this.#eye
    const steps = Math.ceil(hypot(x - ex, z - ez) * 2)
    for (let i = 1; i < steps; i++) {
      if (world.occupied(floor(ex + ((x - ex) * i) / steps), floor(ez + ((z - ez) * i) / steps))) return false
    }
    return true
  }

  get low(): boolean {
    return this.#eye.y > -9 && this.#eye.y < 2.4
  }

  /** Odległość od kamery */
  far(x: number, y: number, z: number): number {
    return hypot(x - this.#eye.x, y - this.#eye.y, z - this.#eye.z)
  }

  prepare(): void {
    const c = this.#camera
    if (!c) return
    this.#frustum.setFromProjectionMatrix(this.#matrix.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse))
    const m = c.matrixWorld.elements
    this.#eye.x = m[12]!
    this.#eye.y = m[13]!
    this.#eye.z = m[14]!
  }

  /** `big`: z daleka wszyscy trochę rosną, żeby tłum nie zamienił się w kropki */
  update(dt: number, focusX: number, focusY: number, big: number): void {
    this.#big = big
    this.#frame++
    this.#builds = this.#frame % 2
    // Wczytywanie okolicy szarpie przez chwilę i nie świadczy o komputerze
    this.#slow += (min(dt, 0.045) - this.#slow) * 0.004
    this.#limit = this.#slow > 0.03 || this.detail < 10 ? 170 : this.#slow > 0.022 ? 280 : 480
    const cold = env.snow.value > 0.25 || env.bare.value > 0.6
    const wet = env.wet.value > 0.5
    let left = this.#limit
    left -= this.#wait(dt, focusX, focusY, cold, wet, left)
    this.#stroll(dt, focusX, focusY, cold, wet, min(160, left))
  }

  /** Gracz tańczy, macha albo kibicuje: kto stoi blisko, ten często dołącza */
  react(kind: GestureId | 'krzyk', x: number, y: number): void {
    const join = kind === 'macha' || kind === 'tanczy' || kind === 'kibicuje' || kind === 'smieje' || kind === 'salutuje'
    if (!join && kind !== 'krzyk') return
    const ask = (p: Person): void => {
      const far = hypot(p.doing.x - x, p.doing.z - y)
      if (far > (kind === 'krzyk' ? 2.2 : 3.2) || this.#random() > 0.65) return
      if (kind === 'krzyk') p.actor.hit()
      else p.actor.gesture(kind)
      if ('pause' in p) (p as Passer).pause = 2.5
    }
    for (const list of this.#platforms.values()) list.forEach(ask)
    this.#passers.forEach(ask)
  }

  get count(): {perony: number; chodniki: number} {
    let n = 0
    for (const list of this.#platforms.values()) n += list.length
    return {perony: n, chodniki: this.#passers.length}
  }

  // --- Wspólne ---

  /** Nowa osoba albo null, gdy w tej klatce zbudowaliśmy już dość brył */
  #person(kind: number, cold: boolean): Person | null {
    const look = (cold ? COLD : WARM)[kind]!
    if (!known(look) && this.#builds-- <= 0) return null
    return {
      actor: new Actor(look, this.#seed++),
      doing: {x: 0, y: 0, z: 0, speed: 0},
      kind,
      scale: 0,
      leaving: false,
      cold,
      tape: [],
      idle: 0,
      onTape: 0
    }
  }

  #show(p: Person, dt: number, extra?: () => void): void {
    const {doing: d, actor} = p
    p.scale = p.leaving ? max(0, p.scale - dt * 3) : min(1, p.scale + dt * 3)
    if (!this.sees(d.x, d.y, d.z)) {
      p.idle += dt
      p.tape.length = 0
      return
    }
    const far = this.far(d.x, d.y, d.z)
    d.scale = p.scale * (0.9 + (actor.seed % 7) * 0.025) * this.#big
    d.far = far > 32
    d.lite = far > this.detail
    this.#cast.dim = far > this.shade
    // Z daleka 20 póz na sekundę wygląda tak samo jak 60, a kosztuje trzy razy mniej
    const rest = far > 60 ? 4 : far > 24 ? 2 : 1
    p.idle += dt
    if (p.tape.length && p.scale === 1 && d.speed === 0 && this.#frame - p.onTape < rest) {
      this.#cast.replay(p.tape)
      return
    }
    actor.update(min(0.2, p.idle), d)
    p.idle = 0
    p.onTape = this.#frame
    if (rest > 1) this.#cast.record(p.tape)
    actor.draw(this.#cast, d)
    extra?.()
    this.#cast.stop()
  }

  // --- Perony ---

  /** Na peronie stoi tylu ludzi, ilu czeka, ale najwyżej tylu, ilu się zmieści */
  #wait(dt: number, focusX: number, focusY: number, cold: boolean, wet: boolean, most: number): number {
    let total = 0
    for (const [id, list] of this.#platforms) {
      const s = world.stations.get(id)
      if (!s || hypot(s.x - focusX, s.y - focusY) > 60) {
        this.#platforms.delete(id)
        list.length = 0
      }
    }
    for (const s of world.stations.values()) {
      if (hypot(s.x - focusX, s.y - focusY) > 60) continue
      let list = this.#platforms.get(s.id)
      const fresh = !list
      if (!list) this.#platforms.set(s.id, (list = []))
      let waiting = 0
      for (const [, many] of s.waiting) waiting += many
      const shown = min(waiting, 6 + s.level * 8, max(0, most - total))
      const ax = DX[s.axis] / hypot(DX[s.axis], DY[s.axis])
      const ay = DY[s.axis] / hypot(DX[s.axis], DY[s.axis])
      const bx = DX[s.side] / hypot(DX[s.side], DY[s.side])
      const by = DY[s.side] / hypot(DX[s.side], DY[s.side])
      const reach = s.level === 1 ? 0.4 : 0.4 + min(1, s.level * 0.25)
      const y = levelOf(s.x, s.y) + PLATFORM
      const facing = atan2(-bx, -by)
      const here = list.filter(p => !p.leaving).length
      // Kto wsiadł, ten schodzi z peronu od końca listy, a na jego miejsce nikt nie wskakuje
      for (let i = here; i > shown; i--) list[i - 1]!.leaving = true
      for (let i = here; i < shown && i === list.length; i++) {
        const kind = hash(i, s.id, 9) % KINDS
        const p = this.#person(kind, cold) as Waiting | null
        if (!p) break
        let wait = PLAN[(i + s.id) % PLAN.length]!
        if (cold && (wait === 'stoi' || wait === 'gazeta')) wait = 'marznie'
        const mate = wait === 'slucha' ? list[i - 1] : undefined
        if (mate) {
          // Rozmówcy stoją obok siebie i twarzą do siebie
          p.doing.x = mate.doing.x + ax * CHAT
          p.doing.z = mate.doing.z + ay * CHAT
          p.doing.yaw = atan2(-ax, -ay)
          mate.doing.yaw = atan2(ax, ay)
          p.actor.yaw = p.doing.yaw
        } else {
          if (wait === 'slucha') wait = 'wyglada'
          const u = (((i * 0.618) % 1) * 2 - 1) * reach
          const v = 0.42 + ((i * 0.381) % 1) * 0.3
          p.doing.x = s.x + 0.5 + ax * u + bx * v
          p.doing.z = s.y + 0.5 + ay * u + by * v
          p.doing.yaw = facing + ((hash(i, s.id) % 100) / 100 - 0.5) * 0.9
          p.actor.yaw = p.doing.yaw
        }
        p.doing.wait = wait
        p.case = wait === 'walizka' ? hash(i, s.id, 5) % cases.length : null
        const along = atan2(ax, ay) - p.doing.yaw
        p.doing.track = max(-1.15, min(1.15, ((along + PI * 3) % (PI * 2)) - PI))
        if (fresh) p.scale = 1
        list.push(p)
      }
      for (let i = list.length - 1; i >= 0; i--) {
        const p = list[i]!
        if (p.leaving) {
          p.doing.x -= bx * dt * 0.7
          p.doing.z -= by * dt * 0.7
          p.doing.speed = 0.7
          if (p.scale <= 0) {
            list.splice(i, 1)
            continue
          }
        }
        p.doing.y = y
        const {wait} = p.doing
        p.doing.carry =
          wet && p.case === null && wait !== 'gada' && wait !== 'slucha' && wait !== 'gazeta' && i % 4 !== 3 ? 'parasol' : null
        this.#change(p, cold)
        this.#show(
          p,
          dt,
          p.case === null || p.leaving
            ? undefined
            : () => put(this.#cast, cases[p.case!]!(), {x: p.doing.x, y, z: p.doing.z, yaw: p.actor.yaw, scale: p.scale * BODY * this.#big})
        )
      }
      if (this.sees(s.x, y, s.y, 3)) total += list.length
    }
    return total
  }

  /** Zmiana garderoby na porę roku: po jednej osobie, a nie całe miasto naraz */
  #change(p: Person, cold: boolean): void {
    if (p.cold === cold || (this.#frame + p.actor.seed) % 40 !== 0) return
    const look = (cold ? COLD : WARM)[p.kind]!
    if (!known(look) && this.#builds-- <= 0) return
    p.cold = cold
    p.actor.dress(look)
  }

  // --- Chodniki ---

  /** Spis chodników w okolicy i liczba ludzi, którzy powinni po nich chodzić */
  #scan(focusX: number, focusY: number, reach: number): void {
    this.#tiles = []
    let sum = 0
    const x0 = floor(focusX)
    const y0 = floor(focusY)
    for (let dx = -reach; dx <= reach; dx++) {
      for (let dy = -reach; dy <= reach; dy++) {
        const mask = streets(x0 + dx, y0 + dy)
        if (!mask || !this.sees(x0 + dx + 0.5, 0, y0 + dy + 0.5, 3)) continue
        const people = world.townAt(x0 + dx, y0 + dy)?.population
        // Na chodnik wychodzi więcej ludzi niż na pobocze, a za miastem ktoś czasem idzie na spacer
        const path = footAt(world, x0 + dx, y0 + dy)
        const weight = (people === undefined ? 0.1 : 0.22 + min(1.3, people / 4000)) * (path ? 1.8 : 1)
        this.#tiles.push({x: x0 + dx, y: y0 + dy, weight})
        sum += weight
      }
    }
    // Nocą miasto śpi, a w deszczu wychodzi tylko ten, kto musi
    this.#want = sum * (1 - env.night.value * 0.65) * (1 - min(1, env.wet.value) * 0.3)
  }

  #height(c: Corner): number[] {
    const mask = world.road(c.x, c.y)
    const here = levelOf(c.x, c.y)
    return [here, ...([0, 2, 4, 6] as const).map(d => (mask & (1 << d) ? levelOf(c.x + DX[d], c.y + DY[d]) - here : 0))]
  }

  #stroll(dt: number, focusX: number, focusY: number, cold: boolean, wet: boolean, most: number): void {
    const reach = floor(max(9, min(24, this.#camera ? this.far(focusX, 0, focusY) * 0.75 : 24)))
    this.#scanAt -= dt
    if (this.#scanAt <= 0) {
      this.#scanAt = 0.35
      this.#scan(focusX, focusY, reach)
    }
    const want = min(most, Math.round(this.#want))
    if (!this.#tiles.length) {
      this.#passers = []
      this.#filled = false
      return
    }
    const staying = this.#passers.reduce((n, p) => n + (p.leaving ? 0 : 1), 0)
    if (staying > want + 6) this.#passers.find(p => !p.leaving)!.leaving = true
    for (let i = staying, tries = 0; i < want && tries < 12; tries++) {
      const p = this.#enter(cold)
      if (!p) continue
      // Przy pierwszym spojrzeniu na miasto i tuż za kadrem ludzie już tam są, a w kadrze wychodzą z bram
      if (!this.#filled || !this.sees(p.doing.x, p.doing.y, p.doing.z)) p.scale = 1
      this.#passers.push(p)
      i++
    }
    if (staying >= want) this.#filled = true
    let gone = false
    for (const p of this.#passers) {
      const d = p.doing
      if ((p.leaving && p.scale <= 0) || hypot(d.x - focusX, d.z - focusY) > reach + 6 || !this.sees(d.x, d.y, d.z, 5)) {
        p.leaving = true
        p.scale = 0
        gone = true
        continue
      }
      this.#step(p, dt)
      d.carry = wet && p.actor.seed % 4 ? 'parasol' : p.pause > 0 ? null : p.actor.seed % 9 === 0 ? 'telefon' : null
      this.#change(p, cold)
      this.#show(p, dt)
    }
    if (gone) this.#passers = this.#passers.filter(p => p.scale > 0 || !p.leaving)
  }

  #enter(cold: boolean): Passer | null {
    const tile = pick(this.#tiles, this.#random)
    if (this.#random() > tile.weight + 0.2) return null
    const at: Corner = {x: tile.x, y: tile.y, cx: this.#random() < 0.5 ? 1 : -1, cy: this.#random() < 0.5 ? 1 : -1}
    const mask = streets(at.x, at.y)
    if (!mask) return null
    const p = this.#person(floor(this.#random() * KINDS), cold) as Passer | null
    if (!p) return null
    p.at = p.from = at
    p.to = spotOf(at)
    p.bike = bikeway(at.x, at.y) && p.actor.seed % 3 !== 0
    p.pace = 0.34 + this.#random() * 0.28
    p.pause = 0
    p.wary = false
    p.heights = this.#height(at)
    ;[p.doing.x, p.doing.z] = p.to
    this.#next(p)
    // Od razu w drodze, żeby wszyscy nie ruszali z rogów
    const t = this.#random()
    p.doing.x += (p.to[0] - p.doing.x) * t
    p.doing.z += (p.to[1] - p.doing.z) * t
    p.actor.yaw = atan2(p.to[0] - p.doing.x, p.to[1] - p.doing.z)
    return p
  }

  #next(p: Passer): void {
    const all = exits(p.at, streets, footAt(world, p.at.x, p.at.y))
    if (!all.length) {
      p.leaving = true
      return
    }
    const onward = all.filter(c => !same(c, p.from))
    const from = onward.length ? onward : all
    // Najchętniej prosto: ten sam kierunek co ostatni krok
    const [bx, by] = spotOf(p.from)
    const [px, py] = [p.to[0] - bx, p.to[1] - by]
    let best = from[0]!
    let score = -Infinity
    for (const c of from) {
      const q = spotOf(c)
      const [dx, dy] = [q[0] - p.to[0], q[1] - p.to[1]]
      const straight = (dx * px + dy * py) / (hypot(dx, dy) * hypot(px, py) + 0.001)
      // Kto ma do wyboru chodnik i pobocze, ten wybiera chodnik, a rowerzysta nie zjeżdża ze swojej ścieżki
      const path = p.bike ? (bikeway(c.x, c.y) ? 4 : 0) : footAt(world, c.x, c.y) && (c.x !== p.at.x || c.y !== p.at.y) ? 1.1 : 0
      const s = straight + path + this.#random() * 1.5
      if (s > score) [best, score] = [c, s]
    }
    p.from = p.at
    p.at = best
    p.wary = world.rail(best.x, best.y) !== 0 && world.rail(p.from.x, p.from.y) === 0 && p.actor.seed % 9 !== 0
    if (p.bike) p.bike = bikeway(best.x, best.y)
    // Każdy trzyma się trochę innego pasa chodnika, a na samym chodniku jest na to więcej miejsca
    const lane = ((p.actor.seed % 5) - 2) * (footAt(world, best.x, best.y) ? 0.03 : 0.012)
    const q = spotOf(best)
    p.to = [q[0] + best.cx * lane, q[1] + best.cy * lane]
    if (best.x !== p.from.x || best.y !== p.from.y) p.heights = this.#height(best)
  }

  #dodge(p: Passer): void {
    const {doing: d, actor} = p
    for (const [id, t] of world.moving) {
      if (t.motion.v < 1.5) continue
      const at = poseAt(t.motion, t.lag)
      if (!struck(at, t.motion.v, d.x, d.z, 0.3)) continue
      this.hit((p.cold ? COLD : WARM)[p.kind]!, d, actor.yaw, at.angle, t.motion.v, id)
      p.leaving = true
      p.scale = 0
      return
    }
  }

  #step(p: Passer, dt: number): void {
    const d = p.doing
    if (p.wary && rushing(p.at.x, p.at.y)) {
      d.speed = 0
      d.wait = 'wyglada'
    } else if (p.pause > 0) {
      p.pause -= dt
      d.speed = 0
    } else {
      p.wary = false
      const dx = p.to[0] - d.x
      const dz = p.to[1] - d.z
      const left = hypot(dx, dz)
      const pace = p.bike ? p.pace * 3.2 : p.pace
      const go = pace * dt
      if (left <= go + 0.004) {
        const zebra = countDirs(streets(p.at.x, p.at.y)) > 2
        this.#next(p)
        delete d.wait
        // Na rogu ktoś czasem przystaje: sprawdza telefon albo zapomina, dokąd szedł
        if (!zebra && !p.bike && this.#random() < 0.07) {
          p.pause = 2 + this.#random() * 5
          d.wait = pick(PAUSES, this.#random)
          d.yaw = atan2(p.at.x + 0.5 - d.x, p.at.y + 0.5 - d.z) + (this.#random() - 0.5)
          return
        }
      } else {
        d.x += (dx / left) * go
        d.z += (dz / left) * go
        d.yaw = atan2(dx, dz)
      }
      d.speed = pace
    }
    d.gear = p.bike ? 'rower' : null
    const tx = floor(d.x)
    const ty = floor(d.z)
    if (world.rail(tx, ty)) this.#dodge(p)
    // Wysokość liczymy z pola, na którym się stoi, a sąsiednie pola spotykają się w połowie drogi
    const h = tx === p.at.x && ty === p.at.y ? p.heights : this.#height({...p.at, x: tx, y: ty})
    const u = d.x - tx - 0.5
    const v = d.z - ty - 0.5
    const slope = (v < 0 ? h[1]! : h[3]!) * abs(v) + (u > 0 ? h[2]! : h[4]!) * abs(u)
    const y = h[0]! + slope + footing(tx, ty)
    d.y = d.y ? d.y + (y - d.y) * (1 - exp(-dt * 14)) : y
  }
}

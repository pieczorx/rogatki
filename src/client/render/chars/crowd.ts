import {type Camera, Frustum, Matrix4, Sphere} from 'three'
import {
  ANIMAL_IDS,
  type AnimalLook,
  FUR_COUNT,
  type GestureId,
  type GlassesId,
  type HatId,
  type Look,
  type OutfitId
} from '../../../shared/characters.ts'
import {stopTypeOf} from '../../../shared/catalog/przystanki.ts'
import {footAt, footMask, roadType} from '../../../shared/drogi.ts'
import {countDirs, DX, DY} from '../../../shared/geo.ts'
import {consistOf} from '../../../shared/consist.ts'
import {poseAt} from '../../../shared/motion.ts'
import {czytaj} from '../../../shared/pasy.ts'
import {naPrzeciw} from '../../../shared/przystanki.ts'
import type {TrainInfo} from '../../../shared/protocol.ts'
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
import {perony} from '../torowisko.ts'
import {type Corner, exits, naChodniku, pointOf, same} from './pavement.ts'
import {cases, put} from './things.ts'

const {hypot, max, min, atan2, PI, exp, floor, abs, sin, cos} = Math

/** Tempo, w jakim idzie się do pociągu, który nie będzie czekał wiecznie */
const HURRY = 1.15
/** Tylu wysiadających naraz widać na jednym peronie */
const MOST_OUT = 14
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

function wardrobe(seed: number, hats: HatId[], wear: OutfitId[]): AnimalLook[] {
  const random = sequence(seed)
  return Array.from({length: KINDS}, (_, i): AnimalLook => ({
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
  /** Dokąd idzie, zanim zniknie: do drzwi pociągu albo z peronu do miasta */
  goal?: Spot | null
  /** Właśnie wysiadł */
  out?: boolean
}

type Spot = readonly [number, number]

/** Pociąg przy peronie i punkty wzdłuż jego burty, przez które się wsiada */
interface Halt {
  train: number
  doors: Spot[]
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

const zapis = (x: number, y: number): ReturnType<typeof czytaj> => czytaj(world.pasy(x, y))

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
  /** Stacja i pociąg, który przy niej stoi */
  readonly #halts = new Map<number, Halt>()
  readonly #aboard = new Map<number, Map<number, number>>()
  /** Ilu jeszcze ma wyjść z pociągu na ten peron */
  readonly #out = new Map<number, number>()
  #haltAt = 0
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
  /** Tylu najbliższych graczy ma pełne szczegóły, choćby na jednym skrzyżowaniu stanęło ich stu */
  rich = 24
  /** Odległość, od której cień rzuca już prostsza bryła */
  plain = 8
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
    world.on('train', t => this.#alight(t))
    world.on('train-gone', id => void this.#aboard.delete(id))
  }

  /** Porównuje, kto jechał przed chwilą: ubytek na postoju to ludzie, którzy właśnie wysiedli */
  #alight(t: TrainInfo): void {
    const before = this.#aboard.get(t.id)
    const now = new Map(t.passengers.map(([to, many]) => [to, many]))
    this.#aboard.set(t.id, now)
    if (!before || t.status !== 'stacja') return
    let n = 0
    for (const [to, many] of before) n += max(0, many - (now.get(to) ?? 0))
    if (!n) return
    for (const [station, halt] of this.#halts)
      if (halt.train === t.id) this.#out.set(station, min(MOST_OUT, (this.#out.get(station) ?? 0) + n))
  }

  /** Które pociągi stoją teraz przy peronach */
  #dock(focusX: number, focusY: number): void {
    this.#halts.clear()
    for (const t of world.trains.values()) {
      const m = t.status === 'stacja' ? world.moving.get(t.id) : undefined
      if (!m || m.motion.v > 0.05) continue
      const head = poseAt(m.motion, m.lag)
      if (hypot(head.x - focusX, head.y - focusY) > 40) continue
      const doors: Spot[] = []
      for (let z = 0.35; z < consistOf(t.cars, t.layer).length; z += 0.55) {
        const p = poseAt(m.motion, z + m.lag)
        doors.push([p.x, p.y])
      }
      let best: number | null = null
      let near = 2.5
      for (const s of world.stations.values()) {
        if (s.layer !== t.layer || hypot(s.x - head.x, s.y - head.y) > 16) continue
        const twin = naPrzeciw(world, s)
        for (const p of twin ? [s, twin] : [s])
          for (const [x, y] of doors) {
            const far = hypot(p.x + 0.5 - x, p.y + 0.5 - y)
            if (far < near) [near, best] = [far, s.id]
          }
      }
      if (best !== null) this.#halts.set(best, {train: t.id, doors})
    }
  }

  /** Czy ktoś, kto stoi `rel` od pierwszego toru, stoi przy drugim, oddalonym o `far`. Na zwykłej ulicy oba krawężniki są na tym samym polu. */
  #zaPolowa(far: number, rel: number): boolean {
    return far > 0 ? rel > far / 2 : rel < far / 2
  }

  /** Kamera z poprzedniej klatki: wystarczy, żeby nie liczyć ludzi za plecami */
  watch(camera: Camera, high: boolean): void {
    this.#camera = camera
    this.detail = high ? 15 : 7
    this.rich = high ? 24 : 10
    this.plain = high ? 8 : 4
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
    // Kto idzie do drzwi albo właśnie wysiadł, ten znika dopiero u celu
    p.scale = p.leaving && !(p as Waiting).goal ? max(0, p.scale - dt * 3) : min(1, p.scale + dt * 3)
    if (!this.sees(d.x, d.y, d.z)) {
      p.idle += dt
      p.tape.length = 0
      return
    }
    const far = this.far(d.x, d.y, d.z)
    d.scale = p.scale * (0.9 + (actor.seed % 7) * 0.025) * this.#big
    d.far = far > 32
    d.lite = far > this.detail
    d.plain = far > this.plain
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
    this.#haltAt -= dt
    if (this.#haltAt <= 0) {
      this.#haltAt = 0.25
      this.#dock(focusX, focusY)
    }
    for (const [id, list] of this.#platforms) {
      const s = world.stations.get(Math.abs(id))
      if (!s || hypot(s.x - focusX, s.y - focusY) > 60) {
        this.#platforms.delete(id)
        list.length = 0
      }
    }
    for (const s of world.stations.values()) {
      if (hypot(s.x - focusX, s.y - focusY) > 60) continue
      const {pierwszy, drugi} = perony(s)
      const kind = stopTypeOf(s)
      const ax = DX[s.axis] / hypot(DX[s.axis], DY[s.axis])
      const ay = DY[s.axis] / hypot(DX[s.axis], DY[s.axis])
      const bx = DX[s.side] / hypot(DX[s.side], DY[s.side])
      const by = DY[s.side] / hypot(DX[s.side], DY[s.side])
      const reach = kind.long / 2 - 0.1
      const halt = this.#halts.get(s.id)
      const first = halt?.doors[0]
      // Z drugiego toru wysiada się na drugi peron, a nie pod koła tramwaju z przeciwka
      const przyDrugim =
        drugi !== null && first !== undefined && this.#zaPolowa(drugi.far, (first[0] - s.x - 0.5) * bx + (first[1] - s.y - 0.5) * by)
      for (const [strona, p0] of [pierwszy, drugi].entries()) {
        if (!p0) continue
        /** Druga kolejka stoi za swoim torem i patrzy w drugą stronę */
        const bok = strona ? -1 : 1
        const start = drugi && strona ? drugi.far : 0
        const id = s.id * bok
        let list = this.#platforms.get(id)
        const fresh = !list
        if (!list) this.#platforms.set(id, (list = []))
        let waiting = 0
        for (const [to, many] of s.waiting) if ((drugi && s.naprzeciw?.includes(to) ? 1 : 0) === strona) waiting += many
        const shown = min(waiting, 6 + kind.ranga * 8 + kind.long, max(0, most - total))
        const y = levelOf(s.x, s.y) + p0.up
        const facing = atan2(-bx * bok, -by * bok)
        const here = list.filter(p => !p.leaving).length
        // Kto wsiadł, ten schodzi z peronu od końca listy, a na jego miejsce nikt nie wskakuje
        const tutaj = halt && przyDrugim === (strona === 1) ? halt : undefined
        /** Najbliższe drzwi, od strony peronu */
        const door = (x: number, z: number): Spot | null => {
          if (!tutaj) return null
          const [dx, dz] = tutaj.doors.reduce((a, b) => (hypot(b[0] - x, b[1] - z) < hypot(a[0] - x, a[1] - z) ? b : a))
          return [dx + bx * 0.22 * bok, dz + by * 0.22 * bok]
        }
        for (let i = here; i > shown; i--) {
          const p = list[i - 1]!
          p.leaving = true
          p.goal = door(p.doing.x, p.doing.z)
        }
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
            const v = start + (p0.od + ((i * 0.381) % 1) * p0.gleb) * bok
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
        const out = this.#out.get(s.id) ?? 0
        if (!halt) this.#out.delete(s.id)
        // Po jednej osobie na kilka klatek: ludzie wychodzą drzwiami, a nie całym wagonem naraz
        else if (tutaj && out > 0 && this.#random() < dt * 9) {
          const u = (this.#random() * 2 - 1) * reach
          const from = door(s.x + 0.5 + ax * u * 1.4, s.y + 0.5 + ay * u * 1.4)
          const p = from && (this.#person(floor(this.#random() * KINDS), cold) as Waiting | null)
          if (p) {
            this.#out.set(s.id, out - 1)
            ;[p.doing.x, p.doing.z] = from
            const deep = p0.gleb < 0.2 ? p0.od + this.#random() * p0.gleb : 0.8 + this.#random() * 0.5
            const v = start + deep * bok
            p.goal = [s.x + 0.5 + ax * u + bx * v, s.y + 0.5 + ay * u + by * v]
            p.actor.yaw = p.doing.yaw = atan2(bx * bok, by * bok)
            p.leaving = p.out = true
            p.case = this.#random() < 0.3 ? floor(this.#random() * cases.length) : null
            list.push(p)
          }
        }
        for (let i = list.length - 1; i >= 0; i--) {
          const p = list[i]!
          if (p.leaving && p.goal) {
            const dx = p.goal[0] - p.doing.x
            const dz = p.goal[1] - p.doing.z
            const left = hypot(dx, dz)
            const go = min(left, dt * HURRY)
            if (left < 0.03) p.goal = null
            else {
              p.doing.x += (dx / left) * go
              p.doing.z += (dz / left) * go
              p.doing.yaw = atan2(dx, dz)
            }
            p.doing.speed = HURRY
          } else if (p.leaving) {
            const way = p.out ? 1 : -1
            // Z wąskiego chodnika odchodzi się wzdłuż ulicy, bo dalej jest ściana
            const [gx, gz] = p0.gleb < 0.2 ? [i % 2 ? ax : -ax, i % 2 ? ay : -ay] : [bx * way * bok, by * way * bok]
            p.doing.x += gx * dt * 0.7
            p.doing.z += gz * dt * 0.7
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
              : () =>
                  put(this.#cast, cases[p.case!]!(), {x: p.doing.x, y, z: p.doing.z, yaw: p.actor.yaw, scale: p.scale * BODY * this.#big})
          )
        }
        if (this.sees(s.x, y, s.y, 3 + reach)) total += list.length
      }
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
    if (!mask || !naChodniku(at, zapis)) return null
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
    const all = exits(p.at, streets, footAt(world, p.at.x, p.at.y), zapis)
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

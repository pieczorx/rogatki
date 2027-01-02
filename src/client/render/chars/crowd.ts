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
import {consistOf} from '../../../shared/consist.ts'
import {poleDrogi} from '../../../shared/drogi.ts'
import {DX, DY} from '../../../shared/geo.ts'
import {onZebra, RUN_OVER} from '../../../shared/jazda.ts'
import {poseAt} from '../../../shared/motion.ts'
import {naPrzeciw} from '../../../shared/przystanki.ts'
import type {TrainInfo} from '../../../shared/protocol.ts'
import {chance, hash, pick, sequence} from '../../../shared/random.ts'
import {struck} from '../../../shared/wypadek.ts'
import {world} from '../../world.ts'
import {sizeOf} from '../auta/flota.ts'
import {env} from '../env.ts'
import {levelOf} from '../line.ts'
import {Actor, BODY, type Doing} from './actor.ts'
import type {Block, Cast} from './cast.ts'
import type {Wait} from './moves.ts'
import {heightAt} from '../models/nawierzchnie.ts'
import {footing, poleUlicy} from '../streets.ts'
import {perony} from '../torowisko.ts'
import {CELL, type Dom, domyNa, gapa, kluczDomu, type Krok, ROWER, smialek, trasa, ziarnoDomu} from './przechodnie.ts'
import {cases, put} from './things.ts'
import {gotowa} from './warsztat.ts'

const {hypot, max, min, atan2, PI, exp, floor, abs, sin, cos} = Math

/** Tempo, w jakim idzie się do pociągu, który nie będzie czekał wiecznie */
const HURRY = 1.15
/** Tylu wysiadających naraz widać na jednym peronie */
const MOST_OUT = 14
/** Co tyle wychodzi z pociągu następna osoba */
const WYSIADA_MS = 110
/** Rozmówcy stoją o tyle od siebie */
const CHAT = 0.46 * BODY
const BOK_AUTOBUSU = 0.15
/** Tak szybko odskakuje się przed autem */
const USKOK = 2.1
/** O tyle razy szybciej niż spacerem biegnie się przez tory */
const BIEG = 1.6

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
  dom: Dom
  /** Które to już wyjście z domu i jego trasa */
  tura: number
  kroki: Krok[]
  nr: number
  /** 1 = tam, -1 = z powrotem */
  strona: 1 | -1
  /** Stoi przed torami i patrzy, czy coś jedzie */
  wary: boolean
  /** Przebiega przez tory mimo opuszczonych rogatek */
  gna: boolean
  /** Ile sekund stracił, przepuszczając pociąg albo gapiąc się na tancerzy; ujemne, gdy biegł i jest przed czasem */
  late: number
  stoi: number
  /** Do końca tej tury już nie wyjdzie */
  padl: boolean
  /** Pole, po którym idzie: z niego jest wysokość chodnika */
  pole: ReturnType<typeof poleUlicy> | null
  /** O tyle uskoczył przed autem i od kiedy ma spokój */
  ox: number
  oy: number
  calm: number
}

/** Auto w ruchu; `c` i `s` pokazują, dokąd jedzie, także na wstecznym */
interface Car {
  x: number
  y: number
  z: number
  c: number
  s: number
  v: number
  front: number
  half: number
  id: number
  /** Autobus: czy przejedzie kogoś, kto nie uskoczył; brak = auto */
  wali?: boolean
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
  /** Czy na tym polu rogatki są opuszczone; podmienia je diorama, bo zna je część od przejazdów */
  closed: (x: number, y: number) => boolean = () => false
  /** Ilu jeszcze ma wyjść z pociągu na ten peron */
  readonly #out = new Map<number, number>()
  #haltAt = 0
  readonly #passers = new Map<number, Passer>()
  /** Mieszkańcy kwadratów, które ktoś już oglądał, i ci, którzy mają być teraz na ulicy */
  readonly #homes = new Map<string, {domy: Dom[]; plan: number}>()
  /** Rośnie, gdy zmieniła się ulica: stary spis zostaje, dopóki nie przyjdzie kolej na nowy */
  #plan = 0
  readonly #want = new Map<number, Dom>()
  readonly #cars: Car[] = []
  #scanAt = 0
  #known = false
  #filled = false
  #frame = 0
  #seed = 1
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
  /** Pociąg (`train`) albo auto trafiło przechodnia: kto patrzy w telefon, ten nie patrzy na tory */
  hit: (look: Look, at: Doing, yaw: number, angle: number, v: number, train: number | null) => void = () => {}
  /** Auto, które prowadzi gracz, i adres tego, kogo właśnie potrąciło */
  mine: number | null = null
  struck: (dom: readonly [number, number, number], at: Doing) => void = () => {}

  constructor(cast: Cast) {
    this.#cast = cast
    world.on('train', t => this.#alight(t))
    world.on('train-gone', id => void this.#aboard.delete(id))
    for (const event of ['chunk', 'chunk-gone', 'tiles', 'plots'] as const) world.on(event, () => void this.#plan++)
    world.on('reset', () => this.#homes.clear())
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
  update(dt: number, time: number, focusX: number, focusY: number, big: number): void {
    this.#big = big
    this.#frame++
    // Wczytywanie okolicy szarpie przez chwilę i nie świadczy o komputerze
    this.#slow += (min(dt, 0.045) - this.#slow) * 0.004
    this.#limit = this.#slow > 0.03 || this.detail < 10 ? 170 : this.#slow > 0.022 ? 280 : 480
    const cold = env.snow.value > 0.25 || env.bare.value > 0.6
    const wet = env.wet.value > 0.5
    let left = this.#limit
    left -= this.#wait(dt, time, focusX, focusY, cold, wet, left)
    this.#stroll(dt, time, focusX, focusY, cold, wet, min(200, left))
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
      if ('stoi' in p) (p as Passer).stoi = 2.5
    }
    for (const list of this.#platforms.values()) list.forEach(ask)
    this.#passers.forEach(ask)
  }

  /** Adresy i miejsca przechodniów, do zdjęć i testów */
  get spacerowicze(): {key: number; x: number; y: number; padl: boolean}[] {
    return [...this.#passers].map(([key, p]) => ({key, x: p.doing.x, y: p.doing.z, padl: p.padl}))
  }

  /** Podróżni, którzy stoją teraz na tym peronie; do scenek z dziennika sekretów */
  naPeronie(stacja: number): readonly Pick<Person, 'actor' | 'doing'>[] {
    return [stacja, -stacja].flatMap(id => this.#platforms.get(id)?.filter(p => !p.leaving) ?? [])
  }

  /** Wszyscy, którzy stoją blisko: z peronów i z chodników */
  blisko(x: number, y: number, far: number): Readonly<Pick<Person, 'actor' | 'doing'>>[] {
    const out: Person[] = []
    const dodaj = (p: Person): void => {
      if (!p.leaving && hypot(p.doing.x - x, p.doing.z - y) <= far) out.push(p)
    }
    for (const list of this.#platforms.values()) list.forEach(dodaj)
    this.#passers.forEach(dodaj)
    return out
  }

  get count(): {perony: number; chodniki: number} {
    let n = 0
    for (const list of this.#platforms.values()) n += list.length
    return {perony: n, chodniki: this.#passers.size}
  }

  // --- Wspólne ---

  /** Nowa osoba albo null, gdy jej bryła dopiero się lepi */
  #person(kind: number, cold: boolean, seed = this.#seed++): Person | null {
    const look = (cold ? COLD : WARM)[kind]!
    if (!gotowa(look, 'tlum')) return null
    return {
      actor: new Actor(look, seed),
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
  #wait(dt: number, time: number, focusX: number, focusY: number, cold: boolean, wet: boolean, most: number): number {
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
          const p = this.#person(hash(i, s.id, 9) % KINDS, cold, hash(i, id, 13) % 1009) as Waiting | null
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
            const los = ((i * 0.618) % 1) * 2 - 1
            const u = los * reach + (los < 0 ? -1 : 1) * (1 - Math.abs(los)) * (p0.wolne ?? 0)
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
        // Po jednej osobie: ludzie wychodzą drzwiami, a nie całym wagonem naraz
        else if (tutaj && out > 0 && floor(time / WYSIADA_MS) !== floor((time - dt * 1000) / WYSIADA_MS)) {
          /** Ten sam pociąg i ta sama kolejność, więc u wszystkich wysiada ta sama osoba */
          const los = (n: number): number => chance(out, s.id, tutaj.train * 8 + n)
          const u = (los(0) * 2 - 1) * reach
          const from = door(s.x + 0.5 + ax * u * 1.4, s.y + 0.5 + ay * u * 1.4)
          const p = from && (this.#person(floor(los(1) * KINDS), cold, floor(los(2) * 1000)) as Waiting | null)
          if (p) {
            this.#out.set(s.id, out - 1)
            ;[p.doing.x, p.doing.z] = from
            const deep = p0.gleb < 0.2 ? p0.od + los(3) * p0.gleb : 0.8 + los(3) * 0.5
            const v = start + deep * bok
            p.goal = [s.x + 0.5 + ax * u + bx * v, s.y + 0.5 + ay * u + by * v]
            p.actor.yaw = p.doing.yaw = atan2(bx * bok, by * bok)
            p.leaving = p.out = true
            p.case = los(4) < 0.3 ? floor(los(5) * cases.length) : null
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
    if (!gotowa(look, 'tlum')) return
    p.cold = cold
    p.actor.dress(look)
  }

  // --- Chodniki ---

  /**
   * Kto powinien teraz chodzić po okolicy. Zależy od kamery tylko wtedy, gdy na ekranie jest tłok i część musi zostać w domu.
   * Zwraca, czy zna już całą okolicę: spis nowych ulic rozkłada się na kilka klatek, żeby wjazd do miasta nie szarpnął.
   */
  #invite(focusX: number, focusY: number, reach: number, most: number): boolean {
    // Nocą miasto śpi, a w deszczu wychodzi tylko ten, kto musi
    const pora = (1 - env.night.value * 0.65) * (1 - min(1, env.wet.value) * 0.3)
    const all: Dom[] = []
    const far = reach + 6
    let fresh = 8
    for (let cx = floor((focusX - far) / CELL); cx <= floor((focusX + far) / CELL); cx++) {
      for (let cy = floor((focusY - far) / CELL); cy <= floor((focusY + far) / CELL); cy++) {
        if (!this.sees((cx + 0.5) * CELL, 0, (cy + 0.5) * CELL, CELL * 1.6)) continue
        const key = `${cx},${cy}`
        let homes = this.#homes.get(key)
        if (homes?.plan !== this.#plan && fresh-- > 0) {
          if (this.#homes.size > 400) this.#homes.clear()
          this.#homes.set(key, (homes = {domy: domyNa(cx, cy), plan: this.#plan}))
        }
        for (const h of homes?.domy ?? []) if (h.prog < h.waga * pora && hypot(h.x - focusX, h.y - focusY) < far) all.push(h)
      }
    }
    if (all.length > most) all.sort((a, b) => a.kolej - b.kolej)
    this.#want.clear()
    for (const h of all.slice(0, most)) this.#want.set(h.key, h)
    for (const [key, p] of this.#passers) p.leaving = !this.#want.has(key)
    return fresh >= 0
  }

  #stroll(dt: number, time: number, focusX: number, focusY: number, cold: boolean, wet: boolean, most: number): void {
    const reach = floor(max(9, min(24, this.#camera ? this.far(focusX, 0, focusY) * 0.75 : 24)))
    this.#scanAt -= dt
    if (this.#scanAt <= 0) {
      this.#known = this.#invite(focusX, focusY, reach, most)
      this.#scanAt = this.#known ? 0.35 : 0
    }
    let tries = 12
    let late = false
    for (const [key, dom] of this.#want) {
      if (this.#passers.has(key)) continue
      late = true
      if (tries-- <= 0) break
      const p = this.#person(dom.seed % KINDS, cold, dom.seed % 1009) as Passer | null
      if (!p) continue
      Object.assign(p, {
        dom,
        tura: -1,
        kroki: [],
        nr: 0,
        strona: 1,
        wary: false,
        gna: false,
        late: 0,
        stoi: 0,
        padl: false,
        pole: null,
        ox: 0,
        oy: 0,
        calm: 0
      })
      this.#step(p, 0, time)
      p.actor.yaw = p.doing.yaw ?? 0
      // Przy pierwszym spojrzeniu na miasto i tuż za kadrem ludzie już tam są, a w kadrze wychodzą z bram
      if (!this.#filled || !this.sees(p.doing.x, p.doing.y, p.doing.z)) p.scale = 1
      this.#passers.set(key, p)
    }
    if (!late && this.#known) this.#filled = this.#want.size > 0
    this.#look(focusX, focusY, reach)
    for (const [key, p] of this.#passers) {
      const d = p.doing
      this.#step(p, dt, time)
      if (p.padl) continue
      if (p.leaving && (p.scale <= 0 || !this.sees(d.x, d.y, d.z, 2))) {
        this.#passers.delete(key)
        continue
      }
      d.carry = wet && p.actor.seed % 4 ? 'parasol' : d.wait ? null : gapa(p.dom.seed) ? 'telefon' : null
      this.#change(p, cold)
      this.#show(p, dt)
    }
  }

  /** Jadące auta, przed którymi się ucieka */
  #look(focusX: number, focusY: number, reach: number): void {
    this.#cars.length = 0
    for (const a of world.autos.values()) {
      if (!a.info.driver || abs(a.v) < 0.8 || hypot(a.x - focusX, a.y - focusY) > reach + 8) continue
      const {front, half} = sizeOf(a.info.type)
      const s = a.v < 0 ? -1 : 1
      this.#cars.push({x: a.x, y: a.y, z: a.z, c: cos(a.angle) * s, s: sin(a.angle) * s, v: abs(a.v), front, half, id: a.info.id})
    }
    for (const [id, t] of world.moving) {
      if (!t.motion.szlak || t.motion.v < 0.8) continue
      const {x, y, angle, z = 0} = poseAt(t.motion, t.lag)
      if (hypot(x - focusX, y - focusY) > reach + 8) continue
      // Zatrudniony kierowca zdąży przyhamować, a na gracza za kierownicą nie ma mocnych
      const wali = world.trains.get(id)?.driver?.kind === 'gracz'
      this.#cars.push({x, y, z, c: cos(angle), s: sin(angle), v: t.motion.v, front: 0.02, half: BOK_AUTOBUSU, id, wali})
    }
  }

  /** Pociąg nie skręca, więc kto stoi mu na drodze, ten właśnie przestaje */
  #dodge(p: Passer): void {
    const {doing: d} = p
    for (const [id, t] of world.moving) {
      if (t.motion.v < 1.5) continue
      const at = poseAt(t.motion, t.lag)
      if (world.wiadukty.poziom(null, at.x, at.y, at.angle) !== null) continue
      if (struck(at, t.motion.v, d.x, d.z, 0.3)) return this.#fall(p, at.angle, t.motion.v, id)
    }
  }

  #fall(p: Passer, angle: number, v: number, train: number | null): void {
    this.hit(this.#lookOf(p.dom.seed), {...p.doing}, p.actor.yaw, angle, v, train)
    p.padl = true
    p.scale = 0
  }

  #lookOf(seed: number): AnimalLook {
    return (env.snow.value > 0.25 || env.bare.value > 0.6 ? COLD : WARM)[seed % KINDS]!
  }

  /** Kogoś potrącił inny kierowca. Miejsce mówi serwer, a kto to był, wiadomo z adresu. */
  padl([x, y, k]: readonly [number, number, number], at: {x: number; y: number}, angle: number, v: number): void {
    const p = this.#passers.get(kluczDomu(x, y, k))
    if (p?.padl) return
    if (p) return this.#fall(p, angle, v, null)
    this.hit(this.#lookOf(ziarnoDomu(x, y, k)), {x: at.x, y: world.ground(at.x, at.y), z: at.y, speed: 0}, angle, angle, v, null)
  }

  /** Przed autem uskakuje się w bok. Komu się nie uda, o tym decyduje kierowca: jego ekran wie najlepiej, gdzie jest auto. */
  #jump(p: Passer, dt: number): boolean {
    const {doing: d, dom} = p
    p.calm += dt
    let moved = false
    for (const a of this.#cars) {
      const [dx, dy] = [d.x - a.x, d.z - a.y]
      const along = dx * a.c + dy * a.s
      const across = dy * a.c - dx * a.s
      // Auto na swoim pasie mija chodnik o włos i nikogo to nie rusza
      if (along < -a.front || abs(across) > a.half + 0.13 || abs(a.z) > 0.4) continue
      const trafia = a.wali ?? a.id === this.mine
      if (along < a.front + 0.06 && abs(across) < a.half + 0.1 && trafia && a.v >= RUN_OVER && !onZebra(world, d.x, d.z)) {
        // Autobus widać na każdym ekranie w tym samym miejscu, więc o nim nie trzeba nikomu mówić
        if (!a.wali) this.struck([dom.x, dom.y, dom.k], d)
        this.#fall(p, atan2(a.s, a.c), a.v, a.wali ? a.id : null)
        return true
      }
      // Gapa podnosi wzrok dopiero wtedy, gdy zderzak trąca go w kolano
      const refleks = gapa(dom.seed) ? 0.05 : 0.3 + chance(dom.seed, 9) * 0.65
      if (along > a.front + 0.12 + a.v * refleks) continue
      // W bliższą stronę, chyba że stoi tam ściana, a po drugiej stronie auta jest wolne
      const wolne = (x: number, y: number): boolean => !world.blocked(floor(x), floor(y)) && !world.przody.sciana(x, y, 0.5)
      const miejsce = (m: number): boolean => {
        const ile = m * (a.half + 0.14) - across
        return wolne(d.x - a.s * ile, d.z + a.c * ile)
      }
      const blizej = across < 0 ? -1 : 1
      const side = miejsce(blizej) || !miejsce(-blizej) ? blizej : -blizej
      const by = min(dt, 0.05) * USKOK
      const [nx, ny] = [d.x - a.s * side * by, d.z + a.c * side * by]
      if (wolne(nx, ny)) {
        p.ox += nx - d.x
        p.oy += ny - d.z
        d.x = nx
        d.z = ny
      }
      d.yaw = atan2(-a.s * side, a.c * side)
      p.calm = 0
      moved = true
    }
    const off = hypot(p.ox, p.oy)
    if (!moved && off > 0 && p.calm > 1.2) {
      const k = max(0, 1 - (dt * 0.5) / off)
      p.ox *= k
      p.oy *= k
    }
    return moved
  }

  #step(p: Passer, dt: number, time: number): void {
    const {doing: d, dom} = p
    const cykl = dom.polowa * 2
    const t = time / 1000 + dom.faza
    const tura = floor(t / cykl)
    if (tura !== p.tura) {
      // Kto wpadł pod pociąg, ten następnego dnia wychodzi z domu jak gdyby nigdy nic
      if (p.padl || p.late * dom.tempo > 0.5) p.scale = 0
      Object.assign(p, {tura, kroki: trasa(dom, tura), nr: 0, strona: 1, late: 0, padl: false, wary: false, gna: false})
    }
    if (p.padl) return
    const u = max(0, t - tura * cykl - p.late)
    const strona = u > dom.polowa ? -1 : 1
    const w = max(0, strona > 0 ? u : cykl - u)
    let {nr} = p
    while (nr < p.kroki.length - 1 && w >= p.kroki[nr]!.do) nr++
    while (nr > 0 && w < p.kroki[nr]!.od) nr--
    const k = p.kroki[nr]!
    if (nr !== p.nr || strona !== p.strona) {
      Object.assign(p, {nr, strona})
      p.wary = !gapa(dom.seed) && (strona > 0 ? k.tam : k.nazad)
    }
    const [ex, ey] = strona > 0 ? [k.x1, k.y1] : [k.x0, k.y0]
    d.gear = k.rower ? 'rower' : null
    d.speed = 0
    const [cx, cy] = [floor(ex), floor(ey)]
    // Kto jest już na torach, gdy opadają rogatki, ten bierze nogi za pas
    const naTorach = this.closed(floor(d.x), floor(d.z))
    const gnal = p.gna
    p.gna = naTorach || (p.wary && smialek(dom.seed) && this.closed(cx, cy) && !rushing(cx, cy))
    if (gnal && !p.gna && !p.wary && smialek(dom.seed)) {
      // Po drugiej stronie cieszy się, jakby to był finał olimpiady
      p.stoi = 2.2
      p.actor.gesture('kibicuje')
    }
    d.run = p.gna
    if (!p.gna && p.wary && (this.closed(cx, cy) || rushing(cx, cy))) {
      p.late += dt
      d.wait = 'wyglada'
    } else if (p.stoi > 0) {
      p.stoi -= dt
      p.late += dt
    } else {
      p.wary &&= p.gna && !naTorach
      // Kto przepuścił pociąg, ten potem trochę się śpieszy i znowu jest tam, gdzie widzą go inni
      if (p.gna) p.late -= dt * BIEG
      else p.late = p.late > 0 ? max(0, p.late - dt * 0.3) : min(0, p.late + dt * 0.3)
      if (k.wait) d.wait = k.wait
      else {
        delete d.wait
        d.speed = dom.tempo * (k.rower ? ROWER : 1) * (p.gna ? 1 + BIEG : 1)
        d.yaw = atan2((k.x1 - k.x0) * strona, (k.y1 - k.y0) * strona)
      }
    }
    const s = (w - k.od) / (k.do - k.od)
    d.x = k.x0 + (k.x1 - k.x0) * s + p.ox
    d.z = k.y0 + (k.y1 - k.y0) * s + p.oy
    if ((this.#cars.length || p.ox || p.oy) && this.#jump(p, dt)) {
      if (p.padl) return
      d.speed = USKOK
      d.run = true
      delete d.wait
    }
    let tx = floor(d.x)
    let ty = floor(d.z)
    // Chodnik wzdłuż skosu zawadza o rogi sąsiednich pól
    if (!world.road(tx, ty)) ({x: tx, y: ty} = poleDrogi(world, d.x, d.z))
    if (world.naZiemi('rail', tx, ty)) this.#dodge(p)
    // Wysokość liczymy z pola, na którym się stoi, a sąsiednie pola spotykają się w połowie drogi
    if (p.pole?.x !== tx || p.pole.y !== ty) p.pole = poleUlicy(tx, ty)
    const y = heightAt(p.pole, d.x - tx - 0.5, d.z - ty - 0.5) + footing(tx, ty)
    d.y = d.y && dt ? d.y + (y - d.y) * (1 - exp(-dt * 14)) : y
  }
}

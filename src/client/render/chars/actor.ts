import type {Matrix4} from 'three'
import type {Activity, GearId, GestureId, Look} from '../../../shared/characters.ts'
import {hash} from '../../../shared/random.ts'
import {PERSON_TALL} from '../../../shared/skala.ts'
import {B} from './bones.ts'
import type {Cast} from './cast.ts'
import {arms, board, mow, pedalCar, pump} from './drezyna.ts'
import {type Figure, figureOf} from './figure.ts'
import {
  activity,
  BARS,
  carry,
  drape,
  FLASH_EVERY,
  gesture,
  hitBy,
  idle,
  ride,
  run,
  SEATS,
  shout,
  sit,
  steer,
  swim,
  THROW_AT,
  toss,
  tugging,
  type Trick,
  trick,
  TRICK_TIME,
  type Wait,
  wait,
  walk
} from './moves.ts'
import {CRANK, gearOf, gearTurns, SKATE} from './jednoslady.ts'
import {CHANNELS, type Place, pointOn, Pose, rig} from './pose.ts'
import type {Seating} from './seating.ts'
import {bobber, camera, coffee, fish, paper, phone, put, rod, umbrellas, waffle} from './things.ts'
import {zawis} from './wisi.ts'
import {aboard, type Zaloga} from './zaloga.ts'

const {sin, cos, abs, max, min, PI, exp} = Math
const TAU = PI * 2

/**
 * Postacie są wyrzeźbione w układzie, w którym przeciętna ma 0.52 pola. Do świata zmniejsza je tylko ta liczba,
 * razem z pojazdem, wędką i cieniem. Kto rysuje postać poza światem, podaje `scale: 1 / BODY`.
 */
export const BODY = PERSON_TALL / 0.52
/** Ile dwukroków na sekundę; dźwięk stąpa w tym samym rytmie */
export const CADENCE = {walk: 2.5, run: 3.3} as const

/** Ile trwa gest, zanim postać wróci do swoich spraw; siedzenie i drzemka trwają do pierwszego kroku */
const GESTURE_TIME: Record<GestureId, number> = {
  macha: 2.4,
  tanczy: 8,
  smieje: 2.8,
  placze: 4.2,
  siada: Infinity,
  spi: Infinity,
  salutuje: 2.4,
  kibicuje: 4
}

type Once = {
  name: string
  time: number
  /** Ruch ma pierwszeństwo: kto idzie, ten przestaje tańczyć */
  breaks: boolean
  draw: (p: Pose, t: number, a: Actor) => void
}

/** Co postać robi w tej klatce */
export interface Doing {
  x: number
  /** Wysokość gruntu */
  y: number
  z: number
  /** Dokąd ma się odwrócić; bez tego zostaje, jak stała */
  yaw?: number
  /** Pola na sekundę */
  speed: number
  run?: boolean
  gear?: GearId | null
  activity?: Activity | null
  /** W pociągu, na ławce, przy wahaczu drezyny */
  seat?: 'siedzi' | 'pompuje' | 'pedaluje' | 'steruje' | 'kieruje' | null
  /** Prędkość pociągu w polach na sekundę */
  haul?: number
  /** Droga drezyny, od której zależy kąt wahacza: ta sama liczba, którą dostaje jej shader */
  road?: number
  /** Stoi po drugiej stronie wahacza */
  half?: boolean
  /** Na statku: czego trzymają się ręce */
  deck?: Zaloga | null
  wait?: Wait
  /** Skąd nadjedzie pociąg, względem kierunku ciała */
  track?: number
  carry?: 'parasol' | 'telefon' | 'walizka' | null
  /** Płynie: `y` to wtedy tafla wody, a nie grunt */
  swims?: boolean
  /** Drobiazgi pomijamy, gdy postać ma na ekranie kilkanaście pikseli */
  far?: boolean
  /** Gdzie pływa spławik i czy ryba bierze; null = nie wiadomo */
  water?: {x: number; y: number; z: number; tug: boolean | null} | null
  /** Bryła bez drobiazgów */
  lite?: boolean
  /** Cień rzuca bryła bez drobiazgów: na ziemi nikt nie policzy guzików */
  plain?: boolean
  /** Niewidoczna, ale rzuca cień */
  ghost?: boolean
  /** Pochylenie i przechył tego, na czym stoi */
  pitch?: number
  roll?: number
  /** 1 = dorosły ze `skala.ts` */
  scale?: number
  /** Żółta sylwetka tam, gdzie postać zasłania dom */
  trace?: boolean
  /** Trzyma się krawędzi mostu: jak pionowo już wisi i jak mocno sam szarpie się nogami */
  wisi?: {pion: number; szarpie: number}
}

const scratch = new Pose()
/** Uchwyty kierownicy w widoku z oczu, licząc od stóp */
const BAR = {up: 0.21, ahead: 0.42} as const
/** Końcówki, które mają własną bezwładność; nie wolno ich mieszać dwa razy */
const LOOSE = [B.TAIL1, B.TAIL2, B.TAIL3, B.EAR_L, B.EAR_R, B.CAPE1, B.CAPE2, B.SPIN, B.SPIN2]

/** Trzyma się czegoś na drezynie, więc rękami rządzi wóz */
const works = (d: Doing): boolean => !!d.seat && d.seat !== 'siedzi' && d.seat !== 'kieruje'
/** Dłonie leżą na drążku, wiośle, sterze albo na krawędzi mostu, więc nie jadą za kamerą, gdy głowa się rozgląda */
export const holds = (d: Doing): boolean => works(d) || d.wisi !== undefined || !!(d.deck?.left ?? d.deck?.right)
/** Czym wolno wtedy ruszać i w ile sekund ręka wraca na drążek */
const FREE = [B.HEAD, B.EYES, B.PUPILS, B.LIDS, B.BROW_L, B.BROW_R, B.MOUTH, B.GAPE, B.ARM_R, B.HAND_R, B.FINGERS_R]
const GRAB = 0.15

/** Jedna postać: pamięta, co robiła przed chwilą, więc przechodzi z ruchu w ruch bez szarpnięć */
export class Actor {
  figure: Figure
  readonly seed: number
  yaw = 0
  readonly #pose = new Pose()
  readonly #before = new Pose()
  #name = ''
  #blend = 1
  /** Sekundy od początku bieżącego ruchu i od narodzin */
  #t = 0
  #age: number
  #phase = 0
  #wheels = 0
  #once: Once | null = null
  #onceAt = 0
  #steer = 0
  #turning = 0
  #height = 0
  #rise = 0
  #tail = [0, 0, 0, 0, 0, 0]
  #flop = 0
  #cape = [0, 0]
  #hat = 0
  #spin = 0
  /** Położenie z ostatniego rysowania: do doczepiania i do cząsteczek */
  readonly place: Place = {x: 0, y: 0, z: 0, yaw: 0}
  /** Ile razy postać na ekranie jest mniejsza od rzeźby */
  #size = BODY
  /** Dźwięk i cząsteczki chcą wiedzieć, kiedy stopa dotyka ziemi */
  step = false
  /** Prawa łapa w świecie, z ostatniego rysowania */
  readonly hand: [number, number, number] = [0, 0, 0]
  #tug = 0

  constructor(look: Look, seed = 1) {
    this.figure = figureOf(look)
    this.seed = seed
    this.#age = (seed % 97) * 0.83
  }

  dress(look: Look): void {
    this.figure = figureOf(look)
  }

  get doing(): string {
    return this.#name
  }

  /** Czubek głowy, oczy i siedzenie w polach nad stopami */
  get top(): number {
    return this.figure.top * this.#size
  }

  get eye(): number {
    return this.figure.eye * this.#size
  }

  get seat(): number {
    return this.figure.seat * this.#size
  }

  // --- Jednorazowe ruchy ---

  #play(once: Once): void {
    this.#once = once
    this.#onceAt = 0
    this.#name = ''
  }

  gesture(kind: GestureId): void {
    this.#play({name: `gest-${kind}`, time: GESTURE_TIME[kind], breaks: true, draw: (p, t, a) => gesture(p, kind, t, a.figure, a.seed)})
  }

  shout(): void {
    this.#play({name: 'krzyk', time: 1.1, breaks: false, draw: (p, t) => shout(p, t)})
  }

  toss(): void {
    this.#play({name: 'rzut', time: 0.85, breaks: false, draw: (p, t) => toss(p, t / 0.85)})
  }

  hit(): void {
    this.#play({name: 'trafienie', time: 1.3, breaks: false, draw: (p, t) => hitBy(p, t)})
  }

  trick(kind: Trick): void {
    this.#play({name: `sztuczka-${kind}`, time: TRICK_TIME[kind], breaks: false, draw: (p, t, a) => trick(p, kind, t, a.figure)})
  }

  calm(): void {
    this.#once = null
  }

  /** Zajmuje miejsce na drezynie; `car` to macierz członu, a `road` droga, którą dostaje jego shader */
  board(d: Doing, place: Seating, car: Matrix4, road: number, v: number): void {
    board(d, this.figure, place, car, road, v, (d.scale ?? 1) * BODY)
  }

  // --- Klatka ---

  /** Ustawia czas animacji, żeby zdjęcia arkusza wychodziły zawsze tak samo */
  jump(age: number, phase = 0): void {
    this.#age = age
    this.#phase = phase
  }

  update(dt: number, d: Doing): void {
    this.#size = (d.scale ?? 1) * BODY
    const moving = d.speed > 0.08
    this.#age += dt
    this.#t += dt
    const {figure} = this
    const g = figure.gait

    // Obrót najkrótszą drogą, szybszy przy dużym odchyleniu
    if (d.yaw !== undefined) {
      const gap = ((((d.yaw - this.yaw) % TAU) + TAU * 1.5) % TAU) - PI
      // Kto trzyma się wahacza, ten skręca razem z wozem, bo ręce zostałyby w tyle
      const by = works(d) ? gap : gap * (1 - exp(-dt * (d.speed < 1 ? 7 : 13)))
      this.yaw += by
      this.#turning += (by / max(dt, 0.001) - this.#turning) * min(1, dt * 10)
    } else this.#turning *= exp(-dt * 8)
    this.#steer += (max(-1, min(1, this.#turning * 0.35)) - this.#steer) * min(1, dt * 9)

    const before = this.#phase
    if (moving) {
      const pace = d.swims ? 1.05 : d.run ? CADENCE.run : min(CADENCE.walk, 0.85 + d.speed * 1.2)
      this.#phase += dt * TAU * pace * g.pace
    }
    this.step = moving && Math.floor(this.#phase / PI) !== Math.floor(before / PI)
    this.#wheels += (dt * d.speed) / BODY

    // Wybór ruchu
    if (d.wisi) this.#once = null
    if (this.#once) {
      this.#onceAt += dt
      if (this.#onceAt >= this.#once.time || (this.#once.breaks && (moving || d.gear || d.seat))) this.#once = null
    }
    const once = this.#once
    const name = once
      ? once.name
      : d.wisi
        ? 'wisi'
        : d.gear
          ? `jazda-${d.gear}`
          : d.seat
            ? d.seat
            : d.swims
              ? moving
                ? 'plynie'
                : 'unosi'
              : moving
                ? d.run
                  ? 'biegnie'
                  : 'idzie'
                : d.activity
                  ? `robi-${d.activity}`
                  : d.wait
                    ? `czeka-${d.wait}`
                    : 'stoi'
    const pose = this.#pose
    if (name !== this.#name) {
      this.#before.copy(pose)
      for (const b of LOOSE) this.#before.turn(b, 0).size(b, 1)
      this.#name = name
      // Na drezynie łapie się drążka od razu, bo mieszanie póz odrywałoby od niego dłonie
      this.#blend = works(d) ? 1 : 0
      this.#t = 0
    }

    pose.reset(figure.rest)
    if (works(d)) this.#work(pose, d)
    else if (once) {
      once.draw(pose, this.#onceAt, this)
      if (d.swims) pose.shift(B.ROOT, 0, -figure.pivot[B.HEAD * 3 + 1]! * 100)
    } else if (d.wisi) zawis(pose, this.#t, this.seed, d.wisi.pion, d.wisi.szarpie)
    else if (d.swims) swim(pose, this.#phase, this.#age, figure, moving)
    else if (d.gear) ride(pose, d.gear, this.#age, this.#wheels / gearOf(d.gear).radius / CRANK, min(1, d.speed / 5), this.#steer, figure)
    else if (d.seat === 'kieruje') steer(pose, this.#age, this.seed, this.#steer)
    else if (d.seat) sit(pose, this.#age, this.seed)
    else if (moving) {
      if (d.run) run(pose, this.#phase, figure, 1)
      else walk(pose, this.#phase, g, min(1, 0.45 + d.speed * 0.25))
    } else if (d.activity) {
      this.#tug = d.activity === 'lowi' ? tugging(this.#t, d.water?.tug) : 0
      activity(pose, d.activity, this.#t, figure, this.seed, this.#tug)
    } else if (d.wait) wait(pose, d.wait, this.#age, this.seed, figure, d.track ?? 0)
    else idle(pose, this.#age, this.seed)
    if (d.carry) carry(pose, d.carry)

    if (this.#blend < 1) {
      this.#blend = min(1, this.#blend + dt / (moving ? 0.12 : 0.2))
      const k = this.#blend
      pose.from(this.#before, k * k * (3 - 2 * k))
    }
    // Po mieszaniu, bo dłoń ma leżeć na wiośle, a nie dopiero do niego lecieć
    if (d.deck && !once) aboard(pose, figure, d.deck, {x: d.x, y: d.y, z: d.z, yaw: this.yaw, scale: this.#size}, !!d.seat)
    this.#loose(dt, d)
  }

  /** Praca na drezynie: dłonie trzymają drewno także wtedy, gdy wóz stoi */
  #work(pose: Pose, d: Doing): void {
    const {figure, seed} = this
    const [road, calm, t] = [d.road ?? 0, max(0, 1 - (d.haul ?? 0) * 2), this.#age]
    if (d.seat === 'pompuje') pump(pose, figure, road, d.half ?? false, this.#size, calm, t, seed)
    else if (d.seat === 'pedaluje') pedalCar(pose, figure, road, this.#size, calm, t, seed)
    else mow(pose, figure, this.#size, calm, t, seed)
    const once = this.#once
    if (!once) return
    // Krzyczy i rzuca jedną ręką, a drugą dalej trzyma
    scratch.reset(figure.rest)
    once.draw(scratch, this.#onceAt, this)
    pose.take(scratch, FREE, min(1, this.#onceAt / GRAB, (once.time - this.#onceAt) / GRAB))
  }

  /** Ogon, uszy, czapka i peleryna reagują z opóźnieniem na to, co zrobiło ciało */
  #loose(dt: number, d: Doing): void {
    const {figure, seed} = this
    const pose = this.#pose
    const {v} = pose
    const t = this.#age
    const g = figure.gait
    const human = figure.species === 'czlowiek'
    if (human) drape(pose)
    const height = v[B.ROOT * CHANNELS + 4]! + d.y * 100
    const rise = dt > 0 ? (height - this.#height) / dt : 0
    // Skok wysokości przy wsiadaniu i na brzegu nie może wystrzelić czapki w kosmos
    this.#rise += (max(-90, min(90, rise)) - this.#rise) * min(1, dt * 22)
    this.#height = height
    const moving = d.speed > 0.08
    const happy = this.#once !== null && !this.#name.includes('placze') && !this.#name.includes('spi')

    // Ogon: każdy człon goni poprzedni, więc fala idzie do końca
    const beat = moving
      ? sin(this.#phase) * 0.3
      : happy
        ? sin(t * 12) * 0.5
        : sin(t * 1.7 + seed) * 0.24 + max(0, sin(t * 0.37 + seed) - 0.7) * sin(t * 9) * 0.9
    const wag = (beat - this.#turning * 0.05) * g.tail
    const lift = (d.run && moving ? 0.5 : moving ? 0.16 : 0) - this.#rise * 0.006 * g.tail
    const s = this.#tail
    for (let i = 0; i < 3; i++) {
      const k = 1 - exp(-dt * (15 - i * 4))
      s[i]! += ((i ? s[i - 1]! : wag) - s[i]!) * k
      s[i + 3]! += ((i ? s[i + 2]! : lift) - s[i + 3]!) * k
      if (human) pose.add(B.TAIL1 + i, s[i + 3]! * (i ? 0.7 : 0.9), 0, s[i]! * 0.4)
      else pose.add(B.TAIL1 + i, s[i + 3]! * (i ? 0.6 : 1), s[i]! * (i ? 1.25 : 1))
    }

    // Uszy kładą się w biegu i strzygą, gdy nic się nie dzieje
    this.#flop += (-(d.run && moving ? 0.5 : 0) - this.#rise * 0.008 - this.#flop) * (1 - exp(-dt * 16))
    const twitch = (side: number): number => {
      const slot = Math.floor(t * 0.7 + side)
      const u = t * 0.7 + side - slot
      return hash(slot, seed, side) % 3 === 0 && u < 0.22 ? sin((u / 0.22) * PI * 2) * 0.32 : 0
    }
    // U człowieka na tych kościach wiszą kitki, warkocze i klapy uszanki: w biegu lecą do tyłu
    if (human) pose.add(B.EAR_L, -this.#flop * 0.8, 0, -this.#flop * 0.4).add(B.EAR_R, -this.#flop * 0.8, 0, this.#flop * 0.4)
    else pose.add(B.EAR_L, this.#flop, 0, twitch(1)).add(B.EAR_R, this.#flop, 0, -twitch(2))

    // Mruganie, czasem podwójne
    const slot = Math.floor(t / 3.1)
    const u = t - slot * 3.1 - (hash(slot, seed) % 140) / 100
    const shut = (x: number): number => (x > 0 && x < 0.15 ? sin((x / 0.15) * PI) : 0)
    const lid = max(shut(u), hash(slot, seed, 2) % 4 === 0 ? shut(u - 0.24) : 0)
    if (lid > 0) v[B.EYES * CHANNELS + 7]! *= 1 - lid * 0.94

    // Peleryna i końce szalika
    if (figure.flaps === 'skrzydla') {
      const buzz = moving || happy ? 1 : max(0, sin(t * 0.8 + seed)) ** 3
      pose.size(B.CAPE1, 0.72 + sin(t * 70) * 0.3 * buzz, 1, 1).add(B.CAPE1, 0, 0, sin(t * 70) * 0.1 * buzz)
    } else if (figure.flaps) {
      const air = min(0.42, d.speed * 0.075) + max(0, -this.#rise * 0.004)
      const c = this.#cape
      c[0]! += (0.07 + air - c[0]!) * (1 - exp(-dt * 9))
      c[1]! += (c[0]! - c[1]!) * (1 - exp(-dt * 6))
      const wave = 0.04 + min(0.2, d.speed * 0.035)
      pose.add(B.CAPE1, c[0]! + sin(t * 6.5 + seed) * wave, -this.#turning * 0.03, sin(t * 4.1) * wave * 0.5)
      pose.add(B.CAPE2, c[1]! * 0.5 + sin(t * 6.5 + seed - 1.3) * wave * 2.4, 0, sin(t * 5.3) * wave)
    }

    // Czapka zostaje na ułamek chwili w powietrzu, gdy głowa już spada
    this.#hat += (max(0, min(1.6, -this.#rise * 0.018)) - this.#hat) * (1 - exp(-dt * 24))
    pose.shift(B.HAT, 0, this.#hat)
    const sway = -this.#turning * 0.05
    switch (figure.hatMove) {
      case 'smiglo':
        this.#spin += dt * (3 + d.speed * 6 + (happy ? 14 : 0))
        pose.turn(B.SPIN, 0, this.#spin, 0)
        break
      case 'rondo':
        this.#spin += dt * (1.5 + d.speed * 0.5)
        pose.turn(B.SPIN, 0, this.#spin, 0)
        break
      case 'kogut':
        this.#spin += dt * (moving || happy ? 9 : 4)
        pose.turn(B.SPIN, 0, this.#spin, 0)
        break
      case 'semafor': {
        // Ramię w górę i zielone, gdy idzie; poziomo i czerwone, gdy stoi
        const go = moving || happy
        this.#spin += ((go ? 1 : 0) - this.#spin) * (1 - exp(-dt * 9))
        pose.turn(B.SPIN, 0, 0, -this.#spin * 0.78).shift(B.SPIN2, 0, this.#spin > 0.5 ? 3.6 : 0)
        break
      }
      case 'piskle':
        pose
          .turn(B.SPIN, 0, sin(t * 0.9 + seed) * 0.9, sin(t * 7) * 0.05)
          .shift(B.SPIN, 0, (moving ? abs(sin(this.#phase)) : max(0, sin(t * 1.3 + seed))) * 1.6 - 0.6)
        break
      case 'majta':
        this.#spin += (this.#rise * -0.006 + sway - this.#spin) * (1 - exp(-dt * 13))
        pose.turn(B.SPIN, -this.#spin * 1.2 - (d.run && moving ? 0.3 : 0), 0, this.#spin + sin(t * 2.3 + seed) * 0.05)
    }
  }

  /** Rysuje postać razem z tym, na czym jedzie i co trzyma */
  draw(cast: Cast, d: Doing): void {
    const {figure, place} = this
    place.x = d.x
    place.y = d.y
    place.z = d.z
    place.yaw = this.yaw
    place.scale = this.#size
    place.pitch = d.pitch ?? 0
    // Na zakręcie pojazd i jadący kładą się razem
    place.roll = d.gear ? -this.#steer * (SEATS[d.gear].bank ?? 0.3) : (d.roll ?? 0)
    const model = d.lite ? figure.lite : figure.model
    const at = cast.put(model, d.ghost ?? false, d.plain ? figure.lite : model)
    if (d.trace) cast.trace(model, at)
    rig(cast.data, at, figure.pivot, this.#pose, place, d.far ?? false, figure.parents)
    if (d.gear === 'rolki' && !d.ghost) this.#skates(cast, at)
    else if (d.gear && !d.ghost) {
      const gear = gearOf(d.gear)
      put(cast, gear, place, gearTurns(d.gear, this.#wheels / gear.radius, this.#age, this.#steer, min(1, d.speed / 5)))
    }
    ;[this.hand[0], this.hand[1], this.hand[2]] = this.palm()
    if (d.ghost) return
    this.#hands(cast, d)
  }

  /** Rolki są przypięte do stóp, więc biorą ich macierze, przesunięte tylko o rozstaw nóg tej postaci */
  #skates(cast: Cast, body: number): void {
    const at = cast.put(gearOf('rolki').model)
    const {data} = cast
    for (const [i, bone] of [B.FOOT_L, B.FOOT_R].entries()) {
      const [from, to] = [body + bone * 12, at + (i + 1) * 12]
      const aside = this.figure.pivot[bone * 3]! - (i ? -SKATE : SKATE) / 100
      data.copyWithin(to, from, from + 12)
      for (let r = 0; r < 12; r += 4) data[to + r + 3]! += data[from + r]! * aside
    }
  }

  /** Miejsce w prawej łapie, w świecie */
  palm(): [number, number, number] {
    const {hold, pivot} = this.figure
    const h = B.HAND_R * 3
    return pointOn(B.HAND_R, -hold[0] - pivot[h]!, hold[1] - pivot[h + 1]!, hold[2] - pivot[h + 2]!)
  }

  #hands(cast: Cast, d: Doing): void {
    const {yaw, figure} = this
    const scale = this.#size
    const palm = (): Place => {
      const [x, y, z] = this.palm()
      return {x, y, z, yaw, scale}
    }
    if (d.carry === 'parasol')
      put(cast, umbrellas[this.seed % umbrellas.length]!(), {...palm(), pitch: 0.12, roll: -0.2 + sin(this.#age * 2) * 0.04})
    else if (d.carry === 'telefon') put(cast, phone(), {...palm(), pitch: 0.7})
    if (d.speed < 0.08 && !this.#once && !d.carry) {
      if (d.wait === 'telefon') put(cast, phone(), {...palm(), pitch: 0.7})
      else if (d.wait === 'kawa') put(cast, coffee(), {...palm(), pitch: -((this.#name && max(0, sin(this.#age))) ?? 0) * 0.1})
      else if (d.wait === 'gofr') put(cast, waffle(), {...palm(), pitch: 0.1})
      else if (d.wait === 'gazeta') {
        const [x, y, z] = pointOn(B.CHEST, 0, 0.055, figure.pivot[B.HAND_R * 3 + 2]! + 0.16)
        put(cast, paper(), {x, y, z, yaw: yaw + PI, pitch: 0.35, scale})
      }
      if (d.activity === 'lowi') this.#fishing(cast, palm(), d.water ?? null)
      else if (d.activity === 'zdjecie') {
        const {eye} = figure
        const [x, y, z] = pointOn(B.HEAD, 0, eye - figure.pivot[B.HEAD * 3 + 1]! - 0.006, 0.175)
        const u = (this.#t % FLASH_EVERY) / FLASH_EVERY
        put(cast, camera(), {x, y, z, yaw, pitch: 0.08, scale}, [{size: u < 0.045 ? 1 : 0}])
      }
    }
  }

  /** Czy właśnie błysnęła lampa aparatu */
  get flashing(): boolean {
    return this.#name === 'robi-zdjecie' && this.#t % FLASH_EVERY < FLASH_EVERY * 0.045
  }

  #fishing(cast: Cast, at: Place, water: Doing['water'] | null): void {
    const tug = this.#tug
    const size = this.#size
    const pitch = -0.62 - tug * 0.35
    const long = 0.46 * size
    const tip: Place = {
      x: at.x + sin(at.yaw) * cos(pitch) * long,
      y: at.y - sin(pitch) * long,
      z: at.z + cos(at.yaw) * cos(pitch) * long,
      yaw: at.yaw
    }
    // Spławik leży na wodzie przed postacią, a gdy bierze, z wody wyskakuje ryba
    const reach = 0.95
    const x = water ? water.x : at.x + sin(at.yaw) * reach
    const z = water ? water.z : at.z + cos(at.yaw) * reach
    const y = (water ? water.y : this.place.y - 0.17) + sin(this.#age * 2.2) * 0.008 - (tug > 0 ? 0.03 : 0)
    const far = Math.hypot(x - tip.x, y + 0.03 - tip.y, z - tip.z)
    // Żyłka to część wędki, więc jej kierunek liczymy względem wędziska
    const down = Math.atan2(Math.hypot(x - tip.x, z - tip.z), tip.y - y)
    put(cast, rod(), {...at, pitch}, [{x: -down - pitch, tall: far / 0.1 / size}])
    // Spławik i ryba są ciut większe, niż wypada, bo na nie się patrzy
    const scale = min(1, size * 1.3)
    put(cast, bobber(), {x, y, z, yaw: 0, roll: sin(this.#age * 1.7) * 0.2, pitch: tug * 0.6, scale})
    if (tug > 0.1) put(cast, fish(), {x, y: y + tug * 0.16, z, yaw: this.#age * 8, roll: sin(this.#age * 30) * 0.4, scale})
  }

  /** Same łapy przed kamerą w widoku z oczu, razem z tym, co trzymają */
  paws(cast: Cast, d: Doing): void {
    const {figure, place} = this
    const {x, y, z} = place
    const at = cast.put(figure.paws())
    if (d.gear && BARS[d.gear]) this.#steering(cast, at, d.gear, d.speed)
    else {
      if (works(d)) arms(scratch.reset(figure.rest), figure, d, this.#size)
      // Prawdziwe łapy wiszą poza kadrem, więc unosimy je bliżej oczu
      else if (!holds(d)) place.y += 0.1 * this.#size
      rig(cast.data, at, figure.pivot, works(d) ? scratch : this.#pose, place, false, figure.parents)
    }
    ;[this.hand[0], this.hand[1], this.hand[2]] = this.palm()
    // Aparat zasłoniłby cały świat
    if (d.activity !== 'zdjecie') this.#hands(cast, d)
    Object.assign(place, {x, y, z})
  }

  /**
   * Kierownica u dołu kadru. Prawdziwe barki są na wysokości oczu i zasłoniłyby drogę, więc pojazd wysuwa się w przód,
   * a łapy sięgają do uchwytów od spodu obrazu.
   */
  #steering(cast: Cast, at: number, gear: GearId, speed: number): void {
    const {figure, place, yaw} = this
    const {pivot, grip} = figure
    const size = this.#size
    const [s, c] = [sin(yaw), cos(yaw)]
    /** Chwyt obu łap w układzie postaci: w lewo, w górę, w przód */
    const grips = (): [number, number, number][] =>
      [B.HAND_L, B.HAND_R].map((hand, i) => {
        const h = hand * 3
        const [px, py, pz] = pointOn(hand, (i ? -grip[0] : grip[0]) - pivot[h]!, grip[1] - pivot[h + 1]!, grip[2] - pivot[h + 2]!)
        return [(px - place.x) * c - (pz - place.z) * s, py - place.y, (px - place.x) * s + (pz - place.z) * c]
      })
    rig(cast.data, at, pivot, this.#pose, place)
    const bars = grips()
    const up = BAR.up * size - (bars[0]![1] + bars[1]![1]) / 2
    const ahead = BAR.ahead * size - (bars[0]![2] + bars[1]![2]) / 2

    scratch.reset(0).arm(1, 1.9, 0, 0, 0, 0.3).arm(-1, 1.9, 0, 0, 0, 0.3)
    rig(cast.data, at, pivot, scratch, place)
    grips().forEach((now, i) => {
      const want = bars[i]!
      const k = 100 / size
      scratch.shift(i ? B.ARM_R : B.ARM_L, (want[0] - now[0]) * k, (want[1] - now[1]) * k, (want[2] - now[2]) * k)
    })
    place.y += up
    place.x += s * ahead
    place.z += c * ahead
    rig(cast.data, at, pivot, scratch, place)
    const model = gearOf(gear)
    put(cast, model, place, gearTurns(gear, this.#wheels / model.radius, this.#age, this.#steer, min(1, speed / 5)))
  }
  /** Kiedy śnieżka opuszcza łapę, w sekundach od początku zamachu */
  static readonly RELEASE = THROW_AT * 0.85

  /** Podgląd w arkuszu: dowolna poza bez zegara */
  freeze(draw: (p: Pose, f: Figure) => void): void {
    scratch.reset(this.figure.rest)
    draw(scratch, this.figure)
    this.#pose.copy(scratch)
  }
}

import {Matrix4, type Mesh, Quaternion, type Scene, type Sprite, Vector3} from 'three'
import {GOODS, type Vehicle} from '../../shared/catalog/types.ts'
import {vehicle} from '../../shared/catalog/vehicles.ts'
import {type Consist, consistOf, COUPLING, liftedOff} from '../../shared/consist.ts'
import type {Seating} from './chars/seating.ts'
import {DX, DY} from '../../shared/geo.ts'
import {tr} from '../../shared/i18n/tlumacz.ts'
import {type Pose, poseAt} from '../../shared/motion.ts'
import type {CarInfo, TrainInfo} from '../../shared/protocol.ts'
import {naPrzeciw} from '../../shared/przystanki.ts'
import {przegrodyNaCzlonie, przegrodyOf} from '../../shared/wagony.ts'
import {aboard, cargoOf, pelnoWCzlonie, sectionSeats, spread, towaryNaKolach} from '../../shared/zapelnienie.ts'
import {serverNow, ui} from '../state.ts'
import {type RailTrain, world} from '../world.ts'
import {maPalaki, type Palaki, podKolami, stanPalakow, swiatla, ustawPalaki, wBok, wLewo} from './autobusy.ts'
import {env} from './env.ts'
import {label, type LoadedGoods, setTrainLabel, sizeLabel, type TrainLoad} from './labels.ts'
import {type Lamp, lamps} from './lamps.ts'
import {type Berth, berth, berthAt} from './pobocze.ts'
import type {Puffs} from './puffs.ts'
import {naTablice} from './tablica.ts'
import {obnizenieW} from './torowisko.ts'
import {levelAt, RAIL_LEVEL} from './tracks.ts'
import {czolo, siodelko} from './sekrety/dach.ts'
import {type Baked, bake, type Mark} from './vehicles/bryla.ts'
import {Cabin, cabOf, seatEye, seatRoom} from './vehicles/cabs.ts'
import {Fleet, STATE} from './vehicles/fleet.ts'
import {podparcie, vehicleLoad, vehicleSection} from './vehicles/index.ts'
import {napis} from './vehicles/napis.ts'
import {Podrozni} from './vehicles/podrozni.ts'
import {LOOP} from './vehicles/wahacz.ts'
import {craneShift, hoisted, lying, type Lying} from './wrak.ts'

interface Section {
  type: Vehicle
  model: Slot
  /** Towar w każdej przegrodzie; wagon pod jeden towar ma tylko pierwszą */
  ladunki: (Ladunek | null)[]
  /** Cel kursu na wyświetlaczu tego członu; null = napis fabryczny */
  napis: Slot | null
  /** Odległość środka członu od czoła pociągu */
  behind: number
  length: number
  /** Dwa punkty, które trzymają się toru, licząc od środka członu do przodu */
  oparcie: readonly [number, number]
  /** Na siodle ciągnika: osie naczepy nie skręcają */
  naSiodle: boolean
  /** Który to człon, licząc od czoła, i jak leży po wykolejeniu */
  n: number
  lying: Lying
  /** 0, gdy dźwig już go zabrał */
  size: number
  x: number
  y: number
  z: number
  angle: number
  /** Pochylenie toru i kołysanie pudła */
  pitch: number
  roll: number
  /** Krzywizna łuku, po którym jedzie */
  curve: number
  /** Ile jest w nim miejsc, ilu ludzi wiezie i ilu już widać: wsiadają po kolei, a nie wszyscy naraz */
  room: number
  people: number
  crowd: number
  matrix: Matrix4
  state: Float32Array
  visible: boolean
  far: number
}

interface Ladunek {
  slot: Slot
  /** Jak pełny ma być (0-1) i jak pełny już wygląda: towar przybywa na oczach, a nie skokiem */
  pelno: number
  widac: number
}

interface Drawn {
  info: TrainInfo
  key: string
  consist: Consist
  sections: Section[]
  name: Sprite
  shown: boolean
  /** Ile dymu, pyłu i iskier uzbierało się od ostatniego kłębu */
  smoke: number
  dust: number
  spark: number
  /** Droga od zbudowania modelu: od niej zależy obrót kół */
  travel: number
  /** Prędkość z poprzedniej klatki, żeby poznać ruszanie i hamowanie */
  speed: number
  pull: number
  doors: number
  power: number
  jolt: number
  /** Od 0 (na szynach) do 1 (leży) */
  wreck: number
  /** Jak gorący jest wrak: iskrzy i dymi coraz słabiej */
  heat: number
  /** Drezynę bez załogi zdejmuje się z szyn: 0 na torze, 1 obok; i miejsce, w którym stanie */
  aside: number
  berth: Berth | null
  /** Od 1 do 0: radość z kompletu */
  joy: number
  palaki: Palaki
  brakes: boolean
  cargo: {amount: number; room: number}
  /** Dwa najważniejsze towary na tabliczkę */
  towary: readonly LoadedGoods[]
  /** Kiedy (performance.now) znowu sprawdzić, dokąd jedzie */
  celDo: number
}

/** Model budowany dopiero wtedy, gdy ktoś go zobaczy. Człon to kilka milisekund, a pociągów bywa sześćdziesiąt naraz. */
interface Slot {
  key: string
  baked: Baked | null
  build: () => Baked
}

const models = new Map<string, Slot>()
const loads = new Map<string, Slot>()
const napisy = new Map<string, Slot>()

const modelKey = (car: CarInfo): string => `${car.type}|${car.paint?.body ?? ''}|${car.paint?.accent ?? ''}`

function slot(store: Map<string, Slot>, key: string, build: () => Baked): Slot {
  let made = store.get(key)
  if (!made) store.set(key, (made = {key, baked: null, build}))
  return made
}

const modelOf = (car: CarInfo, i: number): Slot =>
  slot(models, `${modelKey(car)}|${i}`, () => bake(vehicleSection(vehicle(car.type), i, car.paint)))

/** Ładuje człon `i` wagonu. Siatka jest jedna na każde zapełnienie, a ile z niej widać, mówi shaderowi `widac`. */
function zaladuj(s: Section, car: CarInfo, i: number): void {
  const v = s.type
  const przegrody = przegrodyOf(car)
  for (const [n, k] of przegrodyNaCzlonie(v, i).entries()) {
    const {load, room} = przegrody[k] ?? {room: 0}
    const pelno = load && room ? pelnoWCzlonie(v, Math.min(1, load.amount / room), i) : 0
    const jest = s.ladunki[n]
    // Pusta zostaje z ostatnim towarem, aż ten zniknie z oczu
    if (!load || !pelno) {
      if (jest) jest.pelno = 0
      continue
    }
    const {goods} = load
    const what = slot(loads, `${car.type}|${i}|${goods}|${k}`, () => bake(vehicleLoad(v, goods, i, k)))
    if (jest?.slot === what) jest.pelno = pelno
    else s.ladunki[n] = {slot: what, pelno, widac: 0}
  }
}
/** Tyle całego ładunku przybywa albo ubywa w sekundę */
const LADUJE = 0.45

/** Tyle ms wyświetlacz trzyma napis, zanim sprawdzi, czy cel się zmienił */
const CO_ILE_CEL = 700

/** Tyle czasu na budowanie modeli w jednej klatce; jeden powstaje zawsze */
const BUILD_MS = 5

/** Ile różnych pojazdów trzymamy w pamięci karty, zanim zaczniemy oddawać te, których nikt nie widzi */
const KEEP = 140
const FORGET_MS = 45_000

export interface Spot extends Pose {
  z: number
}

/** Oczy w kabinie albo przy oknie. Kąty w radianach: pitch > 0 pod górę, roll jak w kamerze Three.js (> 0 przechyla głowę w lewo). */
export interface EyeSpot extends Spot {
  pitch: number
  roll: number
  /** O ile głowa sama pochyla się nad tym, co trzymają ręce */
  tilt?: number
}

/** Wysokość dachu pierwszego pojazdu; zanim powstanie jego model, starcza przybliżenie */
function tall(d: Drawn): number {
  let top = 0
  for (const s of d.sections) {
    if (s.type !== d.sections[0]!.type) break
    top = Math.max(top, s.model.baked?.top ?? 0)
  }
  return top ? Math.min(top, 1.1) : 0.7
}

const SMOKE = ['#2f2d33', '#4a4852', '#6f6b78'] as const
/** Wrak trafiający na hak idzie w górę o tyle */
const HOIST = 1.5
interface Rozmiar {
  front: number
  back: number
  half: number
}
const rozmiary = new Map<number, Rozmiar>()
function rozmiar(length: number): Rozmiar {
  let out = rozmiary.get(length)
  if (!out) rozmiary.set(length, (out = {front: length / 2, back: -length / 2, half: 0.13}))
  return out
}
/** Tyle pól przed wyjeżdżającym autobusem auta robią mu miejsce */
const WPUSC = 0.8
/** Dopóki nie wiadomo, co stoi przy torze, drezyna schodzi z niego prosto w prawo */
const HERE: Berth = {side: 1, along: 0}

const LEAVES = ['#d9822b', '#c2442a', '#e0a92e', '#8f4a24'] as const
const wild = (): number => (Math.random() - 0.5) * 0.24
const CARRIES = new Set(['wagon', 'zespol', 'tramwaj', 'autobus', 'trolejbus'])
/** Tylu ludzi na sekundę wchodzi do jednego członu */
const STEP_IN = 7
/** Tyle sekund trwa radość z kompletu */
const JOY = 2.6

export class Trains {
  readonly #scene: Scene
  readonly #puffs: Puffs
  readonly #drawn = new Map<number, Drawn>()
  /** Rysuje wszystkie pojazdy; `fleet.far` to odległość, od której znikają drobiazgi */
  readonly fleet: Fleet
  readonly folk: Podrozni
  /** Pociągi, w których przed chwilą zajęto ostatnie miejsce; opróżnia ją cechy/pasazerowie.ts */
  readonly filled: number[] = []
  /** Pociąg pod wskaźnikiem myszy */
  pointed: number | null = null
  readonly #lamps: Lamp[] = []
  #lit = 0
  #built = 0
  #frame = 0
  #time = 0
  readonly #spin = new Quaternion()
  readonly #at = new Vector3()
  readonly #size = new Vector3(1, 1, 1)
  readonly #point = new Vector3()
  readonly #plain = new Matrix4()
  // Widok z oczu
  #driving: number | null = null
  #throttle = 0
  #cabin: Cabin | null = null
  #sitting: {id: number; n: number; frame: number} | null = null
  #room: {key: string; mesh: Mesh} | null = null
  #cleaned = 0

  constructor(scene: Scene, puffs: Puffs) {
    this.#scene = scene
    this.#puffs = puffs
    this.fleet = new Fleet(scene)
    this.folk = new Podrozni(scene)
    world.on('train', info => this.#dress(info))
    world.on('train-gone', id => this.#remove(id))
  }

  #remove(id: number): void {
    const d = this.#drawn.get(id)
    if (!d) return
    this.#scene.remove(d.name)
    this.#drawn.delete(id)
  }

  #dress(info: TrainInfo): void {
    const old = this.#drawn.get(info.id)
    const key = info.cars.map(modelKey).join()
    if (old && old.key === key) {
      // Załadunek zmienia tylko ładunek, a pociąg jedzie dalej bez mrugnięcia
      let i = 0
      for (const car of info.cars) {
        for (let k = 0; k < vehicle(car.type).look.sections; k++) zaladuj(old.sections[i++]!, car, k)
      }
      old.info = info
      this.#board(old)
      return
    }
    const sections: Section[] = []
    let behind = 0
    info.cars.forEach((car, i) => {
      const type = vehicle(car.type)
      const {length} = type.look
      if (i) behind += COUPLING
      for (let k = 0; k < type.look.sections; k++) {
        sections.push({
          type,
          model: modelOf(car, k),
          ladunki: [],
          napis: null,
          behind: behind + length / 2,
          length,
          oparcie: podparcie(type, k),
          naSiodle: k === 1 && (type.look.extras?.includes('naczepa') ?? false),
          n: sections.length,
          lying: lying(info.id, sections.length, length),
          size: 1,
          x: 0,
          y: 0,
          z: 0,
          angle: 0,
          pitch: 0,
          roll: 0,
          curve: 0,
          room: 0,
          people: 0,
          crowd: 0,
          matrix: new Matrix4(),
          state: new Float32Array(STATE),
          visible: false,
          far: 0
        })
        const s = sections.at(-1)!
        zaladuj(s, car, k)
        // Przyjechał już załadowany
        for (const l of s.ladunki) if (l) l.widac = l.pelno
        behind += length
      }
    })
    const consist = consistOf(info.cars, info.layer)
    const name = old?.name ?? label(tr(info.name), 'tablica')
    if (!old) {
      name.visible = false
      this.#scene.add(name)
    }
    const fresh: Drawn = {
      info,
      key,
      consist,
      sections,
      name,
      shown: false,
      smoke: 0,
      dust: 0,
      spark: 0,
      travel: old?.travel ?? (info.id * 7.3) % 40,
      speed: 0,
      pull: 0,
      doors: old?.doors ?? 0,
      power: 1,
      jolt: 0,
      wreck: info.status === 'wykolejony' ? 1 : 0,
      heat: 0.3,
      aside: liftedOff(consist.lead, info.driver !== null, 0) ? 1 : 0,
      berth: null,
      joy: 0,
      palaki: old?.palaki ?? {bok: 0, dol: 0},
      brakes: false,
      cargo: {amount: 0, room: 0},
      towary: [],
      celDo: 0
    }
    sectionSeats(info.cars).forEach((n, i) => (sections[i]!.room = n))
    this.#drawn.set(info.id, fresh)
    this.#board(fresh)
    // Kto już jechał, zanim pociąg wjechał w kadr, nie wsiada od nowa
    for (const s of sections) s.crowd = s.people
  }

  /** Rozsadza ludzi po członach tak samo, jak liczy to panel pociągu */
  #board(d: Drawn): void {
    const {id, passengers, seats, cars} = d.info
    d.cargo = cargoOf(cars)
    d.towary = towaryNaKolach(cars)
      .slice(0, 2)
      .map(({goods, n, room}) => ({nazwa: tr(GOODS[goods].name), barwa: GOODS[goods].color, n: Math.round(n), room}))
    const before = d.sections.reduce((sum, s) => sum + s.people, 0)
    const now = aboard(passengers)
    spread(
      id,
      d.sections.map(s => s.room),
      now
    ).forEach((n, i) => (d.sections[i]!.people = n))
    if (seats > 1 && now >= seats && before < seats && before > 0) {
      d.joy = 1
      if (this.filled.length < 9) this.filled.push(id)
    }
  }

  /** Ile osób naprawdę widać teraz w pociągu; rośnie i maleje w tempie wsiadania */
  shownPeople(id: number): number {
    return Math.round(this.#drawn.get(id)?.sections.reduce((sum, s) => sum + s.crowd, 0) ?? 0)
  }

  /** Co pokazać na tabliczce; pociąg mieszany bez ludzi pokazuje ładunek */
  #carries(id: number, d: Drawn): TrainLoad | null {
    const n = this.shownPeople(id)
    const {towary} = d
    if (d.cargo.room > 0 && !n) return {n: Math.round(d.cargo.amount), room: d.cargo.room, cargo: true, towary}
    return d.info.seats > 0 ? {n, room: d.info.seats, cargo: false, towary} : null
  }

  consist(id: number): Consist | undefined {
    return this.#drawn.get(id)?.consist
  }

  /** Miejsce w pociągu oddalone od czoła o `behind` */
  spot(id: number, behind = 0): Spot | null {
    const t = world.moving.get(id)
    if (!t) return null
    const p = poseAt(t.motion, behind + t.lag)
    if (t.motion.szlak) return {...p, ...wBok(p), z: podKolami(p)}
    const low = this.#drawn.get(id)?.info.layer === 'tram' ? obnizenieW(p.x, p.y, p.angle) : 0
    return {...p, z: levelAt(p.x, p.y, p.angle) + low + RAIL_LEVEL}
  }

  /** Pierwszy człon dokładnie tak, jak go widać: załoga drezyny trzyma się jego części */
  car(id: number): {matrix: Matrix4; road: number; v: number} | null {
    const d = this.#drawn.get(id)
    return d ? {matrix: d.sections[0]!.matrix, road: d.travel, v: world.moving.get(id)?.motion.v ?? 0} : null
  }

  /** Środek dachu drugiego wozu, a gdy jest tylko jeden, to pierwszego: tam najwygodniej siedzieć */
  dach(id: number): {x: number; y: number; h: number; angle: number} | null {
    const d = this.#drawn.get(id)
    const s = d?.sections[Math.min(1, d.sections.length - 1)]
    if (!d || !s?.model.baked || !d.shown || d.wreck) return null
    const {x, h} = siodelko(s.model.baked.full, s.length)
    return {x: s.x + Math.cos(s.angle) * x, y: s.z + Math.sin(s.angle) * x, h: s.y + h, angle: s.angle}
  }

  /** Środek czoła pociągu na wysokości zderzenia i to, jak bardzo jest pochylone */
  nos(id: number): {x: number; y: number; h: number; angle: number; pochyl: number} | null {
    const s = this.#drawn.get(id)?.sections[0]
    if (!s?.model.baked) return null
    const {x, h, pochyl} = czolo(s.model.baked.full)
    return {x: s.x + Math.cos(s.angle) * x, y: s.z + Math.sin(s.angle) * x, h: s.y + h, angle: s.angle, pochyl}
  }

  /** Wszystkie człony tak, jak je widać: easter eggi doczepiają do nich uśmiech, pączki i tort */
  czlony(id: number): readonly Readonly<Section>[] {
    const d = this.#drawn.get(id)
    return d?.shown ? d.sections : []
  }

  roof(id: number): number {
    const d = this.#drawn.get(id)
    return d ? tall(d) : 0.7
  }

  /** Wraki czekające na dźwig, razem z miejscem każdego członu */
  *wrecks(): Generator<{id: number; until: number; sections: readonly Readonly<Section>[]}> {
    for (const [id, d] of this.#drawn) if (d.wreck > 0 && d.shown && d.info.until) yield {id, until: d.info.until, sections: d.sections}
  }

  /** Punkt członu w świecie */
  #world(s: Section, x: number, y: number, z: number): Vector3 {
    return this.#point.set(x, y, z).applyMatrix4(s.matrix)
  }

  #eyes(s: Section, x: number, y: number, z: number, turn = 0): EyeSpot {
    // Liczone od nowa, bo `matrix` pochodzi z poprzedniej klatki, a oczy nie mogą się spóźniać za kabiną
    const p = this.#world(s, x, y, z)
    return {x: p.x, y: p.z, z: p.y, angle: s.angle + turn, pitch: s.pitch, roll: -s.roll}
  }

  /** Oczy maszynisty; `y` w górę nazywa się tu `z`, jak w `Spot` */
  cab(id: number, place: Seating | null = null): EyeSpot | null {
    const d = this.#drawn.get(id)
    const t = world.moving.get(id)
    if (!d || !t) return null
    const s = d.sections[0]!
    this.#place(d, t, s, performance.now())
    const {eye, tilt} = cabOf(s.type)
    const deck = place?.deck
    if (!deck) return {...this.#eyes(s, ...eye), tilt}
    // Kto na drezynie nie prowadzi, ten patrzy ze swojego miejsca, a nie zza czyjejś głowy
    if (place.how === 'siedzi') return this.#eyes(s, deck.x, deck.y + 0.3, deck.z, deck.turn)
    return {...this.#eyes(s, deck.turn ? -eye[0] : eye[0], eye[1], deck.z, deck.turn), tilt}
  }

  /** Miejsce pasażera przy oknie; `n` rozsadza ludzi po wagonach i po obu stronach */
  seat(id: number, n: number, own: Seating | null = null): EyeSpot | null {
    const d = this.#drawn.get(id)
    const t = world.moving.get(id)
    if (!d || !t) return null
    const place = this.#seatOf(d, n)
    if (!place) return this.cab(id, own)
    this.#sitting = {id, n, frame: this.#frame}
    const {s, side} = place
    this.#place(d, t, s, performance.now())
    const eye = seatEye(s.type, side)
    return this.#eyes(s, eye[0], eye[1], eye[2], side * 0.95)
  }

  #seatOf(d: Drawn, n: number): {s: Section; side: 1 | -1} | null {
    const open = d.sections.filter(
      s => CARRIES.has(s.type.class) && s.type.look.body !== 'drezyna' && s.type.look.body !== 'tramwaj-linowy'
    )
    // W pierwszym członie z przodu siedzi maszynista, więc jeśli jest wybór, pasażer siada dalej
    const pick = open.length > 1 && open[0] === d.sections[0] ? open.slice(1) : open
    const s = pick[Math.abs(n) % Math.max(1, pick.length)]
    return s ? {s, side: (Math.abs(n) >> 3) % 2 ? -1 : 1} : null
  }

  /** Wołane co klatkę, gdy patrzymy oczami maszynisty; `throttle` od -1 (hamulec) do 1 */
  showCab(id: number | null, throttle: number): void {
    this.#driving = id
    this.#throttle = throttle
  }

  /** Człony autobusów na jezdni i miejsce, na które zaraz wyjedzie ten z zatoki: omija je ruch uliczny i odbijają się od nich auta graczy */
  naJezdni(x: number, y: number, reach: number, add: (...a: [number, number, number, number, number, Rozmiar, boolean]) => void): void {
    for (const [id, d] of this.#drawn) {
      if (d.info.layer !== 'bus' || !d.shown || Math.hypot(d.sections[0]!.x - x, d.sections[0]!.z - y) > reach) continue
      const {motion, lag} = world.moving.get(id)!
      const stoi = motion.v < 0.05 && (d.info.status === 'stacja' || d.info.driver === null)
      for (const s of d.sections) {
        // Autobus na szczudłach przepuszcza auta pod sobą
        if (s.type.look.body === 'szczudla') continue
        const {z = 0} = poseAt(motion, s.behind + lag)
        add(s.x, s.z, z, s.angle, motion.v, rozmiar(s.length), stoi)
      }
      if (!wLewo(motion)) continue
      const p = poseAt(motion, lag - WPUSC)
      add(p.x, p.y, p.z ?? 0, p.angle, motion.v, rozmiar(0.5), false)
    }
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
      if (!d.shown) continue
      const far = Math.min(...d.sections.map(s => Math.max(0, Math.hypot(s.x - x, s.z - y) - s.length / 2)))
      if (far <= reach) out.push({id, far})
    }
    return out.sort((a, b) => a.far - b.far).map(o => o.id)
  }

  update(dt: number, focusX: number, focusY: number, grow: number, riding: number | null): void {
    this.folk.grow = 1 + Math.max(0, Math.min(0.3, (grow - 0.8) * 0.28))
    const now = performance.now()
    this.#frame++
    this.#lit = 0
    this.#built = 0
    this.#time = serverNow()
    this.fleet.begin()
    this.folk.begin()
    for (const [id, d] of this.#drawn) {
      const t = world.moving.get(id)
      d.shown = t !== undefined
      if (!t) continue
      for (const s of d.sections) this.#place(d, t, s, now)
    }
    const inside = this.#interior(dt)
    for (const [id, d] of this.#drawn) {
      const t = world.moving.get(id)
      if (!t) {
        d.name.visible = false
        continue
      }
      this.#live(id, d, t, dt)
      const head = d.sections[0]!
      const far = Math.hypot(head.x - focusX, head.z - focusY)
      if (d.celDo < now) this.#kierunek(d, now)
      for (const [i, s] of d.sections.entries()) {
        s.visible = s.size > 0.02 && this.fleet.sees(s.x, s.y + 0.4, s.z, s.length / 2 + 1.2)
        s.far = this.fleet.distance(s.x, s.y + 0.4, s.z)
        if (s.visible) this.#draw(d, s, i, inside)
      }
      // Wskazany pojazd mówi wszystko, choćby stał daleko: właśnie po to ktoś na niego najechał
      const named = (far < 13 || id === this.pointed) && id !== riding
      const mine = id === riding || d.info.owner === ui.me?.id
      // Swoje widać zawsze, cudze z bliska albo pod myszą, więc na ruchliwej stacji nie robi się gęsto
      const load = named || (mine && far < 70) || id === this.pointed ? this.#carries(id, d) : null
      d.name.visible = (named || load !== null) && head.size > 0.5 && !(id === riding && ui.eyes)
      if (d.name.visible) {
        setTrainLabel(d.name, named ? tr(d.info.name) : '', load, named && d.info.owner !== ui.me?.id ? d.info.ownerName : '')
        sizeLabel(d.name, grow)
        // Z dachu pierwszego wozu wystaje własna postać z imieniem, więc tabliczka ustępuje jej miejsca
        d.name.position.set(head.x, head.y + tall(d) + (id === riding ? 1.3 : 0.45) * grow, head.z)
      }
      if (far < 45) {
        this.#breathe(d, t, dt)
        this.#stir(d, t, dt)
      }
      if (env.night.value > 0.02 && far < 60) this.#shine(d)
      d.speed = t.motion.v
    }
    this.fleet.end()
    this.folk.end()
    if (now - this.#cleaned > 5000) this.#clean(now)
  }

  /** Człon stoi na dwóch wózkach, więc na łuku ścina zakręt jak prawdziwy wagon */
  #place(d: Drawn, t: RailTrain, s: Section, now: number): void {
    const [przod, tyl] = s.oparcie
    const a = poseAt(t.motion, s.behind - przod + t.lag)
    const b = poseAt(t.motion, s.behind - tyl + t.lag)
    const tram = d.info.layer === 'tram'
    const bus = d.info.layer === 'bus'
    const ha = bus ? podKolami(a) : levelAt(a.x, a.y, a.angle) + (tram ? obnizenieW(a.x, a.y, a.angle) : 0)
    const hb = bus ? podKolami(b) : levelAt(b.x, b.y, b.angle) + (tram ? obnizenieW(b.x, b.y, b.angle) : 0)
    const dx = a.x - b.x
    const dz = a.y - b.y
    const flat = Math.hypot(dx, dz)
    // Środek członu między podporami; u naczepy bliżej jej kół niż siodła
    const srodek = -tyl / (przod - tyl)
    s.x = b.x + (a.x - b.x) * srodek
    s.z = b.y + (a.y - b.y) * srodek
    s.y = hb + (ha - hb) * srodek + (bus ? 0 : RAIL_LEVEL)
    s.angle = flat > 0.01 ? Math.atan2(dz, dx) : a.angle
    if (bus) {
      const {x, y} = wBok({x: s.x, y: s.z, angle: s.angle})
      s.x = x
      s.z = y
    }
    s.pitch = flat > 0.01 ? Math.atan2(ha - hb, flat) : 0
    let bend = (a.angle - b.angle) % (Math.PI * 2)
    if (bend > Math.PI) bend -= Math.PI * 2
    else if (bend < -Math.PI) bend += Math.PI * 2
    s.curve = s.naSiodle ? 0 : bend / (przod - tyl)
    const v = Math.min(1, t.motion.v / 5)
    // Leciutkie bujanie w biegu i wychylenie na zewnątrz łuku
    s.roll = Math.sin(now / 170 + s.behind * 2.2) * v * 0.018 - Math.max(-0.05, Math.min(0.05, s.curve * v * 0.09))
    const bob = Math.abs(Math.sin(now / 95 + s.behind * 3.1)) * v * 0.0035
    s.size = 1
    if (d.wreck > 0) this.#fall(d, s)
    else if (d.aside > 0.01) {
      d.berth ??= berth(s.x, s.z, s.angle, s.type.look.length / 2)
      const [along, off] = berthAt(d.berth ?? HERE, d.aside)
      const [c, q] = [Math.cos(s.angle), Math.sin(s.angle)]
      s.x += c * along - q * off
      s.z += q * along + c * off
      s.y += (world.ground(s.x, s.z) + 0.02 - s.y) * d.aside + Math.sin(d.aside * Math.PI) * 0.18
    }
    // Kolejność YZX: najpierw obrót wokół osi pojazdu, potem spadek toru, na końcu kierunek
    const [cy, sy] = [Math.cos(-s.angle / 2), Math.sin(-s.angle / 2)]
    const [cz, sz] = [Math.cos(s.pitch / 2), Math.sin(s.pitch / 2)]
    const [cx, sx] = [Math.cos(s.roll / 2), Math.sin(s.roll / 2)]
    this.#spin.set(sx * cy * cz + cx * sy * sz, cx * sy * cz + sx * cy * sz, cx * cy * sz - sx * sy * cz, cx * cy * cz - sx * sy * sz)
    this.#at.set(s.x, s.y + bob, s.z)
    this.#size.setScalar(s.size)
    s.matrix.compose(this.#at, this.#spin, this.#size)
  }

  /** Człon wyleciał z szyn: leży ukosem albo na boku, a na końcu wisi na haku dźwigu */
  #fall(d: Drawn, s: Section): void {
    const {along, yaw, roll, pitch} = s.lying
    // Na wiadukcie wszystko zostaje między barierkami. Czoło odrzucone tak daleko jak na ziemi wisiałoby w powietrzu obok przęsła.
    const nad = world.wiadukty.poziom(null, s.x, s.z, s.angle) !== null
    const side = s.lying.side * (nad ? 0.3 : 1)
    const w = 1 - (1 - d.wreck) ** 3
    const shift = d.info.until ? craneShift(d.info.until - this.#time, d.sections.length) : null
    const {up, size} = hoisted(shift, s.n)
    const [c, q] = [Math.cos(s.angle), Math.sin(s.angle)]
    s.x += (c * along - q * side) * w
    s.z += (q * along + c * side) * w
    // W tunelu grunt obok toru to wnętrze góry, więc tam wagon zostaje na podsypce
    const ground = world.ground(s.x, s.z)
    if (!nad && Math.abs(ground - s.y) < 0.6) s.y += (ground + 0.03 - s.y) * w * Math.min(1, Math.abs(side) / 0.3)
    s.angle += yaw * w * (1 - up * 0.6) * (nad ? 0.4 : 1)
    s.roll = roll * w * (1 - up)
    s.pitch += pitch * w * (1 - up)
    // Leżący na boku opiera się o ziemię burtą, a nie środkiem; lecąc, podskakuje
    s.y += 0.2 * Math.abs(Math.sin(s.roll)) + Math.sin(d.wreck * Math.PI) * 0.3 * Math.abs(yaw) + up * HOIST
    if (up > 0) s.angle += Math.sin(this.#time / 420) * 0.09 * up
    s.size = size
  }

  /** Drzwi, prąd, wstrząsy i droga kół */
  #live(id: number, d: Drawn, t: RailTrain, dt: number): void {
    const {v} = t.motion
    const {status} = d.info
    if (status !== 'wykolejony') d.wreck = 0
    else if (d.wreck < 1) {
      if (!d.wreck) d.heat = 1
      d.wreck = Math.min(1, d.wreck + dt * 1.5)
    }
    d.heat *= Math.exp(-dt / 14)
    // Z wiaduktu nie ma dokąd zdjąć drezyny
    const nad = world.wiadukty.poziom(d.info.layer, d.sections[0]!.x, d.sections[0]!.z, d.sections[0]!.angle) !== null
    const aside = !nad && liftedOff(d.consist.lead, d.info.driver !== null, v) ? 1 : 0
    if (!aside && d.aside < 0.02) {
      d.aside = 0
      d.berth = null
    } else d.aside += Math.max(-dt * 1.4, Math.min(dt * 1.4, aside - d.aside))
    const gain = dt > 0 ? (v - d.speed) / dt : 0
    d.travel = (d.travel + v * dt) % LOOP
    d.pull += ((gain > 0.05 ? 1 : 0) - d.pull) * Math.min(1, dt * 4)
    if (gain < -0.4) d.brakes = true
    else if (gain > -0.05) d.brakes = false
    if (d.consist.lead.class === 'trolejbus') this.#palaki(d, dt)
    d.doors += ((status === 'stacja' && v < 0.05 ? 1 : 0) - d.doors) * Math.min(1, dt * 3.2)
    if (d.doors < 0.004) d.doors = 0
    const dead = status === 'brak-pradu' || status === 'wykolejony'
    // Bez prądu światło jeszcze przez chwilę próbuje
    const flicker = Math.sin(env.time.value * 23 + id) * Math.sin(env.time.value * 7.1) > 0.55 ? 0.55 : 0.06
    const wish = dead ? flicker : d.info.driver || v > 0 ? 1 : 0.3
    d.power += (wish - d.power) * Math.min(1, dt * (dead ? 14 : 4))
    for (const s of d.sections) {
      const gap = s.people - s.crowd
      s.crowd = Math.abs(gap) < 0.01 ? s.people : s.crowd + Math.max(-dt * STEP_IN, Math.min(dt * STEP_IN, gap))
      for (const [k, l] of s.ladunki.entries()) {
        if (!l) continue
        l.widac += Math.max(-dt * LADUJE, Math.min(dt * LADUJE, l.pelno - l.widac))
        if (l.widac < 0.001 && !l.pelno) s.ladunki[k] = null
      }
    }
    d.joy = Math.max(0, d.joy - dt / JOY)
    d.jolt += ((status === 'zderzenie' || (d.wreck > 0 && d.wreck < 1) ? 1 : 0) - d.jolt) * Math.min(1, dt * 5)
  }

  /** Zmienia napis na wyświetlaczach. Człony bez modelu poczekają, aż będzie wiadomo, gdzie mają tabliczki. */
  #kierunek(d: Drawn, now: number): void {
    d.celDo = now + CO_ILE_CEL
    const cel = naTablice(d.info)
    for (const s of d.sections) {
      const {baked, key} = s.model
      if (!baked) d.celDo = now + 60
      s.napis = cel && baked?.tabliczki.length ? slot(napisy, `${key}|${cel.linia}|${cel.cel}`, () => napis(baked.tabliczki, cel)) : null
    }
  }

  #draw(d: Drawn, s: Section, i: number, inside: Section | null): void {
    const last = d.sections.length - 1
    const awake = (d.info.driver !== null || d.speed > 0) && !d.wreck
    const lamp = awake && d.info.status !== 'brak-pradu'
    const {state} = s
    state[0] = d.travel
    state[1] = (i === 0 && lamp ? 1 : 0) + (i === last && lamp ? 8 : 0) + 16 * (d.info.id % 97)
    state[2] = inside === s ? 1 : 0
    state[3] = i === 0 && awake && inside !== s ? 2 : 0
    state[4] = d.wreck * (i < 2 ? 0.8 : 0.35)
    state[5] = d.doors > 0 ? d.doors * this.#platform(d, s) : 0
    state[6] = d.power
    state[7] = d.jolt + (d.info.cars.length && d.speed < 0.05 && awake && d.consist.lead.traction === 'spalinowy' && i === 0 ? 0.12 : 0)
    state[8] = s.curve
    state[9] = (s.length * 0.31) ** 2
    if (d.info.layer === 'bus') this.#ulica(d, s, awake)
    if (inside === s && !cabOf(s.type).self) return
    this.#show(s.model, s, s.napis)
    const maszynista = state[3]!
    for (const l of s.ladunki) {
      if (!l) continue
      state[3] = l.widac
      this.#show(l.slot, s)
    }
    state[3] = maszynista
    if (s.crowd > 0 && s.model.baked && inside !== s) {
      const [x, z] = this.fleet.from(s.x, s.z)
      this.folk.put(
        {
          matrix: s.matrix,
          seats: s.model.baked.seats,
          people: s.crowd,
          seed: d.info.id * 37 + i,
          press: s.people >= s.room ? 1 : 0,
          cheer: Math.min(1, d.joy * 1.6),
          power: d.power,
          away: s.far
        },
        z * Math.cos(s.angle) - x * Math.sin(s.angle) >= 0 ? 1 : -1
      )
    }
  }

  /** Pałąki łapią drut nad swoim końcem, a gdy go nie ma, kładą się na dach */
  #palaki(d: Drawn, dt: number): void {
    for (const s of d.sections) {
      if (!s.visible || !maPalaki(s.type.look)) continue
      const mark = s.model.baked?.marks.find(m => m.kind === 'drut')
      if (!mark) continue
      const p = this.#world(s, mark.at[0], 0, 0)
      ustawPalaki(
        d.palaki,
        {x: p.x, y: p.z, z: world.spis.na(Math.floor(p.x), Math.floor(p.z)).length ? s.y : 0},
        s.angle,
        d.info.status !== 'brak-pradu',
        dt
      )
      return
    }
  }

  /** Światła i pałąki autobusu. Drzwi ma zawsze z prawej, choćby wiata stała po drugiej stronie ulicy. */
  #ulica(d: Drawn, s: Section, awake: boolean): void {
    const t = world.moving.get(d.info.id)
    if (!t?.motion.szlak) return
    const {state} = s
    state[5] = d.doors
    state[10] = awake ? swiatla(t.motion, d.brakes, d.info.status === 'stacja') : 0
    state[11] = stanPalakow(d.palaki)
  }

  /** Gotowy model albo null, gdy w tej klatce nie ma już czasu go zbudować */
  #ready(what: Slot): Baked | null {
    if (what.baked || this.#built > BUILD_MS) return what.baked
    const start = performance.now()
    what.baked = what.build()
    this.#built += performance.now() - start
    return what.baked
  }

  #show(what: Slot, s: Section, napis: Slot | null = null): void {
    const model = this.#ready(what)
    if (model) this.fleet.put(model, s.matrix, s.state, s.far, napis && this.#ready(napis))
  }

  /** Po której burcie jest peron: 1 prawa, -1 lewa */
  #platform(d: Drawn, s: Section): number {
    let best = Infinity
    let side = 1
    for (const p of world.stations.values()) {
      if (p.layer !== d.info.layer || Math.abs(p.x - s.x) > 14 || Math.abs(p.y - s.z) > 14) continue
      const right = -Math.sin(s.angle) * DX[p.side] + Math.cos(s.angle) * DY[p.side] >= 0 ? 1 : -1
      const twin = naPrzeciw(world, p)
      // Liczy się tor, a nie odległość wzdłuż niego: pod długim peronem ostatni wagon stoi daleko od środka
      for (const [at, there] of twin
        ? ([
            [p, right],
            [twin, -right]
          ] as const)
        : ([[p, right]] as const)) {
        const [dx, dy] = [at.x + 0.5 - s.x, at.y + 0.5 - s.z]
        const far = Math.hypot(dx, dy) * 0.1 + Math.abs(dx * DX[p.side] + dy * DY[p.side])
        if (far >= best) continue
        best = far
        side = there
      }
    }
    return side
  }

  #lamp(x: number, z: number, r: number, color: string, power: number, angle?: number, cone?: number): void {
    const l = (this.#lamps[this.#lit] ??= {x: 0, z: 0, r: 1, color: '#fff', power: 1})
    this.#lit++
    l.x = x
    l.z = z
    l.r = r
    l.color = color
    l.power = power
    if (angle === undefined) {
      delete l.angle
      delete l.cone
    } else {
      l.angle = angle
      l.cone = cone ?? 0.4
    }
    lamps.flash(l)
  }

  /** Nocą: snop reflektora na torze i ciepłe plamy pod oknami */
  #shine(d: Drawn): void {
    const head = d.sections[0]!
    const awake = (d.info.driver !== null || d.speed > 0) && d.info.status !== 'brak-pradu' && !d.wreck
    if (awake) {
      const [c, q] = [Math.cos(head.angle), Math.sin(head.angle)]
      const reach = head.length / 2
      this.#lamp(head.x + c * (reach - 0.1), head.z + q * (reach - 0.1), d.info.layer === 'bus' ? 5 : 8.5, '#ffe7b0', 2.4, head.angle, 0.36)
      this.#lamp(head.x + c * (reach + 0.35), head.z + q * (reach + 0.35), 0.9, '#ffe7b0', 0.9)
      const tail = d.sections.at(-1)!
      this.#lamp(
        tail.x - Math.cos(tail.angle) * (tail.length / 2 + 0.2),
        tail.z - Math.sin(tail.angle) * (tail.length / 2 + 0.2),
        0.7,
        '#ff3a28',
        0.7
      )
    }
    for (const s of d.sections) {
      if (!s.visible || s.far > 60 || !CARRIES.has(s.type.class)) continue
      const [c, q] = [Math.cos(s.angle), Math.sin(s.angle)]
      for (const side of [1, -1]) this.#lamp(s.x - q * side * 0.52, s.z + c * side * 0.52, s.length * 0.62, '#ffb866', 0.55 * d.power)
    }
  }

  #each(s: Section, kind: Mark['kind'], run: (x: number, y: number, z: number, i: number) => void): void {
    let i = 0
    for (const m of s.model.baked?.marks ?? []) {
      if (m.kind !== kind) continue
      const p = this.#world(s, m.at[0], m.at[1], m.at[2])
      run(p.x, p.y, p.z, i++)
    }
  }

  /** Dym z komina, spaliny, para z cylindrów i kuchnia WARS-u */
  #breathe(d: Drawn, t: RailTrain, dt: number): void {
    if (d.wreck) {
      this.#smoulder(d, dt)
      return
    }
    const {lead} = d.consist
    const head = d.sections[0]!
    const {v} = t.motion
    const moving = v > 0.1
    const [c, q] = [Math.cos(head.angle), Math.sin(head.angle)]
    const asleep = d.info.driver === null && !moving
    const steam = lead.traction === 'para'
    const diesel = lead.traction === 'spalinowy'
    const rate = steam ? (moving ? 2.6 + v * 2.3 : asleep ? 0.35 : 0.9) : diesel ? (d.pull > 0.3 ? 8 : moving ? 1.6 : asleep ? 0 : 0.9) : 0
    d.smoke += dt * rate
    if (d.smoke >= 1) {
      d.smoke %= 1
      if (steam) {
        // Każdy sapnięciem: przy ruszaniu czarno i grubo, w biegu biało i szybko
        this.#each(head, 'komin', (x, y, z) => {
          const dark = d.pull > 0.35
          // Jedno sapnięcie to kępa kilku brył różnej wielkości, bo pojedyncze kule układały się w korale
          const lumps = asleep ? 1 : 3
          for (let i = 0; i < lumps; i++) {
            const k = i ? 0.45 + Math.random() * 0.35 : 1
            const shade = Math.random()
            this.#puffs.add(x + (i ? wild() * 0.6 : 0), y + (i ? Math.random() * 0.1 : 0), z + (i ? wild() * 0.6 : 0), {
              color: asleep
                ? '#e9e7ee'
                : dark
                  ? shade < 0.5
                    ? '#6f6b78'
                    : '#8b8794'
                  : shade < 0.3
                    ? '#d3d0da'
                    : shade < 0.6
                      ? '#e6e3ea'
                      : '#f7f5f8',
              size: asleep ? 0.09 : (0.17 + d.pull * 0.05) * k,
              grow: asleep ? 2.6 : 2.9 + Math.random() * 1.3,
              life: asleep ? 1.6 : 1.9 + Math.random() * 1.2,
              vx: c * v * 0.35 + wild() * (i ? 1.6 : 0.8),
              vz: q * v * 0.35 + wild() * (i ? 1.6 : 0.8),
              vy: asleep ? 0.45 : 1.25 + d.pull * 0.5 + Math.random() * 0.35
            })
          }
          const spooky = lead.id === 'widmo'
          if (spooky || (env.night.value > 0.4 && d.pull > 0.2))
            for (let i = 0; i < 3; i++)
              this.#puffs.add(x, y, z, {
                kind: 'iskra',
                color: spooky ? '#7dffd2' : i % 2 ? '#ff8a2a' : '#ffc45a',
                size: 0.1,
                life: 0.7 + Math.random() * 0.5,
                vx: c * v * 0.4 + wild() * 3,
                vz: q * v * 0.4 + wild() * 3,
                vy: 1.6 + Math.random(),
                fall: 1.6
              })
        })
        // Para bucha spod cylindrów na przemian, najmocniej przy ruszaniu
        if (moving && (d.pull > 0.15 || Math.random() < 0.25)) {
          const now = Math.random() < 0.5 ? 0 : 1
          this.#each(head, 'cylinder', (x, y, z, i) => {
            if (i % 2 !== now) return
            const side = i % 2 ? -1 : 1
            for (let k = 0; k < 2; k++)
              this.#puffs.add(x, y, z, {
                color: '#ffffff',
                size: 0.07,
                grow: 3.4,
                life: 0.75 + Math.random() * 0.3,
                vx: -q * side * (0.9 + k * 0.3) + c * v * 0.5,
                vz: c * side * (0.9 + k * 0.3) + q * v * 0.5,
                vy: 0.12 + k * 0.15
              })
          })
        }
      } else if (d.info.layer === 'bus')
        // Rura jest z tyłu przy ziemi, a kłąb jak z lokomotywy zasłoniłby pół autobusu
        this.#each(d.sections.at(-1)!, 'spaliny', (x, y, z) =>
          this.#puffs.add(x, y, z, {
            color: d.pull > 0.3 ? '#a3a0aa' : '#c9c7cf',
            size: d.pull > 0.3 ? 0.045 : 0.03,
            grow: 2.4,
            life: 0.7,
            vx: c * v * 0.2 + wild() * 0.4,
            vz: q * v * 0.2 + wild() * 0.4,
            vy: 0.3
          })
        )
      else
        this.#each(head, 'spaliny', (x, y, z) =>
          this.#puffs.add(x, y, z, {
            color: d.pull > 0.3 ? '#55525c' : '#8d8a94',
            size: d.pull > 0.3 ? 0.08 : 0.055,
            grow: 3,
            life: 1.1,
            vx: c * v * 0.3 + wild(),
            vz: q * v * 0.3 + wild(),
            vy: 0.75
          })
        )
    }
    if (Math.random() < dt * 1.1)
      for (const s of d.sections)
        if (s.visible && s.far < 32)
          this.#each(s, 'kuchnia', (x, y, z) => this.#puffs.add(x, y, z, {color: '#e9e7ee', size: 0.055, grow: 2.8, life: 1.5, vy: 0.4}))
    if (d.info.status === 'zderzenie' && Math.random() < dt * 7)
      this.#puffs.add(head.x + c * head.length * 0.4, head.y + 0.35, head.z + q * head.length * 0.4, {
        color: Math.random() < 0.5 ? '#4a4852' : '#8b8794',
        size: 0.13,
        grow: 3,
        life: 1.6,
        vy: 0.9
      })
  }

  /** Wrak: czarny dym z czoła, a zaraz po kraksie jeszcze iskry */
  #smoulder(d: Drawn, dt: number): void {
    d.smoke += dt * (1.5 + d.heat * 9)
    while (d.smoke >= 1) {
      d.smoke -= 1
      const s = d.sections[Math.random() < 0.7 ? 0 : Math.min(1, d.sections.length - 1)]!
      if (!s.visible || s.size < 1) continue
      const p = this.#world(s, (Math.random() - 0.2) * s.length * 0.8, 0.4, wild())
      this.#puffs.add(p.x, p.y, p.z, {
        color: SMOKE[Math.floor(Math.random() * SMOKE.length)]!,
        size: 0.12 + d.heat * 0.12,
        grow: 3.4 + Math.random() * 1.4,
        life: 1.8 + d.heat * 1.6,
        vx: wild() * 2,
        vz: wild() * 2,
        vy: 0.9 + d.heat * 0.8
      })
      if (d.heat < 0.35 || Math.random() > d.heat) continue
      this.#puffs.burst(p.x, p.y - 0.1, p.z, 4, 1.5, ['#ffd070', '#ff9a3a'], {kind: 'iskra', size: 0.1, vy: 1.8, fall: 6, life: 0.6})
    }
    const head = d.sections[0]!
    if (env.night.value > 0.05 && d.heat > 0.2 && head.size === 1)
      this.#lamp(head.x, head.z, 2.6, '#ff7a2a', d.heat * (1.1 + Math.random() * 0.5))
  }

  /** To, co pociąg podnosi z ziemi i strąca z drutu: śnieg, liście, iskry */
  #stir(d: Drawn, t: RailTrain, dt: number): void {
    const {v} = t.motion
    if (v < 0.8) return
    const snow = env.snow.value
    const leaves = Math.max(env.autumn.value, env.bare.value * 0.6)
    const tail = d.sections.at(-1)!
    if (tail.visible && tail.far < 45 && (snow > 0.3 || leaves > 0.35)) {
      d.dust += dt * v * (snow > 0.3 ? 5.5 : 2.6)
      const [c, q] = [Math.cos(tail.angle), Math.sin(tail.angle)]
      while (d.dust >= 1) {
        d.dust -= 1
        const side = Math.random() < 0.5 ? 1 : -1
        const out = 0.12 + Math.random() * 0.2
        const x = tail.x - c * tail.length * 0.5 - q * side * out
        const z = tail.z - q * tail.length * 0.5 + c * side * out
        const drag = 0.25 + Math.random() * 0.25
        const way = {vx: c * v * drag - q * side * 0.4, vz: q * v * drag + c * side * 0.4}
        if (snow > 0.3)
          this.#puffs.add(x, tail.y + 0.02, z, {
            ...way,
            color: Math.random() < 0.3 ? '#dfeaf6' : '#ffffff',
            size: 0.08 + Math.random() * 0.05,
            grow: 2.7,
            life: 0.8 + Math.random() * 0.5,
            vy: 0.45 + Math.random() * 0.4,
            drift: 0.3
          })
        else
          this.#puffs.add(x, tail.y + 0.05, z, {
            ...way,
            kind: 'lisc',
            color: LEAVES[Math.floor(Math.random() * LEAVES.length)]!,
            size: 0.075,
            grow: 1,
            life: 1.5 + Math.random(),
            vy: 0.8 + Math.random() * 0.8,
            fall: 1.3
          })
      }
    }
    // Oszroniony drut iskrzy, a szlifierka iskrzy zawsze
    const frost = Math.max(env.ice.value, snow * 0.7)
    if (d.consist.lead.traction === 'elektryczny' && frost > 0.25 && Math.random() < dt * v * 0.35 * frost) {
      const s = d.sections.find(o => o.visible && o.far < 40 && o.model.baked?.marks.some(m => m.kind === 'drut'))
      if (s)
        this.#each(s, 'drut', (x, y, z) => {
          this.#puffs.burst(x, y, z, 9, 1.1, ['#d8f0ff', '#8fd0ff', '#ffffff', '#ffd98a'], {
            kind: 'iskra',
            size: 0.085,
            life: 0.5,
            vy: 0.7,
            fall: 4
          })
          if (env.night.value > 0.05) this.#lamp(x, z, 3.4, '#9fd4ff', 2.6)
        })
    }
    for (const s of d.sections)
      if (s.visible && s.far < 40)
        this.#each(s, 'szlif', (x, y, z) => {
          if (Math.random() > dt * 26) return
          const back = Math.atan2(Math.sin(s.angle), Math.cos(s.angle)) + Math.PI
          for (let i = 0; i < 2; i++) {
            const a = back + (Math.random() - 0.5) * 0.7
            const f = 1.4 + Math.random() * 1.4
            this.#puffs.add(x, y, z, {
              kind: 'iskra',
              color: i ? '#ffd070' : '#ff9a3a',
              size: 0.1,
              life: 0.45,
              vx: Math.cos(a) * f,
              vz: Math.sin(a) * f,
              vy: 0.6 + Math.random() * 0.9,
              fall: 5
            })
          }
          if (env.night.value > 0.05) this.#lamp(x, z, 1.8, '#ffb050', 1)
        })
  }

  /** Wnętrze kabiny albo przedziału, gdy kamera naprawdę jest w środku. Zwraca człon, którego nie trzeba rysować z zewnątrz. */
  #interior(dt: number): Section | null {
    const drive = this.#driving === null ? undefined : this.#drawn.get(this.#driving)
    const head = drive?.sections[0]
    const near = (s: Section, eye: readonly [number, number, number]): boolean => {
      const p = this.#world(s, eye[0], eye[1], eye[2])
      return this.fleet.distance(p.x, p.y, p.z) < 0.5
    }
    if (this.#cabin) this.#cabin.root.visible = false
    if (this.#room) this.#room.mesh.visible = false
    if (drive && head && world.moving.has(this.#driving!)) {
      const {eye} = cabOf(head.type)
      if (!near(head, eye)) return null
      if (this.#cabin?.type !== head.type.id) {
        if (this.#cabin) {
          this.#scene.remove(this.#cabin.root)
          this.#cabin.dispose()
        }
        this.#cabin = new Cabin(head.type)
        this.#scene.add(this.#cabin.root)
      }
      const {root} = this.#cabin
      root.visible = true
      this.#inside(root, head, eye)
      const top = drive.consist.speed || 5
      this.#cabin.update(dt, Math.min(1, drive.speed / top), this.#throttle, head.curve * drive.speed * 0.5, head.curve)
      return head
    }
    const sit = this.#sitting
    if (!sit || sit.frame < this.#frame - 2) return null
    const d = this.#drawn.get(sit.id)
    const place = d && world.moving.has(sit.id) ? this.#seatOf(d, sit.n) : null
    if (!d || !place) return null
    const {s, side} = place
    const eye = seatEye(s.type, side)
    if (!near(s, eye)) return null
    const folk = Math.min(9, s.people)
    const tablica = naTablice(d.info)
    const napisane = tablica ? `${tablica.linia} ${tablica.cel}`.trim() : undefined
    const key = `${s.type.id}|${side}|${folk}|${sit.n % 5}|${napisane}`
    if (this.#room?.key !== key) {
      if (this.#room) {
        this.#scene.remove(this.#room.mesh)
        this.#room.mesh.geometry.dispose()
      }
      this.#room = {key, mesh: seatRoom(s.type, side, folk, sit.n % 5, napisane)}
      this.#scene.add(this.#room.mesh)
    }
    this.#room.mesh.visible = true
    this.#inside(this.#room.mesh, s, eye)
    return s
  }

  /** Ustawia wnętrze tak, żeby jego początek wypadł w oczach patrzącego */
  #inside(
    o: {matrixAutoUpdate: boolean; matrix: Matrix4; matrixWorldNeedsUpdate: boolean},
    s: Section,
    eye: readonly [number, number, number]
  ): void {
    o.matrixAutoUpdate = false
    o.matrix.copy(s.matrix).multiply(this.#plain.makeTranslation(eye[0], eye[1], eye[2]))
    o.matrixWorldNeedsUpdate = true
  }

  /** Oddaje pamięć po modelach, których od dawna nikt nie widział */
  #clean(now: number): void {
    this.#cleaned = now
    if (models.size + loads.size + napisy.size < KEEP) return
    const used = new Set<Slot>()
    for (const d of this.#drawn.values())
      for (const s of d.sections) {
        used.add(s.model)
        for (const l of s.ladunki) if (l) used.add(l.slot)
        if (s.napis) used.add(s.napis)
      }
    for (const store of [models, loads, napisy])
      for (const [key, s] of store) {
        if (s.baked && now - s.baked.used < FORGET_MS) continue
        if (s.baked) this.fleet.drop(s.baked)
        s.baked = null
        if (!used.has(s)) store.delete(key)
      }
  }
}

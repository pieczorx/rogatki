import {type BufferGeometry, Color, InstancedMesh, Matrix4, MeshBasicMaterial, Quaternion, type Scene, Vector3} from 'three'
import {bit, CHUNK, countDirs, dirsOf, DX, DY, opposite, SKOSY, tileKey, UX, UY} from '../../shared/geo.ts'
import {isShared} from '../../shared/catalog/mosty.ts'
import {isHuman} from '../../shared/characters.ts'
import {OFF_ROAD, poleDrogi, roadType} from '../../shared/drogi.ts'
import {
  kat,
  type Miejsce,
  naLinii,
  type Odcinek,
  type Plyta,
  rzut,
  type Swiatlo,
  toSkrzyzowanie,
  wchodzace,
  zaBrama
} from '../../shared/pasy.ts'
import {zaPierwszymTorem} from '../../shared/przejazdy.ts'
import {bridgeTakes} from '../../shared/rail.ts'
import {ograniczenie} from '../../shared/jazda.ts'
import type {PlytaWezla} from '../../shared/wezly.ts'
import {hash} from '../../shared/random.ts'
import {isWater} from '../../shared/worldgen.ts'
import {aloft} from '../../shared/zwodzone.ts'
import {trainNear} from '../net.ts'
import {type ClientChunk, type Walker, world} from '../world.ts'
import {type Droga, drogiAutobusow, plytaOdcinka, type Zawada} from './autobusy.ts'
import type {Frame} from './diorama.ts'
import type {Gosc} from './ladowarki.ts'
import {env} from './env.ts'
import {poziom, sygnaly} from './jezdnie.ts'
import {Shape, WORLD} from './kit.ts'
import {type Lamp, lamps} from './lamps.ts'
import {levelAt, levelOf} from './line.ts'
import {CAR_VARIANTS, carShape} from './models/cars.ts'
import {LENS_OUT, LENSES} from './models/miasto/ulica.ts'
import {wolnoZaSzlaban} from '../szlabany.ts'
import {sizeOf as rozmiarAuta} from './auta/flota.ts'
import {czekaNaPieszych, poslizg} from './sekrety/podpowiedzi.ts'
import {ASPHALT, detail, festive, footing} from './streets.ts'
import {rysujKreske, ustepowanie} from './ustepowanie.ts'

/** O tyle dalej w prawo stoi auto, które wpuściło tramwaj: jednym bokiem na chodniku */
const KERB = 0.262
interface Pas {
  plyta: Plyta
  odc: Odcinek
}
const mid: Miejsce = {x: 0, y: 0, z: 0, angle: 0}
const NEAR = 36
const FAR = 44
const BRAKE = 2.6
const ROZPED = 1.5
/** Tyle sekund przejeżdża się skrzyżowanie razem z hamowaniem za nim */
const PRZEJAZD = 6
/** Boczne przyspieszenie, przy którym kierowca jeszcze nie wylewa kawy */
const BOCZNE = 1.5
/** Tyle trwa zmiana pasa */
const ZMIANA = 1.3
/** Tyle luzu z boku zostawia się, omijając zaparkowane auto, i o tyle da się odsunąć, nie wyjeżdżając z pasa */
const LUZ = 0.045
const W_PASIE = 0.07
/** Tak daleko przed przeszkodą staje ten, kto musi poczekać, żeby potem było jak wykręcić */
const ZAPAS = 0.5
/** Po tylu sekundach bez ruchu kierowca rezygnuje i znika */
const PATIENCE = 24
const SIREN_REACH = 7
/** Po tylu kółkach na rondzie kierowca wreszcie zjeżdża */
const KOLKA = 4
/** Tyle sekund czeka się na pieszego, a potem ostrożnie jedzie dalej */
const CIERPLIWY = 3.5
/** Ktoś z pachołkiem na głowie jest dla aut małym remontem */
const REMONT = {front: 0.12, back: -0.12, half: 0.1}
const maPacholek = ({info, z}: Walker): boolean =>
  isHuman(info.look) && info.look.wear.glowa === 'hat:pacholek' && info.riding === null && info.auto == null && z < 0.3

export const V = {bus: 15, sub: 6, garbage: 16, siren: 17, police: 18, taxi: 14, tractor: 5, scooter: 7, ice: 20} as const

/** Auta na prąd, na zielonych tablicach: mniej więcej co trzynaste w mieście i co piętnaste na wsi. Te same stają przy ładowarkach. */
export const EV = [28, 29, 35] as const
/** Kto jeździ po mieście, a kto po wsi; powtórzenia to częstość */
export const CITY: readonly number[] = [
  0, 1, 2, 3, 4, 8, 9, 10, 11, 12, 13, 14, 14, 14, 15, 7, 19, 19, 16, 17, 18, 20, 21, 1, 3, 9, 11, 22, 24, 25, 25, 27, 28, 30, 31, 33, 29,
  35
]
export const VILLAGE: readonly number[] = [
  0, 1, 2, 3, 5, 5, 6, 8, 9, 10, 11, 13, 7, 21, 4, 19, 22, 23, 23, 24, 25, 26, 29, 30, 32, 32, 33, 34, 34, 35
]
const PACE: Readonly<Record<number, number>> = {5: 0.7, 6: 1, 15: 1, 16: 0.8, 17: 1.75, 7: 1.15, 20: 0.85}

interface Size {
  front: number
  back: number
  half: number
  tall: number
}

/** To, czego szukają easter eggi: kto się zgubił na rondzie, kto salutuje i kto omija remont */
interface Przygody {
  /** Wjechał na rondo i nie umie zjechać */
  krazy: boolean
  /** Ile razy minął już wlot, którym wjechał; po kilku znajduje w końcu zjazd */
  kolka: number
  /** Stoi na boku przed wozem strażackim na sygnale */
  salut: boolean
  omija: number
}

interface Car extends Przygody {
  variant: number
  size: Size
  /** Pas, po którym jedzie, kawałek jezdni, do którego on należy, i dalszy plan */
  odc: Odcinek
  plyta: Plyta
  plan: Odcinek[]
  /** Przejechana droga na odcinku */
  s: number
  v: number
  pace: number
  px: number
  py: number
  pz: number
  /** Wysokość nad gruntem na estakadzie */
  z: number
  angle: number
  pitch: number
  /** Rośnie od zera przy pojawianiu się, maleje przy znikaniu */
  show: number
  leaving: boolean
  idle: number
  /** Postój na przystanku albo przy śmietniku */
  wait: number
  braking: boolean
  /** Skrzyżowania, na które ma wjazd, i tor jazdy przez nie */
  held: Odcinek[]
  /** Ile jeszcze odcinków nie zatrzyma się znowu */
  rest: number
  uneven: boolean
  /** Jak bardzo zjechało na bok przed syreną, 0-1 */
  aside: number
  /** Ile zostało do środka nowego pasa po zmianie, w prawo dodatnie, i skąd zaczynało */
  bok: number
  skad: number
  /** Dokąd się odsuwa, gdy omija zaparkowane auto, i jak ostro; omija mówi, o ile już jedzie w prawo od osi pasa */
  cel: number
  skos: number
  /** Kiedy znów pomyśli o zmianie pasa */
  mysli: number
  /** Nigdy nie zjeżdża ze środkowego */
  srodkowy: boolean
  /** Skąd liczą się kółka na rondzie */
  wlot: Odcinek | null
  /** Jak bardzo wjechało na krawężnik przed tramwajem, 0-1 */
  kerb: number
  /** Kto jeszcze zdąży przed tramwajem, 0-1 */
  nerve: number
  beam: Lamp
}

/** Tyle wystarczy, żeby narysować auto: z ruchu i stojące przy ładowarce */
type Rysowane = Omit<Gosc, 'miga'>

const sizes: Size[] = []
export function sizeOf(variant: number): Size {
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

const pose: Miejsce = {x: 0, y: 0, z: 0, angle: 0}

const skewed = (x: number, y: number): boolean => (world.naZiemi('rail', x, y) & SKOSY) !== 0

const za = (o: Odcinek): [number, number] => {
  const {p} = o.linia
  const {x, y} = zaBrama(p.at(-4)!, p.at(-3)!, o.wyjazd)
  return [x, y]
}
/** Ostatnie pole odcinka */
const koniecPola = (o: Odcinek): [number, number] => {
  const {p} = o.linia
  const {x, y} = zaBrama(p.at(-4)!, p.at(-3)!, opposite(o.wyjazd))
  return [x, y]
}
/** Pole, na którym odcinek się zaczyna */
const poczatek = (o: Odcinek): [number, number] => {
  const {x, y} = zaBrama(o.linia.p[0]!, o.linia.p[1]!, o.wjazd)
  return [x, y]
}
/** Czy choć jeden koniec odcinka leży w rogu pola */
const skosem = (o: Odcinek): boolean => ((o.wjazd | o.wyjazd) & 1) === 1
const plytaPod = (o: Odcinek): Plyta | undefined => world.mapa.na(...poczatek(o)).find(p => p.odcinki.includes(o))

/** Czy auto z tła w ogóle tu wjedzie: nie na torowisko i nie na most, który go nie utrzyma */
const passable = (o: Odcinek, bus: boolean): boolean => {
  if (o.rodzaj === 'tramwaj' || (o.rodzaj === 'bus' && !bus)) return false
  const [x, y] = poczatek(o)
  return o.linia.p[2]! > 0.1 || !isWater(world.kind(x, y)) || bridgeTakes(world, x, y, o.wjazd, 'auto')
}

/** Kawałek pasa, na którym auto zahaczyłoby o tramwaj. `wzdluz` = jedzie po szynach, a nie w poprzek. */
interface Szyny {
  pola: [number, number][]
  from: number
  to: number
  wzdluz: boolean
}
/** Pół tramwaju i pół auta z zapasem */
const OBOK = 0.3
let szyny = new WeakMap<Odcinek, readonly Szyny[]>()
function szynyNa(o: Odcinek): readonly Szyny[] {
  const known = szyny.get(o)
  if (known) return known
  const list: Szyny[] = []
  // Dokładnie na krawędzi nie wiadomo, które to pole
  for (let s = 0.03; s < o.linia.long; s += 0.06) {
    naLinii(o.linia, s, pose)
    const [x, y] = [Math.floor(pose.x), Math.floor(pose.y)]
    const dirs = pose.z < 0.3 ? dirsOf(world.naZiemi('tram', x, y)) : []
    const d = dirs[0]
    if (d === undefined) continue
    const [dx, dy] = [pose.x - x - 0.5, pose.y - y - 0.5]
    const prosto = dirs.every(k => (k & 3) === (d & 3))
    const bok = prosto ? Math.abs(dx * DY[d] - dy * DX[d]) / Math.hypot(DX[d], DY[d]) : Math.hypot(dx, dy) - 0.15
    if (bok > OBOK) continue
    const last = list.at(-1)
    // Na granicy pól nic się nie kończy: kto wjechał na tory, ten stoi na nich także na następnym polu
    if (last && s - last.to < 0.1) {
      last.to = s
      const [px, py] = last.pola.at(-1)!
      if (px !== x || py !== y) last.pola.push([x, y])
    } else list.push({pola: [[x, y]], from: s, to: s, wzdluz: prosto && Math.abs(Math.cos(pose.angle - kat(d))) > 0.8})
  }
  szyny.set(o, list)
  return list
}

/** Ile sekund zajmie przejechanie tylu pól, gdy rusza się z prędkości `v` i dochodzi do `most` */
function czas(v: number, far: number, most: number): number {
  const top = Math.max(v, most)
  const rozped = ((v + top) / 2) * ((top - v) / ROZPED)
  return far < rozped ? (Math.sqrt(v * v + 2 * ROZPED * Math.max(0, far)) - v) / ROZPED : (top - v) / ROZPED + (far - rozped) / top
}

/** Czy tory jazdy dwóch aut się przetną. Kto jedzie z tego samego pasa, ten po prostu jedzie z tyłu. */
const kolizje = new WeakMap<Odcinek, WeakMap<Odcinek, boolean>>()
function przecina(a: Odcinek, b: Odcinek): boolean {
  if (a.od === b.od) return false
  if (a.do === b.do) return true
  let known = kolizje.get(a)
  if (!known) kolizje.set(a, (known = new WeakMap()))
  let hit = known.get(b)
  if (hit === undefined) {
    hit = false
    const at: Miejsce = {x: 0, y: 0, z: 0, angle: 0}
    for (let s = 0.05; s < a.linia.long && !hit; s += 0.12) {
      naLinii(a.linia, s, at)
      const near = rzut(b.linia, at.x, at.y, at.z)
      hit = near !== null && Math.abs(near.bok) < 0.22
    }
    known.set(b, hit)
  }
  return hit
}

/** Jak długo dwa pasy, które mają wspólny początek albo koniec, biegną tak blisko siebie, że auta by się otarły */
const wspolne = new WeakMap<Odcinek, WeakMap<Odcinek, number>>()
function razem(a: Odcinek, b: Odcinek): number {
  let known = wspolne.get(a)
  if (!known) wspolne.set(a, (known = new WeakMap()))
  let far = known.get(b)
  if (far === undefined) {
    const {long} = a.linia
    const at: Miejsce = {x: 0, y: 0, z: 0, angle: 0}
    for (far = 0; far < long; far += 0.15) {
      naLinii(a.linia, a.do === b.do ? long - far : far, at)
      const near = rzut(b.linia, at.x, at.y, at.z)
      if (!near || Math.abs(near.bok) > 0.26) break
    }
    known.set(b, far)
  }
  return far
}

/** Najszybciej, jak da się przejechać ten odcinek bez pisku opon */
const zakrety = new WeakMap<Odcinek, number>()
function zakret(o: Odcinek): number {
  let v = zakrety.get(o)
  if (v === undefined) {
    const {p, s} = o.linia
    v = Infinity
    for (let i = 1; i < s.length; i++) {
      const by = Math.abs(p[i * 4 + 3]! - p[(i - 1) * 4 + 3]!) / (s[i]! - s[i - 1]!)
      // Esy na zwężeniu są łagodne, więc nikt przed nimi nie hamuje
      if (by > 0.25) v = Math.min(v, Math.sqrt(BOCZNE / by))
    }
    zakrety.set(o, v)
  }
  return v
}

/** Tor i droga razem na jednym moście: pociąg ma pierwszeństwo na całej długości */
const sharedAt = (x: number, y: number): boolean => {
  if (!world.naZiemi('rail', x, y) || !isWater(world.kind(x, y))) return false
  const b = world.bridge(x, y)
  return b !== undefined && isShared(b.type)
}
/** O tyle płyty między szynami leżą na moście wyżej niż sama jezdnia */
const TRACK_SLAB = 0.07
/** Tyle pól przed mostem pociąg zatrzymuje już auta */
const YIELD = 14

/** Ile aut ma jeździć w kadrze. Noc liczy się na końcu, po limicie, bo w mieście i tak stoi się na limicie. */
export const ileAut = (chce: number, duzo: boolean, noc: number): number => Math.round(Math.min(duzo ? 130 : 40, chce) * (1 - noc * NOCA))
/** O tyle mniej aut jeździ w środku nocy */
const NOCA = 0.65
/** Szybciej auta z tła nie jeżdżą nigdzie, bo nikt by ich nie zobaczył */
const NAJSZYBCIEJ = 5
/** Tak daleko przed siebie musi patrzeć, kto chce zdążyć zahamować */
const widzi = (v: number): number => 1 + (v * v) / (2 * BRAKE)
/** Tempo przeciętnego kierowcy */
const TEMPO = 1.25
/** Ile w tym miejscu pojedzie auto: na alei i na węźle tyle, ile na znaku, a na zwykłej ulicy tyle, ile pozwalają bramy i psy */
function predkosc(car: Car, x: number, y: number): number {
  const deck = car.z > 0.1 ? world.spis.na(x, y)[0]?.kind : undefined
  const kind = deck ?? (world.road(x, y) ? world.surface(x, y) : undefined)
  const naWezle = car.plyta.rodzaj === 'wezel' ? !(car.odc as PlytaWezla['pasy'][number]).trasa : null
  const limit = kind === undefined ? OFF_ROAD.limit : ograniczenie(world, x, y, kind, naWezle)
  if (deck !== undefined || world.pasy(x, y)) {
    const most = Math.min(NAJSZYBCIEJ, limit) * (deck === undefined ? (world.bridge(x, y)?.type.speed ?? 1) : 1)
    return car.variant === V.siren ? NAJSZYBCIEJ : Math.min(most, (most * car.pace) / TEMPO)
  }
  const droga = kind === undefined ? limit : roadType(kind).limit
  return Math.min(limit, car.pace * (droga / 5.2) * (world.townAt(x, y) ? 0.74 : 1) * (world.bridge(x, y)?.type.speed ?? 1))
}

const dot = (): BufferGeometry => {
  const s = new Shape()
  s.as({neon: 1, season: 'czysty'}, q => q.box(0, -0.5, 0, 1, 1, 1, '#ffffff', {bottom: true}))
  return s.build()
}

const kierunek = (o: Odcinek, s: number): number => naLinii(o.linia, s, pose).angle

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
const LIGHTS: Readonly<Record<Swiatlo, [number, Color]>> = {czerwone: [0, RED], zolte: [1, AMBER], zielone: [2, GREEN]}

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

type OnBus = (x: number, y: number, z: number, angle: number, v: number, size: Zawada['size'], stoi: boolean) => void

/** Auta na ulicach. Istnieją tylko na ekranie: serwer o nich nie wie. */
export class Traffic {
  readonly #scene: Scene
  readonly #cars: Car[] = []
  /** Auta z tła, żeby gracz za kierownicą nie przenikał przez nie jak duch */
  readonly cars: readonly Readonly<Pick<Car, 'px' | 'pz' | 'z' | 'v' | 'angle' | 'variant' | 'plyta' | 'odc' | 's' | keyof Przygody>>[] =
    this.#cars
  readonly #fleets: (Fleet | undefined)[] = []
  readonly #dots: Dots
  readonly #signals: Dots
  readonly #shade: InstancedMesh
  /** Auta na odcinku, a według styków: te, które do niego jadą, i te, które z niego wyjechały */
  readonly #lanes = new Map<Odcinek, Car[]>()
  readonly #ends = new Map<number, Car[]>()
  readonly #starts = new Map<number, Car[]>()
  readonly #spare: Car[][] = []
  /** Kto przejeżdża przez skrzyżowanie i kto się do niego zbliża: auto, tor jazdy i odległość od linii */
  readonly #inside = new Map<Plyta, {car: Car; odc: Odcinek}[]>()
  readonly #near = new Map<Plyta, {car: Car; odc: Odcinek; far: number}[]>()
  /** Kto jest w połowie zmiany pasa albo omija przeszkodę */
  readonly #bokiem: Car[] = []
  /** Auta graczy w pobliżu, także zaparkowane i porzucone, oraz autobusy, człon po członie */
  readonly #auta: Zawada[] = []
  readonly #wolneZawady: Zawada[] = []
  /** Którędy zaraz pojadą prawdziwe autobusy */
  #drogi: readonly Droga[] = []
  #wersja = -1
  /** Proste kawałki ulic, na których można się pojawić, według kawałka mapy */
  readonly #spots = new Map<number, {x: number; y: number}[]>()
  readonly #lit: Plyta[] = []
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
  /** Człony autobusów w pobliżu; zna je ten, kto je rysuje */
  autobusy: (x: number, y: number, reach: number, add: OnBus) => void = () => {}
  /** Obcy przy ładowarkach; prowadzi ich ladowarki.ts, a tu tylko się ich rysuje i omija */
  goscie: readonly Gosc[] = []
  /** Kolumna za meleksem na autostradzie; prowadzi ją cechy/sekrety/drogi.ts */
  orszak: readonly Gosc[] = []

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
    world.on('tiles', () => {
      this.#spots.clear()
      szyny = new WeakMap()
    })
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
    if (this.#wersja !== world.mapa.wersja) this.#remap()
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
      const p = world.mapa.ziemia(x, y)
      if (p && (p.rodzaj === 'prosta' || p.rodzaj === 'pole') && p.odcinki.some(o => o.skret === 0)) list.push({x, y})
    }
    this.#spots.set(c.key, list)
    return list
  }

  #populate(all: boolean): void {
    let want = 0
    const near: {x: number; y: number; town: boolean; na?: Pas}[] = []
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
    // Na węźle nie ma prostych pól, a jeździ po nim więcej aut niż gdziekolwiek
    for (const w of world.spis.wokol(this.#fx - NEAR, this.#fy - NEAR, this.#fx + NEAR, this.#fy + NEAR)) {
      const plyta = world.spis.plyta(w)
      for (const odc of plyta.odcinki) {
        const {long} = odc.linia
        if (long < 2 || odc.krzyz) continue
        const {x, y} = naLinii(odc.linia, long / 2, mid)
        const far = Math.hypot(x - this.#fx, y - this.#fy)
        if (far > NEAR) continue
        want += long * 0.08
        if (all || far > 17) near.push({x: Math.floor(x), y: Math.floor(y), town: false, na: {plyta, odc}})
      }
    }
    this.#target = ileAut(want, detail.high, env.night.value)
    // O zmierzchu ktoś co chwilę zjeżdża do domu, ale nigdy na oczach gracza
    if (this.#cars.filter(c => !c.leaving).length > this.#target) {
      const daleko = this.#cars.find(c => !c.leaving && Math.hypot(c.px - this.#fx, c.pz - this.#fy) > 17)
      if (daleko) daleko.leaving = true
    }
    if (!near.length) return
    if (all) this.#sort()
    const tries = all ? this.#target * 2 : 3
    for (let i = 0; i < tries && this.#cars.length < this.#target; i++) {
      const p = near[Math.floor(Math.random() * near.length)]!
      this.#spawn(p.x, p.y, p.town, all, p.na)
    }
  }

  #spawn(x: number, y: number, town: boolean, instant: boolean, na?: Pas): void {
    const plyta = na?.plyta ?? world.mapa.ziemia(x, y)
    const list = plyta?.odcinki.filter(o => o.skret === 0) ?? []
    const odc = na?.odc ?? list[Math.floor(Math.random() * list.length)]
    if (!plyta || !odc || ustepowanie.zajete(x, y) || (!na && world.bridgeInfo(x, y)?.lift)) return
    const people = world.townAt(x, y)?.population ?? 0
    const kinds = town && people >= 400 ? CITY : VILLAGE
    const variant = odc.rodzaj === 'bus' ? V.bus : kinds[Math.floor(Math.random() * kinds.length)]! % CAR_VARIANTS
    if (this.#lanes.get(odc)?.length || !passable(odc, variant === V.bus)) return
    naLinii(odc.linia, odc.linia.long / 2, mid)
    const [mx, my, mz] = [mid.x, mid.y, mid.z]
    if (this.#auta.some(a => Math.hypot(a.x - mx, a.y - my) < 0.7 + a.size.front)) return
    // Udawany autobus obok prawdziwego tylko by mylił: nie zabiera ludzi i nie ma go na mapie
    if ((variant === V.bus || variant === V.sub) && this.#drogi.length) return
    if (this.#cars.some(c => Math.hypot(c.px - mx, c.pz - my) < 1 && Math.abs(c.z - mz) < 0.3 && Math.cos(c.angle - mid.angle) > 0.5))
      return
    // Jedna karetka i jedna śmieciarka na widok wystarczą
    if (variant >= V.garbage && variant <= V.police && this.#cars.some(c => c.variant === variant)) return
    this.#add(plyta, odc, variant, instant)
  }

  #add(plyta: Plyta, odc: Odcinek, variant: number, instant: boolean): Car {
    const car: Car = {
      variant,
      size: sizeOf(variant),
      odc,
      plyta,
      plan: [],
      s: odc.linia.long / 2,
      v: instant ? 0.6 : 0,
      pace: (PACE[variant] ?? 1.2) * (0.85 + Math.random() * 0.3),
      px: 0,
      py: 0,
      pz: 0,
      z: 0,
      angle: 0,
      pitch: 0,
      show: instant ? 1 : 0.02,
      leaving: false,
      idle: 0,
      wait: 0,
      braking: false,
      held: [],
      rest: 0,
      uneven: this.#unevenAt(odc),
      aside: 0,
      bok: 0,
      skad: 0,
      omija: 0,
      cel: 0,
      skos: 0,
      mysli: this.#clock + Math.random() * 2,
      srodkowy: Math.random() < 0.3,
      krazy: false,
      kolka: 0,
      wlot: null,
      salut: false,
      kerb: 0,
      nerve: Math.random(),
      beam: {x: 0, z: 0, r: 2.7, color: '#ffe3b0', power: 0.75, angle: 0, cone: 0.42}
    }
    this.#extend(car)
    this.#pose(car)
    this.#cars.push(car)
    this.#join(car)
    return car
  }

  /** Dopisuje drogę na kilka pól naprzód */
  #extend(car: Car): void {
    const bus = car.variant === V.bus || car.variant === V.sub
    let last = car.plan.at(-1) ?? car.odc
    let long = car.odc.linia.long - car.s
    for (const o of car.plan) long += o.linia.long
    while (long < 5 + car.v && car.plan.length < 12) {
      const ways = world.mapa.dalej(last).filter(o => passable(o, bus))
      if (!ways.length) return
      let next = ways[0]!
      if (ways.length > 1) {
        const ahead = ways.find(o => o.skret === 0)
        next = ahead && Math.random() < (bus ? 0.75 : 0.5) ? ahead : ways[Math.floor(Math.random() * ways.length)]!
        const krag = ways.find(o => o.krag)
        if (car.krazy && krag) {
          next = (car.kolka < KOLKA ? krag : ways.find(o => !o.krag)) ?? krag
          car.krazy = !!next.krag
          if (next === car.wlot) car.kolka++
        } else if (next.krag && !last.krag && !bus && this.#zapetli(next)) {
          car.krazy = true
          car.kolka = 0
          car.wlot = next
        }
      }
      car.plan.push(next)
      long += next.linia.long
      last = next
    }
  }

  /** Na każdym rondzie jeździ w kółko najwyżej jeden, który nie umie zjechać. Lewy kierunkowskaz ma od wczoraj. */
  #zapetli(o: Odcinek): boolean {
    const plyta = plytaPod(o)
    return !this.#cars.some(c => c.krazy && [c.odc, ...c.plan].some(k => k.krag && plytaPod(k) === plyta))
  }

  /** Ktoś przebudował drogę: auta szukają się na nowej mapie pasów, a kto nie ma gdzie, ten znika */
  #remap(): void {
    this.#wersja = world.mapa.wersja
    for (const car of this.#cars) {
      const [x, y] = poczatek(car.odc)
      if (world.mapa.na(x, y).includes(car.plyta) && car.plan.every(o => world.mapa.na(...poczatek(o)).some(p => p.odcinki.includes(o))))
        continue
      this.#release(car)
      car.plan.length = 0
      const hit = world.mapa.pod(car.px, car.pz, car.odc.linia.p[2])
      if (!hit || Math.cos(car.angle - kierunek(hit.odcinek, hit.s)) < 0.5) {
        car.leaving = true
        continue
      }
      car.odc = hit.odcinek
      car.plyta = hit.plyta
      car.s = hit.s
      car.bok = car.skad = Math.abs(hit.bok) > 0.03 ? hit.bok : 0
      this.#extend(car)
    }
  }

  // --- Pasy i skrzyżowania ---

  #sort(): void {
    for (const map of [this.#lanes, this.#ends, this.#starts])
      for (const list of map.values()) {
        list.length = 0
        this.#spare.push(list)
      }
    this.#lanes.clear()
    this.#ends.clear()
    this.#starts.clear()
    this.#near.clear()
    this.#bokiem.length = 0
    this.#wolneZawady.push(...this.#auta)
    this.#auta.length = 0
    for (const a of world.autos.values())
      if (Math.hypot(a.x - this.#fx, a.y - this.#fy) < FAR + 4)
        this.#stawia(a.x, a.y, a.z, a.angle, a.v, rozmiarAuta(a.info.type), Math.abs(a.v) <= 0.25, false)
    this.autobusy(this.#fx, this.#fy, FAR + 4, this.#czlon)
    for (const lista of [this.goscie, this.orszak])
      for (const g of lista) this.#stawia(g.px, g.pz, 0, g.angle, g.v, sizeOf(g.variant), g.v < 0.05, true)
    for (const w of world.players.values())
      if (maPacholek(w) && Math.hypot(w.x - this.#fx, w.y - this.#fy) < FAR) {
        this.#stawia(w.x, w.y, 0, 0, 0, REMONT, true, false)
        this.#auta.at(-1)!.remont = true
      }
    this.#drogi = drogiAutobusow(this.#fx, this.#fy, FAR + 6)
    for (const car of this.#cars) this.#join(car)
  }

  #stawia(x: number, y: number, z: number, angle: number, v: number, size: Zawada['size'], stoi: boolean, autobus: boolean): void {
    const o = this.#wolneZawady.pop() ?? {x, y, z, angle, v, size, stoi, autobus}
    this.#auta.push(Object.assign(o, {x, y, z, angle, v, size, stoi, autobus, remont: false}))
  }
  readonly #czlon: OnBus = (x, y, z, angle, v, size, stoi) => this.#stawia(x, y, z, angle, v, size, stoi, true)

  /** Autobusy i auta graczy, których nie wolno przenikać */
  get zawady(): readonly Readonly<Zawada>[] {
    return this.#auta
  }

  #join(car: Car): void {
    const put = <K>(map: Map<K, Car[]>, key: K): void => {
      let list = map.get(key)
      if (!list) map.set(key, (list = this.#spare.pop() ?? []))
      list.push(car)
    }
    put(this.#lanes, car.odc)
    put(this.#ends, car.odc.do)
    put(this.#starts, car.odc.od)
    if (Math.abs(car.bok) > 0.08 || Math.abs(car.omija) > 0.08) this.#bokiem.push(car)
    // Kto dojeżdża do skrzyżowania, ten liczy się dla tych, którzy mają mu ustąpić
    let far = car.odc.linia.long - car.s
    for (const o of car.plan) {
      // Szybkie auto jest przy skrzyżowaniu, zanim ktoś z boku zdąży ruszyć
      if (far > 1.6 + car.v) break
      if (o.krzyz && !car.held.includes(o)) {
        const p = plytaPod(o)
        if (p) {
          const list = this.#near.get(p)
          if (list) list.push({car, odc: o, far})
          else this.#near.set(p, [{car, odc: o, far}])
        }
        break
      }
      far += o.linia.long
    }
  }

  #release(car: Car, keep?: Odcinek): void {
    for (let i = car.held.length - 1; i >= 0; i--) {
      const odc = car.held[i]!
      if (odc === keep) continue
      for (const [plyta, list] of this.#inside) {
        const at = list.findIndex(e => e.car === car && e.odc === odc)
        if (at < 0) continue
        list.splice(at, 1)
        if (!list.length) this.#inside.delete(plyta)
        break
      }
      car.held.splice(i, 1)
    }
  }

  /** Czy ma wolną drogę przez skrzyżowanie; jeśli tak, to od razu ją zajmuje */
  #enter(car: Car, plyta: Plyta, odc: Odcinek): boolean {
    const list = this.#inside.get(plyta) ?? []
    if (list.some(e => e.car !== car && przecina(odc, e.odc)) || this.#autobusJedzie(plyta, odc)) return false
    const mine = plyta.ramiona?.find(a => a.d === opposite(odc.wjazd))
    // Po dłuższym staniu każdy wciska się na trzeciego
    if (car.idle < 7)
      for (const e of this.#near.get(plyta) ?? []) {
        if (e.car === car || e.far > 1.1 + e.car.v || e.car.v < 0.1) continue
        const his = plyta.ramiona?.find(a => a.d === opposite(e.odc.wjazd))
        const first =
          (mine?.znak === 'ustap' && his?.znak !== 'ustap') ||
          (odc.slaby && !e.odc.slaby) ||
          (odc.skret === -1 && e.odc.wjazd === opposite(odc.wjazd) && e.odc.skret !== -1 && mine?.znak === his?.znak)
        if (first && przecina(odc, e.odc)) return false
      }
    list.push({car, odc})
    this.#inside.set(plyta, list)
    car.held.push(odc)
    return true
  }

  /** Autobus nie zaczeka na auto z tła, więc nikt mu nie wjeżdża przed szybę */
  #autobusJedzie(plyta: Plyta, odc: Odcinek): boolean {
    return this.#drogi.some(d =>
      d.odc.some(({o, far}) => o.krzyz && far < (d.v > 0.1 ? 1.1 + d.v : 0) && plytaOdcinka(o) === plyta && przecina(odc, o))
    )
  }

  /** Autobus tuż za zderzakiem: najpierw gaz, a gdy to nie wystarczy, auto znika, zanim zdąży się otrzeć */
  #przedAutobusem(car: Car): 'jedz' | 'szybciej' | 'znikaj' {
    if (Math.abs(car.omija) > 0.1 || car.z > 0.3) return 'jedz'
    let rada: 'jedz' | 'szybciej' = 'jedz'
    for (const d of this.#drogi) {
      if (d.v < 0.3) continue
      for (const {o, far} of d.odc) {
        const left = far + (o === car.odc ? car.s + car.size.back : 0)
        if (o !== car.odc && !(o.krzyz && car.odc.krzyz && far > -0.4 && przecina(o, car.odc) && plytaOdcinka(o) === car.plyta)) continue
        if (left < -0.3) continue
        if (left < 0.2 + d.v * 0.22) return 'znikaj'
        if (left < 1.4 + d.v) rada = 'szybciej'
      }
    }
    return rada
  }

  /** Czy za skrzyżowaniem zmieści się całe auto */
  #room(car: Car, next: Odcinek | undefined): boolean {
    if (!next) return true
    const need = car.size.front - car.size.back + 0.12
    for (const other of this.#lanes.get(next) ?? []) if (other !== car && other.v < 0.35 && other.s + other.size.back < need) return false
    return true
  }

  // --- Jazda ---

  /** Ile może jeszcze przejechać przód auta, zanim coś mu stanie na drodze */
  #gap(car: Car): number {
    let best = Infinity
    let before = -car.s
    let o = car.odc
    const {cisza} = ustepowanie
    /** Tył najbliższego auta przed nami i to samo dla auta, które stoi w korku */
    let tyl = Infinity
    let korek = Infinity
    const tory: {k: Szyny; at: number; end: number}[] = []
    const stop = (at: number): void => {
      const left = at - car.size.front
      if (left < best) best = left
    }
    /** Auto `other`, którego środek jest `at` pól przed nami */
    const licz = (other: Car, at: number): void => {
      stop(at + other.size.back - 0.09)
      tyl = Math.min(tyl, at + other.size.back)
      if (other.v < 0.5) korek = Math.min(korek, at + other.size.back)
    }
    // Kto zmienia pas, jest już zapisany na nowym, a połową auta zajmuje jeszcze stary
    const [c, n] = [Math.cos(car.angle), Math.sin(car.angle)]
    for (const other of this.#bokiem) {
      const [dx, dz] = [other.px - car.px, other.pz - car.pz]
      const ahead = dx * c + dz * n
      if (other !== car && ahead > 0.05 && ahead < 2 && Math.abs(dz * c - dx * n) < 0.22 && Math.abs(other.z - car.z) < 0.3)
        licz(other, ahead)
    }
    const daleko = Math.max(3.4, widzi(car.v))
    for (let i = 0; before < daleko; i++) {
      for (const other of this.#lanes.get(o) ?? []) {
        if (other === car) continue
        const at = before + other.s
        if (at <= 0.01 || (i === 0 && other.s <= car.s)) continue
        licz(other, at)
      }
      // Kto odbił na łącznicę, jeszcze długo jedzie tuż obok
      if (!o.krzyz)
        for (const other of this.#starts.get(o.od) ?? [])
          if (other.odc !== o && before + other.s > 0.01 && other.s + other.size.back < razem(other.odc, o)) licz(other, before + other.s)
      if (!cisza)
        for (const k of szynyNa(o)) {
          const at = before + k.from - 0.14
          if (!k.wzdluz && at - car.size.front > -0.1) tory.push({k, at, end: before + k.to})
        }
      const edge = before + o.linia.long
      // Suwak: kto jest bliżej miejsca, w którym pasy się schodzą, ten jedzie pierwszy
      for (const other of this.#ends.get(o.do) ?? []) {
        if (other === car || other.odc === o || other.odc.od === o.od) continue
        const left = other.odc.linia.long - other.s
        const suwak = o.krzyz ? 1.4 : Math.max(1.4, razem(other.odc, o) + 0.9)
        if (left < suwak && (left < edge - 0.01 || (left < edge + 0.01 && other.pz > car.pz))) licz(other, edge - left)
      }
      const next = car.plan[i]
      if (!next) {
        stop(edge - 0.1)
        break
      }
      // Ten, kto przed chwilą skręcił z tego samego pasa, jeszcze zawadza tyłem
      if (next.skret !== 0 || i === 0)
        for (const other of this.#starts.get(next.od) ?? [])
          if (other !== car && other.odc !== next && other.s + other.size.back < 0.3) licz(other, edge + other.s)
      if (this.#hold(car, o, next, car.plan[i + 1], edge)) stop(edge - (o.stop === undefined ? 0.31 : o.linia.long - o.stop))
      before = edge
      o = next
    }
    // W poprzek torów: albo całe auto zdąży, albo czeka przed nimi. Na szynach nie staje się w korku, a gdy tramwaj
    // jest już blisko, wjeżdża się dopiero wtedy, gdy za torami jest miejsce.
    for (const {k, at, end} of tory) {
      const miejsce = end + car.size.front - car.size.back + 0.1
      if (
        !this.#zdazy(car, k, end) ||
        (korek < miejsce && k.pola.some(([x, y]) => ustepowanie.zajete(x, y))) ||
        (tyl < miejsce && k.pola.some(([x, y]) => !ustepowanie.zdazy(x, y, PRZEJAZD, 1)))
      )
        stop(at)
    }
    return best
  }

  /** Czy ktoś już jest na pasie za skrzyżowaniem albo właśnie do niego jedzie */
  #tlok(car: Car, next: Odcinek, after: Odcinek): boolean {
    if ((this.#lanes.get(after)?.length ?? 0) > 0) return true
    const plyta = plytaPod(next)
    return plyta !== undefined && (this.#inside.get(plyta) ?? []).some(e => e.car !== car && e.odc.do === next.do)
  }

  /** Czy cały zjedzie z torów, które kończą się `end` pól przed nim, zanim przyjedzie tramwaj */
  #zdazy(car: Car, k: Szyny, end: number): boolean {
    const za = czas(car.v, end - car.size.back + 0.12, car.pace * 0.74)
    return k.pola.every(([x, y]) => ustepowanie.zdazy(x, y, za, car.nerve))
  }

  /** Czy przed końcem odcinka `o` trzeba stanąć: pociąg, tramwaj, światło albo ktoś z pierwszeństwem */
  #hold(car: Car, o: Odcinek, next: Odcinek, after: Odcinek | undefined, edge: number): boolean {
    const [nx, ny] = o.tor ? [o.tor.x, o.tor.y] : za(o)
    const line = edge - (o.stop === undefined ? 0.31 : o.linia.long - o.stop)
    const left = line - car.size.front
    const high = next.linia.p[2]! > 0.5
    if (next.bramka && car.variant !== V.siren && !wolnoZaSzlaban(next.od, car)) return left > -0.2
    if (!high && czekaNaPieszych(nx, ny)) return left > -0.12
    // Zwodzony w ruchu: rogatka leży już na brzegu, więc na most nie wjeżdża nikt nowy
    const most = high ? undefined : world.bridgeInfo(nx, ny)
    if (most?.lift && world.bridgeInfo(...koniecPola(o)) !== most) return left > -0.12
    if (!high && sharedAt(nx, ny)) {
      const [x, y] = poczatek(o)
      return !sharedAt(x, y) && left > -0.1 && trainNear(nx, ny) < YIELD
    }
    if (!high && world.naZiemi('rail', nx, ny) && world.crossings.get(tileKey(nx, ny))?.category !== 'W')
      return left > (skewed(nx, ny) ? -0.3 : -0.12) && (this.closed(nx, ny) || !this.#room(car, after))
    if (!high && left > -0.12 && this.#rogatkiTramwaju(nx, ny, o)) return true
    if (!high && left > -0.1 && !ustepowanie.cisza && this.#tram(car, o, next, after, edge)) return true
    if (next.ustap && !car.held.includes(next)) return left > -0.25 && !this.#merge(car, next)
    if (!next.krzyz || car.held.includes(next) || left <= -0.25) return false
    const plyta = plytaPod(next)
    if (!plyta) return false
    const urgent = car.variant === V.siren
    const lit = plyta.ramiona?.some(a => a.znak === 'swiatla') && !urgent
    const light = lit ? ustepowanie.swiatlo(plyta.x, plyta.y, o.wyjazd, this.#time) : 'zielone'
    const late = light === 'zolte' && left < (car.v * car.v) / (2 * BRAKE)
    const go = (light === 'zielone' || late) && left < 0.5 + (car.v * car.v) / BRAKE && this.#room(car, after)
    return !go || !this.#enter(car, plyta, next)
  }

  /** Czy za końcem odcinka są opuszczone rogatki przy torach tramwaju. Kto stoi już między torami, ten jedzie dalej. */
  #rogatkiTramwaju(x: number, y: number, o: Odcinek): boolean {
    if (!world.naZiemi('tram', x, y) || !world.crossings.has(tileKey(x, y)) || !this.closed(x, y)) return false
    return !zaPierwszymTorem(world, x, y, o.wyjazd)
  }

  /** Czy zaraz przejedzie tędy tramwaj, któremu trzeba zostawić tory */
  #tram(car: Car, o: Odcinek, next: Odcinek, after: Odcinek | undefined, edge: number): boolean {
    const [x, y] = koniecPola(o)
    const wjezdza = next.krzyz && !car.held.includes(next)
    return szynyNa(next).some(k => {
      // Na skrzyżowanie wjeżdża się dopiero wtedy, gdy starczy czasu na całe, a nie żeby czekać na jego środku
      if (!k.wzdluz) return wjezdza && !this.#zdazy(car, k, edge + k.to)
      const [kx, ky] = k.pola[0]!
      if (ustepowanie.czeka(x, y, kx, ky, car.nerve)) return true
      // Kto jest za skrzyżowaniem, zaraz stanie przed tramwajem na krawężniku i zajmie tam jedyne miejsce
      return wjezdza && after !== undefined && !ustepowanie.zdazy(kx, ky, PRZEJAZD, 1) && this.#tlok(car, next, after)
    })
  }

  /** Włączenie się do ruchu, który ma pierwszeństwo: na rondzie i na węźle */
  #merge(car: Car, next: Odcinek): boolean {
    if (car.idle > 9) return true
    const plyta = plytaPod(next)
    if (!plyta) return true
    const wstecz = wchodzace(plyta)
    // Zanim się włączy, krążący przejedzie jeszcze kawałek i wcale przy tym nie zwolni
    const sekund = Math.max(0.9, czas(car.v, next.linia.long + 0.4, Math.min(zakret(next), car.pace)) - 0.3)
    const busy = (key: number, far: number, depth: number): boolean => {
      for (const other of this.#ends.get(key) ?? [])
        if (other !== car && other.odc !== next && other.odc.linia.long - other.s + far < 1.1 + other.v * sekund) return true
      if (depth <= 0) return false
      return (wstecz.get(key) ?? []).some(p => {
        const od = far + p.linia.long
        return p !== next && od < 1.1 + NAJSZYBCIEJ * sekund && busy(p.od, od, depth - 1)
      })
    }
    const autobus = this.#drogi.some(d => d.odc.some(({o, far}) => next.ustap!.includes(o.do) && far + o.linia.long < 1.1 + d.v * sekund))
    return !autobus && !next.ustap!.some(key => busy(key, 0, 3)) && this.#room(car, next)
  }

  /** Zmiana pasa: w lewo, żeby wyprzedzić, w prawo, żeby wrócić, albo tam, gdzie pas się nie kończy */
  #change(car: Car): void {
    if (this.#clock < car.mysli || car.bok || car.omija || car.odc.nr < 0 || car.plyta.rodzaj !== 'prosta' || car.odc.skret) return
    car.mysli = this.#clock + 0.5 + Math.random()
    const lanes = car.plyta.odcinki.filter(o => o.wjazd === car.odc.wjazd && o.skret === 0 && o.rodzaj === car.odc.rodzaj)
    if (lanes.length < 2) return
    // Tuż przed skrzyżowaniem jest ciągła
    let far = car.odc.linia.long - car.s
    for (const o of car.plan) {
      if (o.krzyz) break
      far += o.linia.long
    }
    if (far < 2) return
    // Od prawej: po to, żeby „w lewo” znaczyło następny
    const side = (o: Odcinek): number => o.linia.p[0]! * -DY[o.wjazd] + o.linia.p[1]! * DX[o.wjazd]
    lanes.sort((a, b) => side(b) - side(a))
    const i = lanes.indexOf(car.odc)
    const [right, left] = [lanes[i - 1], lanes[i + 1]]
    const ahead = this.#leader(car, car.odc, car.s)
    const slow = ahead !== null && ahead.far < 1.6 + car.v && ahead.car.v < car.pace * 0.9 && ahead.car.v < car.v + 0.2
    const ends = !car.plan.length && far < 3
    const target =
      (slow || ends) && left && this.#clear(car, left)
        ? left
        : ends && right && this.#clear(car, right)
          ? right
          : !slow && right && !(car.srodkowy && i === 1 && lanes.length > 2) && this.#clear(car, right, 2.6)
            ? right
            : null
    if (!target) return
    // Zanim zrówna się z tym z przodu, musi już być obok niego, a nie w połowie drogi
    if (ahead && ahead.far - car.size.front + ahead.car.size.back < ((car.v - ahead.car.v / 2) * ZMIANA) / Math.min(1.2, car.v) + 0.1)
      return
    const s = (car.s / car.odc.linia.long) * target.linia.long
    naLinii(target.linia, s, pose)
    // Bok dodatni w prawo: auto zostaje, gdzie było, i dopiero zjeżdża
    car.bok = car.skad = -(car.px - pose.x) * Math.sin(pose.angle) + (car.pz - pose.y) * Math.cos(pose.angle)
    car.odc = target
    car.s = s
    car.plan.length = 0
    this.#extend(car)
    this.#join(car)
    car.mysli = this.#clock + 3
  }

  /** Najbliższe auto przed danym miejscem pasa */
  #leader(car: Car, odc: Odcinek, s: number): {car: Car; far: number} | null {
    let best: {car: Car; far: number} | null = null
    let before = -s
    let o: Odcinek | undefined = odc
    for (let i = 0; o && i < 4; i++) {
      for (const other of this.#lanes.get(o) ?? []) {
        const far = before + other.s
        if (other !== car && far > 0 && far < (best?.far ?? Infinity)) best = {car: other, far}
      }
      if (best) return best
      before += o.linia.long
      o = o === car.odc || i > 0 ? (o === car.odc ? car.plan[0] : world.mapa.dalej(o)[0]) : world.mapa.dalej(o)[0]
    }
    return best
  }

  /** Czy na sąsiednim pasie jest miejsce; `front` = ile luzu z przodu */
  #clear(car: Car, lane: Odcinek, front = 1.2): boolean {
    const s = (car.s / car.odc.linia.long) * lane.linia.long
    const next = world.mapa.dalej(lane)
    if (!next.length && lane.linia.long - s < 3) return false
    const ahead = this.#leader(car, lane, s)
    if (ahead && ahead.far < front) return false
    naLinii(lane.linia, s, pose)
    const [c, n] = [Math.cos(pose.angle), Math.sin(pose.angle)]
    for (const a of this.#auta) {
      const [dx, dz] = [a.x - pose.x, a.y - pose.y]
      const far = dx * c + dz * n
      if (far > -0.7 && far < 3.5 && Math.abs(dz * c - dx * n) < 0.25 && Math.abs(a.z - pose.z) < 0.4) return false
    }
    for (const other of this.#lanes.get(lane) ?? []) if (other !== car && other.s <= s && s - other.s < 0.8 + other.v * 0.4) return false
    for (const other of this.#ends.get(lane.od) ?? []) {
      const far = other.odc.linia.long - other.s + s
      if (other !== car && far < 0.8 + other.v * 0.4) return false
    }
    return true
  }

  /** Gracz na jezdni: auto grzecznie czeka, ale nie w nieskończoność */
  #walker(car: Car): number {
    if (car.idle > CIERPLIWY) return Infinity
    const [c, n] = [Math.cos(car.angle), Math.sin(car.angle)]
    let best = Infinity
    for (const w of world.players.values()) {
      const [dx, dz] = [w.x - car.px, w.y - car.pz]
      const ahead = dx * c + dz * n
      // Kogo omija się jak remont, przed tym się nie staje
      if (car.omija && maPacholek(w)) continue
      if (ahead < 0 || ahead > 1.6 || Math.abs(dz * c - dx * n) > 0.24 || w.info.riding !== null || Math.abs(w.z - car.z) > 0.4) continue
      best = Math.min(best, ahead - car.size.front - 0.22)
    }
    return best
  }

  /**
   * Auto gracza na drodze. Stojące omija się bokiem, gdy obok jest wolny pas, a gdy nie ma, czeka się za nim.
   * Oddaje, ile jeszcze można przejechać, i ustawia, o ile się odsunąć.
   */
  #przeszkoda(car: Car): number {
    const w = car.size.half + LUZ
    let [lo, hi, lewo, prawo, best] = [Infinity, -Infinity, Infinity, -Infinity, Infinity]
    let before = -car.s
    let pieszy = true
    const daleko = Math.max(3.4, widzi(car.v))
    for (let i = -1; before < daleko && this.#auta.length; i++) {
      const o = i < 0 ? car.odc : car.plan[i]
      if (!o) break
      for (const a of this.#auta) {
        if (Math.abs(a.x - car.px) > daleko + 1 || Math.abs(a.y - car.pz) > daleko + 1) continue
        const hit = rzut(o.linia, a.x, a.y, a.z, 0.4)
        if (!hit || Math.abs(hit.bok) > 0.9) continue
        naLinii(o.linia, hit.s, pose)
        const [c, n] = [Math.cos(pose.angle), Math.sin(pose.angle)]
        const [dx, dz] = [a.x - pose.x, a.y - pose.y]
        // Za końcem odcinka leży już na następnym
        if (Math.abs(dx * c + dz * n) > 0.02) continue
        const size = a.size
        const [p, q] = [Math.cos(a.angle - pose.angle), Math.sin(a.angle - pose.angle)]
        const [wzdluz, wszerz] = [size.half * Math.abs(q), size.half * Math.abs(p)]
        const at = before + hit.s
        const [od, po] = [at + Math.min(size.front * p, size.back * p) - wzdluz, at + Math.max(size.front * p, size.back * p) + wzdluz]
        const side = dz * c - dx * n
        const [l, r] = [side + Math.min(size.front * q, size.back * q) - wszerz, side + Math.max(size.front * q, size.back * q) + wszerz]
        // Kto stoi obok pasa, nie przeszkadza, a kogo już minął zderzak, ten nie istnieje
        if (l > w || r < -w || po < car.size.back - 0.04 || od > car.size.front + daleko - 0.8) continue
        if (!a.stoi) {
          if (od > 0) best = Math.min(best, od - car.size.front - 0.12)
          continue
        }
        pieszy &&= a.remont === true
        ;[lo, hi, lewo, prawo] = [Math.min(lo, od), Math.max(hi, po), Math.min(lewo, l), Math.max(prawo, r)]
      }
      before += o.linia.long
    }
    if (lo === Infinity) {
      car.cel = 0
      return Math.min(best, this.#naprzeciwko(car))
    }
    const left = lo - car.size.front
    const cel = [lewo - w, prawo + w]
      .toSorted((a, b) => Math.abs(a) - Math.abs(b))
      .find(o => Math.abs(o) < W_PASIE || (car.cel * o > 0 && Math.abs(car.cel - o) < 0.12) || this.#wolneObok(car, o, hi))
    if (cel === undefined) {
      // Kto już mija, ten kończy, zamiast wracać w bok tego auta
      if (left < 0 && Math.abs(car.omija) > 0.1) return Math.min(best, this.#naprzeciwko(car))
      car.cel = 0
      return Math.min(best, pieszy && car.idle > CIERPLIWY ? this.#naprzeciwko(car) : left - ZAPAS)
    }
    car.cel = cel
    const by = Math.abs(cel - car.omija)
    car.skos = Math.min(2, Math.max(0.35, by / Math.max(0.05, left - 0.03)))
    const czeka = by > 0.03 && left > 0 && !(pieszy && car.idle > CIERPLIWY)
    return Math.min(best, czeka ? left - 0.02 : Infinity, this.#naprzeciwko(car))
  }

  /** Czy na pasie `o` pól w bok nikt nie jedzie i nie nadjedzie, dopóki nie minie się przeszkody kończącej się `hi` pól dalej */
  #wolneObok(car: Car, o: number, hi: number): boolean {
    const daleko = hi + 0.7
    let at = car.s
    let odc: Odcinek | undefined = car.odc
    let i = 0
    for (let d = 0; d < daleko; d += 0.25, at += 0.25) {
      while (odc && at > odc.linia.long) {
        at -= odc.linia.long
        odc = car.plan[i++]
      }
      // Na skrzyżowaniu, zakręcie i przejeździe się nie wyprzedza
      if (!odc || odc.krzyz || odc.skret) return false
      naLinii(odc.linia, at, pose)
      const [x, y, z] = [pose.x - Math.sin(pose.angle) * o, pose.y + Math.cos(pose.angle) * o, pose.z]
      const hit = world.mapa.pod(x, y, z)
      if (!hit || Math.abs(hit.bok) > 0.13 || hit.odcinek.krzyz || hit.odcinek.rodzaj === 'tramwaj') return false
      const [tx, ty] = [Math.floor(x), Math.floor(y)]
      if (z < 0.3 && (world.naZiemi('rail', tx, ty) || (world.naZiemi('tram', tx, ty) && !ustepowanie.zdazy(tx, ty, PRZEJAZD, 1))))
        return false
    }
    const [c, n] = [Math.cos(car.angle), Math.sin(car.angle)]
    const sekund = daleko / Math.max(1, car.v)
    const jedzie = (x: number, y: number, z: number, angle: number, v: number, size: Pick<Size, 'front' | 'back'>): boolean => {
      const [dx, dz] = [x - car.px, y - car.pz]
      if (Math.abs(z - car.z) > 0.3 || Math.abs(dz * c - dx * n - (o - car.omija)) > 0.24) return false
      const ahead = dx * c + dz * n
      return Math.cos(angle - car.angle) > 0
        ? ahead + size.front > car.size.back - 0.1 - Math.max(0, v - car.v) * sekund && ahead + size.back < daleko + 0.3
        : ahead - size.back > 0 && ahead - size.front < daleko + 0.3 + v * sekund
    }
    return (
      !this.#cars.some(k => k !== car && jedzie(k.px, k.pz, k.z, k.angle, k.v, k.size)) &&
      !this.#auta.some(a => {
        if (!a.stoi) return jedzie(a.x, a.y, a.z, a.angle, Math.abs(a.v), a.size)
        const [dx, dz] = [a.x - car.px, a.y - car.pz]
        const ahead = dx * c + dz * n
        const obok = Math.abs(dz * c - dx * n - (o - car.omija))
        return ahead > -0.4 && ahead < daleko && Math.abs(a.z - car.z) < 0.3 && obok < a.size.half + car.size.half
      })
    )
  }

  /** Kto jedzie między pasami, musi widzieć także tych, którzy są zapisani na tym drugim */
  #naprzeciwko(car: Car): number {
    if (Math.abs(car.omija) < 0.08 && Math.abs(car.bok) < 0.08) return Infinity
    const [c, n] = [Math.cos(car.angle), Math.sin(car.angle)]
    let best = Infinity
    for (const k of this.#cars) {
      const [dx, dz] = [k.px - car.px, k.pz - car.pz]
      const ahead = dx * c + dz * n
      if (k === car || ahead < 0.05 || ahead > 2 || Math.abs(dz * c - dx * n) > 0.18 || Math.abs(k.z - car.z) > 0.3) continue
      const tyl = Math.cos(k.angle - car.angle) > 0 ? k.size.back : -k.size.front
      best = Math.min(best, ahead + tyl - car.size.front - 0.09)
    }
    return best
  }

  /** Na sygnał robi się korytarz życia. Ucieka nim i policja, i ten, kogo goni. */
  #hears(car: Car): boolean {
    let slyszy = false
    car.salut = false
    for (const a of world.autos.values()) {
      if (!a.info.siren || Math.hypot(a.x - car.px, a.y - car.pz) >= SIREN_REACH) continue
      slyszy = true
      // Przed strażą staje się na baczność, ale tylko dopóki naprawdę jedzie
      if (a.info.type === 'strazak' && Math.abs(a.v) > 0.3) car.salut = true
    }
    return slyszy
  }

  #drive(car: Car, dt: number): void {
    const far = Math.max(Math.abs(car.px - this.#fx), Math.abs(car.pz - this.#fy))
    if (far > FAR) car.leaving = true
    car.show = car.leaving ? car.show - dt * 2.4 : Math.min(1, car.show + dt * 2.4)
    if (!world.chunks.size) car.leaving = true
    const {x, y} = poleDrogi(world, car.px, car.pz)
    // Kto utknął na przęśle, ten nie jedzie z nim do góry
    if (car.z < 0.3 && aloft(world, x, y)) car.leaving = true
    const long = car.odc.linia.long
    // Łącznica bywa dłuższa niż cały plan, więc trasę dopisuje się też w jej trakcie
    if (long > 2) this.#extend(car)
    // Koniec drogi: nie ma na co czekać, a z tyłu ktoś już trąbi
    if (!car.plan.length && car.idle > 0.4) car.leaving = true
    const bend = car.odc.skret !== 0
    const country = !world.townAt(x, y)
    let top = Math.min(predkosc(car, x, y), zakret(car.odc))
    // Przed zakrętem zwalnia się zawczasu
    let ahead = long - car.s
    for (const o of car.plan) {
      if (ahead > 1.6 + (car.v * car.v) / (2 * BRAKE * 0.6)) break
      const v = zakret(o)
      if (v < top) top = Math.min(top, Math.sqrt(v * v + 2 * BRAKE * 0.6 * Math.max(0, ahead)))
      ahead += o.linia.long
    }
    const alarmed = this.#hears(car)
    car.aside += ((alarmed ? 1 : 0) - car.aside) * Math.min(1, dt * 3)
    // Na skrzyżowaniu, na zakręcie i na torach się nie salutuje, tylko zjeżdża
    const wolno = !bend && !car.odc.krzyz && !world.naZiemi('rail', x, y) && !world.naZiemi('tram', x, y)
    if (alarmed) top *= car.salut && wolno && car.kerb > 0.8 ? 0 : 0.4
    // Tramwaj nie ominie: przed nim się ucieka, a gdy jest tuż za zderzakiem, wjeżdża się na krawężnik
    const tory = car.z < 0.3 && world.naZiemi('tram', x, y) !== 0
    const advice = tory ? ustepowanie.rada(x, y) : 'jedz'
    // Na krawężnik zjeżdża ten, za kim tramwaj jedzie. Kto przecina mu drogę, ten ma tylko zdążyć zjechać z torów.
    const wzdluz = (world.naZiemi('tram', x, y) & (bit(car.odc.wjazd) | bit(opposite(car.odc.wjazd)))) !== 0
    // Kto skręcił i utknął za korkiem jeszcze na skrzyżowaniu albo na wlocie ronda, wjeżdża na jego róg
    const utknal = car.idle > 0.1 && dirsOf(world.naZiemi('tram', x, y)).some(d => Math.cos(car.angle - kat(d)) > 0.94)
    const off = advice === 'zjedz' && (utknal || (car.plyta.rodzaj !== 'wezel' && wzdluz && !bend && !car.odc.krzyz))
    car.kerb += ((off || car.salut ? 1 : 0) - car.kerb) * Math.min(1, dt * (off ? 5 : 2))
    if (off) top *= car.kerb > 0.85 ? 0 : 0.6
    else if (advice !== 'jedz') top *= 1.5
    let gap = Math.min(this.#gap(car), this.#walker(car), this.#przeszkoda(car))
    const autobus = this.#przedAutobusem(car)
    if (autobus === 'znikaj') car.leaving = true
    else if (autobus === 'szybciej') top *= 1.5
    if (car.cel || car.omija) top = Math.min(top, 1.5)
    if (car.kerb < 0.8 && tory) {
      const left = ustepowanie.miejsce(car.px, car.pz, car.angle) - car.size.front
      gap = Math.min(gap, left)
      // Na zakręcie i skrzyżowaniu nie ma krawężnika, a tramwaj nie zaczeka na auto z tła
      if (left < 0.1 && !off) car.leaving = true
    }
    if (car.wait > 0) {
      car.wait -= dt
      top = 0
    } else if (car.rest <= 0 && !bend) {
      const stops = car.variant === V.garbage && !country && hash(x, y, 5) % 5 === 0 && !world.pasy(x, y)
      if (stops && car.s > 0.42 && car.s < 0.62) {
        car.wait = 2.6
        car.rest = 2
      }
    }
    top = Math.min(top, Math.sqrt(Math.max(0, 2 * BRAKE * (gap - 0.03))))
    const before = car.v
    car.v = car.v < top ? Math.min(top, car.v + ROZPED * dt) : Math.max(top, car.v - BRAKE * 1.6 * dt)
    if (gap < 0.02) car.v = 0
    car.braking = car.v < before - 0.004 && car.v > 0.05
    car.idle = car.v < 0.05 && car.wait <= 0 && !car.salut ? car.idle + dt : 0
    if (car.idle > PATIENCE) car.leaving = true
    car.s += car.v * dt
    // Na bok odsuwa się tylko w ruchu
    const bokiem = car.cel - car.omija
    if (bokiem)
      car.omija = Math.abs(bokiem) < 0.004 ? car.cel : car.omija + Math.sign(bokiem) * Math.min(Math.abs(bokiem), car.v * dt * car.skos)
    if (!car.cel) car.skos = 0.45
    // Pas zmienia się tylko w ruchu, bo stojące auto nie umie jechać bokiem
    if (car.bok) {
      const left = Math.max(0, Math.abs(car.bok) - (Math.abs(car.skad) / ZMIANA) * dt * Math.min(1.2, car.v))
      car.bok = left < 0.004 ? 0 : left * Math.sign(car.bok)
    } else if (car.v > 0.3) this.#change(car)
    if (car.s >= car.odc.linia.long) {
      const next = car.plan.shift()
      if (!next) {
        car.s = car.odc.linia.long
        car.v = 0
        car.leaving = true
      } else {
        car.s -= car.odc.linia.long
        car.odc = next
        car.plyta = plytaPod(next) ?? car.plyta
        car.rest--
        this.#extend(car)
        car.uneven = this.#unevenAt(next)
      }
    }
    // Skrzyżowanie zwalnia się dopiero, gdy zjedzie z niego cały ogon
    if (car.held.length && !car.held.includes(car.odc) && car.s + car.size.back > -0.12)
      this.#release(
        car,
        car.held.find(o => car.plan.includes(o))
      )
    this.#pose(car)
  }

  #unevenAt(o: Odcinek): boolean {
    const [x, y] = poczatek(o)
    if (isWater(world.kind(x, y)) || o.linia.p[2]! || o.linia.p.at(-2)!) return true
    const here = levelOf(x, y)
    for (const d of dirsOf(world.road(x, y))) if (Math.abs(levelOf(x + DX[d], y + DY[d]) - here) > 0.01) return true
    for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) if (world.crossings.has(tileKey(x + dx, y + dy))) return true
    return false
  }

  #pose(car: Car): void {
    naLinii(car.odc.linia, car.s, pose)
    const {x, y, z, angle} = pose
    // Zmiana pasa to gładkie przejście: na początku i na końcu auto stoi prosto
    let [side, yaw] = [0, 0]
    if (car.bok) {
      const t = 1 - Math.abs(car.bok / car.skad)
      side = car.skad * (1 - t * t * (3 - 2 * t))
      yaw = -Math.sign(car.skad) * 6 * t * (1 - t) * 0.16
    }
    side += Math.max(car.aside * 0.15, car.kerb * KERB) + car.omija
    if (car.cel !== car.omija) yaw += Math.atan(Math.max(-1, Math.min(1, (car.cel - car.omija) * 8)) * car.skos * 0.7)
    car.px = x - Math.sin(angle) * side
    car.pz = y + Math.cos(angle) * side
    car.angle = angle + yaw
    car.z = z
    // Pas na skos zawadza o rogi pól, na których drogi nie ma, więc liczy się pole, z którego się wyjechało
    const [tx, ty] = skosem(car.odc) ? poczatek(car.odc) : [Math.floor(x), Math.floor(y)]
    if (!car.uneven) {
      car.py = levelOf(tx, ty) + ASPHALT + car.kerb * 0.025
      car.pitch = 0
      return
    }
    const [c, n] = [Math.cos(angle) * 0.17, Math.sin(angle) * 0.17]
    const wide = world.pasy(tx, ty) !== 0
    const high = (px: number, pz: number, s: number): number => {
      if (z > 0.02) return naLinii(car.odc.linia, s, pose).z
      const {x: ox, y: oy} = poleDrogi(world, px, pz)
      return (wide ? poziom(px, pz) : levelAt(px, pz, angle, ox, oy)) + this.rise(px, pz) + (sharedAt(ox, oy) ? TRACK_SLAB : 0)
    }
    const [front, back] = [high(x + c, y + n, car.s + 0.17), high(x - c, y - n, car.s - 0.17)]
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

  readonly #squares = new Map<number, {at: number; list: Plyta[]}>()
  #crossroads(c: ClientChunk): Plyta[] {
    const known = this.#squares.get(c.key)
    if (known && known.at > this.#clock) return known.list
    const list: Plyta[] = []
    for (let i = 0; i < CHUNK * CHUNK; i++) {
      if (countDirs(c.road[i]!) < 2) continue
      const [x, y] = [c.cx * CHUNK + (i % CHUNK), c.cy * CHUNK + Math.floor(i / CHUNK)]
      if (!toSkrzyzowanie(world, x, y)) continue
      const p = world.mapa.ziemia(x, y)
      if (p?.x === x && p.y === y && p.ramiona?.some(a => a.znak === 'swiatla')) list.push(p)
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
    const postaw = (car: Rysowane, {front, back, half, tall}: Size): void => {
      const fleet = this.#fleet(car.variant)
      const k = Math.max(0.01, car.show)
      this.#q.setFromAxisAngle(UP, -car.angle - poslizg(car, car.px, car.pz, 'v' in car ? Number(car.v) : 0, f.now))
      if (car.pitch) this.#q.multiply(this.#tilt.setFromAxisAngle(SIDE, car.pitch))
      this.#m.compose(this.#at.set(car.px, car.py, car.pz), this.#q, this.#size.set(k, k, k))
      if (fleet.count < 24) fleet.mesh.setMatrixAt(fleet.count++, this.#m)
      this.#at.x += Math.cos(car.angle) * back * car.show
      this.#at.z += Math.sin(car.angle) * back * car.show
      this.#m.compose(this.#at, this.#q, this.#size.set((front - back) * car.show, tall * car.show, half * 2 * car.show))
      if (shades < 130) this.#shade.setMatrixAt(shades++, this.#m)
    }
    for (const lista of [this.goscie, this.orszak])
      for (const g of lista) {
        const size = sizeOf(g.variant)
        postaw(g, size)
        if (g.show < 0.9 || Math.hypot(g.px - f.x, g.pz - f.y) > 30) continue
        if (g.braking) this.#stop(g, size)
        if (blink && g.miga) this.#kierunkowskaz(g, size, g.miga)
      }
    for (const car of this.#cars) {
      postaw(car, car.size)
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
    for (const p of this.#lit) {
      if (Math.abs(p.x - f.x) > 40 || Math.abs(p.y - f.y) > 40) continue
      const kreski = ustepowanie.kreski(p)
      for (const {x, z, d} of sygnaly(p)) {
        const kreska = kreski.find(k => k.d === d)
        if (kreska) rysujKreske((...a) => this.#signals.add(...a), x, poziom(x, z) + footing(p.x, p.y), z, d, kreska.stan, blink)
        const [i, color] = LIGHTS[ustepowanie.swiatlo(p.x, p.y, d, f.time)]
        this.#signals.add(
          x - UX[d]! * LENS_OUT,
          poziom(x, z) + footing(p.x, p.y) + LENSES[i],
          z - UY[d]! * LENS_OUT,
          kat(d),
          0.008,
          0.032,
          0.032,
          color
        )
      }
    }
    this.#signals.done()
  }

  /** Świecący klocek w miejscu liczonym od środka auta */
  #klocek(car: Rysowane, along: number, up: number, side: number, w: number, h: number, d: number, color: Color): void {
    const [c, n] = [Math.cos(car.angle), Math.sin(car.angle)]
    const y = car.py + up + along * Math.sin(car.pitch)
    this.#dots.add(car.px + c * along - n * side, y, car.pz + n * along + c * side, car.angle, w, h, d, color)
  }
  #stop(car: Rysowane, size: Size): void {
    for (const m of [-1, 1]) this.#klocek(car, size.back - 0.003, 0.125, m * size.half * 0.736, 0.012, 0.034, 0.05, RED)
  }
  #kierunkowskaz(car: Rysowane, size: Size, strona: number): void {
    for (const at of [size.front - 0.02, size.back + 0.02])
      this.#klocek(car, at, 0.13, strona * (size.half - 0.008), 0.045, 0.026, 0.014, AMBER)
  }

  #lamps(car: Car, blink: boolean, flash: number): void {
    const {size} = car
    if (car.braking && car.variant !== V.tractor && car.variant !== V.scooter) this.#stop(car, size)
    // Kierunkowskaz przed skrętem i przy zmianie pasa
    let bend = car.odc.skret as number
    let far = car.odc.linia.long - car.s
    for (const o of car.plan) {
      if (bend || far > 0.9) break
      bend = o.skret
      far += o.linia.long
    }
    const pulling = car.krazy && car.odc.krag ? -1 : car.wait > 0 ? 1 : car.bok ? -Math.sign(car.skad) : bend === 2 ? -1 : bend
    if (blink && pulling) {
      this.#kierunkowskaz(car, size, pulling)
      if (car.variant === V.garbage) this.#klocek(car, 0.337, 0.405, 0, 0.04, 0.03, 0.17, AMBER)
    }
    if (car.variant === V.siren)
      for (const m of [-1, 1]) if (flash % 2 === (m > 0 ? 0 : 1)) this.#klocek(car, 0.07, 0.412, m * 0.063, 0.04, 0.034, 0.08, BLUE)
  }
}
